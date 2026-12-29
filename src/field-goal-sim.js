// Camp Randall faces roughly north. Metres, with the north end line at Z=0.
// For college goal clearance and field dimensions see Rule 1, Section 2
// https://ncaapublications.com/products/2026-ncaa-football-rules-book
// The drill, wind, strike speeds, drag and bounce coefficients are estimates.
export const YARD=.9144,HALF_FIELD=24.384,HASH=6.096;
export const POST=.054,BAR=3.048,CLEAR=2.8194,UPRIGHT=12.192;
export const LONG=.141,SHORT=.085,STEP=1/240;
export const RAD=Math.PI/180,MPH=.44704;
export const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
export const drills=[
  // Ball distance to the end line, hash position, crosswind and headwind (mph).
  {yards:23,hash:0,wind:2,head:0},
  {yards:31,hash:-1,wind:-7,head:-3},
  {yards:38,hash:1,wind:10,head:4},
  {yards:44,hash:-.5,wind:12,head:-2},
  {yards:50,hash:1,wind:-13,head:5}
];
export const start=round=>({x:round.hash*HASH,z:round.yards*YARD});
export const initial=()=>({aim:0,power:48});
export const target=(round,aim)=>Math.tan(aim*RAD)*round.yards*YARD;
export const windText=round=>Math.abs(round.wind)+' mph '+(round.wind>0?'right':'left')+
  (round.head?' · '+Math.abs(round.head)+' mph '+(round.head>0?'headwind':'tailwind'):'');
const speed=power=>15+power*.198;
const pitch=power=>(36-.036*power)*RAD;
const bound=(v,lo,hi)=>Number.isFinite(v)?clamp(v,lo,hi):lo;
export function shotFor(aim,power){
  return {aim:bound(aim,-14,14),power:bound(power,0,100)}
}
export function release(round,shot){
  const p=start(round);
  const bearing=Math.atan2(target(round,shot.aim)-p.x,p.z);
  const power=speed(shot.power),ang=pitch(shot.power),planar=power*Math.cos(ang);
  return {
    ...p,y:LONG,vx:Math.sin(bearing)*planar,vy:power*Math.sin(ang),vz:-Math.cos(bearing)*planar,
    spin:2*Math.PI*(2.08+shot.power*.0147),angle:-.154,bearing,t:0
  }
}
// Support distance of the rotating prolate ball along a collision normal.
export function radius(b,nx,ny,nz){
  const a=Math.cos(b.angle)*ny+Math.sin(b.angle)*(nz*Math.cos(b.bearing)-nx*Math.sin(b.bearing));
  return Math.sqrt(SHORT*SHORT+(LONG*LONG-SHORT*SHORT)*a*a)
}
// Wind affects only velocity relative to the air. A rotating ball presents
// a changing area to the airflow. Use a mild average lift for backspin.
function advance(b,round){
  const x=b.vx-round.wind*MPH,y=b.vy,z=b.vz-round.head*MPH;
  const v=Math.hypot(x,y,z);
  const drag=(.0119+.0023*Math.cos(2*b.angle))*v;
  const ax=-drag*x,ay=-9.80665-drag*y+.00086*v*b.spin,az=-drag*z;
  b.x+=STEP*(b.vx+STEP*.5*ax);b.vx+=STEP*ax;
  b.y+=STEP*(b.vy+STEP*.5*ay);b.vy+=STEP*ay;
  b.z+=STEP*(b.vz+STEP*.5*az);b.vz+=STEP*az;
  b.angle+=STEP*b.spin;b.spin*=1-.032*STEP;b.t+=STEP
}
function impact(b,post){
  const x=post?post*(CLEAR+POST):clamp(b.x,-CLEAR-POST,CLEAR+POST);
  const y=post?clamp(b.y,BAR-POST,UPRIGHT):BAR-POST;
  const dx=b.x-x,dy=b.y-y,n=Math.hypot(dx,dy,b.z);
  if(n>LONG+POST||n<1e-7)return false;
  const nx=dx/n,ny=dy/n,nz=b.z/n;
  const depth=POST+radius(b,nx,ny,nz)-n;
  const closing=b.vx*nx+b.vy*ny+b.vz*nz;
  if(depth<0||closing>=0)return false;
  b.x+=depth*nx;b.y+=depth*ny;b.z+=depth*nz;
  b.vx=.86*b.vx-1.35*closing*nx;
  b.vy=.86*b.vy-1.35*closing*ny;
  b.vz=.86*b.vz-1.35*closing*nz;
  b.spin*=-.57;
  return true
}
// Precompute the path once per strike. Animation, skip, replay and score
// all sample this same path, even when frame times fluctuate.
export function kick(round,input){
  const shot=shotFor(input.aim,input.power),b=release(round,shot);
  const track=[{...b}];
  let peak=b.y,contact=null,result=null,ground=null,bounces=0;
  const finish=(code,offset=0)=>{result={code,offset,good:code==='good',x:b.x,y:b.y,z:b.z,at:b.t}};
  for(let i=0;i<7/STEP;i++){
    const last=track[track.length-1];
    advance(b,round);peak=Math.max(peak,b.y);
    if(!result){
      if(Math.abs(b.z)<.23&&b.y>BAR-.25){
        const post=Math.sign(b.x);
        const hit=impact(b,0)?'bar':post&&impact(b,post)?'post':null;
        if(hit&&!contact){
          contact={type:hit,at:b.t,x:b.x,y:b.y,z:b.z};
          if(b.vz>=0)finish(hit)
        }
      }
      if(!result&&last.z>=0&&b.z<0){
        const f=last.z/(last.z-b.z);
        const x=mix(last.x,b.x,f),y=mix(last.y,b.y,f);
        const high=y-BAR-radius(b,0,1,0);
        const wide=Math.abs(x)+radius(b,1,0,0)-CLEAR;
        if(high<0)finish(contact?.type||'low',-high);
        else if(wide>0)finish(contact?.type||(x>0?'right':'left'),wide);
        else finish('good',Math.min(high,-wide));
        result.x=x;result.y=y;result.z=0
      }
    }
    const h=radius(b,0,1,0);
    if(b.y<h&&b.vy<0){
      if(!result)finish(contact?.type||'short',Math.max(0,b.z));
      if(!ground)ground=b.t;
      b.y=h;b.vy=-b.vy*.43;b.vx*=.71;b.vz*=.72;b.spin*=-.57;bounces++
    }
    track.push({...b});
    // Stop at the catch net or after the initial bounce.
    if(result&&(b.t-result.at>=.67||b.z< -6.4||bounces>2))break
  }
  if(!result)finish(contact?.type||'short',Math.max(0,b.z));
  if(contact)result.contactX=contact.x;
  result.center=result.good&&!contact&&Math.abs(result.x)<=YARD&&result.y>=BAR+1.2192&&result.y<=BAR+6.096;
  return {shot,round,track,contact,ground,peak,result,duration:b.t}
}
export function at(path,time){
  const idx=clamp(time/STEP,0,path.track.length-1);
  const i=Math.floor(idx),p=path.track[i],n=path.track[i+1]||p,f=idx-i;
  return {x:mix(p.x,n.x,f),y:mix(p.y,n.y,f),z:mix(p.z,n.z,f),
    angle:mix(p.angle,n.angle,f),bearing:p.bearing}
}
export class FieldGoalGame{
  constructor(players=1){this.reset(players)}
  reset(players=this.players){
    this.players=players===2?2:1;
    this.index=this.turn=0;this.phase='ready';
    this.results=[];this.scores=[0,0];this.center=[0,0];
    this.shot=initial();this.path=null;this.time=0;this.replay=false
  }
  get round(){return drills[this.index]}
  get score(){return this.scores[this.turn]}
  get finished(){return this.results.length===drills.length*this.players}
  get winner(){
    const d=this.scores[0]-this.scores[1]||this.center[0]-this.center[1];
    return !this.finished||this.players===1||!d?null:d>0?0:1
  }
  outcome(i,side=this.turn){return this.results[i*this.players+side]}
  get airing(){return this.phase==='flight'}
  adjust(aim,power){
    if(this.phase==='ready')this.shot=shotFor(aim,power)
  }
  launch(){
    if(this.phase!=='ready')return false;
    this.path=kick(this.round,this.shot);this.time=0;
    this.phase='flight';this.replay=false;
    return true
  }
  replayKick(){
    if(!this.path||this.airing)return false;
    this.time=0;this.replay=true;this.phase='flight';return true
  }
  advance(seconds){
    if(!this.airing||!Number.isFinite(seconds))return false;
    this.time=Math.min(this.path.duration,this.time+Math.max(0,seconds));
    if(this.time<this.path.duration)return false;
    if(!this.replay){
      this.results.push(this.path.result);
      if(this.path.result.good)this.scores[this.turn]+=3;
      if(this.path.result.center)this.center[this.turn]++
    }
    this.phase=this.finished?'finished':'result';
    return true
  }
  next(){
    if(this.phase!=='result')return false;
    this.index=Math.floor(this.results.length/this.players);
    this.turn=this.results.length%this.players;this.time=0;this.phase='ready';this.replay=false;this.path=null;
    this.shot=initial();return true
  }
}
