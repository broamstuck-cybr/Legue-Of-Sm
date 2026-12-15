/*
  A small, deliberately restricted shader dialect keeps the two *native* raster pipelines
  identical. Geometry uses [0,w] reversed clip depth; only the GL final vertex output is
  remapped to [-w,w]. All screen sample coordinates here are bottom-up.
*/
export const BONE_COUNT=256;
export const UNIFORM_FLOATS=16*3+4*9+4*16+4*8;
const uniformFields=[
  ['mat4','vp'],['mat4','ivp'],['mat4','sunVP'],
  ['vec4','eyeT'],['vec4','sun'],['vec4','size'],['vec4','fx'],['vec4','opt'],
  ['vec4','viewDir'],['vec4','weather'],['vec4','strike'],['vec4','splash']
];
function wg(s){
  return s.replace(/\b(vec[234]|float|int|mat4)\s+(\w+)\s*=/g,'var $2:$1=')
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
vec4 feet[16]; vec4 actors[8]; } u;
layout(std140) uniform Pose { mat4 mat[256]; } skin;
`;
  return `diagnostic(off,derivative_uniformity);
struct Frame { ${uniformFields.map(([t,n])=>n+':'+wg(t)+',').join('\n')}
feet:array<vec4f,16>,actors:array<vec4f,8>, }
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
  +fun(gpu,'vec3','rayAt','vec2 st',`vec4 p=u.ivp*vec4(st*2.0-vec2(1.0),0.0,1.0);return normalize(p.xyz/p.w-u.eyeT.xyz);`)
  +fun(gpu,'vec3','haze','vec3 dir',`
    float forward=sat(dot(dir,u.sun.xyz));
    float t=smoothstep(-0.24,0.62,dir.y);
    return mix(vec3(0.32,0.471,0.523),vec3(0.051,0.156,0.212),t)+vec3(1.13,0.627,0.183)*pow(forward,11.0);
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
fn reflected(uv:vec2f)->vec3f{return textureSampleLevel(mirrored,clampS,vec2f(uv.x,1.-uv.y),0.).rgb;}
fn sunDepth(st:vec2f)->f32{let sz=vec2i(textureDimensions(shadowMaps));return textureLoad(shadowMaps,clamp(vec2i(vec2f(st.x,1.-st.y)*vec2f(sz)),vec2i(0),sz-vec2i(1)),0);}
`:`
uniform sampler2DArray tileA;
uniform sampler2DArray tileD;
uniform sampler2D shadowMaps;
uniform sampler2D mirrored;
vec4 albedo(vec2 uv,float k){return texture(tileA,vec3(uv,k));}
vec4 detail(vec2 uv,float k){return texture(tileD,vec3(uv,k));}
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
const SURFACE=`
  vec3 pos=wp.xyz;
  float kind=nm.w;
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
  float hurt=0.0;
  float dissolve=0.0;
  if(wp.w>0.5){
    hurt=u.actors[actor].x;
    dissolve=u.actors[actor].y;
    if(dissolve>0.0){
      float ashNoise=albedo(pos.xy*1.6+pos.zy*0.81,4.0).g;
      if(ashNoise<dissolve*1.29-0.1){discard;}
      if(ashNoise<dissolve*1.29-0.04){return vec4(3.5,0.62,0.17,1.0);}
    }
  }
  if(kind==13.0||kind==14.0){
    float facing=sat(dot(n,normalize(vec3(-0.38,0.52,0.77))));
    float skylight=sat(n.y*0.5+0.5);
    vec3 skinTint=tint.rgb*mix(vec3(0.28,0.255,0.27),vec3(0.93,0.86,0.78),0.64*facing+0.36*skylight);
    skinTint=skinTint+tint.rgb*vec3(0.13,0.066,0.052)*sat(dot(n,normalize(vec3(0.85,0.23,0.12))));
    skinTint=skinTint+vec3(0.052,0.103,0.144)*pow(1.0-sat(dot(n,v)),3.6)*u.fx.z;
    if(kind==14.0){skinTint=tint.rgb*(0.71+0.17*facing);}
    return vec4(mix(skinTint,vec3(2.19,2.37,2.35),hurt),1.0);
  }
  if(kind==10.0){
    float fog=1.0-exp(-0.015*dist);
    float sky=0.59+0.32*sat(n.y)+0.29*sat(dot(n,l));
    return vec4(mix(tint.rgb*tint.a*sky,fogColor*0.82,fog),1.0);
  }
  if(kind==9.0){
    vec4 a=albedo(tex.xy+vec2(0.0,t*.21),4.0);
    float flow=0.65+0.35*sin(tex.x*68.0+a.r*10.0+t*0.94);
    return vec4(mix(tint.rgb*(flow*0.36+0.64)*tint.a,fogColor,1.0-exp(-dist*0.03)),1.0);
  }
  if(kind==7.0){return vec4(mix(tint.rgb*tint.a+vec3(hurt),fogColor,1.0-exp(-dist*0.018)),1.0);}
  float tile=0.0;
  if(kind==1.0||kind==8.0){tile=1.0;}
  if(kind==2.0||kind==5.0||kind==17.0){tile=2.0;}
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
      leafTint=leafTint*cluster.rgb;
    }
    float action=0.32+0.54*sat(dot(n,l));
    vec3 leaf=leafTint*tint.a*(vec3(action)+vec3(0.54,0.27,0.09)*pow(sat(dot(-v,l)),3.0));
    return vec4(mix(leaf,fogColor,1.0-exp(-max(dist-6.0,0.0)*0.010)),1.0);
  }
  float steel=0.0;
  float rough=data.b;
  float wet=0.0;
  float bump=0.52;
  if(kind==16.0){bump=0.19;rough=0.67+data.b*0.25;}
  if(kind==17.0){bump=0.085;steel=0.52;rough=0.23+data.a*0.24;}
  if(kind==18.0){bump=0.3;rough=0.49+data.a*0.25;}
  if(kind==19.0){bump=0.03;rough=0.56;}
  float contact=1.0;
  if(kind==4.0){
    wet=smoothstep(0.12,0.87,base.a*0.71+0.29*albedo(uv*2.3,4.0).g)*0.89+0.061;
    float wind=sin(pos.x*43.4+pos.z*17.3+sin(pos.z*23.0+t*2.62))*0.32+sin(pos.z*67.0+t*2.0)*0.22;
    bump=mix(0.61,0.027,wet);
    data=vec4(data.xy+vec2(wind,-wind*0.7)*wet*0.13,data.zw);
    rough=mix(0.68,0.105,wet);
    paint=paint*(1.0-0.42*wet);
    for(int j=0;j<16;j++){
      vec4 foot=u.feet[j];
      vec2 sep=pos.xz-foot.xy;
      float d=dot(sep,sep);
      if(d<0.55&&foot.w>0.0){
        contact=contact*(1.0-min(0.86,foot.w*(0.78*exp(-d*49.0)+0.4*exp(-d*5.8))));
      }
    }
  }
  if(kind==1.0){paint=mix(paint,paint*vec3(0.79,1.10,0.63)+vec3(0.019,0.03,0.005),base.a*sat(n.y+0.58));bump=0.9;}
  if(kind==2.0){steel=0.57;bump=0.24;rough=min(0.78,rough);}
  if(kind==5.0){steel=0.51;bump=0.14;rough=0.29+data.b*0.31;paint=paint*(0.83+0.17*base.r);}
  if(kind==3.0||kind==11.0||kind==12.0){bump=0.23;}
  if(kind==15.0){
    float stitch=smoothstep(0.085,0.65,base.a);
    paint=paint*(1.12+0.93*stitch);
    rough=max(0.48,rough-0.067*stitch);
    bump=0.22;
  }
  vec3 tangent=normalize(cross(n,vec3(0.001,1.0,0.002)));
  if(abs(n.y)>0.79){tangent=normalize(cross(n,vec3(0.0,0.0,1.0)));}
  vec3 bitangent=cross(tangent,n);
  n=normalize(n+(tangent*(data.r*2.0-1.0)+bitangent*(data.g*2.0-1.0))*bump);
  float nl=sat(dot(n,l));
  float nv=sat(dot(n,v));
  float nh=sat(dot(n,h));
  float occlusion=tint.a*mix(0.79,1.0,sat(0.5+0.5*n.y));
  float sun=visibility(pos,n);
  float bounce=0.53+0.47*n.y;
  vec3 irradiance=mix(vec3(0.116,0.10,0.084),vec3(0.298,0.47,0.57),bounce);
  vec3 direct=vec3(1.68,1.29,0.82)*sun*nl;
  vec3 diffuse=paint*(irradiance+direct)*occlusion;
  float smoothness=1.0-rough;
  float specPower=4.0+smoothness*smoothness*smoothness*325.0;
  float spec=pow(nh,specPower)*(0.02+0.26*steel+0.21*wet+smoothness*0.044)*sun;
  float fres=pow(1.0-nv,3.1);
  vec3 gloss=vec3(1.15,0.94,0.64)*spec+vec3(0.19,0.32,0.38)*steel*fres*0.24;
  vec3 col=diffuse+gloss;
  if(kind==4.0){
    float glitter=sat(dot(reflect(-v,n),l));
    col=col+vec3(0.98,0.76,0.42)*pow(glitter,81.0)*sun*(0.16+1.5*wet);
    if(u.fx.x>0.5&&refl<0.5){
      vec2 wobble=n.xz*vec2(0.029,0.077)+vec2(sin(pos.z*31.0+t*1.3),sin(pos.x*17.0+t))*0.0008;
      vec2 echo=clamp(st+wobble,vec2(0.002),vec2(0.998));
      vec3 mirror=reflected(echo);
      col=mix(col,mirror,clamp((0.054+wet*(0.26+0.52*fres)),0.0,0.86));
    }
    col=col*contact*mix(0.60,1.0,wet);
    float lampDistance=length(vec2(abs(pos.x)-2.92,pos.z+2.10));
    col=col+vec3(0.165,0.054,0.008)*exp(-lampDistance*2.97);
  }
  if(wp.w<0.5&&kind!=4.0){
    float lightDist=length(vec3(abs(pos.x)-2.92,pos.y-0.636,pos.z+2.10));
    col=col+vec3(0.4,0.126,0.017)*exp(-lightDist*3.95);
  }
  if(wp.w>0.5){
    float keyLight=sat(dot(n,normalize(vec3(-0.59,0.51,0.69))));
    float sideLight=sat(dot(n,normalize(vec3(0.75,0.21,0.42))));
    float shadeRamp=smoothstep(0.07,0.60,keyLight);
    col=col+paint*(vec3(0.49,0.42,0.34)*(keyLight+shadeRamp*0.44)+vec3(0.093,0.16,0.19)*sideLight);
    if(kind==16.0){
      col=col+vec3(0.044,0.096,0.105)*pow(1.0-nv,2.25)*sat(dot(n,vec3(-0.36,0.58,0.58)));
      col=col*vec3(0.88,0.81,0.76);
    }
    if(kind==18.0){col=col+vec3(0.047,0.041,0.029)*pow(sat(dot(n,normalize(vec3(-0.19,0.69,0.92)))),12.0);}
    if(kind>=15.0){col=col*mix(0.28,1.0,tint.a);}
    float rim=pow(1.0-nv,2.7)*(0.20+0.80*sat(dot(n,vec3(-0.6,0.65,0.42))))*u.fx.z;
    vec3 edge=vec3(0.30,0.60,0.71);
    if(actor>0){edge=vec3(0.68,0.27,0.15);}
    if(kind==3.0||kind>=15.0){rim=rim*0.47;}
    col=col+edge*rim*0.81+vec3(0.94,0.81,0.51)*sun*pow(1.0-nv,3.5)*nl*0.41;
    col=col+vec3(1.28,1.56,1.66)*hurt*(0.43+0.38*nv+0.27*nl);
  }
  vec3 impact=u.strike.xyz-pos;
  float d2=dot(impact,impact);
  col=col+vec3(0.045,0.59,0.77)*u.strike.w/(0.44+d2*1.73)*(0.31+0.69*sat(dot(normalize(impact),n)));
  float fog=1.0-exp(-max(0.0,dist-4.15)*(0.002+0.013*smoothstep(5.0,26.0,dist)+0.0033*(1.0-smoothstep(0.0,12.0,pos.y))));
  fog=1.0-(1.0-fog)*(1.0-smoothstep(0.0,5.0,-pos.y)*0.58);
  return vec4(mix(col,fogColor,fog),1.0);
`;
const PARTICLES=`
  vec2 xy=tex.xy*2.0-vec2(1.0);
  float r2=dot(xy,xy);
  float k=nm.w;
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
        float density=1.0-smoothstep(1.0,11.0,eye.y+dir.y*rayLength*t);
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
  vec3 avg=(bright(st+vec2(pixel.x,0.0))+bright(st-vec2(pixel.x,0.0))+bright(st+vec2(0.0,pixel.y))+bright(st-vec2(0.0,pixel.y)))*0.25;
  vec3 c=base+clamp((base-avg)*0.24,vec3(-0.032),vec3(0.063));
  c=c+optics.rgb*u.opt.y+vec3(0.73,0.49,0.23)*optics.a*0.51;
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
  if(id>0){
    mat4 joint=skin.mat[id];
    world=(joint*vec4(world,1.0)).xyz;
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
    world=world+vec3(wind*0.048,0.016*wind,wind*0.022);
  }
  vec4 clip=u.vp*vec4(world,1.0);
`;
export function shader(pass,gpu){
  const shadow=pass==='shadow', scene=['surface','particle','shadow'].includes(pass);
  const post=['scatter','blur','tone'].includes(pass);
  const body=({surface:SURFACE,sky:SKY,particle:PARTICLES,scatter:SCATTER,blur:BLUR,tone:TONE})[pass];
  const h=globals(gpu),common=shadow?'':shared(gpu)+(post?postSamplers(gpu):surfaces(gpu));
  const VERTS=['wp','nm','tint','tex'];
  if(!gpu){
    const vin=scene?`
layout(location=0) in vec4 position;
layout(location=1) in vec4 norm;
layout(location=2) in vec4 color;
layout(location=3) in vec4 uv;
`:'';
    const varying=scene&&!shadow?VERTS.map(n=>'vec4 '+n+';'):['vec2 coords;'];
    const vert=h+vin+(shadow?'':varying.map(v=>'out '+v+'\n').join(''))+`void main(){
    ${scene?VERTEX+(!shadow?'wp=vec4(world,position.w);nm=vec4(normal,norm.w);tint=color;tex=uv;':'')+'gl_Position=vec4(clip.xy,2.0*clip.z-clip.w,clip.w);':
    'coords=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(coords*2.0-1.0,-1.0,1.0);'}
}`;
    const frag=shadow?h+'void main(){}':h+common+varying.map(v=>'in '+v+'\n').join('')+`out vec4 fragColor;
vec4 shade(vec2 st){${body}}
void main(){fragColor=shade(${scene?'gl_FragCoord.xy*u.size.zw':'coords'});}`;
    return{vert,frag};
  }
  const iostruct=scene?`
struct Attr { @location(0) position:vec4f, @location(1) norm:vec4f, @location(2) color:vec4f, @location(3) uv:vec4f }
struct Vout { @builtin(position) p:vec4f, ${shadow?'':VERTS.map((v,i)=>'@location('+i+') '+v+':vec4f,').join(' ')} }
`:`struct Vout { @builtin(position) p:vec4f,@location(0) coords:vec2f }`;
  const vert=scene?`
@vertex fn vertex(input:Attr)->Vout {
let position=input.position;let norm=input.norm;let color=input.color;let uv=input.uv;
${wg(VERTEX)}
var o:Vout;
o.p=clip;
${shadow?'':'o.wp=vec4f(world,position.w);o.nm=vec4f(normal,norm.w);o.tint=color;o.tex=uv;'}
return o;
}`:`
@vertex fn vertex(@builtin(vertex_index) ix:u32)->Vout {
var o:Vout; o.coords=vec2f(f32((ix<<1u)&2u),f32(ix&2u));o.p=vec4f(o.coords*2.-vec2f(1.),0.,1.);return o;
}`;
  const frag=shadow?'':`
@fragment fn fragment(input:Vout)->@location(0) vec4f {
${scene?'let wp=input.wp;let nm=input.nm;let tint=input.tint;let tex=input.tex;let st=vec2f(input.p.x*u.size.z,1.-input.p.y*u.size.w);':'let st=input.coords;'}
${wg(body)}
}`;
  return {module:h+common+iostruct+vert+frag};
}
