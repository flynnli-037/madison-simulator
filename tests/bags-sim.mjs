// node tests/bags-sim.mjs
import {strict as assert} from 'node:assert';
import test from 'node:test';
import {BOARD as B,aim,BagGame,drift,flight,pitch,top,value} from '../src/bags-sim.js';

function near(x,y,e=1e-9){assert(Math.abs(x-y)<e,x+' vs '+y)}
function round(mode='pair',seed=2){
  const g=new BagGame(mode,seed);
  g.winds.fill(0);
  return g
}
function throwOne(g,t,step=.037){
  assert(g.toss(t));
  assert(!g.toss(t),'double input launched two bags');
  let time=0;
  while(g.playing&&time<3){g.step(step);time+=step}
  assert(!g.playing,'bag never settled');
  for(const bag of g.bags){
    assert(['hole','miss','board'].includes(bag.phase));
    assert(Number.isFinite(bag.x+bag.p+bag.y+bag.angle));
    if(bag.phase==='board'){
      assert(Math.abs(bag.x)<=B.width/2&&bag.p>=0&&bag.p<=B.length);
      near(bag.y,top(bag.p)+.0205)
    }
  }
  return g.bags.at(-1)
}
test('24 by 48 inch boards, 15 foot casual line and ballistics',()=>{
  const inch=.0254;
  near(B.width,24*inch);near(B.length,48*inch);near(B.radius*2,6*inch);
  near(B.hole,39*inch);near(B.size,6*inch);near(B.gap,15*12*inch);
  near(top(0),3*inch);near(top(B.length),12*inch);
  near(B.sin*B.sin+B.cos*B.cos,1);
  const heights=[];
  for(const high of [false,true]){
    const b=pitch(aim(0,B.hole,high),0,0);
    const v=flight(b,b.t);
    near(v.y,top(v.p)+.0205);
    heights.push(flight(b,b.t/2).y);
    const g=round();
    assert.equal(throwOne(g,aim(0,B.hole,high)).phase,'hole');
    assert.deepEqual(g.points,[3,0])
  }
  assert(heights[1]>heights[0]+.43);
  assert(!round().toss({x:NaN,p:0}))
});
test('a breeze deflects a high throw farther, and can be read and countered',()=>{
  let range=0;
  for(const loft of [false,true]){
    for(const sign of [-1,1]){
      const g=round('solo');
      g.winds.fill(sign*.248);
      const b=throwOne(g,aim(0,.69,loft));
      assert(Math.sign(b.x)===sign);
      if(loft)assert(Math.abs(b.x)>range+.015);
      else range=Math.max(range,Math.abs(b.x));
      // An empty board isolates drift from collisions with the first bag.
      g.reset();g.winds.fill(sign*.248);
      const target=aim(-drift(loft,g.wind)/100,B.hole,loft);
      assert.equal(throwOne(g,target).phase,'hole')
    }
  }
});
test('a low slide pushes the blocker through, a lob clears it, a wide shot knocks it off',()=>{
  const g=round(),events=[];
  g.onEvent=t=>events.push(t);
  throwOne(g,aim(0,.89,true));
  assert.deepEqual(g.points,[1,0]);
  throwOne(g,aim(0,.99));
  assert.deepEqual(g.points,[3,1]);
  assert.equal(g.outcome.other,2);
  assert(events.includes('bump')&&events.includes('in'));
  const lob=round();
  throwOne(lob,aim(0,.74,true));throwOne(lob,aim(0,.99,true));
  assert.deepEqual(lob.points,[1,3]);
  const jam=round();
  const stopper=throwOne(jam,aim(.061,.99,true));
  throwOne(jam,aim(0,.99,true));
  assert(stopper.x>.091,'bag went through the edge of a blocker');
  assert.deepEqual(jam.points,[1,1]);
  const edge=round();
  throwOne(edge,aim(.223,.69,true));throwOne(edge,aim(.24,1.11));
  assert.deepEqual(edge.points,[0,1]);
  assert.equal(edge.outcome.other,-1)
});
test('solo ends at four, local players alternate, cancellation and repeated breaks of a tie',()=>{
  const hole=aim(0,B.hole,true),miss=aim(-.454,1.11,true);
  const g=round('solo');
  for(let i=0;i<4;i++){assert.equal(g.turn,0);throwOne(g,hole)}
  assert(g.finished&&!g.toss(miss)&&g.points[0]===12);
  const p=round();
  for(let i=0;i<8;i++){
    assert.equal(p.turn,i%2);
    throwOne(p,i%2?miss:hole)
  }
  assert(p.finished&&p.winner===0&&p.margin===12);
  const t=round();
  for(let i=0;i<8;i++)throwOne(t,i<4?miss:hole);
  assert(t.finished&&t.winner===null&&t.margin===0);
  for(let i=0;i<2;i++){
    t.reset(true);
    assert(!t.finished&&t.tie&&!t.bags.length);
    throwOne(t,miss);assert(!t.finished);
    throwOne(t,i?aim(-drift(true,t.wind)/100,B.hole,true):miss);
    assert(t.finished);
    assert.equal(t.winner,i?1:null)
  }
  t.reset();
  assert(!t.tie&&!t.finished&&t.limit===4&&t.bags.length===0)
});
test('worker-free, frame-independent contacts and a beatable computer using the same physics',()=>{
  const play=(seed,step)=>{
    const g=new BagGame('cpu',seed);
    for(let i=0;i<4;i++){
      const wind=g.wind;
      assert(!g.cpu);
      const high=g.bags.some(b=>b.phase==='board'&&Math.abs(b.x)<.16&&b.p>.49);
      throwOne(g,aim(-drift(high,wind)*.01,B.hole,high),step);
      assert(g.cpu&&g.wind===wind);
      throwOne(g,g.computer(),step)
    }
    assert(g.finished&&!g.cpu&&g.bags.length===8);
    for(const side of [0,1]){
      assert.equal(g.points[side],g.bags.reduce((s,b)=>s+(b.side===side?value(b):0),0))
    }
    return {bags:g.bags,won:g.winner,score:g.points}
  };
  let wins=0,blue=0;
  for(let k=1;k<=64;k++){
    const a=play(k*17981,.0166),b=play(k*17981,.147);
    assert.deepEqual(a,b);
    if(a.won===0)wins++;
    blue+=a.score[1]
  }
  assert(wins>=32);
  assert(blue/64>3&&blue/64<10)
});
test('misses clear the frame, and bags left on the board do not stack inside one another',()=>{
  const half=B.width/2;
  for(let i=0;i<160;i++){
    const g=new BagGame('pair',17728*i+9871);
    for(let j=0;j<8;j++){
      throwOne(g,aim((g.next()-.5)*.945,g.next()*1.404,g.next()>.5));
      const top=[];
      for(const b of g.bags){
        if(b.phase==='board'){
          assert(top.every(o=>Math.hypot(b.x-o.x,b.p-o.p)>=.133));top.push(b)
        }else if(b.phase==='miss'){
          assert(Math.abs(b.x)>half+.069||b.p<-.069||b.p>B.length+.06)
        }
      }
    }
  }
});
