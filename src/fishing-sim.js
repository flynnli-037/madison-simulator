import {clamp,mix,TAU} from './geo.js';
import {castLane,throwDistance,boatApproaching,linePoint,runWidth,fishingDepth} from './fishing-water.js';
import {AnglerLog,fishAt,pickFish,waterAt,tackleById,fieldNote} from './fishing-catch.js';
import {FishingTrip} from './fishing-trip.js';
import {lakeDepth} from './mendota-depth.js';

const {sin,cos,exp,sqrt,max,min}=Math;
const ease=(a,b,rate,dt)=>mix(a,b,1-exp(-rate*dt));
export const liftTime=1.86, releaseTime=1.58;
const whipTime=.248, releaseReach=2.436;
export function loadRod(seconds,force){
  const t=clamp(seconds/.23);
  return (.47+.44*force)*t*t*(3-2*t)
}
const slackTime=2.24, strainTime=1.28;

// One input has a different job in each part of a cast. Only a fresh
// press sets the hook. Holding through a strike cannot hook by accident.
export class FishingLine{
  constructor(world,{log=new AnglerLog(),random=Math.random,notify=()=>{}}={}){
    this.world=world;this.log=log;this.random=random;this.notify=notify;
    this.trip=new FishingTrip(log.storage);
    this.clock=0;this.spool=0;this.payout=0;this.casts=0;this.late=false;this.phase='stowed';
    this.reset()
  }
  get lure(){return this.trip.stop?tackleById(this.trip.stop.lure):this.log.lure}
  get complete(){return this.trip.won&&this.phase==='ready'}
  get guided(){return !!this.trip.stop||!this.log.total}
  get active(){return this.phase!=='stowed'}
  get aiming(){return this.phase==='ready'||this.phase==='charging'}
  get hooked(){return this.phase==='fight'}
  get inNet(){return this.phase==='lifting'||this.phase==='landed'||this.phase==='release'}
  get canRecall(){return this.phase==='retrieve'||this.phase==='flight'||this.phase==='strike'}
  get running(){return this.run>0}
  get floating(){
    return this.phase==='retrieve'&&this.depth<.026&&
      (this.lure.id==='popper'||this.lure.id==='crank')
  }
  get safe(){return this.tension>.17&&this.tension<.87}
  get power(){
    if(this.phase!=='charging')return this.force;
    return clamp(.18+this.age*.79)
  }
  // A tap casts to the ready marker. Only an intentional hold uses
  // the power meter, including for the marker while finger-down.
  get castPower(){return this.phase==='charging'&&this.age<.19?.68:this.power}
  get projected(){
    return this.lane?throwDistance(this.lane,this.lure,this.castPower):0
  }
  get biteLeft(){return this.phase==='strike'?clamp(1-this.age/this.window):0}
  get flight(){
    return this.phase==='flight'?clamp((this.age-whipTime)/this.airTime):1
  }
  point(out={}){
    if(!this.lane)return;
    const d=this.aiming?this.projected:this.distance;
    out.y=-this.depth;
    return linePoint(this.lane,d,this.side,out)
  }
  set(phase,event=phase){
    this.phase=phase;this.age=0;
    if(event){this.trip.record(event,this);this.notify(event,this)}
  }
  reset(){
    this.held=false;this.lane=null;this.water=null;this.fish=null;
    this.tension=0;this.slack=0;this.strain=0;this.energy=0;this.run=0;
    this.force=.68;this.drawTime=0;this.backswing=0;this.pickup=null;
    this.pull=0;this.distance=0;this.side=0;this.depth=0;
    this.velocity=0;this.reeling=0;this.kick=0;this.crest=0;this.beat=0;
    this.interest=0;this.chase=0;this.hint='';this.hintTime=0;
    this.checkAt=0;this.lastSample=-1e3;this.sampleAt=0;
    this.bottomTaps=0;this.bottomAt=-Infinity;this.onBottom=false;
    this.pullAge=10;this.pauseAge=10;this.pulls=0;this.short=0;
    this.lineLength=0;this.dive=0;this.tap=0
  }
  ready(lane=this.lane,hint=''){
    this.reset();this.set('ready','');this.aim(lane);
    if(hint)this.note(hint)
  }
  note(text,seconds=2.3){this.hint=text;this.hintTime=seconds}
  aim(lane){
    if(!this.aiming)return;
    this.lane=lane;
    if(!lane){this.water=null;return}
    if(this.clock>=this.sampleAt||Math.abs(this.lastSample-this.projected)>.54||
      Math.abs(this.lastYaw-lane.yaw)>1.35)this.sample(this.projected)
  }
  sample(distance=this.distance){
    this.water=waterAt(this.world,this.lane,distance,this.side,this.clock);
    this.lastSample=distance;this.lastYaw=this.lane.yaw;this.sampleAt=this.clock+.27;
    const y=this.aiming?min(this.water.depth*.8,.33+this.lure.dive*.55):max(0,this.depth);
    this.profile=fishAt(this.water,this.lure,y,this.late)
  }
  leave(){this.trip.begin();this.reset();this.set('stowed','')}
  select(id){
    if(this.trip.stop||this.hooked||this.inNet||this.phase==='strike')return false;
    const lure=tackleById(id);
    if(lure!==this.lure){this.log.select(lure);if(this.active)this.ready()}
    return true
  }
  recall(){
    if(!this.canRecall)return;
    this.ready(this.lane,'Line in');this.notify('recall',this)
  }
  press(){
    if(this.held)return;
    switch(this.phase){
      case 'ready':
        if(!this.lane){this.note('Turn to open water');return}
        this.pickup=null;this.hintTime=0;this.held=true;this.set('charging');break;
      case 'flight':this.held=true;break;
      case 'retrieve':
        this.held=true;
        if(!this.pulls&&this.onBottom)this.hintTime=0;
        this.short=this.pauseAge<.86&&this.pullAge<.65?this.short+1:1;
        this.pulls++;this.pullAge=0;this.tap=.19;this.kick=1;
        if(this.lure.id==='popper'){this.notify('pop',this);this.kick=1.18}
        break;
      case 'strike':this.hook();break;
      case 'fight':this.held=true;break;
      case 'landed':this.set('release');break
    }
  }
  release(cancel=false){
    if(!this.held)return;
    this.held=false;
    if(this.phase==='charging'){
      if(cancel||!this.lane){this.ready(this.lane);return}
      this.drawTime=this.age;
      this.backswing=loadRod(this.age,this.power);
      this.force=this.castPower;
      this.target=this.projected;
      this.airTime=.48+this.target*.036;
      this.height=this.lane.boat?1.395:this.lane.ground+2.239;
      this.distance=releaseReach;this.depth=-this.height;
      this.tension=.15;this.casts++;
      this.set('flight')
    }else if(this.phase==='retrieve'){
      this.pauseAge=0;
      if(cancel)this.tap=0
    }
  }
  cast(){
    const t=this.flight;
    if(t===0)return;
    this.distance=mix(releaseReach,this.target,t);
    // Vertical motion under gravity, with a raised launch from the tip.
    this.depth=-(this.height*(1-t)+4.905*this.airTime*this.airTime*t*(1-t));
    this.tension=.12+.06*sin(t*Math.PI);
    if(t<1)return;
    this.sample();this.tension=.045;
    this.set('retrieve','splash');
    this.scheduleStrike();
    if(this.held){this.held=false;this.press()}
  }
  scheduleStrike(){
    const beginner=this.guided;
    this.threshold=(beginner?1.84:1.99)+this.random()**1.45*(beginner?2.51:5.72);
    if(!beginner){
      // Fish move in and out of the area. An occasional cold cast is
      // worth working back slowly, with frequent changes of pace.
      const quiet=this.random();
      this.threshold*=quiet<.216?2.61+1.84*this.random():quiet<.554?1.63:1
    }
    this.interest=0;this.chase=0;this.alert=false;
    this.eligible=this.age+(beginner?1.64:1.82)
  }
  lose(text){
    this.ready(this.lane,text);
    this.notify('escape',this)
  }
  checkWater(fleet){
    const lane=this.lane,d=this.phase==='flight'?this.target:this.distance;
    if(boatApproaching(lane,d,fleet,this.side)){
      this.lose('Boat crossing · Line in');return
    }
    const {x,z}=this.point();
    if(this.phase!=='flight'&&this.world.collideWater(x,z,.32)){
      this.lose('Obstruction · Line in')
    }
  }
  // Recheck clearance when the dock season changes, even for an existing
  // cast. The controller normally stows before changes to the waterfront.
  recheck(state,fleet){
    const lane=castLane(this.world,state,this.lane?.yaw??state.yaw,fleet);
    if(this.aiming){this.aim(lane);return !!lane}
    if(!this.active||this.inNet)return true;
    const d=this.phase==='flight'?this.target:this.distance;
    if(!lane||d>lane.end||d<lane.start){
      this.lose('Line in · Check the shore');this.aim(lane);return false
    }
    this.lane=lane;return true
  }
  runLure(dt){
    const lure=this.lure,id=lure.id;
    this.tap=max(0,this.tap-dt);
    const pulling=this.held||this.tap>0;
    if(pulling)this.pullAge+=dt;
    else this.pauseAge+=dt;
    const pull=this.pullAge,pause=this.pauseAge;
    // A quick tap still moves the rod. Slack lets the bait settle after
    // the handle stops. Each lure displaces a different amount of water.
    this.pull=ease(this.pull,pulling?1:0,pulling?13:8.6,dt);
    const jerk=id==='popper'||id==='minnow';
    const snap=jerk?(pull<.24?1.85:pull<.55?.83:.6):1;
    this.velocity=this.pull*lure.speed*snap;
    this.distance-=this.velocity*dt;
    this.reeling=this.velocity/.94;
    if(this.distance<=this.lane.start){
      const point=this.point();
      this.ready(this.lane,'Line in · Cast again');
      this.pickup={x:point.x,z:point.z,time:this.clock};
      this.notify('recall',this);return
    }
    const {x,z}=this.point(),floor=lakeDepth(this.world,x,z);
    let y=this.depth,cadence=0;
    const carry=this.pull>.15||pause<1.74&&this.pulls>0;
    switch(id){
      case 'blade':
        y+=mix(lure.sink,clamp((lure.dive-y)*.53,-.35,.35),this.pull)*dt;
        cadence=this.pull*mix(.29,1.07,clamp(pull/.97));break;
      case 'crank':
        y+=mix(lure.sink,clamp((lure.dive-y)*1.21,-1.3,1.18),this.pull)*dt;
        cadence=this.pull>.35?.79+.23*clamp(pull):pause<1?.89*clamp(pull):0;break;
      case 'jig':
        y+=mix(lure.sink,pull<.41?-1.04:pull<.66?-.28:.044,this.pull)*dt;
        cadence=(pull<.91?1.24:.41)*(.53+.47*clamp(1.6-floor+y));break;
      case 'spoon':
        y+=mix(lure.sink,pull<.63?-.46:y>lure.dive?-.26:.07,this.pull)*dt;
        cadence=(pull<1?.34:pulling?.85:1.57)*clamp(1.22-y*.044);break;
      case 'popper':
        y=0;
        cadence=pulling?(pull<.37?.8:.22):pause<1.46&&pull<.73?1.59:.38;break;
      case 'minnow':
        // A suspending plug twitches down to the running depth set
        // by its lip. Repeated pulls cannot drive it to the lake bed.
        y+=mix(lure.sink,pull<.3?clamp((lure.dive-y)*3.41,-.47,1.57):
          clamp((lure.dive-y)*.98,-.75,.42),this.pull)*dt;
        y=min(y,lure.dive+.195);
        cadence=pulling?(pull<.55?.87:.46):this.short>=2&&pull<.8?1.74:.72;break
    }
    const bed=max(0,floor-.025);
    this.depth=clamp(y,0,fishingDepth(this.lane,this.distance,bed));
    // Touching the bed unloads the tip. Don't count the line lifting
    // over a dock lip, or a jig sliding along the bottom, as new taps.
    if(bed-this.depth>.083)this.onBottom=false;
    const contact=!this.onBottom&&this.depth===bed&&bed>0;
    this.tension=(this.depth===bed?.018:.043)+.36*this.pull+.026*this.kick;
    if(contact||this.clock>=this.sampleAt||Math.abs(this.distance-this.lastSample)>.43)this.sample();
    if(contact){
      this.onBottom=true;this.bottomAt=this.clock;this.bottomTaps++;
      if(!this.pulls&&id==='jig')this.note('Bottom · Tap to lift',1.83);
      this.notify('bottom',this)
    }
    if(!carry||this.distance<this.lane.start+1){
      this.interest*=exp(-dt*.125);this.chase=0;
      return
    }
    const activity=.28+.38*sqrt(min(2.52,this.profile.total));
    // Restrict the beginner grace to short, bounded casts. A few metres
    // of useful retrieve still give a new angler a chance to see a strike.
    const room=(this.target-this.lane.start-1)/lure.speed;
    const {school,slope,cover}=this.water;
    const feeding=clamp(.638+.317*school+.14*slope+.132*cover,.62,1.09);
    const factor=!this.guided?feeding*this.profile.reach:
      clamp(7.4/room,1,2.54)*max(.64,this.profile.reach);
    this.interest+=dt*activity*cadence*factor;
    this.chase=this.interest/this.threshold;
    if(this.chase>.7&&!this.alert){this.alert=true;this.notify('follow',this)}
    if(this.chase>=1&&this.age>this.eligible){
      this.fish=pickFish(this.profile,this.random);
      this.fish.note=fieldNote(this.water,this.depth,this.late);
      this.window=this.guided?2.54:1.85;
      this.biteDepth=this.depth;this.kick=.62+.61*this.fish.strength;
      this.retrieveAge=this.age;this.tap=0;this.hintTime=0;
      this.reeling=0;this.velocity=0;this.set('strike')
    }
  }
  bite(dt){
    // The hook-set window stays the same. A panfish pecks and then
    // loads the line. Pike turn away with the lure in one lateral pull.
    const t=this.age,id=this.fish.species.id;
    let sweep=.16*sin(t*8);
    if(id==='perch'||id==='gill'){
      const peck=max(0,1-Math.abs(t-.12)*8)+max(0,1-Math.abs(t-.39)*7);
      this.tension=.17+.26*peck+.27*clamp((t-.38)*2.3)+.046*sin(t*15);
      sweep*=.35
    }else if(id==='pike'||id==='musky'){
      this.tension=.62+.19*sin(t*8)+.06*cos(t*14);
      sweep=.47*sin(t*2.4)*clamp(t*5)
    }else this.tension=.42+.24*sin(t*21)+.09*cos(t*36);
    this.side=runWidth(this.world,this.lane,this.distance,sweep);
    const {x,z}=this.point();
    const limit=fishingDepth(this.lane,this.distance,max(0,lakeDepth(this.world,x,z)-.025));
    this.depth=min(limit,this.biteDepth+.26*clamp(t*2.3));
    if(this.age>=this.window){
      this.fish=null;this.side=0;this.pull=0;this.kick=.33;
      this.set('retrieve','miss');
      // The first stop asks for a bite. Missing the hook still counts.
      if(this.trip.won){this.recall();return}
      this.age=this.retrieveAge;
      this.note(this.trip.stop?'Missed · Try another tap':'Missed · Keep reeling');this.scheduleStrike()
    }
  }
  hook(){
    this.tension=.53;this.held=true;this.energy=1;this.pull=.17;
    // The last part of the line is taken up by the landing net and
    // rod. Beyond it the angler has to reel in depth as well as range.
    // Leave room for the fish's own swimming close to the surface.
    this.dive=max(0,this.depth-.72);
    const length=this.lane.start+Math.hypot(this.distance-this.lane.start,this.dive,this.side);
    this.stretch=.74+.026*length;
    this.lineLength=length-this.tension*this.stretch;
    this.swim=-.3;this.kick=1.24;this.run=0;this.rest=1.97+1.55*this.random();
    this.direction=this.random()<.5?1:-1;this.jump=-1;this.crest=0;
    this.chase=0;this.set('fight','hook')
  }
  burst(){
    const {species,strength:s}=this.fish;
    this.direction*=-1;
    this.duration=1.36+.69*this.random()+s*.92;
    this.run=this.duration;
    this.jump=this.random()<species.splash&&this.water.depth<2.5&&this.dive<.075?.01:-1;
    this.rest=1.88+this.random()*1.86;this.kick=.92;
    this.notify('run',this)
  }
  // Approximate the line and flexible rod as a damped spring. A fish
  // pulling away stretches the line. A slipping drag limits but doesn't
  // entirely prevent overload. Coasting too long leaves the hook slack.
  fight(dt){
    const {strength:s}=this.fish;
    this.pull=ease(this.pull,this.held?1:0,this.held?9:15,dt);
    const {start,end}=this.lane;
    const toward=this.distance-start,d=Math.hypot(toward,this.dive);
    if(this.run>0)this.run=max(0,this.run-dt);
    else if(this.energy>.19&&d>.39){
      this.rest-=dt;
      if(this.rest<=0)this.burst()
    }
    const pulse=this.run>0?clamp(min(this.duration-this.run,this.run)*2.48):0;
    const vigor=.41+.59*this.energy;
    const reach=clamp((end-this.distance-.15)*.8);
    const push=(.12+.42*s+.23*cos(this.age*2.55)+pulse*(1.32+3.89*s))*vigor*reach;
    const reel=this.pull*2.53;
    const drag=max(0,(this.tension-.79)*7.47);
    this.reeling=reel/1.12;
    this.lineLength+=dt*(drag-reel);
    this.payout+=drag*dt;
    this.swim=ease(this.swim,push-this.tension*4.12,10.2,dt);
    // Project radial motion onto the lake and the vertical plane. At a
    // drop-off the fish can be almost directly beneath a kayak.
    // A runner at the rim can still turn back out horizontally.
    this.velocity=-this.swim*(d>.001?toward/d:1);
    this.distance=clamp(this.distance-this.velocity*dt,start,end-.23);
    const amp=(.84+.75*s)*(1+.68*pulse)*vigor;
    const wish=this.direction*amp*(.39+.75*sin(this.age*1.96+.35)+.27*sin(this.age*4.6));
    this.side=runWidth(this.world,this.lane,this.distance,ease(this.side,wish,3.18,dt));
    const {x,z}=this.point(),floor=lakeDepth(this.world,x,z);
    const limit=fishingDepth(this.lane,this.distance,max(.035,floor-.03));
    const down=clamp(this.dive*(1+this.swim*dt/max(.001,d)),0,max(0,limit-.22));
    const length=start+Math.hypot(this.distance-start,down,this.side);
    this.tension=clamp((length-this.lineLength)/this.stretch,0,1.16);
    const tired=max(.36,this.tension*1.51)*(.63+.37*this.pull);
    this.energy=max(0,this.energy-dt*tired/(4.1+10.38*s));
    this.strain=clamp(this.strain+(this.tension>.94?1:-1.42)*dt,0,strainTime);
    this.slack=clamp(this.slack+(this.tension<.16?1:-1.84)*dt,0,slackTime);
    if(this.strain>=strainTime){this.lose('Line snapped · Ease on runs');return}
    if(this.slack>=slackTime){this.lose('Hook slipped · Reel the slack');return}
    if(this.jump>=0)this.jump+=dt;
    const surface=this.jump>=0||d<1.5||pulse>.48&&this.water.depth<1.9;
    const stayDown=min(floor*.67,max(.08,.34+.37*sin(this.age*1.53)+this.energy*.39));
    this.crest=this.jump>0?clamp(sin(clamp((this.jump-.31)/.61)*Math.PI)):0;
    const y=surface?.014-(this.crest*.39+sin(this.age*15)*.04):stayDown*clamp((d-1)/2);
    // Separate swimming and breaching from line take-up. A fish on a
    // deep hook should not race to the surface in the first second.
    const swim=this.depth-this.dive,step=dt*(this.jump>=0?5.1:1.48);
    const change=ease(swim,y,surface?13:3.1,dt)-swim;
    this.depth=min(limit,down+swim+clamp(change,-step,step));
    this.dive=down;
    if(this.jump>=.94){this.jump=-1;this.notify('splash',this)}
    if(this.clock>=this.sampleAt||Math.abs(this.distance-this.lastSample)>.38)this.sample();
    if(d<=.57&&this.energy>.21&&this.run<=0&&this.rest>0){
      this.rest=0;this.burst()
    }
    if(d<.21){
      // At the rim a fish that still has strength can bolt. Let the drag
      // give it room, avoiding any impossible extension across the bank.
      if(this.energy>.19&&this.run>.48){
        this.lineLength=max(this.lineLength,this.lane.start-.745*this.stretch);
        this.swim=max(this.swim,.26+1.55*s)
      }else{
        this.held=false;this.tension=.28;this.reeling=0;this.pull=0;
        this.energy=0;this.side=0;this.depth=.05;this.set('lifting')
      }
    }
  }
  step(dt){
    this.age+=dt;this.clock+=dt;
    if(this.fish)this.beat=(this.beat+dt*(this.inNet?7.37:16.29))%TAU;
    this.kick*=exp(-dt*5.1);
    this.hintTime=max(0,this.hintTime-dt);
    switch(this.phase){
      case 'ready':case 'charging':
        if(this.lane&&(this.clock>=this.sampleAt||Math.abs(this.lastSample-this.projected)>.5)){
          this.sample(this.projected)
        }
        break;
      case 'flight':this.cast();break;
      case 'retrieve':this.runLure(dt);break;
      case 'strike':this.bite(dt);break;
      case 'fight':this.fight(dt);break;
      case 'lifting':
        this.tension=max(0,this.tension-dt*.28);
        if(this.age>=liftTime){this.log.landed(this.fish,this.lure);this.set('landed')}
        break;
      case 'release':
        if(this.age>=releaseTime){
          this.trip.record('returned',this);
          this.notify('returned',this);
          this.ready(this.lane,this.trip.stop&&!this.trip.won?'No bottom tap · Try again':'Released · Cast again')
        }
        break
    }
    this.spool=(this.spool+this.reeling*dt)%2000
  }
  tick(seconds,fleet=this.world.sailFleet){
    if(!this.active)return;
    if(this.lane&&!this.aiming&&!this.inNet&&this.clock>=this.checkAt){
      this.checkAt=this.clock+.11;
      this.checkWater(fleet)
    }
    const dt=clamp(seconds,0,.39),n=Math.ceil(dt/.02);
    for(let i=0;i<n;i++)this.step(dt/n)
  }
}
