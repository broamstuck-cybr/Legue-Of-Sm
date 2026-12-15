const fs=require('fs'),path=require('path');
const resolve=name=>require.resolve(name,{paths:[process.cwd(),path.resolve('../build/test')]});
const {chromium}=require(resolve('playwright-core')),esbuild=require(resolve('esbuild'));
const opts={bundle:true,write:false,format:'iife',nodePaths:[path.resolve('../build/test/node_modules')]};
const worker=esbuild.buildSync({...opts,entryPoints:['src/materials.worker.js'],define:{STONE_PACK:require('./stonepack.cjs').readStone(),COURT_SKY:require('./bake-skylight.cjs').readSky(),GORGE_LIGHT:require('./bake-gorge.cjs').readGorge()}}).outputFiles[0].text;
const char=fs.existsSync('src/character.js')&&process.env.NO_HERO!=='1';
const source=`
import {Renderer,makeMaps,presets} from './src/render.js';
import {Sanctuary} from './src/world.js';
import {V} from './src/math.js';
${char?"import {Fighters} from './src/character.js';":""}
window.begin=async(settings)=>{
 const gen=makeMaps(1024),start=performance.now();
 const world=new Sanctuary();
 const hero={id:0,facing:1,kind:settings.kind||'hero',state:settings.state||'idle',move:settings.move||'',phase:settings.phase||0,x:0,y:0,z:0,scale:1,dissolve:0};
 const actors=${char?'[hero]':'[]'};
 const fighters=${char?'new Fighters()':'null'};
 const meshTime=performance.now()-start;
 const r=new Renderer(document.body,await gen,{quality:settings.quality,reflections:true,shafts:true,rim:true,bloom:true,vignette:true,exposure:settings.exposure});window.r=r;
 const workerTime=performance.now()-start;
 document.body.style='margin:0;width:100vw;height:100vh;overflow:hidden';await r.init();
 window.draw=(shot,t)=>{
   const cam={eye:V(...shot.slice(0,3)),aim:V(...shot.slice(3,6)),fov:shot[6]};
   world.update(t,cam,presets[r.prefs.quality].budget);
   const people=fighters?fighters.update(actors,r.pose,t,.016,settings.battle?0:1,settings.yaw):[];
   const base=[world.ruins,world.grove,...world.garden,...people];
   const land=[...world.land,...people];
   r.draw(cam,{casters:base,echo:land,reflectedFx:[world.glow],world:[...world.near,...people,world.floor,world.mid,world.far],mist:[world.fog],fx:[world.glow,world.rain]},actors,t,null,{battle:0});return r.stats();
 };
 return {meshTime,workerTime,geometry:world.land.map(m=>[m.name,m.data.indices.length/3])};
};
`;
const js=esbuild.buildSync({...opts,stdin:{contents:source,resolveDir:process.cwd()},define:{MATERIAL_WORKER:JSON.stringify(worker),ATELIER_GLB:require('./artpack.cjs').readAtelier()}}).outputFiles[0].text;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER||'/opt/brave-bin/brave',headless:true,chromiumSandbox:true,args:['--enable-gpu','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface']});
 try{
  const p=await b.newPage({viewport:{width:+process.env.WIDTH||1280,height:+process.env.HEIGHT||720}});await p.goto('file://'+process.cwd()+'/package.json');
  p.on('console',m=>{if(!m.text().includes('ReadPixels'))console.log(m.type(),m.text().slice(0,480))});p.on('pageerror',e=>console.log(e));
  await p.evaluate(()=>{document.body.innerHTML=''});
  await p.addScriptTag({content:js});
  const initial=await p.evaluate(s=>window.begin(s),{quality:process.env.QUALITY||'High',exposure:+process.env.EV||0,yaw:+process.env.YAW||0,kind:process.env.KIND||'hero',state:process.env.STATE||'idle',move:process.env.MOVE||'',phase:+process.env.PHASE||0,battle:!!process.env.BATTLE});
  console.log(initial);
  const shots={
   lobby:[.78,1.17,4.15,-.23,1.08,0,34],wide:[-1.29,2.87,7.1,0,1.73,0,44],
   face:[.41,1.61,1.26,0,1.63,0,31],floor:[1.45,.24,2.25,0,.044,.5,39],distant:[-4.2,3.9,4.1,2.2,2.44,-9.1,55],
   side:[3.69,1.25,1.03,0,1.05,0,35],back:[.61,1.5,-4.14,0,1.06,0,37],combat:[0,2.48,6.62,0,1.07,0,43],
   ...(process.env.SHOTS?JSON.parse(process.env.SHOTS):{})
  };
  for(const k of process.argv.slice(2)){
    const [arr,stats]=await p.evaluate(async([shot,t])=>{
      for(let i=0;i<5;i++){window.draw(shot,t+i*.002);await new Promise(requestAnimationFrame)}
      window.draw(shot,t+.01);
      const blob=await new Promise(cb=>window.r.b.canvas.toBlob(cb,'image/jpeg',.95));
      return [await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(blob)}),window.r.stats()];
    },[shots[k],+process.env.T||3.27]);
    fs.writeFileSync('evidence/local/'+(process.env.PREFIX||'')+k+'.jpg',Buffer.from(arr.split(',')[1],'base64'));
    console.log(k,stats.draws,stats.errors);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
