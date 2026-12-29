// Backyard Games, Terrace at Memorial Union, Aug 9 2026.
// https://union.wisc.edu/events-and-activities/event-calendar/event/backyard-games
// https://www.playcornhole.org/pages/rules describes the 2' x 4' target,
// 6" hole 9" from the top, casual 12–15' spacing and cancellation scoring.
// UW's October Family Weekend photo shows an aqua board and red bags on
// the lawn east of the Terrace. The exact spot, graphics, throw physics
// and changing breeze for this one-inning version are estimates.
// https://news.wisc.edu/family-weekend-a-time-to-share-campus-fun/familyweekend_terrace22_5818/
const inch=.0254;
const width=24*inch,length=48*inch,front=3*inch,back=12*inch;
const sin=(back-front)/length,cos=Math.sqrt(1-sin*sin);
const gap=15*12*inch,hole=length-9*inch,radius=3*inch;
export const BOARD={width,length,front,back,sin,cos,gap,hole,radius,size:6*inch};
// Looking west from Lakefront Green, the lake is on the right.
// https://www.alumnipark.com/map/
// Fit one plane to the two footprints on the 2 m terrain grid. Pitch
// and bank are in radians.
export const COURT={x:96.6,y:.955,z:11.6,yaw:270,tilt:.00531,bank:-.02047};
export const BAGS_SPOT={x:101.38,z:10.95,yaw:263,pitch:-14};
export function atBags({x,z,foot}){
  // Follow the Howard Temin Lakeshore Path on the north side. Someone
  // walking along its middle can see the prompt without crossing the lawn.
  return x>COURT.x-3.2&&x<BAGS_SPOT.x+3.4&&Math.abs(foot-COURT.y)<.31&&
    z>5.22+.276*(x-COURT.x)&&z<COURT.z+3
}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const top=p=>front+p*sin;
const half=.0205,g=9.81,hz=180,dt=1/hz;
const launch=-gap/cos+.166;
const cross=[.142,.093,.193,-.061,-.172,-.252,.248,-.204,.034,-.307,.303];

export function aim(x=0,p=.857,loft=false){
  return {x:clamp(x,-.47,.47),p:clamp(p,-.04,length+.19),loft:!!loft}
}

// Local x is right, p is distance up the board (world z = -p*cos).
// Choose a launch velocity from the calm-air rest target. Fit the carry
// to the same friction and transfer law as an actual board contact.
// Nothing pins the bag to that spot. Wind, a blocker or the rim can
// send it elsewhere, and the computer makes exactly the same throw.
const transfer=high=>high?.161:.459;
const friction=high=>(high?.674:.474)*g*cos;
function slide(vx,vp,vy,high){
  const k=transfer(high);
  return [vx*k,(vp*cos*cos+vy*sin)*k]
}
export function pitch(target,side,wind){
  const {x,p,loft}=target;
  const start=side?-.427:.427;
  const t=loft?1.028:.808,y=.757;
  let dx=x,dp=p,velocity;
  for(let i=0;i<7;i++){
    const vx=(dx-start)/t,vp=(dp-launch)/t,vy=(top(dp)+half-y)/t+.5*g*t;
    const [u,v]=slide(vx,vp,vy-g*t,loft);
    const k=.5*Math.hypot(u,v)/(friction(loft)+sin*g);
    velocity={vx,vp,vy};
    dx=x-k*u;dp=p-k*v
  }
  return {x:start,p:launch,y,...velocity,t,loft,wind,side}
}
export function drift(loft,wind){
  // Approximate crosswind at the hole including the first part of the slide.
  return Math.round(100*wind*(loft?.536:.388))
}
export function flight(b,t){
  return {x:b.x+b.vx*t+.5*b.wind*t*t,p:b.p+b.vp*t,y:b.y+b.vy*t-.5*g*t*t}
}

function rolling(b){return b.phase!=='hole'&&b.phase!=='board'&&b.phase!=='miss'}
const extent=(b,x,p)=>{
  const s=Math.sin(b.angle),c=Math.cos(b.angle);
  return .024+.048*(Math.abs(x*c+p*s)+Math.abs(x*s-p*c))
};
function stop(b,phase){
  b.phase=phase;
  b.vx=b.vp=b.vy=b.spin=0
}
function advance(b,emit){
  const {vx,vp,vy}=b;
  const h=b.phase==='air'?Math.min(dt,b.t-b.age):dt;
  b.x+=vx*h;b.p+=vp*h;
  b.angle+=b.spin*h;
  b.age+=h;
  if(b.phase==='air'||b.phase==='off'){
    b.y+=(vy-.5*g*h)*h;
    b.vy-=g*h;
    if(b.phase==='air'){
      b.x+=.5*b.wind*h*h;b.vx+=b.wind*h;
      const y=top(b.p)+half;
      if(b.age>=b.t){
        const contact=Math.abs(b.x)<width*.5&&b.p>=0&&b.p<=length;
        b.phase=contact?'slide':'off';
        if(contact){
          b.y=y;b.age=0;
          [b.vx,b.vp]=slide(b.vx,vp,b.vy,b.loft);
          b.vy=0;b.spin*=.27;
          emit('land',b)
        }
      }
    }
    if(b.phase==='off')clearFrame(b);
    if(b.phase==='off'&&b.y<=half){
      b.y=half;b.vx*=.19;b.vp*=.19;b.vy=0;b.spin*=.23;
      b.phase='skid';b.age=0;
      emit('ground',b)
    }
    return
  }
  if(b.phase==='drop'){
    b.x*=.812;b.p+=(hole-b.p)*.19;
    b.y-=dt*(.19+g*b.age);
    if(b.age>=.236)stop(b,'hole');
    return
  }
  const on=b.phase==='slide';
  const speed=Math.hypot(vx,vp);
  const drag=on?friction(b.loft):g*.78;
  // The cloth cannot slide back by itself once static friction takes over.
  if(speed<=(drag+sin*g)*dt){
    stop(b,on?'board':'miss')
  }else{
    const k=1-dt*drag/speed;
    b.vx=vx*k;b.vp=vp*k-(on?dt*sin*g:0);
    b.spin*=.96
  }
  b.x+=.5*(b.vx-vx)*dt;b.p+=.5*(b.vp-vp)*dt
  if(!on)clearFrame(b)
}
// A miss can tumble down a rail, but must not finish inside the frame.
function clearFrame(b){
  const edge=Math.abs(b.x)-width*.5;
  const distance=Math.max(-b.p,b.p-length,edge);
  if(distance>.084)return;
  const r=.084*clamp((top(b.p)+half-b.y)/Math.max(.063,top(b.p)),0,1);
  if(distance>=r)return;
  if(distance===edge){
    const k=Math.sign(b.x);
    b.x=k*(width*.5+r);
    if(b.vx*k<0)b.vx*=-.21
  }else if(b.p<length*.5){
    b.p=-r;
    if(b.vp>0)b.vp*=-.15
  }else{
    b.p=length+r;
    if(b.vp<0)b.vp*=-.21
  }
}
function rollOn(b){return b.phase==='board'||b.phase==='slide'}
function check(b,emit){
  if(!rollOn(b))return;
  b.y=top(b.p)+half;
  if(Math.abs(b.x)>width*.5||b.p>length||b.p<0){
    b.phase='off';b.age=0;
    b.vy=Math.min(0,b.vp*sin);
    return
  }
  const d=Math.hypot(b.x,b.p-hole);
  if(d<radius&&d<.058-.0047*Math.hypot(b.vp,b.vx)){
    stop(b,'drop');b.age=0;
    b.spin=b.side?2.72:-2.72;
    emit('in',b)
  }
}
function hit(a,b,emit){
  if(!rollOn(a)||!rollOn(b))return;
  let x=b.x-a.x,p=b.p-a.p;
  const d=Math.hypot(x,p);
  if(d>.187)return;
  if(d>.001){x/=d;p/=d}
  else{x=0;p=b.phase==='board'?1:-1}
  const overlap=extent(a,x,p)+extent(b,x,p)-.008-d;
  if(overlap<=0)return;
  a.x-=x*overlap*.5;a.p-=p*overlap*.5;
  b.x+=x*overlap*.5;b.p+=p*overlap*.5;
  const closing=(a.vx-b.vx)*x+(a.vp-b.vp)*p;
  if(closing<.003)return;
  // A very inelastic encounter. Most of the energy becomes creases,
  // but the bag that was at rest can still tip into or over the hole.
  const impulse=.56*closing;
  for(const [bag,k] of [[a,-1],[b,1]]){
    bag.phase='slide';bag.vx+=k*x*impulse;bag.vp+=k*p*impulse;
    bag.spin+=k*x*impulse*3.4
  }
  if(closing>.29)emit('bump',a)
}

export const value=b=>b.phase==='hole'?3:b.phase==='board'?1:0;
export class BagGame{
  constructor(mode='cpu',seed=Math.random()*4294967296){
    this.random=seed>>>0;
    this.mode=mode;
    this.reset()
  }
  next(){
    this.random=(Math.imul(1664525,this.random)+1013904223)>>>0;
    return this.random/4294967296
  }
  reset(tie=false){
    this.tie=tie;
    this.turn=0;this.bags=[];this.points=[0,0];this.outcome=null;
    this.playing=false;this.finished=false;this.remainder=0;
    this.limit=tie?1:4;
    this.winds=[];
    // Both players get the same breeze on their first, second, ... throws.
    const n=Math.floor(this.next()*cross.length),k=this.next()<.5?-1:1;
    for(let i=0;i<this.limit;i++){
      this.winds.push(i===0&&!tie?k*.045:cross[(n+i*3)%cross.length]*k)
    }
  }
  get solo(){return this.mode==='solo'}
  get index(){return this.solo?this.bags.length:Math.floor(this.bags.length/2)}
  get wind(){return this.playing?this.bags.at(-1).wind:this.winds[Math.min(this.index,this.limit-1)]}
  get cpu(){return !this.finished&&this.turn===1&&this.mode==='cpu'}
  get winner(){
    if(!this.finished||this.solo||this.points[0]===this.points[1])return null;
    return this.points[0]>this.points[1]?0:1
  }
  get margin(){return Math.abs(this.points[0]-this.points[1])}
  emit=(type,bag)=>{this.onEvent?.(type,bag)};
  toss(target){
    if(this.playing||this.finished||!Number.isFinite(target?.x+target?.p))return false;
    const {turn}=this;
    const b=pitch(aim(target.x,target.p,target.loft),turn,this.wind);
    Object.assign(b,{angle:this.next()*Math.PI,spin:(3.5+this.next()*2)*(turn?-1:1),
      phase:'air',age:0,time:0});
    this.old=this.points.slice();
    this.bags.push(b);
    this.outcome=null;
    this.remainder=0;this.playing=true;
    this.emit('throw',b);
    return true
  }
  step(seconds){
    if(!this.playing||!Number.isFinite(seconds)||seconds<=0)return;
    this.remainder+=Math.min(5,seconds);
    const {bags,emit}=this,b=bags.at(-1);
    while(this.playing&&this.remainder+1e-10>=dt){
      this.remainder-=dt;
      b.time+=dt;
      for(const bag of bags)if(rolling(bag))advance(bag,emit);
      // Resolve the hit before testing the hole. A high toss landing
      // directly on a rim blocker has to dislodge or deflect off it.
      for(let i=1;i<bags.length;i++)for(let j=0;j<i;j++)hit(bags[i],bags[j],emit);
      for(const bag of bags)check(bag,emit);
      if(!bags.some(rolling))this.settle(b)
    }
  }
  settle(b){
    this.playing=false;
    this.points.fill(0);
    for(const bag of this.bags)this.points[bag.side]+=value(bag);
    this.outcome={side:b.side,points:value(b),extra:this.points[b.side]-this.old[b.side]-value(b),
      other:this.points[1-b.side]-this.old[1-b.side]};
    if(!this.solo)this.turn=1-b.side;
    if(this.index===this.limit)this.finished=true
  }
  computer(){
    // A low blocker encourages a soft direct throw. An open lane encourages
    // a slide. Compensation is approximate and no future results are read.
    const blocked=this.bags.some(b=>b.phase==='board'&&b.p>.52&&b.p<hole+.02&&Math.abs(b.x)<.16);
    const high=this.next()<(blocked?.89:.29);
    const adjust=drift(high,this.wind)*.0074;
    const x=(this.next()-.5)*.192-adjust;
    const p=hole+(this.next()-.56)*(high?.24:.31);
    return aim(x,p,high)
  }
}
