// Manual pace changes use the same acceleration, stick and collision steps.
import assert from 'node:assert/strict';
import {Player} from '../src/player.js';
import {travelSpeed} from '../src/travel-speeds.js';

const world={floor:()=>1,support:()=>-Infinity,collide:()=>false,collideWater:()=>false};
// Bridge obstacles use campus coordinates even on this flat test world.
// Keep the straight speed test away from the Progress Point abutment.
const start={x:800,z:100,yaw:0,pitch:0};
const state={mode:'walk'},steps=[];
const p=new Player(world,state,{step:fast=>steps.push(!!fast)},()=>{});
const room={floor:1,blocked:()=>false};

function pace(target,run=false){
  steps.length=0;
  for(let i=0;i<125;i++)p.tick([.013,.037,.18,.063][i%4],run);
  assert(Math.abs(state.speed-target)<1e-5,`${state.mode} ${state.speed} vs ${target}`);
  assert(Number.isFinite(p.eye))
}
for(const inside of [false,true]){
  if(inside)assert(p.enter(room,start));
  else p.relocate(start);
  const walk=inside?1.95:2.23,run=inside?3.45:4.54;
  pace(0,true); // The toggle alone never starts movement.
  p.keys.add('KeyW');
  pace(walk);
  assert(steps.length&&steps.every(fast=>!fast));
  pace(run,true);
  assert(steps.length&&steps.every(Boolean));
  p.pad=[.9,.6];p.keys.add('ShiftRight');p.stickBoost=true;
  pace(run,true); // A diagonal or multiple boost inputs never stack.
  pace(run);
  p.keys.delete('ShiftRight');pace(run);
  p.stickBoost=false;pace(walk);
  p.keys.add('ShiftLeft');pace(run);
  p.stop();p.pad=[0,.5];pace(run*.5,true);
  p.stop();p.goal=[state.x,state.z-100];pace(run,true)
}

// A thin table edge is more than a metre closer than the end of a long
// frame. Running or hopping must not carry the visitor through the edge.
assert(p.enter({...room,blocked:(x,z,r)=>Math.abs(z-95)<r+.01},start));
p.keys.add('KeyW');
for(const dt of [.38,.38,.38,.26,.38,.38,.38]){
  if(state.z<96)p.jump();
  p.tick(dt,true);
  assert(state.z>=95+.224+.01);
  assert.equal(state.foot,1)
}
assert(state.z<95.31);

// A latched run preference never substitutes for a vehicle's own boost.
for(const mode of ['bike','recumbent','kayak']){
  p.relocate(start);state.mode=mode;
  p.keys.add('KeyW');pace(travelSpeed(mode),true);
  p.keys.add('ShiftRight');pace(travelSpeed(mode,true),true)
}
console.log('Walking, running, mixed input, table collision and vehicle speeds pass');
