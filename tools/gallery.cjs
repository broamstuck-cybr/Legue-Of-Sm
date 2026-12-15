// Public-input, fixed-clock visual critique. No actor/camera state writes,
// no patched app code and no network. This is intentionally NOT an FPS test.
const {launch,file}=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const digest=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const entry=process.argv[2]||'Legue-Of-Sm.html';
const packageSHA=()=>digest(fs.readFileSync(entry));
const quality=process.env.QUALITY||'Balanced';
const reduced=!!process.env.REDUCED,duelTouch=!!process.env.TOUCH_DUEL;
const detailed=!!process.env.CUT_FRAMES,turn=!!process.env.RIGHT_FIRST;
const interrupt=!!process.env.CHECK_MODAL;
const holdMouse=!!process.env.MOUSE_ATTACK;
const auditLayout=!!process.env.CHECK_LAYOUT;
// CSS scale and safe-area emulation, not a claim of physical OS text zoom.
const scale=+(process.env.ROOT_TEXT||100), dpr=+(process.env.SCREEN_DPR||1);
const enlarge=scale!==100||!!process.env.SAFE_AREA;
const surfacePairs=!!process.env.CHECK_SURFACE;
const scenic=!!process.env.INTRO_ONLY;
const showDamage=!!process.env.CHECK_DAMAGE;
const inspectGuard=!!process.env.CHECK_IMPACT;
const inspectPaving=surfacePairs&&!!process.env.FLOOR_ONLY;
const tracePaving=surfacePairs&&!!process.env.SLASH_FRAMES;
const wetViews=new Set(['basin','lobby','grazing','wide-hud','combo','finisher','ultimate-contact','oni-contact','oni-finale','phone-hud']);
const firstOnly=turn||!!process.env.FIRST_ONLY;
// Optional inclusive frame window in the real keyboard duel. No redraws
// or settings changes between entry and the last requested battle tick.
const ticks=process.env.TICK_WINDOW;
let windowRange=null;
if(ticks!==undefined){
  const match=/^(\d+):(\d+)$/.exec(ticks);
  assert.ok(match,'TICK_WINDOW needs start:end (inclusive)');
  const from=Number(match[1]),to=Number(match[2]);
  assert.ok(from<=to&&to<1750&&to-from<240,'Use at most 240 consecutive battle ticks');
  assert.ok(![scenic,surfacePairs,inspectGuard,showDamage,interrupt,auditLayout,detailed,firstOnly,
    holdMouse,process.env.PHONE_ONLY,process.env.FLOOR_ONLY,process.env.SLASH_FRAMES].some(Boolean),'Use TICK_WINDOW alone; TOUCH_DUEL and REDUCED are compatible');
  windowRange={from,to};
}
const root='evidence/local';
fs.mkdirSync(root,{recursive:true});
const dir=fs.mkdtempSync(path.join(root,'gallery-'));
const report={entrySHA256:packageSHA(),quality,clock:'fixed 60 Hz battle replay; not a hardware benchmark',
  images:{},input:[],events:[],errors:[]};
console.log(dir);
function valid(s){
  const r=s.renderer;
  assert.equal(r.complete,true);assert.deepEqual(r.errors,[]);
  assert.equal(r.quality,quality,'do not grade a fallback as the requested tier');
  assert.equal(r.backend,quality==='Ultra'?'WebGPU':'WebGL 2');
}
// A UI-only gap test missed a perfectly spaced full-width message covering
// 1001. Probe three body heights on the actor's actual world axis; this is not
// a substitute for visually checking the silhouette and weapon in the frame.
function bodyLane(camera,hero,box,viewport){
  const {eye,aim,fov}=camera;
  const [ax,ay,az]=aim.map((a,i)=>a-eye[i]);
  const l=Math.hypot(ax,ay,az),h=Math.hypot(ax,az);
  const centerX=viewport.width/2,centerY=viewport.height/2;
  const focal=centerY/Math.tan(fov*Math.PI/360);
  return [.85,1.22,1.64].map(y=>{
    const x=hero.x-eye[0],dy=hero.y+y-eye[1],z=hero.z-eye[2];
    const depth=(ax*x+ay*dy+az*z)/l;
    const sx=centerX+focal*((-az*x+ax*z)/h)/depth;
    const sy=centerY-focal*((h*dy-ay*(ax*x+az*z)/h)/l)/depth;
    return {height:y,x:sx,y:sy,gap:Math.max(sx-box.right,box.left-sx,sy-box.bottom,box.top-sy)};
  });
}
async function inspect(browser,portrait=false){
  const viewport=portrait?{width:+process.env.PHONE_WIDTH||375,height:+process.env.PHONE_HEIGHT||667}:{width:1280,height:720};
  const page=await browser.newPage({viewport,offline:true,reducedMotion:'no-preference',
    hasTouch:portrait,isMobile:portrait,deviceScaleFactor:portrait?dpr:1});
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,250))});
  page.on('request',q=>{if(/^https?:/i.test(q.url()))report.errors.push('unexpected network request')});
  await page.goto(file(entry)+'?capture=1&quality='+encodeURIComponent(quality));
  await page.waitForFunction(()=>window.Legue?.step);
  await page.evaluate(()=>document.fonts.ready);
  if(portrait&&enlarge){
    const session=await page.context().newCDPSession(page);
    const insets=viewport.width>viewport.height?{left:32,right:26,bottom:14,top:0}:{left:0,right:0,top:24,bottom:20};
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets});
    report.textScale=await page.evaluate(async scale=>{
      const root=document.documentElement,base=parseFloat(getComputedStyle(root).fontSize);
      root.style.fontSize=(base*scale/100)+'px';
      const probe=document.createElement('i');
      probe.style.cssText='position:absolute;pointer-events:none;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
      document.body.append(probe);
      const p=getComputedStyle(probe),keys=['Top','Right','Bottom','Left'];
      const measured=Object.fromEntries(keys.map(k=>[k.toLowerCase(),parseFloat(p['padding'+k])]));
      probe.remove();
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
      return {scale,base,measured,dpr:devicePixelRatio,fontSize:parseFloat(getComputedStyle(root).fontSize)};
    },scale);
    assert.deepEqual(report.textScale.measured,insets);assert.equal(report.textScale.dpr,dpr);
  }
  const step=(count=1,dt=1/60)=>page.evaluate(([count,dt])=>{
    for(let i=0;i<count;i++)Legue.step(dt);
    return Legue.snapshot();
  },[count,dt]);
  const key=k=>page.keyboard.press(k);
  const button=(el,act)=>page.locator('#'+el+' [data-act="'+act+'"]:visible').click();
  async function record(name,ui=false,dt=0){
    const sampled=await page.evaluate(async delta=>{
      Legue.step(delta);
      const state=Legue.snapshot();
      const canvas=document.querySelector('#game canvas');
      const frame=await new Promise(cb=>canvas.toBlob(cb,'image/png'));
      if(!frame)throw Error('Canvas export unavailable');
      const bm=await createImageBitmap(frame);
      const tiny=document.createElement('canvas');tiny.width=128;tiny.height=72;
      const c=tiny.getContext('2d');c.drawImage(bm,0,0,tiny.width,tiny.height);bm.close();
      const rgba=c.getImageData(0,0,128,72).data;
      let n=0,sum=0,white=0,dark=0,peak=0;
      for(let i=0;i<rgba.length;i+=4){
        const x=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];
        n++;sum+=x;white+=x>243;dark+=x<8;peak=Math.max(peak,x);
      }
      const data=await new Promise(resolve=>{
        const f=new FileReader();f.onload=()=>resolve(f.result);f.readAsDataURL(frame);
      });
      return {state,data,signal:{mean:sum/n,peak,dark:dark/n,white:white/n}};
    },dt);
    const {state:s,signal,data}=sampled;valid(s);
    const {mode,elapsed,clock,camera,lens,combat,renderer}=s;
    assert.ok(signal.mean>5&&signal.mean<245&&signal.peak>30,name+' is blank');
    const bytes=Buffer.from(data.split(',')[1],'base64');
    fs.writeFileSync(path.join(dir,name+'.png'),bytes);
    const details={mode,elapsed,clock,viewport,camera,lens,signal,combat,
      draws:renderer.draws,pixels:renderer.pixels,sha256:digest(bytes)};
    report.images[name]=details;
    if(ui){
      // Separately inspect the *real* composited page. Headless WebGPU can
      // present black in the page compositor even with valid canvas readback.
      if(renderer.backend==='WebGL 2'){
        const png=await page.screenshot({animations:'disabled'});
        fs.writeFileSync(path.join(dir,name+'-ui.png'),png);details.uiSHA256=digest(png);
      }
      const bounds=await page.evaluate(()=>[...document.querySelectorAll('#ui button')].flatMap(el=>{
        const r=el.getBoundingClientRect(),e=getComputedStyle(el);
        if(!r.width||!r.height||e.visibility!=='visible')return [];
        return [{name:el.getAttribute('aria-label')||el.textContent.trim().slice(0,42),
          x:r.x,y:r.y,w:r.width,h:r.height,scrollable:!!el.closest('.sheet-body')}];
      }));
      details.buttons=bounds;
      for(const b of bounds)assert.ok(b.x>=-2&&(b.scrollable||b.y>=-2)&&b.x+b.w<=viewport.width+2&&
        (b.scrollable||b.y+b.h<=viewport.height+2),name+': button out of viewport '+JSON.stringify(b));
    }
    fs.writeFileSync(path.join(dir,'partial.json'),JSON.stringify(report));
    console.log(name,mode,combat.wave,combat.hero.move,combat.combo,renderer.draws);
    if(surfacePairs&&(wetViews.has(name)||name==='phone-basin'||/^edge-\d+$/.test(name))){
      // Reuse the same settings action as the in-game switch; the clock stays
      // fixed even in the opening, when the settings sheet is unavailable.
      const mirror=value=>page.evaluate(value=>Legue.action('pref',{key:'reflections',value}),value);
      const relief=value=>page.evaluate(value=>Legue.action('pref',{key:'relief',value}),value);
      if(['High','Cinema','Ultra'].includes(quality)&&['basin','grazing','combo'].includes(name)){
        assert.ok(s.prefs.relief);
        try{
          await relief(false);
          const flat=await record(name+'-normal',false);
          assert.equal(flat.prefs.relief,false);
          for(const k of ['mode','clock','elapsed','combat','camera','lens'])
            assert.deepEqual(flat[k],s[k],name+': changed '+k+' while inspecting relief');
          assert.deepEqual(flat.renderer.pixels,s.renderer.pixels);
          assert.equal(flat.renderer.draws,s.renderer.draws);
        }finally{await relief(true)}
      }
      assert.equal(s.prefs.reflections,true);
      try{
        await mirror(false);
        const off=await record(name+'-matte',false);
        assert.equal(off.prefs.reflections,false);
        for(const k of ['mode','clock','elapsed','combat','camera','lens'])
          assert.deepEqual(off[k],s[k],name+': changed '+k+' while inspecting surfaces');
        assert.deepEqual(off.renderer.pixels.reflection,[2,2]);
        assert.ok(off.renderer.draws<s.renderer.draws);
      }finally{
        await mirror(true);
        const restored=await step(1,0);
        assert.deepEqual(restored.renderer.pixels,s.renderer.pixels);
      }
    }
    return s;
  }
  const drag=async(dx,dy,button='left')=>{
    const x=viewport.width*.54,y=viewport.height*.55;
    await page.mouse.move(x,y);
    await page.mouse.down({button});
    await page.mouse.move(x+dx,y+dy,{steps:7});
    await page.mouse.up({button});
    await step(1,0);
  };
  const wheel=async amount=>{
    await page.mouse.move(viewport.width*.51,viewport.height*.54);
    await page.mouse.wheel(0,amount);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await step(1,0);
  };
  const initial=await step(1,0);valid(initial);
  report.renderer=initial.renderer;
  if(scenic){
    // Maintain the release sampler's clock. A second cut can otherwise hide
    // a badly joined seam that only catches light during the first dolly.
    let at=0;
    for(const [name,time,shot] of [
      ['basin',2.25,'rain basin'],['basin-lift',4.5,'rain basin'],
      ['gate',7.25,'moon gate'],['valley',16.25,'valley'],['title',18.5,'valley']
    ]){
      await step(Math.round((time-at)*4),.25);at=time;
      const frame=await record((portrait?'phone-':'')+name,true);
      assert.equal(frame.mode,'intro');
      assert.equal(frame.camera.shot,shot);
      assert.ok(Math.abs(frame.clock-time)<1e-6);
    }
    await page.close();return;
  }
  if(portrait&&!duelTouch){
    await button('film','skip');await step(28);
    const inputInfo=()=>page.evaluate(()=>({focus:document.activeElement.dataset.act||document.activeElement.id,
      width:innerWidth,height:innerHeight,coarse:matchMedia('(pointer:coarse)').matches,dpr:devicePixelRatio}));
    report.mobile=await inputInfo();assert.ok(report.mobile.coarse);
    await record('phone-lobby',true);
    await button('toolbar','settings');await step(2);
    await record('phone-settings',true);
    if(enlarge){
      const close=page.locator('#settings [data-act="close"]');
      const box=report.close=await close.boundingBox();
      const {left,right,top}=report.textScale.measured;
      assert.ok(box.x>=left&&box.y>=top&&box.x+box.width<=viewport.width-right);
      assert.ok(box.width>=44&&box.height>=44);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      assert.ok(await page.evaluate(()=>document.querySelector('#settings').contains(document.activeElement)));
      await page.locator('#settings [data-option="showFps"]').check();
    }
    await page.locator('#settings [data-tab=controls]').click();
    await record('phone-controls',true);await key('Escape');await step(1);
    report.afterSettings=await inputInfo();
    if(enlarge)assert.equal(report.afterSettings.focus,'settings');
    await button('lobby','battle');await step(58);
    await record('phone-hud',true);
    const check=await page.evaluate(()=>{
      const selectors=['#move-pad','#touch-hit [data-val=attack]','#touch-hit [data-val=jump]',
        '#touch-hit [data-val=dodge]',...['q','w','e','r'].map(k=>'#battle .art[data-val='+k+']')];
      const targets=selectors.map(selector=>{
        const el=document.querySelector(selector),r=el.getBoundingClientRect();
        const x=r.x+r.width/2,y=r.y+r.height/2;
        return {selector,x,y,w:r.width,h:r.height,reachable:el.contains(document.elementFromPoint(x,y))};
      });
      const vitals=document.querySelector('.vitals').getBoundingClientRect(),
        tools=document.querySelector('#toolbar').getBoundingClientRect();
      // The text can overflow a fixed-size box even when its backing plate
      // clears the toolbar. Check the actual HP, name and meter extents too.
      const details=Object.fromEntries(['#hp-text','#wave','#health','#rage','#fps'].map(id=>[id,
        document.querySelector(id).getBoundingClientRect().toJSON()]));
      return {targets,details,vitals:vitals.toJSON(),tools:tools.toJSON(),
        overlap:Math.min(vitals.right,tools.right)>Math.max(vitals.x,tools.x)&&
          Math.min(vitals.bottom,tools.bottom)>Math.max(vitals.y,tools.y),
        wave:document.querySelector('#wave').textContent,
        health:document.querySelector('#health').getAttribute('aria-valuenow')};
    });
    report.touch=check;
    if(enlarge)for(const t of check.targets)assert.ok(t.w>=44&&t.h>=44,t.selector+' below 44px');
    for(const t of check.targets)assert.ok(t.reachable&&t.w>=39&&t.h>=39,t.selector);
    const native=await page.context().newCDPSession(page);
    const touch=(type,...touchPoints)=>native.send('Input.dispatchTouchEvent',{type,touchPoints});
    assert.equal(check.overlap,false,'vitals overlap toolbar');
    if(enlarge){
      const {vitals,tools,details}=check;
      for(const [name,d] of Object.entries(details)){
        assert.ok(d.width>0&&d.height>0,name+' not visible');
        if(name!=='#fps')assert.ok(d.left>=vitals.left-1&&d.right<=vitals.right+1,name+' extends beyond vitals');
        for(const obstacle of name==='#fps'?[tools,vitals]:[tools,details['#fps']]){
          const gap=Math.max(d.left-obstacle.right,obstacle.left-d.right,d.top-obstacle.bottom,obstacle.top-d.bottom);
          assert.ok(gap>=0,name+' blocked by another HUD element');
        }
      }
    }
    const [pad,attack,,,q]=check.targets;
    const stick={x:pad.x,y:pad.y,id:1},hit={x:attack.x,y:attack.y,id:2};
    const read=async n=>(await step(n)).combat.hero;
    const start=await read(0);
    await touch('touchStart',stick);
    await touch('touchMove',{...stick,x:stick.x+pad.w*.4});
    const moved=await read(11);
    await touch('touchEnd');
    const stop=await read(11),rest=await read(9);
    assert.ok(moved.x>start.x+.35,'thumb drag did not move the hero');
    assert.ok(Math.abs(stop.x-rest.x)<.01,'thumb release did not stop movement');
    await touch('touchStart',hit);
    const first=await read(3),second=await read(23);
    await touch('touchEnd');
    assert.equal(first.move,'attack1');assert.equal(second.move,'attack2');
    await record('phone-combo',true);
    await step(34);
    await page.touchscreen.tap(q.x,q.y);
    const skill=await read(8);
    assert.equal(skill.move,'q');
    await record('phone-skill',true);
    Object.assign(report.touch,{x:[start.x,moved.x,stop.x,rest.x],moves:[first.move,second.move,skill.move]});
    await button('toolbar','pause');await step(1);
    await record('phone-pause',true);
    if(enlarge){
      const {left,right,top,bottom}=report.textScale.measured;
      const actions=report.images['phone-pause'].buttons;
      assert.equal(actions.length,4,'all pause choices visible');
      for(const b of actions){
        assert.ok(b.w>=44&&b.h>=44,'small pause target: '+b.name);
        assert.ok(b.x>=left&&b.y>=top&&b.x+b.w<=viewport.width-right+.01&&
          b.y+b.h<=viewport.height-bottom+.01,'outside safe area: '+b.name);
      }
    }
    await key('Escape');assert.equal((await step()).mode,'battle');
    report.afterPause=await inputInfo();
    await key('Escape');await button('stop','retry');await step(55);
    // Two independent native contacts share a tick. Move in depth so that
    // a strike's own forward motion cannot masquerade as joystick input.
    const push={...stick,id:5},cut={...hit,id:6};
    await touch('touchStart',push,cut);
    await touch('touchMove',{...push,y:push.y-pad.w*.34},cut);
    const paired=await read(10);
    assert.equal(paired.move,'attack1');assert.ok(paired.z<-.075,'stick lost to attack');
    await touch('touchCancel');
    const reset=await read(26),stopped=await read(8);
    assert.equal(reset.move,'');assert.equal(stopped.move,'');
    assert.ok(Math.abs(stopped.z-reset.z)<.001,'stuck joystick after cancel');
    report.touch.paired={move:paired.move,z:paired.z,afterCancel:[reset.z,stopped.z]};
    await native.detach();
    await page.close();return;
  }
  if(duelTouch||reduced||turn){
    await key('Escape');await step(22);
    if(portrait&&enlarge){
      await button('toolbar','settings');
      await page.locator('#settings [data-option="showFps"]').check();
      await key('Escape');assert.ok((await step()).prefs.showFps);
    }
    if(reduced){
      await button('toolbar','settings');
      await page.locator('#settings [data-option="reducedMotion"]').check();
      await key('Escape');assert.ok((await step()).prefs.reducedMotion);
    }
  }else{
    await step(9,.25);await record('basin',true);
    await step(20,.25);await record('gate');
    await step(36,.25);
    assert.equal((await record('valley',true)).camera.shot,'valley');
    await key('Escape');await step(18);
    await record('lobby',true);
    await button('lobby','showcase');await step(43);
    await wheel(-380);await wheel(-380);
    await record('portrait',true);
    // The full-size photograph is viewed without a synthetic lens override.
    await drag(-115,-20);await record('portrait-angle');
    await key('Escape');await step(49);
    await key('c');await step();
    await drag(-182,-151,'right');await drag(0,-25);await wheel(-380);await wheel(-260);
    await record('grazing',true);
    await key('Escape');await step(3);
  }
  if(showDamage){
    await button('toolbar','settings');
    const marks=page.locator('[data-option="hitNumbers"]');
    assert.equal(await marks.isChecked(),false);
    await marks.check();
    assert.equal((await step(1,0)).prefs.hitNumbers,true);
    await key('Escape');await step(1,0);
    report.stamps={};
  }
  await button('lobby','battle');
  let current=windowRange?await page.evaluate(()=>Legue.snapshot()):await step(1,0);
  for(let i=0;i<80&&current.entry>0;i++)current=await step(1);
  assert.equal(current.entry,0);assert.equal(current.mode,'battle');
  report.reducedMotion=current.prefs.reducedMotion;
  assert.equal(report.reducedMotion,reduced);
  const firstFrame=current.renderer.frames,firstTime=current.elapsed;
  if(!windowRange)await record(duelTouch?'touch-duel':'wide-hud',true);

  // Fixed legitimate rhythm. Q must be queued immediately before J on the
  // first tick; this both requests an actual skill and exercises buffered J.
  const shots=new Map([
    [41,'combo'],[348,'finisher'],[538,'rage'],[682,'ultimate-start'],
    [690,'ultimate-cutin'],[693,'ultimate-contact'],[706,'ultimate-return'],
    [727,'ultimate-wave'],[743,'ultimate-finale'],[765,'recovery'],
    [1215,'oni-start'],[1222,'oni-cutin'],[1225,'oni-contact'],[1239,'oni-return'],
    [1278,'oni-finale'],[1304,'oni-recovery']
  ]);
  if(showDamage)shots.set(59,'overkill');
  // The same fixed input stream includes three ordinary attacks which the
  // final guard braces. Distinguish their real outcomes from the light-hit
  // cohort in the screenshots, not just by a chosen skill key.
  if(inspectGuard){
    report.contacts={};
    for(const frame of [894,993,1007])shots.set(frame,'blocked-'+frame);
  }
  const hold=async down=>{
    if(!holdMouse)return down?page.keyboard.down('j'):page.keyboard.up('j');
    if(down){
      await page.mouse.move(viewport.width*.51,viewport.height*.55);
      await page.mouse.down({button:'left'});
    }else await page.mouse.up({button:'left'});
  };
  const flow=[];
  report.attackSource=holdMouse?'primary mouse':'keyboard J';
  for(let frame=0;frame<1750&&current.mode==='battle';frame++){
    if(frame%45===0){
      const k='qwer'[(frame/45)%4];
      report.input.push({frame,k,rage:current.combat.rage});
      await key(k);
    }
    if(frame===0)await hold(true);
    if(turn&&frame===682)await page.keyboard.down('ArrowRight');
    if(turn&&frame===683)await page.keyboard.up('ArrowRight');
    // For a direct take the step and canvas.toBlob() are in one evaluation.
    // The normal gallery redraws the held pose to compare settings, which
    // can sample the next phase of the camera's damped hit response.
    current=windowRange&&frame>=windowRange.from?
      await record('tick-'+String(frame).padStart(4,'0'),false,1/60):await step();
    const {hero,enemies,time,combo,rage,cooldowns,wave,hitstop}=current.combat;
    flow.push([frame,time,wave,hero.move,hero.phase,hero.hp,hero.x,hero.y,hero.z,combo,rage,
      cooldowns,hitstop,...enemies.map(e=>[e.hp,e.x,e.y,e.z])]);
    if(windowRange){
      const count=frame+1;
      assert.equal(current.renderer.frames-firstFrame,count,'extra backend draw before tick '+frame);
      assert.ok(Math.abs(current.elapsed-firstTime-count/60)<1e-8,'clock drift at tick '+frame);
      if(frame===windowRange.to)break;
      continue;
    }
    if(auditLayout){
      if(!report.layout)report.layout={};
      const label=wave===3&&!report.layout.guard?'guard':combo>=10&&!report.layout.double?'double':'';
      if(label){
        const boxes=await page.evaluate(async()=>{
          // The entrance starts a few pixels below its final position. Check
          // the actual resting boxes; reading before layout can miss overlap.
          const toast=document.querySelector('#toast');
          if(!toast.hidden)await Promise.all(toast.getAnimations().map(a=>a.finished));
          const entries=['#combo','#toolbar','#toast','#fps','.vitals','#move-pad','#touch-hit','#battle .art-q','#battle .art-r'];
          return Object.fromEntries(entries.map(id=>{
            const node=document.querySelector(id);
            const rect=node.getBoundingClientRect();
            return [id,{...rect.toJSON(),text:node.textContent.trim().slice(0,90)}];
          }));
        });
        // Preserve the failing frame and measured boxes even on a red check.
        await record('hud-'+label,true);
        const sep={};
        report.layout[label]={frame,wave,combo,boxes,sep};
        const important=boxes[label==='double'?'#combo':'#toast'];
        assert.ok(important.width>0&&important.height>0&&important.left>=0&&important.right<=viewport.width);
        if(label==='guard')assert.match(important.text,/thế thủ/);
        for(const [name,box] of Object.entries(boxes)){
          if(!box.width||!box.height||box===important)continue;
          sep[name]=Math.max(important.top-box.bottom,box.top-important.bottom,important.left-box.right,box.left-important.right);
          assert.ok(sep[name]>=3,label+' too close to '+name+': '+sep[name].toFixed(2));
        }
        if(enlarge){
          const parts=['#combo','#toolbar','#toast','#fps','.vitals'];
          for(const [i,a] of parts.entries())for(const b of parts.slice(i+1)){
            const l=boxes[a],r=boxes[b];
            if(!l.width||!r.width)continue;
            const gap=Math.max(l.left-r.right,r.left-l.right,l.top-r.bottom,r.top-l.bottom);
            assert.ok(gap>=0,label+' overlap '+a+' and '+b+': '+gap.toFixed(1));
          }
        }
        if(label==='guard'){
          const lane=report.layout.guard.actorDistance=bodyLane(current.camera,hero,important,viewport);
          assert.ok(lane.every(p=>p.gap>=8),'guard hint covers the player: '+JSON.stringify(lane));
        }
      }
    }
    if(inspectGuard&&(frame===41||frame===348||frame===693||frame===894||frame===993||frame===1007)){
      const events=await page.evaluate(()=>Legue.cues.filter(c=>c.event.type==='hit').slice(-4));
      const last=events.at(-1);
      assert.ok(last,'missing live contact');
      if(frame===41)assert.ok(last.event.move==='attack2'&&!last.event.guarded&&!last.event.heavy);
      if(frame===693)assert.equal(last.event.move,'r');
      const batch=events.filter(hit=>hit.time===last.time);
      if(frame>=894)assert.ok(batch.some(hit=>hit.event.guarded),'no guard at frame '+frame);
      if(frame===1007){
        // A braced foe and an unbraced foe share this attack2 window.
        assert.deepEqual(batch.map(h=>[h.event.guarded,h.event.applied]),[[true,4],[false,20]]);
      }
      report.contacts[frame]=batch;
    }
    if(showDamage&&(hero.move==='r'||shots.has(frame))){
      const labels=await page.evaluate(()=>{
        const rects=s=>[...document.querySelectorAll(s)].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
        const blocked=rects('#combo,#toolbar,.vitals,#toast,#move-pad,#touch-hit,#battle .art');
        return [...document.querySelectorAll('.damage-stamps span:not([hidden])')].map(el=>{
          const r=el.getBoundingClientRect();
          const gap=Math.min(...blocked.map(b=>Math.max(b.top-r.bottom,r.top-b.bottom,b.left-r.right,r.left-b.right)));
          return {value:el.textContent,visible:r.width>0&&r.height>0,x:r.left,y:r.top,gap};
        });
      });
      assert.ok(labels.length<=3);
      for(const m of labels)assert.ok(m.visible&&m.gap>0,JSON.stringify({frame,m}));
      if(frame===41)assert.deepEqual(labels.map(m=>m.value),['74']);
      if(hero.move==='r'||['ultimate gaze','ultimate sweep'].includes(current.camera.shot))assert.deepEqual(labels,[]);
      if(frame===59&&!reduced){
        assert.equal(enemies[0].hp,0);
        assert.ok(!labels.some(l=>l.value==='106'),'uncapped damage');
      }
      report.stamps[frame]=labels;
    }
    if(hero.move==='r'||shots.has(frame)){
      report.events.push({frame,mode:current.mode,move:hero.move,phase:hero.phase,time,wave,combo,hitstop,
        rage,hero:hero.hp,foes:enemies.map(e=>e.hp),camera:current.camera,lens:current.lens});
    }
    if(interrupt&&frame===686){
      assert.equal(hero.move,'r');
      await key('Escape');
      const frozen=await step(1,.125);
      assert.deepEqual(frozen.combat,current.combat,'pause advanced the duel');
      assert.equal(frozen.mode,'pause');assert.deepEqual(frozen.lens,current.lens);
      await record('interrupted',true);
      await key('Escape');
      // A pause releases held keys, just as focus loss does during play.
      await hold(false);await hold(true);
      const resumed=await step(1,0);
      assert.equal(resumed.mode,'battle');assert.deepEqual(resumed.combat,current.combat);
      assert.deepEqual(resumed.camera,current.camera);report.resumed=true;
    }
    if(detailed&&((frame>=680&&frame<=697)||(frame>=1213&&frame<=1229))&&!shots.has(frame)){
      await record('cut-'+frame,true);
    }
    if(tracePaving&&frame>=33&&frame<=51&&frame!==41)await record('edge-'+frame);
    if(shots.has(frame)){
      if(frame===41){assert.equal(hero.move,'attack2');assert.equal(combo,3)}
      if(frame===538)assert.equal(rage,100);
      if([682,690,693,706,727,743,1215,1222,1225,1239,1278].includes(frame)){
        assert.equal(hero.move,'r');assert.equal(rage,0);
      }
      if(frame===690)assert.equal(hero.facing,turn?1:-1);
      if([690,1222].includes(frame))assert.equal(current.camera.shot,reduced?'battle':'ultimate gaze');
      if([693,1225].includes(frame))assert.equal(current.camera.shot,reduced?'battle':'ultimate sweep');
      if([765,1304].includes(frame))assert.equal(current.camera.shot,'battle');
      await record(shots.get(frame),true);
    }
    if(showDamage&&frame===59&&process.env.CHECK_OVERKILL){
      await hold(false);
      assert.deepEqual(report.stamps[59].map(n=>n.value),['92']);
      report.readoutSequence=digest(JSON.stringify(flow));
      await page.close();return;
    }
    if(showDamage&&frame===41&&process.env.CHECK_CLEAR){
      // Repeat the first 42 real ticks, so each route genuinely starts with a
      // live label rather than inheriting already-cleared state from the last.
      const stamp=page.locator('.damage-stamps span:not([hidden])');
      const check=async(action,mode,back)=>{
        assert.equal(await stamp.count(),1);
        assert.equal(await stamp.first().textContent(),'74');
        await hold(false);
        await key(action);
        assert.equal(await stamp.count(),0,'changed mode before painting');
        const modal=await step(1,0);
        assert.equal(modal.mode,mode);
        assert.equal(await stamp.count(),0,'changed mode after painting');
        await key(back);
        const resumed=await step(1,0);
        assert.equal(resumed.mode,'battle');
        assert.equal(await stamp.count(),0,'cleared label should not replay');
        assert.deepEqual(resumed.combat,current.combat);
        report.cleared.push({action,mode,back,returned:resumed.mode,hitstop:modal.combat.hitstop});
      };
      const again=async()=>{
        await key('Escape');await button('stop','retry');
        let restarted=await step(1,0);
        for(let k=0;k<80&&restarted.entry>0;k++)restarted=await step();
        assert.equal(restarted.entry,0);
        await key('q');await hold(true);
        const played=await step(42);
        assert.equal(played.combat.combo,3);
        current=played;
      };
      report.cleared=[];
      await check('Escape','pause','Escape');
      await again();await check('c','photo','Escape');
      await again();await check('h','battle','h');
      report.readoutSequence=digest(JSON.stringify(flow));
      await page.close();return;
    }
    if(inspectPaving&&frame===(tracePaving?51:41))break;
    if(firstOnly&&frame===765)break;
  }
  await hold(false);
  if(windowRange){
    assert.equal(flow.length,windowRange.to+1,'battle ended before requested window');
    const captured=Object.keys(report.images).filter(k=>k.startsWith('tick-')).length;
    assert.equal(captured,windowRange.to-windowRange.from+1);
    report.witness={...windowRange,captured,backend:current.renderer.backend,
      firstFrame,lastFrame:current.renderer.frames,
      firstTime,lastTime:current.elapsed,simulationHash:digest(JSON.stringify(flow))};
    await page.close();return;
  }
  if(inspectPaving){
    assert.equal(current.mode,'battle');
    report.paving={frames:flow.length,simulationHash:digest(JSON.stringify(flow))};
    await page.close();return;
  }
  assert.equal(current.mode,firstOnly?'battle':'victory');
  const earned=await page.evaluate(()=>Legue.cues.filter(c=>c.event.type==='ultimate'));
  assert.equal(earned.length,firstOnly?1:2);
  report.duel={frames:flow.length,hp:current.combat.hero.hp,earned,simulationHash:digest(JSON.stringify(flow))};
  if(auditLayout&&!firstOnly)assert.ok(report.layout.double&&report.layout.guard);
  if(!firstOnly)await record('victory',true);
  await page.close();
}
(async()=>{
  const browser=await launch();
  try{
    report.browser=browser.version();
    if(duelTouch||(!windowRange&&!process.env.WIDE_ONLY))await inspect(browser,true);
    if(!duelTouch&&!process.env.PHONE_ONLY)await inspect(browser);
    assert.deepEqual(report.errors,[]);
    assert.equal(packageSHA(),report.entrySHA256);
    report.passed=true;
  }finally{
    await browser.close();
    fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2));
  }
  console.log('PASS',dir,report.entrySHA256,report.duel?.simulationHash||report.witness?.simulationHash||report.paving?.simulationHash||(scenic?'landscape':'touch'));
})().catch(err=>{console.error(err);process.exitCode=1});
