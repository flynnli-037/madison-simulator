// Original short impact and crowd effects. Use the existing campus sound
// switch and context, with no audio downloads, music or idle oscillators.
export class FieldGoalSound{
  constructor(audio){this.audio=audio;this.events=new Set();this.cache=new Map()}
  create(kind){
    const ctx=this.audio.ctx;
    if(this.cache.has(kind))return this.cache.get(kind);
    const length={strike:.29,ring:.64,cheer:1.53,bounce:.14,miss:.77}[kind];
    const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate);
    let lf=0,mf=0,phase=0;
    const data=b.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const t=i/ctx.sampleRate,f=t/length;
      const noise=Math.random()*2-1;
      lf+=.095*(noise-lf);mf+=.347*(noise-mf);
      const gain=Math.min(1,t*660,(length-t)*110);
      if(kind==='ring'){
        const w=t*Math.PI*2;
        data[i]=gain*(.39*Math.sin(w*491)+.114*Math.cos(w*1256)+.09*Math.sin(w*495))*Math.exp(-t*7.38)
      }else if(kind==='strike'||kind==='bounce'){
        const hit=kind==='strike';
        phase+=2*Math.PI*((hit?104:64)+167*Math.exp(-t*62))/ctx.sampleRate;
        data[i]=gain*(.77*Math.sin(phase)*Math.exp(-t*23)+.83*mf*Math.exp(-t*72))
      }else{
        const crowd=kind==='cheer';
        const voices=(mf-lf*.5)*.526+.45*lf;
        data[i]=gain*voices*Math.min(1,f*9)*(1-f*f)*(crowd?.9:.42)
          *(.849+.138*Math.sin(18*t)+.041*Math.sin(47*t))
      }
    }
    this.cache.set(kind,b);return b
  }
  play(kind){
    const {enabled,ctx}=this.audio;
    if(!enabled||!ctx||ctx.state!=='running'||document.hidden)return;
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=this.create(kind);src.playbackRate.value=.989+.022*Math.random();
    gain.gain.value={strike:.55,cheer:.53,ring:.413,miss:.283,bounce:.186}[kind];
    src.connect(gain);gain.connect(ctx.destination);
    src.onended=()=>this.events.delete(src);
    this.events.add(src);src.start()
  }
  mute(){
    for(const node of this.events)node.stop();
    this.events.clear()
  }
}
