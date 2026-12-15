const {file,launch}=require('./browser.cjs');
(async()=>{
 const {shader}=await import('../src/shaders.js');
 const stages=['shadow','surface','sky','particle','scatter','blur','tone'];
 const codes={};for(let s of stages)codes[s]={...shader(s,false),...shader(s,true)};
 const b=await launch();
 try{
  const p=await b.newPage();await p.goto(file('package.json'));
  const results=await p.evaluate(async(codes)=>{
    const g=document.createElement('canvas').getContext('webgl2');
    if(!g)throw Error('WebGL 2 unavailable');
    const dev=await (await navigator.gpu?.requestAdapter())?.requestDevice();
    const errors=[];
    for(const [stage,{vert,frag,module}] of Object.entries(codes)){
      for(const [k,s] of [['vert',vert],['frag',frag]]){
        let obj=g.createShader(k==='vert'?g.VERTEX_SHADER:g.FRAGMENT_SHADER);g.shaderSource(obj,s);g.compileShader(obj);
        if(!g.getShaderParameter(obj,g.COMPILE_STATUS))errors.push([stage,k,g.getShaderInfoLog(obj)]);
      }
      if(dev){
        const report=await dev.createShaderModule({code:module}).getCompilationInfo();
        for(const e of report.messages)if(e.type==='error')errors.push([stage,'wgsl',e.lineNum,e.message,module.split('\n')[e.lineNum-1]]);
      }
    }
    return {errors,gpu:!!dev};
  },codes);
  console.log(JSON.stringify(results,null,2));
  if(results.errors.length)process.exitCode=1;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
