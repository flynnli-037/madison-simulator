import {pose} from './room-wire.js';

// Receive timestamps use this browser's monotonic clock. Interpolate a small
// distance behind the newest sample. Brief prediction covers late packets,
// but a lost connection must not send anyone coasting across the lake.
const yawDelta=(a,b)=>(b-a+540)%360-180;
const mix=(a,b,f)=>a+(b-a)*f;
export class FriendMotion{
  samples=[];
  receive(sample,now,fast,age=0){
    const a=this.samples.at(-1),b=pose(sample);
    if(a&&a.seq>=b.seq)return;
    b.fast=fast;b.at=now;
    if(age>1400||b.paused){b.forward=b.side=0}
    if(a&&(a.mode!==b.mode||a.interior!==b.interior||now-a.at>2100||
      Math.hypot(b.x-a.x,b.z-a.z)>Math.min(26,1.2+.035*Math.max(0,now-a.at)))){
      this.samples.length=0
    }
    this.samples.push(b);
    if(this.samples.length>14)this.samples.shift()
  }
  read(now){
    const last=this.samples.at(-1);
    if(!last)return null;
    const t=now-(last.fast?112:310);
    let prev=this.samples[0];
    if(t<=prev.at)return {...prev};
    for(let i=1;i<this.samples.length;i++){
      const next=this.samples[i];
      if(t<=next.at){
        const f=(t-prev.at)/(next.at-prev.at||1);
        const s={...next};
        for(const key of ['x','z','y','forward','side'])s[key]=mix(prev[key],next[key],f);
        s.yaw=(prev.yaw+f*yawDelta(prev.yaw,next.yaw)+360)%360;
        for(const name of ['sail','fishing']){
          if(!prev[name]||!next[name])continue;
          const extra=s[name]={};
          for(const key in next[name])extra[key]=mix(prev[name][key],next[name][key],f)
        }
        return s
      }
      prev=next
    }
    const s={...last};
    // Ease into a stop as the last verified position becomes old. A
    // single missing update must not snap a fast rider backwards by 6 m.
    const late=t-last.at,cap=last.fast?105:228;
    const fade=Math.min(1,Math.max(0,(late-1.15*cap)/(last.fast?440:860)));
    const strength=1-fade*fade*(3-2*fade);
    const dt=Math.min(cap,late)*.001,a=s.yaw*Math.PI/180;
    s.forward*=strength;s.side*=strength;
    const u=Math.sin(a),v=Math.cos(a);
    s.x+=(s.forward*u+s.side*v)*dt;
    s.z+=(-s.forward*v+s.side*u)*dt;
    return s
  }
}
