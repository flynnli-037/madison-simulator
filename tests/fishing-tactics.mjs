// Real surveyed depth cells. Full dock and boat clearance is covered by fishing-water.
import assert from 'node:assert/strict';
import * as T from 'three';
import {FishingLine} from '../src/fishing-sim.js';
import {FishingView} from '../src/fishing-view.js';
import {TackleSound} from '../src/fishing-audio.js';
import {fish,lures,waterAt} from '../src/fishing-catch.js';
import {castLane,throwDistance} from '../src/fishing-water.js';

const world={waterways:{contains:()=>true,shore:{get:()=>[]}},
  collideWater:()=>null,deck:()=>.86,floor:()=>.86};
const kayak=(x,z,yaw)=>castLane(world,{x,z,yaw,mode:'kayak'});
const point=kayak(-1150,-1475,237);
const pier=castLane(world,{x:145.38,z:-35.6,yaw:245,mode:'walk'});
const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,a+' vs '+b);
const events=[];
const line=new FishingLine(world,{random:()=>.52,notify:event=>events.push(event)});

// The same 2.5 m shelf used to be gravel looking north but not looking west.
const north=waterAt(world,kayak(14,-20,0),20);
const west=waterAt(world,kayak(34,-40,270),20);
near(north.depth,2.5);
for(const key of ['x','z','depth','slope','cover','rock','school'])near(north[key],west[key]);
assert.equal(north.name,west.name);

// A quick press should cast to the original marker, even across a few
// animation frames. A held cast should land at the charged distance.
function cast(lane,lure,seconds=0){
  line.ready(lane);line.select(lure);
  const marker=line.projected;
  line.press();
  for(let t=0;t<seconds;t+=.1)line.tick(Math.min(.1,seconds-t));
  const aim=line.projected;
  if(seconds<.19)near(aim,marker);
  else near(aim,throwDistance(lane,line.lure,line.power));
  line.release();near(line.target,aim);
  while(line.phase==='flight')line.tick(.05);
  assert.equal(line.phase,'retrieve')
}
for(const {id} of lures)for(const seconds of [0,.083,.341,1.24])cast(pier,id,seconds);

events.length=0;
cast(point,'jig');
near(line.water.depth,5.78,.02);
for(let i=0;i<520&&!line.onBottom;i++)line.tick(.02);
near(line.age,9.93,.05);
assert.equal(line.bottomTaps,1);
assert.equal(line.distance,line.target);
assert.match(line.hint,/Bottom/);
assert.equal(events.at(-1),'bottom');

// The blank rebounds a few cm. The grip and camera don't kick upward.
const display=new FishingView({light:{u:{time:{value:0}}},scene:new T.Scene()});
const rod=display.rod,camera=new T.PerspectiveCamera(64,1.6,.04,120);
line.tick(.05);
const at=line.bottomAt;
function response(reduced){
  line.bottomAt=at;rod.update(line,camera,reduced);
  const end=rod.tip.clone(),grip=rod.grip.clone();
  line.bottomAt=-Infinity;rod.update(line,camera,reduced);
  near(grip.distanceTo(rod.grip),0);
  return end.distanceTo(rod.tip)
}
const recoil=response(false);
assert(recoil>.02&&recoil<.06);
assert(response(true)<.3*recoil);
line.bottomAt=at;
const sound=new TackleSound(),heard=[];
sound.play=(name,gain,rate)=>heard.push({name,gain,rate});
sound.event('bottom',line);
assert.equal(heard[0].name,'bottom');
assert(heard[0].gain>0&&heard[0].gain<.2);
sound.event('strike',line);
assert.deepEqual(heard.map(h=>h.name),['bottom','bail']);
display.wake.event('strike',line,false);
assert(!display.wake.marks.some(mark=>mark.w),'no simulated surface spray on a deep bite');
for(let i=0;i<18;i++)line.tick(.2);
assert.equal(line.bottomTaps,1);
line.press();line.tick(.22);line.release();
assert(!line.onBottom);
for(let i=0;i<18&&!line.onBottom;i++)line.tick(.1);
assert.equal(line.bottomTaps,2);
assert.equal(events.filter(e=>e==='bottom').length,2);
line.recall();
assert.equal(line.bottomTaps,0);

// A dock-lip depth limit isn't the lake bed.
cast({...point,span:9},'jig');
for(let i=0;i<60;i++)line.tick(.25);
assert(line.depth<line.water.depth-2&&!line.onBottom&&!line.bottomTaps);

function bite(index,depth){
  line.ready(kayak(-1160,-1450,90));
  line.phase='strike';line.window=1.85;line.distance=22;
  line.fish={species:fish[index],strength:fish[index].fight,mm:471};
  line.biteDepth=line.depth=depth;line.sample()
}
bite(0,1);line.tick(.32);
const peck=Math.abs(line.side);
bite(5,1);line.tick(.32);
assert(Math.abs(line.side)>peck+.18);

// Deep strike. An 8 m hook on this ledge used to come up 6.67 m in
// one second. The same active retrieve must still lead to the net.
const depths=[];
for(const fps of [15,30,60]){
  bite(4,8);
  line.press();
  for(let i=0;i<fps;i++)line.tick(1/fps);
  assert(line.hooked&&line.depth>6&&line.depth<8);
  depths.push(line.depth);
  for(let i=0;i<fps*50&&line.hooked;i++){
    if(line.tension>.77)line.release();else if(line.tension<.54)line.press();
    line.tick(1/fps);
    assert(Number.isFinite(line.depth+line.tension+line.distance))
  }
  assert.equal(line.phase,'lifting')
}
near(Math.max(...depths)-Math.min(...depths),0,.04);

// Off-axis bait signs must stay on a real, reachable concentration in
// the same field used by the sounder. No tell over a pier or in reduced motion.
line.ready(pier);line.select('spoon');line.clock=0;
const wake=display.wake;
wake.update(line,720,true);
assert(!wake.mesh.visible);
wake.update(line,720,false);
const signs=wake.marks.filter(m=>m.w<0);
assert.equal(signs.length,3);
for(const sign of signs){
  const dx=sign.x-pier.x,dz=sign.y-pier.z;
  const distance=Math.hypot(dx,dz);
  const lane=castLane(world,{...pier,mode:'walk'},Math.atan2(dx,-dz)*180/Math.PI);
  assert(distance>=throwDistance(lane,line.lure,0)&&distance<=throwDistance(lane,line.lure,1));
  assert(waterAt(world,lane,distance,0,sign.z).school>.731)
}
wake.clear();
world.collideWater=()=>'pier';
wake.update(line,720,false);
assert(!wake.mesh.visible);
console.log('Verified tap and hold ranges, stable habitat, jig contacts,',
  Math.round(recoil*1000)+' mm rebound, distinct bites, depth after 1 s',
  depths.map(d=>d.toFixed(2)), 'and reachable bait signs.');
