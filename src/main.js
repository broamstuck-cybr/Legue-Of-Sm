import {V,PI,sin,cos,clamp,smooth,lerp,max,min} from './math.js';
import {Renderer,makeMaps,presets} from './render.js';
import {Sanctuary} from './world.js';
import {Fighters} from './character.js';
import {Combat,artTiming} from './combat.js';
import {primeOpponents,queueReinforcements} from './prime.js';
import {Effects,impactProfile} from './effects.js';
import {Soundtrack} from './audio.js';
import {Camera,entrance,YAW,focusPortrait} from './camera.js';
import {Controls,preferences,valid,save} from './controls.js';
import {UI} from './ui.js';
import {DamageReadout} from './damage-readout.js';
import {StillScene,stopPanel} from './still-scene.js';
import {DIRECTOR,CHARACTER_DIRECTOR} from './director.js';

const query=new URLSearchParams(location.search);
const measuring=query.get('diagnostics')==='1';
const capture=query.get('capture')==='1';
// The actor cut is available only to controlled, offline review. A normal player
// always starts in the rain court, with no hero plate or combat input behind it.
const study=capture&&query.get('study')==='character';
const track=study?CHARACTER_DIRECTOR:DIRECTOR,FILM=track.duration;
const host=document.querySelector('#game');
const loader=document.querySelector('#loadText');
const interactive=['lobby','battle','preview','photo'];
function fail(e){
  console.error(e);
  document.querySelector('#loading').hidden=false;
  loader.textContent='Không thể mở cảnh 3D. Hãy bật tăng tốc đồ họa và tải lại trang.';
}
class Game {
  constructor(){
    this.capture=capture;
    this.prefs=preferences(capture,query.get('quality'));
    this.mode=this.prefs.reducedMotion?'lobby':'intro';
    this.showcase=this.hidden=this.ready=this.loading=false;
    this.clock=this.elapsed=this.film=this.entry=this.fps=this.last=0;
    this.impactClock=0;this.flashTimes=new Map();this.impactAt=-1;
    this.selected='q';this.cast=null;this.cues=[];this.stack=[];this.history=[];
    this.camera=new Camera();this.effects=new Effects();
    this.audio=new Soundtrack({scene:this.mode,muted:!this.prefs.audio,worldFirst:!study});
    this.combat=new Combat(e=>this.event(e));
    this.ui=new UI(this.prefs,(name,value)=>this.action(name,value));
    this.controls=new Controls(host,this);
    this.damage=new DamageReadout(this.ui.el.battle);
    this.still=new StillScene();
  }
  async start(){
    const p=this.prefs;
    const size=p.quality==='Smooth'||(p.quality==='Auto'&&((navigator.deviceMemory||8)<4||innerWidth<590))?512:1024;
    const maps=makeMaps(size);
    this.world=new Sanctuary();this.figures=new Fighters(size===512);
    loader.textContent='Đang khắc vân đá…';
    const materialMaps=await primeOpponents(maps,this.figures);
    this.reservePending=this.figures.compact;
    const r=this.renderer=new Renderer(host,materialMaps,p);
    r.onStatus=message=>{if(message)this.ui.toast(message)};
    loader.textContent='Đang thắp đèn…';
    await r.init();
    this.ready=true;
    this.step(0);
    if(capture){
      window.Legue={step:dt=>this.step(dt),snapshot:()=>this.snapshot(),action:(n,v)=>this.action(n,v),cues:this.cues};
      return;
    }
    if(measuring)window.Legue={snapshot:()=>this.snapshot(),timings:()=>this.history.slice()};
    const blur=()=>{
      this.still.forget();
      this.controls.clear();
      if(this.mode==='battle')this.action('pause');
      this.last=0;
    };
    window.addEventListener('blur',blur);
    window.addEventListener('pageshow',()=>this.still.forget());
    document.addEventListener('visibilitychange',()=>{
      this.still.forget();
      if(document.hidden){blur();this.audio.ctx?.suspend().catch(()=>{})}
      this.last=0;
    });
    window.addEventListener('pagehide',e=>{if(!e.persisted){this.stopReserve?.();this.audio.destroy()}});
    let start=0,frames=0,inPanel=false;
    const tick=stamp=>{
      try{
        if(!document.hidden){
          const dt=this.last?max(0,(stamp-this.last)*.001):0;
          this.last=stamp;
          // A compositor repaint is not a new game frame. Do not let menu
          // callbacks raise the FPS display or feed Auto resolution.
          const stopped=stopPanel(this.mode);
          if(!dt||stopped||inPanel){start=stamp;frames=0}
          inPanel=stopped;
          if(measuring&&dt>0){
            if(this.history.length>=36000)this.history.splice(0,18000);
            this.history.push([stamp,dt*1000,this.mode,this.renderer.w,this.renderer.h]);
          }
          if(stamp>=start+800){
            this.fps=1000*frames/(stamp-start);
            this.renderer.adapt(this.fps,stamp*.001);frames=0;start=stamp;
          }
          if(!stopped)frames++;
          const seconds=min(dt,.083);
          if(this.still.retained(this.mode,r)){
            this.elapsed+=seconds;
            this.audio.update(seconds,this.mode);
            this.ui.update(this.view());
          }else{
            this.step(seconds);
            this.still.remember(this.mode,r);
          }
        }
        requestAnimationFrame(tick);
      }catch(e){fail(e)}
    };
    requestAnimationFrame(tick);
  }
  play(e){
    if(!this.prefs.audio)return;
    if(typeof e==='string')e={type:e};
    if(capture)this.cues.push({time:this.elapsed,event:{...e}});
    else this.audio.play(e);
  }
  event(e){
    this.play(e);this.effects.emit(e);
    if(e.type==='hit'||e.type==='hurt'){
      this.camera.impact(e);this.flashTimes.set(e.actorId,impactProfile(e,this.impactClock));
      if(e.type==='hit')this.impactAt=this.impactClock;
    }
    if(e.type==='wave')this.damage.clear();
    if(e.type==='hit'&&this.mode==='battle'&&!this.hidden&&this.prefs.hitNumbers)this.damage.hit(e,this.elapsed);
    if(e.type==='wave'&&e.amount===3)this.ui.toast('Phá thế thủ: kỹ năng, đòn trên không hoặc đánh sau lưng.','combat');
  }
  persist(){if(!capture)save(this.prefs)}
  async preference({key,value}){
    if(!valid(key,value))return;
    if(key==='quality'){
      const request=this.qualitySeq=(this.qualitySeq||0)+1;
      this.loading=true;
      try{await this.renderer.select(value)}
      catch{this.ui.toast('Không thể đổi chất lượng. Giữ cấu hình trước.')}
      finally{if(request===this.qualitySeq)this.loading=false}
    }else if(key==='reflections'){
      try{if(!await this.renderer.setReflections(value))return}
      catch{this.ui.toast('Không thể đổi phản chiếu. Giữ cấu hình trước.');return}
    }else{
      if(key==='layout')this.controls.clear();
      this.prefs[key]=value;
      if(key==='audio'){
        this.audio.setEnabled(value);
        if(value&&!capture)this.audio.unlock();
      }
    }
    this.still.forget();
    this.persist();
  }
  change(mode,stack=false){
    this.still.forget();
    this.controls.clear();this.damage.clear();
    if(stack)this.stack.push(this.mode);
    else this.stack.length=0;
    this.mode=mode;this.hidden=false;
  }
  close(){
    this.still.forget();
    if(this.mode==='photo')this.camera.photo=null;
    this.controls.clear();this.damage.clear();this.mode=this.stack.pop()||'lobby';this.hidden=false;
  }
  lobby(skip=false){
    this.change('lobby');this.combat.reset();this.effects.clear();
    this.entry=0;this.showcase=false;this.cast=null;this.camera.reset();
    if(!skip&&!this.prefs.reducedMotion)this.camera.begin(.71);
    this.film=FILM;
    if(!skip)this.play('return');
  }
  startBattle(){
    if(this.reservePending){
      this.reservePending=false;
      this.stopReserve=queueReinforcements(this.figures);
    }
    this.change('battle');this.camera.reset();this.effects.clear();
    this.ui.toast(''); // A quick retry must not inherit the previous guard hint.
    this.showcase=false;this.cast=null;
    this.entry=this.prefs.reducedMotion?0:.8;this.camera.begin(this.entry);
    this.flashTimes.clear();this.impactAt=-1;this.combat.start();this.play('enter');
  }
  action(n,v){
    if(!this.ready)return;
    const {mode,hidden,showcase}=this;
    const result=this.dispatch(n,v);
    if(mode!==this.mode||hidden!==this.hidden||showcase!==this.showcase)this.ui.update(this.view());
    return result;
  }
  dispatch(n,v){
    const mode=this.mode,p=this.prefs;
    if(n==='hold'){
      this.controls.hold=mode==='battle'&&v;
      if(v&&mode==='battle'&&this.entry<=.18)this.combat.action('attack');
      return;
    }
    if(n==='move'){this.controls.pad=v;return}
    if(n==='input')return mode==='battle'&&this.entry<=.18&&this.combat.action(v);
    if(n==='back'){
      if(this.hidden)n='hide';
      else if(mode==='lobby')n=this.showcase?'showcase':'settings';
      else n=({intro:'skip',battle:'pause',preview:'lobby',victory:'lobby',defeat:'lobby'})[mode]||'close';
    }
    if(n==='pref')return this.preference(v);
    if(n==='audio')return this.preference({key:'audio',value:!p.audio});
    if(n==='fullscreen'){
      const result=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
      if(result)result.catch(()=>this.ui.toast('Trình duyệt không cho phép toàn màn hình.'));
      else this.ui.toast('Thiết bị không hỗ trợ toàn màn hình.');
      return;
    }
    if(n==='capture')return this.photo();
    if(n==='hide'){if(interactive.includes(mode)){this.hidden=!this.hidden;this.damage.clear()}return}
    if(n==='skip'&&mode==='intro'){this.lobby(true);this.play('confirm');return}
    if(n==='replay'&&mode==='lobby'){
      this.change('intro');this.showcase=false;this.film=0;this.camera.reset();
      this.combat.reset();this.effects.clear();if(study)this.play('cinematic');return;
    }
    if(n==='settings'&&[...interactive,'pause'].includes(mode)){this.change('settings',true);this.play('tap');return}
    if(n==='photo'&&['lobby','preview','battle'].includes(mode)){
      this.camera.freeze();this.change('photo',true);this.play('tap');return;
    }
    if(n==='pause'&&mode==='battle'){this.change('pause',true);this.play('tap');return}
    if((n==='close'||n==='resume')&&this.stack.length){this.close();this.play('tap');return}
    if(n==='showcase'&&mode==='lobby'){this.showcase=!this.showcase;this.camera.begin(p.reducedMotion?0:.56);this.play('tap');return}
    if(n==='lobby'){this.lobby();return}
    if(n==='preview'&&mode==='lobby'){
      this.change('preview');this.camera.begin(p.reducedMotion?0:.55);
      this.showcase=false;this.preview(this.selected,p.reducedMotion?0:.58);return;
    }
    if(n==='skill'&&mode==='preview'&&Object.hasOwn(artTiming,v)){this.preview(v);return}
    if((n==='battle'&&mode==='lobby')||(n==='retry'&&['pause','victory','defeat'].includes(mode)))this.startBattle();
  }
  preview(move,delay=0){
    this.selected=move;this.cast={...artTiming[move],move,atTime:-delay,started:false};this.effects.clear();
    Object.assign(this.combat.hero,{x:0,y:0,z:0,state:'idle',move:'',phase:0});
  }
  sampleArt(dt){
    const a=this.combat.hero,c=this.cast;if(!c)return;
    const prev=c.atTime; c.atTime+=dt;
    if(c.atTime<0)return;
    const phase=clamp(c.atTime/c.duration),move=c.move;
    a.state='skill';a.phase=phase;a.move=move;
    if(move==='q')a.x=-1.13+2.83*smooth(.06,.72,phase);
    if(move==='w')a.y=.8*sin(PI*phase);
    if(move==='r')a.x=.46*sin(phase*PI*6)*sin(PI*phase);
    const e={x:a.x,y:a.y,z:a.z,actorId:0,dir:1,move,heavy:true};
    if(!c.started){c.started=true;this.event({...e,type:move==='r'?'ultimate':'skill'})}
    for(const t of c.at)if(prev<t&&c.atTime>=t)this.event({...e,type:'swing'});
    if(phase>=1){
      a.state='idle';a.move='';a.phase=0;a.y=0;
      a.x=move==='q'?1.7*(1-smooth(.13,.98,c.atTime-c.duration)):0;
      if(Math.abs(a.x)>.03){a.state='run';a.facing=-1;a.phase=(c.atTime*1.35)%1}
      else{a.facing=1;a.x=0;this.cast=null}
    }
  }
  async photo(){
    const r=this.renderer;
    try{
      this.step(0);
      const blob=await new Promise(resolve=>r.b.canvas.toBlob(resolve,'image/png'));
      if(!blob)throw Error('Empty image');
      const a=document.createElement('a'),url=URL.createObjectURL(blob);
      a.href=url;a.download='Legue-Of-Sm-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
    }catch{this.ui.toast('Không lưu được ảnh. Thử lại sau khi đổi chất lượng.')}
  }
  view(){
    const r=this.renderer,p=this.prefs;
    return{ready:this.ready,mode:this.mode,showcase:this.showcase,hidden:this.hidden,characterStudy:study,intro:clamp(this.film/FILM),
      prefs:p,supportsGPU:r.capability,backend:r.b?.type,hdr:r.b?.hdr,fps:this.fps,width:r.w,height:r.h,
      loading:this.loading,combat:this.combat,selected:this.selected,activeSkill:this.cast?clamp(this.cast.atTime/this.cast.duration):0,elapsed:this.elapsed};
  }
  snapshot(){
    const v=this.view(),b=this.combat,r=this.renderer,c=this.lastCam;
    const actor=({id,kind,state,move,phase,x,y,z,hp,maxHp,facing,dissolve,flash,feet,blade})=>({
      id,kind,state,move,phase,x,y,z,hp,maxHp,facing,dissolve,flash,feet:feet?.map(p=>p.toArray()),tip:blade?.tip.toArray()
    });
    return{...v,prefs:{...v.prefs},clock:this.clock,entry:this.entry,renderer:r.stats(),
      camera:{eye:c.eye.toArray(),aim:c.aim.toArray(),fov:c.fov,shot:c.shot||this.mode},
      lens:{focus:r.u[73],aperture:r.u[75],exposure:r.u[63],
        gaze:[r.u[150],r.u[151]],cheek:r.u[81],eyes:b.hero.eyes?.toArray(),
        ink:r.u[55],grip:b.hero.blade?Array.from(r.pose.subarray(16*16+12,16*16+15)):null},
      combat:{hero:actor(b.hero),enemies:b.enemies.map(actor),time:b.time,status:b.status,combo:b.combo,wave:b.wave,waves:b.waves,
        rage:b.rage,cooldowns:{...b.cooldowns},hitstop:b.hitstop}};
  }
  step(seconds){
    const dt=Number.isFinite(seconds)?clamp(seconds,0,.25):0;
    this.elapsed+=dt;
    const p=this.prefs,b=this.combat,w=this.world,r=this.renderer,fx=this.effects;
    let sim=dt;
    if(this.mode==='intro'){
      const previous=this.film;this.film+=dt;
      if(!p.reducedMotion){
        b.hero.characterStudy=study;
        entrance(b.hero,this.film);
        for(const t of track.steps)if(previous<t&&this.film>=t)this.play({type:'step',x:b.hero.x});
        for(const t of track.cues)if(previous<t&&this.film>=t){
          this.play(study?'cinematic':{type:'memory',move:t===track.cues[0]?'open':'echo'});
        }
      }
      if(this.film>=FILM){
        this.film=FILM;this.change('lobby');this.play('confirm');
        delete b.hero.characterStudy;delete b.hero.cinematicTime;delete b.hero.lookYaw;delete b.hero.lookPitch;
      }
    }else if(this.mode==='battle'){
      this.impactClock+=dt;
      if(this.entry>0)this.entry=max(0,this.entry-dt);
      else{
        const time=b.time;
        b.step(dt,this.controls.vector());sim=b.time-time;
        if(b.status!=='playing')this.change(b.status==='won'?'victory':'defeat');
      }
    }else if(this.mode==='preview')this.sampleArt(dt);
    else if(this.mode!=='lobby')sim=0;
    this.clock+=sim;
    const scene=this.stack[0]||this.mode,playing=['battle','victory','defeat'].includes(scene);
    const actors=scene==='intro'&&!study?[]:playing?[b.hero,...b.enemies]:[b.hero],budget=presets[p.quality].budget;
    const cam=this.lastCam=this.camera.sample(dt,{mode:this.mode,showcase:this.showcase,reduced:p.reducedMotion,
      t:this.film,aspect:host.clientWidth/max(1,host.clientHeight),hero:b.hero,actors,wave:b.wave,clock:this.elapsed});
    const lobby=playing?smooth(0,.8,this.entry):1;
    const yaw=scene==='preview'?(b.hero.facing<0?-1.24:1.03):YAW;
    const meshes=this.figures.update(actors,r.pose,this.clock,sim,lobby,yaw);
    if(actors.length)focusPortrait(cam,b.hero.eyes);
    w.update(this.clock,cam,budget);fx.update(sim,cam,actors,budget);
    // Flash fades in screen time, independent of hitstop; pausing/photo mode freezes both.
    for(const a of actors){
      const flash=playing&&this.flashTimes.get(a.id);
      const age=flash?this.impactClock-flash.time:Infinity;
      a.lit=flash?flash.strength*(1-clamp(age/.079))**2:0;
      a.lightHit=flash?.light&&age<.117;
      a.launchHit=a.lightHit&&flash.launcher;
    }
    if(playing)fx.hit.energy*=.71*(1-smooth(.023,.117,this.impactClock-this.impactAt));
    // Foreground writes reversed depth before the more expensive backdrop.
    // Never sort the floor ahead of its coplanar trim, or reorder transparent FX.
    const land=[...w.land,...meshes];
    r.draw(cam,{casters:[w.ruins,w.grove,...w.garden,...meshes],echo:land,reflectedFx:[w.glow,fx.reflected],world:[...w.near,...meshes,w.floor,w.mid,w.far],
      mist:[w.fog,fx.mist],fx:[w.glow,w.rain,fx.fx]},actors,this.clock,fx.hit,{battle:playing?1-lobby:0});
    this.audio.update(dt,this.mode);this.ui.update(this.view());
    if(p.hitNumbers&&this.mode==='battle'&&!this.hidden){
      // Suppress every Vạn Ảnh pulse even with the optional camera move off.
      // A merged mark may appear only when ordinary action has resumed.
      this.damage.paint(r.vp,actors,this.elapsed,{cut:b.hero.move==='r'||cam.shot==='ultimate gaze'||cam.shot==='ultimate sweep',
        reduced:p.reducedMotion,tip:!this.ui.el.toast.hidden});
    }else this.damage.clear();
  }
}
new Game().start().catch(fail);
