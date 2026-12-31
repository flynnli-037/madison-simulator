// node tests/hilldale.mjs — University Avenue west of the campus survey, toward Hilldale.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus,bbox,closest} from '../src/geo.js';
import {crossingTreatment} from '../src/crossings.js';
import {oneWay} from '../src/oneway.js';
import {WorldStream} from '../src/stream.js';
import {districtSeed,openDistrict} from '../src/district-packets.js';
import {Drone} from '../src/drone.js';
import {limitHilldale,roomState} from '../src/hilldale.js';
import {sample,validSample} from '../src/room-wire.js';

const read=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const patch=JSON.parse(read('hilldale'));
const build=west=>{
  const h=read('height');
  return new Campus(JSON.parse(read('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2),null,west)
};
const before=build(null),world=build(patch);
const [west,north,east,south]=patch.bounds;

// The campus itself does not change.
assert.equal(before.west,undefined);
assert.equal(before.collide(-3500,186),'boundary');
for(const key of ['roads','areas','props'])
{
  const added=new Set(patch[key]);
  const list=world[key].filter(o=>!added.has(o));
  assert(list.length===before[key].length&&list.every((o,i)=>JSON.stringify(o)===JSON.stringify(before[key][i])),key+' keep their order')
}
for(let i=0;i<before.trees.length;i++)
  assert(world.trees[i][0]===before.trees[i][0]&&world.trees[i][1]===before.trees[i][1],'canopy seed '+i);

// Ground: one surface at the seam, also in the worker's copy, and no steps along the avenue.
for(let z=north;z<=south;z++)
  assert(Math.abs(world.altitude(east-.001,z)-world.survey(east,z))<.01,'seam at '+z);
const worker=openDistrict(structuredClone(districtSeed({...world,treesGrid:null})));
const avenue=world.roads.filter(r=>r[3]==='University Avenue'&&r[0]===1);
const onAvenue=x=>avenue.reduce((best,r)=>{const c=closest(r[4],x,205);return c.dist<best.dist?c:best},{dist:Infinity});
let last;
for(let x=-3400;x>=world.west.west;x--){
  const {z,dist}=onAvenue(x);
  assert(dist<20,'no avenue at '+x);
  assert(world.roadway(x,z),'no pavement at '+[x,z]);
  assert.equal(world.collide(x,z),null,'blocked avenue at '+[x,z]);
  const y=world.floor(x,z);
  assert(last===undefined||Math.abs(y-last)<.35,'step at '+[x,z]);
  assert.equal(worker.altitude(x,z),world.altitude(x,z));
  last=y
}

// Travel ends well before the data does, and only the corridor is open.
const {west:w,north:n,south:s}=world.west;
for(const [x,z] of [[w-1,190],[-3700,n-1],[-3700,s+1],[-3480,n-20],[-3480,s+20]])
  assert.equal(world.collide(x,z,.3),'boundary','open at '+[x,z]);
assert(w-west>=100&&n-north>=80&&south-s>=100);
world.west.open=false;
assert.equal(world.collide(-3500,186),'boundary','closed district');
world.west.open=true;
// Rooms cannot describe a place west of the campus. Nobody walks out of one, and
// someone who joins from there appears at the edge instead of losing the connection.
const player={x:-3700,z:190,forward:0,side:0};
assert(validSample(sample(1,roomState(world,{x:-3700,z:190,foot:9,yaw:270,mode:'walk'}),player,0,0,false,false)));
limitHilldale(world,{x:-3400},true);assert.equal(world.collide(-3500,186),'boundary','out of a room');
limitHilldale(world,{x:-3700},true);assert.equal(world.collide(-3700,193),null,'stuck after joining');
limitHilldale(world,{x:-3400},false);assert.equal(world.collide(-3500,186),null);
const drone=Object.assign(Object.create(Drone.prototype),{world});
assert(drone.inside(-3700,190)&&!drone.inside(w-5,190)&&!drone.inside(-3700,n-5));

// Ground tiles exist under everything a visitor can stand on.
const stream=new WorldStream(new T.Scene(),world,{solid:new T.ShaderMaterial(),sun:new T.Vector3(.68,.6,.46),u:{}});
stream.schedule(w,190);
for(let x=west;x<east;x+=128)for(let z=north;z<south;z+=128)
  assert(stream.jobs.some(j=>j.kind==='g'&&j.x===x&&j.z===z),'missing ground at '+[x,z]);
assert(!stream.jobs.some(j=>j.kind==='g'&&(j.x<west||j.x<east&&(j.z<north||j.z>=south))),'ground without data');

// Buildings: one per footprint, on the ground, with the surveyed heights.
for(const b of patch.buildings){
  assert.equal(world.buildings.filter(q=>q[0]===b[0]).length,patch.buildings.filter(q=>q[0]===b[0]).length,'copies of '+b[0]);
  const p=b[6][0];
  let low=Infinity,high=-Infinity;
  for(let i=0;i<p.length;i+=2)if(p[i]>west&&p[i]<east+10&&p[i+1]>north&&p[i+1]<south){
    const y=world.altitude(p[i],p[i+1]);low=Math.min(low,y);high=Math.max(high,y)
  }
  const [x,z,X,Z]=bbox(p);
  if(x>west&&X<east&&z>north&&Z<south)assert(b[3]>low-.6&&b[3]<high+.6,'base of '+b[0]+' '+[b[3],low,high]);
}
const enson=world.buildings.find(b=>b[1]==='Enson Market');
assert(enson[4]<12,'the store is one tall floor, not four');
for(const b of world.buildings){
  const [x,z,X,Z]=bbox(b[6][0]);
  if(X<=east&&x>=west&&z>=north&&Z<=south)assert(patch.buildings.some(q=>q[0]===b[0]),'stale '+b[0])
}

// Paint and traffic direction come with the data.
for(const [i,style] of patch.crossings)assert.equal(crossingTreatment(patch.roads[i][4]),style);
for(const [i,way] of patch.oneway)assert.equal(oneWay(patch.roads[i]),way);
const main=patch.roads.filter(r=>r[3]==='University Avenue'&&r[0]===1);
assert(main.length&&main.every(r=>oneWay(r)),'both carriageways are one-way');
console.log('University Avenue west',{buildings:patch.buildings.length,trees:patch.trees.length,travel:Math.round(-3474-w)+' m farther'});
