// The display's prompts drive ordinary presses. Nothing injects a fish,
// changes the line phase or skips the descent of the jig.
import assert from 'node:assert/strict';
import {Fishing} from '../src/fishing.js';
import {FishingLine} from '../src/fishing-sim.js';
import {AnglerLog} from '../src/fishing-catch.js';
import {FishingTrip,fishingStops,tripStop} from '../src/fishing-trip.js';
import {tactics} from '../src/fishing-ui.js';
import {castLane} from '../src/fishing-water.js';

const world={waterways:{contains:()=>true,shore:{get:()=>[]}},
  collideWater:()=>null,deck:()=>.86,floor:()=>.86};
const [pier,willow,point]=fishingStops;
assert.equal(tripStop('mendota'),pier);
assert.equal(tripStop('unknown'),undefined);
assert.equal(tripStop(null),undefined);
for(const stop of fishingStops)assert.equal(tripStop(stop.id),stop);
const storage=new Map();
const local={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
const blocked={getItem:()=>'{bad',setItem(){throw Error('Quota exceeded')}};

function line(store,seed){
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const f=new FishingLine(world,{log:new AnglerLog(store),random});
  f.clock=seed%60;f.late=!!(seed%2);
  f.select('minnow');
  return f
}
function cast(f,stop){
  f.trip.begin(stop);f.ready(castLane(world,stop));
  assert(!f.complete);
  assert.equal(f.lure.id,stop.lure);
  assert(!f.select('blade'));
  f.press();f.release();
  while(f.phase==='flight')f.tick(.1);
  assert.equal(f.phase,'retrieve');
  if(stop===point)assert(f.water.depth>5&&f.water.depth<7);
  if(stop===willow)assert(f.water.depth<2)
}
function work(f,dt){
  for(let k=0;f.phase==='retrieve'&&k*dt<55;k++){
    const [,cue]=tactics(f);
    if(!f.bottomTaps&&f.trip.stop===point)assert.match(cue,/sink|touch bottom/);
    if(cue.startsWith('Hold'))f.press();
    else if(/^(Bottom|Tap)/.test(cue)){f.press();f.release()}
    else if(cue.startsWith('Let'))f.release();
    f.tick(dt)
  }
  assert.equal(f.phase,'strike')
}
function land(f,dt){
  f.release();f.tick(.33);f.press();
  for(let i=0;i*dt<60&&(f.hooked||f.phase==='lifting');i++){
    const [verb]=tactics(f);
    if(verb==='Let go'||verb==='Wait')f.release();
    else if(verb.startsWith('Reel'))f.press();
    f.tick(dt)
  }
  assert.equal(f.phase,'landed');
  assert(!f.complete)
}
function release(f){
  f.press();assert.equal(f.phase,'release');
  while(f.phase==='release')f.tick(.19);
  assert.equal(f.phase,'ready')
}

// First attempts, returning anglers and storage-disabled visits. The
// challenge supplies a temporary lure, preserving the previous free rig.
let casts=0;
for(let i=0;i<16;i++){
  const store=i===0?local:i===1?blocked:null;
  const f=line(store,1787+817*i),dt=[.1,.2,.3,.375][i%4];
  if(i>3)f.log.total=1;
  for(const stop of fishingStops){
    assert.equal(f.trip.next,stop);
    cast(f,stop);work(f,dt);
    assert.equal(f.trip.won,stop===pier);
    if(stop===point)assert(f.bottomTaps>0);
    land(f,dt);
    assert.equal(f.trip.won,stop!==point);
    if(f.fish.best)assert.equal(f.log.entries[f.fish.species.id].lure,stop.lure);
    release(f);
    assert(f.complete);
    assert.equal(tactics(f)[0],stop===point?'Finish':'Next');
    f.leave();assert.equal(f.lure.id,'minnow');
    casts++
  }
  assert.equal(f.trip.marks.size,3)
}
const linked=line(null,91);
cast(linked,willow);work(linked,.2);
linked.release();linked.press();
assert.equal(linked.trip.next,point,'Continue to the next stop from a direct link');
const saved=line(local,5);
assert.equal(saved.trip.marks.size,3);
assert.equal(saved.log.total,3);
cast(saved,willow);
assert(!saved.trip.won,'Replays start fresh');
assert.equal(new FishingTrip({getItem:()=>'["point","point",false,"x"]'}).marks.size,1);

// A bite suffices at the pier. Missing the second hook needs a retry.
const f=line(null,13);
for(const stop of [pier,willow]){
  cast(f,stop);work(f,.2);
  for(let i=0;i<16;i++)f.tick(.2);
  assert.equal(f.complete,stop===pier);
  f.leave()
}
// If a bite expires on the exact press, key-up cannot teleport us.
// A cancelled press on Next also leaves the location alone.
const late=line(null,129);
cast(late,pier);work(late,.2);late.release();
let jumps=0;
const game=Object.assign(Object.create(Fishing.prototype),{
  line:late,ui:{box:{open:false},update(){}},
  hooks:{view:()=>'game',physics(){for(let i=0;i<15;i++)late.tick(.2)}},
  advance(){jumps++}
});
game.press('key');game.release('key');assert(late.complete);
game.press('key');game.release('key',true);assert.equal(jumps,0);
game.press('key');game.release('key');assert.equal(jumps,1);

// A bottom tap on a recalled cast cannot qualify a later surface fish.
cast(f,point);
for(let i=0;i<90&&!f.onBottom;i++)f.tick(.2);
assert.equal(f.bottomTaps,1);
f.recall();assert(!f.bottomTaps);
f.press();f.release();
while(f.phase==='flight')f.tick(.1);
for(let i=0;i<250&&f.phase==='retrieve';i++){
  if(i%7===0){f.press();f.release()}
  f.tick(.1)
}
assert.equal(f.phase,'strike');assert.equal(f.bottomTaps,0);
land(f,.2);release(f);
assert(!f.complete&&!f.trip.marks.has('point'));
console.log(casts,'guided casts, distinct goals, misses, resets and local progress verified.');
