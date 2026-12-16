/*
  A small, deliberately restricted shader dialect keeps the two *native* raster pipelines
  identical. Geometry uses [0,w] reversed clip depth; only the GL final vertex output is
  remapped to [-w,w]. All screen sample coordinates here are bottom-up.
*/
export const BONE_COUNT=256;
export const UNIFORM_FLOATS=16*3+4*9+4*16+4*8+4*16;
const uniformFields=[
  ['mat4','vp'],['mat4','ivp'],['mat4','sunVP'],
  ['vec4','eyeT'],['vec4','sun'],['vec4','size'],['vec4','fx'],['vec4','opt'],
  ['vec4','viewDir'],['vec4','weather'],['vec4','strike'],['vec4','splash']
];
function wg(s){
  return s.replace(/\b(vec[234]|float|int|bool|mat4)\s+(\w+)\s*=/g,'var $2:$1=')
    .replace(/\bvec([234])\b/g,'vec$1f').replace(/\bmat4\b/g,'mat4x4f')
    .replace(/\bfloat\b/g,'f32').replace(/\bint\b/g,'i32')
    .replace(/\binversesqrt\b/g,'inverseSqrt').replace(/\batan\(/g,'atan2(')
    .replace(/\bmod\(([^,]+),([^)]*)\)/g,'($1 % $2)');
}
function globals(gpu){
  if(!gpu)return `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp sampler2D;
layout(std140) uniform Frame { ${uniformFields.map(([t,n])=>t+' '+n+';').join('\n')}
vec4 feet[16]; vec4 actors[8]; vec4 toe[16]; } u;
layout(std140) uniform Pose { mat4 mat[256]; } skin;
`;
  return `diagnostic(off,derivative_uniformity);
struct Frame { ${uniformFields.map(([t,n])=>n+':'+wg(t)+',').join('\n')}
feet:array<vec4f,16>,actors:array<vec4f,8>,toe:array<vec4f,16>, }
struct Pose { mat:array<mat4x4f,256> }
@group(0) @binding(0) var<uniform> u:Frame;
@group(0) @binding(1) var<uniform> skin:Pose;
`;
}
function fun(gpu,ret,name,args,body){
  if(!gpu)return ret+' '+name+'('+args+'){'+body+'}\n';
  return 'fn '+name+'('+args.split(',').filter(Boolean).map(s=>{let [t,n]=s.trim().split(' ');return n+':'+wg(t)}).join(',')+')->'+wg(ret)+'{'+wg(body)+'}\n';
}
function shared(gpu){
  return fun(gpu,'float','sat','float x','return clamp(x,0.0,1.0);')
  +fun(gpu,'float','hash','vec2 p',`vec3 q=fract(vec3(p.x,p.y,p.x)*0.1031);q=q+vec3(dot(q,q.yzx+vec3(33.33)));return fract((q.x+q.y)*q.z);`)
  +fun(gpu,'float','cutStroke','vec2 p, float lo, float hi, float v, float drift, float wide, float bow',`
    float u=clamp((p.x-lo)/(hi-lo),0.0,1.0);
    float down=max(0.0,sin(3.14159265*u));
    float centre=v+drift*u+bow*down;
    float width=wide*pow(down,0.84)*mix(0.64,1.28,u);
    return max(abs(p.y-centre)-width,max(lo-p.x,p.x-hi)*1.8);
  `)
  +fun(gpu,'float','crestCut','vec2 p',`
    return min(cutStroke(p,0.123,0.414,0.433,0.073,0.0275,0.041),
               cutStroke(p,0.168,0.337,0.377,0.056,0.0123,0.024));
  `)
  +fun(gpu,'vec3','rayAt','vec2 st',`vec4 p=u.ivp*vec4(st*2.0-vec2(1.0),0.0,1.0);return normalize(p.xyz/p.w-u.eyeT.xyz);`)
  +fun(gpu,'vec3','haze','vec3 dir',`
    float forward=sat(dot(dir,u.sun.xyz));
    float t=smoothstep(-0.24,0.62,dir.y);
    return mix(vec3(0.173,0.253,0.265),vec3(0.039,0.114,0.168),t)+vec3(0.62,0.33,0.118)*pow(forward,14.0);
  `);
}
function surfaces(gpu){
  let decl=gpu?`
@group(0) @binding(2) var tileA:texture_2d_array<f32>;
@group(0) @binding(3) var tileD:texture_2d_array<f32>;
@group(0) @binding(4) var shadowMaps:texture_depth_2d;
@group(0) @binding(5) var mirrored:texture_2d<f32>;
@group(0) @binding(6) var wrapS:sampler;
@group(0) @binding(7) var clampS:sampler;
fn albedo(uv:vec2f,k:f32)->vec4f{return textureSample(tileA,wrapS,uv,i32(k));}
fn detail(uv:vec2f,k:f32)->vec4f{return textureSample(tileD,wrapS,uv,i32(k));}
fn stoneU(uv:vec2f)->vec2f{return dpdx(uv);}
fn stoneV(uv:vec2f)->vec2f{return dpdy(uv);}
fn stoneD(uv:vec2f,dx:vec2f,dy:vec2f)->vec4f{return textureSampleGrad(tileD,wrapS,uv,0,dx,dy);}
fn stoneA(uv:vec2f,dx:vec2f,dy:vec2f)->vec4f{return textureSampleGrad(tileA,wrapS,uv,0,dx,dy);}
fn reflected(uv:vec2f)->vec3f{return textureSampleLevel(mirrored,clampS,vec2f(uv.x,1.-uv.y),0.).rgb;}
fn sunDepth(st:vec2f)->f32{let sz=vec2i(textureDimensions(shadowMaps));return textureLoad(shadowMaps,clamp(vec2i(vec2f(st.x,1.-st.y)*vec2f(sz)),vec2i(0),sz-vec2i(1)),0);}
`:`
uniform sampler2DArray tileA;
uniform sampler2DArray tileD;
uniform sampler2D shadowMaps;
uniform sampler2D mirrored;
vec4 albedo(vec2 uv,float k){return texture(tileA,vec3(uv,k));}
vec4 detail(vec2 uv,float k){return texture(tileD,vec3(uv,k));}
vec2 stoneU(vec2 uv){return dFdx(uv);}
vec2 stoneV(vec2 uv){return dFdy(uv);}
vec4 stoneD(vec2 uv,vec2 dx,vec2 dy){return textureGrad(tileD,vec3(uv,0.0),dx,dy);}
vec4 stoneA(vec2 uv,vec2 dx,vec2 dy){return textureGrad(tileA,vec3(uv,0.0),dx,dy);}
vec3 reflected(vec2 uv){return texture(mirrored,uv).rgb;}
float sunDepth(vec2 st){return texture(shadowMaps,st).r;}
`;
  return decl+fun(gpu,'float','visibility','vec3 pos, vec3 norm',`
  vec3 clip=(u.sunVP*vec4(pos+norm*0.012,1.0)).xyz;
  vec2 st=clip.xy*0.5+vec2(0.5);
  if(max(abs(clip.x),abs(clip.y))>0.995||u.opt.z<1.0){return 1.0;}
  float z=clip.z+0.00022+0.00030*(1.0-sat(dot(norm,u.sun.xyz)));
  float d=0.94/u.opt.z;
  float v=step(sunDepth(st+vec2(-0.372,0.914)*d),z);
  v=v+step(sunDepth(st+vec2(0.823,0.326)*d),z);
  v=v+step(sunDepth(st+vec2(-0.812,-0.36)*d),z);
  v=v+step(sunDepth(st+vec2(0.224,-0.79)*d),z);
  return mix(0.25*v,1.0,smoothstep(0.90,0.992,max(abs(clip.x),abs(clip.y))));
  `);
}
const SKY=`
  vec3 dir=rayAt(st);
  vec2 q=dir.xz/(max(dir.y,-0.18)+0.355);
  float disk=sat(dot(dir,u.sun.xyz));
  vec2 cloudUV=q*0.19+vec2(u.eyeT.w*0.0012,0.27);
  vec4 c=albedo(cloudUV,4.0);
  float strata=smoothstep(0.34,0.69,c.r*0.72+albedo(cloudUV*2.1+vec2(0.057),4.0).g*0.28);
  vec3 sky=haze(dir);
  vec3 cloud=mix(vec3(0.18,0.30,0.33),vec3(0.72,0.83,0.82),sat(0.48+(c.r-c.g)*2.52));
  float up=smoothstep(-0.1,0.3,dir.y);
  sky=mix(sky,cloud+vec3(1.56,0.97,0.47)*pow(disk,10.0),strata*up*0.93);
  sky=sky+vec3(1.0,0.82,0.57)*(1.0-0.55*strata)*(0.55*pow(disk,57.0)+2.9*pow(disk,490.0)+12.0*smoothstep(0.99945,0.99963,disk));
  return vec4(sky,1.0);
`;
// The contact and launch masks occupy splash.w only while shading the scene.
const SURFACE=`
  vec3 pos=wp.xyz;
  // Material IDs share a perspective varying with the normal. Reconstruct
  // the discrete tag even on drivers that interpolate a constant by a few ulps.
  float kind=floor(nm.w+0.5);
  vec2 du=stoneU(tex.xy);
  vec2 dv=stoneV(tex.xy);
  vec3 eye=u.eyeT.xyz;
  vec3 v=normalize(eye-pos);
  vec3 n=normalize(nm.xyz);
  if(dot(n,v)<0.0){n=-n;}
  vec3 l=u.sun.xyz;
  vec3 h=normalize(l+v);
  float dist=distance(eye,pos);
  vec3 fogColor=haze(-v);
  float t=u.eyeT.w;
  float refl=u.opt.w;
  if(refl>0.5&&pos.y<0.001){discard;}
  int actor=int(floor(wp.w/32.0+0.001));
  bool drape=kind==30.0;
  if(drape){actor=int(tex.w+0.001);kind=16.0;}
  float hurt=0.0;
  bool lightImpact=false;
  bool launchImpact=false;
  float dissolve=0.0;
  if(wp.w>0.5||drape){
    hurt=u.actors[actor].x;
    if((hurt>0.0&&u.splash.w>0.5)||u.splash.w>255.5){
      float contactBits=floor(u.splash.w/exp2(float(actor)));
      lightImpact=mod(contactBits,2.0)>0.5;
      launchImpact=mod(floor(contactBits/256.0),2.0)>0.5;
    }
    dissolve=u.actors[actor].y;
    if(dissolve>0.0){
      float ashNoise=albedo(pos.xy*1.6+pos.zy*0.81,4.0).g;
      if(ashNoise<dissolve*1.29-0.1){discard;}
      if(ashNoise<dissolve*1.29-0.04){return vec4(3.5,0.62,0.17,1.0);}
    }
  }
  if(kind==19.0){
    // Use the smooth, skinned Mikk bitangent rather than per-triangle
    // derivatives: light follows a lock through its entire curl.
    vec3 fibre=flow.xyz*inversesqrt(max(0.00001,dot(flow.xyz,flow.xyz)));
    float root=tex.x*6.2831853;
    float wave=sin(root*3.0+tex.y*4.3)+0.65*sin(root*7.0-tex.y*3.7);
    float band=sin(root*13.0+wave*2.1+tex.y*1.5);
    float hairline=sin(root*34.0+wave*2.74-tex.y*0.9);
    float aa=1.0-smoothstep(0.008,0.026,fwidth(tex.x));
    float thread=0.92+(0.068*band+0.028*hairline)*aa+0.067*wave;
    vec3 left=normalize(vec3(-0.675,0.59,0.28));
    vec3 back=normalize(vec3(0.744,0.213,-0.43));
    vec3 HS=normalize(v+left);
    float lobe=abs(dot(fibre,HS))-0.086+0.021*wave;
    float broad=pow(sat(1.0-lobe*lobe),13.0);
    float sharp=pow(sat(1.0-lobe*lobe),50.0);
    float shape=sat(dot(left,n)+0.34);
    float nv0=sat(dot(v,n));
    float edge=pow(1.0-nv0,2.9)*u.fx.z;
    float shoulder=0.59+0.41*sat(0.46+n.y);
    vec3 dye=vec3(tint.r*0.78,tint.g*0.92,tint.b*0.81);
    vec3 locks=dye*thread*(vec3(0.68,0.72,0.76)+vec3(0.73,0.701,0.601)*shape);
    vec3 steel=vec3(0.018,0.025,0.031)*shape*(0.53*broad+0.34*sharp);
    vec3 wisps=vec3(0.047,0.078,0.104)*edge*(0.26+0.72*sat(dot(back,n))+0.26*shape);
    vec3 hair=(locks*shoulder+steel*thread+wisps)*mix(0.21,1.0,tint.a);
    return vec4(hair+vec3(1.03,1.47,1.54)*hurt,1.0);
  }
  if(kind==13.0||kind==14.0||kind==33.0){
    // Broad warm bounce from camera-left, blue sky edge on the shaded cheek.
    vec3 portraitKey=normalize(vec3(-0.793,0.462,0.363));
    float facing=dot(n,portraitKey);
    float ramp=smoothstep(-0.22,0.53,facing);
    bool authored=dot(flow.xyz,flow.xyz)>0.75;
    float plane=ramp;
    float area=0.0;
    if(authored){
      vec3 lightLocal=normalize(flow.xyz);
      // A separate 1001 chart sits in a guarded half-width, half-height
      // region of D6. Interpolate signed distances *before* thresholding.
      float yHead=tex.y;
      area=flow.w;
      if(kind==33.0){yHead=flow.w;area=1.0;}
      vec2 chart=vec2(tex.x*sign(lightLocal.x),yHead);
      float pitch=lightLocal.y-0.462;
      float oral=1.0-smoothstep(0.008,0.042,abs(yHead+0.051));
      chart=chart+vec2(0.0,pitch*(0.018+0.007*oral));
      chart=clamp(chart,vec2(-0.098,-0.118),vec2(0.098,0.118));
      vec4 sdf=detail(vec2(0.25)+chart*vec2(2.3148148,2.0161290),6.0);
      float yaw=atan(max(0.00001,abs(lightLocal.x)),lightLocal.z);
      float phase=clamp(1.9098593*yaw+pitch*sin(yaw)*(0.34+oral*0.61),0.0,5.0);
      float edge=mix(1.0,sdf.r,sat(phase));
      edge=mix(edge,sdf.g,sat(phase-1.0));
      edge=mix(edge,sdf.b,sat(phase-2.0));
      edge=mix(edge,sdf.a,sat(phase-3.0));
      edge=mix(edge,0.0,sat(phase-4.0));
      float penumbra=clamp(0.031+0.68*fwidth(edge),0.032,0.18);
      plane=smoothstep(0.5-penumbra,0.5+penumbra,edge);
      // Fade the chart into the real surface on ears, the nape and the rear
      // of the scalp. Nose and far eye keep fill even in near silhouette.
      area=area*smoothstep(-0.119,-0.095,yHead)*(1.0-smoothstep(0.081,0.105,yHead));
      ramp=mix(ramp,plane,area*0.47);
    }
    if(kind==33.0){
      // A continuous pigmented shell clipped by the moving almond. The lash
      // shadow travels over the iris; it never shrinks the pupil into a slit.
      float side=sign(tex.x);
      vec2 forward=u.actors[actor].zw;
      vec2 gazePoint=vec2(36.1*side+0.72-0.31*side,1.16)+forward;
      vec2 samplePos=vec2(tex.x,flow.w)*1000.0-gazePoint;
      vec2 irisPoint=samplePos/vec2(10.89,12.06);
      float radius=length(irisPoint);
      float width=clamp(fwidth(radius)*0.54,0.028,0.32);
      float topLid=smoothstep(0.22,1.0,tex.w);
      float lash=smoothstep(0.74,1.0,tex.w);
      float canthus=pow(abs(tex.z*2.0-1.0),5.0);
      float edgeShade=1.0-topLid*0.38-lash*0.27-canthus*0.18;
      vec3 white=mix(vec3(0.367,0.388,0.410),vec3(0.216,0.114,0.088),1.0-smoothstep(0.01,0.15,tex.z));
      float polar=atan(irisPoint.y,irisPoint.x+0.00001);
      float ribs=0.96+0.09*sin(23.0*polar+11.0*radius)+0.04*cos(39.0*polar-4.0*radius);
      float daylight=0.22+0.58*plane+0.20*sat(dot(portraitKey,n)+0.28);
      float ring=smoothstep(0.31,0.55,radius)*(1.0-smoothstep(0.77,1.0,radius));
      float pooling=ring*(1.0-smoothstep(-0.55,0.41,irisPoint.y));
      // The lower iris collects blue daylight rather than another cyan
      // source. Keep the moving limbal rim and key reflection distinct.
      vec3 glass=vec3(0.016,0.030,0.044)+ribs*(vec3(0.029,0.076,0.114)*ring+vec3(0.034,0.132,0.184)*pooling);
      vec3 pupil=mix(vec3(0.003,0.006,0.010),glass,smoothstep(0.39-width,0.39+width,radius));
      float fringe=smoothstep(0.985-width,0.985+width,radius);
      vec3 eyes=mix(pupil,white,fringe)*vec3(0.82,0.87,0.94)*edgeShade*mix(0.39,0.97,daylight);
      vec2 stay=vec2(flow.x*3.44,0.89+flow.y*2.27);
      vec2 reflected=(samplePos-stay)/vec2(1.39,0.97);
      float sparkle=1.0-smoothstep(0.39,1.25+width*3.4,length(reflected));
      eyes=eyes+sparkle*vec3(0.78,0.87,0.90)*(0.11+0.83*daylight)*(1.0-0.8*lash);
      return vec4(mix(eyes,vec3(2.19,2.37,2.35),hurt),1.0);
    }
    float top=sat(0.5+0.5*n.y);
    float foil=sat(dot(n,normalize(vec3(0.65,0.26,-0.52))));
    float profile=pow(1.0-sat(dot(n,v)),2.4);
    float iris=tex.z;
    float grain=albedo(tex.xy*8.7,3.0).b-0.77;
    vec3 reflectedKey=normalize(v+portraitKey);
    float moist=pow(sat(dot(n,reflectedKey)),18.0+71.0*iris)*iris;
    float cheek=exp(-abs(tex.y+0.054)*47.0)*tex.w;
    vec3 baseSkin=tint.rgb*(1.0+grain*tex.w*0.21);
    vec3 dusk=vec3(0.121,0.122,0.156)+vec3(0.085,0.106,0.113)*top;
    vec3 lightSkin=vec3(0.738,0.531,0.396)*(0.31*ramp+0.69*sat(facing));
    vec3 rosy=vec3(0.138,0.038,0.023)*cheek*(1.0-0.51*ramp);
    float veil=smoothstep(-0.012,0.046,tex.y+0.004*sin(214.0*tex.x))*0.286;
    vec3 skinTint=baseSkin*(dusk+lightSkin+rosy)*(1.0-veil);
    skinTint=skinTint+vec3(0.098,0.132,0.17)*profile*foil*u.fx.z;
    skinTint=skinTint+vec3(0.41,0.29,0.207)*moist;
    if(authored&&kind==13.0){
      float xFace=abs(tex.x);
      float eyeSocket=exp(-abs(tex.y-0.002)*57.0)*smoothstep(0.006,0.03,xFace);
      float nose=(1.0-smoothstep(0.007,0.027,xFace))*(1.0-smoothstep(0.018,0.032,abs(tex.y+0.027)));
      float alar=(1.0-smoothstep(0.011,0.018,xFace))*exp(-abs(tex.y+0.0505)*350.0);
      float zygoma=exp(-abs(xFace-0.045)*59.0-abs(tex.y+0.023)*68.0);
      float chin=exp(-abs(xFace)*23.0-abs(tex.y+0.082)*138.0);
      // Let the nose, cupid's bow and the jaw keep their modeled relief. A
      // pure threshold over the central plane would erase the projecting tip.
      float central=max(nose,(1.0-smoothstep(0.022,0.036,xFace))*exp(-abs(tex.y+0.068)*86.0));
      float direct=0.48*plane+0.11*ramp+0.41*sat(facing+0.025);
      direct=mix(direct,0.11*plane+0.16*ramp+0.73*sat(facing),0.92*central);
      // Reserve the cool return for the contour. Under the brow it is
      // filtered through the upper socket; the cheek catches a warmer
      // diffuse edge instead of a green veil across the face.
      vec3 cool=vec3(0.153,0.148,0.177)+vec3(0.043,0.054,0.074)*top;
      vec3 key=vec3(0.552,0.438,0.341)*direct;
      vec3 flush=vec3(0.026,0.012,0.008)*zygoma+vec3(0.026,0.009,0.003)*nose;
      float socket=1.0-0.19*eyeSocket-0.25*alar-0.12*chin;
      // The cheekbone catches the key; under the ledge, preserve the
      // painted mass instead of adding colour to the entire cheek.
      float returnEdge=xFace-0.056-0.69*(tex.y+0.043);
      vec2 hollow=vec2(returnEdge/0.017,(tex.y+0.043)/0.029);
      float pocket=1.0-smoothstep(0.024,1.8,dot(hollow,hollow));
      float slope=smoothstep(0.04,0.85,facing+0.07);
      float lockShade=(1.0-tint.a)*smoothstep(-0.015,0.002,tex.y);
      key=key*(1.0-0.17*pocket+0.17*zygoma*slope);
      cool=cool*(1.0-0.08*pocket)+vec3(0.027,0.018,0.014)*top*zygoma;
      vec3 shaped=baseSkin*(cool+key*(1.0-0.54*lockShade)+flush)*socket;
      shaped=shaped*(1.0-0.50*veil)*(1.0-0.22*lockShade);
      shaped=shaped+vec3(0.041,0.050,0.074)*profile*(0.22+0.78*foil)*u.fx.z;
      // A short damp accent belongs on the bridge and vermilion. The
      // broad plane below the eye should read as matte, even in fill.
      shaped=shaped+vec3(0.243,0.175,0.132)*moist*(0.19+0.48*plane+0.25*nose);
      skinTint=mix(skinTint,shaped,area);
    }
    if(kind==14.0){
      float sparkle=pow(sat(dot(n,normalize(v+normalize(vec3(-0.34,0.69,0.93))))),141.0);
      skinTint=tint.rgb*(vec3(0.55,0.59,0.61)+vec3(0.19,0.12,0.065)*ramp)+iris*vec3(0.29,0.33,0.36)*sparkle;
    }
    return vec4(mix(skinTint,vec3(2.19,2.37,2.35),hurt),1.0);
  }
  if(kind==10.0){
    // Cross-fault breakup and backlit spurs on each successive range. Height
    // above the valley floor sets the fog bank; distance alone is not fog.
    float range=smoothstep(34.0,111.0,dist);
    vec2 folded=vec2(pos.x*0.033+pos.z*0.021,pos.y*0.027-pos.x*0.007);
    vec4 flank=albedo(folded*vec2(1.16,0.67),4.0);
    vec4 crags=albedo(folded*vec2(2.74,0.84)+flank.rr*0.14,4.0);
    float grit=albedo(folded*vec2(5.34,4.71)+vec2(0.0,flank.b*0.163),1.0).r;
    float steppe=smoothstep(0.16,0.79,flank.g*0.48+crags.r*0.52);
    float shoulder=smoothstep(0.12,0.95,0.21+0.84*dot(n,l)+0.53*(steppe-0.46));
    float altitude=smoothstep(2.0,17.0,pos.y);
    float wind=smoothstep(0.48,0.70,crags.r*0.56+flank.r*0.44);
    float light=0.41+0.31*steppe+0.32*sat(n.y)+0.53*shoulder+0.127*grit;
    vec3 mineral=mix(vec3(0.69,0.84,0.77),vec3(0.74,0.87,1.09),altitude);
    vec3 escarpment=tint.rgb*mineral*light*tint.a*(0.71+wind*0.36+flank.b*0.26);
    float trough=1.0-smoothstep(1.55,10.6,pos.y+1.93*sin(pos.x*0.141)+flank.r*3.69);
    float belt=exp(-0.32*abs(pos.y-5.11+steppe*3.72));
    float mist=sat(0.23+0.53*range+0.44*trough+0.19*belt+0.086*(steppe-0.47));
    vec3 pale=fogColor*vec3(1.53,1.32,1.25)+vec3(0.276,0.113,0.046)*pow(sat(dot(-v,l)),3.4);
    vec3 sunlight=vec3(0.113,0.079,0.032)*wind*shoulder*altitude;
    return vec4(mix(escarpment+sunlight,pale,mist),1.0);
  }
  if(kind==9.0){
    // A continuously connected sheet. Water accelerates with the square
    // root of drop height, so similar streaks cannot march down like slats.
    float z=tex.y;
    float height=sqrt(max(z,0.0));
    float drift=height*sqrt(tex.w)*0.38-0.537*t;
    float crinkle=sin(7.41*tex.x+13.41*tex.z+7.52*height);
    float u0=tex.x+0.054*crinkle*height;
    vec4 river=albedo(vec2(u0*0.448+tex.z,drift*0.29),4.0);
    vec4 filaments=albedo(vec2(u0*1.34+0.074*river.g,drift*0.64),4.0);
    float edge=abs(tex.x);
    float fracture=smoothstep(0.32,0.71,0.41*filaments.b+0.46*river.r+0.27*river.g);
    float spray=smoothstep(0.51,0.72,filaments.g*0.68+0.32*river.g);
    float thick=smoothstep(0.15,0.94,river.g*0.78+0.25*filaments.b);
    float plunge=smoothstep(0.76,1.0,z+0.17*(river.g-0.5));
    float curl=1.0-smoothstep(0.0,0.17,height);
    float meniscus=smoothstep(0.41,0.64,river.b*0.73+filaments.g*0.27)*curl;
    float stepShadow=exp(-47.0*(u0+0.28)*(u0+0.28))*(1.0-smoothstep(0.0,0.49,z));
    float filament=0.43+0.84*smoothstep(0.33,0.68,river.r+0.27*(filaments.r-0.5));
    float tongue=albedo(vec2(tex.x*4.17+0.41*drift+0.09*crinkle,drift*1.87),4.0).g;
    float lace=smoothstep(0.54,0.77,tongue)*smoothstep(0.33,0.67,river.g);
    float air=sat(0.011+(fracture*0.15+spray*0.17)*filament+0.056*z+(0.21+lace*0.67)*plunge+0.31*meniscus);
    vec3 dye=mix(tint.rgb*vec3(0.27,0.41,0.43),tint.rgb*vec3(0.81,0.92,0.95),thick);
    vec3 ivory=vec3(0.656,0.794,0.785);
    vec3 aerated=mix(dye,ivory,air);
    float bank=0.42+0.58*(1.0-smoothstep(0.67,1.01,edge+0.098*(river.g-0.5)));
    float fold=0.78+0.18*sat(n.y)+0.33*sat(dot(n,normalize(vec3(-0.74,0.17,0.64))));
    vec3 water=aerated*tint.a*(1.0-0.17*curl)*mix(bank,1.0,plunge)*fold*(0.88-0.41*stepShadow);
    float waterMist=0.082+0.61*(1.0-smoothstep(-4.8,1.92,pos.y));
    return vec4(mix(water,fogColor*1.19,waterMist),1.0);
  }
  if(kind==29.0){
    float side=abs(tex.x);
    float span=tex.y;
    vec2 flow=vec2(tex.x*0.43+tex.z,span*0.48-t*0.144);
    vec4 flecks=albedo(flow,4.0);
    vec4 rings=albedo(flow*2.34+vec2(0.04,t*0.081),4.0);
    float turnover=smoothstep(0.921,1.0,span);
    float radial=length(vec2(tex.x*0.34+0.066,span-0.497));
    float arcs=0.5+0.5*sin(58.02*radial-5.13*t+flecks.b*12.0);
    float collision=0.52-0.058*tex.x+0.12*(rings.r-0.5);
    float swell=exp(-7.12*abs(span-collision))*(1.0-smoothstep(0.57,0.98,side));
    float roil=albedo(flow*5.91+vec2(flecks.r+0.079*t,rings.b*0.13),4.0).g;
    float pearl=smoothstep(0.39,0.69,roil+0.18*(rings.b-0.53));
    float crown=tex.z*swell*(0.27+0.45*pearl+0.13*smoothstep(0.36,0.61,rings.g)+0.39*arcs);
    float rimFoam=turnover*(0.17+0.58*flecks.g)*smoothstep(0.46,0.69,roil);
    vec3 pool=mix(tint.rgb,vec3(0.146,0.235,0.251),flecks.g)*(1.0-0.53*side);
    return vec4(mix(pool,vec3(0.638,0.785,0.777),sat(crown+rimFoam)),1.0);
  }
  if(kind==28.0){
    // The creek is at floor height, unlike the pool above. Use a broken
    // echo of the deck's planar pass only over the deepest wet gravel;
    // recede to dark matte silt at the banks and in the camera behind it.
    if(tex.w>0.5){
      vec2 bed=pos.xz*vec2(1.47,1.74);
      vec4 sand=albedo(bed,4.0);
      vec4 dust=albedo(bed*3.5,4.0);
      float weather=1.7*(sand.g-0.5)+0.75*(dust.b-0.51);
      float edge=abs(tex.y*2.0-1.0+0.19*(sand.b-0.5));
      float bay=1.0-smoothstep(0.19,0.83,edge+0.72*weather);
      float ends=smoothstep(0.032,0.175,min(tex.x,1.0-tex.x));
      float depth=ends*bay*(0.5+0.45*smoothstep(0.34,0.75,sand.g));
      float lamp=1.0-smoothstep(0.0,0.65,abs(pos.x+4.23));
      vec3 silt=tint.rgb*vec3(0.28,0.215,0.19)*(0.74+weather)+vec3(0.01,0.007,0.003);
      vec3 runoff=mix(silt,vec3(0.032,0.081,0.086),depth);
      runoff=runoff+vec3(0.123,0.055,0.015)*lamp*(0.09+0.71*depth);
      if(u.fx.x>0.5&&refl<0.5){
        vec2 crests=albedo(bed+vec2(0.066,-0.029)*t,4.0).rg-vec2(0.46);
        vec2 bend=crests*vec2(0.021,0.057);
        vec3 scene=reflected(clamp(st+bend,vec2(0.002),vec2(0.998)));
        runoff=mix(runoff,min(scene,vec3(0.64)),0.29*depth);
      }
      return vec4(runoff,1.0);
    }
    vec2 well=pos.xz-vec2(-3.46,-3.70);
    float coat=albedo(well*0.82+vec2(t*0.025,t*0.04),4.0).g;
    float lip=length(well*vec2(1.91,2.37));
    float ripple=sin(length(well+vec2(0.16,0.051))*77.0-t*6.28+coat*1.32);
    float gap=0.39+0.088*ripple+0.34*coat;
    float glint=1.0-smoothstep(0.0,0.172,abs(well.x+0.31+0.016*ripple));
    vec3 sunlight=vec3(0.226,0.107,0.033)*glint*(0.34+0.66*gap);
    vec3 water=tint.rgb*(0.53+gap*0.51)+sunlight+vec3(0.042,0.039,0.033)*smoothstep(0.62,1.0,gap);
    return vec4(water*(1.0-0.72*smoothstep(0.42,1.0,lip)),1.0);
  }
  if(kind==7.0){
    vec3 source=tint.rgb*tint.a;
    // Only the static court panes. Leave the shrine windows and character
    // emission alone; mirrored rays use the same height and aperture.
    bool underEave=u.viewDir.w>1.5&&abs(pos.x+2.92)<0.16&&abs(pos.z+2.10)<0.16;
    if(wp.w<0.5&&tex.z>0.0&&(underEave||u.viewDir.w<0.0)){
      float hot=1.0/(1.0+dot(tex.xy*tex.xy,vec2(0.785,1.41)));
      float paper=0.012+tex.z*(0.047+0.222*hot);
      // Wick stays legible through paper; the slate lip shades its upper edge.
      if(underEave){source=source*(paper*(1.0-0.56*smoothstep(0.1,1.1,tex.y)));}
      else{source=source*mix(1.0,paper,-u.viewDir.w);}
    }
    return vec4(mix(source+vec3(hurt),fogColor,1.0-exp(-dist*0.018)),1.0);
  }
  float tile=0.0;
  if(kind==1.0||kind==8.0){tile=1.0;}
  if(kind==2.0||kind==5.0||kind==17.0||kind==32.0){tile=2.0;}
  if(kind==3.0||kind==11.0||kind==12.0||kind==15.0||kind==16.0||kind==18.0||kind==19.0){tile=3.0;}
  vec2 uv=tex.xy;
  if(kind==8.0){uv=uv*vec2(3.5,0.58);}
  if(kind==15.0){uv=vec2(uv.x+0.12*uv.y,uv.y);}
  vec4 base=albedo(uv,tile);
  vec4 data=detail(uv,tile);
  vec3 paint=tint.rgb*base.rgb;
  if(kind==6.0){
    vec3 leafTint=tint.rgb;
    if(tex.w>4.5){
      vec4 cluster=albedo(tex.xy,tex.w);
      if(cluster.a<0.38){discard;}
      leafTint=leafTint*min(vec3(1.21),cluster.rgb/max(cluster.a,0.442));
    }
    float action=0.31+0.42*sat(dot(n,l));
    vec3 transmitted=vec3(0.42,0.28,0.092)*pow(sat(dot(-v,l)),3.0);
    float canopy=albedo(pos.xz*0.116,4.0).g;
    vec3 leaf=leafTint*tint.a*(vec3(action)+transmitted)*(0.53+canopy*0.92);
    // Give the near maple's gallery-side leaves a cooler skylight return.
    // The falloff is fixed in the court, also in reflected views.
    if(tex.w>4.5&&tex.w<5.5&&u.viewDir.w<0.0){
      vec2 offset=pos.xz-vec2(-5.88,-4.34);
      float lee=(1.0-smoothstep(30.0,75.0,dot(offset,offset)))*(1.0-0.25*canopy);
      leaf=leaf*(vec3(1.0)+vec3(0.46,0.275,0.045)*lee*u.viewDir.w);
    }
    if(abs(pos.z)>12.0){leaf=leaf+vec3(0.008,0.010,0.011)*smoothstep(8.0,18.0,dist);}
    return vec4(mix(leaf,fogColor,1.0-exp(-max(dist-6.0,0.0)*0.010)),1.0);
  }
  float steel=0.0;
  float rough=data.b;
  float damp=0.0;
  float poolCore=0.0;
  float bump=0.52;
  if(kind==16.0){bump=0.19;rough=0.67+data.b*0.25;}
  if(kind==17.0||kind==32.0){bump=0.085;steel=0.52;rough=0.23+data.a*0.24;}
  float lineBend=0.0;
  if(kind==32.0){
    vec2 panel=uv/vec2(0.78,0.46);
    // Two small, interrupted silversmith strokes; width is anti-aliased in UV.
    float fw=max(fwidth(panel.x),fwidth(panel.y));
    float notchFade=smoothstep(0.5,0.63,tex.z)*(1.0-smoothstep(0.028,0.088,fw));
    float m=crestCut(panel);
    float px=max(fw*0.81,0.0025);
    float core=(1.0-smoothstep(-px,px,m))*notchFade;
    float groove=(1.0-smoothstep(0.0015-px,0.0175+px,m))*notchFade;
    float rim=max(0.0,groove-core);
    float ml=crestCut(panel+vec2(0.0,0.006));
    float mr=crestCut(panel-vec2(0.0,0.006));
    lineBend=clamp((ml-mr)*35.0,-0.15,0.15)*rim;
    paint=mix(paint,vec3(0.026,0.024,0.027),rim*0.43);
    paint=mix(paint,vec3(0.119,0.101,0.083),core*(0.74+0.1*data.r));
    rough=clamp(rough+0.091*core+0.062*rim,0.0,1.0);
    steel=mix(steel,0.68,core*0.86);
  }
  if(kind==18.0){bump=0.3;rough=0.49+data.a*0.25;}
  if(kind==19.0){bump=0.03;rough=0.56;}
  float contact=1.0;
  if(kind==4.0){
    vec2 path=pos.xz;
    vec4 basin=albedo(path*0.079+vec2(0.138,0.735),4.0);
    vec4 eddy=albedo(path*0.173+vec2(0.679,0.19),4.0);
    // Modelled paver bevels are the troughs. Break long wet outlines into
    // short pockets; let the dressed bronze-ring dais stay merely damp.
    float inlay=sat(tex.w);
    float seam=(1.0-smoothstep(0.027,0.238,tex.z))*inlay;
    float shift=(eddy.g-0.5)*0.073;
    float groove=abs(path.y+3.29-0.021*sin(path.x*3.3)+shift);
    float gutter=(1.0-smoothstep(0.17,0.47,groove))*smoothstep(-8.15,-7.74,path.x)*(1.0-smoothstep(-2.67,-2.28,path.x));
    float porch=smoothstep(1.93,3.15,abs(path.y))*smoothstep(0.50,0.74,0.59*basin.g+0.41*eddy.r);
    // Basin spill meets the staggered transverse seam, and the lower stone
    // courses hold separate interrupted pockets rather than a wall-to-wall coat.
    float spill=1.0-smoothstep(0.29,1.04,length((path-vec2(-3.07,-3.01))*vec2(2.86,2.27)));
    float skirt=1.0-smoothstep(0.28,1.0,length((path-vec2(1.46,2.47))*vec2(1.36,3.92)));
    float stepPocket=1.0-smoothstep(0.17,0.83,length((path-vec2(-2.04,0.45))*vec2(2.74,3.41)));
    float swell=max(sat(0.90*gutter+0.67*porch),max(0.93*spill,max(0.97*skirt,0.88*stepPocket)));
    float mineral=smoothstep(0.38,0.74,0.67*basin.g+0.33*data.a);
    float aggregate=0.47*base.a+0.32*basin.r+0.21*eddy.g;
    damp=smoothstep(0.37,0.73,aggregate+seam*(0.13+0.14*swell)+0.05*gutter);
    // The broad front course drains along its two transverse joints. The
    // lower corners catch water first; raised caps and coarse inclusions
    // interrupt the trough. Dais runoff banks against the inlaid ring.
    float low=sat((0.00225-pos.y)*1140.0);
    float joint=min(abs(path.y-2.511+shift),abs(path.y-1.505-shift)*1.27);
    float catchment=(1.0-smoothstep(0.034,0.238,joint))*inlay;
    float runnel=catchment*sat(0.19+0.67*low+0.70*eddy.g-0.35*basin.b);
    float band=1.0-smoothstep(0.021,0.164,abs(length(path)-1.936+shift));
    float rim=band*(1.0-inlay)*sat(0.35+0.93*eddy.g-0.41*basin.r);
    // The bronze channel carries a small fan of water into the low inner
    // wedge. Preserve adjacent dry engraving; water does not bridge the bars.
    vec2 lip=path-vec2(-0.347,1.434);
    float scar=0.47*base.a+0.26*eddy.g+0.27*basin.r;
    float tongue=length(vec2((lip.x-0.62*lip.y)*2.61,lip.y*1.60));
    float saucer=(1.0-smoothstep(0.45,1.19,tongue+0.39*(eddy.r-0.54)+0.48*(0.47-scar)))*(1.0-inlay);
    float fanCatch=max(saucer*(0.56+0.43*scar),rim*0.83);
    // A combination of local cap height and porosity leaves water behind an
    // edge, not a uniformly deep line following every grout joint.
    float trough=1.0-smoothstep(0.13,0.53,joint);
    float along=smoothstep(0.24,0.62,0.5*eddy.r+0.5*basin.g+0.19*(scar-0.45));
    float front=inlay*trough*sat(0.26*low+0.27*along+0.75*scar+0.11*seam);
    float sill=1.0-smoothstep(0.14,0.72,abs(path.y+2.73)+0.22*(0.53-eddy.r));
    float runoff=sill*sat(0.26*seam+0.26*low+0.46*scar+0.14*along)*inlay;
    float deep=max(max(fanCatch,front),max(runoff,runnel));
    // High-frequency corrosion follows the existing joints, splitting
    // long squared-off wet edges into shorter irregular islands.
    vec4 freckles=albedo(path*0.721+vec2(0.097,0.832),4.0);
    float grain=1.16*(freckles.g-0.49)+0.47*(freckles.r-0.49)+0.32*(scar-0.50);
    float collected=max(seam*swell*(0.71+0.37*eddy.g),deep);
    float tideEdge=smoothstep(0.09,0.37,collected)*(1.0-smoothstep(0.74,0.97,collected));
    float depth=collected+grain*tideEdge*mix(0.36,0.72,inlay);
    depth=depth-(0.075-grain*0.26)*sill*seam;
    poolCore=smoothstep(0.26,0.768,depth);
    // The basalt channel is both the weathering and the carved cavity:
    // 6 mm maximum, referenced to the top of the dry slab. Reuse gradients
    // across all samples, so the mip cannot jump at a hit or silhouette.
    if(u.splash.z>0.5&&poolCore<0.95){
      float footprint=max(length(du),length(dv));
      float heightScale=(1.0-smoothstep(0.0028,0.0152,footprint))*mix(1.0,smoothstep(0.005,0.041,tex.z),inlay);
      heightScale=heightScale*(1.0-poolCore)*(1.0-0.27*damp);
      if(heightScale>0.01){
        vec2 course=-v.xz*(mix(0.00348,0.0021,inlay)*heightScale/max(0.14,v.y));
        float rem=data.a;
        float at=0.0;
        for(int sampleId=0;sampleId<7;sampleId++){
          float farT=float(sampleId+1)/7.0;
          float probe=stoneD(uv+course*farT,du,dv).a-farT;
          if(probe<=0.0){
            at=(float(sampleId)+sat(rem/max(rem-probe,0.00001)))/7.0;
            break;
          }
          rem=probe;
        }
        vec2 adjusted=uv+course*at;
        data=stoneD(adjusted,du,dv);
        paint=tint.rgb*stoneA(adjusted,du,dv).rgb*(1.0-0.19*at*heightScale);
      }
    }
    float tide=smoothstep(0.12,0.35,depth)*(1.0-smoothstep(0.40,0.67,depth));
    float wind=sin(pos.x*43.4+pos.z*17.3+sin(pos.z*23.0+t*2.62))*0.32+sin(pos.z*67.0+t*2.0)*0.22;
    bump=mix(mix(0.64,0.39,damp),0.064,poolCore);
    data=vec4(data.xy+vec2(wind,-wind*0.70)*poolCore*0.15,data.zw);
    rough=mix(mix(max(data.b,0.56),0.355,damp),0.10,poolCore);
    paint=paint*mix(vec3(1.03,1.00,0.96),vec3(0.80,0.87,0.72),mineral*0.78);
    paint=paint*(1.0-0.20*damp-0.21*poolCore)+vec3(0.018,0.015,0.008)*tide*mineral;
    for(int j=0;j<16;j++){
      vec4 foot=u.feet[j];
      vec2 sep=pos.xz-foot.xy;
      float d=dot(sep,sep);
      if(d<0.55&&foot.w>0.0){
        vec4 toe=u.toe[j];
        vec2 soleAxis=toe.xy-foot.xy;
        float slide=sat(dot(sep,soleAxis)/max(0.0001,dot(soleAxis,soleAxis)));
        vec2 projected=sep-soleAxis*clamp(slide,0.093,0.893);
        float heelHeight=max(0.0,mix(foot.z,toe.z,slide)-pos.y);
        float footprint=dot(projected,projected)/(toe.w*toe.w);
        float sharp=exp(-footprint*168.0-heelHeight*24.0);
        float shelter=exp(-footprint*19.2-heelHeight*4.8);
        contact=contact*(1.0-min(0.944,foot.w*(0.786*sharp+0.295*shelter)));
      }
    }
  }
  if(kind==1.0){paint=mix(paint,paint*vec3(0.79,1.10,0.63)+vec3(0.019,0.03,0.005),base.a*sat(n.y+0.58));bump=0.9;}
  if(kind==2.0){steel=0.57;bump=0.24;rough=min(0.78,rough);}
  if(kind==5.0){steel=0.51;bump=0.14;rough=0.29+data.b*0.31;paint=paint*(0.83+0.17*base.r);}
  if(kind==3.0||kind==11.0||kind==12.0){bump=0.23;}
  if(kind==15.0){
    float stitch=smoothstep(0.085,0.65,base.a);
    paint=paint*(1.04+0.47*stitch);
    rough=max(0.48,rough-0.067*stitch);
    bump=0.22;
  }
  vec3 tangent=normalize(cross(n,vec3(0.001,1.0,0.002)));
  if(abs(n.y)>0.79){tangent=normalize(cross(n,vec3(0.0,0.0,1.0)));}
  vec3 bitangent=cross(tangent,n);
  n=normalize(n+(tangent*(data.r*2.0-1.0)+bitangent*(data.g*2.0-1.0))*bump+bitangent*lineBend);
  float nl=sat(dot(n,l));
  float nv=sat(dot(n,v));
  float nh=sat(dot(n,h));
  float occlusion=tint.a*mix(0.79,1.0,sat(0.5+0.5*n.y));
  float sun=visibility(pos,n);
  float shelter=1.0;
  float gorge=smoothstep(12.5,15.0,-pos.z);
  if(gorge>0.0){
    vec2 packScale=vec2(31.875,0.12451171875);
    vec2 sunUv=(pos.xz-l.xz*(pos.y/l.y)-vec2(2.0,-17.0))/40.0+vec2(0.5);
    vec2 skyUv=(pos.xz-vec2(0.0,-25.0))/40.0+vec2(0.5);
    float chartWeight=1.0-smoothstep(0.449,0.484,max(abs(sunUv.x-0.5),abs(sunUv.y-0.5)));
    float blockA=dot(detail(sunUv+vec2(-0.00068,0.0007),5.0).rg,packScale)-16.0;
    float blockB=dot(detail(sunUv+vec2(0.00067,-0.0007),5.0).rg,packScale)-16.0;
    float blockC=dot(detail(sunUv+vec2(-0.00028,-0.0007),5.0).rg,packScale)-16.0;
    float blockD=dot(detail(sunUv+vec2(0.00030,0.0007),5.0).rg,packScale)-16.0;
    float bias=0.076+0.067*(1.0-nl);
    float vertical=pos.y+bias;
    float visible=0.25*(step(blockA,vertical)+step(blockB,vertical)+step(blockC,vertical)+step(blockD,vertical));
    sun=mix(sun,0.096+0.904*visible,chartWeight*gorge);
    float zenith=dot(detail(skyUv,5.0).ba,packScale)-16.0;
    float skyWeight=1.0-smoothstep(0.447,0.481,max(abs(skyUv.x-0.5),abs(skyUv.y-0.5)));
    float shadow=smoothstep(0.13,1.04,zenith-pos.y);
    shelter=mix(1.0,0.59+0.41*(1.0-shadow),gorge*skyWeight);
  }
  float bounce=0.53+0.47*n.y;
  vec3 irradiance=mix(vec3(0.098,0.081,0.076),vec3(0.219,0.338,0.404),bounce);
  vec3 direct=vec3(1.68,1.29,0.82)*sun*nl;
  if(wp.w<0.5&&!drape&&abs(pos.z)<5.72&&abs(pos.x)<17.65){
    vec4 pool=detail(pos.xz/vec2(36.0,12.0)+vec2(0.5),4.0);
    float amount=(1.0-smoothstep(0.03,1.94,pos.y))*(1.0-smoothstep(0.12,1.7,-pos.y));
    vec3 stoneBounce=pool.rgb*(0.34+0.66*bounce)+vec3(0.058,0.049,0.046);
    irradiance=mix(irradiance,stoneBounce,amount*0.95);
    occlusion=occlusion*mix(1.0,0.51+0.49*pool.a,amount);
  }
  if(wp.w<0.5&&!drape){
    // Project the opening in the north gallery roof along the real light vector.
    vec2 shadePoint=pos.xz-l.xz/l.y*pos.y;
    float trace=shadePoint.x-0.66*shadePoint.y;
    float slat=1.0-smoothstep(0.77,1.87,abs(trace+0.798));
    float small=1.0-smoothstep(0.12,0.46,abs(trace-2.08));
    float fringe=albedo(shadePoint*0.16,4.0).g;
    float opening=sat(0.71*slat+0.43*small+0.47*(fringe-0.27));
    direct=direct*(0.37+1.06*opening);
  }
  if(gorge>0.0){
    irradiance=irradiance*shelter;
    vec3 bounceGlow=vec3(0.18,0.126,0.072)*sat(dot(n,normalize(vec3(-0.712,0.27,0.344))));
    irradiance=irradiance+bounceGlow*shelter;
    direct=direct*(1.47+0.53*smoothstep(-1.0,5.5,pos.y));
  }
  vec3 diffuse=paint*(irradiance+direct)*occlusion;
  float smoothness=1.0-rough;
  float specPower=4.0+smoothness*smoothness*smoothness*325.0;
  float spec=pow(nh,specPower)*(0.02+0.26*steel+0.064*damp+0.10*poolCore+smoothness*0.044)*sun;
  float fres=pow(1.0-nv,3.1);
  vec3 gloss=vec3(1.15,0.94,0.64)*spec+vec3(0.19,0.32,0.38)*steel*fres*0.24;
  vec3 col=diffuse+gloss;
  if(kind==4.0){
    float glitter=sat(dot(reflect(-v,n),l));
    col=col+vec3(0.98,0.76,0.42)*pow(glitter,81.0)*sun*(0.035+0.075*damp+0.46*poolCore);
    if(u.fx.x>0.5&&refl<0.5&&poolCore>0.001){
      vec2 wobble=n.xz*vec2(0.029,0.077)+vec2(sin(pos.z*31.0+t*1.3),sin(pos.x*17.0+t))*0.0008;
      vec2 echo=clamp(st+wobble,vec2(0.002),vec2(0.998));
      vec3 mirror=reflected(echo);
      col=mix(col,mirror,poolCore*(0.255+0.413*fres));
    }
    col=col*contact;
    float lampDistance=length(vec2(abs(pos.x)-2.92,pos.z+2.10));
    col=col+vec3(0.252,0.074,0.011)*exp(-lampDistance*2.72)*(1.0+0.68*min(u.viewDir.w,0.0));
  }
  if(wp.w<0.5&&kind!=4.0){
    float lightDist=length(vec3(abs(pos.x)-2.92,pos.y-0.636,pos.z+2.10));
    vec3 wick=vec3(0.64,0.181,0.022)*exp(-lightDist*3.38)*(1.0+0.68*min(u.viewDir.w,0.0));
    if(tex.w<0.0&&(kind==0.0||kind==2.0)){wick=wick*(1.0+tex.w);}
    col=col+wick;
  }
  if(wp.w>0.5||drape){
    float keyLight=sat(dot(n,normalize(vec3(-0.792,0.481,0.314))));
    float sideLight=sat(dot(n,normalize(vec3(0.75,0.21,0.42))));
    float shadeRamp=smoothstep(0.07,0.60,keyLight);
    col=col+paint*(vec3(0.90,0.64,0.41)*(keyLight+shadeRamp*0.41)+vec3(0.135,0.212,0.291)*sideLight);
    if(kind==16.0){
      col=col+vec3(0.044,0.096,0.105)*pow(1.0-nv,2.25)*sat(dot(n,vec3(-0.36,0.58,0.58)));
      col=col*vec3(0.767,0.763,0.895);
    }
    if(kind==18.0){col=col+vec3(0.047,0.041,0.029)*pow(sat(dot(n,normalize(vec3(-0.19,0.69,0.92)))),12.0);}
    if(kind>=15.0){col=col*mix(0.28,1.0,tint.a);}
    float rim=pow(1.0-nv,2.7)*(0.20+0.80*sat(dot(n,vec3(-0.6,0.65,0.42))))*u.fx.z;
    vec3 edge=vec3(0.30,0.60,0.71);
    if(actor>0){edge=vec3(0.68,0.27,0.15);}
    if(kind==3.0||kind>=15.0){rim=rim*0.47;}
    if(actor==0&&u.sun.w>0.0){
      float catchLight=pow(1.0-nv,1.89)*sat(dot(n,normalize(vec3(-0.35,0.66,0.464))));
      col=col+vec3(0.09,0.29,0.394)*catchLight*u.sun.w*u.fx.z;
    }
    col=col+edge*rim*0.72+vec3(0.94,0.81,0.51)*sun*pow(1.0-nv,3.5)*nl*0.41;
    // A narrow white signature travels round the struck planes, keeping
    // the opposite side of the armour dark enough to read through hitstop.
    if(hurt>0.001){
      float contour=pow(1.0-nv,2.6);
      float facets=smoothstep(0.52,0.95,nl);
      vec3 toHit=pos-u.strike.xyz;
      float core=max(0.0,1.0-1.8*dot(toHit,toHit))*sat(u.strike.w);
      float pulse=0.033+0.156*facets+0.69*contour+0.57*core*core;
      if(lightImpact){
        // Keep the grazing edge and focused contact, not a clone of the whole
        // mask in white. The already-authored spark still carries the peak.
        float d2=dot(toHit,toHit);
        float toward=sat(dot(-toHit,n)*inversesqrt(max(0.0001,d2)));
        float footprint=exp(-d2*7.2)*sat(u.strike.w);
        pulse=0.008+0.052*facets+0.28*contour*(0.42+0.58*toward)
          +0.185*footprint*(0.42+0.58*toward);
      }
      col=col+vec3(1.19,1.43,1.55)*hurt*pulse;
    }
  }
  vec3 impact=u.strike.xyz-pos;
  float d2=dot(impact,impact);
  float spill=1.0-0.59*hurt;
  if(lightImpact){
    float closeToHit=1.0-smoothstep(0.036,0.168,d2);
    spill=1.0-hurt*mix(0.92,0.75,closeToHit);
  }
  if(launchImpact){
    // W pauses the pose for four ticks. Do not refill the whole cuirass
    // with cyan while the armor pulse fades. The spark, floor and ribbon
    // still receive their original energy.
    float glint=pow(1.0-nv,2.3);
    float center=1.0-smoothstep(0.002,0.050,d2);
    spill=spill*(0.085+0.54*max(0.52*glint,center));
  }
  if(u.splash.w>0.5&&actor==0&&(wp.w>0.5||drape)){
    // Do not paint the whole swordsman cyan when the blade touches a foe.
    // Keep a steel glint at the nearest hand and the grazing silhouette.
    float edgeLight=pow(1.0-nv,2.3);
    float handLight=1.0-smoothstep(0.04,0.32,d2);
    spill=spill*mix(0.12,0.53,max(edgeLight,handLight));
  }
  col=col+vec3(0.045,0.59,0.77)*u.strike.w*spill/(0.44+d2*1.73)*(0.31+0.69*sat(dot(normalize(impact),n)));
  float fog=1.0-exp(-max(0.0,dist-6.83)*(0.001+0.012*smoothstep(13.0,34.0,dist)+0.0025*(1.0-smoothstep(0.0,12.0,pos.y))));
  float valley=1.0-smoothstep(-2.6,3.9,pos.y+0.6*sin(pos.z*0.52+pos.x*0.27));
  fog=1.0-(1.0-fog)*(1.0-valley*smoothstep(13.7,37.0,dist)*0.51);
  if(kind==1.0){
    float ridge=smoothstep(-0.62,9.5,pos.y);
    col=col*mix(vec3(1.12,0.991,0.84),vec3(0.81,1.04,1.13),ridge);
    if(abs(pos.z)>12.2){
      vec2 fault=vec2(pos.x+pos.z*0.41,pos.y-pos.x*0.218);
      float atlas=albedo(fault*vec2(0.18,0.056),4.0).g;
      float quartz=albedo(fault*vec2(0.111,0.418)+vec2(0.0,atlas*0.13),4.0).r;
      float runnel=albedo(fault*vec2(0.615,0.045)+vec2(quartz*0.081,0.0),1.0).g;
      float rift=smoothstep(0.28,0.59,quartz+0.12*atlas);
      float moss=smoothstep(0.43,0.71,atlas*0.59+0.51*runnel+0.083*sat(n.y+0.3));
      float granite=0.73+0.22*rift+0.34*atlas;
      vec3 yellow=vec3(1.26,1.18,0.93);
      float value=dot(col,vec3(0.24,0.62,0.14));
      vec3 silicate=mix(col,vec3(value)*vec3(0.87,0.975,1.03),0.69);
      vec3 stone=mix(silicate*(0.49+0.72*runnel),silicate*yellow+vec3(0.025,0.020,0.009),rift);
      col=mix(stone,stone*vec3(0.84,1.13,0.83),moss)*granite;
      float belt=1.0-smoothstep(-3.9,2.29,pos.y+2.18*atlas-1.16);
      fog=1.0-(1.0-fog)*(1.0-belt*0.66);
      fogColor=fogColor*vec3(1.27,1.25,1.17);
    }
  }
  return vec4(mix(col,fogColor,fog),1.0);
`;
const PARTICLES=`
  vec2 xy=tex.xy*2.0-vec2(1.0);
  float r2=dot(xy,xy);
  // A soft halo must never fall through to the unmasked billboard.
  float k=floor(nm.w+0.5);
  float a=tint.a;
  vec3 co=tint.rgb;
  if(u.opt.w>0.5 && wp.y<0.0){discard;}
  if(k==20.0){a=a*max(0.0,exp(-r2*4.2)-0.015);}
  if(k==21.0){
    float edge=sat(1.0-abs(xy.y));
    float stripe=sat(1.0-abs(xy.y-0.54)*8.0);
    a=a*(pow(edge,0.62)+stripe*1.5);
    co=co*mix(0.56,1.63,tex.y)+vec3(0.49,0.80,0.85)*stripe;
  }
  if(k==22.0){
    float f=albedo(tex.xy*0.61+vec2(tex.z+0.002*u.eyeT.w,tex.w),4.0).g;
    a=a*max(0.0,1.0-r2)*smoothstep(0.17,0.72,f);
  }
  if(k==23.0){a=a*max(0.0,1.0-r2);}
  if(k==24.0){a=a*max(0.0,1.0-abs(xy.x))*pow(1.0-tex.y,0.67);}
  if(k==25.0){a=a*max(0.0,1.0-abs(xy.x))*tex.y;}
  if(k==26.0){a=a*max(0.0,exp(-r2*3.9)-0.024);}
  if(k==27.0){a=a*(1.0-smoothstep(0.022,0.09,abs(sqrt(r2)-0.81)));}
  if(a<0.003){discard;}
  return vec4(co,a);
`;

function postSamplers(gpu){
  return gpu?`
@group(0) @binding(2) var lit:texture_2d<f32>;
@group(0) @binding(3) var glow:texture_2d<f32>;
@group(0) @binding(4) var sunD:texture_depth_2d;
@group(0) @binding(5) var zImage:texture_depth_2d;
@group(0) @binding(7) var clampS:sampler;
fn bright(st:vec2f)->vec3f{return textureSampleLevel(lit,clampS,vec2f(st.x,1.0-st.y),0.).rgb;}
fn bloom(st:vec2f)->vec4f{return textureSampleLevel(glow,clampS,vec2f(st.x,1.-st.y),0.);}
fn depthAt(st:vec2f)->f32{let s=vec2i(textureDimensions(zImage));return textureLoad(zImage,clamp(vec2i(vec2f(st.x,1.-st.y)*vec2f(s)),vec2i(0),s-vec2i(1)),0);}
fn shadowAt(st:vec2f)->f32{let s=vec2i(textureDimensions(sunD));return textureLoad(sunD,clamp(vec2i(vec2f(st.x,1.-st.y)*vec2f(s)),vec2i(0),s-vec2i(1)),0);}
`:`
uniform sampler2D lit;uniform sampler2D glow;uniform sampler2D sunD;uniform sampler2D zImage;
vec3 bright(vec2 st){return texture(lit,st).rgb;}
vec4 bloom(vec2 st){return texture(glow,st);}
float depthAt(vec2 st){return texture(zImage,st).r;}
float shadowAt(vec2 st){return texture(sunD,st).r;}
`;
}
const SCATTER=`
  vec3 c=bright(st);
  float peak=max(c.r,max(c.g,c.b));
  vec3 outputLight=c*(max(0.0,peak-0.74)/(peak+0.13));
  float shaft=0.0;
  if(u.fx.y>0.5){
    vec4 hit=u.ivp*vec4(st*2.0-vec2(1.0),depthAt(st),1.0);
    vec3 eye=u.eyeT.xyz;
    vec3 ray=hit.xyz/hit.w-eye;
    float rayLength=min(30.0,length(ray));
    vec3 dir=normalize(ray);
    vec3 origin=(u.sunVP*vec4(eye,1.0)).xyz;
    vec3 delta=(u.sunVP*vec4(dir*rayLength,0.0)).xyz;
    float jitter=hash(floor(st*u.size.xy))*0.82;
    int steps=int(u.weather.z);
    for(int j=0;j<24;j++){
      if(j>=steps){break;}
      float t=(float(j)+jitter)/float(steps);
      vec3 p=origin+delta*t;
      if(max(abs(p.x),abs(p.y))<0.998){
        float litSample=step(shadowAt(p.xy*0.5+vec2(0.5)),p.z+0.0001);
        vec3 samplePoint=eye+dir*rayLength*t;
        float density=1.0-smoothstep(1.0,10.0,samplePoint.y);
        vec2 entry=samplePoint.xz-u.sun.xz/u.sun.y*samplePoint.y;
        float trace=entry.x-0.66*entry.y;
        float aperture=1.0-smoothstep(0.41,1.32,abs(trace+0.798));
        float thin=1.0-smoothstep(0.13,0.375,abs(trace-2.08));
        litSample=litSample*(0.17+1.58*aperture+0.86*thin);
        shaft=shaft+litSample*(0.4+0.6*density)*(1.0-0.36*t);
      }
    }
    shaft=shaft/float(steps)*min(1.0,rayLength*0.073)*(0.081+0.919*pow(sat(dot(u.sun.xyz,dir)),3.7));
  }
  return vec4(outputLight,shaft);
`;
const BLUR=`
  vec2 stepUV=u.size.zw*u.splash.zw;
  vec4 col=bloom(st)*0.227027;
  col=col+(bloom(st-stepUV*1.384615)+bloom(st+stepUV*1.384615))*0.316216;
  col=col+(bloom(st-stepUV*3.230769)+bloom(st+stepUV*3.230769))*0.070270;
  return col;
`;
const TONE=`
  vec4 optics=bloom(st);
  vec3 base=bright(st);
  vec2 pixel=u.size.zw;
  // Contrast-aware resolve. Avoid the dark fringe an unconditional sharpen
  // creates along a leaf, hair lock or roof against the bright valley.
  vec3 e=bright(st+vec2(pixel.x,0.0));
  vec3 w=bright(st-vec2(pixel.x,0.0));
  vec3 a0=bright(st+vec2(0.0,pixel.y));
  vec3 b0=bright(st-vec2(0.0,pixel.y));
  vec3 avg=(e+w+a0+b0)*0.25;
  vec3 luma=vec3(0.238,0.674,0.088);
  float lm=dot(luma,base);
  float north=dot(luma,a0);
  float south=dot(luma,b0);
  float east=dot(luma,e);
  float west=dot(luma,w);
  float high=max(lm,max(max(north,south),max(east,west)));
  float low=min(lm,min(min(north,south),min(east,west)));
  float contrast=(high-low)/(high+0.014);
  float weight=smoothstep(0.22,0.81,contrast);
  vec3 c=base+clamp((base-avg)*0.121,vec3(-0.014),vec3(0.038))*(1.0-weight);
  if(weight>0.015){
    vec2 across=vec2(north-south,west-east);
    vec2 tap=pixel*across*(0.784/(length(across)+0.0003));
    vec3 line=0.5*(bright(st+tap)+bright(st-tap));
    float isoline=abs(dot(avg,luma)-lm)/(0.003+high-low);
    vec3 soft=mix(line,avg,0.29+0.37*smoothstep(0.17,0.78,isoline));
    c=mix(c,soft,weight*0.52);
  }
  // Inverse of the exact reverse-Z projection (.055, 260) gives the focal plane.
  // Reject foreground taps against a distant subject to protect the eye/eyelash silhouette.
  if(u.weather.w>0.16&&u.weather.x>0.6&&u.weather.y>0.0){
    float focal=u.weather.y;
    float lens=0.055*260.0/(0.055+depthAt(st)*259.945);
    float shape=abs(1.0-focal/lens);
    float coc=smoothstep(0.021,0.48,shape)*u.weather.w*min(1.0,u.size.y/720.0);
    if(coc>0.055){
      vec3 field=base;
      float total=1.0;
      for(int k=0;k<12;k++){
        float h=float(k)+0.5;
        float a=2.399963*h;
        vec2 tap=st+vec2(cos(a),sin(a))*pixel*(7.1*coc*sqrt(h/12.0));
        float z=0.055*260.0/(0.055+depthAt(tap)*259.945);
        float accept=smoothstep(0.014,0.32,abs(1.0-focal/z));
        if((z-focal)*(lens-focal)<0.0){accept=0.0;}
        field=field+bright(tap)*accept;
        total=total+accept;
      }
      c=mix(c,field/total,smoothstep(0.07,0.28,coc));
    }
  }
  c=c+optics.rgb*u.opt.y+vec3(0.77,0.47,0.215)*optics.a*0.52;
  if(u.sun.w>0.0){
    // Let the charged steel take the key for this beat. Compress only
    // colour behind the focal plane; the user's EV remains untouched.
    float metres=0.055*260.0/(0.055+depthAt(st)*259.945);
    float wash=u.sun.w*smoothstep(0.42,2.46,metres-u.weather.y);
    vec3 steelInk=vec3(0.65,0.82,0.87)*dot(c,vec3(0.209,0.706,0.085));
    c=mix(c,0.39*mix(c,steelInk,0.58),wash);
  }
  vec2 off=st-vec2(0.5);
  float vignette=1.0-0.47*u.opt.x*smoothstep(0.075,0.52,dot(off,off));
  c=max(c*exp2(u.fx.w)*vignette,vec3(0.0));
  // ACES filmic fit in linear light, followed only by the output transfer.
  vec3 mapped=clamp((c*(2.51*c+vec3(0.03)))/(c*(2.43*c+vec3(0.59))+vec3(0.14)),vec3(0.0),vec3(1.0));
  vec3 srgb=mix(mapped*12.92,1.055*pow(max(mapped,vec3(0.0001)),vec3(0.4166667))-vec3(0.055),step(vec3(0.0031308),mapped));
  srgb=srgb+vec3((hash(st*u.size.xy)-0.5)*0.009);
  return vec4(srgb,1.0);
`;
const VERTEX=`
  int id=int(position.w);
  vec3 world=position.xyz;
  vec3 normal=norm.xyz;
  vec4 dye=color;
  vec4 comb=vec4(0.0);
  if(id>0){
    mat4 joint=skin.mat[id];
    if(norm.w==16.0&&uv.z>0.5){
      vec4 morph=(floor(color)-vec4(512.0))/511.0;
      vec3 shift=vec3(uv.z-1.0,uv.w,morph.w*0.001);
      world=world+shift*u.splash.x;
      normal=normal+morph.xyz*u.splash.x;
      dye=fract(color)*vec4(1.0,1.0,1.0,2.0);
    }
    if((id==3||id==23)&&norm.w==13.0&&u.splash.y>0.0){
      // The lip and its cheek bed travel together, even in reflection or
      // shadow. UV.xy is the resting head chart in metres on both joints.
      float upper=smoothstep(0.001,0.028,uv.x)*(1.0-smoothstep(0.031,0.054,uv.x));
      float raise=u.splash.y*upper*(1.0-smoothstep(0.008,0.025,abs(uv.y+0.066)));
      world=world+vec3(0.00082,0.00357,-0.00048)*raise;
      normal=normalize(normal+vec3(-0.018,0.052,0.0)*raise);
    }
    world=(joint*vec4(world,1.0)).xyz;
    if((id==3||(id>=20&&id<=23))&&(norm.w==13.0||norm.w==14.0||norm.w==33.0)){
      // J03 is the skull: all eye movement, lighting and deformation use its
      // local basis, not the slope of the collapsing eyelid or a camera vector.
      mat4 skull=skin.mat[3];
      vec3 key=normalize(vec3(-0.793,0.462,0.363));
      vec3 lightLocal=normalize(vec3(dot(key,skull[0].xyz),dot(key,skull[1].xyz),dot(key,skull[2].xyz)));
      vec3 browAxis=skull[1].xyz;
      float unitY=1.0/max(0.0001,dot(browAxis,browAxis));
      float faceMask=smoothstep(0.015,0.065,position.z);
      if(id==3){faceMask=smoothstep(0.036,0.086,position.z);}
      if(norm.w==14.0&&uv.w!=0.0){
        // The aperture closes, not the physical thickness of the lashes.
        float closure=1.0-clamp(dot(joint[1].xyz,browAxis)*unitY,0.0,1.0);
        world=world+browAxis*uv.w*closure;
      }
      if(norm.w==33.0){
        vec3 browOrigin=(skull*vec4(0.0,1.760,0.021,1.0)).xyz;
        faceMask=dot(world-browOrigin,browAxis)*unitY;
      }
      // Three precomputed penumbrae in the true local frame of the
      // rigid locks. Decode before interpolation, never in a pixel.
      if(norm.w==13.0&&color.a>1.0){
        float code=color.a-1.0;
        float right=floor(code/1024.0);
        float mid=floor((code-right*1024.0)/32.0);
        float left=code-right*1024.0-mid*32.0;
        float aim=clamp(lightLocal.x*1.48,-1.0,1.0);
        dye.a=1.0-(mid+max(aim,0.0)*(right-mid)+max(-aim,0.0)*(left-mid))/24.0;
      }
      comb=vec4(lightLocal,faceMask);
    }
    if(norm.w==19.0){
      vec4 localHair=vec4(floor(color.rgb)/255.5-vec3(1.0),0.0);
      comb=joint*localHair;
      if(uv.z< -0.5){comb=mix(comb,skin.mat[int(-uv.z)]*localHair,uv.w);}
      dye=vec4(fract(color.rgb),color.a);
    }
    normal=normalize((joint*vec4(normal,0.0)).xyz);
    if(uv.z< -0.5){
      mat4 adjacent=skin.mat[int(-uv.z)];
      world=mix(world,(adjacent*vec4(position.xyz,1.0)).xyz,uv.w);
      normal=normalize(mix(normal,(adjacent*vec4(norm.xyz,0.0)).xyz,uv.w));
    }
  }
  if(norm.w==12.0){
    float phase=world.x*1.9+world.y*2.6+u.eyeT.w*2.5;
    world=world+vec3(sin(phase)*0.054,cos(phase*0.81)*0.043,sin(phase*1.33)*0.15)*uv.z;
  }
  if(norm.w==6.0){
    float wind=sin(world.x*1.21+world.z*1.63+u.eyeT.w*1.55);
    // Static sedge stores negative stiffness; ordinary leaves retain full travel.
    float freeTip=clamp(1.0+uv.z,0.0,1.0);
    world=world+vec3(wind*0.048,0.016*wind,wind*0.022)*freeTip;
  }
  vec4 clip=u.vp*vec4(world,1.0);
`;
// Shadow coverage is intentionally identical to the visible cluster test
// above (layers 5 / 6, alpha 0.38). Unmasked foliage, metal, stone and
// skinned vertices must not reinterpret their material-specific fourth
// UV component. Form gradients outside the varying discard condition.
export function shader(pass,gpu){
  const shadow=pass==='shadow', scene=['surface','particle','shadow'].includes(pass);
  const post=['scatter','blur','tone'].includes(pass);
  const body=({surface:SURFACE,sky:SKY,particle:PARTICLES,scatter:SCATTER,blur:BLUR,tone:TONE})[pass];
  const h=globals(gpu),common=shadow?'':shared(gpu)+(post?postSamplers(gpu):surfaces(gpu));
  const VERTS=['wp','nm','tint','tex','flow'];
  if(!gpu){
    const vin=scene?`
layout(location=0) in vec4 position;
layout(location=1) in vec4 norm;
layout(location=2) in vec4 color;
layout(location=3) in vec4 uv;
`:'';
    const varying=scene&&!shadow?VERTS.map(n=>'vec4 '+n+';'):['vec2 coords;'];
    const vert=h+vin+(shadow?'out vec3 coverage;\n':varying.map(v=>'out '+v+'\n').join(''))+`void main(){
    ${scene?VERTEX+(!shadow?'wp=vec4(world,position.w);nm=vec4(normal,norm.w);tint=dye;tex=uv;flow=comb;':'coverage=vec3(uv.xy,norm.w==6.0?uv.w:0.0);')+'gl_Position=vec4(clip.xy,2.0*clip.z-clip.w,clip.w);':
    'coords=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(coords*2.0-1.0,-1.0,1.0);'}
}`;
    const frag=shadow?h+`
in vec3 coverage;
uniform highp sampler2DArray tileA;
void main(){
  vec2 dx=dFdx(coverage.xy),dy=dFdy(coverage.xy);
  if(coverage.z>4.5&&textureGrad(tileA,coverage,dx,dy).a<0.38)discard;
}`:h+common+varying.map(v=>'in '+v+'\n').join('')+`out vec4 fragColor;
vec4 shade(vec2 st){${body}}
void main(){fragColor=shade(${scene?'gl_FragCoord.xy*u.size.zw':'coords'});}`;
    return{vert,frag};
  }
  const iostruct=scene?`
struct Attr { @location(0) position:vec4f, @location(1) norm:vec4f, @location(2) color:vec4f, @location(3) uv:vec4f }
struct Vout { @builtin(position) p:vec4f, ${shadow?'@location(0) coverage:vec3f,':VERTS.map((v,i)=>'@location('+i+') '+v+':vec4f,').join(' ')} }
`:`struct Vout { @builtin(position) p:vec4f,@location(0) coords:vec2f }`;
  const vert=scene?`
@vertex fn vertex(input:Attr)->Vout {
let position=input.position;let norm=input.norm;let color=input.color;let uv=input.uv;
${wg(VERTEX)}
var o:Vout;
o.p=clip;
${shadow?'o.coverage=vec3f(uv.xy,select(0.,uv.w,norm.w==6.));':'o.wp=vec4f(world,position.w);o.nm=vec4f(normal,norm.w);o.tint=dye;o.tex=uv;o.flow=comb;'}
return o;
}`:`
@vertex fn vertex(@builtin(vertex_index) ix:u32)->Vout {
var o:Vout; o.coords=vec2f(f32((ix<<1u)&2u),f32(ix&2u));o.p=vec4f(o.coords*2.-vec2f(1.),0.,1.);return o;
}`;
  const frag=shadow?`
@group(0) @binding(2) var tileA:texture_2d_array<f32>;
@group(0) @binding(7) var cutSampler:sampler;
@fragment fn fragment(input:Vout) {
  let uv=input.coverage.xy;
  let dx=dpdx(uv);let dy=dpdy(uv);
  if(input.coverage.z>4.5&&textureSampleGrad(tileA,cutSampler,uv,i32(round(input.coverage.z)),dx,dy).a<0.38){discard;}
}`:`
@fragment fn fragment(input:Vout)->@location(0) vec4f {
${scene?'let wp=input.wp;let nm=input.nm;let tint=input.tint;let tex=input.tex;let flow=input.flow;let st=vec2f(input.p.x*u.size.z,1.-input.p.y*u.size.w);':'let st=input.coords;'}
${wg(body)}
}`;
  return {module:h+common+iostruct+vert+frag};
}
