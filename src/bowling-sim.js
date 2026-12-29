import {Vector3 as V,Quaternion} from 'three';
import {Scorecard} from './bowling-score.js';

// SI units. Lane four is centred at x=0. A delivery travels toward -Z
// from the foul line to pin 1. The centres form an equilateral triangle.
export const LENGTH=18.288,HALF=.5334,R=.108;
export const RACK=[];
for(let row=0;row<4;row++)for(let col=0;col<=row;col++)
  RACK.push({x:(col-row*.5)*.3048,z:-row*Math.sqrt(3)*.1524});
export const STEP=1/240;
export const center=.145;
export const sweepTime=1.68;
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export const defaults=()=>({aim:0,power:74,hook:0});
export const speedFor=power=>4.85+power*.048;
const origin=.115;
const clip=(v,lo,hi)=>Number.isFinite(v)?clamp(v,lo,hi):0;
export function shotFor({aim,power,hook}){
  return {aim:clip(aim,-.78,.78),power:clip(power,0,100),hook:clip(hook,-100,100)}
}
// The oil holds the line until the back of the lane. Side roll grips
// progressively on the dry boards. The same path drives aiming and ball
// motion up to the first physical impact. Slower throws hook farther.
export function track(shot,t){
  const side=shot.hook*.00247*(8/speedFor(shot.power))**1.4;
  const s=Math.max(0,(t-.56)/.44);
  return origin+(shot.aim-origin)*t+side*s*s*(1.22-.22*s)
}
export const lineFor=(x,shot)=>clamp(shot.aim+x-track(shot,1),-.78,.78);

// Convex sections of an ordinary tenpin. The wide belly, narrow neck,
// head and base can all transfer momentum independently. Each rigid
// body pivots about its mass centre, not the centre of the mesh.
const shape=[
  [.026,.027],[.051,.044],[.082,.057],[.11,.0604],[.135,.056],
  [.158,.049],[.184,.039],[.209,.029],[.238,.024],[.265,.025],
  [.298,.0315],[.324,.037],[.343,.0379]
];
function body(id,mass,inertia,sections){
  return {id,im:1/mass,ii:1/inertia,p:new V(),v:new V(),w:new V(),up:new V(0,1,0),
    q:new Quaternion(),sections:sections.map(([height,r])=>({h:height,r,x:0,y:0,z:0}))}
}
function reset(b,x,y,z){
  b.p.set(x,y,z);b.q.identity();b.up.set(0,1,0);
  b.v.set(0,0,0);b.w.set(0,0,0);
  b.live=true;b.sleep=true;b.out=false;bounds(b)
}
function bounds(b){
  const {p,up}=b;
  for(const s of b.sections){
    s.x=p.x+up.x*s.h;s.y=p.y+up.y*s.h;s.z=p.z+up.z*s.h
  }
}
function rotate(b,dt){
  const {w,q}=b;
  const u=w.x*dt*.5,v=w.y*dt*.5,h=w.z*dt*.5;
  q.set(q.x+u*q.w+v*q.z-h*q.y,q.y+v*q.w+h*q.x-u*q.z,q.z+h*q.w+u*q.y-v*q.x,
    q.w-u*q.x-v*q.y-h*q.z).normalize();
  b.up.set(0,1,0).applyQuaternion(q)
}
const yAxis=new V(0,1,0),normal=new V(),hit=new V(),armA=new V(),armB=new V();
const relative=new V(),scratch=new V(),tangent=new V(),torqueA=new V(),torqueB=new V();
function velocity(a,b){
  relative.crossVectors(a.w,armA).add(a.v);
  if(b)relative.sub(scratch.crossVectors(b.w,armB)).sub(b.v)
}
function effective(a,b,n){
  let k=a.im+torqueA.crossVectors(armA,n).lengthSq()*a.ii;
  if(b)k+=b.im+torqueB.crossVectors(armB,n).lengthSq()*b.ii;
  return k
}
function impulse(a,b,n,j){
  a.v.addScaledVector(n,j*a.im);a.w.addScaledVector(torqueA,j*a.ii);
  if(b){
    b.v.addScaledVector(n,-j*b.im);b.w.addScaledVector(torqueB,-j*b.ii)
  }
}
// A short sequential impulse solve, including contact point velocities,
// Coulomb friction and a separate positional correction for resting pins.
// Scalar inertias approximate rotation about each pin's transverse axis.
function solve(a,b,n,depth,e,friction){
  armA.subVectors(hit,a.p);
  if(b)armB.subVectors(hit,b.p);
  velocity(a,b);
  const closing=-relative.dot(n);
  if(closing>0){
    const j=closing*(closing<.38?1:1+e)/effective(a,b,n);
    impulse(a,b,n,j);
    velocity(a,b);
    tangent.copy(relative).addScaledVector(n,-relative.dot(n));
    const speed=tangent.length();
    if(speed>.0001){
      tangent.multiplyScalar(1/speed);
      const limit=friction*j;
      impulse(a,b,tangent,-Math.min(limit,speed/effective(a,b,tangent)))
    }
  }
  const amount=Math.max(0,depth-.00007)*.77/(a.im+(b?.im||0));
  a.p.addScaledVector(n,amount*a.im);
  if(b)b.p.addScaledVector(n,-amount*b.im);
  return Math.max(0,closing)
}
function collide(a,b){
  if(a.p.distanceToSquared(b.p)>.52**2)return -1;
  let penetration=0;
  for(const s of a.sections)for(const t of b.sections){
    const dx=s.x-t.x,dz=s.z-t.z,r=s.r+t.r;
    if(Math.abs(dx)>=r||Math.abs(dz)>=r)continue;
    const dy=s.y-t.y,q=dx*dx+dy*dy+dz*dz;
    if(q>=r*r||q<1e-13)continue;
    const d=Math.sqrt(q);
    if(r-d<=penetration)continue;
    penetration=r-d;
    normal.set(dx/d,dy/d,dz/d);
    hit.set(t.x,t.y,t.z).addScaledVector(normal,t.r-penetration*.5)
  }
  if(!penetration)return -1;
  a.sleep=b.sleep=false;
  return solve(a,b,normal,penetration,a.id<0?.48:.59,.19)
}
function support(pin,deck){
  let value=0;
  // Lowest point of the pin's small, flat foot. As it leans, support
  // passes the centre of gravity and the pin can tip rather than slide.
  const {up,p}=pin,sin=Math.hypot(up.x,up.z);
  hit.copy(p).addScaledVector(up,-center);
  if(sin>.00001){
    const k=.026*up.y/sin;
    hit.x+=k*up.x;hit.z+=k*up.z;hit.y-=.026*sin
  }
  if(hit.y<deck)value=solve(pin,null,yAxis,deck-hit.y,.09,.35);
  for(const s of pin.sections){
    const d=deck+s.r-s.y;
    if(d<=0)continue;
    hit.set(s.x,deck,s.z);
    value=Math.max(value,solve(pin,null,yAxis,d,.21,.36))
  }
  return value
}
function loose(b){
  b.v.y-=9.81*STEP;b.p.addScaledVector(b.v,STEP);
  if(b.id>=0){
    if(b.w.lengthSq()>75**2)b.w.setLength(75);
    b.w.multiplyScalar(.997);
    if(b.p.y<.092)b.v.multiplyScalar(.995)
  }
  rotate(b,STEP)
  // The pinsetter's underside and kickbacks contain a high messenger.
  if(b.p.z<.45&&b.p.y>.5){
    const top=b.id<0?R:Math.max(.038+.198*b.up.y,.027-.119*b.up.y,.066);
    if(b.p.y+top>.768){b.p.y=.768-top;b.v.y=-Math.abs(b.v.y)*.24}
  }
}

export class BowlingGame{
  constructor(players=1,frames=3){
    this.ball=body(-1,6.35,.4*6.35*R*R,[[0,R]]);
    this.pins=RACK.map((_,i)=>body(i,1.56,.0138,shape.map(([y,r])=>[y-center,r])));
    this.reset(players,frames)
  }
  reset(players=1,frames=3){
    this.card=new Scorecard(players,frames);
    this.result=null;
    this.ready(true)
  }
  get turn(){return this.card.turn}
  get finished(){return this.phase==='finished'}
  get moving(){return this.phase==='rolling'||this.phase==='sweep'}
  get standing(){return this.pins.filter(b=>b.live)}
  ready(fresh){
    for(const p of this.pins){
      if(fresh)reset(p,RACK[p.id].x,center,RACK[p.id].z);
      else if(p.out)p.live=false;
      else if(p.live)reset(p,p.p.x,center,p.p.z)
    }
    reset(this.ball,origin,R,LENGTH);
    this.phase='ready';this.time=this.elapsed=this.accumulator=0;
    this.touched=this.gutter=this.past=false;
    this.first=null;this.impact=null;this.contacts=0
  }
  roll(value=defaults()){
    if(this.phase!=='ready')return false;
    this.shot=shotFor(value);
    this.speed=speedFor(this.shot.power);
    this.ball.sleep=false;this.phase='rolling';
    this.player=this.turn;this.time=0;
    this.onEvent?.('release',this.speed,0);
    return true
  }
  step(seconds){
    if(!this.moving||!Number.isFinite(seconds)||seconds<=0)return;
    this.accumulator+=seconds;
    while(this.moving&&this.accumulator+1e-10>=STEP){
      this.accumulator-=STEP;
      this.elapsed+=STEP;this.time+=STEP;
      if(this.phase==='rolling')this.advance();
      else if(this.time>=sweepTime){
        if(this.card.finished)this.phase='finished';
        else this.ready(this.result.fresh)
      }
    }
  }
  freeRoll(){
    const {ball:b,shot}=this;
    const s=this.speed-.43*this.time;
    const z=b.p.z-s*STEP;
    let x=track(shot,1-z/LENGTH);
    if(!this.gutter&&Math.abs(x)>HALF){
      this.gutter=Math.sign(x);
      this.drop=z;
      this.onEvent?.('gutter',s,x)
    }
    if(this.gutter){
      const d=Math.min(1,(this.drop-z)/.52);
      x=this.gutter*(HALF+.11*d+.02*Math.sin((this.drop-z)*9)*d);
      b.p.y=R-.094*d
    }
    b.v.set((x-b.p.x)/STEP,0,-s);
    b.p.x=x;b.p.z=z;
    b.w.set(-s/R,this.shot.hook*.19,-b.v.x/R);
    rotate(b,STEP)
  }
  advance(){
    const {ball,pins}=this;
    if(!this.past){
      if(!this.touched)this.freeRoll();
      else{
        loose(ball);
        if(ball.p.y<R){
          ball.p.y=R;
          if(ball.v.y<0)ball.v.y*=-.17
        }
      }
      if(ball.p.z< -1.16||Math.abs(ball.p.x)>.792){
        this.past=true;ball.live=false;
        if(this.impact===null)this.impact=this.time
      }
    }
    if(this.impact===null&&ball.p.z>.24)return;
    for(const p of pins)if(p.live&&!p.sleep)loose(p);
    for(let it=0;it<3;it++){
      bounds(ball);
      for(const p of pins)if(p.live)bounds(p);
      for(let i=0;i<pins.length;i++){
        const a=pins[i];
        if(!a.live)continue;
        if(!this.gutter&&!this.past){
          const speed=collide(ball,a);
          if(speed>=0){
            if(!this.touched){
              this.touched=true;this.first=a.id;this.impact=this.time
            }
            if(speed>.35)this.onEvent?.('ball',speed,a.p.x)
          }
        }
        for(let j=0;j<i;j++){
          const b=pins[j];
          if(!b.live||a.sleep&&b.sleep)continue;
          const speed=collide(a,b);
          if(speed>.36){this.contacts++;this.onEvent?.('pin',speed,b.p.x)}
        }
        if(a.sleep)continue;
        const pit=a.p.z<-.93,side=Math.abs(a.p.x)>HALF;
        const speed=support(a,pit?-.32:side?-.091:0);
        if(speed>.95)this.onEvent?.('deck',speed,a.p.x);
        if(pit||side)a.out=true;
        if(Math.abs(a.p.x)>.716){
          a.p.x=.716*Math.sign(a.p.x);a.v.x=-a.v.x*.48
        }
        if(a.p.z< -1.39){
          a.p.z=-1.39;a.v.z=Math.abs(a.v.z)*.15;a.out=true
        }
      }
    }
    if(this.impact!==null){
      const moving=pins.some(b=>b.live&&!b.out&&!b.sleep&&b.up.y>.47&&
        (b.v.lengthSq()>.16||b.w.lengthSq()>3));
      const since=this.time-this.impact;
      if(since>(this.touched?moving?1.85:1.18:.23)||this.time>6.5)this.score()
    }
  }
  score(){
    let count=0;
    for(const p of this.pins)if(p.live){
      if(p.out||p.up.y<.78||p.p.y<.117){p.out=true;count++}
    }
    const result=this.result=this.card.add(count);
    result.gutter=!!this.gutter;
    result.left=this.pins.filter(p=>p.live&&!p.out).map(p=>p.id);
    this.phase='sweep';this.time=0;
    this.onEvent?.('sweep',count,0)
  }
}
