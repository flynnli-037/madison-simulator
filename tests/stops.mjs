// Every stop sign faces the traffic it is for, from the right-hand curb. No GPU required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus,RAD,closest,dist} from '../src/geo.js';
import {Street} from '../src/street.js';
import {Terrace} from '../src/terrace.js';
import {stopApproaches} from '../src/stops.js';
import {trafficSigns} from '../src/wayfinding.js';
import {onStateMall,streetCenter} from '../src/state-street.js';
import {academicDoors} from '../src/directory-doors.js';
import {VENUES} from '../src/dining.js';

const unpack=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const h=unpack('height');
const w=new Campus(JSON.parse(unpack('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2));
const scene=new T.Scene(),light={u:{time:{value:35}}};
new Terrace(scene,w,light);
const street=new Street(scene,w,light),props=[...street.tiles.cells.values()].flat();

// Each sign with the direction (u, v) of the traffic that can read it.
const signs=[
  ...props.filter(o=>o.kind==='stop'),
  ...trafficSigns.filter(([,,,name])=>/stop/.test(name)).map(([x,z,a])=>({x,z,a:a*RAD}))
].map(({x,z,a})=>({x,z,u:Math.sin(a),v:-Math.cos(a)}));
const list=stopApproaches(w);
// How far b is ahead of a and to the right of it, for traffic at a.
const from=(a,b)=>({ahead:(b.x-a.x)*a.u+(b.z-a.z)*a.v,right:(b.z-a.z)*a.u-(b.x-a.x)*a.v});

// The list and the map belong together.
const again='The map has changed. Run scripts/stops.mjs again.';
assert.equal(list.length,260,again);
const stops=w.props.filter(p=>p[0]==='stop').map(([,x,z])=>({x,z}));
const covers=(a,stop)=>{
  const {ahead,right}=from(a,stop);
  return Math.hypot(ahead,right)<.1||ahead>4&&ahead<22&&Math.abs(right)<2.5;
};
for(const a of list)assert(stops.some(stop=>covers(a,stop)),`No stop on the map at ${a.x}, ${a.z}. ${again}`);
// The curb for these two lies beyond the edge of the game.
const edge=[[-744.4,1150],[617.6,37.1]];
for(const stop of stops){
  if(w.collide(stop.x,stop.z,0)==='boundary'||edge.some(([x,z])=>dist(x,z,stop.x,stop.z)<.1))continue;
  assert(list.some(a=>covers(a,stop)),`The stop at ${stop.x}, ${stop.z} is not in the list. ${again}`);
}

// One sign for each approach, on the right and facing its traffic.
const free=new Set(list),wrong=signs.filter(sign=>{
  for(const a of free){
    const {ahead,right}=from(a,sign);
    if(a.u*sign.u+a.v*sign.v>.9&&right>1.5&&right<8.5&&ahead>-12&&ahead<5)return !free.delete(a);
  }
  return true;
});
assert.equal(wrong.length,0,`${wrong.length} of ${signs.length} stop signs do not face their traffic from the right`);
assert.equal(free.size,0,`${free.size} approaches have no stop sign`);

// Nothing is in the way, and no sign is in the way of others.
const doors=[...Object.values(academicDoors),...VENUES.map(({x,z})=>[x,z])];
for(const {x,z} of signs){
  const at=`Stop sign at ${x.toFixed(1)}, ${z.toFixed(1)} `;
  for(const [code,width,,,p] of w.street.get(x,z)){
    const middle=closest(p,x,z).dist;
    if(code>0&&code<5)assert(middle>width*.5+.28,at+'stands in a roadway or bike path');
    else if(code!==7)assert(middle>Math.min(.51,width*.168)+.28,at+'blocks walkers');
  }
  // Buses need more than the mapped width of State Street.
  if(onStateMall(x,z))assert(Math.abs(z-streetCenter(x))>3.99,at+'stands in a bus lane');
  assert(!w.collide(x,z,.4),at+'touches something');
  assert(props.every(o=>o.x===x&&o.z===z||dist(o.x,o.z,x,z)>1.9),at+'is too close to street furniture');
  assert(doors.every(([a,b])=>dist(a,b,x,z)>3),at+'blocks a door');
}

// The white of a sign lies 8 mm behind its red face. This order keeps it there.
assert.match(street.surface.vertexShader,/gl_Position=projectionMatrix\*\(viewMatrix\*p\)/);

const near=(x,z,r)=>signs.filter(s=>dist(s.x,s.z,x,z)<r);
const ways=list=>list.map(({u,v})=>'NESW'[Math.round(Math.atan2(u,-v)/(90*RAD)+4)%4]).sort().join('');
// Coming down Observatory Drive to Park Street, the sign is on the south curb.
const hill=near(-60,82,9);
assert.equal(ways(hill),'E');
assert(hill[0].z>85.8);
// Lake Street stops on both sides of State Street, and State Street stops too.
const lake=near(213.5,231.8,20);
assert.equal(ways(lake),'NSW');
assert(lake.find(s=>s.v>.9).x<209.9&&lake.find(s=>s.v<-.9).x>216.2);
for(const [x,z,v] of [[213.9,219.2,1],[212.2,244.7,-1]]){
  const stop=list.find(a=>dist(a.x,a.z,x,z)<.1);
  assert.equal(stop.street,'North Lake Street');
  assert(stop.v*v>.99);
}
assert.equal(ways(near(-2952,334,9)),'N','North Franklin Avenue');
// Only Linden Drive stops at Easterday Lane.
assert.equal(ways(near(-1761,171.9,16)),'E');
// All-way stops have a sign for each street.
for(const [name,x,z,signs='ENSW'] of [
  ['Observatory and Babcock',-1034.4,63.2],['Observatory and Elm',-1297,59.9],
  ['Linden and Babcock',-1037.7,204.1],['Langdon and Lake',217,131.6],
  ['Langdon and Park',-49.4,125.9,'NSW']
])assert.equal(ways(near(x,z,21)),signs,name);
console.log(signs.length+' stop signs face their traffic from the right-hand curb');
