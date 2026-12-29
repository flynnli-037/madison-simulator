// Both levels of Progress Point on the shipped campus, without a renderer.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus,dist,RAD} from '../src/geo.js';
import {Player} from '../src/player.js';
import {Guide} from '../src/guide.js';
import {Drone} from '../src/drone.js';
import {PLACES} from '../src/places.js';
import {meetingPoint} from '../src/room-meet.js';
import {bridgeBlocked,bridgeDeck,bridgeExit,bridgeFloor} from '../src/park-bridge.js';
import {point,pointShrub,heading,level} from '../src/progress-point.js';
import {overlook} from '../src/progress-overlook.js';
import {Batch} from '../src/mesh.js';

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
const modes=['walk','bike','recumbent'];
const gap=(a,b)=>dist(a.x,a.z,b.x,b.z);
const upper=world.roads.find(r=>r[3]==='Alumni Way'&&r[4][0]===97);
const lower=world.roads.find(r=>r[4][0]===96.6&&r[4][1]===23.6);
assert(world.overhead.has(upper[4])&&!world.overhead.has(lower[4]));
assert(world.roadsGrid.get(99,24).includes(lower)&&!world.roadsGrid.get(99,24).includes(upper));

let samples=0;
function line(p,check){
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z;
    const n=Math.ceil(Math.hypot(dx,dz)/.047);
    for(let j=0;j<=n;j++,samples++)check(x+dx*j/n,z+dz*j/n)
  }
}
// Surveyed east/west path and curved seat wall. The old raster climbed
// over a metre up the deck before dropping back to the lawn here.
let last;
line([93,20.4,94.3,21.8,95,22.4,95.9,23.1,...lower[4],103.3,25.5,104.8,25.4,106.3,25.3],(x,z)=>{
  const y=world.floor(x,z);
  assert(y>=1.29&&y<=1.51&&(!last||Math.abs(y-last)<.005));
  assert(!world.collide(x,z,.33)&&!bridgeBlocked(x,z,.33,last??y),'blocked below at '+[x,z]);
  assert.equal(bridgeFloor(x,z,y,last),y);
  last=y
});
const wall=world.walls.find(([k,p])=>!k&&p[0]===72.2&&p[1]===17.2)[1];
line(wall.slice(wall.indexOf(93.7),wall.indexOf(107.4)+2),(x,z)=>{
  const y=world.floor(x,z);
  assert(y>1.25&&y<1.51,'raised seat wall at '+[x,z])
});
for(const offset of [-2.12,0,2.12]){
  let foot=4.28;
  for(let i=-38;i<=96;i++,samples++){
    const {x,z}=point(offset,i*.098);
    const ground=world.floor(x,z),next=bridgeFloor(x,z,ground,foot);
    assert(Math.abs(foot-next)<.055,'uneven approach at '+[x,z]);
    assert(!bridgeBlocked(x,z,.33,foot),'blocked above at '+[x,z]);
    if(i>0)assert.equal(next,4.4);
    foot=next
  }
}
const eye=point(0,5.75),under=point(0,9.47);
assert.equal(bridgeDeck(98.41,28.27),4.4);
assert(bridgeBlocked(eye.x,eye.z,.219,world.floor(eye.x,eye.z)));
assert(!bridgeBlocked(under.x,under.z,.219,world.floor(under.x,under.z)));
for(const u of [-2.67,-1.73,1.73,2.67]){
  const {x,z}=point(u,1.74),spot=pointShrub(x,z);
  assert(spot&&bridgeDeck(spot.x,spot.z)===null)
}
for(const [u,v] of [[2.8,4],[-2.8,4],[0,10]]){
  const {x,z}=point(u,v);
  assert(bridgeBlocked(x,z,.219,4.4))
}

// The same x,z can host visitors on both levels. Joining must preserve
// the host's floor, and the drone must clear the rail even from below.
for(const y of [world.floor(under.x,under.z),4.4]){
  const host={...under,y,mode:'walk',yaw:90};
  const guest=meetingPoint(world,state,host);
  assert(guest&&Math.abs(guest.foot-y)<.13,'wrong floor for guest');
  player.relocate({...host,foot:y,pitch:0});
  assert.equal(state.foot,y);
  const drone=new Drone(world,player);
  assert(drone.lowest(under.x,under.z)>level+1.06);
  drone.launch(true);
  assert(drone.y>=drone.roof(drone.x,drone.z)+2.39);
  drone.land()
}

// Walk and ride the approach to the actual lake railing. Leave through
// Alumni Way using the same route planner as the in-game guide.
let routes=0;
for(const mode of modes){
  state.mode=mode;
  player.relocate({...point(0,-3),yaw:heading/RAD,pitch:0});
  player.keys.add('KeyW');
  for(let i=0;i<180;i++)player.tick(.04,true);
  player.stop();
  assert.equal(state.foot,4.4);
  assert(gap(state,under)<.39,'failed to reach rail on '+mode);
  // From the east post, the guide turns a bike across the entrance.
  // A square corner here catches the wheel as it turns toward the pier.
  for(const [start,top,id] of [[under,true,'redgym'],[under,false,'redgym'],[point(2.22,.13),true,'mendota'],[point(2.12,-.255),false,'mendota']]){
    const foot=top?4.4:world.floor(start.x,start.z);
    player.relocate({...start,foot,yaw:heading/RAD,pitch:0});
    assert.equal(!!bridgeExit(state),top);
    state.target=PLACES.find(p=>p.id===id);
    atlas.routeTo(state.target,state);
    assert(guide.start(),'missing route '+mode);
    for(let i=0;i<4600&&guide.active;i++){
      guide.tick(.047);
      if(i%9===0)atlas.follow(state)
    }
    assert.equal(guide.reason,'arrived',mode+' failed to leave '+(top?'deck':'aisle')+' at '+[state.x,state.z]);
    routes++
  }
}

// The standing surface must agree with the top of the visible pavers.
// Use the real triangle soup, including the overhang above the walkway.
const b=new Batch();
overlook(b);
assert(b.idx.length/3<2500&&b.pos.every(Number.isFinite)&&b.ns.every(Number.isFinite));
const mesh=new T.Mesh(b.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide}));
for(const p of [eye,under,point(-1.35,3),point(1.64,8)]){
  const ray=new T.Raycaster(new T.Vector3(p.x,5,p.z),new T.Vector3(0,-1,0));
  const hits=ray.intersectObject(mesh);
  assert(hits.length&&Math.abs(hits[0].point.y-level)<.024,'missing paving');
  if(p===under)assert(hits.every(hit=>hit.point.y-world.floor(p.x,p.z)>2.45),'low clearance')
}
console.log({samples,routes,triangles:b.idx.length/3});
