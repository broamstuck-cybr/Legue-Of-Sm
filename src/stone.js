/*!
 * Mineral microdetail derived from Rock Tile Floor by Charlotte Baglioni / Poly Haven,
 * CC0 1.0: https://polyhaven.com/a/rock_tile_floor
 * Only the inside of a few donor slabs is sampled. The game owns its seams and water mask.
 */
const SOURCE_SIZE=128;
const mask=SOURCE_SIZE-1;
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const TAU=2*Math.PI;
const smooth=(a,b,t)=>{
  const v=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return v*v*(3-2*v);
};

async function unpack(){
  if(typeof STONE_PACK==='undefined'||!STONE_PACK||typeof DecompressionStream==='undefined')
    return null;
  const zip=Uint8Array.from(atob(STONE_PACK),c=>c.charCodeAt(0));
  const stream=new Blob([zip]).stream().pipeThrough(new DecompressionStream('deflate'));
  const pixels=new Uint8Array(await new Response(stream).arrayBuffer());
  if(pixels.length!==SOURCE_SIZE*SOURCE_SIZE*4)
    throw new Error('Invalid embedded mineral texture.');
  return pixels;
}

/** Adds albedo and material microdetail to atlas layer 0. Never writes to water or weather masks. */
export async function inlay(N,albedo,detail){
  const texels=await unpack();
  if(!texels)return false;
  const len=N*N*4;
  if(!Number.isInteger(N)||N<1||albedo.length<len||detail.length<len)
    throw new RangeError('Invalid stone atlas dimensions.');

  // Incorporate a ninety-degree domain over a warped domain to avoid a repeating stamp.
  // Warp is periodic; rotate tangent normals back into the destination orientation.
  const wave=new Float32Array(N),pulse=new Float32Array(N);
  for(let j=0;j<N;j++){
    wave[j]=Math.sin(TAU*j/N);
    pulse[j]=Math.cos(TAU*j/N*2+.47);
  }
  function texel(x,y){
    const ix=Math.floor(x),iy=Math.floor(y);
    const a=((iy&mask)*SOURCE_SIZE+(ix&mask))*4,b=((iy&mask)*SOURCE_SIZE+((ix+1)&mask))*4;
    const c=(((iy+1)&mask)*SOURCE_SIZE+(ix&mask))*4,d=(((iy+1)&mask)*SOURCE_SIZE+((ix+1)&mask))*4;
    const u=x-ix,v=y-iy;
    return [a,b,c,d,(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];
  }
  function channel(s,k) {
    return texels[s[0]+k]*s[4]+texels[s[1]+k]*s[5]+texels[s[2]+k]*s[6]+texels[s[3]+k]*s[7]-128;
  }
  const scale=SOURCE_SIZE/N;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const p=(y*N+x)*4,u=x*scale,v=y*scale;
    const a=texel(u+9.7*wave[y]+3.2*pulse[x],v+10.8*wave[x]+2.8*pulse[y]);
    const b=texel(v+43.25+8.1*pulse[x],27.5-u+5.8*wave[y]);
    const w=.62+.24*wave[x]*pulse[y],k=1-w;
    const mineral=(w*channel(a,0)+k*channel(b,0))/68;
    const nx=(w*channel(a,1)-k*channel(b,2))/91;
    const ny=(w*channel(a,2)+k*channel(b,1))/91;
    const r=(w*channel(a,3)+k*channel(b,3))/91;
    const wet=albedo[p+3]/255;
    const dry=1-smooth(.18,.83,wet);
    const weather=detail[p+3]/255;
    const face=smooth(.41,.8,albedo[p+1]/255);
    const factor=.970+(.11+.20*dry)*mineral;
    const oxide=.028*face*(.68-.31*wet)*(weather-.4+.22*pulse[x]*wave[y]);
    const patina=smooth(.10,.66,weather);
    albedo[p]=byte(albedo[p]*(factor+oxide));
    albedo[p+1]=byte(albedo[p+1]*factor);
    albedo[p+2]=byte(albedo[p+2]*(factor-oxide*.78+.013*patina));
    const gain=.36+.33*dry;
    const X=(detail[p]-127.5)/127.5*.72+nx*gain;
    const Y=(detail[p+1]-127.5)/127.5*.72+ny*gain;
    const atten=Math.min(1,.86/Math.max(.86,Math.hypot(X,Y)));
    detail[p]=byte(127.5*(1+X*atten));
    detail[p+1]=byte(127.5*(1+Y*atten));
    detail[p+2]=byte(detail[p+2]+dry*(8-6*patina)+19*r);
  }
  return true;
}
