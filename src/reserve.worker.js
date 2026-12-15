import {model} from './character.js';

// The host sends just the missing non-hero slots. This bundle needs
// neither GPU resources nor a copy of the authored hero GLB payload.
self.onmessage=({data:slots})=>{
  for(const [kind,id] of slots){
    const {name,data:{vertices,indices}}=model(kind,id);
    self.postMessage({name,vertices,indices},[vertices.buffer,indices.buffer]);
  }
  self.close();
};
