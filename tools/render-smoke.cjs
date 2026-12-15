const path=require('path');
const resolve=name=>require.resolve(name,{paths:[process.cwd(),path.resolve('../build/test')]});
const {chromium}=require(resolve('playwright-core')),esbuild=require(resolve('esbuild'));
const options={bundle:true,write:false,format:'iife',nodePaths:[path.resolve('../build/test/node_modules')]};
const worker=esbuild.buildSync({...options,entryPoints:['src/materials.worker.js'],define:{STONE_PACK:require('./stonepack.cjs').readStone(),COURT_SKY:require('./bake-skylight.cjs').readSky(),GORGE_LIGHT:require('./bake-gorge.cjs').readGorge()}}).outputFiles[0].text;
const source=`
import {Renderer,makeMaps} from './src/render.js';
import {Mesh,block,FLOOR} from './src/mesh.js';
import {V} from './src/math.js';
window.begin=async()=>{
 const r=new Renderer(document.body,await makeMaps(128),{quality:'Balanced',reflections:true,shafts:true,rim:true,bloom:true,vignette:true,exposure:0});window.r=r;
 document.body.style='margin:0;width:100vw;height:100vh;overflow:hidden';await r.init();
 const m=new Mesh('scene');block(m,[.2,.3,.36],0,0,.8,0,1.3,1.6,.7);m.seal();
 const fl=new Mesh('floor');block(fl,[.5,.3,.2],FLOOR,0,-.2,-2,20,.4,20);fl.seal();
 window.draw=()=>{r.draw({eye:V(1,1.35,4),aim:V(0,.7,0),fov:45},
 {casters:[m],echo:[m],reflectedFx:[],world:[m,fl],mist:[],fx:[]},[],performance.now()/1000,null,{battle:0});return r.stats()};
 return window.draw();
};
`;
const js=esbuild.buildSync({...options,stdin:{contents:source,resolveDir:process.cwd()},define:{MATERIAL_WORKER:JSON.stringify(worker)}}).outputFiles[0].text;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER||'/opt/brave-bin/brave',headless:true,chromiumSandbox:true,args:['--enable-gpu','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface']});
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});await p.goto('file://'+process.cwd()+'/package.json');
  p.on('console',m=>console.log(m.type(),m.text().slice(0,480)));p.on('pageerror',e=>console.log(e));
  await p.evaluate(()=>{document.body.innerHTML=''});
  await p.addScriptTag({content:js});
  const initial=await p.evaluate(()=>window.begin());
  for(const tier of ['Balanced',...(initial.webgpuAvailable?['Ultra']:[]),'Smooth']){
   const r=await p.evaluate(async q=>{await rselect(q);for(let j=0;j<5;j++){window.draw();await new Promise(requestAnimationFrame)}return window.r.stats();
     async function rselect(q){await window.r.select(q)}},tier);console.log(r);
   if(process.env.SNAPS){
      await p.evaluate(()=>{window.run=true;function spin(){if(window.run){window.draw();requestAnimationFrame(spin)}}spin()});
      await p.waitForTimeout(450);
      await p.screenshot({path:'evidence/local/probe-'+tier+'.png'});
      const pixels=await p.evaluate(async()=>{window.run=false;window.draw();const blob=await new Promise(cb=>window.r.b.canvas.toBlob(cb));return [blob?.size,window.r.stats(),await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(blob)})]});console.log('blob',pixels[0],pixels[1].errors);require('fs').writeFileSync('evidence/local/direct-'+tier+'.png',Buffer.from(pixels[2].split(',')[1],'base64'))
    }
   if(r.quality!==tier||!r.complete||r.errors?.length)process.exitCode=1;
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
