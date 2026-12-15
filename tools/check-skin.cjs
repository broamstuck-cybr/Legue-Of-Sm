// Runs against the exact packaged skin decoder, solver, inverse binds and weight fields.
const path=require('node:path'),assert=require('node:assert/strict');
const {buildSync}=require(require.resolve('esbuild',{paths:[process.cwd(),path.resolve('../build/test')]}));
const {readAtelier}=require('./artpack.cjs');
const program=buildSync({stdin:{resolveDir:process.cwd(),contents:`
  export {Combat} from './src/combat.js';
  export {Triangle,Ray} from 'three'; export * from './src/pose.js'; export * from './src/math.js';
  export {eyeLine,cornealCentre} from './src/face.js';
  export {entrance,characterTrailer,YAW} from './src/director.js';
  export * from './src/cowl.js'; export * from './src/atelier.js'; export * from './src/mesh.js';
`},write:false,bundle:true,format:'cjs',platform:'node',nodePaths:[path.resolve('../build/test/node_modules')],
define:{ATELIER_GLB:readAtelier()}}).outputFiles[0].text;
const entry={exports:{}};new Function('module',program)(entry);
const {cowlPull,pose,heroPalette,introTravel,V,Mesh,dress,wardrobeSets}=entry.exports;
const model=new Mesh('1001');dress(model,0);
const {v,i}=model;
assert.ok(v.every(Number.isFinite));
assert.ok(i.every(j=>j>=0&&j<model.n));
const points=[],slots=new Set(),edges=new Map();
let weighted=0,brushed=0,peakPull=0;
for(let j=0;j<v.length;j+=16){
  const p=V().fromArray(v,j),s=v[j+3],other=-v[j+14];
  const morph=v[j+7]===16&&other<-.5;
  const w=morph?0:v[j+15];
  let delta=null;
  if(morph){
    assert.equal(s,2,'cowl must be on the spine');
    delta=V(v[j+14]-1,v[j+15],(Math.floor(v[j+11])-512)/511000);
    peakPull=Math.max(peakPull,delta.length());brushed++;
  }
  assert.ok(s>0&&s<=31&&w>=0&&w<=1&&(!w||(other>0&&other<=31)));
  if(w){slots.add(other);weighted++}
  slots.add(s);points.push({p,s,other,w,delta,world:p.clone()});
}
for(let j=0;j<i.length;j+=3)for(let k=0;k<3;k++){
  let a=i[j+k],b=i[j+(k+1)%3];if(a>b)[a,b]=[b,a];
  const x=points[a],y=points[b];
  if(!x.w&&!y.w&&!x.delta&&!y.delta&&x.s===y.s)continue; // rigid whiskers or tiny ornaments
  const d=x.p.distanceTo(y.p);
  if(d>.002)edges.set(a*points.length+b,[x,y,1/d]);
}
for(const name of [1,2,4,5,7,8,24,25,28,29])assert.ok(slots.has(name));
if(wardrobeSets.has('Plume'))for(const slot of [3,17,30,31])assert.ok(slots.has(slot));
assert.ok(weighted>1000&&edges.size>3000);
const samples=Array.from(edges.values()),temp=V();
let largest=0,smallest=Infinity,outliers=0,total=0,frames=0,maxAt,minAt;
const shoePoints=points.filter(p=>[12,15,18,19].includes(p.s)&&p.p.y<.004);
let minSole=Infinity,maxSole=-Infinity;
const contact=require('./check-contact.cjs').contactGate(JSON.parse(readAtelier()),model,points,V,entry.exports.Triangle,entry.exports.Ray);
function deform(vertices,mats,pull){
  for(const point of vertices){
    const {p,s,other,w,world,delta}=point;
    if(!mats[s]||(w&&!mats[other]))throw Error('Missing driven clothed joint');
    world.copy(p);
    if(delta)world.addScaledVector(delta,pull);
    world.applyMatrix4(mats[s]);
    if(w)world.lerp(temp.copy(p).applyMatrix4(mats[other]),w);
  }
}
function measure(actor,t,scene=0){
  const mats=heroPalette(pose(actor,t,1/60,scene,-.125),actor,t,1/60);
  const pull=cowlPull(actor.cinematicTime);
  deform(points,mats,pull);
  if(scene===1)contact.sample(t);
  // The strap creases hardest during the quick W turn. Also inspect the
  // close gesture, first neutral frame and the whole earned-skill motion.
  if((scene===1&&(t===0||Math.abs(t-4.56)<.09))||actor.move==='w'||actor.move==='r'){
    contact.shoulder((actor.move||'entrance')+':'+t);
  }
  if(wardrobeSets.has('Travel')&&scene===1){
    let floor=Infinity;
    for(const p of shoePoints)floor=Math.min(floor,p.world.y);
    minSole=Math.min(minSole,floor);maxSole=Math.max(maxSole,floor);
  }
  const at=actor.move?actor.move+':'+actor.phase.toFixed(3):'entrance:'+t.toFixed(3);
  for(const [a,b,d] of samples){
    const ratio=a.world.distanceTo(b.world)*d;
    if(!Number.isFinite(ratio))throw Error('nonfinite strain at '+at);
    if(ratio>largest){largest=ratio;maxAt=at}
    if(ratio<smallest){smallest=ratio;minAt=at}
    if(ratio>1.5||ratio<.5)outliers++;
  }
  total+=samples.length;frames++;
}
const fresh=()=>({kind:'hero',id:0,x:0,y:0,z:0,scale:1,facing:1,state:'idle',phase:0,dissolve:0});
let a=fresh();
for(let i=0;i<=744;i++){
  const t=i/60,d=introTravel(t);a.x=Math.sin(-.125)*d;a.z=Math.cos(-.125)*d;a.cinematicTime=t;
  a.state=t<1.89?'run':'idle';measure(a,t,1);
}
contact.report();
if(wardrobeSets.has('Plume'))console.log(JSON.stringify({gazeClearance:require('./check-fringe.cjs')(model,entry.exports)}));
a=fresh();let clock=0;
for(const move of ['attack1','attack2','attack3','air1','air2','q','w','e','r']){
  a.move=move;a.state=move.length===1?'skill':'attack';
  for(let i=0;i<=56;i++){
    a.phase=i/56;a.y=move.startsWith('air')?Math.sin(Math.PI*a.phase):0;
    measure(a,clock+=1/60);
  }
}
console.log(JSON.stringify({sets:[...wardrobeSets],vertices:points.length,triangles:i.length/3,
  weighted,brushed,peakPull,minSole,maxSole,driven:[...slots].sort((a,b)=>a-b),frames,edges:samples.length,total,smallest,minAt,largest,maxAt,outliers}));
assert.ok(brushed>1000&&peakPull>.003&&peakPull<.006,'expected short gathered fabric motion');
if(wardrobeSets.has('Travel'))assert.ok(minSole>.001&&maxSole<.005,'support sole not held at the stone');
assert.ok(smallest>.45&&largest<1.55&&outliers/total<.0001,'unacceptable cloth stress');
if(wardrobeSets.has('Travel')){
  // Evaluate the same skinned band in a real match, including airborne W,
  // direction changes, hit holds, and the two earned R activations.
  const seen={w:0,airborne:0,r:0};
  const strike=require('./check-stride.cjs')(shoePoints,entry.exports,(frame,hero,mats)=>{
    if(hero.move!=='w'&&hero.move!=='r')return;
    seen[hero.move]++;
    if(hero.move==='w'&&hero.y>.005)seen.airborne++;
    deform(contact.shoulderPoints,mats,0);
    contact.shoulder('duel:'+hero.move+':'+frame);
  });
  console.log(JSON.stringify({strike,shoulderFrames:seen}));
  assert.ok(seen.airborne>0&&seen.r>100,'missing airborne or earned skill poses');
}
