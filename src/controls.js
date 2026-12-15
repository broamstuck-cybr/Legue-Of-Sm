import {clamp} from './math.js';
import {presets} from './render.js';
export const defaults={
  quality:'Auto',reflections:true,relief:true,shafts:true,rim:true,bloom:true,vignette:true,exposure:0,
  audio:true,hitNumbers:false,reducedMotion:false,showFps:false,layout:'classic'
};
const key='LegueOfSm.settings.v1';
export function valid(k,v){
  if(!Object.hasOwn(defaults,k))return false;
  if(k==='exposure')return Number.isFinite(v)&&Math.abs(v)<=1.5;
  if(k==='layout')return ['classic','wasd'].includes(v);
  if(k==='quality')return typeof v==='string'&&Object.hasOwn(presets,v);
  return typeof v==='boolean';
}
export function preferences(capture,quality){
  const p={...defaults,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
  if(capture){
    p.reducedMotion=false;
    if(valid('quality',quality))p.quality=quality;
    return p;
  }
  try{
    const raw=JSON.parse(localStorage.getItem(key));
    for(const k of Object.keys(p))if(valid(k,raw?.[k]))p[k]=raw[k];
  }catch{/* Private mode can disallow storage. */}
  return p;
}
export function save(p){try{localStorage.setItem(key,JSON.stringify(p))}catch{/* In-memory settings remain usable. */}}
const map={Space:'jump',ShiftLeft:'dodge',ShiftRight:'dodge',KeyJ:'attack',KeyQ:'q',KeyE:'e',KeyR:'r'};
export function binding(code,classic){
  if(classic&&code==='KeyA')return 'attack';
  if(code===(classic?'KeyW':'KeyF'))return 'w';
  return map[code];
}
export class Controls {
  constructor(host,app){
    this.app=app;this.host=host;this.keys=new Set();this.pad={x:0,z:0};this.points=new Map();
    this.mouseAttack=undefined;
    const unlock=()=>{if(app.prefs.audio&&!app.capture)app.audio.unlock()};
    window.addEventListener('pointerdown',unlock,{capture:true});
    window.addEventListener('keydown',e=>{if(!e.repeat)unlock()},{capture:true});
    window.addEventListener('keydown',e=>this.down(e));
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    const enabled=()=>['photo','lobby','preview'].includes(app.mode);
    host.addEventListener('pointerdown',e=>{
      if(app.mode==='intro'){app.action('skip');return}
      if(app.mode==='battle'&&e.pointerType==='mouse'){
        if(e.target.tagName!=='CANVAS'||!e.isPrimary||e.button!==0||this.mouseAttack!==undefined)return;
        host.setPointerCapture(e.pointerId);
        this.mouseAttack=e.pointerId;
        app.action('input','attack');
        return;
      }
      if(app.hidden&&e.pointerType!=='mouse'&&!enabled()){app.action('hide');return}
      if(!enabled())return;
      this.points.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false});host.setPointerCapture(e.pointerId);
    });
    host.addEventListener('pointermove',e=>{
      if(e.pointerId===this.mouseAttack&&!(e.buttons&1))this.endMouseAttack();
      const pt=this.points.get(e.pointerId);
      if(!pt||!enabled())return;
      const mx=e.clientX,my=e.clientY,dx=mx-pt.x,dy=my-pt.y;
      if(this.points.size===1){
        app.camera.orbit(dx*4.5/Math.max(520,innerWidth),dy*2.47/Math.max(370,innerHeight),e.buttons===2||e.altKey);
      }else{
        const other=[...this.points.values()].find(p=>p!==pt);
        const old=Math.hypot(pt.x-other.x,pt.y-other.y),next=Math.hypot(mx-other.x,my-other.y);
        if(next>8&&old>8)app.camera.dolly(Math.log(old/next));
        other.moved=true;
      }
      if(Math.abs(dx)+Math.abs(dy)>1)pt.moved=true;
      pt.x=mx;pt.y=my;
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,e=>{
      if(e.pointerId===this.mouseAttack)this.endMouseAttack();
      if(type==='pointerup'&&app.hidden&&this.points.get(e.pointerId)?.moved===false)app.action('hide');
      this.points.delete(e.pointerId);
    });
    // A chord can release the left button while the right stays down; pointerup
    // fires for the last button only. Never clear touch attack or keyboard here.
    window.addEventListener('mouseup',e=>{if(e.button===0&&!e.sourceCapabilities?.firesTouchEvents)this.endMouseAttack()},{capture:true});
    window.addEventListener('blur',()=>this.endMouseAttack());
    host.addEventListener('wheel',e=>{
      if(!enabled())return;
      e.preventDefault();app.camera.dolly(clamp(e.deltaY*(e.deltaMode?.024:.00108),-.42,.42));
    },{passive:false});
    host.addEventListener('contextmenu',e=>e.preventDefault());
  }
  endMouseAttack(){
    const id=this.mouseAttack;
    if(id===undefined)return;
    this.mouseAttack=undefined;
    if(this.host.hasPointerCapture(id))this.host.releasePointerCapture(id);
  }
  clear(){
    this.endMouseAttack();
    this.keys.clear();this.points.clear();this.pad={x:0,z:0};this.hold=false;
    this.app.ui.endMove();
    this.app.combat.clearInput();
  }
  vector(){
    const wasd=this.app.prefs.layout==='wasd',on=k=>this.keys.has(k);
    const axis=(k,l)=>+(on('Arrow'+k)||(wasd&&on('Key'+l)));
    return {x:axis('Right','D')-axis('Left','A')+this.pad.x,z:axis('Down','S')-axis('Up','W')+this.pad.z,
      attack:this.mouseAttack!==undefined||this.hold||on('KeyJ')||(!wasd&&on('KeyA'))};
  }
  down(e){
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||e.isComposing||e.code==='Tab')return;
    const app=this.app,k=e.code,mode=app.mode;
    const go=(n,v)=>{e.preventDefault();if(!e.repeat)app.action(n,v)};
    if(mode==='intro'){
      if(['Escape','Space','Enter'].includes(k))go('skip');
      return;
    }
    if(k==='Escape'){go('back');return}
    if(k==='KeyM'){go('audio');return}
    if(!['lobby','preview','photo','battle'].includes(mode))return;
    if(k==='KeyH'){go('hide');return}
    if(k==='KeyC'){go(mode==='photo'?'close':'photo');return}
    if(k==='KeyP'&&mode==='battle'){go('pause');return}
    if(k==='Enter'&&mode==='lobby'){go('battle');return}
    if(mode==='photo'&&k==='KeyS'){go('capture');return}
    if(k.startsWith('Arrow')||['KeyW','KeyA','KeyS','KeyD','KeyJ','Space'].includes(k))e.preventDefault();
    if(e.repeat)return;
    this.keys.add(k);
    const command=binding(k,app.prefs.layout==='classic');
    if(mode==='preview'&&['q','w','e','r'].includes(command))go('skill',command);
    if(mode==='battle'&&command)go('input',command);
  }
}
