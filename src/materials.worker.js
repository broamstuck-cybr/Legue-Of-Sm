import {h2,periodic,scanlines,weaveChart,down} from './atlas-kernels.js';
import {inlay} from './stone.js';
import {bakeFaceField} from './face-field.js';
/* Seven reusable layer pairs. Dry stone combines procedural erosion with CC0 mineral relief.
   Layer 0 stone, 1 lichen cliff, 2 patinated iron, 3 woven armour, 4 atmosphere.
   Albedo.a = porosity/puddle. Detail.rg = tangent normal, b = roughness, a = weathering. */
const sat=x=>Math.max(0,Math.min(x,1)), byte=x=>Math.round(255*sat(x));
function fissure(x,y,n){
  x*=n;y*=n;let X=Math.floor(x),Y=Math.floor(y),a=9,b=9;
  for(let j=Y-1;j<=Y+1;j++) for(let i=X-1;i<=X+1;i++){
    const dx=i+.12+.76*h2(i&(n-1),j&(n-1),117)-x,dy=j+.12+.76*h2(j&(n-1),i&(n-1),309)-y;
    const r=dx*dx+dy*dy;if(r<a){b=a;a=r}else if(r<b)b=r;
  }
  return Math.sqrt(b)-Math.sqrt(a);
}
function canopy(N,leaf,seed){
  const canvas=new OffscreenCanvas(N,N),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.scale(N/1024,N/1024);ctx.lineCap='round';
  let s=seed;
  const rand=(a,b)=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return a+(b-a)*s/4294967296};
  // Each drooping spray has an explicit rachis, second-order branchlets, coloured tips and holes.
  const spray=(x,y,length,angle,level)=>{
    let xx=x+Math.cos(angle)*length,yy=y+Math.sin(angle)*length;
    ctx.lineWidth=level?level*3+1:1.5;ctx.strokeStyle='#462f26';
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+xx)/2,(y+yy)/2+length*.089,xx,yy);ctx.stroke();
    if(level){
      for(let j=0;j<(level===1?6:4);j++){
        const u=rand(.33,1.02),a=angle+rand(.18,1.07)*(j%2===0?-1:1);
        spray(x+(xx-x)*u,y+(yy-y)*u,length*rand(.34,.68),a,level-1);
      }
    }else{
      const count=leaf?15:27;
      for(let j=0;j<count;j++){
        const u=rand(.13,1.06),a=angle+rand(-1.46,1.46),size=rand(11,32);
        ctx.save();ctx.translate(x+u*(xx-x)+rand(-18,18),y+u*(yy-y)+rand(-15,15));ctx.rotate(a);
        const k=rand(.51,1.19)*(1.05-yy*.00028);
        ctx.fillStyle='rgb('+Math.floor(227*k)+','+Math.floor(224*k)+','+Math.floor(207*k)+')';
        ctx.beginPath();ctx.moveTo(-3,0);
        if(leaf){
          for(const [px,py] of [[.09,-.45],[.25,-.22],[.37,-.73],[.56,-.32],[1.25,0],[.59,.224],[.52,.72],[.27,.32],[.16,.47]])ctx.lineTo(px*size,py*size);
        }else{
          ctx.lineTo(size*1.7,-size*.12);ctx.lineTo(size*.28,size*.24);ctx.lineTo(size*.83,size*.52);
        }
        ctx.closePath();ctx.fill();ctx.restore();
      }
    }
  };
  for(let i=0;i<13;i++)spray(516+rand(-36,36),553+rand(-39,39),rand(141,245),i*6.283/13,2);
  return ctx.getImageData(0,0,N,N).data;
}
function transferLightmap(N,detail){
  // The atmospheric noise uses only albedo layer 4, so its otherwise unreferenced
  // detail layer can hold the court irradiance/visibility with no new texture unit.
  if(typeof COURT_SKY==='undefined')return;
  const src=Uint8Array.from(atob(COURT_SKY),c=>c.charCodeAt(0)),W=256,H=96;
  if(src.length!==W*H*4)throw Error('Invalid baked light map');
  const start=4*N*N*4;
  for(let y=0;y<N;y++){
    const v=Math.max(0,(y+.5)*H/N-.5),a=Math.floor(v),b=Math.min(H-1,a+1),dy=v-a;
    for(let x=0;x<N;x++){
      const u=Math.max(0,(x+.5)*W/N-.5),l=Math.floor(u),r=Math.min(W-1,l+1),dx=u-l;
      const j=start+4*(y*N+x);
      for(let k=0;k<4;k++){
        const top=src[4*(a*W+l)+k]*(1-dx)+src[4*(a*W+r)+k]*dx;
        const bottom=src[4*(b*W+l)+k]*(1-dx)+src[4*(b*W+r)+k]*dx;
        detail[j+k]=Math.round(top*(1-dy)+bottom*dy);
      }
    }
  }
}
async function gorgeLight(N,detail){
  if(typeof GORGE_LIGHT==='undefined'||typeof DecompressionStream==='undefined')return;
  const zip=Uint8Array.from(atob(GORGE_LIGHT),c=>c.charCodeAt(0));
  const stream=new Blob([zip]).stream().pipeThrough(new DecompressionStream('deflate'));
  const data=new Uint8Array(await new Response(stream).arrayBuffer());
  if(data.length!==512*512*4)throw Error('Invalid mountain chart');
  const start=N*N*4*5;
  if(N===512){detail.set(data,start);return}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const dst=start+4*(x+y*N);
    const src=4*(Math.floor((x+.5)*512/N)+Math.floor((y+.5)*512/N)*512);
    for(let c=0;c<4;c++)detail[dst+c]=data[src+c];
  }
}
async function prepare(N){
  if(!Number.isInteger(N)||N<1||N>2048||(N&(N-1))!==0)throw new RangeError('Material resolution must be a power of two ≤ 2048.');
  const area=N*N,layers=7,albedo=new Uint8Array(area*4*layers),detail=new Uint8Array(albedo.length),height=new Float32Array(area*4);
  const {brocade,crossing}=weaveChart(N);
  const field4=scanlines(N,4,721),
    field8=scanlines(N,8,1539),
    field16=scanlines(N,16,43),
    field32=scanlines(N,32,17),
    field64=scanlines(N,64,117),
    field128=scanlines(N,128,231),
    field256=scanlines(N,256,331),
    score=scanlines(N,32,161);
  const put=(layer,i,r,g,b,wet,h,rough,age)=>{
    const k=layer*area+i,p=k*4;albedo[p]=byte(r);albedo[p+1]=byte(g);albedo[p+2]=byte(b);albedo[p+3]=byte(wet);
    if(layer===4)detail[p]=detail[p+1]=128; // Flat until the light map replaces it.
    else height[k]=h;
    detail[p+2]=byte(rough);detail[p+3]=byte(age);
  };
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const idx=j*N+i,x=i/N,y=j/N;
    const a=field4(i,y),b=field8(i,y),c=field16(i,y),d=field32(i,y),e=field64(i,y),f=field128(i,y),g=field256(i,y),grain=h2(i,j,421);
    const fb=a*.36+b*.25+c*.18+d*.11+e*.065+f*.035,grainy=(f-.5)*.16+(g-.5)*.12+(grain-.5)*.15;
    const crack=fissure(x+.047*c+.015*d+.006*e+.002*f,y+.046*d+.017*e+.003*f,8);
    const pit=sat((.18-grain)*9)*sat((.3-d)*9),line=sat((.015-crack)*110)*sat((.76-fb)*8),edge=sat((.048-crack)*29);
    const veins=sat(1-Math.abs((b*.46+c*.31+d*.17+e*.06)-.47)*45);
    const water=sat((fb+.05*e+.025*f-.497)*14-.16);
    const patina=sat((.26*b+.33*c+.2*d+.11*e+.1*g-.49)*6.2);
    const top=.85+(fb-.5)*.68+grainy+veins*.09-line*.44-.24*pit-edge*.12;
    put(0,idx,top*.95,top*.99,top,water,fb*1.5+d*.1+e*.043+grainy*.17-line*.063-pit*.044-edge*.05,.78-.26*water-.13*patina+grainy,edge*.45+line*.34+pit*.22+.11*f+.05*(1-d));
    const moss=sat((.54*fb+.12*e+.18*b+.09*f+.07*g-.52)*8.2);
    const rock=.5+.44*d+.13*e+grainy*.85-.5*edge-.2*pit;
    put(1,idx,rock*(.88-.24*moss),rock*(.92+.14*moss),rock*(.95-.42*moss),moss,fb*.92+Math.abs(d-.5)*.38+Math.abs(c-.5)*.85+e*.105+grainy*.45-edge*.16,.83+grainy-.18*patina,moss);
    const oxide=sat((.45*fb+.12*b+.08*e+.18*d+.1*f+.07*grain-.525)*9);
    const scratches=sat((score(i,y*16)-.85)*7)*sat((.42-c)*6);
    const steel=.69+.31*c+grainy*.61-.18*pit+.14*scratches;
    put(2,idx,steel+oxide*.03,steel*(1-oxide*.43),steel*(1-oxide*.65),oxide,grainy*.14+oxide*.068+scratches*.031-pit*.09,.28+.42*oxide+.1*f-.18*scratches,oxide);
    const weave=crossing[i]*crossing[j];
    const silk=.85+.09*weave+grainy*.68+.2*(d-.5);
    put(3,idx,silk,silk*.99,silk*.97,brocade(i,j),weave*.008+grainy*.086+d*.03,.59+.18*b+weave*.04,patina);
    put(4,idx,fb,a*.15+b*.28+c*.27+d*.16+e*.1+f*.04,c*.24+d*.27+e*.24+f*.15+grain*.1,grain,0,c,veins);
  }
  const slopes=[2.9,2.3,2.35,2],m=N-1;
  for(let layer=0;layer<4;layer++){
    const o=layer*area,scale=slopes[layer]*(N/512);
    for(let j=0;j<N;j++){
      const row=o+j*N,above=o+((j-1)&m)*N,below=o+((j+1)&m)*N;
      for(let i=0;i<N;i++){
        const k=(row+i)*4;
        const dx=(height[row+((i-1)&m)]-height[row+((i+1)&m)])*scale;
        const dy=(height[above+i]-height[below+i])*scale;
        const s=.5/Math.sqrt(1+dx*dx+dy*dy);
        detail[k]=byte(.5+dx*s);
        detail[k+1]=byte(.5+dy*s);
      }
    }
  }
  for(const [layer,leaf,seed] of [[5,true,991],[6,false,11398]]){
    if(typeof OffscreenCanvas!=='undefined')albedo.set(canopy(N,leaf,seed),layer*area*4);
    else for(let i=0;i<area;i++){
      const x=(i%N)/N-.5,y=Math.floor(i/N)/N-.5,j=(layer*area+i)*4;
      const t=periodic(x,y,64,seed);albedo[j]=albedo[j+1]=albedo[j+2]=byte(.54+.40*t);
      albedo[j+3]=(x*x+y*y<.175*t)?255:0;
    }
  }
  await inlay(N,albedo,detail);
  transferLightmap(N,detail);
  await gorgeLight(N,detail);
  bakeFaceField(N,detail);
  const chain=[],buffers=[];
  let A=albedo,D=detail;
  for(let size=N;size>=1;size>>=1){chain.push({size,A,D});buffers.push(A.buffer,D.buffer);if(size>1){A=down(A,size,layers);D=down(D,size,layers)}}
  self.postMessage({N,layers,chain},buffers);
}
self.onmessage=({data:N})=>prepare(N).catch(error=>self.postMessage({error:error.message||'Material worker failed'}));
