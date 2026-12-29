// Mechanical sounds, synthesized locally on the campus audio context.
// A two-stage low pass gives the rolling noise its close wooden rumble.
export class BowlingSound{
  constructor(audio){
    this.audio=audio;
    this.cache=new Map();
    this.last={};this.nodes=new Set()
  }
  timbre(kind){
    if(this.cache.has(kind))return this.cache.get(kind);
    const ctx=this.audio.ctx;
    const [duration,hz,fall]=({
      release:[.26,107,.054],rolling:[.58,83,.4],gutter:[.52,135,.11],
      ball:[.28,397,.052],pin:[.201,628,.036],deck:[.175,236,.038],sweep:[1.1,112,.25]
    })[kind];
    const b=ctx.createBuffer(1,Math.ceil(duration*ctx.sampleRate),ctx.sampleRate);
    const data=b.getChannelData(0);
    let r=0,q=0;
    for(let i=0;i<data.length;i++){
      const t=i/ctx.sampleRate,x=t*hz*Math.PI*2,n=Math.random()*2-1;
      r+=.094*(n-r);q+=.026*(r-q);
      let y=Math.exp(-t/fall)*(.34*Math.sin(x)+.28*Math.sin(x*2.31)+.16*Math.sin(x*3.81));
      y+=(.47*n+1.4*r)*Math.exp(-t/(fall*.2));
      if(kind==='rolling')y=(2.04*q+.32*r)*(.78+.22*Math.sin(37*t));
      if(kind==='gutter')y+=r*(.8+.57*Math.cos(113*t))*(1.-t/duration);
      if(kind==='sweep'){
        y=(.22*r+.06*Math.sin(x*.41))*(.69+.27*Math.sin(9*t));
        for(const h of [.04,.88])if(t>h)y+=Math.exp(-42*(t-h))*(r+.4*Math.sin(x*2.1))
      }
      data[i]=y*Math.min(1,t*1400,(duration-t)*145)
    }
    this.cache.set(kind,b);
    return b
  }
  mute(){
    for(const node of this.nodes)node.stop();
    this.nodes.clear();this.rolling=null
  }
  endRoll(){
    if(this.rolling)this.rolling.stop();
    this.rolling=null
  }
  play(kind,speed,x){
    const {ctx:c,enabled}=this.audio;
    if(!enabled||!c||c.state!=='running'||document.hidden)return;
    const now=c.currentTime;
    if(kind==='ball'||kind==='gutter'||kind==='sweep')this.endRoll();
    if(now-this.last[kind]<(kind==='pin'?.021:.044))return;
    this.last[kind]=now;
    const src=c.createBufferSource(),gain=c.createGain();
    src.buffer=this.timbre(kind);
    const volume={release:.32,rolling:.51,ball:.57,pin:.33,deck:.19,gutter:.33,sweep:.41}[kind];
    gain.gain.value=volume*(kind==='sweep'?1:Math.min(1,Math.sqrt(speed*.29)));
    src.playbackRate.value=.945+.097*Math.random();
    if(kind==='rolling'){
      this.endRoll();this.rolling=src;src.loop=true;
      src.playbackRate.value=.52+speed*.066
    }
    src.connect(gain);
    if(c.createStereoPanner){
      const pan=c.createStereoPanner();
      pan.pan.value=Math.max(-.65,Math.min(.65,x*.72));
      gain.connect(pan);pan.connect(c.destination)
    }else gain.connect(c.destination);
    src.onended=()=>this.nodes.delete(src);
    this.nodes.add(src);src.start();
    if(kind==='release')this.play('rolling',speed,x)
  }
}
