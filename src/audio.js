// Legue Of Sm | a small, entirely synthesized soundstage. No files, timers or autoplay.
// Call unlock() in pointerdown/keydown. output is the post-volume node for game captures.
const limit = (v, lo=0, hi=1) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
const scenes = { // wind, rain, distant temple, nearby tile drops
  intro: [.69, .76, .21, .85], lobby: [1, 1, 1, .51], battle: [.72, .48, .38, .28],
  preview: [.72, .7, .61, .35], photo: [.6, .65, .65, .47], pause: [.17, .19, .1, .13],
  settings: [.37, .4, .35, .21], victory: [.76, .65, 1, .38], defeat: [.71, .52, .42, .32]
};
// Sparse 16-beat phrase in D minor pentatonic; rests let the space breathe.
const motif=[293.66, 0, 440, 523.25, 0, 392, 0, 0, 293.66, 220, 0, 261.63, 0, 0, 0, 0];
const cues={
  swing:'slash', windup:'telegraph', dodge:'evade', ultimate:'ult', wave:'wave',
  hurt:'hurt', jump:'jump', land:'land', death:'death', won:'win', lost:'lose',
  tap:'ui', confirm:'confirm', enter:'transition', return:'transition', scroll:'ui',
  cinematic:'reveal', step:'step', parry:'parry'
};
const gain = (ctx, target, value=1) => {
  const g = ctx.createGain(); g.gain.value=value; g.connect(target); return g;
};
function ramp(param, value, now, duration) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
  else { const v=param.value; param.cancelScheduledValues(now); param.setValueAtTime(v,now); }
  param.linearRampToValueAtTime(value, now+duration);
}

export class Soundtrack {
  constructor({volume=.85, muted=false, worldFirst=true, scene='lobby'}={}) {
    this.volume = limit(volume);
    this.muted = !!muted;
    this.worldFirst = !!worldFirst;
    this.scene = Object.hasOwn(scenes, scene) ? scene : 'lobby';
    this.ctx = this.output = this.film = null;
    this.live = new Set();
    this.last = new Map();
    this.seed = 0x3291bc9d;
  }
  // Keep sound variation independent of game logic and deterministic across fresh runs.
  rand() {
    let s=this.seed; s^=s<<13; s^=s>>>17; s^=s<<5;
    return (this.seed=s>>>0)/4294967296;
  }
  unlock() {
    if (this.disposed) return Promise.resolve(false);
    try {
      if (!this.ctx || this.ctx.state==='closed') {
        const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
        if (!AC) return Promise.resolve(false);
        this.init(new AC({latencyHint:'interactive'}));
      }
      const ctx=this.ctx;
      return (ctx.state==='running' ? Promise.resolve() : ctx.resume())
        .then(()=>!this.disposed && ctx.state==='running', ()=>false);
    } catch {
      // An unavailable device or autoplay restriction must not break game input.
      this.ctx?.close?.().catch(()=>{});
      this.ctx=this.output=null;
      return Promise.resolve(false);
    }
  }
  init(ctx) {
    this.ctx=ctx;
    this.output=gain(ctx, ctx.destination, 0);
    // Safety soft knee. The normal mix stays below the bend; heavy bursts cannot exceed it.
    const ceiling=ctx.createWaveShaper();
    ceiling.curve=Float32Array.from({length:2049}, (_,i)=>.8*Math.tanh((i/1024-1)*1.35));
    ceiling.connect(this.output);
    this.sum=ceiling;
    this.fx=this.room(ceiling);
    this.bed=gain(ctx,ceiling);
    this.layers=scenes.lobby.map(()=>gain(ctx,this.bed,0));

    const rate=24000;
    this.noise=ctx.createBuffer(1,rate*2,rate);
    const white=this.noise.getChannelData(0);
    for (let i=0;i<white.length;i++) white[i]=this.rand()*2-1;
    for (const side of [-1,1]) {
      const pan=ctx.createStereoPanner(); pan.pan.value=side*.76; pan.connect(this.layers[1]);
      // Unequal loop lengths prevent a metronomic rain pattern; circular indexing preserves tails.
      const count=side<0 ? 92573 : 108167, drops=ctx.createBuffer(1,count,rate);
      const data=drops.getChannelData(0);
      for (let i=0;i<270;i++) {
        const at=Math.floor(this.rand()*count), size=this.rand(), bright=1200+2600*this.rand();
        const dt=2*Math.PI*bright/rate, amplitude=.015+.135*size**4;
        let tail=amplitude, phase=0;
        for (let j=0;j<630;j++) {
          phase+=dt*(1+.0012*j);
          data[(at+j)%count]+=(.45*Math.sin(phase)+this.rand()-.5)*tail*Math.min(1,j/7);
          tail*=.987;
        }
      }
      const rain=ctx.createBufferSource(); rain.buffer=drops; rain.loop=true; rain.connect(pan); rain.start();
      const band=ctx.createBiquadFilter();
      band.type='bandpass'; band.frequency.value=side<0?320:460; band.Q.value=.46;
      const gust=ctx.createOscillator(); gust.frequency.value=side<0 ? .083:.123;
      gust.connect(gain(ctx,band.frequency,145)); gust.start();
      const breeze=ctx.createStereoPanner(); breeze.pan.value=side*.62;
      breeze.connect(gain(ctx,this.layers[0],.095)); band.connect(breeze);
      const wind=ctx.createBufferSource(); wind.buffer=this.noise; wind.loop=true;
      wind.playbackRate.value=side<0 ? .791:1.047; wind.connect(band); wind.start(0,side<0 ? .17:.84);
    }
    // A separate, sparse close layer plays little drops from one side of the stone arch,
    // not a rhythmic thunder loop. Each damped tile resonance is hand-spaced in time.
    this.makeTileDrips(ctx,rate,[-.37, .48]);
    // Low, slowly beating fifths. A separate bed bus ducks these under strong combat cues.
    for (const [hz,amp] of [[73.42,.015],[110,.012],[146.83,.009],[147.15,.008],[220.23,.004]]) {
      const tone=ctx.createOscillator(); tone.frequency.value=hz;
      tone.connect(gain(ctx,this.layers[2],amp)); tone.start();
    }
    this.mix(); this.setScene(this.scene);
  }
  room(target, record=null) {
    const c=this.ctx, direct=gain(c,target);
    const early=c.createDelay(.25), late=c.createDelay(.25);
    early.delayTime.value=.061; late.delayTime.value=.109;
    const wall=c.createBiquadFilter();
    wall.type='lowpass'; wall.frequency.value=2200;
    // Finite reflections, not feedback. Isolate film reflections from shared gameplay FX.
    direct.connect(wall); wall.connect(early); wall.connect(late);
    const taps=[gain(c,target,.13),gain(c,target,.075)];
    early.connect(taps[0]); late.connect(taps[1]);
    if(record)record.push(direct,wall,early,late,...taps);
    return direct;
  }
  filmRoom() {
    if(this.film)return this.film;
    const out=gain(this.ctx,this.sum), nodes=[out];
    return this.film={out,nodes,in:this.room(out,nodes),voices:new Set(),cut:false};
  }
  cutFilm() {
    const room=this.film;
    if(!room)return;
    this.film=null; room.cut=true;
    const now=this.ctx.currentTime;
    // Both direct and echoed film audio fade on leaving intro; lobby routing stays untouched.
    ramp(room.out.gain,0,now,.085);
    if(!room.voices.size)this.releaseFilm(room);
    for(const src of room.voices){
      try{src.stop(now+.09)}catch{/* Already ended before the DOM dispatched its cleanup. */}
    }
  }
  releaseFilm(room) {
    for(const n of room.nodes)n.disconnect();
    room.nodes.length=0;
  }
  makeTileDrips(ctx,rate,sides) {
    for (let side=0;side<sides.length;side++) {
      const seconds=side ? 8.91 : 7.83, count=Math.round(seconds*rate);
      const drops=ctx.createBuffer(1,count,rate), wave=drops.getChannelData(0);
      const fall=side ? [.33,2.01,3.01,5.47,6.94,7.21] : [.78,1.05,3.17,4.92,5.52,7.14];
      for (const when of fall) {
        const i0=Math.round(when*rate), duration=rate*(.14+this.rand()*.07);
        const pitch=630+this.rand()*380, bright=1790+this.rand()*720, amp=.05+this.rand()*.018;
        for (let i=0;i<duration;i++) {
          const t=i/rate, a=2*Math.PI*t;
          const stone=Math.sin(a*pitch)*Math.exp(-t*38);
          const transient=(.37*Math.sin(a*(bright-185*t))+.52*(this.rand()*2-1))*Math.exp(-t*163);
          wave[(i+i0)%count]+=amp*Math.min(1,i/10)*(stone+transient);
        }
      }
      const p=ctx.createStereoPanner(); p.pan.value=sides[side]; p.connect(this.layers[3]);
      const src=ctx.createBufferSource(); src.buffer=drops; src.loop=true; src.connect(p); src.start();
    }
  }
  setWorldFirst(on) { this.worldFirst=!!on; this.setScene(this.scene); }
  mix() {
    if (this.output) ramp(this.output.gain,this.muted?0:this.volume**2,this.ctx.currentTime,.018);
  }
  setEnabled(on) { this.muted=!on; this.mix(); }
  setVolume(volume) { this.volume=limit(volume); this.mix(); }
  setScene(scene) {
    if (!Object.hasOwn(scenes,scene)) return;
    if(this.scene==='intro'&&scene!=='intro'&&this.ctx)this.cutFilm();
    this.beat=0;
    this.nextNote=(this.ctx?.currentTime||0)+.69;
    this.scene=scene;
    const levels=scene==='intro'&&!this.worldFirst ? [1.1,.8,1.4,.24] : scenes[scene];
    if (this.ctx) this.layers.forEach((l,i)=>ramp(l.gain,levels[i],this.ctx.currentTime,
      scene==='pause' ? .1 : scene==='intro'&&this.worldFirst ? 1.4 : .65));
  }
  update(dt, mode) {
    if (mode!==this.scene) this.setScene(mode);
    const c=this.ctx;
    if (!c || (c.state!=='running' && typeof c.startRendering!=='function') || dt<=0 || this.muted || !this.volume) return;
    if (mode==='intro'&&this.worldFirst || mode!=='intro'&&mode!=='lobby'&&mode!=='victory') return;
    const now=c.currentTime;
    if (now < this.nextNote-.09) return;
    // A restored, previously hidden page must never flush an entire phrase at once.
    const when=Math.max(now,this.nextNote);
    const note=motif[this.beat];
    if (note && this.live.size<48) {
      for (const [ratio,level,tail] of [[1,.042,2.42],[2.01,.011,.85],[3.1,.006,.35]]) {
        const osc=c.createOscillator(), env=gain(c,this.layers[2],0);
        osc.frequency.value=note*ratio;
        env.gain.setValueAtTime(0,when);
        env.gain.linearRampToValueAtTime(level,when+.018);
        env.gain.exponentialRampToValueAtTime(.00003,when+tail);
        osc.connect(env); this.live.add(osc);
        osc.onended=()=>{ this.live.delete(osc); osc.disconnect(); env.disconnect(); };
        osc.start(when); osc.stop(when+tail);
      }
    }
    this.beat=(this.beat+1)%motif.length;
    this.nextNote=when+.825;
  }
  play(event) {
    const {type,move,x=0,heavy=false}=typeof event==='string'?{type:event}:event||{};
    const stage=move==='attack3'?2:move==='attack2'||move==='air2'?1:0;
    const pan=limit(x/17,-.8,.8);
    if (type==='memory') this.sound('memory',move==='echo'?1:0,pan);
    else if (type==='hit') this.sound(heavy?'heavy':'hit',stage,pan);
    else if (type==='skill') this.sound(move==='r'?'ult':'skill',move==='w'?1:move==='e'?2:0,pan);
    else if (Object.hasOwn(cues,type)) this.sound(cues[type],stage,pan);
  }
  sound(cue,variant=0,pan=0) {
    const c=this.ctx;
    if (!c || c.state==='closed' || this.disposed || this.muted || !this.volume) return;
    const t=c.currentTime, n=limit(Math.trunc(variant),0,2);
    const cool=cue==='step' ? .105:cue==='hit' ? .033:cue==='ui' ? .055:.025;
    if (t-(this.last.get(cue)??-1)<cool || this.live.size>=64) return;
    this.last.set(cue,t);
    const film=this.scene==='intro' && (cue==='memory' || cue==='reveal') ? this.filmRoom() : null;
    const p=c.createStereoPanner(); p.pan.value=limit(pan,-1,1); p.connect(film?.in||this.fx);
    let eventVoices=0;
    const pitch=cue==='memory'?1:.97+this.rand()*.06, level=.92+this.rand()*.12;
    // Filter sweeps for air and grit; modal oscillators for metal, body and temple resonance.
    const voice=(kind,from,to,vol,len,attack=.004,delay=0,q=.8)=>{
      if (this.live.size>=64) return;
      const at=t+delay, end=at+len, g=gain(c,p,0), env=g.gain;
      env.setValueAtTime(0,at);
      env.linearRampToValueAtTime(vol*level,at+attack);
      env.exponentialRampToValueAtTime(.00008,end-.002);
      env.linearRampToValueAtTime(0,end);
      const noise=kind==='noise';
      const src=noise?c.createBufferSource():c.createOscillator();
      let freq, filter;
      if (noise) {
        const f=filter=c.createBiquadFilter(); f.type='bandpass'; f.Q.value=q; freq=f.frequency;
        src.buffer=this.noise; src.loop=true; src.connect(f); f.connect(g);
      } else { src.type=kind; freq=src.frequency; src.connect(g); }
      freq.setValueAtTime(from*pitch,at);
      freq.exponentialRampToValueAtTime(to*pitch, at+Math.min(len*.74,attack+.19));
      this.live.add(src); film?.voices.add(src); eventVoices++;
      src.onended=()=>{
        this.live.delete(src); src.disconnect(); filter?.disconnect(); g.disconnect();
        if(!--eventVoices)p.disconnect();
        if(film){film.voices.delete(src);if(film.cut&&!film.voices.size)this.releaseFilm(film);}
      };
      if (noise) src.start(at,this.rand()*1.9); else src.start(at);
      src.stop(end+.001);
    };
    const air=(...a)=>voice('noise',...a), tone=(...a)=>voice('sine',...a);
    const bell=(hz,amp,delay=0,decay=1)=>{
      tone(hz,hz*.998,amp,decay,.005,delay);
      tone(hz*2.021,hz*2.017,amp*.36,decay*.62,.003,delay+.003);
      tone(hz*3.73,hz*3.72,amp*.15,decay*.37,.003,delay+.007);
    };
    const duck=(v=.4,d=.45)=>{
      const a=this.bed.gain; ramp(a,v,t,.022); a.linearRampToValueAtTime(1,t+d);
    };
    switch (cue) {
      case 'slash':
        p.pan.setValueAtTime(p.pan.value,t);
        p.pan.linearRampToValueAtTime(limit(p.pan.value+(n===1?-.55:.55),-1,1),t+.13);
        air([1850,650,2700][n],[260,2900,145][n],.52,.24+n*.043,.034);
        air(3800,660,.24,.18,.026,.021,2);
        tone([540,620,340][n],125,.076,.19,.012,.015);
        // A frail, inharmonic hiss above the broader motion rather than constant bright ringing.
        air(6100,1940,.144,.22,.009,.036,3.8);
        tone([1919,2267,1575][n],858,.038,.198,.007,.031);
        if (n===2) { bell(733,.04,.063,.7); duck(); }
        break;
      case 'heavy': case 'hit': {
        const heavy=cue==='heavy'||n===2;
        const f=[1760,2200,1320][n];
        air(4900,440,.58,.13,.002); air(660,120,.66,heavy ? .31:.18,.009,.005);
        tone(heavy?137:184,heavy?44:66,heavy ? .44:.31,heavy ? .41:.19,.004);
        bell(f,.092,.002,heavy ? .67:.36);
        if (heavy) { duck(.24,.59); tone(315,79,.16,.31,.008,.04); }
        break;
      }
      case 'skill':
        duck(.32,.68);
        if (n===0) { // quick, narrow rushing pass
          air(450,4800,.52,.36,.069); air(2900,115,.6,.39,.017,.084);
          bell(880,.125,.09,.88); tone(231,67,.24,.25,.009,.095);
        } else if (n===1) { // ascending two-note lift
          air(240,2800,.63,.5,.072); tone(127,584,.11,.44,.064);
          bell(587.33,.117,.074); bell(880,.095,.163);
        } else { // three staggered circles
          for (let i=0;i<3;i++) {
            air(2400-i*280,270,.4,.34,.029,.091*i);
            tone(253-i*24,67,.16,.23,.009,.091*i);
          }
          bell(440,.14,.226,1.3);
        }
        break;
      case 'ult':
        duck(.13,1.55); air(180,4600,.63,.82,.31); tone(81,285,.14,.47,.14);
        tone(154,38,.53,1.14,.007,.32); air(2900,290,.78,.85,.012,.321);
        bell(293.66,.195,.33,2.75); bell(440,.098,.378,2.22);
        break;
      case 'jump': air(260,1220,.29,.26,.018); tone(103,175,.106,.15,.011); break;
      case 'land': air(780,230,.39,.22,.008); tone(145,56,.209,.21); break;
      case 'step': air(1050,315,.19,.105,.003); air(3200,1650,.115,.13,.009,.008); break;
      case 'hurt': tone(183,58,.32,.24); air(1900,150,.62,.23); break;
      case 'parry': air(4000,1700,.36,.108); bell(1174.66,.174,0,.91); break;
      case 'telegraph': voice('triangle',152,261,.091,.44,.115); air(610,1200,.16,.46,.15); break;
      case 'death': air(2200,480,.43,1,.018); tone(127,47,.17,.52); break;
      case 'transition': air(220,2000,.32,.8,.22); tone(140,58,.19,.79,.073,.18); break;
      case 'memory': {
        // Opening: water on an old tile, then a very distant low bell. The echo is an
        // answer from deeper in the ruins, not a hit or a score sting.
        const echo=n===1;
        p.pan.value=echo ? .21 : -.22;
        air(2840,1530,echo ? .039:.067,.19,.004,.02,2.2);
        tone(echo?590:732,echo?480:610,.035,.18,.003,.028);
        const onset=echo ? .74:.51, base=echo?110:146.83;
        tone(base,base*.997,echo ? .078:.063,echo?4.4:3.8,.25,onset);
        tone(base*2.009,base*2,.022,2.73,.12,onset+.045);
        tone(base*2.71,base*2.707,.008,1.34,.075,onset+.061);
        // A second faint arrival, quiet enough to give the picture a stretch of open air.
        tone(base,base*.998,.017,2.23,.26,onset+.37);
        break;
      }
      case 'reveal':
        air(460,1300,.18,1.37,.31); tone(79,53,.196,2.19,.078,.32);
        bell(293.66,.13,.327,3.2); bell(440,.061,.5,2.9);
        break;
      case 'evade': air(2300,180,.45,.38,.032); air(650,2100,.21,.17,.016); break;
      case 'wave': tone(123,56,.23,.7,.012); bell(220,.061,.08,.85); break;
      case 'win': bell(293.66,.12,0,1.5); bell(440,.094,.19,1.8); bell(587.33,.086,.41,2.4); break;
      case 'lose': tone(131,67,.14,1.64,.056); air(920,180,.19,1.4,.08); break;
      case 'ui': bell(880,.048,0,.35); break;
      case 'confirm': bell(587.33,.067,0,.48); bell(880,.049,.065,.59); break;
      default: p.disconnect(); this.last.delete(cue); return;
    }
  }
  destroy() {
    this.disposed=true;
    this.output?.disconnect();
    this.ctx?.close?.().catch(()=>{});
    this.live.clear(); this.last.clear();
    this.ctx=this.output=this.sum=this.film=this.fx=this.bed=this.layers=this.noise=null;
  }
}
