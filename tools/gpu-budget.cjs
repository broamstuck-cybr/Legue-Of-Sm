#!/usr/bin/env node
// Logical allocation census; never use this observer for FPS measurement.
const {launch,file}=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const entry=path.resolve(process.argv[2]||'Legue-Of-Sm.html');
fs.mkdirSync('evidence/local',{recursive:true});
const out=fs.mkdtempSync('evidence/local/resources-');
console.log(out);
const expected=process.env.EXPECT_SHA;
const digest=()=>crypto.createHash('sha256').update(fs.readFileSync(entry)).digest('hex');
const nativeTier=q=>q==='Ultra'?'WebGPU':'WebGL 2';
const sum=rs=>rs.reduce((s,x)=>s+x.bytes,0),mib=n=>Math.round(n/1048576*100)/100;
const report={standalone:path.basename(entry),sha256:digest(),measurement:'logical API allocation sizes only, no VRAM, latency or FPS claims',scenarios:{}};
if(expected)assert.equal(report.sha256,expected);
const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
const sort=(g)=>Object.fromEntries(Object.entries(g).sort((a,b)=>b[1].bytes-a[1].bytes));
function group(data,fn){
 const s={};
 for(const r of data){
  const k=fn(r),v=s[k]??={n:0,bytes:0,unknown:0};
  v.n++;v.bytes+=r.bytes;if(r.unknown)v.unknown++;
 }
 return sort(s);
}
function textureRole(r,p){
 if(r.dimension==='2d-array'||(r.dimension==='2d'&&r.depth>1&&!r.roles?.length))return 'material array';
 const role=r.roles?.join('/')||'unknown';
 const w=r.width,h=r.height;
 if(w===p.shadow&&h===p.shadow&&role.includes('depth'))return 'shadow target';
 if(w===p.reflection[0]&&h===p.reflection[1])return 'reflection target';
 if(w===p.w&&h===p.h)return 'main beauty target';
 if(role.includes('color'))return 'postprocess target';
 return role;
}
function checkpointView(s,o){
 const buffers=o.liveObjects.filter(x=>x.kind==='buffer'),textures=o.liveObjects.filter(x=>x.kind==='texture'||x.kind==='renderbuffer');
 const p=s.renderer.pixels;
 assert.equal(o.live,sum(o.liveObjects));
 return {backend:s.renderer.backend,device:s.renderer.renderer,quality:s.renderer.quality,mode:s.mode,pixels:p,draws:s.renderer.draws,
  live:o.live,liveMiB:mib(o.live),peak:o.peak,peakMiB:mib(o.peak),peakMark:o.peakMark,resourceObjects:o.liveObjects.length,
  bufferObjects:buffers.length,bufferBytes:sum(buffers),textureObjects:textures.length,textureBytes:sum(textures),
  textures:group(textures,r=>textureRole(r,p)+' • '+r.format+' '+r.width+'×'+r.height+'×'+r.depth+' mips='+r.levels+' samples='+r.samples),
  buffers:group(buffers,r=>r.backend==='WebGPU'?(r.usage&0x40?'uniform':r.usage&0x20?'vertex':r.usage&0x10?'index':'other'):
    r.bindingTargets.includes(0x8a11)?'uniform':r.bindingTargets.includes(0x8893)?'index':r.bindingTargets.includes(0x8892)?'vertex':'other'),
  operations:{created:o.created,disposed:o.disposed,storageCalls:o.allocationCalls,unsupported:o.unknown,swapchainGets:o.swapchainGets,eventCount:o.eventCount},
  issues:o.issues,missing:o.missing,rendererErrors:s.renderer.errors};
}
async function scenario(browser,tier,width,height){
 const key=tier.toLowerCase()+'-'+width+'x'+height;
 const errors=[],p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,reducedMotion:'no-preference'});
 p.on('pageerror',e=>errors.push(e.message)); p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
 p.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('network '+r.resourceType());});
 await p.addInitScript({path:path.join(__dirname,'budget-observer.js')});
 const rows=[]; const scenario=report.scenarios[key]={rows};
 const issue=(s,label)=>{if(!s.renderer?.complete)throw Error(label+' incomplete renderer');if(s.renderer.errors.length)throw Error(s.renderer.errors.join(';'));};
 const act=([n,v])=>p.evaluate(([n,v])=>Legue.action(n,v),[n,v]);
 const start=name=>p.evaluate(n=>GPUBudget.mark(n),name);
 const step=(n=1,dt=1/60)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)Legue.step(dt);},[n,dt]);
 async function snapshot(name,q){
  const {s,o}=await p.evaluate(()=>({s:Legue.snapshot(),o:GPUBudget.snapshot()}));
  assert.deepEqual(o.issues,[]);
  assert.equal(o.eventsDropped,0);
  assert.equal(o.unknown,0,'unmodelled storage: check texture formats and upload calls');
  if(s.renderer.backend==='WebGPU')assert.deepEqual(o.missing,[]);
  issue(s,name);const row={phase:name,...checkpointView(s,o)};
  rows.push(row);save();
  console.log(key,name,row.backend,row.quality,'live/peak',row.liveMiB,row.peakMiB,'MiB','b/t',row.bufferObjects,row.textureObjects);
  if(s.renderer.backend!==nativeTier(q)||s.renderer.quality!==q){scenario.fallback={requested:q,actual:s.renderer.quality,backend:s.renderer.backend};return false}
  return true;
 }
 async function quality(next){
  await start('select-'+next);await act(['pref',{key:'quality',value:next}]);await step(3);
  return snapshot('select-'+next,next);
 }
 try{
  await p.goto(file(entry)+'?capture=1&quality='+encodeURIComponent(tier));
  await p.waitForFunction(()=>window.Legue?.snapshot&&window.GPUBudget,null,{timeout:60000});
  if(!await snapshot('intro-cold',tier))return;
  // Let the browser deliver its initial layout notifications before the
  // next submitted frame. No canvas or world edits are made by the observer.
  await p.evaluate(()=>new Promise(cb=>requestAnimationFrame(()=>requestAnimationFrame(cb))));
  const texIds=()=>p.evaluate(()=>GPUBudget.snapshot().liveObjects.filter(r=>r.kind==='texture').map(r=>r.id));
  const cold=await texIds();
  await start('lobby');await act(['skip']);await step(16);
  if(!await snapshot('lobby',tier))return;
  scenario.startupTextures={cold,lobby:await texIds()};
  assert.deepEqual(scenario.startupTextures.lobby,cold,'duplicate target set at unchanged size');
  await start('battle');await act(['battle']);await step(8,.125);
  if(!await snapshot('battle',tier))return;
  const before=await texIds();
  await start('mirror-disabled');await act(['pref',{key:'reflections',value:false}]);await step(3);
  if(!await snapshot('mirror-disabled',tier))return;
  const off=await texIds();
  await start('mirror-restored');await act(['pref',{key:'reflections',value:true}]);await step(3);
  if(!await snapshot('mirror-restored',tier))return;
  const on=await texIds();
  scenario.mirrorReplaced=[before.filter(x=>!off.includes(x)).length,off.filter(x=>!on.includes(x)).length];
  assert.deepEqual(scenario.mirrorReplaced,[2,2],'only the planar color and depth should change');
  assert.equal(on.length,before.length,'live textures drifted across mirror switches');
  await start('resize-portrait');await p.setViewportSize({width:375,height:667});await step(4);
  if(!await snapshot('resize-portrait',tier))return;
  await start('reflect-off');await act(['pref',{key:'reflections',value:false}]);await step(3);
  if(!await snapshot('reflect-off',tier))return;
  await start('restore-wide-reflect');await p.setViewportSize({width,height});await act(['pref',{key:'reflections',value:true}]);await step(3);
  if(!await snapshot('restore-wide-reflect',tier))return;
  if(tier==='Balanced'){
   if(!await quality('High'))return;
   if(!await quality('Balanced'))return;
   if(!await quality('Ultra'))return;
   if(!await quality('Balanced'))return;
  }else{
   if(!await quality('Balanced'))return;
   if(!await quality('Ultra'))return;
  }
  assert.deepEqual(errors,[]);
  scenario.passed=true;
 }catch(e){scenario.error=e.stack;}
 finally{
  const raw=await p.evaluate(()=>window.GPUBudget?.history()).catch(()=>null);
  if(raw)fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify(raw,null,1));
  scenario.pageErrors=errors;
  save();await p.close();
 }
}
(async()=>{
 const b=await launch();report.browser=b.version();
 try{
  await scenario(b,'Balanced',1280,720);
  await scenario(b,'Ultra',1280,720);
  if(process.env.COLD_PHONE) await scenario(b,'Smooth',375,667);
  assert.equal(digest(),report.sha256,'standalone changed during observation');
  save();
  for(const [key,s] of Object.entries(report.scenarios)){
   if(s.passed)continue;
   if(s.fallback&&!process.env.REQUIRE_WEBGPU&&s.fallback.requested==='Ultra')
     console.log(key,'Ultra unavailable; not a native WebGPU result');
   else throw Error(key+': '+(s.error||JSON.stringify(s.fallback)));
  }
  console.log('Checked requested API storage. See '+out+'/report.json');
 }finally{await b.close()}
})().catch(e=>{report.error=e.stack;save();console.error(e);process.exitCode=1});
