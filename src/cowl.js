import {smooth, sin} from './math.js';

// The thumb grazes an actual fold, then the cuff falls back to the body.
// Keep the pull and the IK clock together: pause, replay, and scrubbing must
// all yield identical cloth, including the short elastic release.
export function brushWeight(t){
  if(!Number.isFinite(t)||t<=4.27||t>=4.96)return 0;
  return smooth(4.27,4.48,t)*(1-smooth(4.64,4.96,t));
}
export function cowlPull(t){
  if(!Number.isFinite(t)||t<=4.45||t>=4.91)return 0;
  const pull=smooth(4.45,4.613,t)*(1-smooth(4.651,4.795,t));
  return pull-(t>4.795?.063*sin((t-4.795)*Math.PI/.115)**2:0);
}
