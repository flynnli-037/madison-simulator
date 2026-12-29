// node tests/bags-walk.mjs
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {Terrace} from '../src/terrace.js';
import {Street} from '../src/street.js';
import {BOARD,BAGS_SPOT,COURT} from '../src/bags-sim.js';
import {BagsCourt} from '../src/bags-court.js';
import {BagsView} from '../src/bags-view.js';

const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const h=load('height');
const world=new Campus(JSON.parse(load('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1.64,.06,3500);
const sun=new T.Vector3(.654,.602,.458),light={solid:new T.ShaderMaterial(),sun,
  u:{sunVP:{value:new T.Matrix4()},shadows:{value:new T.DepthTexture(32,32)}}};
const streets=new T.Scene();
new Terrace(streets,world,light);new Street(streets,world,light);
const game={world,camera,scene,light},court=game.bagsCourt=new BagsCourt(game);
function look(x,z,away=false){
  camera.position.set(x,COURT.y+1.62,z);
  const p=new T.Vector3(COURT.x+.6,COURT.y+.16,COURT.z+.06);
  camera.lookAt(away?camera.position.clone().multiplyScalar(2).sub(p):p);
  camera.updateMatrixWorld(true);court.update()
}
const clear=()=>assert(!court.group&&!scene.children.length,'inactive kit is still in scene');
look(COURT.x+84,COURT.z);clear();
// Avoid building when first landing on the upper terrace. A long photo
// lens can resolve the targets from the same distance.
look(41.15,30.75);clear();
camera.zoom=3;camera.updateProjectionMatrix();
look(41.15,30.75);assert(court.group);
look(COURT.x+96,COURT.z);clear();
camera.zoom=1;camera.updateProjectionMatrix();
look(COURT.x+18,COURT.z,true);clear();
look(BAGS_SPOT.x,BAGS_SPOT.z);
const {group}=court;
assert.equal(scene.children[0],group);
assert.equal(group.children.length,3);
group.updateMatrixWorld(true);
const [wood,bags,shadow]=group.children;
let triangles=0,bytes=0,disposed=0,shared=0;
light.u.shadows.value.addEventListener('dispose',()=>shared++);
for(const mesh of group.children){
  const {geometry:g,material:m,layers,count,instanceMatrix}=mesh;
  assert(mesh.isInstancedMesh&&count===2);
  mesh.addEventListener('dispose',()=>disposed++);
  assert.equal(layers.mask,1,'display submitted to the world shadow pass');
  assert.equal(m.uniforms.campusDepth,light.u.shadows);
  assert.equal(m.uniforms.courtVP,light.u.sunVP);
  assert.equal(m.defines.WALK_UP,1);
  g.addEventListener('dispose',()=>disposed++);m.addEventListener('dispose',()=>disposed++);
  triangles+=count*g.index.count/3;
  for(const a of [...Object.values(g.attributes),g.index,instanceMatrix].filter(Boolean)){
    bytes+=a.array.byteLength;
    assert(a.array.every(Number.isFinite))
  }
}
assert(triangles<7000&&bytes<100000);
assert(shadow.material.transparent&&!shadow.material.depthWrite);
const pt=new T.Vector3(),ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
ray.ray.direction.applyQuaternion(group.quaternion);
const {width,length,sin,cos,hole,radius,front}=BOARD;
const toWorld=(x,y,z)=>pt.set(x,y,z).applyMatrix4(group.matrixWorld);
const pose=new T.Matrix4(),test=new T.Matrix4();
for(let end=0;end<2;end++){
  wood.getMatrixAt(end,pose);
  for(const mesh of [bags,shadow]){
    mesh.getMatrixAt(end,test);
    assert(pose.equals(test))
  }
  assert(Math.abs(pose.elements[14]-end*BOARD.gap)<1e-6);
  assert.equal(pose.elements[0],end?-1:1);
  function height(x,p){
    ray.ray.origin.set(x,1,-p*cos).applyMatrix4(pose).applyMatrix4(group.matrixWorld);
    const hit=ray.intersectObject(wood)[0];
    return hit&&1-hit.distance
  }
  assert.equal(height(0,hole),undefined);
  assert.equal(height(radius-.004,hole),undefined);
  assert(height(radius+.005,hole)>.25);
  assert(Math.abs(height(.195,.006)-front)<.002);
  // Confirm the arrival clears even the nearer pair of rails.
  pt.set(BAGS_SPOT.x,world.floor(BAGS_SPOT.x,BAGS_SPOT.z),BAGS_SPOT.z);
  group.worldToLocal(pt).applyMatrix4(test.copy(pose).invert());
  assert(Math.abs(pt.x)>width/2+.219||pt.z>.219)
}

// Use the same two-metre triangles as the lawn surface. Test both pairs
// of legs and the front rails against the rendered ground, including the
// small difference between the analytic player floor and the actual sod.
function heightAt(x,z){
  const l=2*Math.floor(x/2),n=2*Math.floor(z/2);
  const u=.5*(x-l),v=.5*(z-n),d=1-u-v;
  const ne=world.altitude(l+2,n),sw=world.altitude(l,n+2);
  return d>=0?d*world.altitude(l,n)+u*ne+v*sw:
    (1-v)*ne+(1-u)*sw-d*world.altitude(l+2,n+2)
}
const v=wood.geometry.attributes.position;
let supports=0,gap=0;
for(let j=0;j<2;j++){
  wood.getMatrixAt(j,pose);
  for(let i=0;i<v.count;i++){
    pt.fromBufferAttribute(v,i);
    assert(pt.y>-.005);
    if(pt.y>.004)continue;
    pt.applyMatrix4(pose).applyMatrix4(group.matrixWorld);
    const above=pt.y-heightAt(pt.x,pt.z);
    gap=Math.max(gap,Math.abs(above));
    assert(above>-.015&&above<.004,'frame separated from lawn '+above);
    supports++
  }
}
assert(supports>=32);
for(const summer of [true,false]){
  world.setPiers(summer);
  for(let x=-.42;x<=.42;x+=.056)for(let z=-1.4;z<=BOARD.gap+1.4;z+=.073){
    toWorld(x,0,z);
    assert(Math.abs(world.floor(pt.x,pt.z)-pt.y)<.065);
    assert(!world.collide(pt.x,pt.z,.285),'board obstructs the walk-up')
  }
}
const a=bags.geometry.attributes;
for(let j=0;j<4;j++){
  let bottom=1,high=-1;
  for(let i=j*a.position.count/4;i<(j+1)*a.position.count/4;i++){
    pt.fromBufferAttribute(a.position,i);
    const p=(pt.y-front)*sin-pt.z*cos,y=(pt.y-front)*cos+pt.z*sin;
    assert(Math.abs(pt.x)<width/2&&p>0&&p<length&&Math.hypot(pt.x,p-hole)>radius);
    assert.equal(a.courtPart.getX(i),j%2);
    bottom=Math.min(bottom,y);high=Math.max(high,y)
  }
  assert(bottom>-.0006&&bottom<.0001&&high>.035&&high<.045,'bag lacks contact with plywood')
}
sun.set(-.864,.276,.421);
look(COURT.x+7,COURT.z);
assert.equal(court.group,group);
assert.equal(court.u.warm.value,1);
assert.equal(court.u.sun.value,sun);

// A concurrent update or resize must never bake the idle board into the plate.
let frames=0;
const noop=()=>{};
Object.assign(game,{
  renderer:{getSize:r=>r.set(100,100),setSize:noop,setRenderTarget:noop,copyFramebufferToTexture:noop},
  landscape:{view:{render:noop}},weather:{reflect:noop},
  optics:{temporal:{reset:noop},rays:{reset:noop},render:()=>{court.update();clear();frames++}}
});
globalThis.devicePixelRatio=1;
const live=new BagsView(game);
assert(live.kit.u.sun.value.clone().applyQuaternion(group.quaternion).distanceTo(sun)<1e-6);
assert(live.kit.u.courtVP.value.equals(group.matrixWorld));
clear();assert.equal(disposed,9);
for(const w of [672,390]){
  globalThis.innerWidth=w;globalThis.innerHeight=760;
  live.resize({getBoundingClientRect:()=>({bottom:95})},{getBoundingClientRect:()=>({top:650})})
}
assert.equal(frames,2);
live.dispose();court.update();assert(court.group);
game.interior={};court.update();clear();
game.interior=null;
look(COURT.x+9,COURT.z);assert(court.group);
look(COURT.x+88,COURT.z);clear();
court.clear();assert.equal(shared,0);
console.log('Walk-up, contacts, backdrop exclusion, daylight, cleanup passed',{triangles,bytes,supports,gap})
