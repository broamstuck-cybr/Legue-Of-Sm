import test from 'node:test';
import assert from 'node:assert/strict';
import {Controls} from '../src/controls.js';

// The browser route checks trusted hit testing and capture. This small model
// exercises paths that are difficult to trigger together in one headless run.
function fixture(){
  const captors=new Set(),actions=[],host=new EventTarget(),scope=new EventTarget();
  host.tagName='CANVAS';
  host.hasPointerCapture=id=>captors.has(id);
  host.setPointerCapture=id=>captors.add(id);
  host.releasePointerCapture=id=>captors.delete(id);
  const app={mode:'battle',prefs:{layout:'classic',audio:false},
    ui:{endMove(){}},combat:{clearInput(){}},action(...params){actions.push(params)}};
  const previous=globalThis.window;
  let controls;
  try{globalThis.window=scope;controls=new Controls(host,app)}
  finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous}
  const emit=(type,overrides={},target=host)=>target.dispatchEvent(Object.assign(new Event(type),
    {button:0,buttons:1,isPrimary:true,pointerId:1,pointerType:'mouse'},overrides));
  return {host,scope,actions,app,controls,emit};
}
test('only primary mouse on the battle canvas taps or holds an attack',()=>{
  const {emit,host,controls,app,actions}=fixture();
  for(const pointer of [{button:2},{button:1},{pointerType:'touch'},{pointerType:'pen'},{isPrimary:false}])
    emit('pointerdown',pointer);
  host.tagName='DIV';emit('pointerdown');host.tagName='CANVAS';
  app.mode='photo';emit('pointerdown');emit('pointerup');app.mode='battle';
  assert.equal(actions.length,0);
  assert.equal(controls.vector().attack,false);
  emit('pointerdown');emit('pointerdown');
  assert.equal(controls.vector().attack,true);
  assert.deepEqual(actions,[['input','attack']]);
  emit('pointerup');
  assert.equal(controls.vector().attack,false);
});
test('mouse cancellation retires only its contact, including release of a button chord',()=>{
  const {emit,scope,host,controls}=fixture();
  const cases=[()=>emit('pointercancel'),()=>emit('lostpointercapture'),()=>emit('blur',{},scope),
    ()=>emit('pointermove',{buttons:2}),()=>emit('mouseup',{buttons:2},scope)];
  for(const release of cases){
    emit('pointerdown');
    emit('pointerup',{pointerId:2,pointerType:'touch'});
    emit('mouseup',{sourceCapabilities:{firesTouchEvents:true}},scope);
    assert.equal(controls.vector().attack,true);
    controls.hold=true;controls.keys.add('KeyJ');
    release();
    assert.equal(host.hasPointerCapture(1),false);
    assert.equal(controls.vector().attack,true);
    controls.keys.delete('KeyJ');assert.equal(controls.vector().attack,true);
    controls.hold=false;assert.equal(controls.vector().attack,false);
  }
});
test('switching modes cancels primary capture and clears the movement pad',()=>{
  const {emit,controls,host}=fixture();
  emit('pointerdown');controls.pad={x:.4,z:-.6};controls.hold=true;
  controls.clear();
  assert.equal(host.hasPointerCapture(1),false);
  assert.deepEqual(controls.vector(),{x:0,z:0,attack:false});
});
