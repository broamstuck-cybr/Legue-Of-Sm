// Exercise the shipped 1001 update path (including packed GLBs), not a substitute
// oscillator. Units: metres, radians and seconds. These checks do not grade art.
const assert=require('node:assert/strict'),path=require('node:path');
const esbuild=require(require.resolve('esbuild',{paths:[process.cwd(),path.resolve('../build/test')]}));
const source=esbuild.buildSync({stdin:{resolveDir:process.cwd(),contents:`
  export * from './src/character.js'; export * from './src/math.js';
  export * from './src/director.js'; export * from './src/shaders.js';`},
  platform:'node',format:'cjs',bundle:true,write:false,define:{ATELIER_GLB:require('./artpack.cjs').readAtelier()},
  nodePaths:[path.resolve('../build/test/node_modules')]}).outputFiles[0].text;
const game={exports:{}};new Function('module',source)(game);
const {M,V,BONE_COUNT,CHARACTER_FILM,entrance,YAW,Fighters}=game.exports;
const fighters=new Fighters(),palette=new Float32Array(16*BONE_COUNT);
const actor={id:0,kind:'hero',characterStudy:true,x:0,y:0,z:0,scale:1,facing:1,phase:0,dissolve:0};
const hz=60,frames=Math.round(CHARACTER_FILM*hz);
const sample=(time,dt)=>{
  entrance(actor,time);
  fighters.update([actor],palette,time,dt,1,YAW);
  const matrices=[3,17,30,31].map(j=>M().fromArray(palette,16*j));
  for(const m of matrices)assert.ok(Number.isFinite(m.determinant())&&Math.abs(m.determinant()-1)<1e-4);
  const p=V(-.315,1.657,-.445);
  const hair=p.clone().applyMatrix4(matrices[3]);
  const lag=hair.clone().sub(p.applyMatrix4(matrices[0]));
  const tails=fighters.multiple.get(actor).tails;
  const ends=tails.map(tail=>{
    const {nodes}=tail;
    assert.equal(nodes.length,28);
    const rest=tail.profile.length/27;
    for(let k=1;k<nodes.length;k++){
      const a=nodes[k-1].p,b=nodes[k].p,len=a.distanceTo(b);
      assert.ok(len>.5*rest&&len<1.68*rest,'unstable ribbon span '+len+' at '+time);
    }
    return nodes.at(-1).p.clone();
  });
  for(const n of fighters.fibers.v)assert.ok(Number.isFinite(n));
  return {hair,lag,ends};
};
let at=-1,last,peakLag=0,peakHairStep=0,peakClothStep=0,below=Infinity,above=0,hold=0;
for(let i=0;i<=frames;i++){
  const t=i/hz,pose=sample(t,i===0?0:1/hz);
  const {hair,lag,ends}=pose;
  if(i>139){
    const d=ends[0].distanceTo(ends[1]);
    below=Math.min(below,d);above=Math.max(above,d);
  }
  if(last){
    const speed=Math.max(...ends.map((p,j)=>p.distanceTo(last.ends[j])));
    if(speed>peakClothStep){peakClothStep=speed;at=i}
    peakHairStep=Math.max(peakHairStep,hair.distanceTo(last.hair));
    peakLag=Math.max(peakLag,lag.length());
    if(i>137&&i<161)hold+=last.lag.distanceTo(lag);
  }
  if(i===130||i===318||i===546){
    const fixed=sample(t,0);
    assert.ok(fixed.hair.distanceTo(hair)<1e-6,'frozen plume changed');
    for(let j=0;j<2;j++)assert.ok(fixed.ends[j].distanceTo(ends[j])<1e-6,'frozen silk changed');
  }
  last=pose;
}
console.log(JSON.stringify({frames:frames+1,hz,peakLag,peakHairStep,peakClothStep,at,settleTravel:hold,tailSeparation:[below,above]}));
assert.ok(peakHairStep<.115&&peakClothStep<.135,'discontinuous secondary motion');
assert.ok(peakLag>.014&&peakLag<.265&&hold>.001,'no secondary follow-through');
assert.ok(above>.09,'silk tails should separate visibly');
