import {opponentSlots} from './combat.js';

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
    }
    return maps;
  }
  try{return await Promise.race([maps,prepare()])}
  finally{loading=false}
}
