export function weaveChart(N) {
  const project = (u, v) => {
    // Contoured diamonds with an almost-vertical grain; these are woven runs,
    // not perfectly straight stripes, nor a crest printed on the costume.
    const h=Math.abs(v);
    const bent=u-.17*(v*v-.13);
    const a=Math.abs(bent+.13*v);
    const diamond=a*.99+h*.83;
    const outer=Math.max(0,1-Math.abs(diamond-.385)*22.5);
    const inner=Math.max(0,1-Math.abs(diamond-.303)*19);
    const point=Math.max(0,1-(Math.abs(u+.013)*4.6+Math.abs(v+.046)*5.8));
    const tie=Math.max(0,1-Math.abs(v-1.16*bent+.014)*14)
      *Math.max(0,1-Math.max(0,h-.17)*6)
      *Math.max(0,1-Math.max(0,a-.13)*5);
    // Loose dark stitch separating each half of the outer border.
    const slit=Math.max(0,1-(Math.abs(bent-.035)*18+h*2.35));
    return Math.max(outer*(.82-.31*slit),inner*.49,point*.49,tie*.45);
  };
  // One period of the diamond motif, but all diagonal phases of the
  // yarn. Keep the latter unwrapped to preserve the authored rounding.
  const period=Math.max(1,N/4),mask=period-1;
  const pattern=new Float64Array(period*period);
  const crossing=new Float64Array(N),ribs=new Float64Array(2*N-1);
  for(let i=0;i<N;i++)crossing[i]=Math.sin(6.2831853*128*(i/N));
  for(let i=0;i<ribs.length;i++)ribs[i]=.93+.07*Math.cos((4*i/N)*69.11503837897544);
  for(let y=0;y<period;y++)for(let x=0;x<period;x++){
    const u=x/period,v=y/period;
    const main=project(u-.5,v-.5);
    const staggered=project(u-Math.floor(u+.5),v-Math.floor(v+.5));
    const face=Math.max(main,staggered*.82);
    pattern[y*period+x]=face*(.72+.17*face);
  }
  const brocade=(x,y)=>.024+pattern[(y&mask)*period+(x&mask)]*ribs[x+y];
  return {brocade,crossing};
}

export function h2(x,y,s=0){
  let n=Math.imul(x,0x159a55e5)^Math.imul(y,0x1f123bb5)^s;
  n=Math.imul(n^n>>>15,0x7feb352d);n=Math.imul(n^n>>>13,0x846ca68b);
  return ((n^n>>>16)>>>0)/4294967296;
}
// Horizontal blends repeat across the n rows of a periodic lattice.
// Keep the same binary64 blend order; do not pre-round to float32.
export function scanlines(N,n,seed){
  const lines=new Float64Array(n*N),mask=n-1;
  for(let j=0;j<n;j++)for(let i=0;i<N;i++){
    const x=i/N*n,ix=Math.floor(x),u=x-ix;
    const a=h2(ix&mask,j,seed),b=h2((ix+1)&mask,j,seed);
    lines[j*N+i]=a+(b-a)*(u*u*(3-2*u));
  }
  return (i,y)=>{
    const row=y*n,j=Math.floor(row),v=row-j,ty=v*v*(3-2*v);
    return lines[(j&mask)*N+i]*(1-ty)+lines[((j+1)&mask)*N+i]*ty;
  };
}
export function periodic(x,y,n,s){
  let ix=Math.floor(x*n),iy=Math.floor(y*n);
  const u=x*n-ix,v=y*n-iy,tx=u*u*(3-2*u),ty=v*v*(3-2*v),m=n-1;
  const a=h2(ix&m,iy&m,s),b=h2((ix+1)&m,iy&m,s),c=h2(ix&m,(iy+1)&m,s),d=h2((ix+1)&m,(iy+1)&m,s);
  return (a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty;
}
// Average two independent byte lanes at a time. The two carry bits in
// each 16-bit field absorb all four input samples and the rounding bias.
export function down(a,size,layers) {
  const side=size/2,b=new Uint8Array(side*side*layers*4);
  const src=new Uint32Array(a.buffer),dst=new Uint32Array(b.buffer);
  const mask=0x00ff00ff,bias=0x00020002;
  for(let y=0;y<side*layers;y++)for(let x=0;x<side;x++){
    const j=2*(y*size+x);
    const p=src[j],q=src[j+1],r=src[j+size],s=src[j+size+1];
    const lo=(p&mask)+(q&mask)+(r&mask)+(s&mask)+bias;
    const hi=((p>>>8)&mask)+((q>>>8)&mask)+((r>>>8)&mask)+((s>>>8)&mask)+bias;
    dst[y*side+x]=((lo>>>2)&mask)|(((hi>>>2)&mask)<<8);
  }
  return b;
}
