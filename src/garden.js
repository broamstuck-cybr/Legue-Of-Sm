// Low, hand-placed ecologies for the drowned sanctuary. All shapes and marks are original.
// Worn artifacts and live plants share one static batch; no new shader features or textures.
import {V,PI,TAU,sin,cos,rng,abs,max,min,sqrt,lerp,clamp,mul,frame} from './math.js';
import {Mesh,UP,STONE,CLIFF,IRON,CLOTH,LEAF,WOOD,cap,curve,stroke,edges,project} from './mesh.js';

const rockBlue=[.167,.190,.198],darkFace=[.051,.076,.075],paleRim=[.21,.231,.218];
const bronze=[.284,.169,.077],patina=[.077,.143,.124],ink=[.057,.061,.046];
const plain=[.108,.166,.105],sage=[.141,.198,.103],burnt=[.254,.080,.029];
const ash=[.219,.209,.173];
const offset=(p,x,y,z)=>V(p.x+x,p.y+y,p.z+z);
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const between=(p,q,t)=>p.clone().lerp(q,t);

function rock(g,r,x,y,z,w,h,d,turn=0,colonized=.7){
  const count=8+Math.floor(r(0,3)),ax=cos(turn),az=sin(turn);
  const grain=r(-.18,.20);
  const corners=Array.from({length:count},(_,i)=>{
    const a=i/count*TAU+r(-.118,.118);
    return [sin(a)*w*r(.74,1.19),cos(a)*d*r(.78,1.22),r(-.23,.19),r(.85,1.19)];
  });
  // Pushed off-axis upper slabs, with an undercut along the bedding plane.
  const rings=[[0,.76],[.21,1.02],[.47,.93],[.53,.96],[.79,.68],[.99,.38]].map(([l,k],i)=>
    corners.map(([u,v,j,b],n)=>{
      const U=u*k*(1+.10*sin(n*1.8+i*.7))+w*grain*l;
      const W=v*k*(1+.15*cos(n*.9-i))*b+d*.19*l;
      return V(x+ax*U+az*W,y+h*(l+j*(.10+.4*l))+h*.065*l*sin(n*1.43+.2),z-az*U+ax*W);
    }));
  const id=r(), phase=r(-.1,.1), hue=mix(rockBlue,[.173,.157,.138],r(0,.57));
  const moss=mix([.076,.107,.067],[.123,.151,.087],r(.13,.68));
  for(let band=0;band<rings.length-1;band++){
    const a=rings[band],b=rings[band+1];
    for(let j=0;j<count;j++){
      const k=(j+1)%count;
      const A=a[j],B=a[k],C=b[k],D=b[j];
      const co=colonized*(.53+.44*sin(j*1.79+id*9)+phase);
      const base=mul(mix(hue,darkFace,band===0?.3:band===2?.44:.03),r(.74,1.13));
      // Change the diagonal rather than make a stack of planar hoops.
      if((band+j)%2===0){
        g.tri(A,B,C,base,CLIFF,.74+.24*band/5,.91);
        g.tri(A,C,D,mul(base,r(.91,1.12)),CLIFF,.79+.21*band/5,1.11);
      }else{
        g.tri(A,B,D,base,CLIFF,.77+.23*band/5,1.11);
        g.tri(B,C,D,mul(base,r(.88,1.06)),CLIFF,.84+.16*band/5,.91);
      }
      if(band>=3&&co>.41){
        const center=between(D,C,.5),edge=between(A,B,.37);
        const n=V().crossVectors(B.clone().sub(A),D.clone().sub(A)).normalize();
        patch(g,r,center,edge,n,between(D,C,r(.19,.36)),between(D,C,r(.69,.93)),mul(moss,r(.82,1.2)));
      }
    }
  }
  const top=rings.at(-1),center=top.reduce((s,v)=>s.add(v),V()).divideScalar(count);
  center.y+=.037*h;
  for(let i=0;i<count;i++){
    const next=(i+1)%count,cover=colonized*r(.25,1.45);
    const c=cover>.51?mul(moss,r(.74,1.23)):mul(hue,r(.74,1.1));
    g.tri(center,top[i],top[next],c,cover>.51?STONE:CLIFF,.97,.87,true);
  }
  return center;
}

function patch(g,r,top,base,normal,left,right,c){
  // Dappled moss advancing down the waterward facet; leave the planar mineral layer intact.
  const ridge=top.clone().addScaledVector(normal,.007),L=left.clone().addScaledVector(normal,.007),R=right.clone().addScaledVector(normal,.007);
  const P=between(top,base,r(.18,.41)).addScaledVector(normal,.016);
  g.tri(L,P,ridge,mul(c,.81),STONE,.91,1.53,true);
  g.tri(ridge,P,R,c,STONE,.95,1.21,true);
}

function dimLeaf(g,r,base,tip,width,bank,col){
  const dir=tip.clone().sub(base),angle=Math.atan2(dir.z,dir.x);
  const root=base,crown=between(base,tip,.46);crown.y+=width*.58;
  const ridge=between(base,tip,.73);ridge.y+=width*.68;
  const across=V(-sin(angle)*width,bank*width,cos(angle)*width);
  const L=crown.clone().add(across),R=crown.clone().sub(across);
  const L2=offset(ridge,across.x*.55,-width*.42+across.y*.55,across.z*.55);
  const R2=offset(ridge,-across.x*.55,-width*.42-across.y*.55,-across.z*.55);
  g.tri(root,L,crown,mul(col,r(.80,1.1)),LEAF,.94,1,true);
  g.tri(root,crown,R,mul(col,.82),LEAF,.94,1,true);
  g.tri(L,L2,crown,col,LEAF,1,1,true);
  g.tri(crown,L2,ridge,mul(col,.94),LEAF,1,1,true);
  g.tri(crown,ridge,R2,mul(col,.82),LEAF,.91,1,true);
  g.tri(crown,R2,R,mul(col,.74),LEAF,.91,1,true);
  g.tri(L2,tip,ridge,col,LEAF,1,1,true);
  g.tri(ridge,tip,R2,mul(col,.86),LEAF,1,1,true);
}
function fern(g,r,root,size,lobes,spent=false){
  const spokes=Math.floor(r(4,7)),first=r(0,TAU);
  for(let j=0;j<spokes;j++){
    const a=first+j*TAU/spokes+r(-.4,.45);
    const L=size*r(.71,1.26),lift=size*r(.45,.96),s=sin(a),c=cos(a),warp=r(-.24,.25);
    const f=t=>offset(root,(L*t*s+L*t*t*c*warp),lift*sin(t*1.96)+.063*t*L,(L*t*c-L*t*t*s*warp));
    const palette=spent?mix(sage,[.196,.162,.06],r(.21,.8)):mix(plain,sage,r(.17,.87));
    stroke(g,curve(8,f),t=>(.013-.011*t)*size,mul(palette,.97),LEAF,3);
    for(let k=0;k<lobes;k++){
      const t=(k+1)/(lobes+1);
      const P=f(t);
      const len=size*(.22+.08*sin(PI*t))*(1-.78*t*t);
      for(let sign of [-1,1]){
        const tip=offset(P,sign*c*len+s*size*(.074+.087*t),size*(.025+.046*t)*r(.5,1.4),-sign*s*len+c*size*(.074+.087*t));
        if(lobes>4)dimLeaf(g,r,P,tip,len*.232,r(-.6,.6),mul(palette,r(.70,1.23)));
        else{
          const streak=between(P,tip,.49),tone=mul(palette,r(.74,1.16));
          g.tri(P,offset(streak,sign*s*len*.20,-.006,sign*c*len*.20),tip,tone,LEAF,1,1,true);
          g.tri(P,tip,offset(streak,-sign*s*len*.16,-.004,-sign*c*len*.16),mul(tone,.78),LEAF,.96,1,true);
        }
      }
    }
    const u=f(.85);
    dimLeaf(g,r,u,f(1.04),.034*size,.44,mul(palette,1.1));
  }
}
function reeds(g,r,root,radius,count){
  for(let i=0;i<count;i++){
    let a=r(0,TAU),L=r(.072,.237)*radius,p=offset(root,r(-.22,.22)*radius,0,r(-.14,.14)*radius);
    const d=V(sin(a),0,cos(a)),w=L*r(.084,.147),h=L*r(.7,1);
    const q=p.clone().addScaledVector(d,L*.24);q.y+=h*.70;
    const t=p.clone().addScaledVector(d,L*.81);t.y+=h*.97;
    const bx=d.z*w,bz=-d.x*w,c=mul(i%7?plain:[.176,.159,.072],r(.74,1.37));
    g.quad(offset(p,bx,0,bz),offset(p,-bx,0,-bz),offset(q,-bx*.67,0,-bz*.67),offset(q,bx*.55,0,bz*.55),c,LEAF,.86);
    g.tri(offset(q,bx*.55,0,bz*.55),offset(q,-bx*.67,0,-bz*.67),t,mul(c,1.13),LEAF);
  }
}
function leafLitter(g,r,p,s,angle,wet=false){
  // Maple blade with forked lobes, crimped edge and a stem, rather than a screen-aligned diamond.
  const flat=[[0,.71],[.105,.28],[.44,.44],[.35,.12],[.55,-.03],[.26,-.18],[.28,-.32],[0,-.42],[-.25,-.34],[-.23,-.15],[-.46,-.07],[-.28,.17],[-.37,.43],[-.088,.29]];
  const A=cos(angle),B=sin(angle),t=mix(burnt,[.322,.188,.068],r(0,.73)),rotate=(u,v,h)=>offset(p,s*(A*u+B*v),h,s*(-B*u+A*v));
  const pts=flat.map(([a,b],i)=>rotate(a,b,s*r(.013,i%3===1?.13:.072)));
  for(let j=0;j<pts.length;j++){
    g.tri(p,pts[j],pts[(j+1)%pts.length],mul(t,r(.71,1.23)),wet?WOOD:CLOTH,.78,2.2,true);
  }
  const L=rotate(.001,-.42,.002),R=rotate(-.071,-.69,.009);
  stroke(g,[L,R],.011*s,mul(t,.67),WOOD,3);
}

function basin(g,r,x,z,y=0){
  g.with(frame(x,y,z,0,-.31,0),()=>{
    const cuts=32,shift=.122;
    const stress=(a)=>.033*sin(a*7+shift)+.022*cos(a*11-.45);
    const split=(a)=>max(0,1-abs(a-1.01)*4.1)**1.37+max(0,1-abs(a-3.98)*4.7)**2;
    const ring=([h,w,jitter=1],inside=false)=>Array.from({length:cuts},(_,j)=>{
      const a=j/cuts*TAU,rad=w*(1+stress(a)*jitter+.045*cos(a*2.0));
      const chip=split(a);
      return V(sin(a)*rad+jitter*.027*sin(h*5),h+jitter*(.007*cos(a*5)-chip*.047),cos(a)*rad*.79+(inside?.011:.008)*sin(h*5));
    });
    const profile=[[.025,.44],[.075,.53],[.11,.49],[.17,.39],[.216,.29],[.26,.27],[.30,.38],[.365,.56],[.47,.70],[.537,.743],[.564,.718],[.557,.599]];
    const outer=profile.map(p=>ring(p));
    // Years of hands polish the stone's shoulder unevenly. Keep the cut inner
    // edge and existing chips, but turn the broad upper facet into a shallow
    // worn crown. Outside silhouette, waterline, footing and other props stay.
    const crest=outer[10].map((a,j)=>{
      const angle=j/cuts*TAU,chip=split(angle);
      const p=between(a,outer[11][j],.41+.055*sin(angle*3.0-.46));
      p.y+=.006*(1-min(.83,chip*.48))+.0013*sin(angle*5.0+.23);
      return p;
    });
    const insideLip=ring([.493,.527,.84],true);
    const crown=[outer[7],outer[8],outer[9],outer[10],crest,outer[11],insideLip];
    const normal=(row,j)=>{
      const prev=(j+cuts-1)%cuts,next=(j+1)%cuts;
      const around=crown[row][next].clone().sub(crown[row][prev]);
      const across=crown[row+1][j].clone().sub(crown[row-1][j]);
      return V().crossVectors(around,across).normalize();
    };
    function rubbed(row,next,j,k,flat,col,shade){
      const points=[crown[row][j],crown[row][k],crown[next][k],crown[next][j]];
      const start=g.n, ids=[[row,j],[row,k],[next,k],[next,j]];
      for(let i=0;i<4;i++){
        const [v,l]=ids[i],a=l/cuts*TAU,pos=points[i];
        // The non-round chip cheeks still catch a hard side light.
        const soft=(v===1?.40:v===5?.64:.83)-.55*min(1,split(a));
        const n=flat.clone().lerp(normal(v,l),max(.06,soft)).normalize();
        // Preserve the original face projection so mineral streaks do not
        // flow onto a different UV axis when the normal is softened.
        const [u,t]=project(flat,pos,1.17);
        g.vertex(pos,n,col,STONE,u,t,shade);
      }
      g.i.push(start,start+1,start+2,start,start+2,start+3);
    }
    for(let i=0;i<outer.length-1;i++){
      const a=outer[i],b=outer[i+1];
      for(let j=0;j<cuts;j++){
        const k=(j+1)%cuts,pat=sin(j*1.43-.21)*.27+sin(j*.85)*.21;
        const top=i>=8;
        const col=mul(top?paleRim:rockBlue,(top?1:.86)+pat*.21+r(-.07,.06)-.19*(i===2||i===4));
        const shade=.78+.17*i/(outer.length-1);
        if(top){
          const n=V().crossVectors(a[k].clone().sub(a[j]),b[j].clone().sub(a[j])).normalize();
          const row=i-7;
          rubbed(row,row+1,j,k,n,col,shade);
          if(i===10)rubbed(4,5,j,k,n,col,shade);
        }else g.quad(a[j],a[k],b[k],b[j],col,CLIFF,shade,null,1.17);
      }
    }
    const wall=[outer.at(-1),insideLip,ring([.438,.483,.44],true),ring([.398,.428,.18],true)];
    for(let i=0;i<wall.length-1;i++){
      const a=wall[i],b=wall[i+1];
      for(let j=0;j<cuts;j++){
        const k=(j+1)%cuts;
        g.quad(a[j],a[k],b[k],b[j],mul(mix(rockBlue,darkFace,.44+.17*i),r(.87,1.11)),STONE,.82,null,1.37);
      }
    }
    const water=ring([.445,.491,0],true);
    cap(g,water,[.047,.111,.118],28,true,1,.28);
    for(let k=0;k<7;k++){
      const a=r(0,TAU),v=r(.12,.36);
      leafLitter(g,r,V(sin(a)*v,.448,cos(a)*v*.68),r(.046,.092),r(0,TAU),true);
    }
    // Curled petal incisions made into the lip, never uniformly repeated.
    for(let j=0;j<10;j++){
      const a=.21+j*TAU/10+r(-.042,.06);
      if(j===1||j===6)continue;
      for(let k of [-1,1]){
        const mark=t=>{
          const angle=a+k*(.072*sin(t*PI)+.112*t),y=.453+.031*(t-.21*t*t)-.045*split(angle);
          return V(sin(angle)*.697+.017,y,cos(angle)*.549);
        };
        stroke(g,curve(7,mark),t=>.0063-.0043*t,mul(darkFace,.98+r(.09,.19)),CLIFF,3);
      }
    }
    for(const [j,k] of [[3,4],[14,15],[18,19],[26,27]]){
      const p=outer[9][j],q=outer[9][k],L=outer[8][j],R=outer[8][k];
      const a=between(p,q,.18),b=between(p,q,.68),c=between(L,R,.54);
      const n=V().crossVectors(q.clone().sub(p),L.clone().sub(p)).normalize().negate();
      patch(g,r,between(a,b,.40),c,n,a,b,[.131,.177,.076]);
    }
    // Repaired fracture: small oxidized metal clamps straddle a stained, irregular seam.
    const crack=curve(11,t=>{
      const a=.838+.041*sin(8*t+.42)+.031*t;
      return V((.509+.207*t)*sin(a)+.02,.32+.213*t,(.413+.169*t)*cos(a));
    });
    stroke(g,crack,t=>.0084-.004*t,ink,STONE,4);
    for(const t of [.47,.72,.94]){
      const p=crack[Math.floor(t*10)];
      stroke(g,[offset(p,-.033,-.007,.008),offset(p,-.017,.006,.013),offset(p,.020,.008,.009),offset(p,.039,-.004,-.006)],.0095,mix(bronze,patina,t*.74),IRON,4,true);
    }
  });
}

function marker(g,r,x,z){
  g.with(frame(x,.0,z,0,.27,-.063),()=>{
    // A real surface relief rather than lines suspended over a block. Both weather and
    // indents are part of one closed, asymmetrically broken fieldstone silhouette.
    rock(g,r,0,-.015,-.07,.59,.151,.27,.21,.45);
    const seg=(x,y,a,b,c,d)=>{
      const t=clamp(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2),0,1);
      return Math.hypot(x-lerp(a,c,t),y-lerp(b,d,t));
    };
    const marks=[[-.235,.30,-.244,.835],[.192,.362,.242,.88],[-.131,.405,.125,.390],
      [-.152,.348,.107,.346],[-.093,.313,-.06,.523],[.026,.309,.057,.526],
      [.106,.344,.126,.454],[-.135,.45,-.052,.495],[.049,.496,.134,.459],[.228,.861,.191,.934]];
    const glyph=(x,y)=>{
      let d=1;
      for(const p of marks)d=min(d,seg(x,y,...p));
      const X=x+.045,Y=(y-.806)*.85;
      const radius=Math.hypot(X,Y),a=Math.atan2(Y,X);
      if(a>-.64&&a<3.00)d=min(d,abs(radius-.156));
      if(x<.052&&y>.75&&y<1.02)d=min(d,abs(Math.hypot(X+.02,Y-.028)-.125));
      if(x<-.09&&y>.54&&y<.735)d=min(d,abs(x+.185+.012*cos(y*40)));
      return clamp(1-d/.020,0,1);
    };
    const outline=(u,v)=>{
      const arc=sin(PI*u),chip=max(0,1-abs(u-.65)*5.1);
      const sideWidth=.35+.05*sin(PI*v)-.10*v*v+.027*sin(v*11.1);
      const x=(2*u-1)*sideWidth-.05*v+.04*sin(v*4.8);
      const end=1.006+.301*arc+.067*sin(u*14.6)-.081*chip;
      return V(x,lerp(.102,end,v)+.011*sin(u*14.3)*(1-v),.09);
    };
    const surface=(u,v)=>{
      const p=outline(u,v),edge=max(0,abs(2*u-1)-.74)/.26,age=sin(25*p.y+9*p.x)*.52+sin(p.x*35-13*p.y)*.35;
      const cut=glyph(p.x,p.y);
      p.z+=.042*sin(PI*u)+.032*sin(PI*v)-.063*edge*edge+.007*age-.024*cut;
      return [p,cut,age];
    };
    const w=48,h=48,base=g.n;
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const u=i/w,v=j/h;
      const [p,cut,age]=surface(u,v);
      const U=surface(min(1,u+.004),v)[0].sub(surface(max(0,u-.004),v)[0]);
      const W=surface(u,min(1,v+.004))[0].sub(surface(u,max(0,v-.004))[0]);
      const n=V().crossVectors(U,W).normalize();
      const run=clamp((.19-abs(p.x-.205-.019*sin(p.y*15)))*5,0,1)*clamp((p.y-.79)*2.3,0,.69);
      const root=clamp((.35-p.y)*3.1,0,.59)*(.49+.49*sin(p.x*32-3*p.y));
      const dry=mix(rockBlue,paleRim,.39+.18*age);
      const c=mix(mix(dry,[.112,.142,.090],root+run*.47),darkFace,.75*cut);
      g.vertex(p,n,c,STONE,p.x*1.43,p.y*1.43,.95-.12*cut);
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const n=base+j*(w+1)+i;
      g.i.push(n,n+1,n+w+2,n,n+w+2,n+w+1);
    }
    // Broken bevel and back share lower-frequency vertical strata with the adjoining rocks.
    const perimeter=[];
    for(let i=0;i<=16;i++)perimeter.push(surface(i/16,0)[0]);
    for(let j=1;j<=12;j++)perimeter.push(surface(1,j/12)[0]);
    for(let i=15;i>=0;i--)perimeter.push(surface(i/16,1)[0]);
    for(let j=11;j>=1;j--)perimeter.push(surface(0,j/12)[0]);
    const stoneBody=perimeter.map(p=>V(.922*p.x-.016,.963*p.y+.026,p.z-.150-.037*sin(p.y*6.8)));
    const mid=stoneBody.map((p,i)=>between(p,perimeter[i],.27).add(V(.006*sin(i*.79),.011*cos(i*.72),-.004)));
    edges(g,mid,perimeter,mul(rockBlue,.92),CLIFF,.94,1.33);
    edges(g,stoneBody,mid,mul(paleRim,.81),CLIFF,.87,1.33);
    const back=V(-.022,.605,-.099);
    for(let i=0;i<stoneBody.length;i++){
      const j=(i+1)%stoneBody.length;
      g.tri(back,stoneBody[j],stoneBody[i],mul(rockBlue,r(.8,1.08)),CLIFF,.94,1.3);
    }
  });
}

function pebble(g,r,x,y,z,w,h,d){
  const turn=r(0,TAU),n=5+(r()>.65?1:0),tone=mul(rockBlue,r(.66,1.22));
  const a=[],b=[];
  for(let j=0;j<n;j++){
    const t=turn+TAU*j/n+r(-.098,.098),u=sin(t)*w*r(.65,1.18),v=cos(t)*d*r(.7,1.1);
    a.push(V(x+u,y,z+v));
    b.push(V(x+u*.51-.24*w,y+h*r(.67,1.16),z+v*.50+d*.19));
  }
  edges(g,a,b,tone,CLIFF,.88,1.71);
  cap(g,b,mix(tone,[.149,.153,.107],r(.10,.51)),STONE,true,.93,1.5);
}

function chipsAndSeep(g,r,a,b,z){
  // Separate stone cheek sections over the damp seam. The thin, recessed channel is walkable.
  let x=a;
  while(x<b-.18){
    const w=min(r(.48,1.03),b-x),depth=r(.071,.131);
    const pos=(u,v,k)=>V(x+w*u,k,z+depth*v+.021*sin((x+w*u)*3.3));
    for(let s of [-1,1]){
      const rise=r(.033,.071);
      let p=[pos(.012,s*1.08,.003),pos(.063,s*.82,rise),pos(.92,s*.84,rise+r(-.012,.008)),pos(.992,s*1.34,.005),
        pos(.981,s*1.79,.007),pos(.074,s*1.79,rise*.7)];
      if(s<0)p.reverse();
      cap(g,p,mul(rockBlue,r(.71,1.07)),CLIFF,true,.95,1.8);
      const shade=p.map(u=>offset(u,0,-.021,0));
      edges(g,shade,p,darkFace,STONE,.84,1.51);
    }
    const q=mul([.063,.112,.123],r(.74,1.17)),m=r(.48,.58);
    g.quad(pos(.006,-.73,.004),pos(.995,-.72,.004),pos(.987,m,.005),pos(.004,.69,.006),q,IRON,.92,UP,2.1);
    x+=w;
  }
}

export function garden(){
  const g=new Mesh('weathered votive court and wet ferns'),r=rng(517331);
  chipsAndSeep(g,r,-8.15,-2.28,-3.29);
  chipsAndSeep(g,r,2.64,8.80,-3.25);
  basin(g,r,-3.46,-3.70,.011);
  marker(g,r,3.92,-3.86);

  // Cluster centers chosen in camera-side tiers; no repeated border stripe or props on the dais.
  const pads=[
    [-5.41,-3.91,.68,.48,.41,.72],[-5.88,-4.14,.51,.25,.32,.80],[-4.83,-4.12,.38,.27,.64,.89],
    [-3.31,-4.5,.42,.39,.30,.67],[-2.70,-4.28,.53,.32,.28,.76],[-1.63,-4.60,.41,.31,.32,.51],
    [2.75,-4.30,.55,.41,.49,.68],[4.65,-4.00,.54,.46,.34,.65],[5.45,-4.24,.75,.58,.47,.82],
    [6.22,-4.14,.72,.31,.44,.23],[7.76,-3.83,.47,.34,.40,.61],[-8.13,-4.07,.64,.32,.31,.53],
    [-5.18,3.24,.70,.31,.36,.74],[-4.31,3.32,.38,.17,.21,.28],[5.68,3.26,.47,.20,.36,.71],
    [6.37,3.41,.71,.34,.45,.62],[-9.25,3.42,.61,.29,.48,.72]
  ];
  for(const [i,[x,z,w,h,d,moss]] of pads.entries()){
    rock(g,r,x,-.028,z,w,h,d,r(-.81,2.8),moss);
    const sc=size=>size*r(.71,1.12);
    const y=-.005, side=i%2?-1:1;
    if(i%3!==1){
      fern(g,r,V(x+side*w*.39,y,z+d*.63),sc(.33+w*.18),[0,2,7,8].includes(i)?6:4,i%7===2);
      reeds(g,r,V(x-side*w*.33,y,z-d*.75),sc(.99),12);
    }
    if(i<13)for(let n=0;n<4;n++){
      const k=r(.042,.142);
      pebble(g,r,x+r(-w*1.05,w*.98),-.014,z+r(d*.49,d*1.37),k,r(.028,.106),k*r(.57,1.1));
    }
  }
  for(const [X,Z,n,d] of [[-3.81,-3.23,15,.61],[-4.55,-3.56,21,.66],[3.69,-3.31,17,.49],[5.45,-3.26,17,.58],[-5.73,3.09,8,.82],[6.69,2.96,8,.68]]){
    for(let i=0;i<n;i++){
      const a=r(0,TAU),l=d*sqrt(r()),x=X+sin(a)*l,z=Z+cos(a)*l*.51;
      leafLitter(g,r,V(x,.004,z),r(.052,.17),r(0,TAU),i%3===2);
    }
  }
  return [g.seal()];
}
