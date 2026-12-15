import test from 'node:test';
import assert from 'node:assert/strict';
import {axialDepth,M,V} from '../src/math.js';
import {Mesh,STRIDE} from '../src/mesh.js';
import {bakeFaceField,signedFace} from '../src/face-field.js';
import {sculptFace,poseFace,cornealCentre} from '../src/face.js';
import {Camera,focusPortrait} from '../src/camera.js';
import {entrance,trailer,YAW} from '../src/director.js';
import {pose} from '../src/pose.js';

test('1001: nested light contours preserve all other atlas channels',()=>{
  for(let y=-113;y<=115;y+=3.25)for(let x=-86;x<=86;x+=2.75){
    let prev=Infinity;
    for(let channel=0;channel<4;channel++){
      const d=signedFace(x,y,channel);
      assert.ok(Number.isFinite(d)&&d<=prev+1e-7,'reversed moving light at '+[x,y,channel]);
      prev=d;
    }
  }
  assert.ok(signedFace(10,-41,2)>0&&signedFace(10,-10,2)<0,'lost nose bridge turn');
  for(const n of [32,64,512,1024]){
    const k=4*n*n,start=6*k,data=new Uint8Array(k*7).fill(11);
    bakeFaceField(n,data);
    assert.ok(data.subarray(0,start).every(c=>c===11),'other material changed');
    assert.ok(data.subarray(start+k/2).every(c=>c===11),'outside face chart');
    const side=n/2;
    for(let j=0;j<side;j+=Math.max(1,n>>5)){
      const row=start+j*n*4;
      assert.ok(data.subarray(row+4*side,row+4*n).every(c=>c===11));
      for(let i=0;i<side;i+=Math.max(1,n>>5)){
        const x=216*((i+.5)/side-.5),y=248*((j+.5)/side-.5);
        for(let c=0;c<4;c++){
          const expected=Math.max(0,Math.min(255,255*(.5+signedFace(x,y,c)/128)));
          assert.ok(Math.abs(data[row+4*i+c]-expected)<2.2,'distance encoding drift');
        }
      }
    }
  }
});

test('1001: two outward-facing continuous almond shells, no collapsed corner triangles',()=>{
  const g=new Mesh('portrait');g.bone=3;sculptFace(g,'hero');
  const p=i=>V().fromArray(g.v,i*STRIDE);
  const normal=i=>V().fromArray(g.v,i*STRIDE+4);
  let left=0,right=0;
  for(let j=0;j<g.i.length;j+=3){
    const index=g.i[j];
    if(g.v[index*STRIDE+7]!==33)continue;
    const [a,b,c]=[index,g.i[j+1],g.i[j+2]].map(p);
    const n=b.sub(a).cross(c.sub(a));
    assert.ok(n.dot(normal(index))>1e-14,'inverted or collapsed cornea');
    if(a.x<0)left++;else right++;
  }
  assert.ok(left>300&&left===right);
  const boss=new Mesh('scarlet');boss.bone=35;sculptFace(boss,'ronin');
  for(let i=7;i<boss.v.length;i+=STRIDE)assert.notEqual(boss.v[i],33);
});

test('1001: closed lash retains ink thickness without moving the eye corners',()=>{
  const g=new Mesh('lash');g.bone=3;sculptFace(g,'hero');
  for(const side of [-1,1]){
    const lens=side<0?20:21;
    const h={state:'idle',kind:'hero',cinematicTime:6.7};
    const close=poseFace(h,6.7,M())[lens-20];
    const at=close.elements[5];
    assert.ok(at>0&&at<.001,'aperture must close');
    const strip=[];
    for(let j=0;j<g.v.length;j+=STRIDE){
      if(g.v[j+3]!==lens||g.v[j+7]!==14||Math.abs(g.v[j]*side-.038)>.0015)continue;
      const p=V().fromArray(g.v,j).applyMatrix4(close);
      assert.ok(Math.abs(p.x-g.v[j])<1e-8);
      strip.push(p.y+g.v[j+15]*(1-at));
    }
    const thickness=Math.max(...strip)-Math.min(...strip);
    assert.ok(thickness>.0029&&thickness<.005,'missing or inflated closed lash');
  }
});

test('axial lens distance is invariant over a plane, including off-axis portraits',()=>{
  const eye=V(0,.4,3),aim=V(0,.4,0);
  assert.equal(axialDepth(eye,aim,V(2,.8,1)),2);
  assert.equal(axialDepth(eye,aim,V(-3,-2,1)),2);
  const cam={eye,aim,portrait:.66,stageFocus:3};
  focusPortrait(cam,V(2,.8,1));const fixed=cam.focus;
  for(let j=0;j<240;j++)focusPortrait(cam,V(2,.8,1));
  assert.equal(cam.focus,fixed);
  assert.ok(Math.abs(fixed-2.34)<1e-6);
});

test('gaze acquires both eyes before the half-smile, focal plane follows the acting head',()=>{
  const hero={kind:'hero',id:0,characterStudy:true,facing:1,scale:1,dissolve:0};
  let first,last,previous,started=false;
  for(let f=0;f<=744;f++){
    const t=f/60;
    entrance(hero,t);
    const cam=trailer(t,16/9,null,hero);
    const head=pose(hero,t,1/60,1,YAW)[3];
    poseFace(hero,t,head);
    const {eyeLine,cheek}=hero;
    assert.ok(Math.abs(eyeLine.x)<=2.85&&Math.abs(eyeLine.y)<=1.65);
    if(t<7.18||t>9.10)assert.equal(cheek,0);
    if(f===416)first=eyeLine.x;
    if(f===442)last=eyeLine.x;
    if(f===471)assert.equal(cheek,1);
    if(cam.shot!=='study gaze')continue;
    focusPortrait(cam,hero.eyes);
    const centre=cornealCentre(head);
    const axial=centre.sub(cam.eye).dot(cam.aim.clone().sub(cam.eye).normalize());
    assert.ok(Math.abs(cam.focus-axial)<1e-7);
    if(started)assert.ok(Math.abs(cam.focus-previous)<.016,'focus jump at '+t);
    previous=cam.focus;started=true;
  }
  assert.ok(first-last>2.6,'eyes do not acquire across the frame');
  assert.ok(started&&previous>1);
});

test('a settings panel opened at the exact end of a blend retains its complete lens',()=>{
  const camera=new Camera();
  const state={mode:'lobby',hero:{},aspect:16/9,reduced:true};
  camera.sample(0,{...state,showcase:true});camera.begin(.71);
  const halfway=camera.sample(.355,state);
  assert.ok(halfway.focus>0&&halfway.aperture>.18&&halfway.aperture<.48);
  const end=camera.sample(.355,state);
  const modal=camera.sample(1,{...state,mode:'settings'});
  const closed=camera.sample(0,state);
  assert.equal(end.aperture,.18);
  assert.equal(modal.focus,closed.focus);assert.equal(modal.aperture,closed.aperture);
  assert.ok(modal.eye.distanceTo(closed.eye)<1e-10);
});
