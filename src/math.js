import {Vector3,Matrix4,Quaternion,Euler} from 'three';
export const PI=Math.PI, TAU=PI*2, {sin,cos,sqrt,abs,exp,min,max,pow,atan2,floor,round,random}=Math;
export const V=(x=0,y=0,z=0)=>new Vector3(x,y,z), M=()=>new Matrix4();
export const clamp=(x,a=0,b=1)=>max(a,min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{let s=clamp((x-a)/(b-a));return s*s*(3-2*s)};
export const damp=(a,b,s,d)=>lerp(a,b,1-exp(-s*d));
export const wrap=a=>atan2(sin(a),cos(a));
export function rng(seed){return(a=0,b=1)=>{seed|=0;seed=seed+0x6D2B79F5|0;let n=Math.imul(seed^(seed>>>15),1|seed);n=n+Math.imul(n^(n>>>7),61|n)^n;return a+(b-a)*(((n^(n>>>14))>>>0)/4294967296)}}
export const color=(hex,scale=1)=>[(hex>>16&255)/255*scale,(hex>>8&255)/255*scale,(hex&255)/255*scale];
export const mul=(c,m)=>[c[0]*m,c[1]*m,c[2]*m];
export const rot=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'));
export const frame=(x,y,z,rx=0,ry=0,rz=0,s=1)=>M().compose(V(x,y,z),rot(rx,ry,rz),V(s,s,s));
export const loc=(p=V(),q=new Quaternion(),s=V(1,1,1))=>M().compose(p,q,s);
export const child=(a,b)=>M().multiplyMatrices(a,b);
export const axis=(a,b,base=V(0,1,0))=>new Quaternion().setFromUnitVectors(base,b.clone().sub(a).normalize());
// The inverse depth solve in the post pass returns axial Z, not the length
// of an oblique ray. A lens plane is constant across a fronto-parallel face.
export function axialDepth(eye,aim,point){
  const axis=V().subVectors(aim,eye).normalize();
  return max(.055,V().subVectors(point,eye).dot(axis));
}
export function perspective(eye,aim,fov,aspect,near=.055,far=260){
  // Reversed finite depth in [0,1] on both backends. The GL vertex stage remaps z to [-w,w].
  const view=M().lookAt(eye,aim,V(0,1,0)).setPosition(eye).invert(), s=1/Math.tan(fov*PI/360);
  const proj=M().set(s/aspect,0,0,0, 0,s,0,0, 0,0,near/(far-near),far*near/(far-near), 0,0,-1,0);
  return proj.multiply(view);
}
export function sunlight(center,dir,span){
  const eye=center.clone().addScaledVector(dir,54);
  const view=M().lookAt(eye,center,V(0,1,0)).setPosition(eye).invert();
  return M().set(1/span,0,0,0, 0,1/span,0,0, 0,0,1/112,1, 0,0,0,1).multiply(view);
}
export const moveToward=(a,b,d)=>a+clamp(b-a,-d,d);
