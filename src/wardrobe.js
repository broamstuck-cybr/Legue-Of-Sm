import {CatmullRomCurve3} from 'three';
import {wardrobeSets} from './atelier.js';
import {V,M,PI,TAU,sin,cos,abs,lerp,clamp,sqrt,rng,mul,frame,axis,loc,rot} from './math.js';
import {loft,oval,oct,edges,cap,plate,curve,stroke,circle,block,UP,FRONT,ARMOR,CLOTH,BROCADE,IRON,LIGHT,CHARCOAL} from './mesh.js';

export const black=[.016,.019,.027],night=[.026,.031,.045],ink=[.011,.016,.022],seam=[.054,.064,.073],silk=[.024,.029,.043],
 darkSteel=[.053,.072,.092],metal=[.108,.128,.145],nickel=[.295,.322,.323],white=[.49,.59,.65],brass=[.35,.214,.098],
 azure=[.009,.218,.393],deepBlue=[.006,.087,.188],ice=[.041,.62,.89],light=[.112,2.79,4.28],crimson=[.46,.032,.021],fire=[4.08,.193,.079],
 hair=[.013,.016,.026],lava=[.19,.017,.011],rouge=[.12,.017,.012];
const bias=(x,y,z)=>V(x,y,z);
const ring=(y,rx,rz,x=0,z=0,n=12,d=0)=>oval(x,y,z,rx,rz,n,0,(p,a)=>p.y+=d*cos(a));
function bell(g,rows,c,m=CLOTH,n=12){
  loft(g,rows.map(([y,x,z=x,dx=0,dz=0,slope=0])=>ring(y,x,z,dx,dz,n,slope)),c,m,true,2.47);
}
function band(g,y,w,rx,rz,c,m=ARMOR,x=0,z=0,dy=0){
  loft(g,[ring(y-w*.5,rx,rz,x,z,14,dy),ring(y+w*.5,rx,rz,x,z,14,dy)],c,m,false,2);
}
function cord(g,points,radius,col,m=ARMOR,N=10){
  const spline=new CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)));
  stroke(g,spline.getPoints(N),radius,col,m,5);
}
function gem(g,p,w,h,c,m=ARMOR){
  let {x,y,z}=p;
  plate(g,[[x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z]],[x,y,z+w*.33],c,m,null,0);
}
// Tapered gouache lock: a central ridge, two lit planes and the under-colour.
function lock(g,points,width,tint,highlight,mode=CLOTH,N=10,depth=.47){
  let line=new CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p))).getPoints(N),rings=[],strand=[];
  let side=V(1,0,0);
  for(let j=0;j<line.length;j++){
    const t=j/N,o=line[j],f=line[Math.min(j+1,N)].clone().sub(line[Math.max(0,j-1)]).normalize();
    if(!j)side.crossVectors(f,abs(f.z)<.87?FRONT:UP).normalize();
    let normal=V().crossVectors(side,f).normalize();
    side.crossVectors(f,normal).normalize();
    let w=width*(.34+.81*Math.pow(Math.max(0,sin(t*PI)),.52))*(1-.99*t**3);
    const ring=[o.clone().addScaledVector(side,-w),o.clone().addScaledVector(side,-w*.21).addScaledVector(normal,w*depth),
                o.clone().addScaledVector(side,w*.53).addScaledVector(normal,w*depth*.76),o.clone().addScaledVector(side,w),o.clone().addScaledVector(normal,-w*depth*.63)];
    rings.push(ring);strand.push(ring[1]);
  }
  for(let j=1;j<rings.length;j++){
    let u=rings[j-1],v=rings[j];
    for(let k=0;k<5;k++)g.quad(u[k],u[(k+1)%5],v[(k+1)%5],v[k],mul(tint,[.78,1.1,1.44,.79,.68][k]),mode,1,null,3.24);
  }
  if(highlight)stroke(g,strand,t=>width*.037*(1-.94*t),highlight,ARMOR,3);
}
export function coiffure(g,red=false){
  const r=rng(red?165:922),base=red?[.176,.018,.01]:hair,hi=red?[.372,.057,.027]:[.068,.081,.108],spark=red?[.66,.092,.063]:[.047,.14,.264];
  // Rooted shell swept back from a sharp, asymmetric M-shaped hairline.
  const rows=[];
  for(let j=0;j<=8;j++)rows.push(oval(0,0,0,1,1,28,0,(p,a)=>{
    const u=j/8,end=.044-.192*(1-cos(a))*.58-.158*sin(a*2)**2-.107*cos(3*a+.22);
    const theta=(1-u)*(1.29+.95*(1-cos(a))*.51)+.108;
    p.x=sin(a)*.107*sin(theta);
    p.z=cos(a)*.117*sin(theta)-.017;
    p.y=.028+.13*cos(theta)+end*.12*(1-u);
  }));
  loft(g,rows,base,CLOTH,true,3.25);
  // Crossing forelocks break the hairline and anchor the off-centre part.
  for(let k=-2;k<=2;k++){
    const s=k<0?-1:1,u=Math.abs(k)*.5;
    const tip=red&&k<=0?[-.021+k*.01,-.05+k*.012,.123+k*.003]:
      [s*(.012+.052*u),.021+.01*cos(k*2.4),.113-.022*u];
    lock(g,[[.019,.15,-.012],[.012+k*.006,.141,.044],
      [k*.018,.11,.087-u*.013],[-.011+k*.024,.066,.11-u*.015],tip],
      .012+.003*u,mul(base,.96+.11*k),k===-1?hi:null,CLOTH,12);
  }
  for(const s of [-1,1]){
    for(let j=0;j<8;j++){
      let b=j/7,a=.06+b*.86;
      let c=mul(base,r(.69,1.24));
      let sweep=[[s*.012,.123,-.031],[s*.059,.119,.032],[s*(.042+.048*b),.083,.097-.044*b],
        [s*(.033+.072*b),.051-.035*b,.109-.066*b],[s*(.008+.095*b),.015-.047*b+(s<0?.007:0),.114-.063*b]];
      if(red){
        const covering=s<0;
        sweep=[[s*.009,.123,-.034],[s*(.012+a*.045),.129,.041],[s*(.015+.061*b),.093,.102-.04*b],[s*(covering?.049:.087),.037-.025*b,.121-.042*b],[s*((covering?.022:.042)+.092*b),covering?-.046-.074*b:.005-.156*b,.124-.091*b]];
      }
      lock(g,sweep,r(.009,.019),c,j%3===0?hi:null,CLOTH,8);
    }
    for(let j=0;j<6;j++){
      const a=1.28+j*.197;
      const px=sin(a)*.099,pz=cos(a)*.11-.017;
      lock(g,[[s*.012,.135,-.03],[s*px*.76,.113,pz],[s*px,.053,pz],[s*px*1.03,-.015,pz-.008],
        [s*r(.079,.126),r(-.098,-.034),pz-.026]],r(.01,.018),mul(base,r(.82,1.41)),j===2?hi:null,CLOTH,8);
    }
    if(!red){
      // Paired swept black horn pins, silver collar at the temple.
      const horn=[[s*.081,.044,.053],[s*.103,.057,.054],[s*.114,.078,.046],[s*.119,.103,.029]];
      cord(g,horn,t=>.0148*(1.0-t*.972),ink,ARMOR,7);
      cord(g,[[s*.085,.049,.061],[s*.105,.072,.057],[s*.119,.102,.029]],t=>.00155*(1-.91*t),nickel,ARMOR,6);
      gem(g,V(s*.089,.05,.066),.008,.011,nickel);
    }
    for(let j=0;j<4;j++){
      const k=Number(j);
      cord(g,[[s*.015,.113,.015],[s*(.063+k*.011),.142-k*.022,.063],[s*(.089+k*.009),.081-k*.022,.062],[s*(.103+k*.009),r(-.028,.099),.024]],
          t=>.00185*(1-.95*t),j%2?base:hi,CLOTH,9);
    }
  }
  if(red){
    for(let s of [-1,1])cord(g,[[s*.003,.128,-.015],[s*.042,.193,-.032],[s*.109,.205,-.058],[s*.163,.143,-.078]],t=>.0044*(1-.96*t),lava,CLOTH,13);
  }else{
    const pos=V(-.016,.138,-.076);
    for(let j=0;j<3;j++)circle(g,pos.clone().add(V(-.005*j,.006*j,-.006*j)),.047-j*.002,.0073,azure,CLOTH,V(-.27,.68,-.72).normalize(),13);
  }
}
// A separate transform about the tie allows the mass to lag the head during turns.
export function plume(g,red=false){
  const r=rng(red?9185:6205);
  const base=red?[.18,.016,.009]:[.013,.017,.026];
  const tones=red?[[.403,.038,.013],[.23,.015,.008],[.51,.036,.018]]:[[.054,.071,.11],[.015,.098,.198],[.048,.119,.174]];
  for(let k=0;k<(red?33:26);k++){
    const a=k*2.3999,y=sin(a),x=cos(a),dist=r(.7,1.27);
    const end=red?[.27*x*dist,-.66*dist,-.298+.088*y]:[-.328*dist+.114*x,-.196*dist+.109*y,-.301*dist+.092*x];
    const path=red?[[.08*x,.019*y,0],[.106*x,-.088,-.039+.046*y],[.145*x,-.206,-.137+.071*y],
      [.184*x,-.36*dist,-.201+.104*y],[end[0]+.037,end[1]*.83,end[2]+.038],end]:
      [[.017*x,.019*y,0],[-.068+.052*x,.065+.039*y,-.048+.017*y],[-.137+.058*x,.031+.074*y,-.122+.041*x],
       [-.219+.097*x,-.069+.087*y,-.186+.061*x],[end[0]+.032,end[1]+.096,end[2]+.027],end];
    const tint=mul(k%12===5&&!red?[.014,.057,.093]:base,r(.69,1.55));
    lock(g,path,k%5===0?.009:r(.017,.039),tint,k%3===0?tones[Math.floor(r(0,3))]:null,CLOTH,12,.52);
  }
  for(let k=0;k<9;k++){
    const d=r(.86,1.42),y=r(-.11,.1);
    const pts=red?[[0,0,0],[.1*sin(k),-.042,-.036],[.227*sin(k),-.381,-.124],[.315*sin(k),-.654*d,-.217]]:
      [[0,0,0],[-.115,.108+y,-.063],[-.198,-.029+y,-.145],[-.339*d,-.137+y,-.289],[-.29*d,-.24+y,-.389]];
    cord(g,pts,t=>.0024*(1-.925*t),k%3?base:tones[k%3],CLOTH,15);
  }
}
function trim(g,rows,c,m=ARMOR,width=.0025){
  cord(g,rows,width,c,m,9);
}
function collar(g,red){
  const c=red?lava:azure;
  const base=red?.074:.113;
  // Heavy rolled cloth: uneven upper edge, four bias-cut folds and a knotted tail.
  for(let j=0;j<(red?1:4);j++){
    const rings=[];
    for(let k=0;k<5;k++){
      const t=k/4,w=base+.024*sin(t*PI)+.0075*cos(j*PI*.54);
      const ring=oval(0,.405+j*.026+t*.046,0,w*1.24,w,34,0,(p,a)=>{
        p.y+=(red?0:(-.046*cos(a)+.019*sin(2*a+j*.65)+.014*cos(3.2*a+j)));
        p.x+=.01*sin(j*11+a);p.z+=.012*cos(j*.58+a);
      });
      rings.push(ring);
    }
    if(j===(red?0:3)){
      const outer=rings[4];
      rings.push(outer.map(p=>V(p.x*.81,p.y+.006,p.z*.81)),outer.map(p=>V(p.x*.36,p.y-.028,p.z*.36)));
    }
    loft(g,rings,mul(c,.73+.093*j),CLOTH,false,2.8);
    stroke(g,rings[2],.00115,mul(c,1.36),CLOTH,3,true);
  }
  if(!red){
    for(const s of [-1,1]){
      const endpoint=V(s*.052,.193+.006*s,.126);
      trim(g,[[s*.071,.413,.084],[s*.058,.347,.118],[s*.049,.261,.129],endpoint],azure,CLOTH,.0034);
      circle(g,endpoint,.013,.00256,nickel,ARMOR,FRONT,13);
    }
    bell(g,[[.404,.038,.036,.053,-.125],[.435,.060,.05,.054,-.124],[.477,.04,.035,.06,-.113]],deepBlue,CLOTH,9);
  }
}
function torso(g,red){
  // The cross-woven tunic fits the shoulder line before tapering under the waist binding.
  const rows=[[-.058,.124,.086],[.013,.131,.093],[.058,.114,.078],[.111,.139,.089],[.152,.143,.101],[.212,.149,.104],[.274,.172,.114],[.356,.191,.104],[.404,.201,.088],[.431,.083,.075]];
  bell(g,rows.map(([h,w,d])=>[h,w*(red?.905:1),d]),night,red?CLOTH:BROCADE,16);
  for(let s of [-1,1]){
    for(let j=0;j<3;j++){
      let ribbon=[];
      for(let i=0;i<=14;i++){
        const t=i/14, x=s*(.148-.256*t),y=.404-.278*t-.019*j,v=sin(t*PI),z=.075+.045*v+.002*j;
        ribbon.push([V(x,y,z),V(x+s*.0192,y-.009,z-.003)]);
      }
      for(let i=1;i<ribbon.length;i++){
        const [a,b]=ribbon[i-1],[c,d]=ribbon[i];
        g.quad(a,b,d,c,j===1?seam:mul(black,1.25),CLOTH);
      }
      if(j===0)stroke(g,ribbon.map(v=>v[0]),.0015,red?lava:seam,CLOTH,4);
    }
  }
  for(let j=0;j<4;j++)band(g,.015+j*.023,.026,.135+j*.002,.094+j*.002,j%2?ink:black,CLOTH,0,0,.008*(j-2));
  // Engraved back seams.
  for(let s of [-1,1])trim(g,[[s*.153,.382,-.064],[s*.081,.285,-.106],[0,.234,-.116],[-s*.117,.138,-.071]],seam);
  if(red)band(g,.455,.023,.062,.059,ink,CLOTH);
  collar(g,red);
}
function belts(g,red){
  const tint=red?crimson:azure;
  bell(g,[[-.081,.169,.103],[-.016,.154,.113],[.11,.136,.093],[.161,.125,.092],[.228,.128,.087]],ink,CLOTH,14);
  for(let k=0;k<5;k++)band(g,.098+k*.021,.023,.149,.111,k===3?tint:mul(black,1.66),CLOTH,0,0,-.016+.007*k);
  let rim=(t,b)=>V(sin(t*TAU)*.156,.132+.023*sin(t*TAU+.164)+b,cos(t*TAU)*.113);
  for(let i=0;i<32;i++){
    let a=i/32,b=(i+1)/32;
    g.quad(rim(a,-.014),rim(b,-.014),rim(b,.014),rim(a,.014),tint,CLOTH);
    g.quad(rim(a,-.056),rim(b,-.056),rim(b,-.021),rim(a,-.021),black,ARMOR);
  }
  g.with(frame(-.006,.134,.117,0,0,.133),()=>{
    block(g,nickel,ARMOR,0,0,0,.056,.039,.012,.06,.0022);
    block(g,deepBlue,ARMOR,0,0,.007,.043,.0235,.003,.09,0);
    block(g,brass,ARMOR,-.009,0,.009,.023,.004,.004,.07,0);
  });
  for(let x of [-.092,-.058,.071,.102])gem(g,V(x,.084,.115-abs(x)*.18),.004,.005,nickel);
  // Alternating long and short skirt panels. Slashed tips fan away from the knee.
  for(let j=0;j<14;j++){
    const a=j*TAU/14;
    if(j===0)continue;
    const fall=.202+.164*(.5-.5*cos(a))+.057*sin(7.31*j)+(red?.197:0);
    const element=(angle,r,y)=>V(sin(angle)*r,y,cos(angle)*r*.767);
    const l=element(a-.27,.168,.092),rr=element(a+.292,.17,.085);
    const d=element(a+.261,.226,-fall+.088),tip=element(a+.038,.246,-fall),b=element(a-.239,.215,-fall+.074);
    const center=element(a,.214,-fall*.45);
    plate(g,[l,rr,d,tip,b],center,mul(j%2?night:black,.83+j%3*.14),red?CLOTH:BROCADE,red?lava:ink,.007);
    stroke(g,[rr,d,tip,b],.0025,red?lava:seam,CLOTH,3);
    for(let k=0;k<3;k++){
      let u=(.16+k*.24);
      let path=[rr.clone().lerp(d,u),rr.clone().lerp(tip,.18+u*.54).addScaledVector(V(sin(a),0,cos(a)),.021)];
      stroke(g,path,.001,red?rustRed:seam,CLOTH,3);
    }
  }
  for(const s of [-1,1])lock(g,[[s*.011,.082,.127],[s*.016,-.044,.166],[s*.056,-.157,.198],[s*.078,-.268+s*.033,.207],[s*.085,-.346+s*.056,.223]],.023,tint,mul(tint,1.26),CLOTH,9,.18);
  sheath(g,red);
}
function sheath(g,red){
  // Scabbard on the left hip counterbalances the shoulder armour.
  const path=[V(.165,.104,.07),V(.205,.045,-.153),V(.246,-.109,-.531),V(.284,-.183,-.825)];
  cord(g,path,t=>.0184-.005*t,ink,ARMOR,11);
  stroke(g,[path[0],path[0].clone().lerp(path[1],.14)],.022,nickel,ARMOR,8,false,true);
  for(let j=0;j<3;j++){
    const t=j*.166+.18;
    stroke(g,[path[0].clone().lerp(path[3],t),path[0].clone().lerp(path[3],t+.023)],.018,red?crimson:deepBlue,CLOTH,7);
  }
}
const rustRed=[.292,.093,.038];

function upperArm(g,s,red,monster,tailored){
  if(!tailored)bell(g,[[-.34,.041,.052],[-.301,.061,.06],[-.278,.077,.067],[-.253,.062,.071],[-.194,.079,.075],[-.122,.083,.074],[-.044,.082,.084],[.024,.059,.065],[.049,.032,.035]],monster?ink:night,monster||red||s<0?CLOTH:BROCADE,14);
  if((s<0&&!red)||monster){
    // Three articulated, swept lames over the right shoulder; each ridge is hand ruled.
    for(let j=0;j<3;j++){
      let b=-.035-j*.079,span=.099-j*.006;
      const top=b+.152-.016*j;
      const path=[V(s*.006,b+.035,.082),V(s*.071,b+.067,.081),V(s*(.12+.021*j),top,.006),V(s*.081,b+.067,-.082),V(s*.017,b+.027,-.092),
        V(s*.049,b-.021,-.088),V(s*.084,b-.046,-.058),V(s*span,b-.052,.002),V(s*.089,b-.045,.071),V(s*.028,b-.031,.093)];
      const ridge=V(s*(span+.015),b+.033,.025);
      plate(g,path,ridge,monster?ink:darkSteel,ARMOR,ink,.009);
      stroke(g,path.slice(4).concat([path[0]]),.00276,metal,ARMOR,4);
      stroke(g,path.slice(0,5),.00268,nickel,ARMOR,4);
      stroke(g,[path[2],ridge,path[8]],.00181,metal,ARMOR,4);
      gem(g,V(s*.057,b-.012,.094),.0057,.0061,monster?fire:light,LIGHT);
    }
  }else if(!tailored){
    band(g,-.273,.034,.073,.071,black,CLOTH,0,0,.013);
    band(g,-.245,.014,.076,.071,seam,CLOTH,0,0,-.013);
  }
}
function forearm(g,s,red,monster){
  bell(g,[[-.293,.033,.037],[-.225,.041,.041],[-.148,.052,.054],[-.081,.061,.064],[-.043,.052,.057],[.028,.052,.045]],night,CLOTH,10);
  if(s<0||red||monster){
    const c=red?lava:darkSteel;
    for(let j=0;j<4;j++){
      const y=-.212+j*.051,w=.044+j*.006;
      bell(g,[[y-.035,w,w],[y-.029,w+.003,w+.004],[y+.014,w+.006,w+.007],[y+.032,w+.001,w+.001]],c,ARMOR,9);
      band(g,y+.014,.006,w+.0063,w+.008,red?rustRed:metal);
      gem(g,V(.009*s,y,w+.0055),.004,.004,nickel);
    }
    trim(g,[[s*.029,-.253,.028],[s*.044,-.161,.041],[s*.053,-.055,.055]],metal,ARMOR,.0028);
  }else for(let j=0;j<7;j++){
    const w=.044+j*.0025;
    band(g,-.21+.024*j,.016,w,w,mul(ink,1.37+(j%2)*.54),CLOTH,0,0,j%2?.017:-.017);
  }
  band(g,-.262,.014,.04,.043,black);band(g,-.241,.006,.043,.042,metal);
}
function hand(g,s,red,monster){
  // Closed striking fist on the right; relaxed, individually tapered fingers on the left.
  bell(g,[[-.047,.028,.033],[-.026,.039,.046],[.015,.038,.046],[.05,.033,.036]],monster?darkSteel:black,ARMOR,8);
  const tint=red?[.40,.178,.117]:[.25,.129,.096];
  for(let j=0;j<4;j++){
    let z=.032-.021*j,w=.0098-(j===3?.0016:0),l=(.046-.007*abs(1-j))*(monster?1.87:1);
    let a=V(s*.023,-.025,z),b=V(s*.016,-.044,z),c=V(s<0?.006:s*.011,-.043-l*(s<0?.21:.78),z+.003),d=V(s<0?.026:-.006,-.046-l*(s<0?.079:1.16),z+.009);
    stroke(g,[a,b,c],w,black,ARMOR,6);
    stroke(g,[c,d],t=>w*(1-.36*t),monster?metal:tint,monster?ARMOR:13,6,false,true);
  }
  stroke(g,[V(-s*.018,.017,.027),V(-s*.038,-.014,.039),V(-s*.042,-.037,.018)],.0124,ink,ARMOR,7,false,true);
}
function legs(g,s,red,monster,part){
  if(part===0){
    bell(g,[[-.485,.056,.062],[-.448,.084,.086],[-.405,.102,.085],[-.361,.092,.083],[-.326,.108,.093],
      [-.236,.097,.101],[-.165,.099,.096],[-.062,.095,.105],[.025,.077,.083]],black,CLOTH,13);
    for(const sign of [-1,1])trim(g,[[sign*.045,-.052,.077],[sign*.077,-.23,.065],[sign*.054,-.385,.069],[sign*.032,-.442,.078]],mul(seam,.56),CLOTH,.0021);
    if(monster){
      const pts=[[-.077,-.094,.061],[0,-.061,.089],[.082,-.113,.061],[.063,-.284,.081],[0,-.364,.095],[-.051,-.281,.082]];
      plate(g,pts,[0,-.198,.129],darkSteel);
    }
  }else if(part===1){
    bell(g,[[-.468,.04,.048],[-.389,.048,.056],[-.345,.052,.049],[-.23,.064,.061],[-.125,.072,.068],[-.04,.068,.069],[.014,.068,.064]],night,CLOTH,10);
    for(let i=0;i<7;i++){
      const y=-.358+.049*i,w=.052+.021*sin((i+.3)*.39);
      band(g,y,.029,w+.003,w,i%3?black:ink,CLOTH,0,0,i%2?-.021:.023);
    }
    for(let j=0;j<2;j++){
      const h=-.232+j*.122,w=.064+j*.009;
      band(g,h,.021,w+.005,w+.003,red?lava:black,ARMOR);
      block(g,nickel,ARMOR,s*w*.72,h,w*.754,.016,.022,.009,.06,.0024);
      block(g,ink,ARMOR,s*w*.72,h,w*.754+.006,.008,.012,.004,.06,0);
    }
    if(monster)plate(g,[[-.064,.022,.06],[0,.083,.078],[.072,.025,.062],[.04,-.093,.061],[0,-.18,.085],[-.059,-.094,.061]],[0,-.043,.112],darkSteel);
  }else{
    const shoe=(y,w,d,z)=>oval(0,y,z,w,d,13,0,(p,a)=>{p.x*=.91+.1*cos(a);p.z+=.012*cos(a)**3});
    loft(g,[shoe(-.104,.051,.11,.052),shoe(-.089,.055,.114,.052),shoe(-.075,.055,.114,.052)],ink,ARMOR);
    loft(g,[shoe(-.076,.056,.111,.052),shoe(-.05,.056,.107,.05),shoe(-.033,.051,.073,.022),shoe(.012,.047,.055,-.003),shoe(.051,.046,.054,-.005)],black,ARMOR);
    stroke(g,shoe(-.076,.054,.113,.053),.0023,metal,ARMOR,3,true);
    for(let j=0;j<3;j++)trim(g,[[-.039,-.047,.062+.022*j],[0,-.022-.007*j,.076+.018*j],[.039,-.047,.062+.022*j]],seam,ARMOR,.0034);
    band(g,.007,.02,.052,.057,black,ARMOR,0,0,.009);
  }
}
function blade(g,red,monster){
  const glow=red||monster?fire:light,tone=red||monster?crimson:azure;
  // The fantasy crescent edge has a split engraving and a subtly curved swept silhouette.
  const at=t=>V(.045*t*t,.137+t*1.003,0);
  const tip=at(1);
  const P=(t,k,d=0)=>at(t).add(V(k*(.023-.007*t)*(1-Math.pow(t,15)),0,d*(1-t**12)));
  for(let j=0;j<24;j++){
    const a=j/24,b=(j+1)/24;
    for(const side of [-1,1]){
      g.quad(P(a,-1.03),P(a,.24,.007*side),P(b,.24,.007*side),P(b,-1.03),darkSteel,ARMOR);
      g.quad(P(a,.24,.007*side),P(a,.72,.004*side),P(b,.72,.004*side),P(b,.24,.007*side),white,ARMOR);
      g.quad(P(a,.72,.004*side),P(a,1.17),P(b,1.17),P(b,.72,.004*side),glow,LIGHT);
      g.quad(P(a,-.71,.002*side),P(a,-.592,.003*side),P(b,-.592,.003*side),P(b,-.71,.002*side),tone,LIGHT);
    }
  }
  stroke(g,curve(22,t=>P(t,1.12)),t=>.0034-.0027*t,glow,LIGHT,4);
  bell(g,[[-.196,.012,.013],[-.184,.018,.02],[.112,.017,.019],[.127,.014,.014]],ink,ARMOR,8);
  for(let i=0;i<10;i++){band(g,-.17+i*.029,.008,.0181,.019,tone,CLOTH,0,0,i%2?.007:-.007)}
  for(let [y,w,h] of [[-.19,.023,.018],[.093,.026,.012],[.124,.031,.014]])bell(g,[[y-h,w,w],[y,w,w]],metal,ARMOR,9);
  bell(g,[[.101,.045,.04],[.109,.078,.059],[.117,.064,.051]],darkSteel,ARMOR,10);
  circle(g,V(0,.114,0),.074,.0038,nickel,ARMOR,UP,17,.785);
}
function beast(g,boss){
  const size=boss?1.19:1.06;
  g.with(frame(0,0,0,0,0,0,size),()=>{
    bell(g,[[-.142,.036,.044,0,.051],[-.089,.087,.092],[-.048,.116,.119],[.034,.118,.12],[.104,.078,.084],[.132,.03,.047]],ink,ARMOR,10);
    for(const s of [-1,1]){
      const mirror=rows=>rows.map(([x,y,z])=>[s*x,y,z]);
      plate(g,mirror([[.004,.025,.137],[.049,.092,.11],[.118,.069,.069],[.149,.024,.04],[.083,.017,.129],[.012,-.005,.146]]),[s*.071,.057,.141],darkSteel);
      plate(g,mirror([[.009,-.027,.141],[.047,-.031,.143],[.111,.008,.084],[.087,-.068,.095],[.04,-.129,.101]]),[s*.074,-.046,.127],black);
      const p=mirror([[.015,-.013,.148],[.086,.015,.131],[.061,-.017,.143],[.03,-.027,.148]]).map(a=>V(...a));
      g.quad(...p,fire,LIGHT);
      for(let k=0;k<(boss?3:2);k++){
        const h=.12+(boss?.167:.046)-k*.052;
        const points=mirror([[.073,.054,.004],[.149,.057-k*.023,-.006],[.194,.119-k*.034,-.053],[.201-k*.037,h,-.114-k*.071]]);
        cord(g,points,t=>.036*(1-t*.979),k===0?darkSteel:black,ARMOR,8);
        cord(g,points.map(([x,y,z])=>[x,y+.009,z+.013]),t=>.003*(1-.95*t),lava,IRON,7);
      }
    }
    plate(g,[[0,.095,.106],[.032,.018,.133],[0,-.119,.145],[-.032,.015,.132]],[0,-.019,.163],metal);
    gem(g,V(0,.048,.149),.009,.024,fire,LIGHT);
  });
}
export function outfit(g,kind,offset){
  const red=kind==='ronin',monster=kind==='fiend'||kind==='oni',hero=kind==='hero';
  const joint=i=>g.bone=offset+i;
  const tailored=hero&&wardrobeSets.has('Atelier');
  const travelling=hero&&wardrobeSets.has('Travel');
  const braced=hero&&wardrobeSets.has('Bracers');
  const combed=hero&&wardrobeSets.has('Plume');
  joint(1);if(travelling)sheath(g,false);else belts(g,red||monster);
  joint(2);if(!tailored)torso(g,red||monster);
  if(monster){
    for(let j=0;j<4;j++){
      const y=.137+j*.061,w=.172+j*.0123;
      plate(g,[[-w,y+.087,.064],[0,y+.043,.132],[w,y+.087,.064],[w*.71,y+.004,.113],[0,y-.032,.15],[-w*.72,y+.004,.113]],[0,y+.021,.176],darkSteel,ARMOR);
      gem(g,V(0,y+.02,.178),.011+j*.004,.035,j===3?fire:lava,j===3?LIGHT:IRON);
    }
    for(const s of [-1,1])for(let j=0;j<3;j++)cord(g,[[s*.126,.363-j*.042,-.067],[s*.239,.48-j*.056,-.197],[s*.283,.608-j*.091,-.304]],
      t=>.049*(1-t*.989),darkSteel,ARMOR,5);
  }
  joint(3);
  if(monster)beast(g,kind==='oni');else if(!combed){coiffure(g,red);joint(17);plume(g,red)}
  for(const s of [-1,1]){
    const j=s<0?4:7;
    joint(j);if(!braced)upperArm(g,s,red,monster,tailored);
    joint(j+1);if(!tailored)forearm(g,s,red,monster);
    joint(j+2);if(!braced)hand(g,s,red,monster);
    if(!travelling)for(let part=0;part<3;part++){joint(j+6+part);legs(g,s,red,monster,part)}
  }
  joint(16);blade(g,red,monster);
}
