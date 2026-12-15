import {M,V,rot,loc,clamp} from './math.js';

// Purposefully narrow GLB 2.0 subset: authored interlocking pieces sharing one rig,
// global neutral-space points, translation-only inverse binds and at most two
// nonzero exported influences. Fail loudly on an incompatible exporter/asset.
const collection=typeof ATELIER_GLB==='undefined'?{}:ATELIER_GLB;
export const wardrobeSets=new Set(Object.keys(collection));
const formats={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const lengths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function decode(encoded){
  const raw=atob(encoded);
  const buf=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);
  const data=new DataView(buf.buffer),end=20+data.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(buf.subarray(20,end)));
  if(data.getUint32(end+4,true)!==0x004e4942)throw Error('Missing model buffer');
  const accessor=i=>{
    const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],T=formats[a.componentType];
    const n=lengths[a.type];
    if(!T||!n||(v.byteStride&&v.byteStride!==T.BYTES_PER_ELEMENT*n))throw Error('Unsupported garment layout');
    return new T(buf.buffer,end+8+(v.byteOffset||0)+(a.byteOffset||0),n*a.count);
  };
  return{doc,accessor};
}

const bind=new Map(),parts=[];
function readRig({doc,accessor}){
  if(doc.skins?.length!==1)throw Error('Atelier pieces must share one rig');
  const {joints,inverseBindMatrices}=doc.skins[0],poses=accessor(inverseBindMatrices);
  return joints.map((id,i)=>{
    const label=doc.nodes[id].name,k=Number(/^J(\d\d)_/.exec(label)?.[1]);
    if(!k||k>31)throw Error('Unexpected joint: '+label);
    const matrix=M().fromArray(poses,i*16);
    const expected=M().makeTranslation(...matrix.elements.slice(12,15));
    if(!matrix.equals(expected))throw Error('Non-canonical bind: '+label);
    if(bind.has(k)&&!bind.get(k).equals(matrix))throw Error('Conflicting rest pose: '+label);
    bind.set(k,matrix);return k;
  });
}
for(const part of wardrobeSets){
  const set=decode(collection[part]);
  parts.push({...set,slots:readRig(set)});
}

export function dress(g,offset){
  // Other artwork on 1001 (facial layers, hard accessories) is authored joint-local;
  // convert once at assembly, not per frame. These parts can share the skinned draw.
  for(let i=0;i<g.v.length;i+=16){
    const m=bind.get(g.v[i+3]-offset);if(!m)continue;
    g.v[i]-=m.elements[12];g.v[i+1]-=m.elements[13];g.v[i+2]-=m.elements[14];
  }
  for(const {doc,accessor,slots} of parts){
    for(const node of doc.nodes){
      if(node.mesh===undefined)continue;
      if(node.skin!==0)throw Error('Missing skin for '+node.name);
      const {kind}=node.extras;
      for(const primitive of doc.meshes[node.mesh].primitives){
        const attrs=primitive.attributes;
        const P=accessor(attrs.POSITION),N=accessor(attrs.NORMAL),UV=accessor(attrs.TEXCOORD_0);
        const color=accessor(attrs.COLOR_0),norm=color instanceof Uint16Array?1/65535:color instanceof Uint8Array?1/255:1;
        const joints=accessor(attrs.JOINTS_0),weights=accessor(attrs.WEIGHTS_0);
        const indices=accessor(primitive.indices),base=g.n;
        const [r,b,c]=doc.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
        for(let i=0;i<P.length/3;i++){
          const j=i*3,k=i*4,primary=slots[joints[k]],secondary=slots[joints[k+1]],w=weights[k+1];
          if(!primary||(w&&!secondary)||Math.abs(weights[k]+w-1)>.00002||weights[k+2]||weights[k+3]){
            throw Error('Invalid weight set on '+node.name);
          }
          const ao=clamp(color[k]*norm,.22,1);
          g.v.push(P[j],P[j+1],P[j+2],primary+offset,N[j],N[j+1],N[j+2],kind,r,b,c,ao,
            UV[i*2],UV[i*2+1],w?-secondary-offset:0,w);
        }
        for(const i of indices)g.i.push(i+base);
      }
    }
  }
}
const qOf=m=>rot().setFromRotationMatrix(M().extractRotation(m));
function hinge(a,b,p,t){
  const from=V(0,-1,0).transformDirection(a),to=V(0,-1,0).transformDirection(b);
  // Follow swing, not twist: the rolled hem should never invert with a quick wrist turn.
  const swing=rot().setFromUnitVectors(from,to);
  const q=rot().slerp(swing,t).multiply(qOf(a));
  return loc(V().setFromMatrixPosition(p),q,V().setFromMatrixScale(a));
}
export function heroPalette(source){
  const mats=source.slice();
  for(let i=0;i<2;i++){
    const shoulder=4+3*i,knee=11+3*i;
    // Cloth follows the inside of the crease softly while the cuff and boots
    // retain their own pivots. This is in addition to, not instead of, skin weights.
    mats[24+i]=hinge(mats[shoulder],mats[shoulder+1],mats[shoulder+1],.242);
    mats[26+i]=hinge(mats[knee-1],mats[knee],mats[knee],.46);
    // The cap inclines toward the clavicle but preserves the raised sleeve's roll.
    const cap=qOf(mats[shoulder]).slerp(qOf(mats[2]),.217);
    mats[28+i]=loc(V().setFromMatrixPosition(mats[shoulder]),cap,V().setFromMatrixScale(mats[2]));
    // Keep the toe tip planted as the welt flexes under a rising heel. This
    // pivot exactly matches the neutral last and the entrance solver's .174.
    const boot=mats[knee+1],e=boot.elements;
    const heelRise=Math.asin(clamp(-e[9]/Math.hypot(e[8],e[9],e[10]),0,.43));
    mats[18+i]=boot.clone().multiply(M().makeTranslation(0,-.104,.174))
      .multiply(M().makeRotationX(-heelRise*.62)).multiply(M().makeTranslation(0,.023,-.079));
  }
  for(const [joint,inverse] of bind)if(mats[joint])mats[joint]=M().multiplyMatrices(mats[joint],inverse);
  return mats;
}
