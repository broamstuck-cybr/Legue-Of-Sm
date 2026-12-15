// Static direct and sky blockers for the non-playable gorge beyond the dynamic
// shadow frustum. No renderer or network needed; run whenever a shelf or tree moves.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const target=path.resolve('assets/light/gorge-height.deflate');
const N=512,L=40,scale=N/L;
function readGorge(){
  const data=fs.readFileSync(target);
  if(zlib.inflateSync(data).length!==N*N*4)throw Error('Invalid gorge elevation bake');
  return JSON.stringify(data.toString('base64'));
}
function bake(check=false){
  const {buildSync}=require(require.resolve('esbuild',{paths:[process.cwd(),path.resolve('../build/test')]}));
  const src=buildSync({entryPoints:['src/world.js'],platform:'node',format:'cjs',write:false,bundle:true,
    nodePaths:[path.resolve('../build/test/node_modules')]}).outputFiles[0].text;
  const entry={exports:{}};new Function('module',src)(entry);
  const world=new entry.exports.Sanctuary(),{vertices:V,indices:I}=world.mid.data;
  const A=Buffer.alloc(N*N*4),x=new Float32Array(V.length/16),y=new Float32Array(x.length),z=new Float32Array(x.length);
  function chart(sx,sz,cx,cz,k){
    for(let j=0;j<x.length;j++){
      const i=j*16;
      y[j]=V[i+1];
      x[j]=(V[i]-sx*y[j]-cx)*scale+N*.5-.5;
      z[j]=(V[i+2]-sz*y[j]-cz)*scale+N*.5-.5;
    }
    const depth=new Float32Array(N*N).fill(-16);
    let count=0;
    for(let j=0;j<I.length;j+=3){
      const a=I[j],b=I[j+1],c=I[j+2],type=V[a*16+7];
      if(type===7||type===9)continue; // transparent lamps and spray
      const X=x[a],Y=z[a],ux=x[b]-X,uy=z[b]-Y,vx=x[c]-X,vy=z[c]-Y;
      const det=ux*vy-uy*vx;
      if(Math.abs(det)<1e-6)continue;
      const l=Math.max(0,Math.ceil(Math.min(X,x[b],x[c]))),r=Math.min(N-1,Math.floor(Math.max(X,x[b],x[c])));
      const t=Math.max(0,Math.ceil(Math.min(Y,z[b],z[c]))),d=Math.min(N-1,Math.floor(Math.max(Y,z[b],z[c])));
      if(l>r||t>d)continue;
      count++;
      for(let row=t;row<=d;row++)for(let col=l;col<=r;col++){
        const u=((col-X)*vy-(row-Y)*vx)/det,v=((row-Y)*ux-(col-X)*uy)/det;
        if(u<0||v<0||u+v>1)continue;
        const pixel=row*N+col,roof=y[a]+(y[b]-y[a])*u+(y[c]-y[a])*v;
        // A small deterministic canopy dither keeps foliage shadows from
        // projecting the cutout card's entire rectangular bounding polygon.
        if(type===6&&((col*4567+row*281+j*93)%41)<16)continue;
        depth[pixel]=Math.max(depth[pixel],roof);
      }
    }
    let covered=0;
    for(let j=0;j<depth.length;j++){
      if(depth[j]>-16)covered++;
      const n=Math.min(65535,Math.max(0,Math.round((depth[j]+16)*2048)));
      A[4*j+k]=n>>8;A[4*j+k+1]=k===0?n&240:0;
    }
    return {triangles:count,covered};
  }
  const sun=chart(-.446/.545,-.709/.545,2,-17,0),sky=chart(0,0,0,-25,2);
  if(check){
    // Compare the decoded blocker field. Deflate byte streams can vary
    // between zlib versions even when every lighting texel is identical.
    if(!zlib.inflateSync(fs.readFileSync(target)).equals(A)){
      throw Error('Gorge lighting does not match its geometry. Run node tools/bake-gorge.cjs, then rebuild.');
    }
    console.log('Gorge lighting matches the current static meshes.');
    return;
  }
  const packed=zlib.deflateSync(A,{level:9});
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,packed);
  console.log({sun,sky,bytes:packed.length});
}
module.exports={readGorge};
if(require.main===module)bake(process.argv.includes('--check'));
