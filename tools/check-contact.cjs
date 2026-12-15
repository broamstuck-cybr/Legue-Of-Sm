// Surface clearance, not wrist distance. The packed model already went
// through dress(), inverse binds, dual weighting and CowlBrush at this clock.
const assert=require('node:assert/strict');

// Collar cross-over: before the dart the dark shoulder pierced the middle of
// the blue fold. Project the *actual* posed garment rest data along +Z. Both
// pieces share the spine and remain rigid relative to it, except for the pull.
function seamCoverage(groups,points,indices){
  const gather=(ids,pull)=>{
    const mask=new Set(ids),surface=[];
    const p=id=>{
      const {p,delta}=points[id];
      return delta?p.clone().addScaledVector(delta,pull):p;
    };
    for(let j=0;j<indices.length;j+=3){
      if(!mask.has(indices[j]))continue;
      const a=p(indices[j]),b=p(indices[j+1]),c=p(indices[j+2]);
      if(Math.min(a.x,b.x,c.x)>.135||Math.max(a.x,b.x,c.x)<.123||
          Math.min(a.y,b.y,c.y)>1.572||Math.max(a.y,b.y,c.y)<1.558)continue;
      for(const index of indices.slice(j,j+3)){
        const {s,w}=points[index];
        assert.ok(s===2&&!w,'clavicle panel no longer follows the spine');
      }
      surface.push([a,b,c]);
    }
    return (x,y)=>{
      let front=-Infinity;
      for(const [a,b,c] of surface){
        const u=b.x-a.x,v=b.y-a.y,s=c.x-a.x,t=c.y-a.y;
        const det=u*t-v*s;
        if(Math.abs(det)<1e-12)continue;
        const q=((x-a.x)*t-(y-a.y)*s)/det,r=(u*(y-a.y)-v*(x-a.x))/det;
        if(q>=0&&r>=0&&q+r<=1)front=Math.max(front,a.z+q*(b.z-a.z)+r*(c.z-a.z));
      }
      return front;
    };
  };
  let margin=Infinity;
  const jacket=gather(groups.jacket,0);
  for(const pull of [-.063,0,1]){
    const cowl=gather(groups.cowl,pull);
    for(let i=126;i<=133;i++)for(let j=396;j<=404;j++){
      const x=i/1000,y=1.165+j/1000,d=cowl(x,y)-jacket(x,y);
      assert.ok(Number.isFinite(d),'hole through cowl cross-over');
      margin=Math.min(margin,d);
    }
  }
  assert.ok(margin>.002,'bodice pierces scarf or seam clearance is too small: '+margin);
  return margin;
}
// Blender splits positions along material/UV seams in glTF. Weld exact
// positions first; a nail decal, missing pole or flipped closing face should
// not pass just because its silhouette is subpixel in an arena shot.
function sealedDigit(name,points,triangles) {
  const welded=new Map(),edges=new Map();
  function id(index){
    const key=points[index].p.toArray().join(',');
    if(!welded.has(key))welded.set(key,welded.size);
    return welded.get(key);
  }
  for(let i=0;i<triangles.length;i+=3){
    const tip=[id(triangles[i]),id(triangles[i+1]),id(triangles[i+2])];
    assert.equal(new Set(tip).size,3,'collapsed tip: '+name);
    for(let j=0;j<3;j++){
      const a=tip[j],b=tip[(j+1)%3],key=a<b?a+':'+b:b+':'+a;
      const edge=edges.get(key)||{uses:0,winding:0};
      edge.uses++;
      edge.winding+=a<b?1:-1;
      edges.set(key,edge);
    }
  }
  for(const {uses,winding} of edges.values()){
    assert.equal(uses,2,'open or doubled edge: '+name);
    assert.equal(winding,0,'inverted seam: '+name);
  }
  assert.equal(welded.size-edges.size+triangles.length/3,2,'split shell: '+name);
}

// The camera can look into the upper sleeve through the open shoulder layers.
// Check the exported, posed surface, not just the seam in Blender's bind pose.
function shoulderFitting(model,points,groups,V,Ray){
  const faces=(indices,local=false)=>{
    const ids=new Set(indices),result=[],key=local?'p':'world';
    for(let j=0;j<model.i.length;j+=3){
      if(ids.has(model.i[j]))result.push(model.i.slice(j,j+3).map(i=>points[i][key]));
    }
    return result;
  };
  const sleeve=faces(groups.sleeve);
  const wing=faces(groups.wing),facing=faces(groups.facing);
  const ray=new Ray(),hit=V(),ab=V();
  // Cast down the axis of the old open ring. A cap that stops at the wrist
  // must not be able to satisfy the check for a closed shoulder.
  ray.set(V(-.164,1.65,-.007),V(0,-1,0));
  assert.ok(faces(groups.sleeve,true).some(([a,b,c])=>
    ray.intersectTriangle(a,b,c,false,hit)&&hit.y>1.607),'open right sleeve');

  // Match vertices on the two sides of the rolled tape by their shared UV.
  const grid=new Map();
  for(const id of groups.tape){
    const u=model.v[id*16+12],v=model.v[id*16+13];
    if(!grid.has(u))grid.set(u,new Map());
    const line=grid.get(u);
    if(!line.has(v))line.set(v,{point:V(),sides:[]});
    line.get(v).sides.push(points[id].world);
  }
  const strips=[...grid.values()].map(line=>[...line.entries()].sort((a,b)=>a[0]-b[0]).map(e=>e[1]));
  assert.ok(strips.length>=3&&strips.every(s=>s.length>=6&&s.every(p=>p.sides.length===2)),'missing tape underside');
  function crossings(strip,triangles){
    const result=[];let arc=0;
    for(let k=1;k<strip.length;k++){
      const a=strip[k-1].point,d=ab.subVectors(strip[k].point,a),length=d.length();
      ray.set(a,d.normalize());
      for(const [x,y,z] of triangles){
        if(!ray.intersectTriangle(x,y,z,false,hit))continue;
        const t=a.distanceTo(hit);
        if(t<=length+1e-8&&!result.some(n=>Math.abs(n-(arc+t))<1e-6))result.push(arc+t);
      }
      arc+=length;
    }
    return result;
  }
  return function check(label){
    for(const line of strips){
      for(const {point,sides:[a,b]} of line)point.copy(a).lerp(b,.5);
      const top=crossings(line,facing),end=crossings(line,sleeve);
      assert.ok(top.length===1&&top[0]<.005,label+': detached cloth facing');
      assert.ok(end.length===1&&end[0]>.08,label+': unseated sleeve band');
      assert.equal(crossings(line,wing).length,0,label+': band pierced second layer');
    }
  };
}

function contactGate(collection,model,points,V,Triangle,Ray) {
  const groups={jacket:[],cowl:[],thumb:[],palm:[],fingers:[],hide:[],sleeve:[],tape:[],facing:[],wing:[]};
  let start=0,index=0,sealed=0;
  // Read only node names and ranges to group the exact live vertices.
  for(const encoded of Object.values(collection)){
    const bin=Buffer.from(encoded,'base64');
    const d=JSON.parse(bin.subarray(20,20+bin.readUInt32LE(12)));
    for(const node of d.nodes){
      if(node.mesh===undefined)continue;
      const firstIndex=index;
      let part;
      if(node.name.includes('Gathered upper sleeve')&&node.extras.joint===4)part='sleeve';
      if(node.extras.dye==='collar_tape')part='tape';
      if(node.extras.dye==='collar_suede')part='facing';
      if(node.extras.dye==='lamella_mid')part='wing';
      if(node.name.includes('Crossed silk bodice'))part='jacket';
      if(node.name.includes('Dyed rain scarf'))part='cowl';
      if(node.name.includes('Relaxed hand')){
        if(/Opposable thumb.*Bare tip/.test(node.name))part='thumb';
        else if(/Fitted leather|Knuckle reinforcement/.test(node.name))part='palm';
        else if(/Finger.*Bare tip/.test(node.name))part='fingers';
        else if(/Split hide/.test(node.name))part='hide';
      }
      for(const prim of d.meshes[node.mesh].primitives){
        const n=d.accessors[prim.attributes.POSITION].count;
        if(part)for(let j=start;j<start+n;j++)groups[part].push(j);
        start+=n;
        index+=d.accessors[prim.indices].count;
      }
      if(node.name.includes('Bare tip')){
        sealedDigit(node.name,points,model.i.slice(firstIndex,index));
        sealed++;
      }
    }
  }
  assert.equal(start,points.length);
  assert.equal(index,model.i.length);
  assert.equal(sealed,10);
  for(const [k,v] of Object.entries(groups))assert.ok(v.length,'no '+k+' vertices');
  const seamMargin=seamCoverage(groups,points,model.i);
  const cowl=new Set(groups.cowl),faces=[];
  for(let j=0;j<model.i.length;j+=3){
    const a=model.i[j],b=model.i[j+1],c=model.i[j+2];
    if(cowl.has(a))faces.push(new Triangle(points[a].world,points[b].world,points[c].world));
  }
  // Build once in unposed cloth space, refit against the *live* deformed
  // triangles each sample. A check against a rest-pose box would miss the tug.
  const rest=new Map(points.map(p=>[p.world,p.p]));
  const hierarchy=list=>{
    const node={lo:V(),hi:V()};
    if(list.length<=8){node.faces=list;return node}
    const min=V(Infinity,Infinity,Infinity),max=V(-Infinity,-Infinity,-Infinity);
    for(const t of list){min.min(rest.get(t.a));max.max(rest.get(t.a))}
    const span=max.sub(min),axis=span.x>=span.y&&span.x>=span.z?'x':span.y>=span.z?'y':'z';
    list.sort((a,b)=>rest.get(a.a)[axis]-rest.get(b.a)[axis]);
    const mid=list.length>>1;
    node.left=hierarchy(list.slice(0,mid));node.right=hierarchy(list.slice(mid));
    return node;
  };
  const tree=hierarchy(faces);
  function refit(node){
    const {lo,hi}=node;
    if(!node.faces){
      refit(node.left);refit(node.right);
      lo.copy(node.left.lo).min(node.right.lo);
      hi.copy(node.left.hi).max(node.right.hi);
      return;
    }
    lo.setScalar(Infinity);hi.setScalar(-Infinity);
    for(const {a,b,c} of node.faces){
      lo.min(a).min(b).min(c);hi.max(a).max(b).max(c);
    }
  }
  const excess=(p,{lo,hi})=>{
    const x=Math.max(0,lo.x-p.x,p.x-hi.x),y=Math.max(0,lo.y-p.y,p.y-hi.y),z=Math.max(0,lo.z-p.z,p.z-hi.z);
    return x*x+y*y+z*z;
  };
  const samples=[],closest=V(),delta=V(),normal=V();
  const distance=(indices)=>{
    let minimum=Infinity,signed=Infinity;
    for(const id of indices){
      const p=points[id].world;
      let best=Infinity,dot=Infinity;
      function visit(node){
        if(!node.faces){
          const l=excess(p,node.left),r=excess(p,node.right);
          if(l<r){
            if(l<best)visit(node.left);
            if(r<best)visit(node.right);
          }else{
            if(r<best)visit(node.right);
            if(l<best)visit(node.left);
          }
          return;
        }
        for(const tri of node.faces){
          tri.closestPointToPoint(p,closest);
          const d=closest.distanceToSquared(p);
          if(d<best){
            best=d;
            dot=delta.copy(p).sub(closest).dot(tri.getNormal(normal));
          }
        }
      }
      visit(tree);
      if(best<.014**2)signed=Math.min(signed,dot);
      minimum=Math.min(minimum,best);
    }
    return {minimum:Math.sqrt(minimum),signed};
  };
  return {
    shoulderPoints:[...groups.sleeve,...groups.facing,...groups.wing,...groups.tape].map(i=>points[i]),
    shoulder:shoulderFitting(model,points,groups,V,Ray),
    sample(t){
      if(t<4.2||t>5.03)return;
      refit(tree);
      const at={t};
      for(const k of ['thumb','palm','fingers','hide'])at[k]=distance(groups[k]);
      samples.push(at);
    },
    report(){
      const min=(group,key='minimum',set=samples)=>Math.min(...set.map(s=>s[group][key]));
      const hold=samples.filter(s=>s.t>=4.48&&s.t<=4.64);
      const summary={sealed,seamMargin,samples:samples.length,triangles:faces.length,hold:hold.length,
        closestThumb:min('thumb'),widestHeldThumb:Math.max(...hold.map(s=>s.thumb.minimum)),
        closestPalm:min('palm'),closestFingers:min('fingers'),closestHide:min('hide'),
        inwardDistance:Math.min(...['thumb','palm','fingers','hide'].map(k=>min(k,'signed')))};
      console.log(JSON.stringify(summary));
      assert.ok(summary.hold>=9&&summary.widestHeldThumb<.005,'thumb misses cowl');
      assert.ok(summary.closestPalm>.009&&summary.closestFingers>.021,'hand intersects cowl');
      assert.ok(summary.inwardDistance>-.0015,'contact entered scarf');
    }
  };
}
module.exports={contactGate};
