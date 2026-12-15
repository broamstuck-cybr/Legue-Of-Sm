// Exercise the actual single-file distribution, not a development scene or
// a second renderer. Only time is deterministic. All actions go through the UI.
const assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {launch,file}=require('./browser.cjs');
const entry='Legue-Of-Sm.html';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const report={package:hash(fs.readFileSync(entry)),images:{},errors:[]};
let out;
if(process.env.PROOFS){
  fs.mkdirSync('evidence/local',{recursive:true});
  out=fs.mkdtempSync('evidence/local/review-');console.log(out);
}
const viewport=out?{width:1280,height:720}:{width:896,height:504};
async function open(b,query,options={}){
  const page=await b.newPage({viewport,offline:true,reducedMotion:'no-preference',...options});
  page.setDefaultTimeout(16000);
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,240))});
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.errors.push('runtime HTTP '+r.resourceType())});
  const load=async()=>{
    await page.goto(file(entry)+'?'+query);
    await page.waitForFunction(()=>window.Legue?.snapshot);
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.title(),'Legue Of Sm');
  };
  const snapshot=()=>page.evaluate(()=>Legue.snapshot());
  const step=async(n=1,dt=1/30)=>page.evaluate(([n,dt])=>{
    for(let i=0;i<n;i++)Legue.step(dt);
    return Legue.snapshot();
  },[n,dt]);
  const button=(act,el='#ui')=>page.locator(el+' [data-act="'+act+'"]:visible').click();
  const key=k=>page.keyboard.press(k);
  return {page,load,step,snapshot,button,key};
}
function health(s,backend){
  const r=s.renderer;
  assert.equal(r.complete,true,'unvalidated graphics targets');
  assert.equal(r.backend,backend);assert.deepEqual(r.errors,[]);
  assert.equal(r.clear,0);
  assert.equal(r.compare,backend==='WebGPU'?'greater-equal':'GEQUAL');
  assert.ok(r.draws>10);
  return r;
}
async function proof(page,name,backend='WebGL 2'){
  const {snap,data,mean,contrast}=await page.evaluate(async save=>{
    // Re-draw and read the same task: the GPU drawing buffer is transient.
    Legue.step(0);
    const c=document.querySelector('#game canvas'),m=document.createElement('canvas');
    m.width=96;m.height=54;
    const ctx=m.getContext('2d');
    const blob=await new Promise(resolve=>c.toBlob(resolve));
    if(!blob)throw Error('Empty canvas export');
    const frame=await createImageBitmap(blob);
    ctx.drawImage(frame,0,0,m.width,m.height);frame.close();
    const png=async image=>new Promise(resolve=>{
      const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(image);
    });
    const rgb=ctx.getImageData(0,0,m.width,m.height).data;
    let sum=0,sum2=0;
    for(let i=0;i<rgb.length;i+=4){
      const y=.2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2];
      sum+=y;sum2+=y*y;
    }
    const mean=sum/(rgb.length/4),contrast=Math.sqrt(sum2/(rgb.length/4)-mean**2);
    return {snap:Legue.snapshot(),data:save?await png(blob):m.toDataURL(),mean,contrast};
  },!!out);
  health(snap,backend);
  assert.ok(contrast>6&&mean>8&&mean<245,name+' is flat or blank ('+mean+', '+contrast+')');
  const png=Buffer.from(data.split(',')[1],'base64');
  report.images[name]={hash:hash(png),backend,mean,contrast,mode:snap.mode,camera:snap.camera,lens:snap.lens};
  if(out)fs.writeFileSync(path.join(out,name+'.png'),png);
  return snap;
}
// The player-facing EV slider must change the actual mapped pixels. Use the
// same frozen lobby camera and no synthetic renderer-side preference writes.
async function exposurePair(page,backend,id){
  const slider=page.locator('#exposure');
  const move=async(key,n)=>{for(let i=0;i<n;i++)await slider.press(key)};
  await move('ArrowLeft',4);
  const low=await proof(page,id+'-low',backend);
  await move('ArrowRight',8);
  const high=await proof(page,id+'-high',backend);
  assert.equal(high.mode,'settings');
  assert.deepEqual(high.camera,low.camera);
  assert.ok(Math.abs(low.lens.exposure+.4)<1e-5&&Math.abs(high.lens.exposure-.4)<1e-5);
  const bright=report.images[id+'-high'].mean;
  assert.ok(bright>report.images[id+'-low'].mean+3,'displayed EV did not affect scene luminance');
  await page.keyboard.press('Escape');
  const closed=await proof(page,id+'-closed',backend);
  assert.equal(closed.mode,'lobby');
  for(const key of ['eye','aim'])for(let i=0;i<3;i++){
    assert.ok(Math.abs(high.camera[key][i]-closed.camera[key][i])<1e-8,'moved while closing');
  }
  assert.equal(high.camera.fov,closed.camera.fov);
  assert.equal(high.lens.focus,closed.lens.focus);
  assert.equal(high.lens.aperture,closed.lens.aperture);
  assert.equal(high.lens.exposure,closed.lens.exposure);
  assert.ok(Math.abs(report.images[id+'-closed'].mean-bright)<1.1,'EV changed when leaving settings');
  await page.locator('#toolbar [data-act="settings"]:visible').click();
  await move('ArrowLeft',4);
  assert.equal(await page.evaluate(()=>Legue.snapshot().prefs.exposure),0);
}
function portraitFocus(s){
  const {eye,aim}=s.camera;
  const view=aim.map((v,i)=>v-eye[i]);
  const depth=s.lens.eyes.reduce((sum,v,i)=>sum+(v-eye[i])*view[i],0)/Math.hypot(...view);
  assert.ok(s.lens.aperture>0&&Math.abs(depth-s.lens.focus)<1e-5,'portrait missed the corneal plane');
}
async function sampleHDR(page){
  // Read only: intercept the moment the live beauty FBO is unbound. Check
  // depth comparison, linear target precision and actual >1 highlights, not
  // just engine metadata. This probe is NOT used for timing measurements.
  const result=await page.evaluate(()=>{
    const state=Legue.snapshot(),gl=document.querySelector('#game canvas').getContext('webgl2');
    const old=gl.bindFramebuffer;
    let measured=null;
    gl.bindFramebuffer=function(target,next){
      if(!measured&&target===gl.FRAMEBUFFER&&gl.getParameter(gl.FRAMEBUFFER_BINDING)){
        const [, ,w,h]=gl.getParameter(gl.VIEWPORT);
        if(w===state.width&&h===state.height){
          const read=(attachment,p)=>gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER,attachment,p);
          const color=gl.COLOR_ATTACHMENT0;
          const depth=read(gl.DEPTH_ATTACHMENT,gl.FRAMEBUFFER_ATTACHMENT_DEPTH_SIZE);
          const bits=read(color,gl.FRAMEBUFFER_ATTACHMENT_RED_SIZE);
          const linear=read(color,gl.FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING)===gl.LINEAR;
          const floating=read(color,gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE)===gl.FLOAT;
          const pixels=floating?new Float32Array(4*w*h):new Uint8Array(4*w*h);
          gl.readPixels(0,0,w,h,gl.RGBA,floating?gl.FLOAT:gl.UNSIGNED_BYTE,pixels);
          let peak=0,aboveWhite=0;
          for(let i=0;i<pixels.length;i+=4){
            const value=Math.max(pixels[i],pixels[i+1],pixels[i+2]);
            if(!Number.isFinite(value))throw Error('nonfinite linear pixel');
            peak=Math.max(peak,value);if(floating&&value>1)aboveWhite++;
          }
          measured={w,h,depth,bits,linear,floating,peak,aboveWhite,
            gequal:gl.getParameter(gl.DEPTH_FUNC)===gl.GEQUAL,clear:gl.getParameter(gl.DEPTH_CLEAR_VALUE),
            complete:gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,error:gl.getError()};
        }
      }
      return old.call(gl,target,next);
    };
    try{Legue.step(0)}finally{gl.bindFramebuffer=old}
    return measured;
  });
  assert.ok(result&&result.complete&&result.linear&&result.gequal);
  assert.equal(result.clear,0);assert.equal(result.error,0);assert.equal(result.depth,24);
  if(result.floating){
    assert.equal(result.bits,16);assert.ok(result.aboveWhite>0,'no linear highlights captured');
  }else{
    assert.equal(result.bits,8);
    if(process.env.REQUIRE_HDR)assert.fail('16F rendering unavailable');
  }
  report.linear=result;
}

// Keep the actual renderer in an isolated page. Return a single injected
// backend error after a real allocation; do not try to exhaust the driver.
async function checkMirrorRollback(page,step,backend){
  if(!process.env.CHECK_MIRROR)return;
  const before=health(await step(1,0),backend);
  const check=page.locator('[data-option="reflections"]');
  const toggle=()=>page.locator('label:has([data-option="reflections"])').click();
  assert.equal(await check.isChecked(),true);
  await page.evaluate(gpu=>{
    const proto=gpu?GPUDevice.prototype:WebGL2RenderingContext.prototype;
    const method=gpu?'popErrorScope':'checkFramebufferStatus';
    const original=proto[method];
    window.injectedMirrorFault=false;
    proto[method]=function(...args){
      proto[method]=original;
      const observed=original.apply(this,args);
      window.injectedMirrorFault=true;
      return gpu?observed.then(err=>err||new GPUValidationError('Mirror test rejection')):this.FRAMEBUFFER_INCOMPLETE_ATTACHMENT;
    };
  },backend==='WebGPU');
  await toggle();
  await page.waitForFunction(()=>window.injectedMirrorFault&&
    document.querySelector('#toast').textContent.includes('Không thể đổi phản chiếu')&&
    document.querySelector('[data-option="reflections"]').checked);
  const failed=await step(2,0);
  assert.equal(failed.prefs.reflections,true);
  assert.deepEqual(health(failed,backend).pixels,before.pixels);
  assert.ok(failed.renderer.frames>before.frames);
  await toggle();
  await page.waitForFunction(()=>!Legue.snapshot().prefs.reflections);
  const off=health(await step(2,0),backend);
  assert.equal(await check.isChecked(),false);
  assert.deepEqual(off.pixels.reflection,[2,2]);
  if(backend==='WebGPU'){
    // Delay only the old wide scope. The real portrait graph completes
    // first and must get its own attempt, even when that old scope fails.
    await page.evaluate(()=>{
      const proto=GPUDevice.prototype,pop=proto.popErrorScope;
      proto.popErrorScope=function(){
        proto.popErrorScope=pop;
        const observed=pop.call(this);
        const gate=new Promise(resolve=>{window.releaseWideScope=resolve});
        return Promise.all([observed,gate]).then(([err])=>err||new GPUValidationError('Obsolete wide request'));
      };
    });
    await toggle();
    await page.waitForFunction(()=>!!window.releaseWideScope);
    await page.setViewportSize({width:375,height:667});
    const resized=health(await step(2,0),backend);
    assert.deepEqual(resized.pixels.output,[375,667]);
    assert.deepEqual(resized.pixels.reflection,[2,2]);
    await page.evaluate(()=>window.releaseWideScope());
    await page.waitForFunction(()=>Legue.snapshot().prefs.reflections);
    const retry=health(await step(2,0),backend);
    assert.deepEqual(retry.pixels.reflection,[435,774]);
    assert.equal(await check.isChecked(),true);
    report.obsoleteWideScope={injected:true,rotatedOff:resized.pixels.reflection,retriedOn:retry.pixels.reflection};
    await page.setViewportSize(viewport);
  }else{
    await toggle();
    await page.waitForFunction(()=>Legue.snapshot().prefs.reflections);
  }
  const on=health(await step(2,0),backend);
  assert.equal(await check.isChecked(),true);
  assert.deepEqual(on.pixels,before.pixels);
  report.mirrorFault??={};
  report.mirrorFault[backend]={injected:true,framesAfterFailure:failed.renderer.frames-before.frames,
    original:before.pixels.reflection,disabled:off.pixels.reflection,restored:on.pixels.reflection};
}
async function play(b){
  const {page,load,button,key,step,snapshot}=await open(b,'capture=1&quality=High');
  await load();const initial=await snapshot();
  report.gl=health(initial,'WebGL 2');
  const viewportRoundTrip=async backend=>{
    const original=health(await step(1,0),backend).pixels;
    const test={width:421,height:729};
    await page.setViewportSize(test);
    const narrow=health(await step(1,0),backend).pixels;
    assert.deepEqual(narrow.output,[test.width,test.height]);
    assert.ok(narrow.h>narrow.w);
    await page.setViewportSize(viewport);
    const restored=health(await step(1,0),backend).pixels;
    assert.deepEqual(restored,original);
    report.viewport??={};report.viewport[backend]={original,narrow,restored};
  };
  await viewportRoundTrip('WebGL 2');
  if(process.env.CHECK_RESTORE){
    // Lose only this isolated page's drawing context, not the physical adapter.
    const prior=await page.locator('#game canvas').elementHandle();
    await prior.evaluate(c=>new Promise((resolve,reject)=>{
      const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context');
      if(!ext){reject(Error('The optional context-loss test requires WEBGL_lose_context'));return}
      const timeout=setTimeout(()=>reject(Error('test context did not restore')),7000);
      c.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),80),{once:true});
      c.addEventListener('webglcontextrestored',()=>{clearTimeout(timeout);resolve()},{once:true});
      ext.loseContext();
    }));
    await page.waitForFunction(old=>document.querySelector('#game canvas')!==old,prior);
    const recovered=health(await step(1,0),'WebGL 2');
    assert.deepEqual(recovered.pixels,report.gl.pixels);
    assert.equal(recovered.quality,report.gl.quality);
    report.sameSizeRestore=true;
    await prior.dispose();
  }
  assert.equal(initial.mode,'intro');assert.equal(initial.camera.shot,'rain basin');
  await step(9,.25);await proof(page,'basin');
  assert.equal((await step(20,.25)).camera.shot,'moon gate');
  assert.equal((await step(36,.25)).camera.shot,'valley');
  await proof(page,'depth');
  assert.equal((await step(17,.25)).mode,'lobby');
  const cues=await page.evaluate(()=>Legue.cues.map(c=>c.event.type));
  assert.deepEqual(cues,['memory','memory','confirm']);
  await button('replay');assert.equal((await step()).mode,'intro');
  await key('Escape');assert.equal((await step()).mode,'lobby');
  await step(10);await sampleHDR(page);
  await button('showcase','#lobby');await step(21);
  const portrait=await proof(page,'portrait');
  assert.equal(portrait.showcase,true);portraitFocus(portrait);
  await key('Escape');await step(20);
  await button('preview','#lobby');await step(22);
  assert.equal((await snapshot()).mode,'preview');
  for(const [art,k] of [['q','q'],['w','w'],['e','e'],['r','r']]){
    await key(k);const s=await step(4);
    assert.equal(s.combat.hero.move,art);assert.equal(s.combat.hero.hp,s.combat.hero.maxHp);
  }
  await key('Escape');await step(22);
  await button('settings','#toolbar');
  await exposurePair(page,'WebGL 2','ev-gl');
  await checkMirrorRollback(page,step,'WebGL 2');
  await page.locator('[data-quality="Smooth"]').click();
  assert.equal((await step()).renderer.quality,'Smooth');
  const relief=page.locator('[data-option="relief"]');
  assert.equal(await relief.isDisabled(),true);
  assert.equal(await relief.isChecked(),false);
  await page.locator('label:has([data-option="reflections"])').click();
  assert.deepEqual((await step()).renderer.pixels.reflection,[2,2]);
  await page.locator('label:has([data-option="reflections"])').click();
  await page.locator('#exposure').press('ArrowRight');assert.ok((await step()).prefs.exposure>0);
  await page.locator('#exposure').press('ArrowLeft');
  await page.locator('[data-quality="High"]').click();
  assert.equal((await step()).renderer.quality,'High');
  assert.equal(await relief.isDisabled(),false);
  assert.equal(await relief.isChecked(),true);
  await relief.uncheck();
  assert.equal((await step()).prefs.relief,false);
  await page.locator('[data-quality="Balanced"]').click();
  assert.equal((await step()).renderer.quality,'Balanced');
  assert.equal(await relief.isDisabled(),true);
  await page.locator('[data-quality="High"]').click();
  assert.equal((await step()).prefs.relief,false);
  assert.equal(await relief.isChecked(),false);
  await relief.check();
  assert.equal((await step()).prefs.relief,true);
  await key('Escape');await step();
  await button('battle','#lobby');await step(28);
  const arena=await proof(page,'arena');
  assert.equal(arena.combat.wave,1);assert.equal(arena.combat.enemies.length,2);
  assert.equal(arena.mode,'battle');
  await key('q');
  let active;
  for(let n=0;n<24;n++){
    active=await step(1,1/60);
    if(active.combat.hitstop>0)break;
  }
  assert.equal(active.combat.hero.move,'q');assert.ok(active.combat.cooldowns.q>0);
  assert.ok(active.combat.hitstop>0,'expected a confirmed hit during Ảnh Bộ');
  await step(7,1/60);
  await key('c');const paused=await step(2);
  assert.equal(paused.mode,'photo');
  await page.mouse.move(viewport.width/2,viewport.height/2);
  await page.mouse.wheel(0,-405);await page.evaluate(()=>new Promise(requestAnimationFrame));
  const zoomed=await proof(page,'slash');
  assert.equal(zoomed.combat.time,paused.combat.time);
  assert.notDeepEqual(zoomed.camera.eye,paused.camera.eye);
  await key('h');assert.equal((await snapshot()).hidden,true);
  await key('h');await key('Escape');await key('Escape');
  const pause=await step(3);
  assert.equal(pause.mode,'pause');assert.equal(pause.combat.time,paused.combat.time);
  await button('retry','#stop');const retry=await step(27);
  assert.equal(retry.combat.wave,1);assert.equal(retry.combat.rage,0);assert.equal(retry.combat.cooldowns.q,0);
  // Use real host pointer capture, including a release over a non-game target.
  const x=viewport.width*.56,y=viewport.height*.54;
  const swings=()=>page.evaluate(()=>Legue.cues.filter(c=>c.event.type==='swing'&&c.event.actorId===0).length);
  const before=await swings();
  for(const button of ['right','middle'])await page.mouse.click(x,y,{button});
  assert.equal((await step(5)).combat.hero.move,'');
  await page.mouse.click(x,y);
  const tap=(await step(3)).combat.hero.move;
  assert.equal(tap,'attack1');
  await step(12);
  assert.equal(await swings(),before+1,'click continued after release');
  await key('Escape');await button('retry','#stop');await step(27);
  await page.mouse.move(x,y);await page.mouse.down();
  assert.equal((await step(3)).combat.hero.move,'attack1');
  await page.keyboard.down('j');
  const box=await page.locator('#toolbar [data-act="pause"]').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:4});
  await page.mouse.up();
  const overlap=await step(7);
  assert.equal(overlap.mode,'battle');assert.equal(overlap.combat.hero.move,'attack2');
  await page.keyboard.up('j');
  await step(16);
  assert.equal(await swings(),before+3,'mouse or key remained held');
  await key('Escape');await button('retry','#stop');await step(27);
  await page.mouse.move(x,y);await page.mouse.down();
  await step(3);await key('Escape');assert.equal((await step()).mode,'pause');
  await key('Escape');await step(15);
  await page.mouse.up();
  assert.equal(await swings(),before+4,'pause did not clear a held pointer');
  report.pointer={tap,overlap:overlap.combat.hero.move,observedSwings:await swings()-before};
  await key('Escape');await button('retry','#stop');await step(27);
  await key('w');assert.equal((await step(3)).combat.hero.move,'w');
  await key('Escape');await button('lobby','#stop');await step(23);
  if(report.gl.webgpuAvailable){
    await button('settings','#toolbar');await page.locator('[data-quality="Ultra"]').click();
    await page.waitForFunction(()=>!Legue.snapshot().loading);
    await key('Escape');
    report.ultra=health(await step(4),'WebGPU');
    assert.equal(report.ultra.linearTarget,'RGBA16F');
    await proof(page,'ultra','WebGPU');
    await viewportRoundTrip('WebGPU');
    await button('settings','#toolbar');await exposurePair(page,'WebGPU','ev-gpu');
    await checkMirrorRollback(page,step,'WebGPU');
    await page.locator('[data-quality="Balanced"]').click();
    await key('Escape');health(await step(4),'WebGL 2');
  }else if(process.env.REQUIRE_WEBGPU)assert.fail('WebGPU unavailable');
  assert.equal(await page.evaluate(()=>localStorage.getItem('LegueOfSm.settings.v1')),null,'capture changed player settings');
  await page.close();
}
async function unavailableGPU(b){
  const {page,load,step,button,key}=await open(b,'capture=1&quality=Ultra',{viewport:{width:375,height:667},hasTouch:true,isMobile:true});
  await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
  await load();const actual=health(await step(5),'WebGL 2');
  assert.equal(actual.webgpuAvailable,false);assert.ok(['Balanced','Cinema'].includes(actual.quality));
  report.fallback=actual.quality;
  await button('skip');await step(10);
  await button('settings','#toolbar');
  assert.ok(await page.locator('[data-quality="Ultra"]').isDisabled());
  await page.locator('[data-tab="controls"]').click();
  await page.locator('[data-layout="wasd"]').click();await key('Escape');await step();
  await button('preview','#lobby');await step(25);
  await proof(page,'narrow');
  await key('Escape');await step(25);
  await button('battle','#lobby');await step(28);
  assert.equal(await page.locator('#battle [data-key="w"]').textContent(),'F');
  await page.keyboard.down('w');await page.keyboard.down('a');
  const moving=await step(8);
  await page.keyboard.up('w');await page.keyboard.up('a');
  assert.ok(moving.combat.hero.x<-.2&&moving.combat.hero.z<-.2);
  assert.equal(moving.combat.cooldowns.w,0);
  await key('f');assert.equal((await step(3)).combat.hero.move,'w');
  await page.close();
}
async function checkSavedMirror(page,snapshot,button){
  const toggle=()=>page.locator('label:has([data-option="reflections"])').click();
  const check=async(value,tier)=>{
    await page.waitForFunction(([expected,quality])=>{
      const s=Legue.snapshot();
      return !s.loading&&s.renderer.draws>10&&s.renderer.quality===quality&&s.prefs.reflections===expected&&
        (s.renderer.pixels.reflection[0]>2)===expected&&
        JSON.parse(localStorage.getItem('LegueOfSm.settings.v1'))?.reflections===expected;
    },[value,tier]);
    assert.equal(await page.locator('[data-option="reflections"]').isChecked(),value);
    return health(await snapshot(),tier==='Ultra'?'WebGPU':'WebGL 2').pixels.reflection;
  };
  const reload=async()=>{
    await page.reload();await page.waitForFunction(()=>window.Legue?.snapshot);
    assert.equal((await snapshot()).mode,'lobby');
    await button('settings','#toolbar');
  };
  await button('settings','#toolbar');
  await page.locator('[data-quality="Balanced"]').click();
  await page.waitForFunction(()=>Legue.snapshot().prefs.quality==='Balanced');
  await toggle();
  const disabled=await check(false,'Balanced');
  await reload();assert.deepEqual(await check(false,'Balanced'),disabled);
  const tier=(await snapshot()).renderer.webgpuAvailable?'Ultra':'Balanced';
  if(tier==='Ultra'){
    await page.locator('[data-quality="Ultra"]').click();
    assert.deepEqual(await check(false,tier),disabled);
  }
  await toggle();
  const enabled=await check(true,tier);
  await reload();assert.deepEqual(await check(true,tier),enabled);
  await page.locator('[data-quality="Balanced"]').click();
  report.savedMirror={disabled,enabled,tier,returned:await check(true,'Balanced')};
  await page.keyboard.press('Escape');
}
async function checkSavedReadout(page,snapshot,button){
  // This ordinary, motion-reduced profile has no capture API. A mark must
  // originate in a confirmed live hit, not in the settings panel or elapsed time.
  const marks=page.locator('.damage-stamps span:not([hidden])');
  const toggle=()=>page.locator('label:has([data-option="hitNumbers"])').click();
  const persisted=expected=>page.waitForFunction(value=>
    Legue.snapshot().prefs.hitNumbers===value&&
    JSON.parse(localStorage.getItem('LegueOfSm.settings.v1'))?.hitNumbers===value,expected);
  const reload=async expected=>{
    await page.reload();await page.waitForFunction(()=>window.Legue?.snapshot);
    assert.equal((await snapshot()).mode,'lobby');
    await persisted(expected);
    assert.equal(await marks.count(),0);
  };
  assert.equal((await snapshot()).prefs.hitNumbers,false);
  await button('settings','#toolbar');
  if((await snapshot()).prefs.audio)await page.locator('label:has([data-option="audio"])').click();
  await toggle();await persisted(true);await reload(true);
  const state=await snapshot();
  assert.equal(state.prefs.audio,false);
  assert.equal(state.prefs.reducedMotion,true);
  await button('battle','#lobby');
  await page.keyboard.down('j');
  let first;
  try{
    await marks.first().waitFor({state:'visible'});
    first=await marks.first().textContent();
    assert.match(first,/^[1-9]\d*$/);
  }finally{await page.keyboard.up('j')}
  await page.keyboard.press('Escape');
  assert.equal((await snapshot()).mode,'pause');
  assert.equal(await marks.count(),0);
  await button('lobby','#stop');
  await button('settings','#toolbar');
  assert.equal(await page.locator('[data-option="hitNumbers"]').isChecked(),true);
  await toggle();await persisted(false);await reload(false);
  report.savedReadout={firstWhileMuted:Number(first),motionReduced:true,offAfterReload:true};
}
async function realTime(b){
  // Exercise real RAF and lifecycle events; diagnostics exposes no game commands.
  const {page,load,snapshot,key,button}=await open(b,'diagnostics=1',{reducedMotion:'reduce'});
  await load();
  assert.equal((await snapshot()).mode,'lobby');
  assert.equal(await page.evaluate(()=>typeof Legue.action),'undefined');
  if(process.env.CHECK_MIRROR)await checkSavedMirror(page,snapshot,button);
  if(process.env.CHECK_DAMAGE)await checkSavedReadout(page,snapshot,button);
  await button('battle','#lobby');
  await page.waitForFunction(()=>Legue.snapshot().combat.time>.18);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(()=>Legue.snapshot().combat.hero.x>.3);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.equal((await snapshot()).mode,'pause');
  await page.keyboard.up('ArrowRight');await key('Escape');
  await page.waitForFunction(()=>Legue.snapshot().combat.time>.7);
  await key('c');assert.equal((await snapshot()).mode,'photo');
  const download=page.waitForEvent('download');await key('s');
  const image=await download;assert.equal(await image.failure(),null);
  const bytes=fs.readFileSync(await image.path());assert.equal(bytes.subarray(1,4).toString(),'PNG');
  assert.ok(bytes.length>8192);
  report.pngBytes=bytes.length;
  await page.close();
}
(async()=>{
  const b=await launch();
  try{
    report.browser=b.version();await play(b);await unavailableGPU(b);await realTime(b);
    assert.deepEqual(report.errors,[]);
    console.log(JSON.stringify({browser:report.browser,package:report.package,
      gl:report.gl.renderer,linear:report.linear,webgpu:report.ultra?.renderer||'unavailable',
      fallback:report.fallback,pngBytes:report.pngBytes,shots:Object.keys(report.images),errors:report.errors},null,2));
  }finally{
    if(out)fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
    if(report.errors.length)console.error(report.errors.slice(0,6));
    await b.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
