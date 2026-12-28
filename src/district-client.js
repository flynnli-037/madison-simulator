import {openModule} from './module-worker.js';
import {districtSeed} from './district-packets.js';

// One producer leaves CPU time for physics, audio and optional ray tracing.
// Bound unconsumed buffers, including when the tab goes into the background.
// A job remains in the ordinary ordered list until it can replace the live
// geometry. There is no interval with an empty building lot or missing tree.
export class DistrictQueue {
  constructor(world,source){
    this.todo=new Set();this.ready=new Map();this.finished=0;this.discarded=0;
    try{
      const {worker,url}=typeof source==='string'?openModule(source,'Campus geometry'):source;
      this.worker=worker;this.url=url;
      worker.onmessage=e=>this.receive(e.data);
      worker.onerror=e=>{e.preventDefault?.();this.fallback()};
      worker.onmessageerror=()=>this.fallback();
      worker.postMessage({seed:districtSeed(world)})
    }catch{this.fallback()}
  }
  plan(jobs,quality){
    this.quality=quality;
    this.todo.clear();
    if(!this.worker)return;
    for(const j of jobs)if(j.lod<2&&(j.kind==='t'||j.kind==='b'))this.todo.add(j);
    for(const j of this.ready.keys())if(!this.todo.has(j))this.ready.delete(j);
    this.pump()
  }
  pump(){
    if(!this.worker||this.busy||this.ready.size>=3)return;
    for(const j of this.todo){
      if(this.ready.has(j))continue;
      this.busy=j;
      this.completion=new Promise(resolve=>this.resolve=resolve);
      try{
        this.worker.postMessage({kind:j.kind,lod:j.lod,items:j.items,quality:this.quality});
        this.timeout=setTimeout(()=>this.fallback(),15000)
      }catch{this.fallback()}
      return
    }
  }
  receive({packet}){
    if(!this.worker||!this.busy)return;
    clearTimeout(this.timeout);
    if(this.todo.has(this.busy)){
      this.ready.set(this.busy,packet);this.finished++
    }else this.discarded++;
    this.busy=null;
    this.resolve();this.pump()
  }
  take(jobs){
    let i=0;
    while(i<jobs.length&&this.todo.has(jobs[i])&&!this.ready.has(jobs[i]))i++;
    if(i===jobs.length)return null;
    const [job]=jobs.splice(i,1);
    if(this.todo.delete(job)){
      job.packet=this.ready.get(job);
      this.ready.delete(job);
      this.pump()
    }
    return job
  }
  fallback(){
    clearTimeout(this.timeout);
    this.worker?.terminate();this.worker=null;
    if(this.url){URL.revokeObjectURL(this.url);this.url=null}
    this.todo.clear();this.ready.clear();this.busy=null;
    this.resolve?.()
  }
}
