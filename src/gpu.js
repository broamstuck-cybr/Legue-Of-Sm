import {shader,BONE_COUNT,UNIFORM_FLOATS} from './shaders.js';

export async function adapter(){
  if(!isSecureContext||!navigator.gpu)return null;
  try{return await navigator.gpu.requestAdapter({powerPreference:'high-performance'})}catch{return null}
}
export class GPUBackend {
  static async create(canvas,maps){
    const a=await adapter();
    if(!a)throw Error('WebGPU adapter unavailable');
    const device=await a.requestDevice();
    try{
      const b=new GPUBackend(canvas,device,a);
      device.pushErrorScope('validation');
      await b.setup(maps);
      const err=await device.popErrorScope();if(err)throw err;
      return b;
    }catch(err){device.destroy();throw err}
  }
  constructor(canvas,device,a){
    this.device=device;this.canvas=canvas;this.type='WebGPU';this.hdr=true;
    this.context=canvas.getContext('webgpu');this.format=navigator.gpu.getPreferredCanvasFormat();
    this.context.configure({device,format:this.format,alphaMode:'opaque'});
    this.targets=[];this.groups=[];this.pipelines={};this.resources=new Map();this.frame=0;
    this.deviceName=[a.info?.vendor,a.info?.architecture,a.info?.description].filter(Boolean).join(' ')||'WebGPU';
    this.health={backend:this.type,renderer:this.deviceName,linearTarget:'RGBA16F',depth:'depth32float',compare:'greater-equal',clear:0,complete:false,errors:[]};
    device.addEventListener('uncapturederror',e=>{if(this.health.errors.length<8)this.health.errors.push(e.error.message);this.onError?.(e.error.message)});
    device.lost.then(info=>{if(!this.disposed){this.health.errors.push('Device lost: '+info.reason);this.onError?.(info.message||'GPU lost')}});
  }
  async setup(maps){
    const d=this.device;
    this.pose=d.createBuffer({label:'joint palette',size:BONE_COUNT*64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
    this.frames=Array.from({length:8},(_,i)=>d.createBuffer({label:'scene uniforms '+i,size:UNIFORM_FLOATS*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));
    this.maps=['A','D'].map(k=>{
      const t=d.createTexture({label:k==='A'?'Albedo & wetness':'Normal, roughness & weather',
        size:[maps.N,maps.N,maps.layers],mipLevelCount:maps.chain.length,format:'rgba8unorm',
        usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});
      maps.chain.forEach((m,l)=>d.queue.writeTexture({texture:t,mipLevel:l},m[k],{bytesPerRow:4*m.size,rowsPerImage:m.size},[m.size,m.size,maps.layers]));
      return t.createView({dimension:'2d-array'});
    });
    this.wrap=d.createSampler({addressModeU:'repeat',addressModeV:'repeat',minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'});
    this.clamp=d.createSampler({minFilter:'linear',magFilter:'linear'});
    const geo=GPUShaderStage.VERTEX,pixel=GPUShaderStage.FRAGMENT;
    const tex=(binding,sampleType='float',viewDimension='2d')=>({binding,visibility:pixel,texture:{sampleType,viewDimension}});
    const smp=binding=>({binding,visibility:pixel,sampler:{type:'filtering'}});
    const base=[{binding:0,visibility:geo|pixel,buffer:{type:'uniform'}},{binding:1,visibility:geo,buffer:{type:'uniform'}}];
    this.layouts={
      shadow:d.createBindGroupLayout({entries:[...base,tex(2,'float','2d-array'),smp(7)]}),
      world:d.createBindGroupLayout({entries:[...base,tex(2,'float','2d-array'),tex(3,'float','2d-array'),tex(4,'depth'),tex(5),smp(6),smp(7)]}),
      post:d.createBindGroupLayout({entries:[...base,tex(2),tex(3),tex(4,'depth'),tex(5,'depth'),smp(7)]})
    };
    const stages=['shadow','surface','sky','particle','mist','scatter','blur','tone'];
    const attributes=Array.from({length:4},(_,shaderLocation)=>({shaderLocation,offset:shaderLocation*16,format:'float32x4'}));
    await Promise.all(stages.map(async label=>{
      const name=label==='mist'?'particle':label;
      const {module:code}=shader(name,true);
      const module=d.createShaderModule({label,code});
      const shadow=name==='shadow',scene=['surface','particle','shadow'].includes(name);
      const layout=shadow?'shadow':scene||name==='sky'?'world':'post';
      const additive=label==='particle',transparent=name==='particle';
      const blend=transparent?{color:{srcFactor:'src-alpha',dstFactor:additive?'one':'one-minus-src-alpha',operation:'add'},alpha:{srcFactor:'zero',dstFactor:'one',operation:'add'}}:undefined;
      this.pipelines[label]=await d.createRenderPipelineAsync({
        label,layout:d.createPipelineLayout({bindGroupLayouts:[this.layouts[layout]]}),
        vertex:{module,entryPoint:'vertex',buffers:scene?[{arrayStride:64,attributes}]:[]},
        fragment:shadow?{module,entryPoint:'fragment',targets:[]}:{module,entryPoint:'fragment',targets:[{format:name==='tone'?this.format:'rgba16float',blend}]},
        primitive:{topology:'triangle-list',cullMode:'none'},
        depthStencil:layout==='post'?undefined:{format:'depth32float',depthCompare:scene?'greater-equal':'always',depthWriteEnabled:scene&&!transparent}
      });
    }));
  }
  target(w,h,color,depth){
    const d=this.device;
    const texture=(format)=>d.createTexture({size:[w,h],format,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT});
    // Keep partial allocations visible to the caller's rollback path.
    const rt={w,h};this.targets.push(rt);
    rt.colorTex=color?texture('rgba16float'):null;
    rt.depthTex=depth?texture('depth32float'):null;
    rt.c=rt.colorTex?.createView();rt.d=rt.depthTex?.createView();
    return rt;
  }
  releaseTargets(batch=this.targets){for(const t of batch){t.colorTex?.destroy();t.depthTex?.destroy()}batch.length=0;this.groups=[]}
  begin(pose){
    this.frame++;this.draws=0;this.step=0;this.device.queue.writeBuffer(this.pose,0,pose);
    this.encoder=this.device.createCommandEncoder({label:'Legue Of Sm / frame'});
  }
  mesh(pass,m){
    let r=this.resources.get(m);
    if(!r){r={};this.resources.set(m,r)}
    if(!r.upload||(m.dynamic&&r.upload!==this.frame)){
      const data=m.dynamic?m.pack():m.data;
      for(const [k,arr,usage] of [['v',data.vertices,GPUBufferUsage.VERTEX],['i',data.indices,GPUBufferUsage.INDEX]]){
        if(!arr.length)continue;
        if(!r[k]||r[k].size<arr.byteLength){
          r[k]?.destroy();
          const size=m.dynamic?Math.pow(2,Math.ceil(Math.log2(arr.byteLength))):arr.byteLength;
          r[k]=this.device.createBuffer({size,label:m.name+':'+k,usage:usage|GPUBufferUsage.COPY_DST});
        }
        this.device.queue.writeBuffer(r[k],0,arr);
      }
      r.count=data.indices.length;r.upload=this.frame;
    }
    if(!r.count)return;
    pass.setVertexBuffer(0,r.v);pass.setIndexBuffer(r.i,'uint32');pass.drawIndexed(r.count);this.draws++;
  }
  pass(rt,frame,reads,groups){
    const step=this.step++,d=this.device,uniform=this.frames[step];
    d.queue.writeBuffer(uniform,0,frame);
    const label=groups[0][0],layout=label==='shadow'?'shadow':label==='sky'?'world':'post';
    const color=rt?rt.c:this.context.getCurrentTexture().createView();
    const pass=this.encoder.beginRenderPass({label,colorAttachments:color?[{view:color,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]:[],
      depthStencilAttachment:rt?.d?{view:rt.d,depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'store'}:undefined});
    let group=this.groups[step];
    if(!group||group.layout!==layout||reads?.some((s,i)=>s!==group.reads?.[i])){
      const entries=[{binding:0,resource:{buffer:uniform}},{binding:1,resource:{buffer:this.pose}}];
      if(reads){
        reads.forEach((resource,i)=>entries.push({binding:i+2,resource}));
        if(layout==='world')entries.push({binding:6,resource:this.wrap});
        // The depth cutout and the visible leaves must share trilinear coverage.
        entries.push({binding:7,resource:layout==='shadow'?this.wrap:this.clamp});
      }
      group={layout,reads,binding:d.createBindGroup({layout:this.layouts[layout],entries})};this.groups[step]=group;
    }
    pass.setBindGroup(0,group.binding);
    for(const [stage,meshes] of groups){
      pass.setPipeline(this.pipelines[stage]);
      if(meshes){for(const m of meshes)this.mesh(pass,m)}
      else{pass.draw(3);this.draws++}
    }
    pass.end();
  }
  end(){this.device.queue.submit([this.encoder.finish()]);this.health.complete=true}
  dispose(){this.disposed=true;this.context.unconfigure();this.device.destroy()}
}
