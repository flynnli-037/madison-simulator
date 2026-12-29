// No DOM or renderer required. Run with node tests/field-goal-sim.mjs.
import assert from 'node:assert/strict';
import {FieldGoalGame,at,start,target,release,radius,kick,drills,shotFor,
  YARD,HALF_FIELD,HASH,CLEAR,BAR,UPRIGHT,LONG,SHORT,STEP} from '../src/field-goal-sim.js';

const eps=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
const perfect=[[0,41],[2,49],[-3,63],[-4,67],[6,88]];
const launch=(aim,power,r=drills[0])=>kick(r,{aim,power});
assert.deepEqual(drills.map(d=>d.yards),[23,31,38,44,50]);
eps(HALF_FIELD*2,160*.3048);eps(HASH*2,40*.3048);
eps(BAR,10*.3048);eps(UPRIGHT,40*.3048);eps(CLEAR*2,18.5*.3048);
assert.deepEqual(shotFor(19,-1),{aim:14,power:0});
assert.deepEqual(shotFor(-20,190),{aim:-14,power:100});
assert.deepEqual(shotFor(NaN,Infinity),{aim:-14,power:0});

for(const [index,d] of drills.entries()){
  const [aim,power]=perfect[index];
  const p=release(d,{aim,power}),path=launch(aim,power,d);
  eps(p.x,d.hash*HASH);eps(p.z,d.yards*YARD);
  eps(p.x-p.z*p.vx/p.vz,target(d,aim));
  eps(radius({...p,angle:0},0,1,0),LONG);
  eps(radius({...p,angle:Math.PI/2},0,1,0),SHORT);
  assert(path.result.center&&path.result.good);
  assert(!path.contact&&path.duration>path.result.at);
  assert(path.track.every((b,i)=>b.angle>=p.angle&&b.spin>0&&b.z<=p.z&&b.y>0&&Math.abs(b.t-i*STEP)<1e-8));
  const crossing=at(path,path.result.at);
  assert(crossing.y-radius(crossing,0,1,0)>=BAR);
  assert(Math.abs(crossing.x)+radius(crossing,1,0,0)<CLEAR);
  eps(crossing.z,0,.145);
  const first=at(path,-1),half=at(path,.5*STEP),next=at(path,STEP);
  assert.deepEqual(start(d),{x:first.x,z:first.z});
  eps(half.z,.5*(first.z+next.z));
  assert.deepEqual(at(path,9),at(path,10));
  assert.deepEqual(launch(aim,power,d).result,path.result)
}
for(const [aim,power,code] of [[0,1,'short'],[0,8,'low'],[-8,15,'bar'],
  [-12,40,'left'],[12,40,'right'],[-8,48,'post']]){
  const path=launch(aim,power);
  assert.equal(path.result.code,code);assert(!path.result.good&&!path.result.center);
  if(code==='bar'||code==='post')assert.equal(path.contact.type,code)
}
const ricochet=launch(-8,18);
assert(ricochet.contact&&ricochet.result.good&&!ricochet.result.center);
const calm={...drills[1],hash:0,head:0,wind:0};
const drift=wind=>launch(0,56,{...calm,wind}).result.x;
eps(drift(0),0);assert(drift(10)>1);eps(drift(10),-drift(-10));
assert(launch(0,46,{...calm,head:12}).result.y<launch(0,46,{...calm,head:-12}).result.y);
assert.equal(launch(0,100,drills[4]).result.code,'left');
for(const d of drills)for(const a of [-14,0,14])for(const p of [0,33,66,100]){
  const k=launch(a,p,d);
  assert(k.duration<5);
  assert(k.track.every(b=>Number.isFinite(b.x+b.y+b.z+b.angle)&&b.y>0));
  if(k.result.code==='short')assert(k.ground<=k.result.at);
  if(k.result.good)assert.equal(k.result.z,0)
}

function play(players,second=perfect){
  const g=new FieldGoalGame(players);
  assert(!g.next()&&!g.replayKick()&&!g.advance(1));
  for(let i=0;i<drills.length*players;i++){
    assert.equal(g.index,Math.floor(i/players));assert.equal(g.turn,i%players);
    const [aim,power]=(g.turn?second:perfect)[g.index];
    g.adjust(aim,power);assert(g.launch());
    assert(!g.launch()&&!g.replayKick()&&!g.next());
    g.adjust(0,0);assert.deepEqual(g.shot,{aim,power});
    assert(!g.advance(NaN)&&!g.advance(-10)&&!g.advance(.05));eps(g.time,.05);
    assert(g.advance(10)&&!g.advance(10));
    assert.equal(g.outcome(g.index),g.path.result);
    const snapshot=JSON.stringify([g.scores,g.center,g.results]);
    assert(g.replayKick());
    while(g.airing)g.advance(.033);
    assert.equal(JSON.stringify([g.scores,g.center,g.results]),snapshot);
    assert.equal(g.next(),i<drills.length*players-1)
  }
  assert(g.finished&&!g.next()&&g.phase==='finished');return g
}
const solo=play(1);
assert.equal(solo.score,15);assert.equal(solo.winner,null);assert.equal(solo.center[0],5);
solo.reset();assert.equal(solo.score,0);assert(!solo.path&&!solo.finished);
assert.equal(play(2).winner,null);
const close=play(2,[[0,100],...perfect.slice(1)]);
assert.deepEqual(close.scores,[15,15]);assert.deepEqual(close.center,[5,4]);assert.equal(close.winner,0);
const miss=play(2,Array(5).fill([0,0]));
assert.deepEqual(miss.scores,[15,0]);assert.equal(miss.winner,0);
console.log('Five kicks, four drives, goal geometry, wind, post and crossbar contacts, replays and edge cases passed')
