// Embed one seam-free stone detail tile. Regenerate from the three 1024px staging copies:
// node tools/stonepack.cjs /path/to/the/source-folder [output-folder]
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {deflateSync,inflateSync}=require('node:zlib');
const {createHash}=require('node:crypto');

const side=128, patch=96;
const textureDir=path.resolve(__dirname,'../assets/textures');
const filename='mineral-grain-128.rgba.deflate';
const creditsFile='mineral-grain-128.credit.json';
const author='Charlotte Baglioni',asset='Rock Tile Floor',source='https://polyhaven.com/a/rock_tile_floor';
const license='CC0 1.0 Universal',licenseURL='https://creativecommons.org/publicdomain/zero/1.0/';
const srcName=['diff','nor_gl','rough'];
const SHA256=bytes=>createHash('sha256').update(bytes).digest('hex');
const origins=[[103,27],[582,239],[652,449],[812,650]];
const sourceFile=id=>'rock_tile_floor_'+id+'_1k.jpg';
const upstreamHashes={
  diff:'39731b8404cfca8e142fc51df0f09acc5289d4d13b23ffeef5a993c0778aa91b',
  nor_gl:'32fdccd6bce2e60e04a2e65ac8718a6fef7a7ce0d50b813dc2ddafbe84132a87',
  rough:'15a700acbab097051c779579a7a6415ea2956b5a957d277ce88d2f0a49a70734'
};
const upstreamFile=id=>'rock_tile_floor_'+id+'_4k.jpg';
const upstreamURL=id=>'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/rock_tile_floor/'+upstreamFile(id);

function readStone() {
  const compressed=fs.readFileSync(path.join(textureDir,filename));
  const credit=JSON.parse(fs.readFileSync(path.join(textureDir,creditsFile),'utf8'));
  if(compressed.length!==credit.derivative.bytes||SHA256(compressed)!==credit.derivative.sha256)
    throw new Error('Stone tile byte count/checksum does not match its provenance record.');
  if(inflateSync(compressed,{maxOutputLength:side*side*4}).length!==side*side*4)
    throw new Error('Stone tile must be '+side+'×'+side+' RGBA8.');
  return JSON.stringify(compressed.toString('base64'));
}

function crop(file,x,y) {
  const args=[file,'-set','colorspace','sRGB','-crop','144x144+'+x+'+'+y,'+repage',
    '-filter','Mitchell','-resize',patch+'x'+patch+'!','-depth','8','rgb:-'];
  const r=spawnSync('magick',args,{maxBuffer:patch*patch*3+1024});
  if(r.status!==0||r.stdout?.length!==patch*patch*3)
    throw new Error('Could not read donor stone '+path.basename(file)+': '+(r.stderr?.toString().trim()||r.error?.message||'unexpected byte count'));
  return r.stdout;
}
function lowpass(src,radius) {
  const n=patch,cols=n+1,sums=new Float32Array(cols*cols),d=new Float32Array(n*n);
  for(let y=0;y<n;y++){
    let xsum=0;
    for(let x=0;x<n;x++){
      xsum+=src[y*n+x];
      sums[(y+1)*cols+x+1]=xsum+sums[y*cols+x+1];
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const l=Math.max(x-radius,0),a=Math.max(y-radius,0),r=Math.min(x+radius+1,n),b=Math.min(y+radius+1,n);
    d[y*n+x]=(sums[b*cols+r]-sums[a*cols+r]-sums[b*cols+l]+sums[a*cols+l])/((r-l)*(b-a));
  }
  return d;
}
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
function derive(buffers) {
  const raw=(index,chan)=>Float32Array.from({length:patch*patch},(_,p)=>buffers[index][p*3+chan]);
  const gray=Float32Array.from({length:patch*patch},(_,p)=>
    buffers[0][p*3]*.2126+buffers[0][p*3+1]*.7152+buffers[0][p*3+2]*.0722);
  const ny=raw(1,1),nx=raw(1,0),rough=raw(2,0);
  const L=lowpass(gray,4),B=lowpass(gray,14),BX=lowpass(nx,12),BY=lowpass(ny,12),BR=lowpass(rough,13);
  return [gray.map((v,j)=>1.46*(v-L[j])+.66*(L[j]-B[j])),
    nx.map((v,j)=>(v-BX[j])*.93),
    ny.map((v,j)=>(v-BY[j])*.93),
    rough.map((v,j)=>(v-BR[j])*1.8)];
}
function generate(dir,out=textureDir) {
  const inputs=srcName.map(id=>path.resolve(dir,sourceFile(id)));
  const sourceHashes=inputs.map(file=>SHA256(fs.readFileSync(file)));
  // Inner stone faces only: don’t bring the donor floor's mortar or slab edges.
  const donors=origins.map(([x,y])=>derive(inputs.map(fn=>crop(fn,x,y))));
  const pixels=Buffer.alloc(side*side*4),mask=side-1;
  const border=patch/2-(side/2-patch/2);
  const fade=t=>{
    const d=Math.min(t+.5,patch-t-.5)/border;
    return Math.sin(Math.min(1,d)*Math.PI*.5)**2;
  };
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const sums=[0,0,0,0],p=(y*side+x)*4;
    let n=0;
    for(let j=0;j<4;j++){
      const X=(x-(j&1)*(side/2)+patch/2)&mask,Y=(y-(j>>1)*(side/2)+patch/2)&mask;
      if(X>=patch||Y>=patch)continue;
      const amount=fade(X)*fade(Y);
      const index=Y*patch+X;
      for(let k=0;k<4;k++)sums[k]+=amount*donors[j][k][index];
      n+=amount;
    }
    if(n<=0)throw new Error('Donor feather left an uncovered texel.');
    for(let k=0;k<4;k++)pixels[p+k]=byte(128+sums[k]/n);
  }
  const packed=deflateSync(pixels,{level:9});
  const credit={
    source:{asset,author,publisher:'Poly Haven',url:source,license,license_url:licenseURL},
    inputs:srcName.map((name,i)=>({
      upstream: {file:upstreamFile(name),url:upstreamURL(name),sha256:upstreamHashes[name]},
      working_copy: {file:sourceFile(name),width:1024,height:1024,sha256:sourceHashes[i],
        note:'Local downsample of the listed upstream 4k JPEG. Not the official 1k download.'}
    })),
    derivative:{
      file:filename,width:side,height:side,bytes:packed.length,sha256:SHA256(packed),
      encoding:'zlib-wrapped DEFLATE, row-major unorm RGBA8',
      channels:['mineral albedo residual','OpenGL tangent normal x residual','OpenGL tangent normal y residual','roughness residual'],
      edits:'Seam-free inner-face crops; low frequencies and vendor grout discarded; quadrants overlapped on a periodic torus. Wetness, slab boundaries and palette remain authored in Legue Of Sm.',
      notice:'Based on Rock Tile Floor by Charlotte Baglioni, distributed by Poly Haven under CC0 1.0. Project-specific derivative, not a sponsorship.'
    }
  };
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,filename),packed);
  fs.writeFileSync(path.join(out,creditsFile),JSON.stringify(credit,null,2)+'\n');
  return credit.derivative;
}

module.exports={readStone};
if(require.main===module){
  if(!process.argv[2])throw new Error('Usage: node tools/stonepack.cjs <source-folder> [output-folder]');
  console.log(generate(process.argv[2],process.argv[3]));
}
