// Test network pose data, standing room, animation and teardown in Node.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {sample,validSample,pose,roomCode,humanCode} from '../src/room-wire.js';
import {FriendMotion} from '../src/room-motion.js';
import {closestPlace,invitation,inviteURL,meetingPoint} from '../src/room-meet.js';
import {People} from '../src/people.js';
import {decodeVisitors} from '../src/visitor-library.js';
import {Company} from '../src/room-avatars.js';
import {Campus} from '../src/geo.js';
import {PLACES} from '../src/places.js';
import {Terrace} from '../src/terrace.js';
import {Street} from '../src/street.js';
import {identities,roomEndpoint} from '../src/friend-room.js';

const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const h=load('height');
const world=new Campus(JSON.parse(load('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2));
const body=load('visitors');
const visitors=decodeVisitors(body.buffer.slice(body.byteOffset,body.byteOffset+body.byteLength));
const scene=new T.Scene(),light={solid:new T.ShaderMaterial(),u:{},sun:new T.Vector3(.654,.602,.458),visitors};
new Terrace(scene,world,light);new Street(scene,world,light);
const game={world,scene,light,life:{people:new People(scene,world,light)}};
assert.equal(roomEndpoint(new URL('file:///game.html')),null);
assert.equal(roomEndpoint(new URL('http://127.0.0.1:5173/')),null);
assert.equal(roomEndpoint(new URL('https://example.org/')),null);
assert.match(roomEndpoint(new URL('https://odysa.github.io/madison-simulator/')),/\/api\/lakeside\/v1$/);
const code=roomCode();
const state={...PLACES[0],mode:'bike',yaw:359.7,afternoon:true};
state.foot=world.floor(state.x,state.z);
const link=inviteURL(code,state,'https://example.org/campus/?rt=on&debug=1#start');
assert.deepEqual([...new URL(link).searchParams.keys()],['start','mode','light']);
assert.equal(invitation(link),code);
assert.equal(invitation(humanCode(code).toLowerCase()),code);
assert.equal(invitation(''),null);assert.equal(invitation('A'.repeat(17)),null);
assert.equal(closestPlace(state).id,state.id);
const player={forward:3.36,side:0};
const first=sample(1,state,player,0,255,false,true);
assert(validSample(first));
assert(validSample(first.with(1,79630)),'N Henry must fit in shared east coordinates');
assert(!validSample(first.with(1,179201)));
const motion=new FriendMotion();
motion.receive(first,1000,true);
motion.receive(sample(2,{...state,yaw:.3,z:state.z-.2},player,0,0,false,true),1060,true);
motion.receive(first,1100,true);
assert.equal(motion.samples.length,2);
const mid=motion.read(1142);
assert(Math.min(mid.yaw,360-mid.yaw)<.05);
assert(Math.abs(mid.z-(state.z-.1))<=.005);
assert.equal(motion.read(4200).forward,0);
assert(Math.abs(motion.read(4200).z-(state.z-.2))<.01);
motion.receive(sample(3,{...state,x:state.x+855},player,0,0,false,false),1300,false);
assert.equal(motion.samples.length,1);
motion.receive(sample(4,{...state,mode:'walk'},player,1,0,false,false),1575,false);
assert.equal(motion.samples.length,1);
const sailing={boom:1.55,heel:-.38,rudder:1,load:1,crew:-1};
const sail=sample(3,{...state,mode:'sail'},{...player,sail:{pose:()=>sailing}},0,0,false,true);
assert(validSample(sail));assert.deepEqual(pose(sail).sail,sailing);
const cast={dx:-95,dz:95,dy:-45,pitch:180,tension:1};
const fish=sample(4,{...state,mode:'kayak'},player,0,1,false,false,cast);
assert(validSample(fish));assert.deepEqual(pose(fish).fishing,cast);
for(const invalid of [first.slice(1),first.concat(0),first.with(0,0),first.with(6,Infinity),
  first.with(2,-179201),first.with(5,19),sail.with(5,3),sail.with(13,156),
  fish.with(16,.5),fish.with(13,-9501),fish.with(17,101),fish.with(5,1)]){
  assert(!validSample(invalid))
}
let met=0;
for(const p of PLACES){
  const friend={...p,y:world.floor(p.x,p.z),mode:'walk'};
  const spot=meetingPoint(world,state,friend);
  if(spot){
    met++;
    assert.equal(spot.mode,'bike');
    assert(!world.collide(spot.x,spot.z,.41));
    assert(Math.hypot(spot.x-p.x,spot.z-p.z)>1.5);
    const alternative=meetingPoint(world,state,friend,[spot]);
    if(alternative)assert(Math.hypot(spot.x-alternative.x,spot.z-alternative.z)>=1.3)
  }
  assert.equal(meetingPoint(world,state,{...friend,interior:1}),null);
  assert.equal(meetingPoint(world,state,{...friend,x:NaN}),null)
}
assert(met>=15,'Missing meeting points at landmarks: '+met);
const wet={x:50,z:-235,y:0,mode:'sail',yaw:81};
const lake=meetingPoint(world,state,wet);
assert(lake);assert.equal(lake.mode,'kayak');assert(!world.collideWater(lake.x,lake.z,3));
assert(Math.hypot(wet.x-lake.x,wet.z-lake.z)>7.5);
const peers=identities.map((v,seat)=>({...v,seat,id:'test'+seat}));
const base=scene.children.length;
let poses=0;
const company=new Company(game);
for(const mode of ['walk','bike','recumbent','kayak']){
  const formats=new Set();
  for(let frame=0;frame<144;frame++){
    company.begin();
    for(const peer of peers){
      const speed=frame>85&&frame<118?0:mode==='walk'?1.45:4.31;
      const x=35.4+peer.seat*1.77,z=(mode==='kayak'?-115:24)-speed*frame/60;
      const s={mode,x,z,y:mode==='kayak'?0:world.floor(x,z),yaw:Math.sin(frame/45)*13,
        forward:speed,side:0,paused:!speed};
      if((mode==='walk'||mode==='kayak')&&frame>=81&&frame<=121)
        s.fishing={dx:1.6,dz:-33,dy:-s.y,pitch:29,tension:.6};
      company.draw(peer,s,frame/60,frame/60,1/60,[3,19,42][frame%3],1);
      const r=company.records.get(peer.id);
      const {actor,parts}=r;
      assert.equal(actor.mesh.visible,true);
      assert(actor.visitor);
      formats.add(actor.source.id);
      for(const matrix of [...actor.u.pose.value,...actor.visitor.pose]){
        assert(matrix.elements.every(Number.isFinite),mode+' '+peer.name+' invalid joint')
      }
      if(s.fishing){
        const end=new T.Vector3().fromBufferAttribute(r.cast.points,r.cast.points.count-1);
        assert(end.distanceTo(new T.Vector3(s.x+1.6,0,s.z-33))<.0001)
      }
      if(parts.paddle)assert.equal(parts.paddle.visible,!s.fishing);
      if(parts.front){
        assert(actor.visitor.helmet&&actor.props.visible);
        assert(Math.abs(parts.front.rotation.x-r.travel/.248)<.0001);
        for(const [bone,sign] of [['lshoe',-1],['rshoe',1]]){
          const v=new T.Vector3(0,.073,.086);
          v.add(new T.Vector3().setFromMatrixPosition(actor.matrices[bone]));
          parts.drive.updateMatrix();
          assert(v.distanceTo(new T.Vector3(.137*sign,0,.147*sign).applyMatrix4(parts.drive.matrix))<.00001)
        }
      }
      poses++
    }
    assert.equal(formats.size,4);
    company.end()
  }
}
assert.equal(game.life.people.active.size,0);
for(const p of peers){
  company.hide(p.id);
  assert.equal(company.records.get(p.id).actor.mesh.visible,false)
}
company.dispose();
assert.equal(scene.children.length,base);
assert.equal(game.life.people.group.children.length,0);
assert.equal(company.records.size,0);assert.equal(company.frames.geometries.size,0);
console.log({met,water:lake.mode,poses,avatars:4});
