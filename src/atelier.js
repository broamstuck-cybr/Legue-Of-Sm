import {M,V,rot,loc,frame,clamp,sin,cos,wrap} from './math.js';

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
  const read=(part,T,n,count)=>{
    const v=doc.bufferViews[part.bufferView],stride=T.BYTES_PER_ELEMENT*n;
    const off=part.byteOffset||0;
    if(!v||(v.byteStride&&v.byteStride!==stride)||off+count*stride>v.byteLength){
      throw Error('Unsupported garment layout');
    }
    return new T(buf.buffer,end+8+(v.byteOffset||0)+off,n*count);
  };
  const accessor=i=>{
    const a=doc.accessors[i],T=formats[a.componentType],n=lengths[a.type];
    if(!T||!n)throw Error('Invalid garment channel');
    if(!a.sparse)return read(a,T,n,a.count);
    // Blender exports the localized pull on the upper fold and its lip as
    // sparse glTF morph targets. The base morph is zero where not written.
    const {indices,values,count}=a.sparse,I=formats[indices.componentType];
    if(a.bufferView!==undefined||T!==Float32Array||n!==3||!I||I===Float32Array||count>a.count){
      throw Error('Unsupported sparse garment channel');
    }
    const output=new T(a.count*3),idx=read(indices,I,1,count),val=read(values,T,3,count);
    for(let k=0;k<count;k++){
      if(idx[k]>=a.count||(k&&idx[k]<=idx[k-1]))throw Error('Unordered sparse garment samples');
      output.set(val.subarray(3*k,3*k+3),3*idx[k]);
    }
    return output;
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
      // Only the upper blackened lamella carries the tiny twin-strand inlay.
      // Use authored material + bind, not a human-readable mesh sequence.
      const etch=node.extras.dye==='lamella';
      const kind=etch?32:node.extras.kind;
      for(const primitive of doc.meshes[node.mesh].primitives){
        const attrs=primitive.attributes;
        const P=accessor(attrs.POSITION),N=accessor(attrs.NORMAL),UV=accessor(attrs.TEXCOORD_0);
        const hair=kind===19?accessor(attrs.TANGENT):null;
        const target=primitive.targets?.[0];
        if(target&&(kind!==16||primitive.targets.length!==1||doc.meshes[node.mesh].extras?.targetNames?.[0]!=='CowlBrush')){
          throw Error('Unexpected garment morph');
        }
        const delta=target?accessor(target.POSITION):null,bent=target?accessor(target.NORMAL):null;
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
          // Pack MikkTSpace bitangent into the integral part of the dye only
          // for combed hair. Dye stays scene-linear, with no extra vertex stream.
          let R=r,G=b,B=c;
          if(hair){
            const h=hair[k+3],a=hair[k],v=hair[k+1],q=hair[k+2];
            const code=x=>Math.round((1+clamp(x,-1,1))*255.5);
            R+=code(h*(N[j+1]*q-N[j+2]*v));
            G+=code(h*(N[j+2]*a-N[j]*q));
            B+=code(h*(N[j]*v-N[j+1]*a));
          }
          if(delta){
            // The two scarf pieces are single-bound. Their free influence
            // pair stores XY. Integral dye bits hold normal deltas and Z;
            // the fractional part still stores the complete material and AO.
            if(w||primary!==2||delta.length!==P.length||bent.length!==P.length||
                Math.abs(delta[j+2])>.001)throw Error('Cowl brush does not fit vertex format');
            const pack=n=>Math.round(n*511)+512;
            g.v.push(P[j],P[j+1],P[j+2],primary+offset,N[j],N[j+1],N[j+2],kind,
              R+pack(bent[j]),G+pack(bent[j+1]),B+pack(bent[j+2]),
              .5*ao+pack(delta[j+2]*1000),UV[i*2],UV[i*2+1],1+delta[j],delta[j+1]);
          }else{
            // Blender's solidified rim shares a UV on either face. Keep the
            // incision on the outside using the sign of the radial normal.
            let channel=w?-secondary-offset:0;
            if(etch){
              if(w||primary!==28||node.extras.kind!==17)throw Error('Unexpected crest attachment');
              const centre=bind.get(primary).elements;
              const outward=N[j]*(P[j]+centre[12])+N[j+2]*(P[j+2]+centre[14]);
              channel=clamp(.5+outward*9,0,1);
            }
            g.v.push(P[j],P[j+1],P[j+2],primary+offset,N[j],N[j+1],N[j+2],kind,R,G,B,ao,
              UV[i*2],UV[i*2+1],channel,w);
          }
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
// A restrained, damped two-section follow-through behind the skull knot.
// The three bind offsets are shared with the exported neutral armature. Root
// motion supplies turn and step impulses; a frozen camera never advances them.
const motion=new WeakMap();
function plumePose(mats,actor,time,dt){
  const head=mats[3],a=head.elements;
  const heading=Math.atan2(a[8],a[10]);
  let s=motion.get(actor);
  if(!s){
    s={heading,x:a[12],y:a[13],z:a[14],lift:0,curl:0,tail:0,up:0,yaw:0,whip:0};
    motion.set(actor,s);
  }
  if(dt>0){
    const turn=clamp(wrap(heading-s.heading)/dt,-7.3,7.3);
    const step=clamp(Math.hypot(a[12]-s.x,a[14]-s.z)/dt/4.5);
    const vertical=clamp((a[13]-s.y)/dt,-4,4);
    const pulses=actor.state==='attack'||actor.state==='skill'?sin(actor.phase*Math.PI):0;
    const wind=sin(time*1.94)*.042+sin(time*3.9+.46)*.019;
    const height=.036*sin(time*2.66-.32)-.027*vertical+.061*step+.068*pulses;
    const bend=wind-.026*turn+.054*pulses;
    const steps=Math.max(1,Math.ceil(dt*120)),h=Math.min(1/120,dt/steps);
    for(let k=0;k<steps;k++){
      s.up+=(height-s.lift)*116*h;s.up*=Math.exp(-h*12.7);
      s.lift=clamp(s.lift+h*s.up,-.123,.164);
      s.yaw+=(bend-s.curl)*107*h;s.yaw*=Math.exp(-h*11.8);
      s.curl=clamp(s.curl+h*s.yaw,-.19,.19);
      const target=.68*s.lift+.61*s.curl+.056*sin(time*2.24-1.46);
      s.whip+=(target-s.tail)*66*h;s.whip*=Math.exp(-h*8.3);
      s.tail=clamp(s.tail+h*s.whip,-.202,.211);
    }
    s.heading=heading;s.x=a[12];s.y=a[13];s.z=a[14];
  }
  mats[17]=head.clone().multiply(frame(-.021,.147,-.087,.44*s.lift,.47*s.curl,-.52*s.lift));
  mats[30]=mats[17].clone().multiply(frame(-.163,.025,-.153,.84*s.lift,.92*s.curl,-.61*s.lift));
  mats[31]=mats[30].clone().multiply(frame(-.111,-.121,-.085,s.tail,.68*s.tail,-.73*s.tail));
}
export function heroPalette(source,actor={},time=0,dt=0){
  const mats=source.slice();
  if(wardrobeSets.has('Plume'))plumePose(mats,actor,time,dt);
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
