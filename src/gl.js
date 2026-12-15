import {shader,BONE_COUNT,UNIFORM_FLOATS} from './shaders.js';
const STAGES=['sky','shadow','surface','particle','scatter','blur','tone'];
export class GLBackend {
  constructor(canvas,maps){
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
    if(!gl)throw Error('WebGL 2 unavailable');
    this.g=gl;this.canvas=canvas;this.type='WebGL 2';
    this.hdr=!!gl.getExtension('EXT_color_buffer_float');
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    this.deviceName=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'WebGL 2';
    this.programs={};this.resources=new Map();this.targets=[];this.frame=0;
    for(const stage of STAGES){
      const spec=shader(stage,false),p=gl.createProgram();
      for(const [kind,src] of [[gl.VERTEX_SHADER,spec.vert],[gl.FRAGMENT_SHADER,spec.frag]]){
        const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(stage+': '+gl.getShaderInfoLog(s));
        gl.attachShader(p,s);gl.deleteShader(s);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(stage+': '+gl.getProgramInfoLog(p));
      this.programs[stage]=p;gl.useProgram(p);
      for(const [name,slot] of [['Frame',0],['Pose',1]]){
        const ix=gl.getUniformBlockIndex(p,name);
        if(ix!==gl.INVALID_INDEX)gl.uniformBlockBinding(p,ix,slot);
      }
      for(let names of [['tileA','tileD','shadowMaps','mirrored'],['lit','glow','sunD','zImage']])
        names.forEach((name,j)=>{const u=gl.getUniformLocation(p,name);if(u!==null)gl.uniform1i(u,j)});
    }
    this.sceneBuffer=this.block(UNIFORM_FLOATS,0);this.poseBuffer=this.block(BONE_COUNT*16,1);
    this.maps=[this.tiles(maps,'A'),this.tiles(maps,'D')];
    this.empty=gl.createVertexArray();gl.clearDepth(0);gl.depthFunc(gl.GEQUAL);gl.disable(gl.CULL_FACE);
    this.health={backend:this.type,renderer:this.deviceName,linearTarget:this.hdr?'RGBA16F':'RGBA8 fallback',depth:'DEPTH_COMPONENT24',compare:'GEQUAL',clear:gl.getParameter(gl.DEPTH_CLEAR_VALUE),complete:false,errors:[]};
  }
  block(size,slot){
    const g=this.g,b=g.createBuffer();g.bindBuffer(g.UNIFORM_BUFFER,b);g.bufferData(g.UNIFORM_BUFFER,size*4,g.DYNAMIC_DRAW);g.bindBufferBase(g.UNIFORM_BUFFER,slot,b);return b;
  }
  tiles(maps,key){
    const g=this.g,t=g.createTexture(),tar=g.TEXTURE_2D_ARRAY;
    g.bindTexture(tar,t);g.texStorage3D(tar,maps.chain.length,g.RGBA8,maps.N,maps.N,maps.layers);
    maps.chain.forEach(({size,...m},i)=>g.texSubImage3D(tar,i,0,0,0,size,size,maps.layers,g.RGBA,g.UNSIGNED_BYTE,m[key]));
    g.texParameteri(tar,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(tar,g.TEXTURE_MAG_FILTER,g.LINEAR);return t;
  }
  texture(w,h,depth){
    const g=this.g,t=g.createTexture(),target=g.TEXTURE_2D;
    if(!t)throw Error('Cannot allocate offscreen texture');
    g.bindTexture(target,t);g.texStorage2D(target,1,depth?g.DEPTH_COMPONENT24:(this.hdr?g.RGBA16F:g.RGBA8),w,h);
    g.texParameteri(target,g.TEXTURE_MIN_FILTER,depth?g.NEAREST:g.LINEAR);
    g.texParameteri(target,g.TEXTURE_MAG_FILTER,depth?g.NEAREST:g.LINEAR);
    g.texParameteri(target,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(target,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    return t;
  }
  target(w,h,color,depth){
    const g=this.g,fbo=g.createFramebuffer();
    if(!fbo)throw Error('Cannot allocate offscreen framebuffer');
    // Register first so the caller can unwind even a partial depth allocation.
    const rt={w,h,fbo};this.targets.push(rt);
    const c=rt.c=color?this.texture(w,h,false):null;
    const d=rt.d=depth?this.texture(w,h,true):null;
    g.bindFramebuffer(g.FRAMEBUFFER,fbo);
    if(c)g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,c,0);
    else{g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)}
    if(d)g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,d,0);
    if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Incomplete offscreen framebuffer');
    this.health.complete=true;return rt;
  }
  releaseTargets(batch=this.targets){
    const g=this.g;
    for(const t of batch){if(t.c)g.deleteTexture(t.c);if(t.d)g.deleteTexture(t.d);g.deleteFramebuffer(t.fbo)}
    batch.length=0;
  }
  begin(pose){
    const g=this.g;this.frame++;this.draws=0;
    g.bindBuffer(g.UNIFORM_BUFFER,this.poseBuffer);g.bufferSubData(g.UNIFORM_BUFFER,0,pose);
  }
  mesh(m){
    const g=this.g;
    let r=this.resources.get(m);
    if(!r){
      r={vao:g.createVertexArray(),v:g.createBuffer(),i:g.createBuffer()};this.resources.set(m,r);
      g.bindVertexArray(r.vao);g.bindBuffer(g.ARRAY_BUFFER,r.v);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,r.i);
      for(let k=0;k<4;k++){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,4,g.FLOAT,false,64,16*k)}
    }
    g.bindVertexArray(r.vao);
    if(!r.upload||(m.dynamic&&r.upload!==this.frame)){
      const data=m.dynamic?m.pack():m.data;
      g.bindBuffer(g.ARRAY_BUFFER,r.v);
      g.bufferData(g.ARRAY_BUFFER,data.vertices,m.dynamic?g.STREAM_DRAW:g.STATIC_DRAW);
      g.bufferData(g.ELEMENT_ARRAY_BUFFER,data.indices,m.dynamic?g.STREAM_DRAW:g.STATIC_DRAW);
      r.count=data.indices.length;r.upload=this.frame;
    }
    if(r.count){g.drawElements(g.TRIANGLES,r.count,g.UNSIGNED_INT,0);this.draws++}
  }
  pass(rt,frame,reads,groups){
    const g=this.g;
    g.bindFramebuffer(g.FRAMEBUFFER,rt?.fbo||null);
    g.viewport(0,0,rt?rt.w:this.canvas.width,rt?rt.h:this.canvas.height);
    g.depthMask(true);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    g.bindBuffer(g.UNIFORM_BUFFER,this.sceneBuffer);g.bufferSubData(g.UNIFORM_BUFFER,0,frame);
    if(reads)reads.forEach((t,i)=>{
      g.activeTexture(g.TEXTURE0+i);g.bindTexture(this.maps.includes(t)?g.TEXTURE_2D_ARRAY:g.TEXTURE_2D,t);
    });
    for(const [stage,meshes] of groups){
      const blend=stage==='particle'||stage==='mist';
      g.useProgram(this.programs[stage==='mist'?'particle':stage]);
      if(meshes){g.enable(g.DEPTH_TEST);g.depthMask(!blend)}else{g.disable(g.DEPTH_TEST);g.depthMask(false)}
      if(blend){g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,stage==='mist'?g.ONE_MINUS_SRC_ALPHA:g.ONE,g.ZERO,g.ONE)}else g.disable(g.BLEND);
      if(meshes)for(const m of meshes)this.mesh(m);
      else{g.bindVertexArray(this.empty);g.drawArrays(g.TRIANGLES,0,3);this.draws++}
    }
  }
  end(){
    if(this.frame===1||this.frame%180===0){
      const e=this.g.getError();
      if(e!==this.g.NO_ERROR&&this.health.errors.length<8)this.health.errors.push(e);
    }
  }
  dispose(){
    const g=this.g;this.releaseTargets();
    for(const r of this.resources.values()){g.deleteBuffer(r.v);g.deleteBuffer(r.i);g.deleteVertexArray(r.vao)}
    for(const p of Object.values(this.programs))g.deleteProgram(p);
    this.maps.forEach(t=>g.deleteTexture(t));g.deleteVertexArray(this.empty);g.deleteBuffer(this.poseBuffer);g.deleteBuffer(this.sceneBuffer);
    g.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
