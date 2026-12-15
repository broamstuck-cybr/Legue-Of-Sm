// Deterministic diffuse-light bake for the horizontal court. Run after static geometry changes.
// Rasterize near-surface visibility for a cosine-weighted hemisphere. No camera or GPU needed.
const fs=require('node:fs'),path=require('node:path');
const W=256,H=96,N=W*H;
const target=path.resolve('assets/light/court.rgba');
function readSky(){
  const data=fs.readFileSync(target);if(data.length!==N*4)throw Error('Rebake the courtyard irradiance atlas');
  return JSON.stringify(data.toString('base64'));
}
function bake(check=false){
  const {buildSync}=require(require.resolve('esbuild',{paths:[process.cwd(),path.resolve('../build/test')]}));
  const source=buildSync({entryPoints:['src/world.js'],platform:'node',format:'cjs',write:false,bundle:true,
    nodePaths:[path.resolve('../build/test/node_modules')]}).outputFiles[0].text;
  const entry={exports:{}};new Function('module',source)(entry);
  const court=new entry.exports.Sanctuary(),indices=[],tint=[],points=[];
  const inside=vec=>vec[1]>.018&&vec[1]<15&&Math.abs(vec[0])<31&&Math.abs(vec[2])<23;
  for(const m of [court.ruins,court.grove,...court.garden,court.grass,court.mid]){
    const data=m.data,base=points.length;
    for(let i=0;i<data.vertices.length;i+=16)points.push(data.vertices.subarray(i,i+16));
    for(let i=0;i<data.indices.length;i+=3){
      const ia=base+data.indices[i],ib=base+data.indices[i+1],ic=base+data.indices[i+2],v=points[ia];
      if(!(inside(v)||inside(points[ib])||inside(points[ic]))||v[7]===7||v[7]===9)continue;
      const d=.23+.56*Math.max(0,-.446*v[4]+.545*v[5]-.709*v[6]);
      const scatter=v[7]===6?.64:0;
      // Rough diffuse proxy for one return from a visible shelter or tree crown.
      tint.push([Math.min(.47,v[8]*d)+.26*scatter,Math.min(.51,v[9]*d)+.38*scatter,Math.min(.57,v[10]*d)+.47*scatter,scatter]);
      indices.push([ia,ib,ic]);
    }
  }
  const sum=new Float32Array(N*4),x=new Float32Array(points.length),z=new Float32Array(points.length);
  const depth=new Float32Array(N),triangle=new Int32Array(N);
  const samples=96;
  for(let s=0;s<samples;s++){
    const phase=2.39996323*s,y=Math.sqrt(1-(s+.5)/samples),r=Math.sqrt(1-y*y);
    const sx=Math.cos(phase)*r/y,sz=Math.sin(phase)*r/y;
    depth.fill(Infinity);triangle.fill(-1);
    for(let j=0;j<points.length;j++){
      const p=points[j];
      x[j]=((p[0]-sx*p[1])/36+.5)*W-.5;z[j]=((p[2]-sz*p[1])/12+.5)*H-.5;
    }
    for(let id=0;id<indices.length;id++){
      const [a,b,c]=indices[id];
      const x0=x[a],z0=z[a],x1=x[b],z1=z[b],x2=x[c],z2=z[c];
      const L=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),R=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)));
      const T=Math.max(0,Math.ceil(Math.min(z0,z1,z2))),B=Math.min(H-1,Math.floor(Math.max(z0,z1,z2)));
      if(L>R||T>B)continue;
      const det=(x1-x0)*(z2-z0)-(z1-z0)*(x2-x0);
      if(Math.abs(det)<.000001)continue;
      const ox=(z2-z0)/det,oy=(x0-x2)/det,px=(z0-z1)/det,py=(x1-x0)/det;
      const h=points[a][1],da=points[b][1]-h,db=points[c][1]-h;
      for(let j=T;j<=B;j++)for(let k=L;k<=R;k++){
        const u=ox*(k-x0)+oy*(j-z0),v=px*(k-x0)+py*(j-z0);
        if(u<0||v<0||u+v>1)continue;
        const height=h+da*u+db*v,p=j*W+k;
        if(height>.017&&height<depth[p]){
          depth[p]=height;triangle[p]=id;
        }
      }
    }
    for(let p=0;p<N;p++){
      const j=p*4,id=triangle[p];
      if(id<0){sum[j]+=.32;sum[j+1]+=.455;sum[j+2]+=.556;sum[j+3]+=1}
      else{
        const c=tint[id];
        sum[j]+=c[0];sum[j+1]+=c[1];sum[j+2]+=c[2];sum[j+3]+=c[3];
      }
    }
  }
  const linear=new Float32Array(N*4);
  let minimum=1,maximum=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=4*(x+y*W),X=36*((x+.5)/W-.5),Z=12*((y+.5)/H-.5);
    for(let c=0;c<4;c++)linear[k+c]=sum[k+c]/samples;
    minimum=Math.min(minimum,linear[k+3]);maximum=Math.max(maximum,linear[k+3]);
    // Steady amber spill baked separately from the specular reflection of the paper lanterns.
    for(const {p,size} of court.lights){
      const dx=X-p.x,dz=Z-p.z,h=p.y,r2=dx*dx+dz*dz+h*h;
      const lamp=.27*size*size*h/(r2*Math.sqrt(r2));
      linear[k]+=lamp;linear[k+1]+=.38*lamp;linear[k+2]+=.06*lamp;
    }
  }
  const result=Buffer.alloc(N*4);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<4;c++){
    let sum=0;
    for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
      const k=Math.min(W-1,Math.max(0,x+u))+Math.min(H-1,Math.max(0,y+v))*W;
      sum+=linear[4*k+c]*(u?1:2)*(v?1:2);
    }
    result[(x+y*W)*4+c]=Math.min(255,Math.round(sum*255/16));
  }
  if(check){
    if(!fs.existsSync(target)||!fs.readFileSync(target).equals(result)){
      throw Error('Court lighting does not match its geometry. Run node tools/bake-skylight.cjs, then rebuild.');
    }
    console.log('Court lighting matches the current static meshes.');
    return;
  }
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,result);
  console.log({triangles:indices.length,samples,sites:N,minimum,maximum,lamps:court.lights.length,bytes:result.length});
}
module.exports={readSky};
if(require.main===module)bake(process.argv.includes('--check'));
