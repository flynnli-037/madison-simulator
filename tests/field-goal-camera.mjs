// Node-only checks for framing, extreme misses, the sideline replay and
// the stationary reduced-motion camera. No canvas or GPU required.
import * as T from 'three';
import assert from 'node:assert/strict';
import {FieldGoalView} from '../src/field-goal-view.js';
import {at,kick,release,target,drills,BAR,CLEAR} from '../src/field-goal-sim.js';

const camera=new T.PerspectiveCamera(54,1,.035,230),view={camera};
const point=new T.Vector3();
const project=(x,y,z)=>point.set(x,y,z).project(camera);
const pose=(sim,b,reduced=false)=>FieldGoalView.prototype.pose.call(view,sim,b,reduced);
let frames=0;
for(const round of drills)for(const [aim,power] of [[0,48],[14,100],[-14,24],[-14,55],[7,0]]){
  const shot={aim,power},path=kick(round,shot);
  const sim={round,shot,path,time:0};
  for(const aspect of [.545,1,1.44,2.57]){
    camera.aspect=aspect;
    sim.phase='ready';sim.replay=false;
    const b=release(round,shot);
    pose(sim,b);
    const origin=project(b.x,b.y,b.z);
    assert(Math.abs(origin.x)<.005&&origin.y<0&&origin.y>-.78);
    assert(Math.abs(project(CLEAR,BAR,0).x)<1);
    assert(Math.abs(project(target(round,aim),6.425,0).x)<1);
    const initial=camera.matrixWorld.toArray();
    sim.phase='flight';
    for(const [replay,reduce] of [[false,false],[true,false],[true,true]]){
      sim.replay=replay;
      for(let t=0;t<path.duration;t+=.07){
        sim.time=t;
        const a=at(path,t);
        pose(sim,a,reduce);
        const p=project(a.x,a.y,a.z);
        assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1);
        if(reduce)assert.deepEqual(camera.matrixWorld.toArray(),initial);
        frames++
      }
    }
  }
}
console.log(frames,'field-goal camera samples passed')
