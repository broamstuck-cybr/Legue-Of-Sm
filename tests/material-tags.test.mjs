import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shader} from '../src/shaders.js';
import {GLOW,ARC,MIST,EMBER,CINDER,DROP,SHADE,RIPPLE} from '../src/mesh.js';

// A constant w on a perspective-interpolated vec4 can arrive as 19.999998.
// Reject exact classification of raw tags on either backend, including
// material fallthrough that turns the lantern halo into an opaque rectangle.
for(const gpu of [false,true])for(const [pass,name] of [['particle','k'],['surface','kind']]){
  test((gpu?'WGSL':'GLSL')+' '+pass+' decodes discrete IDs before shading',()=>{
    const compiled=shader(pass,gpu),src=gpu?compiled.module:compiled.frag;
    const decl=gpu?'var '+name+':f32=':'float '+name+'=';
    assert.ok(src.includes(decl+'floor(nm.w+0.5);'));
    const tags=pass==='particle'?[GLOW,ARC,MIST,EMBER,CINDER,DROP,SHADE,RIPPLE]:[0,6,7,9,13,14,16,19,28,30,33];
    for(const id of tags)for(const eps of [-2,-1,0,1,2]){
      const input=Math.fround(id+eps*2**-23*Math.max(1,id));
      assert.equal(Math.floor(Math.fround(input+.5)),id);
    }
  })
}
