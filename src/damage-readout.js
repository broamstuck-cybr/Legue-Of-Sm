// Optional combat presentation only. Three pooled marks, no timers or layout queries.
const LIMIT=3,TAIL=.62,RESET=.36,WINDOW=1.48,offsets=[[0,-34],[12,-53],[23,-27],[12,17],[26,30]];
const pt=(m,x,y,z,w,h)=>{
  const t=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(t<=.055)return null;
  const u=(m[0]*x+m[4]*y+m[8]*z+m[12])/t,v=(m[1]*x+m[5]*y+m[9]*z+m[13])/t;
  if(Math.abs(u)>1.12||Math.abs(v)>1.12)return null;
  return {x:(.5+.5*u)*w,y:(.5-.5*v)*h};
};
const segDist=(x,y,a,b)=>{
  if(!a||!b)return Infinity;
  const dx=b.x-a.x,dy=b.y-a.y,q=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/Math.max(1,dx*dx+dy*dy)));
  return Math.hypot(x-a.x-dx*q,y-a.y-dy*q);
};
const visible=(slot,show)=>{if(slot.node.hidden===show)slot.node.hidden=!show};
export class DamageReadout{
  constructor(battle){
    this.coarse=globalThis.matchMedia?.('(pointer:coarse)');
    const layer=document.createElement('div');
    layer.className='damage-stamps';layer.setAttribute('aria-hidden','true');battle.prepend(layer);
    this.slots=Array.from({length:LIMIT},()=>{
      const node=document.createElement('span');node.hidden=true;layer.append(node);
      return {node,id:-1};
    });
  }
  clear(){
    for(const n of this.slots)if(n.id>=0){n.id=-1;visible(n,false)}
  }
  hit(e,t){
    if(e.type!=='hit'||!Number.isInteger(e.actorId)||e.actorId<=0||!Number.isFinite(e.applied)||e.applied<=0)return;
    const match=this.slots.find(n=>n.id===e.actorId);
    const merge=match&&t-match.last<=RESET&&t-match.start<=WINDOW;
    const n=match||this.slots.find(n=>n.id<0)||this.slots.reduce((old,next)=>old.last<=next.last?old:next);
    if(!merge){n.start=t;n.total=0;n.lock=null;}
    n.id=e.actorId;n.last=t;n.x=e.x;n.y=e.y;n.z=e.z;n.dir=e.dir<0?-1:1;
    n.total+=e.applied;n.node.textContent=String(n.total);
  }
  paint(vp,actors,t,{cut=false,reduced=false,tip=false}={}){
    const live=this.slots.filter(n=>n.id>=0);
    if(!live.length)return;
    for(const n of live)if(t-n.last>=TAIL){n.id=-1;visible(n,false)}
    if(cut||!vp){for(const n of live)visible(n,false);return;}
    const w=window.innerWidth,h=window.innerHeight,narrow=w<500&&w<h;
    const m=vp.elements,at=v=>v&&pt(m,v.x,v.y,v.z,w,h),seen=[];
    // Reserve both thumb zones in landscape, where the discs sit above
    // the primary action buttons. No getBoundingClientRect in the frame loop.
    const touch=this.coarse?.matches,span=Math.min(w,h);
    const disc=Math.max(45,Math.min(86,span*.076));
    const skillWidth=4*disc+Math.max(24,span*.045)+64;
    const controls=touch?(w<=h?Math.max(110,span*.23):Math.max(68,span*.081)):16;
    const top=narrow?Math.max(tip?207:141,.23*h):Math.max(92,.16*h);
    const bottom=narrow?h-Math.max(181,.23*w+70):h-Math.max(76,h*.13);
    const left=narrow?28:Math.min(155,.16*w),right=w-29;
    const blocks=actors.map(a=>{
      // Hero saves a precise corneal center; enemies use their posed body height.
      const scale=a.scale||1;
      const head=at(a.eyes)||pt(m,a.x,a.y+1.65*scale,a.z,w,h);
      const wind=a.state==='windup'?pt(m,a.x,a.y+1.04*scale,a.z,w,h):null;
      const chest=pt(m,a.x,a.y+1.19*scale,a.z,w,h);
      return {head,wind,chest,root:at(a.blade?.root),tip:at(a.blade?.tip)};
    });
    const near=(a,x,y,d)=>a&&Math.hypot(x-a.x,y-a.y)<d;
    const fit=(x,y)=>x>=left&&x<=right&&y>=top&&y<=bottom
      &&!(x>w-skillWidth&&y>h-controls-disc-46)
      &&!(touch&&x<Math.max(148,.22*span+56)&&y>h-Math.max(140,.22*span+46))
      &&!seen.some(a=>Math.abs(a.x-x)<46&&Math.abs(a.y-y)<24)
      &&!blocks.some(b=>near(b.head,x,y,37)||near(b.wind,x,y,36)||segDist(x,y,b.root,b.tip)<29||segDist(x,y,b.chest,b.root)<28);
    for(const n of live){
      if(n.id<0)continue;
      const p=pt(m,n.x,n.y,n.z,w,h),actor=actors.find(a=>a.id===n.id);
      const center=actor?pt(m,actor.x,actor.y+(actor.scale||1)*1.07,actor.z,w,h):p;
      const hero=blocks[0]?.chest;
      // Never cross toward the hero to squeeze a label between the blade and
      // its target. If the outboard side is crowded, stay silent.
      const dir=center&&hero&&Math.abs(center.x-hero.x)>6?Math.sign(center.x-hero.x):n.dir;
      let a=n.lock;
      if(reduced&&a&&(!p||!fit(a.x,a.y))){visible(n,false);continue;}
      if(!reduced||!a){
        const drift=reduced?0:8*Math.min(1,(t-n.start)/TAIL);
        a=null;
        if(p&&center)for(const [dx,dy] of offsets){
          const x=center.x+(dx+(narrow?47:59))*dir,y=p.y+dy-drift;
          if(fit(x,y)){a={x,y};break;}
        }
        if(reduced&&a)n.lock=a;
      }
      visible(n,!!a);
      if(!a)continue;
      seen.push(a);
      n.node.style.transform=`translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) translate(-50%,-50%)`;
      n.node.style.opacity=String(Math.min(1,(TAIL-(t-n.last))/.23));
    }
  }
}
