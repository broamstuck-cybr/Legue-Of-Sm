// Gameplay only. Times are in seconds, positions in metres; rendering samples actors after step().
const HZ = 120, DT = 1 / HZ;
const { abs, min, max, hypot, sign, exp } = Math;
const clamp = (x, lo, hi) => max(lo, min(hi, x));
const decay = (t, dt = DT) => max(0, t - dt);
const approach = (x, v, delta) => x + clamp(v - x, -delta, delta);
const xLimit = 14, zLimit = 2.7, gravity = 25;
const cooldowns = Object.freeze({ q: 3, w: 4.6, e: 6.5 });
const waves = [
  [['fiend', 3.3, .05], ['fiend', -5.8, -.62]],
  [['ronin', 4.6, .18], ['fiend', -5.2, .88], ['fiend', 6.6, -.88]],
  [['oni', 4.9, -.16], ['fiend', -6.8, .78]]
];
// Static geometry is keyed by model and the same bone-palette slot used
// by _spawn. Keep the authored order, including repeats across waves.
export function* opponentSlots() {
  for (const wave of waves)
    for (const [index, [kind]] of wave.entries())
      yield [kind, index + 1];
}
const foes = {
  // lock telegraph facing, lunge in a straight line, then expose an opening
  fiend: { hp: 92, speed: 2.56, size: 1, wind: .59, rest: 1.12, damage: 11, reach: 1.84 },
  ronin: { hp: 162, speed: 3.27, size: 1.06, wind: .42, rest: .83, damage: 14, reach: 2.08 },
  oni:   { hp: 550, speed: 2.42, size: 1.38, wind: .76, rest: .69, damage: 27, reach: 2.54 }
};

// Each contact owns a time window and a separate victim mask. Long frames therefore
// neither skip the damaging pose nor apply multiple hits for one blade pass.
const moves = {
  attack1: { duration:.29, at:[.075], damage:17, reach:2.06, width:1.09, step:.34, cancel:.206 },
  attack2: { duration:.31, at:[.083], damage:20, reach:2.14, width:1.16, step:.41, cancel:.225 },
  attack3: { duration:.45, at:[.150], damage:32, reach:2.46, width:1.31, step:.58, cancel:.36, heavy:true },
  air1:    { duration:.29, at:[.075], damage:19, reach:2.15, width:1.19, step:.38, cancel:.205 },
  air2:    { duration:.37, at:[.117], damage:31, reach:2.34, width:1.32, step:.42, cancel:.30, heavy:true },
  q:       { duration:.39, at:[.083], damage:37, reach:1.54, width:1.28, step:3.72, cancel:.30, heavy:true },
  w:       { duration:.49, at:[.133], damage:32, reach:2.21, width:1.28, step:.65, cancel:.29, heavy:true },
  e:       { duration:.70, at:[.108,.300,.492], damage:15, reach:2.77, width:2.48, step:0, cancel:.60, radial:true, heavy:true },
  r:       { duration:1.15, at:[.175,.375,.575,.775,.958], damage:26, reach:4.24, width:3.7, step:.9, cancel:1.15, radial:true, heavy:true }
};

export const artTiming=Object.fromEntries(Object.keys(cooldowns).concat("r").map(k=>[k,{duration:moves[k].duration,at:[...moves[k].at]}]));

function actor(id, kind, x, z) {
  const hp = foes[kind]?.hp ?? 160;
  return { id, kind, x, z, y:0, vx:0, vy:0, vz:0, facing:x > 0 ? -1 : 1, hp, maxHp:hp,
    state:'idle', phase:0, move:'', flash:0, dissolve:0, scale:foes[kind]?.size ?? 1,
    elapsed:0, duration:0, immune:0, rest:.5 + .17 * id, hitMask:0, beat:-1 };
}
function enter(a, state, duration=0, move='') {
  a.state=state; a.duration=duration; a.move=move; a.phase=a.elapsed=0;
  a.beat=-1; a.hitMask=0;
}
function clock(a) {
  a.elapsed+=DT;
  a.phase=a.duration ? min(1, a.elapsed/a.duration) : (a.elapsed*(a.state==='run'?1.95:.54))%1;
  a.flash=decay(a.flash, DT*8.5);
  a.immune=decay(a.immune);
  a.rest=decay(a.rest);
}
function integrate(a) {
  a.x=clamp(a.x+a.vx*DT, -xLimit, xLimit);
  a.z=clamp(a.z+a.vz*DT, -zLimit, zLimit);
  if(a.y>0 || a.vy!==0){
    a.vy-=gravity*DT;
    a.y=max(0,a.y+a.vy*DT);
    if(!a.y)a.vy=0;
  }
}
function recover(a) {
  a.vx*=exp(-9*DT);
  a.vz*=exp(-9*DT);
  if(a.state==='dead') a.dissolve=clamp((a.phase-.18)/.82,0,1);
}
function locomote(a) {
  const next=a.y>0?'jump':hypot(a.vx,a.vz)>.18?'run':'idle';
  if(a.state!==next)enter(a,next,next==='jump'?.76:0);
}
function axes(input) {
  const x=Number.isFinite(input.x)?input.x:0, z=Number.isFinite(input.z)?input.z:0;
  const s=max(1,hypot(x,z));
  return [x/s,z/s];
}
const busy = a => a.state==='attack' || a.state==='skill';

export class Combat {
  constructor(emit=()=>{}) {
    this.emit=emit;
    this.waves=waves.length;
    this.maxCooldowns=cooldowns;
    this.reset();
  }
  reset() {
    this.status='idle'; this.wave=1;
    this.hero=actor(0,'hero',0,0); this.enemies=[];
    this.time=this.hitstop=this.rage=this.combo=0;
    this.cooldowns={q:0,w:0,e:0};
    this._chain=this._chainTime=this._comboTime=this._airHits=this._carry=0;
    this._dodgeTime=this._waveTime=this._attackGap=0;
    this._queue=[];
  }
  start() {
    this.reset();
    this.status='playing';
    this._spawn();
  }
  _send(type,a,extra) {
    this.emit({type, actorId:a.id, x:a.x, y:a.y, z:a.z, dir:a.facing, move:a.move, ...extra});
  }
  _spawn() {
    const h=this.hero;
    this._waveTime=0;
    this.enemies=waves[this.wave-1].map(([kind,x,z],i)=>{
      // At either edge, enter from the open side, never on top of the hero.
      const dx=abs(h.x+x)>xLimit?-x:x;
      const a=actor(i+1,kind,h.x+dx,clamp(h.z*.64+z,-zLimit,zLimit));
      a.facing=-sign(dx);
      return a;
    });
    this._send('wave',h,{amount:this.wave});
  }
  clearInput(){ this._queue.length=0; }
  action(name) {
    if(this.status!=='playing' || !this.hero.hp) return false;
    if(!['jump','dodge','attack','q','w','e','r'].includes(name))return false;
    if(name==='r' && this.rage<100)return false;
    if(this.cooldowns[name]>.12 || (name==='dodge' && this._dodgeTime>.12))return false;
    // One buffered tap per action. Never consume it during hitstop.
    const pending=this._queue.find(e=>e.name===name);
    const ttl=this.hitstop>0 ? .225 : .19;
    if(pending)pending.ttl=ttl;
    else this._queue.push({name,ttl});
    return true;
  }
  step(dt,input={}) {
    if(this.status!=='playing'||!Number.isFinite(dt)||dt<=0)return;
    // Main loop uses 1/120 s; fractional deltas work for scripted replays, too.
    this._carry+=min(dt,.25);
    while(this._carry+1e-10>=DT && this.status==='playing'){
      this._carry-=DT;
      if(this.hitstop>1e-8){
        this.hitstop=decay(this.hitstop);
        if(this.hitstop<1e-8)this.hitstop=0;
      }else this._tick(input);
    }
  }
  _tick(input) {
    this.time+=DT;
    this._comboTime=decay(this._comboTime);
    this._chainTime=decay(this._chainTime);
    if(!this._comboTime)this.combo=0;
    if(!this._chainTime)this._chain=0;
    this._dodgeTime=decay(this._dodgeTime);
    this._attackGap=decay(this._attackGap);
    for(const k of ['q','w','e'])this.cooldowns[k]=decay(this.cooldowns[k]);
    this._player(input);
    for(const a of this.enemies)this._enemy(a);
    this._separate();
    if(!this.hero.hp){
      if(this.hero.elapsed>=.72)this._finish('lost');
    }else if(this.enemies.every(a=>a.hp===0)){
      this._waveTime+=DT;
      if(this._waveTime>=1.10){
        if(this.wave===this.waves)this._finish('won');
        else {this.wave++;this._spawn();}
      }
    }
  }
  _separate(){
    const h=this.hero;
    // Preserve the deliberate through-cut and invulnerable cross-up. A grounded opponent
    // otherwise keeps a readable silhouette, including at the edge of the court.
    if(!h.hp||h.state==='dodge'||(h.state==='skill'&&h.move==='q'&&h.phase<.71))return;
    for(const a of this.enemies){
      const dy=abs(a.y-h.y),dz=abs(a.z-h.z);
      if(!a.hp||dy>1.17||dz>.68)continue;
      const allowance=(.414+.272*a.scale)*Math.sqrt(max(0,1-(dz/.68)**2))*(1-.48*dy*dy);
      const dx=a.x-h.x,overlap=allowance-abs(dx);
      if(overlap<=0)continue;
      const side=sign(dx)||h.facing;
      const push=min(overlap,.061)*side;
      const was=a.x;
      a.x=clamp(a.x+push*(a.kind==='oni'?.29:.68),-xLimit,xLimit);
      h.x=clamp(h.x-(push-(a.x-was)),-xLimit,xLimit);
    }
  }
  _finish(status) {
    this.status=status; this._queue.length=0;
    this._send(status,this.hero);
  }
  _aim(x) {
    const h=this.hero;
    if(abs(x)>.2) { h.facing=sign(x); return; }
    let nearest=4.9;
    for(const a of this.enemies){
      if(!a.hp)continue;
      const dx=a.x-h.x, d=hypot(dx,1.45*(a.z-h.z));
      if(d<nearest && abs(dx)>.05){nearest=d;h.facing=sign(dx);}
    }
  }
  _try(name,x,z) {
    const h=this.hero;
    if(h.state==='dead'||h.state==='stagger'||h.state==='dodge')return false;
    if(name==='jump' && h.y>0)return false;
    if(name==='attack' && h.y>0 && this._airHits>=2)return false;
    if(name==='dodge' && this._dodgeTime>0)return false;
    if(name==='r' && this.rage<100 || this.cooldowns[name]>0)return false;
    if(busy(h)){
      const current=moves[h.move];
      const cancel=name==='dodge' && h.state==='attack' ? current.at[0]+.041 : current.cancel;
      if(h.elapsed<cancel)return false;
    }
    if(name==='jump'){
      enter(h,'jump',.76);
      h.vy=9.2;
      this._send('jump',h);
      return true;
    }
    if(name==='dodge'){
      const d=hypot(x,z);
      enter(h,'dodge',.29);
      this._dodgeTime=.64; h.immune=max(h.immune,.26);
      h.vx=11.6*(d>.2?x/d:h.facing); h.vz=11.6*(d>.2?z/d:0);
      if(abs(h.vx)>1)h.facing=sign(h.vx);
      this._send('dodge',h);
      return true;
    }
    this._aim(x);
    let key=name;
    if(name==='attack'){
      if(h.y>0){
        key='air'+(++this._airHits);
        if(key==='air1')h.vy=clamp(h.vy+2,2,6);
      }else{
        this._chain=this._chain%3+1;
        this._chainTime=.62;
        key='attack'+this._chain;
      }
    }else{
      this._chain=0;
      if(name==='r'){this.rage=0;h.immune=moves.r.duration;}
      else {
        this.cooldowns[name]=cooldowns[name];
        if(name==='q')h.immune=max(h.immune,.235);
      }
    }
    enter(h,name==='attack'?'attack':'skill',moves[key].duration,key);
    h.vx=h.vz=0;
    if(name!=='attack')this._send(name==='r'?'ultimate':'skill',h,{heavy:true});
    return true;
  }
  _player(input) {
    const h=this.hero;
    clock(h);
    const [x,z]=axes(input);
    if(h.state!=='dead' && h.duration>0 && h.phase>=1 && h.state!=='jump')locomote(h);
    let accepted=false;
    for(let i=0;i<this._queue.length;){
      const tap=this._queue[i];
      if(!accepted && this._try(tap.name,x,z)){
        accepted=true;
        this._queue.splice(i,1);
      }else if((tap.ttl-=DT)<=0)this._queue.splice(i,1);
      else i++;
    }
    if(!accepted && input.attack)this._try('attack',x,z);
    if(h.state==='dead'||h.state==='stagger')recover(h);
    else if(h.state==='dodge'){
      if(h.phase>.55){h.vx*=.86;h.vz*=.86;}
    }else if(busy(h))this._strike(x,z);
    else{
      if(abs(x)>.2)h.facing=sign(x);
      const accel=(h.y>0?26:59)*DT;
      h.vx=approach(h.vx,x*5.85,accel);
      h.vz=approach(h.vz,z*4.95,accel);
    }
    const airborne=h.y>0;
    integrate(h);
    if(airborne && h.y===0){
      this._airHits=0;
      if(h.hp)this._send('land',h);
    }
    if(h.state==='idle'||h.state==='run'||h.state==='jump')locomote(h);
  }
  _strike(x,z) {
    const h=this.hero, key=h.move, m=moves[key];
    const dash=key==='q', start=dash?.055:.035, duration=dash?.20:.15;
    const f=clamp((h.elapsed-start)/duration,0,1);
    h.vx=h.facing*m.step*6*f*(1-f)/duration;
    h.vz=z*(h.y>0?3.4:1.48);
    if(!dash && key!=='r') h.vx+=x*(h.y>0?3.6:1.5);
    const n=h.beat+1;
    if(n<m.at.length && h.elapsed+1e-8>=m.at[n]){
      h.beat=n; h.hitMask=0;
      if(key==='w'){h.vy=9.5;this._airHits=0;}
      if(key==='air2')h.vy=-9;
      if(key==='r' && n===0)h.vy=7.6;
      this._send('swing',h,{heavy:!!m.heavy && n===m.at.length-1});
    }
    if(h.beat<0 || h.elapsed>m.at[h.beat]+(dash?.192:.097))return;
    const fin=h.beat===m.at.length-1;
    for(const a of this.enemies){
      if(!a.hp || (h.hitMask & 1<<a.id))continue;
      const dx=a.x-h.x, dz=a.z-h.z, dy=a.y-h.y;
      if(m.radial ? hypot(dx/m.reach,dz/m.width)>1 :
         dx*h.facing<-.45 || dx*h.facing>m.reach+.4*(a.scale-1) || abs(dz)>m.width)continue;
      if(abs(dy)>1.93*a.scale && key!=='r')continue;
      h.hitMask|=1<<a.id;
      const dir=sign(dx)||h.facing;
      const heavy=!!m.heavy && fin;
      const damage=m.damage+(heavy&&m.radial?12:0);
      this.combo++; this._comboTime=1.45;
      if(key!=='r')this.rage=min(100,this.rage+(h.state==='attack'?8:6));
      this._damage(a,damage,dir,heavy,key);
      if(a.hp){
        if(key==='w')a.vy=9.2;
        if(key==='air1' && a.y>0)a.vy=max(a.vy,3.5);
        if(key==='air2' && a.y>0)a.vy=-11;
        if(m.radial && !fin) a.vx=-dir*.45;
      }
    }
  }
  _damage(a,amount,dir,heavy,move) {
    const hitPlayer=a===this.hero;
    // The gatekeeper braces against frontal ground strings. Skills, airborne
    // follow-ups, flanking and the end of his committed attack bypass the guard.
    const guarded=a.kind==='oni' && dir===-a.facing && move.startsWith('attack') &&
      a.state!=='stagger' && !(a.state==='attack' && a.elapsed>.20);
    if(guarded) amount=Math.ceil(amount*.16);
    const before=a.hp;
    a.hp=max(0,a.hp-amount); a.flash=guarded?.4:1;
    // A normal combo cannot pin the gatekeeper forever. The launch and ultimate
    // can interrupt his red tell, while evasive movement beats the committed line.
    const armored=guarded || (a.kind==='oni' && (a.state==='windup'||a.state==='attack') &&
      move!=='w' && move!=='r');
    if(!a.hp){
      enter(a,'dead',hitPlayer?1.1:.88,move);
      if(!hitPlayer && move!=='r')this.rage=min(100,this.rage+5);
    }else if(!armored){
      enter(a,'stagger',hitPlayer?.23:heavy?.36:.205,move);
    }
    if(!armored){
      a.vx=dir*(heavy?9.1:hitPlayer?4.2:2.38)/a.scale;
      a.vz=0;
    }
    if(hitPlayer){
      a.immune=.63;
      this._chain=this.combo=0; this.rage=min(100,this.rage+5);
    }
    const frames=heavy ? move==='r'?6:4 : hitPlayer?3:1.5;
    this.hitstop=max(this.hitstop,frames/60);
    this._send(hitPlayer?'hurt':'hit',a,{y:a.y+a.scale*1.04, dir,amount,applied:before-a.hp,heavy,move,guarded});
    if(!a.hp)this._send('death',a,{dir,heavy,move});
  }
  _enemy(a) {
    const h=this.hero, stats=foes[a.kind];
    clock(a);
    const dx=h.x-a.x,dz=h.z-a.z;
    if(a.state==='dead'||a.state==='stagger'){
      recover(a);
      if(a.hp && a.phase>=1 && a.y===0)enter(a,'idle');
    }else if(!h.hp){
      if(a.state!=='idle')enter(a,'idle');
      a.vx=a.vz=0;
    }else if(a.state==='windup'){
      if(a.phase>=1){
        enter(a,'attack',a.kind==='oni'?.58:.44,a.move);
        this._send('swing',a,{heavy:a.kind==='oni'});
      }
    }else if(a.state==='attack'){
      // Commit to the telegraphed line: sidesteps, jumping and crossing behind are real counters.
      a.vx=a.elapsed<.14?a.facing*(a.kind==='ronin'?5.4:3.15):0;
      if(!a.hitMask && a.elapsed>=.066 && a.elapsed<.19 && !h.immune &&
        dx*a.facing>-.22 && dx*a.facing<stats.reach && abs(dz)<.92*a.scale && h.y<1.08*a.scale){
        a.hitMask=1;
        this._damage(h,stats.damage,a.facing,a.kind==='oni',a.move);
      }
      if(a.phase>=1){
        a.rest=stats.rest;
        enter(a,'idle');
      }
    }else{
      a.facing=sign(dx)||a.facing;
      const ready=this._attackGap===0 && !a.rest;
      if(ready && abs(dx)<stats.reach-.24 && abs(dz)<.70*a.scale){
        a.vx=a.vz=0;
        enter(a,'windup',stats.wind,a.kind==='oni'?'attack3':'attack1');
        this._attackGap=stats.wind+.32;
        this._send('windup',a,{heavy:a.kind==='oni'});
      }else{
        const gap=ready?1.10:a.rest>.55?1.87:1.43;
        const tx=dx-a.facing*gap, tz=dz;
        const v=max(.43,hypot(tx,tz));
        let vx=stats.speed*tx/v, vz=stats.speed*tz/v;
        for(const b of this.enemies){
          if(b===a||!b.hp)continue;
          const bx=a.x-b.x,bz=a.z-b.z,d=hypot(bx,bz);
          if(d<.88){
            const push=(.88-d)*4.7/max(.08,d);
            vx+=bx*push;
            vz+=(abs(bz)<.05 ? (a.id>b.id?.1:-.1) : bz)*push;
          }
        }
        a.vx=approach(a.vx,vx,DT*26); a.vz=approach(a.vz,vz,DT*26);
        locomote(a);
      }
    }
    integrate(a);
  }
}
