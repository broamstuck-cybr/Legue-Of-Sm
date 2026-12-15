import {opponentSlots} from './combat.js';
import {STRIDE} from './mesh.js';

const yieldTask=()=>new Promise(done=>setTimeout(done,0));

// Spend only the existing material-worker wait on CPU models. Yield the
// event loop before each build and let a completed atlas win even if a
// background tab has suspended timers. No uploads, actors or clocks here.
export async function primeOpponents(maps,figures,nextTask=yieldTask){
  let loading=true;
  async function prepare(){
    for(const [kind,id] of opponentSlots()){
      await nextTask();
      if(!loading)break;
      figures.get(kind,id);
      if(figures.compact)break;
    }
    return maps;
  }
  try{return await Promise.race([maps,prepare()])}
  finally{loading=false}
}

// Build the heavier reserves only after a compact player starts a battle.
// Nothing waits on this worker. If it fails, times out or loses the race,
// the existing Fighters.get path still supplies the original geometry.
const sourceText=typeof RESERVE_WORKER==='undefined'?'':RESERVE_WORKER;
export function queueReinforcements(figures,source=sourceText){
  if(!source)return;
  const work=new Map();
  for(const [kind,id] of opponentSlots()){
    const name=kind+':'+id;
    if(kind!=='fiend'&&!figures.models.has(name))work.set(name,[kind,id]);
  }
  if(!work.size)return;
  let worker,url,timer;
  function finish(){
    clearTimeout(timer);
    worker?.terminate();worker=null;
    if(url)URL.revokeObjectURL(url);
    url=null;
  }
  try{
    url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    worker=new Worker(url);
    worker.onmessage=({data})=>{
      if(!worker)return;
      const {name,vertices,indices}=data||{};
      if(!work.delete(name)||!(vertices instanceof Float32Array)||!vertices.length||vertices.length%STRIDE||
        !(indices instanceof Uint32Array)||!indices.length||indices.length%3)return finish();
      figures.retain(name,vertices,indices);
      if(!work.size)finish();
    };
    worker.onmessageerror=finish;
    worker.onerror=event=>{event.preventDefault();finish()};
    timer=setTimeout(finish,10000);
    worker.postMessage([...work.values()]);
    return finish;
  }catch{finish()}
}
