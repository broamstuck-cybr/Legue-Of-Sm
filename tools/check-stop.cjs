// Optional, isolated WebGL regression. This exercises the normal RAF loop,
// never capture=1 or a game-state override. It is not an FPS measurement.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {launch,file}=require('./browser.cjs');
const entry=process.argv[2]||'Legue-Of-Sm.html';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const base=path.join('evidence','local');
fs.mkdirSync(base,{recursive:true});
const dir=fs.mkdtempSync(path.join(base,'stop-'));
const report={entry:hash(fs.readFileSync(entry)),holds:[],errors:[]};
console.log(dir);

(async()=>{
  const browser=await launch();
  try{
    const wide={width:1280,height:720};
    const page=await browser.newPage({viewport:wide,deviceScaleFactor:1,offline:true,reducedMotion:'no-preference'});
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>report.errors.push(e.message));
    page.on('request',r=>{if(/^https?:/i.test(r.url()))report.errors.push('unexpected network request')});
    await page.addInitScript(()=>localStorage.setItem('LegueOfSm.settings.v1','{"quality":"Balanced"}'));
    await page.goto(file(entry)+'?diagnostics=1');
    await page.waitForFunction(()=>window.Legue?.timings);
    await page.evaluate(()=>document.fonts.ready);
    const wait=ms=>page.evaluate(ms=>new Promise(done=>{
      const start=performance.now();
      function tick(now){if(now-start>=ms)done();else requestAnimationFrame(tick)}
      requestAnimationFrame(tick);
    }),ms);
    const snapshot=()=>page.evaluate(()=>Legue.snapshot());
    const shoot=key=>page.screenshot({path:path.join(dir,key+'.png')});
    const activate=act=>page.locator('#stop [data-act='+act+']').click();
    async function hold(key,mode='pause'){
      await page.waitForFunction(()=>document.getElementById('toast').hidden);
      await wait(560);
      const into=await snapshot(),a=await shoot(key);
      await wait(520);
      const stable=await snapshot(),b=await shoot(key+'-later');
      assert.equal(stable.mode,mode);
      assert.equal(into.mode,mode);
      assert.equal(stable.renderer.backend,'WebGL 2');
      assert.deepEqual(stable.renderer.errors,[]);
      assert.deepEqual(stable.combat,into.combat);
      assert.equal(stable.clock,into.clock);
      assert.equal(stable.renderer.frames,into.renderer.frames,key+' kept submitting');
      assert.equal(hash(b),hash(a),key+' pixels changed while held');
      // A deliberately synthetic signal exercises re-presentation of the same
      // scene. It is not proof of a physical navigation or browser tab switch.
      await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
      await wait(225);
      const fresh=await snapshot(),c=await shoot(key+'-fresh');
      assert.equal(fresh.renderer.frames,stable.renderer.frames+1);
      assert.equal(hash(c),hash(a),key+' pixels differ on fresh render');
      report.holds.push({key,mode,clock:into.clock,frames:[into,stable,fresh].map(s=>s.renderer.frames),
        output:fresh.renderer.pixels.output,hash:hash(a)});
      return fresh;
    }
    await page.keyboard.press('Escape');
    await page.locator('#lobby [data-act=battle]').click();
    await page.waitForFunction(()=>Legue.snapshot().combat.time>.2);
    await page.keyboard.press('Escape');
    const original=await hold('wide');
    await page.setViewportSize({width:421,height:729});
    const narrow=await hold('portrait');
    assert.deepEqual(narrow.renderer.pixels.output,[421,729]);
    assert.ok(narrow.renderer.frames>original.renderer.frames);
    await page.setViewportSize(wide);
    const restored=await hold('wide-again');
    assert.deepEqual(restored.renderer.pixels.output,[1280,720]);
    assert.equal(report.holds[0].hash,report.holds[2].hash);
    await activate('settings');
    await page.locator('#exposure').focus();await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>Legue.snapshot().prefs.exposure>0);
    await page.keyboard.press('Escape');
    const updated=await hold('exposure');
    assert.ok(updated.lens.exposure>0);
    assert.notEqual(report.holds[2].hash,report.holds[3].hash);
    await activate('retry');
    await page.waitForFunction(()=>Legue.snapshot().mode==='battle'&&Legue.snapshot().combat.time>.12);
    await page.keyboard.down('j');
    await page.waitForFunction(()=>Legue.snapshot().mode==='defeat');
    await page.keyboard.up('j');
    await hold('loss','defeat');
    await activate('retry');
    await page.waitForFunction(()=>Legue.snapshot().mode==='battle'&&Legue.snapshot().combat.time>.12);
    const next=await snapshot();
    assert.ok(next.combat.hero.hp>0);
    assert.ok(next.renderer.frames>report.holds.at(-1).frames[2]);
    assert.equal(report.entry,hash(fs.readFileSync(entry)));
    assert.deepEqual(report.errors,[]);
    report.passed=true;
    console.log('PASS',report.entry,report.holds.map(t=>t.key).join(', '));
  }finally{
    fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
