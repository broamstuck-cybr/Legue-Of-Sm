// Key-light boundaries drawn directly over 1001's sculpt, in millimetres.
// Columns: height from the eye line, then minimum lit X when the light
// comes from +X at 30°, 60°, 90° and 120° from the nose. Mirror for −X.
// The broken rhythm follows brow, malar plane, projecting tip and chin.
const profile=[
  [-128,-37,-2,14,37],[-107,-37,-3,13,36],[-98,-42,-9,18,40],
  [-90,-45,-14,20,45],[-79,-47,-18,14,49],[-73,-48,-18,8,50],
  [-68,-50,-12,9,51],[-61,-51,-16,17,54],[-54,-53,-21,12,55],
  [-50,-54,-17,6,53],[-45,-56,-13,-1,52],[-41,-57,-12,-3,48],
  [-35,-58,-11,0,53],[-30,-61,-15,7,58],[-22,-64,-23,14,60],
  [-16,-65,-25,19,62],[-10,-64,-21,21,63],[-4,-59,-13,20,62],
  [3,-56,-10,16,60],[8,-57,-12,9,57],[13,-60,-18,6,56],
  [21,-61,-21,5,58],[33,-59,-18,7,59],[50,-56,-13,12,58],
  [75,-53,-10,16,52],[94,-40,-5,14,45],[130,-32,-2,12,36]
];
const clamp=x=>Math.max(0,Math.min(1,x));
function edges(channel){
  const k=channel+1;
  return profile.slice(1).map((row,i)=>{
    const y=profile[i][0],x=profile[i][k],dy=row[0]-y,dx=row[k]-x;
    return {x,y,dx,dy,rate:dx/dy,inverse:1/(dx*dx+dy*dy)};
  });
}
const planes=[0,1,2,3].map(edges);
export function signedFace(x,y,channel){
  // Exact signed Euclidean distance to a finite polyline, not a noise ramp.
  let nearest=Infinity,inside=false;
  for(const e of planes[channel]){
    const u=x-e.x,v=y-e.y;
    if(v>=0&&v<=e.dy)inside=u>=v*e.rate;
    const t=clamp((u*e.dx+v*e.dy)*e.inverse);
    const a=u-t*e.dx,b=v-t*e.dy;
    nearest=Math.min(nearest,a*a+b*b);
  }
  return (inside?1:-1)*Math.sqrt(nearest);
}

// Lower-left quadrant of the otherwise unused detail slice 6. This is linear
// data, independent of leaf albedo in the corresponding colour slice.
// Portrait sampling stays inside the 216 × 248 mm chart, including its margin.
export function bakeFaceField(N,detail){
  const side=Math.floor(N/2),offset=6*N*N*4;
  if(!side)return;
  const samples=Math.min(side,256);
  const grid=new Float32Array(samples*samples*4);
  for(let j=0;j<samples;j++){
    const y=248*((j+.5)/samples-.5);
    for(let i=0;i<samples;i++){
      const x=216*((i+.5)/samples-.5);
      for(let c=0;c<4;c++){
        const d=signedFace(x,y,c);
        grid[(j*samples+i)*4+c]=clamp(.5+d/128);
      }
    }
  }
  // At larger tiers upsample distances, not coverage. This keeps start-up
  // cost bounded, and leaves the same edge to be resolved at any resolution.
  for(let j=0;j<side;j++){
    const y=Math.max(0,(j+.5)*samples/side-.5),y0=Math.floor(y),y1=Math.min(y0+1,samples-1),v=y-y0;
    for(let i=0;i<side;i++){
      const x=Math.max(0,(i+.5)*samples/side-.5),x0=Math.floor(x),x1=Math.min(x0+1,samples-1),u=x-x0;
      for(let c=0;c<4;c++){
        const p=4*(y0*samples+x0)+c,q=4*(y1*samples+x0)+c,right=(x1-x0)*4;
        const lo=grid[p]*(1-u)+grid[p+right]*u;
        const hi=grid[q]*(1-u)+grid[q+right]*u;
        detail[offset+(j*N+i)*4+c]=Math.round(255*(lo*(1-v)+hi*v));
      }
    }
  }
}
