// Walk the stairs behind Well Red and compare the actual model to the
// terrain, foot height, rail collisions and the adjoining mapped routes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus,RAD} from '../src/geo.js';
import {Player} from '../src/player.js';
import {Guide} from '../src/guide.js';
import {meetingPoint} from '../src/room-meet.js';
import {Batch} from '../src/mesh.js';
import {alumniSteps} from '../src/terrace-steps.js';

const hook=registerHooks({load(url,context,next){
  if(url.endsWith('.css'))return {format:'module',source:'',shortCircuit:true};
  return next(url,context)
}});
const {Atlas}=await import('../src/atlas.js');
hook.deregister();
const read=id=>gunzipSync(readFileSync(new URL('../public/world/'+id+'.gz',import.meta.url)));
const h=read('height');
const world=new Campus(JSON.parse(read('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2));
const atlas=Object.assign(Object.create(Atlas.prototype),{world});
const state={mode:'walk'},player=new Player(world,state,{step(){},ring(){}},()=>{});
const guide=new Guide(player,atlas);
const a=Math.atan2(2.61,2.49),c=Math.cos(a),s=Math.sin(a);
const xy=(u,v)=>[118.57+c*u-s*v,18.95+s*u+c*v];
const spot=([x,z],yaw=90+a/RAD)=>({x,z,yaw,pitch:-12,radius:.35});
const modes=['walk','bike','recumbent'];
const b=new Batch();
alumniSteps(b);
assert(b.idx.length/3<2000&&b.pos.every(Number.isFinite)&&b.ns.every(Number.isFinite));
const mesh=new T.Mesh(b.geometry(),new T.MeshBasicMaterial());
function surface([x,z]){
  const ray=new T.Raycaster(new T.Vector3(x,4,z),new T.Vector3(0,-1,0));
  const hit=ray.intersectObject(mesh)[0];
  assert(hit,'missing surface at '+[x,z]);
  return hit.point.y
}

let samples=0,trips=0,routes=0;
// Check the walkable lane all the way across, including the transverse
// fall at the top of the flight. No ridge of soil should cover a step.
for(const v of [-1.36,-.7,-.45,-.06,.32,.55,1.23]){
  let last,steps=0;
  for(let i=-14;i<=131;i++){
    const u=i*.035,p=xy(u,v),y=world.floor(...p),visible=surface(p);
    assert(visible>world.altitude(...p),'buried at '+[u,v]);
    assert(Math.abs(visible-y)<.014,'paving differs from walking surface at '+[u,v]);
    if(v>=-.7&&v<=.55)assert(!world.collide(...p,.34));
    if(y-last>.082)steps++;
    assert(last===undefined||Math.abs(y-last)<.138);
    samples++;
    last=y
  }
  assert.equal(steps,7);
  assert(Math.abs(world.floor(...xy(3.55,v))-2.13)<.03);
  assert(Math.abs(world.floor(...xy(.42,v))-1.2)<.03);
  for(const edge of [-.51,4.61]){
    const lip=world.floor(...xy(edge-.01,v))-world.floor(...xy(edge+.01,v));
    assert(Math.abs(lip)<.023,'gap at apron '+[edge,v])
  }
}
// Railings must support the feet at the same height as the geometry.
// A bicycle cannot go through one. A jumper above it is clear.
for(const v of [-1.14,1.02])for(let j=0;j<=91;j++){
  const p=xy(.31+j*.0377,v),cap=surface(p),floor=world.floor(...p);
  assert(cap-floor>.89&&cap-floor<1.1);
  assert.equal(world.collide(...p,.05),'railing');
  assert.equal(world.collide(...p,.33),'railing');
  assert(!world.collide(...p,.05,cap+.12));
  assert(Math.abs(world.support(...p,.05,cap+.04)-cap)<.054);
  samples++
}
assert(Math.abs(world.floor(117.57,14.77)-1.043)<.002,'grade under Well Red');

const start=spot([115.6,15.6]);
for(const mode of modes){
  state.mode=mode;
  for(const sign of [-1,1])for(const v of [-.55,0,.45]){
    const u=sign>0?-1:5;
    const home=spot(xy(u,v),sign>0?90+a/RAD:270+a/RAD);
    player.relocate(home);
    player.keys.add('KeyW');
    let old=state.foot,eye=player.eye,steps=0,d=0;
    for(let i=0;i<510&&d<6;i++){
      d+=player.tick(1/90);
      if(Math.abs(state.foot-old)>.08)steps++;
      assert(Math.abs(player.eye-eye)<.052);
      assert.equal(state.foot,world.floor(state.x,state.z));
      old=state.foot;eye=player.eye
    }
    player.stop();
    assert.equal(steps,7);
    assert(d>=6,mode+' stuck on landing');
    trips++
  }

  // Both turns on the upper brick path from a tread. From the plaza
  // the route planner may cut across the planting beds beside the rails.
  const mid=spot(xy(1.08,-.06));
  const links=[[start,spot([121.9,22.4])],[mid,spot([120.6,24.1])],[mid,spot([124.6,20.2])]];
  for(const [a,b] of links)for(const [from,to] of [[a,b],[b,a]]){
    player.relocate(from);state.target=to;
    const route=atlas.routeTo(to,state);
    assert(route.distance<15,'unexpected detour '+route.distance);
    assert(guide.start());
    let crossed=false;
    for(let i=0;i<640&&guide.active;i++){
      guide.tick(.043);
      if(i%9===0)atlas.follow(state);
      if(Math.hypot(state.x-120.19,state.z-20.65)<.76)crossed=true
    }
    assert.equal(guide.reason,'arrived',mode+' failed en route to '+[to.x,to.z]);
    assert(crossed,'missed the steps');
    routes++
  }
  const host=spot(xy(2.2,0));
  const guest=meetingPoint(world,state,{...host,mode,y:world.floor(host.x,host.z)});
  assert(guest&&!world.collide(guest.x,guest.z,.33)&&guest.foot===world.floor(guest.x,guest.z))
}
console.log({samples,trips,routes,triangles:b.idx.length/3});
