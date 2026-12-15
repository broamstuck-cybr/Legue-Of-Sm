// Injected only by the isolated offline resource test. Never ship to a player.
// Tracks requested immutable texture subresources (all mips and layers) and
// logical buffer backing, not driver padding, transient copies or display memory.
(() => {
  const W=new WeakMap(),G=new WeakMap(),records=[],events=[],missing=[],issues=[],canvases=new WeakMap();
  const stats={live:0,peak:0,created:0,disposed:0,allocationCalls:0,zeroCalls:0,unknown:0,frames:0,eventsDropped:0};
  let ownerNo=0,mark='load',peakMark='';
  const reportError=e=>{if(issues.length<24)issues.push(String(e?.message||e))};
  function wrap(proto,key,fn,mandatory=true){
    if(!proto||typeof proto[key]!=='function'){if(mandatory)missing.push(key);return;}
    try{
      const n=Object.getOwnPropertyDescriptor(proto,key),base=proto[key];
      Object.defineProperty(proto,key,{...n,value:function(...a){
        const ret=Reflect.apply(base,this,a);
        try{fn(this,a,ret)}catch(e){reportError(e)}
        return ret;
      }});
    }catch(e){missing.push(key);reportError(e)}
  }
  function event(action,r,extra={}){
    if(events.length<40000)events.push({i:events.length,mark,action,id:r.id,owner:r.owner,bytes:r.bytes,kind:r.kind,...extra});
    else stats.eventsDropped++;
  }
  function owner(ctx,kind){
    let o=G.get(ctx);
    if(!o){o={id:++ownerNo,kind,buffers:new Map(),textures:new Map(),vaos:new WeakMap(),
      zeroVAO:{},vao:null,active:0x84c0,fb:new Map(),records:new Set()};G.set(ctx,o)}
    return o;
  }
  function create(obj,o,type,meta={}){
    if(!obj)return null;
    const r={id:records.length+1,owner:o.id,backend:o.kind,kind:type,bytes:0,alive:true,sets:0,...meta};
    W.set(obj,r);records.push(r);o.records.add(r);stats.created++;event('create',r);return r;
  }
  function sized(r,bytes,detail={}){
    if(!r||!r.alive)return;
    if(!Number.isSafeInteger(bytes)||bytes<0){if(!r.unknown){r.unknown=true;stats.unknown++;}Object.assign(r,detail);return;}
    const prev=r.bytes;Object.assign(r,detail);
    r.sets++;stats.allocationCalls++;
    if(bytes===0)stats.zeroCalls++;
    if(bytes===prev)return;
    r.bytes=bytes;stats.live+=bytes-prev;
    if(stats.live>stats.peak){stats.peak=stats.live;peakMark=mark}
    event(prev?'resize-storage':'allocate',r,{previous:prev});
  }
  function dispose(r,reason){
    if(!r||!r.alive)return;r.alive=false;stats.live-=r.bytes;stats.disposed++;event(reason,r);
  }
  function disposeOwner(o,why){if(o)for(const r of o.records)dispose(r,why)}
  const glFormats={32856:['rgba8',4],34842:['rgba16f',8],33190:['depth_component24',3],
    33189:['depth_component16',2],36012:['depth_component32f',4],35056:['depth24_stencil8',4],
    32849:['rgb8',3],33321:['r8',1],33323:['rg8',2],35907:['srgb8_alpha8',4],34836:['rgba32f',16]};
  const gpuFormats={'rgba8unorm':4,'rgba8unorm-srgb':4,'bgra8unorm':4,'bgra8unorm-srgb':4,rgba16float:8,
    rgba32float:16,depth32float:4,depth16unorm:2,r8unorm:1,rg8unorm:2};
  function textureBytes(w,h,d,levels,dimension,c,samples){
    if(!Number.isFinite(c))return NaN;
    let n=0;for(let l=0;l<levels;l++){n+=w*h*d*c*samples;w=Math.max(1,w>>1);h=Math.max(1,h>>1);if(dimension==='3d')d=Math.max(1,d>>1);}
    return n;
  }
  const gl=window.WebGL2RenderingContext?.prototype;
  const lo=c=>owner(c,'WebGL 2'), tex=(o,t)=>o.textures.get(o.active+':'+t);
  function bound(c,t){const o=lo(c);
    return t===0x8893?(o.vao?o.vaos.get(o.vao):o.zeroVAO)?.element:o.buffers.get(t);}
  function setBuffer(c,t,obj){const o=lo(c),r=W.get(obj);
    if(t===0x8893){let v=o.vao?o.vaos.get(o.vao):o.zeroVAO;if(!v&&o.vao){v={};o.vaos.set(o.vao,v)}if(v)v.element=r}
    else o.buffers.set(t,r);
    if(r){if(!r.bindingTargets.includes(t))r.bindingTargets.push(t);}
  }
  wrap(gl,'createBuffer',(c,a,r)=>create(r,lo(c),'buffer',{bindingTargets:[]}));
  wrap(gl,'bindVertexArray',(c,[v])=>{lo(c).vao=v;});
  wrap(gl,'bindBuffer',(c,[t,r])=>setBuffer(c,t,r));
  wrap(gl,'bufferData',(c,[t,a,use,start=0,len],ret)=>{
    const bytes=typeof a==='number'?a:a==null?0:((len??0)>0?len*(a.BYTES_PER_ELEMENT||1):a.byteLength-start*(a.BYTES_PER_ELEMENT||1));
    sized(bound(c,t),bytes,{usage:use});
  });
  wrap(gl,'deleteBuffer',(c,[b])=>dispose(W.get(b),'deleteBuffer'));
  wrap(gl,'createTexture',(c,a,r)=>create(r,lo(c),'texture',{roles:[]}));
  wrap(gl,'activeTexture',(c,[t])=>{lo(c).active=t;});
  wrap(gl,'bindTexture',(c,[t,r])=>lo(c).textures.set(lo(c).active+':'+t,W.get(r)));
  function gltex(c,target,levels,format,w,h,d,samples=1){
    const r=tex(lo(c),target),size=glFormats[format],kind=target===0x806f?'3d':target===0x8c1a?'2d-array':target===0x8513?'cube':'2d';
    sized(r,textureBytes(w,h,d,levels,kind,size?.[1],samples),{target,format:size?.[0]||(format?.toString(16)??'unknown'),width:w,height:h,depth:d,levels,samples,dimension:kind});
  }
  wrap(gl,'texStorage2D',(c,[target,levels,format,w,h])=>gltex(c,target,levels,format,w,h,target===0x8513?6:1));
  wrap(gl,'texStorage3D',(c,[target,levels,format,w,h,d])=>gltex(c,target,levels,format,w,h,d));
  // Current game has immutable targets and atlases. Mutable paths are counted
  // as unknown rather than inferring from client upload data/stride.
  for(const fn of ['texImage2D','texImage3D','compressedTexImage2D','compressedTexImage3D','copyTexImage2D','generateMipmap'])
    wrap(gl,fn,(c,[t])=>{const r=tex(lo(c),t>=0x8515&&t<=0x851a?0x8513:t);if(r&&!r.unknown){r.unknown=true;r.unmodelled=fn;stats.unknown++;}},false);
  wrap(gl,'deleteTexture',(c,[t])=>dispose(W.get(t),'deleteTexture'));
  wrap(gl,'createRenderbuffer',(c,a,r)=>create(r,lo(c),'renderbuffer',{roles:[]}));
  wrap(gl,'bindRenderbuffer',(c,[t,r])=>{lo(c).renderbuffer=W.get(r);});
  function glRB(c,format,w,h,samples){
    const info=glFormats[format];sized(lo(c).renderbuffer,w*h*(info?.[1]??NaN)*samples,{format:info?.[0]||format,width:w,height:h,depth:1,levels:1,samples});
  }
  wrap(gl,'renderbufferStorage',(c,[target,format,w,h])=>glRB(c,format,w,h,1));
  wrap(gl,'renderbufferStorageMultisample',(c,[target,samples,format,w,h])=>glRB(c,format,w,h,Math.max(1,samples)));
  wrap(gl,'deleteRenderbuffer',(c,[r])=>dispose(W.get(r),'deleteRenderbuffer'));
  function role(r,a){
    if(!r)return;const name=a===0x8d00?'depth-attachment':a===0x8d20?'stencil-attachment':a===0x821a?'depth-stencil-attachment':a>=0x8ce0&&a<0x8d00?'color-attachment':'attachment-'+a;
    if(r.roles&&!r.roles.includes(name))r.roles.push(name);
  }
  wrap(gl,'framebufferTexture2D',(c,[t,a,tt,tx])=>role(W.get(tx),a));
  wrap(gl,'framebufferTextureLayer',(c,[t,a,tx])=>role(W.get(tx),a));
  wrap(gl,'framebufferRenderbuffer',(c,[t,a,tt,r])=>role(W.get(r),a));
  wrap(window.HTMLCanvasElement?.prototype,'getContext',(canvas,[type],ctx)=>{
    if(type!=='webgl2'||!ctx||canvases.has(canvas))return;
    const o=lo(ctx);canvases.set(canvas,o);
    canvas.addEventListener('webglcontextlost',()=>disposeOwner(o,'context-lost'),{once:true});
  });
  wrap(gl,'getExtension',(c,[name],r)=>{
    if(name!=='WEBGL_lose_context'||!r||r.__budgetWrapped)return;
    const orig=r.loseContext,o=lo(c);
    try{r.loseContext=function(...a){const v=Reflect.apply(orig,this,a);disposeOwner(o,'loseContext');return v;};
    Object.defineProperty(r,'__budgetWrapped',{value:true})}catch(e){reportError(e)}
  });
  const gd=window.GPUDevice?.prototype,bt=window.GPUBuffer?.prototype,tt=window.GPUTexture?.prototype;
  const go=d=>owner(d,'WebGPU');
  wrap(gd,'createBuffer',(d,[x],b)=>{
    const r=create(b,go(d),'buffer',{label:x.label||'',usage:x.usage,mappedAtCreation:!!x.mappedAtCreation});sized(r,Number(b?.size??x.size));
  });
  wrap(gd,'createTexture',(d,[x],t)=>{
    if(!t)return;
    const width=t.width,height=t.height,depth=t.depthOrArrayLayers,levels=t.mipLevelCount,dimension=t.dimension,samples=t.sampleCount,format=t.format;
    const r=create(t,go(d),'texture',{label:x.label||'',usage:t.usage,width,height,depth,levels,dimension,samples,format,
      roles:(t.usage&16)?[format.startsWith('depth')?'depth-attachment':'color-attachment']:[]});
    sized(r,textureBytes(width,height,depth,levels,dimension,gpuFormats[format],samples));
  });
  wrap(bt,'destroy',(c)=>dispose(W.get(c),'destroy-buffer'));
  wrap(tt,'destroy',(c)=>dispose(W.get(c),'destroy-texture'));
  wrap(gd,'destroy',(d)=>disposeOwner(go(d),'destroy-device'));
  let gets=0; const gpuCanvas=window.GPUCanvasContext?.prototype;
  wrap(gpuCanvas,'getCurrentTexture',()=>{gets++;});
  window.GPUBudget=Object.freeze({
   mark:n=>{mark=n;events.push({i:events.length,mark,action:'checkpoint',live:stats.live});},
   snapshot:()=>({mark,peakMark,...stats,swapchainGets:gets,missing:[...missing],issues:[...issues],
     liveObjects:records.filter(x=>x.alive).map(x=>({...x})),eventCount:events.length}),
   history:()=>({events,records})
  });
})();
