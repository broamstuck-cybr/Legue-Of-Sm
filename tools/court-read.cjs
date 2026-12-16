// Two passes through the unchanged package. Unselected ticks advance simulation
// and uniforms but omit WebGL presentation. Time the plain app in benchmark.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {launch,file}=require('./browser.cjs');
const hash=x=>require('node:crypto').createHash('sha256').update(x).digest('hex');
const dest=path.resolve(process.argv[2]),entry=path.join(dest,'Legue-Of-Sm.html');
const report={sha256:hash(fs.readFileSync(entry)),errors:[],samples:{},routes:{}};
const save=()=>fs.writeFileSync(path.join(dest,'scene.json'),JSON.stringify(report,null,2));
const film=process.env.FILM==='1';
(async()=>{
 const b=await launch();
 try{
 for(const view of (film?['wide']:['wide','phone'])){
  const phone=view==='phone',viewport=phone?{width:375,height:667}:{width:1280,height:720};
  const p=await b.newPage({viewport,hasTouch:phone,isMobile:phone,deviceScaleFactor:1,offline:true,reducedMotion:'no-preference'});
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,240)));
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,240))});
  await p.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype;
   for(let key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','clear','blitFramebuffer']){
    const native=proto[key];proto[key]=function(...args){if(!window.skipPresent)return native.apply(this,args)}
   }
  });
  await p.goto(file(entry)+'?capture=1&quality='+(phone?'Balanced':'High'),{timeout:75000});
  await p.waitForFunction(()=>window.Legue?.snapshot,null,{timeout:70000});
  await p.evaluate(()=>document.fonts.ready);
  const run=async (count,name,dt=1/60)=>{
   const result=await p.evaluate(({count,name,dt,film})=>{
     for(let j=0;j<count;j++){window.skipPresent=!name||j!==count-1;Legue.step(dt)}
     let image;
     if(name)image=document.querySelector('#game canvas').toDataURL(film?'image/jpeg':'image/png',.962).split(',')[1];
     return {state:Legue.snapshot(),image}
   },{count,name,dt,film});
   const s=result.state;
   if(name){
    const f=view+'-'+name;
    fs.writeFileSync(path.join(dest,f+(film?'.jpg':'.png')),Buffer.from(result.image,'base64'));
    if(!film||Number(name)%30===0){report.samples[f]={camera:s.camera,lens:s.lens,combat:s.combat,renderer:s.renderer};save();console.log(f,s.mode,Date.now())}
   }
   return s
  };
  const key=k=>p.keyboard.press(k);
  if(!film){await run(9,'basin',.25);await run(20,'gate',.25);await run(36,'valley',.25)}
  await key('Escape');await run(22,film?'':'lobby');
  await p.locator('#lobby [data-act="battle"]').click();
  let s=await p.evaluate(()=>Legue.snapshot());
  while(s.entry>0)s=await run(1,'');
  assert.equal(s.mode,'battle');
  const flow=[],marks=new Set([41,343,348,353,690,693,713,765,774,894,993,1007,1225,1304]);
  let n=0;const montage=[];
  while(n<1750&&s.mode==='battle'){
   if(n%45===0)await key('qwer'[(n/45)%4]);
   if(!n)await p.keyboard.down('j');
   if(film){
    const take=n%2===0&&((n>=24&&n<108)||(n>=666&&n<782));
    let label=take?String(montage.length).padStart(4,'0'):'';
    if(take)montage.push({frame:n,t:s.elapsed});
    s=await run(1,label);n++;
   }else{
    let end=n;while(end%45!==44&&!marks.has(end)&&end<1522)end++;
    s=await run(end-n+1,marks.has(end)?String(end):'');n=end+1;
   }
   flow.push([n,s.combat,s.camera]);
  }
  await p.keyboard.up('j');report.routes[view]={frames:n,result:s.mode,hp:s.combat.hero.hp,digest:hash(JSON.stringify(flow))};
  if(film){report.cues=await p.evaluate(()=>Legue.cues);report.montage=montage}
  console.log(view,report.routes[view]);save();await p.close();
  assert.equal(s.mode,'victory');
 }
 assert.deepEqual(report.errors,[]);
 }finally{save();await b.close()}
})().catch(e=>{console.error(e.message.slice(0,560));process.exitCode=1});
