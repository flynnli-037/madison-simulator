// Run with node tests/flamingo-trail.mjs. Uses the shipped terrain, furnishings
// and guide without starting a renderer or server.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import * as T from 'three';
import {Campus,closest,contains,dist,RAD,wrap} from '../src/geo.js';
import {Terrace} from '../src/terrace.js';
import {Street} from '../src/street.js';
import {Roadside} from '../src/roadside.js';
import {onTread,waterline} from '../src/waterfront.js';
import {lawnEdges} from '../src/lawn-ground.js';
import {Player} from '../src/player.js';
import {Guide} from '../src/guide.js';
import {PLACES} from '../src/places.js';
import {FLAMINGOS,overlook} from '../src/flamingo-trail.js';
import {flockReach} from '../src/flamingo-hunt.js';

const hook=registerHooks({load(url,context,next){
  if(url.endsWith('.css'))return {format:'module',source:'',shortCircuit:true};
  return next(url,context)
}});
const {Atlas}=await import('../src/atlas.js');
hook.deregister();
const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const heights=load('height');
const world=new Campus(JSON.parse(load('campus')),new Int16Array(heights.buffer,heights.byteOffset,heights.length/2));
const scene=new T.Scene(),light={solid:new T.ShaderMaterial(),u:{}};
new Terrace(scene,world,light);
new Street(scene,world,light);
new Roadside(scene,world,light);

const pins=new Map(PLACES.map(p=>[p.id,p]));
const gap=(p,q)=>dist(p.x,p.z,q.x,q.z);
const first=FLAMINGOS[0],home=pins.get('bascom');
assert.equal(FLAMINGOS.length,7);
assert.equal(new Set(FLAMINGOS.map(p=>p.id)).size,7);
assert.equal(first.pin,home.id);
assert(gap(first,home)<12);
assert(Math.abs(wrap(Math.atan2(first.x-home.x,home.z-first.z)-home.yaw*RAD))<3*RAD);
assert(gap(FLAMINGOS.at(-1),home)<55);
const green=FLAMINGOS.find(b=>b.id==='badger');
assert(green.x<115.56&&gap(green,{x:117.57,z:14.77})<7,'Across the path from Well Red');
for(const bird of FLAMINGOS){
  const {x,z,yaw,id}=bird;
  assert.match(id,/^[a-z]+(?:-[a-z]+)*$/);
  assert(yaw>=0&&yaw<360);
  assert(bird.place&&bird.clue&&bird.hint);
  assert(pins.has(bird.pin));
  assert(world.onLawn(x,z)&&!world.deck(x,z)&&!onTread(x,z),id+' center');
  const y=world.floor(x,z);
  // Keep both legs on a surveyed patch clear of tree wells, planted
  // borders, steps, seats, paths and their raised drainage channels.
  // Near the shore the visual surface linearly interpolates the 2 m
  // grid, even where the grade function between those corners curves.
  const a=2*Math.floor(x/2),b=2*Math.floor(z/2),u=(x-a)/2,v=(z-b)/2;
  const A=world.altitude(a,b),B=world.altitude(a+2,b),C=world.altitude(a,b+2),D=world.altitude(a+2,b+2);
  const surface=u+v<=1?A+u*(B-A)+v*(C-A):D+(1-u)*(C-D)+(1-v)*(B-D);
  assert(Math.abs(surface-y)<.003,id+' ground contact');
  const patch=lawnEdges(world,4*Math.floor(x/4),4*Math.floor(z/4),4);
  assert(patch.space(x,z)>.48,id+' ground');
  for(const road of world.street.near(x,z,3))
    assert(closest(road[4],x,z).dist>road[1]*.5+.98,id+' curb or swale');
  for(const bed of world.gardensGrid.near(x,z,3))
    assert(!contains(bed,x,z)&&closest(bed,x,z,true).dist>1,id+' planted bed');
  for(const wall of world.wallsGrid.near(x,z,3))
    assert(closest(wall[1],x,z).dist>1,id+' low wall');
  for(const t of world.treesGrid.near(x,z,4))
    assert(dist(x,z,t[0],t[1])>2.7,id+' tree');
  for(let i=0;i<24;i++){
    const a=2*Math.PI*i/24,u=x+.45*Math.sin(a),v=z+.45*Math.cos(a);
    assert(world.onLawn(u,v)&&!world.deck(u,v)&&!onTread(u,v),id+' edge');
    assert.equal(world.floor(u,v),world.altitude(u,v),id+' stairs');
    assert(Math.abs(world.floor(u,v)-y)<.07,id+' grade');
    assert.equal(world.collide(x+Math.sin(a),z+Math.cos(a),.35),null,id+' approach')
  }
}

const state={mode:'walk'},player=new Player(world,state,{step(){}},()=>{});
const atlas=Object.assign(Object.create(Atlas.prototype),{world});
const guide=new Guide(player,atlas);
function follow(from,to){
  const label=state.mode+' '+from.id+' to '+to.id;
  player.relocate({...from,pitch:0});
  assert(gap(state,from)<.001,label+' displaced start');
  state.target={pitch:0,...to};
  const route=atlas.routeTo(state.target,state);
  assert(guide.start(),label);
  let metres=0,seconds=0,maxZ=-Infinity;
  while(guide.active){
    metres+=guide.tick(.2);
    maxZ=Math.max(maxZ,state.z);
    seconds+=.2;
    assert(seconds<route.distance+40,label+' stalled');
    assert.equal(world.collide(state.x,state.z,state.mode==='walk'?.219:.302),null,label)
  }
  assert.equal(guide.reason,'arrived',label);
  assert(gap(state,to)<.015,label+' missed');
  if(to.bird)assert(Math.abs(state.pitch-to.pitch)<.1,label+' look angle');
  return {metres,seconds,maxZ}
}
// Measure the detour from the actual endpoints. The bird by Well Red
// is now at the east end of Lakefront Green. Going around the buildings
// would also take us considerably farther south than the lower walk.
function alongShore(a,b,route){
  const label=state.mode+' '+a.id+' to '+b.id;
  assert(route.maxZ<20,label+' left the waterfront at '+route.maxZ);
  assert(route.metres<gap(a,b)+26,label+' detour of '+(route.metres-gap(a,b))+' m')
}
for(const mode of ['walk','bike','recumbent']){
  state.mode=mode;
  let photo=home;
  for(const spot of FLAMINGOS){
    const pin=pins.get(spot.pin),destination=overlook(spot,world,mode);
    assert(destination.pitch>-56&&destination.pitch<0);
    assert(Math.abs(gap(destination,spot)-(mode==='bike'?3:2.42))<.03);
    assert(gap(destination,spot)+destination.radius<flockReach,spot.id+' out of reach at arrival');
    const err=wrap(destination.yaw*RAD-Math.atan2(spot.x-destination.x,destination.z-spot.z));
    assert(Math.abs(err)<.001);
    const route=follow(photo,destination);
    if(spot.id==='park-street')alongShore(photo,destination,route);
    if(photo!==pin)follow(pin,destination);
    photo=destination
  }
}
for(const mode of ['walk','bike']){
  state.mode=mode;
  let last=home,total=0,time=0;
  for(const bird of FLAMINGOS){
    const route=follow(last,bird),pin=pins.get(bird.pin);
    const start=pin===last?route:follow(pin,bird);
    console.log(mode,bird.id,Math.round(route.metres)+' m, from '+pin.name+' '+Math.round(start.metres)+' m');
    total+=route.metres;time+=route.seconds;last=bird
  }
  const finish=follow(last,home);
  console.log(mode,'loop',Math.round(total+finish.metres)+' m',Math.ceil(time+finish.seconds)+' s')
}

// Check the shoreline walk in the hint, including both stair flights.
const edge=x=>({x,z:waterline(x)+1.4});
const west=[pins.get('steps'),edge(44),edge(24),edge(4),edge(-16),{x:-16,z:6},{x:-26,z:6},FLAMINGOS[5]]
  .map((p,i)=>({yaw:0,id:'west-'+i,...p}));
for(const mode of ['walk','bike']){
  state.mode=mode;
  let distance=0;
  for(let i=1;i<west.length;i++){
    const p=west[i-1],q=west[i],length=gap(p,q),n=Math.ceil(length/.08);
    for(let j=0;j<=n;j++){
      const x=p.x+(q.x-p.x)*j/n,z=p.z+(q.z-p.z)*j/n;
      assert.equal(world.collide(x,z,.365),null,'west stair route')
    }
    distance+=follow(p,q).metres
  }
  assert(distance<107,'detour on shoreline shortcut');
  console.log(mode,'from Lakeside Steps along the shore',Math.round(distance)+' m')
}

// Seasonal piers must not block either approach to the west stairs.
world.setPiers(true);
atlas.paths=null;
for(const mode of ['walk','bike','recumbent']){
  state.mode=mode;
  const east=overlook(FLAMINGOS[4],world,mode),landing=overlook(FLAMINGOS[5],world,mode);
  for(const [a,b] of [[east,landing],[landing,east],[pins.get('steps'),landing]]){
    const route=follow(a,b);
    alongShore(a,b,route)
  }
}
