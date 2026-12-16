// Opt-in geometry audit. No production renderer/asset edits, no new dependencies.
// With --native the recorded context is ordinary offline WebGL2. Transform
// feedback in a second test-only context uses the original surface vertex
// shader and the actual mesh buffers/pose/uniforms, never an approximate rig.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const req=m=>require.resolve(m,{paths:[process.cwd(),path.resolve('../build/test')]});
const {readAtelier}=require('./artpack.cjs');
const assets=JSON.parse(readAtelier());
function glb(name,b64){
  const b=Buffer.from(b64,'base64'),end=20+b.readUInt32LE(12);
  const doc=JSON.parse(b.subarray(20,end)),geometry=[],skin=doc.skins[0];
  const deltas={vertices:0,triangles:0,activeJoints:new Set(),maxWeights:0,maxWeightError:0};
  const type={5120:[1,'readInt8'],5121:[1,'readUInt8'],5122:[2,'readInt16LE'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
  const rows={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
  const read=k=>{
    const a=doc.accessors[k],v=doc.bufferViews[a.bufferView],n=rows[a.type];
    const [bytes,method]=type[a.componentType],at=end+8+(v.byteOffset||0)+(a.byteOffset||0);
    assert.ok(!a.sparse&&(!v.byteStride||v.byteStride===n*bytes));
    return {a,get:(i,j=0)=>b[method](at+(i*n+j)*bytes)};
  };
  for(const node of doc.nodes){
    if(node.mesh===undefined)continue;
    for(const item of doc.meshes[node.mesh].primitives){
      assert.ok(item.mode===undefined||item.mode===4);
      const {POSITION,NORMAL,TEXCOORD_0,JOINTS_0,WEIGHTS_0}=item.attributes;
      const P=read(POSITION),N=read(NORMAL),uv=read(TEXCOORD_0),i=read(item.indices);
      const J=read(JOINTS_0),W=read(WEIGHTS_0),n=P.a.count;
      assert.equal(node.skin,0);assert.equal(i.a.count%3,0);
      assert.ok([N,J,W,uv].every(q=>q.a.count===n));
      let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],rawPeak=0;
      for(let k=0;k<n;k++){
        for(let j=0;j<3;j++){
          const x=P.get(k,j),y=N.get(k,j);
          assert.ok(Number.isFinite(x)&&Number.isFinite(y),node.name);
          min[j]=Math.min(min[j],x);max[j]=Math.max(max[j],x);
        }
        assert.ok(Number.isFinite(uv.get(k))&&Number.isFinite(uv.get(k,1)));
        let weights=0,sum=0;
        for(let j=0;j<4;j++){
          const w=W.get(k,j),slot=J.get(k,j);assert.ok(w>=0&&w<=1&&slot<skin.joints.length);
          sum+=w;if(w>0){deltas.activeJoints.add(doc.nodes[skin.joints[slot]].name);weights++}
        }
        assert.ok(weights>0&&weights<=2&&Math.abs(sum-1)<.00002,node.name);
        rawPeak=Math.max(rawPeak,weights);
        deltas.maxWeightError=Math.max(deltas.maxWeightError,Math.abs(sum-1))
      }
      for(let k=0;k<i.a.count;k++)assert.ok(i.get(k)<n,node.name);
      deltas.maxWeights=Math.max(deltas.maxWeights,rawPeak);
      geometry.push({asset:name,part:node.name,slot:node.extras.joint,role:node.extras.dye||null,
        vertexOffset:deltas.vertices,triangleOffset:deltas.triangles,n,triangles:i.a.count/3,
        min,max,rawPeak,morph:!!item.targets?.length});
      deltas.vertices+=n;deltas.triangles+=i.a.count/3;
    }
  }
  return {name,hash:sha(b),skins:doc.skins.length,registeredJoints:skin.joints.length,
    ...deltas,activeJoints:[...deltas.activeJoints].sort(),geometry};
}
const rig=Object.entries(assets).map(([k,v])=>glb(k,v)),sum=(arr,k)=>arr.reduce((n,x)=>n+x[k],0);
const {buildSync}=require(req('esbuild'));
const bundle=buildSync({stdin:{resolveDir:process.cwd(),contents:"export {model} from './src/character.js';export {shader,UNIFORM_FLOATS,BONE_COUNT} from './src/shaders.js';"},
  write:false,bundle:true,platform:'node',format:'cjs',nodePaths:[path.resolve('../build/test/node_modules')],
  define:{ATELIER_GLB:JSON.stringify(assets)}}).outputFiles[0].text;
const mod={exports:{}};new Function('module',bundle)(mod);
const {model,shader,UNIFORM_FLOATS,BONE_COUNT}=mod.exports;
const pack=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const byKey=new Map(),sourceV=new Map(),objects=[];
function baked(kind,id){
  const name=kind+':'+id;if(byKey.has(name))return byKey.get(name);
  const {vertices,indices}=model(kind,id).data;
  const n=vertices.length/16,t=indices.length/3;
  assert.ok(n>0&&t>0&&Number.isInteger(n)&&Number.isInteger(t));
  const joints=new Set(),materials={};
  for(let j=0;j<vertices.length;j+=16){
    assert.ok(vertices[j+3]>id*32&&vertices[j+3]<(id+1)*32);
    joints.add(vertices[j+3]-id*32);
    for(let k=0;k<16;k++)assert.ok(Number.isFinite(vertices[j+k]));
  }
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=indices[j+1],c=indices[j+2];assert.ok(Math.max(a,b,c)<n);
    const material=vertices[a*16+7];materials[material]=(materials[material]||0)+1;
  }
  const result={name,n,t,joints:[...joints].sort((a,b)=>a-b),materials,
    hashV:sha(pack(vertices)),hashI:sha(pack(indices))};
  byKey.set(name,result);sourceV.set(name,vertices);objects.push(result);return result;
}
for(const [kind,id] of [['hero',0],['fiend',1],['ronin',4],['oni',6]])baked(kind,id);
const hero=objects[0];
const parts=[{part:'Runtime face, blade and accessories',vertexOffset:0,triangleOffset:0,n:hero.n-sum(rig,'vertices'),triangles:hero.t-sum(rig,'triangles')}];
let vo=parts[0].n,to=parts[0].triangles;assert.ok(vo>0&&to>0);
for(const a of rig)for(const p of a.geometry){parts.push({...p,vertexOffset:vo,triangleOffset:to});vo+=p.n;to+=p.triangles}
assert.equal(vo,hero.n);assert.equal(to,hero.t);
const header={rig,objects,parts,staticNotes:'One authored skin per hero GLB. Modular foes are engine meshes (animation palette, no imported GLB). Triangle bounds are measured, not evidence of visual clearance.'};
if(process.argv[2]==='--json'){
  console.log(JSON.stringify({objects,rig:rig.map(({name,triangles})=>({name,triangles}))}));
}else if(process.argv[2]!=='--native'){
  for(const a of rig)console.log(a.name,a.geometry.length,a.vertices,a.triangles,'max',a.maxWeights,'total rig',a.registeredJoints,'uses',a.activeJoints.length);
  console.log(objects);process.exitCode=0;
}else native().catch(e=>{console.error(e);process.exitCode=1});
function tapGL({poseFloats,frameFloats}){
  const proto=WebGL2RenderingContext.prototype,caches=new WeakMap();
  const orig={shaderSource:proto.shaderSource,bufferData:proto.bufferData,bufferSubData:proto.bufferSubData};
  function get(gl){
    if(!caches.has(gl))caches.set(gl,{pending:null,meshes:new Map()});
    return caches.get(gl);
  }
  const acquire=()=>document.querySelector('#game canvas')?.getContext('webgl2');
  const stored={counter:0};
  proto.shaderSource=function(shader,source){
    if(source.includes('out vec4 wp;')&&source.includes('world=(joint*vec4(world,1.0)).xyz'))get(this).vertex=source;
    return orig.shaderSource.apply(this,arguments);
  };
  proto.bufferSubData=function(target,offset,data){
    if(target===this.UNIFORM_BUFFER&&offset===0&&data instanceof Float32Array){
      if(data.length===poseFloats){
        const q=get(this);q.pose=data.slice();q.frame=(q.frame||0)+1;
      }else if(data.length===frameFloats)get(this).uniforms=data.slice();
    }
    return orig.bufferSubData.apply(this,arguments);
  };
  proto.bufferData=function(target,data,usage){
    if(usage===this.STATIC_DRAW){
      if(target===this.ARRAY_BUFFER&&data instanceof Float32Array&&data.length%16===0){
        const q=get(this);
        q.pending=data[3]>0&&data[3]<256?{id:Math.floor(data[3]/32),v:data.slice()}:null;
      }else if(target===this.ELEMENT_ARRAY_BUFFER&&data instanceof Uint32Array){
        const q=get(this);
        if(q.pending){q.meshes.set(q.pending.id,{...q.pending,i:data.slice()});q.pending=null}
      }
    }
    return orig.bufferData.apply(this,arguments);
  };

  // Read before yielding the draw; the game deliberately doesn't preserve
  // its drawing buffer after composition.
  Object.defineProperty(window,'__geometryBeauty',{value:async()=>{
    const canvas=document.querySelector('#game canvas');
    const png=await new Promise(cb=>canvas.toBlob(cb,'image/png'));
    if(!png)throw Error('No direct native PNG');
    const bmp=await createImageBitmap(png),tiny=document.createElement('canvas');
    tiny.width=64;tiny.height=36;
    const c=tiny.getContext('2d');c.drawImage(bmp,0,0,64,36);bmp.close();
    const pixels=c.getImageData(0,0,64,36).data;
    let sum=0,dark=0,peak=0;
    for(let i=0;i<pixels.length;i+=4){
      const v=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
      sum+=v;dark+=v<5;peak=Math.max(peak,v)
    }
    const signal={mean:sum/(64*36),dark:dark/(64*36),peak};
    if(signal.mean<5||signal.peak<30||signal.dark>.995)throw Error('Blank direct native PNG: '+JSON.stringify(signal));
    const data=await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(png)});
    return {data,signal};
  }});
  // A separate context has no impact on the recorded game's render state.
  Object.defineProperty(window,'__geometryWitness',{value:({ids,saveStatic})=>{
    const main=acquire(),q=caches.get(main);
    if(!q?.vertex||!q?.pose||!q?.uniforms)throw Error('No real stock WebGL2 surface/palette captured');
    const encode=a=>{
      const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),chunks=[];
      for(let i=0;i<bytes.length;i+=16384)chunks.push(String.fromCharCode(...bytes.subarray(i,i+16384)));
      return btoa(chunks.join(''));
    };
    if(!stored.gl){
      const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;
      const gl=stored.gl=canvas.getContext('webgl2',{antialias:false,depth:false});
      if(!gl)throw Error('No TF validation context');
      const compile=(kind,source)=>{
        const s=gl.createShader(kind);orig.shaderSource.call(gl,s,source);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
        return s
      };
      const v=compile(gl.VERTEX_SHADER,q.vertex),f=compile(gl.FRAGMENT_SHADER,
        '#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(1.0);}');
      const p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);
      gl.transformFeedbackVaryings(p,['wp','nm'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      gl.deleteShader(v);gl.deleteShader(f);gl.useProgram(p);
      for(const [name,slot] of [['Frame',0],['Pose',1]]){
        const b=gl.getUniformBlockIndex(p,name);
        if(b===gl.INVALID_INDEX)throw Error('Lost UBO '+name);
        gl.uniformBlockBinding(p,b,slot)
      }
      stored.vao=gl.createVertexArray();
      stored.in=gl.createBuffer();stored.out=gl.createBuffer();
      stored.ubo=[gl.createBuffer(),gl.createBuffer()];stored.tf=gl.createTransformFeedback();
    }
    const gl=stored.gl;
    for(const [k,v] of [q.uniforms,q.pose].entries()){
      gl.bindBuffer(gl.UNIFORM_BUFFER,stored.ubo[k]);orig.bufferData.call(gl,gl.UNIFORM_BUFFER,v,gl.DYNAMIC_DRAW);
      gl.bindBufferBase(gl.UNIFORM_BUFFER,k,stored.ubo[k])
    }
    gl.bindVertexArray(stored.vao);gl.bindBuffer(gl.ARRAY_BUFFER,stored.in);
    for(let k=0;k<4;k++){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,64,k*16)}
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,stored.tf);
    gl.enable(gl.RASTERIZER_DISCARD);
    const models=ids.map(id=>{
      const mesh=q.meshes.get(id);if(!mesh)throw Error('No stock fighter buffer for '+id);
      const n=mesh.v.length/16,dst=new Float32Array(n*8);
      orig.bufferData.call(gl,gl.ARRAY_BUFFER,mesh.v,gl.STREAM_DRAW);
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,stored.out);
      orig.bufferData.call(gl,gl.TRANSFORM_FEEDBACK_BUFFER,dst.byteLength,gl.STREAM_READ);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,stored.out);
      gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,n);gl.endTransformFeedback();
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,dst);
      const error=gl.getError();if(error)throw Error('Transform feedback GL error '+error);
      if(!dst.every(Number.isFinite)||!dst.some(n=>n!==0))throw Error('Empty or invalid positions');
      return {id,posed:encode(dst),vars:saveStatic.includes(id)?encode(mesh.v):'',indices:saveStatic.includes(id)?encode(mesh.i):''}
    });
    gl.disable(gl.RASTERIZER_DISCARD);
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    return {vertex:q.vertex,pose:encode(q.pose),uniform:encode(q.uniforms),frame:q.frame,models,
      backend:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}
  }});
}
async function native(){
  const dir=path.resolve(process.argv[3]||'evidence/local/geometry-'+Date.now());
  fs.mkdirSync(path.dirname(dir),{recursive:true});fs.mkdirSync(dir);
  const entry=process.argv[4]||'Legue-Of-Sm.html',digest=sha(fs.readFileSync(entry)),{launch,file}=require('./browser.cjs');
  const right=process.env.GEOMETRY_RIGHT==='1',browser=await launch();
  const sample=process.env.RPG_PROBES==='1';
  const report={...header,sourceHTML:digest,clock:sample?'60 Hz simulation with selected draws, unsuitable for timing':'rendered fixed 60Hz, no same-tick redraw',errors:[],paths:[]};
  const save=(name,base64)=>{
    const b=Buffer.from(base64,'base64');fs.writeFileSync(path.join(dir,name),b);return sha(b)
  };
  const vertexHash=sha(shader('surface',false).vert);
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},offline:true});
    await page.addInitScript(tapGL,{poseFloats:BONE_COUNT*16,frameFloats:UNIFORM_FLOATS});
    // Only the audit context may skip presentation. Keep CPU animation, camera,
    // all uploads and simulation live. Transform feedback runs on sampled frames.
    if(sample)await page.addInitScript(()=>{
      const gl=WebGL2RenderingContext.prototype;
      for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','blitFramebuffer','clear']){
        const draw=gl[name];gl[name]=function(...args){if(!window.skipPresentation)return draw.apply(this,args)};
      }
    });
    page.on('pageerror',err=>report.errors.push(String(err)));
    page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
    page.on('request',q=>{if(/^https?:/i.test(q.url()))report.errors.push('external request')});
    const start=async(study=false)=>{
      await page.goto(file(entry)+'?capture=1&quality=High'+(study?'&study=character':''));
      await page.waitForFunction(()=>window.Legue?.step);
      await page.evaluate(()=>document.fonts.ready)
    };
    const step=(n=1,take=false)=>page.evaluate(async ([n,take])=>{
      for(let i=0;i<n;i++){window.skipPresentation=i<n-1;Legue.step(1/60)}
      return {s:Legue.snapshot(),beauty:take?await window.__geometryBeauty():null};
    },[n,take]);
    const staticDone=new Set(),keyOf=a=>a.kind+'-'+a.id;
    async function witness(name,frame,beauty){
      const s=await page.evaluate(()=>Legue.snapshot()),live=[s.combat.hero,...(s.mode==='battle'?s.combat.enemies:[])].filter(a=>a.dissolve<.999);
      assert.equal(s.renderer.backend,'WebGL 2');assert.equal(s.renderer.quality,'High');assert.ok(s.renderer.complete);
      assert.ok(!s.renderer.errors.length);
      const spec={ids:live.map(a=>a.id),saveStatic:live.filter(a=>!staticDone.has(keyOf(a))).map(a=>a.id)};
      assert.ok(beauty?.signal.mean>=5,'witness needs same-draw image');
      const shapes=await page.evaluate(spec=>window.__geometryWitness(spec),spec);
      assert.equal(sha(shapes.vertex),vertexHash,'vertex program differs from checked source');
      assert.equal(shapes.frame,s.renderer.frames,'pose buffer is not from the captured render');
      const row={name,frame,s,backend:shapes.backend,actors:[],assets:{
        beauty:save(name+'-native.png',beauty.data),signal:beauty.signal,pose:save(name+'-pose.bin',shapes.pose),
        uniform:save(name+'-frame.bin',shapes.uniform),vertexHash}};
      for(const m of shapes.models){
        const actor=live.find(a=>a.id===m.id),stat=baked(actor.kind,actor.id);
        assert.equal(Buffer.from(m.posed,'base64').length,stat.n*8*4);
        const prefix='model-'+keyOf(actor);
        if(!staticDone.has(keyOf(actor))){
          const bytes=Buffer.from(m.vars,'base64'),raw=sourceV.get(stat.name);
          assert.equal(bytes.length,raw.byteLength,'unaligned GPU upload for '+stat.name);
          const liveHash=save(prefix+'-interleaved.bin',m.vars);
          let count=0,maxDelta=0;
          if(liveHash!==stat.hashV)for(let j=0;j<raw.length;j++){
            const a=raw[j],b=bytes.readFloatLE(j*4);if(a===b)continue;
            const k=j%16,d=Math.abs(a-b);
            assert.ok([0,1,2,4,5,6,8,9,10,11,12,13].includes(k)&&d<=Math.max(1e-12,2e-7*Math.max(Math.abs(a),Math.abs(b))),
              'unexpected stock VBO delta '+stat.name+' vertex '+Math.floor(j/16)+' field '+k+' '+a+' → '+b);
            count++;maxDelta=Math.max(maxDelta,d);
          }
          stat.upload={liveHash,count,maxDelta};
          assert.equal(save(prefix+'-indices.bin',m.indices),stat.hashI,'actual EBO differs for '+stat.name);
          staticDone.add(keyOf(actor))
        }
        row.actors.push({id:m.id,kind:actor.kind,n:stat.n,t:stat.t,key:stat.name,indices:prefix+'-indices.bin',source:prefix+'-interleaved.bin',sha:save(name+'-actor-'+m.id+'-tf.bin',m.posed)})
      }
      report.paths.push(row);console.log('NATIVE',name,frame,s.mode,s.combat.hero.move,s.combat.wave,shapes.backend);
      fs.writeFileSync(path.join(dir,'partial.json'),JSON.stringify(report,null,1));
    }
    if(sample&&!right){
      await start();await page.keyboard.press('Escape');await step(22);
      await page.locator('#lobby [data-act="showcase"]').click();await step(45);
      const photo=async(name,dx,dy,zoom)=>{
        const x=dx>0?225:862;
        await page.mouse.move(x,375);await page.mouse.down();
        await page.mouse.move(x+dx,375+dy,{steps:6});await page.mouse.up();
        if(zoom){await page.mouse.wheel(0,zoom);await page.waitForTimeout(90)}
        const view=await step(1,true);await witness(name,view.s.renderer.frames,view.beauty);
      };
      await photo('front',112,0,-370);
      await photo('back',841,35,370);
      await start();
    }
    if(!right&&!sample){
      await start(true);
      for(const [n,k] of [['study-cowl',275],['study-gaze',471],['study-stance',640]]){
        const pull=await step(k-(report.paths.at(-1)?.frame||0),true);await witness(n,k,pull.beauty)
      }
    }
    await start();await page.keyboard.press('Escape');await step(22);
    await page.locator('#lobby [data-act="battle"]').click();
    let s=await page.evaluate(()=>Legue.snapshot());
    for(let i=0;i<80&&s.entry>0;i++)s=(await step()).s;
    assert.equal(s.entry,0);assert.equal(s.mode,'battle');
    const initial=s.renderer.frames,
      picks=right?{688:'r-mirror'}:{0:'ready',41:'two-hit',66:'w-lift',690:'r-cast',993:'guard',1225:'oni'},
      flow=[];
    for(let f=0;f<(right?689:1523);){
      if(f%45===0)await page.keyboard.press(['q','w','e','r'][(f/45)%4]);
      if(f===0)await page.keyboard.down('j');
      if(right&&f===682)await page.keyboard.down('ArrowRight');
      if(right&&f===683)await page.keyboard.up('ArrowRight');
      const to=Math.min(right?689:1523,45*(Math.floor(f/45)+1),
        ...[...(right?[682,683]:[]),...Object.keys(picks).map(n=>+n+1)].filter(n=>n>f));
      const chunk=await page.evaluate(async ([from,to,take])=>{
        const rows=[];let state;
        for(let f=from;f<to;f++){
          window.skipPresentation=!take||f!==to-1;Legue.step(1/60);state=Legue.snapshot();
          const {hero,enemies,time,combo,rage,cooldowns,wave,hitstop}=state.combat;
          rows.push([f,time,wave,hero.move,hero.phase,hero.hp,hero.x,hero.y,hero.z,combo,rage,
            cooldowns,hitstop,...enemies.map(e=>[e.hp,e.x,e.y,e.z])])
        }
        // Arm export on exactly the selected render, not a follow-up
        // clock step or a screenshot after the compositor has cleared it.
        return {state,rows,beauty:take?await window.__geometryBeauty():null};
      },[f,to,!!picks[to-1]]);
      flow.push(...chunk.rows);s=chunk.state;assert.equal(s.renderer.frames,initial+to);
      if(picks[to-1])await witness(picks[to-1],to-1,chunk.beauty);
      f=to;
    }
    await page.keyboard.up('j');
    if(!right)assert.equal(s.mode,'victory');
    report.duel={frames:flow.length,HP:s.combat.hero.hp,sha:sha(JSON.stringify(flow)),earned:(await page.evaluate(()=>Legue.cues.filter(x=>x.event.type==='ultimate'))).length};
    assert.deepEqual(report.errors,[]);
    assert.equal(report.duel.earned,right?1:2);
    assert.equal(report.duel.sha,right?'902f382b9eb06860cc86daab1448b818ac6d2bef04fc8d7223a08a6e57a1354e':'bddf275db9e0420b4827cecfc6bf378ac436efdd90c5380c64fd956b19c7f713');
    assert.equal(sha(fs.readFileSync(entry)),digest);
    report.passed=true;fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,1));
    console.log('GEOMETRY_WITNESS',report.duel,'files',dir)
  }finally{await browser.close()}
}
