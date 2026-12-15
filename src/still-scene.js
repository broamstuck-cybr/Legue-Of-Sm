// Only non-interactive, still game scenes behind the three stop panels can
// retain their last presentation. No copies, readbacks or saved GPU buffers.
export const stopPanel=mode=>mode==='pause'||mode==='defeat'||mode==='victory';

export class StillScene {
  forget(){
    this.mode=null;
    this.target=null;
  }
  remember(mode,r){
    // WebGPU presentation was not verifiable with the same compositor.
    // Keep its established path; avoid relying on a retired swap-chain image.
    if(!stopPanel(mode)||r.lost||r.b?.type!=='WebGL 2'){this.forget();return}
    this.mode=mode;
    // The live reflection attachment (even the 2x2 fallback) is replaced on
    // every full graph, device or mirror change. Its identity is enough.
    this.target=r.reflection;
  }
  retained(mode,r){
    if(!this.target||this.mode!==mode||r.lost||!r.b||this.target!==r.reflection)return false;
    const d=r.dimensions();
    return d.key===r.sizeKey&&d.reflections===r.mirrorEnabled;
  }
}
