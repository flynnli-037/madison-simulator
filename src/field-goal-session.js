import './field-goal.css';
import {icon} from './interface.js';
import {FieldGoalGame,clamp,RAD,start} from './field-goal-sim.js';
import {FieldGoalView} from './field-goal-view.js';
import {FieldGoalSound} from './field-goal-sound.js';
import {layout,card,help,summary,choices,stateText,decision} from './field-goal-ui.js';

const saveKey='madverse.fieldgoal.best.v1';
function bestScore(){
  try{
    const v=Number(localStorage.getItem(saveKey));
    return Number.isInteger(v)&&v>=0&&v<=15&&v%3===0?v:0
  }catch{return 0}
}
const angle=v=>Math.round(v*4)/4;
const focus=el=>el.focus({preventScroll:true});
export class FieldGoalSession{
  constructor({game,audio,mute,leave,reduce=()=>false}){
    Object.assign(this,{game,audio,mute,leave,reduce});
    this.sim=new FieldGoalGame();this.fx=new FieldGoalSound(audio);
    this.best=bestScore();this.paint=t=>this.frame(t)
  }
  get ready(){return !!this.root&&!this.menu&&this.sim.phase==='ready'}
  open(){
    if(this.root)return;
    const root=this.root=document.createElement('dialog');
    root.id='field-goal';root.setAttribute('aria-labelledby','fg-title');
    root.innerHTML=layout;
    this.$=q=>root.querySelector(q);
    this.btn=n=>this.$('[data-fg="'+n+'"]');
    this.aim=this.$('#fg-aim');this.power=this.$('#fg-power');
    this.field=this.$('.fg-field');this.modal=this.$('.fg-modal');
    this.events=new AbortController();
    root.addEventListener('keydown',e=>this.key(e));
    root.addEventListener('cancel',e=>{e.preventDefault();this.back()});
    root.addEventListener('close',()=>{if(root===this.root)this.close()});
    root.addEventListener('click',e=>{
      if(e.target===this.modal)this.back();
      else this.action(e.target.closest('button'))
    });
    root.addEventListener('input',e=>{
      if(this.ready&&(e.target===this.power||e.target===this.aim))
        this.adjust(+this.aim.value,+this.power.value)
    });
    this.field.addEventListener('pointerdown',e=>this.down(e));
    this.field.addEventListener('pointermove',e=>this.move(e));
    this.field.addEventListener('pointerup',e=>this.up(e));
    this.field.onpointercancel=this.field.onlostpointercapture=e=>{
      if(this.drag?.id===e.pointerId)this.cancel()
    };
    this.field.oncontextmenu=e=>e.preventDefault();
    document.body.append(root);root.showModal();
    this.view=new FieldGoalView(this.game);
    this.last=performance.now();
    document.addEventListener('visibilitychange',()=>{
      this.last=performance.now();
      if(document.hidden){this.cancel();this.fx.mute()}
      else this.request()
    },{signal:this.events.signal});
    this.observer=new ResizeObserver(()=>{
      if(root!==this.root)return;
      this.cancel();this.view.resize(this.field);this.request()
    });
    this.observer.observe(this.field);
    this.refresh();focus(this.field);
    this.view.resize(this.field);this.render();
    if(this.sim.airing)this.request()
  }
  close(resume=true){
    if(!this.root)return;
    const root=this.root;
    this.root=this.menu=this.drag=null;
    cancelAnimationFrame(this.queued);this.queued=0;
    this.observer?.disconnect();this.events?.abort();
    this.fx.mute();this.view?.dispose();
    root.close();root.remove();
    this.view=this.field=this.modal=this.power=this.aim=this.events=this.observer=this.$=this.btn=null;
    if(resume)this.leave()
  }
  back(){
    if(!this.menu)this.close();
    else this.dismiss()
  }
  show(which){
    this.cancel();this.fx.mute();
    let title,body;
    if(which==='menu'){
      if(this.menu!==which)this.players=this.sim.players;
      title='New drive';body=choices(this.players)
    }else if(which==='help'){
      title='How to kick';body=help
    }else [title,body]=summary(this.sim,this.best);
    this.menu=which;
    this.$('#fg-heading').textContent=title;
    this.$('.fg-content').innerHTML=body;
    this.$('header').inert=this.field.inert=this.$('footer').inert=true;
    this.modal.hidden=false;this.modal.scrollTop=0;
    focus(this.modal.querySelector('.fg-primary'))
  }
  dismiss(){
    this.menu=null;this.modal.hidden=true;
    this.$('header').inert=this.field.inert=this.$('footer').inert=false;
    focus(this.field);this.last=performance.now();this.request()
  }
  action(button){
    if(!button||button.disabled)return;
    const {fg,side}=button.dataset;
    if(side){
      this.players=+side;this.show('menu');
      focus(this.$('[data-side="'+side+'"]'));return
    }
    switch(fg){
      case 'leave':this.close();break;
      case 'mute':this.mute();if(!this.audio.enabled)this.fx.mute();this.sound();break;
      case 'help':case 'menu':this.show(fg);break;
      case 'back':this.back();break;
      case 'start':case 'again':
        this.sim.reset(fg==='start'?this.players:this.sim.players);
        this.dismiss();this.refresh();this.request();break;
      case 'kick':case 'next':this.go();break;
      case 'replay':if(this.sim.replayKick())this.takeOff();break
    }
  }
  key(e){
    if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.code;
    if(k==='Escape'){
      e.preventDefault();if(!e.repeat)this.back();return
    }
    if(this.menu)return;
    if(k==='KeyH'||e.key==='?'){e.preventDefault();if(!e.repeat)this.show('help');return}
    if(k==='Space'||k==='Enter'){
      if(e.target.closest('button'))return;
      e.preventDefault();if(!e.repeat)this.go();return
    }
    if(!this.ready||this.drag)return;
    const {aim,power}=this.sim.shot;
    if(k==='ArrowLeft'||k==='ArrowRight'){
      this.adjust(aim+(e.shiftKey?.25:1)*(k==='ArrowLeft'?-1:1),power)
    }else if(k==='ArrowUp'||k==='ArrowDown'){
      this.adjust(aim,power+(e.shiftKey?1:4)*(k==='ArrowUp'?1:-1))
    }else if(k==='KeyC')this.adjust(0,power);
    else return;
    // A directional key returns play to the field after a header button.
    // Space then launches the kick instead of toggling the action again.
    if(e.target.closest('button'))focus(this.field);
    e.preventDefault()
  }
  down(e){
    if(!this.ready||this.drag||e.button!==0||!e.isPrimary)return;
    const {rect,origin}=this.view;
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    const reach=clamp(.155*rect.height,33,114);
    const strike=Math.hypot(x-origin.x*rect.width,y-origin.y*rect.height)<reach;
    this.drag={x:e.clientX,y:e.clientY,id:e.pointerId,strike,shot:this.sim.shot};
    this.field.setPointerCapture(e.pointerId);focus(this.field)
  }
  move(e){
    const d=this.drag;
    if(!this.ready||d?.id!==e.pointerId)return;
    const dx=e.clientX-d.x,dy=d.y-e.clientY;
    if(!d.moved&&Math.hypot(dx,dy)<6)return;
    d.moved=true;
    if(d.strike&&dy>11){
      const size=clamp(this.view.height*.509,92,275);
      const degrees=Math.atan2(dx,dy)/RAD*.35;
      const effort=8+dy/size*92;
      this.adjust(angle(degrees),Math.round(effort));
      d.release=dy>Math.max(28,size*.22)
    }else{
      d.release=false;
      this.adjust(d.shot.aim+angle(dx*26/Math.min(540,this.view.width)),d.shot.power)
    }
  }
  up(e){
    const d=this.drag;
    if(!this.ready||d?.id!==e.pointerId)return;
    this.move(e);
    this.drag=null;
    if(d.release)this.go();
    else if(!d.moved){
      if(d.strike){this.go();return}
      const aim=Math.atan2(this.view.aim(e.clientX),start(this.sim.round).z)/RAD;
      this.adjust(angle(aim),this.sim.shot.power)
    }
  }
  cancel(){
    if(!this.drag)return;
    const {shot}=this.drag;this.drag=null;
    if(this.ready)this.adjust(shot.aim,shot.power)
  }
  adjust(aim,power){
    this.sim.adjust(aim,power);
    this.controls();this.request()
  }
  go(){
    const s=this.sim;
    if(this.menu||this.drag)return;
    if(this.ready){
      if(s.launch())this.takeOff();
    }else if(s.airing){
      this.advance(s.path.duration);this.request()
    }else if(s.finished)this.show('result');
    else if(s.next()){
      this.fx.mute();this.refresh();focus(this.field);this.request()
    }
  }
  takeOff(){
    this.audio.init?.();this.fx.mute();this.fx.play('strike');
    this.last=performance.now();this.refresh();focus(this.field);this.request()
  }
  controls(){
    const {aim,power}=this.sim.shot;
    for(const [input,value,label]of [
      [this.aim,aim,aim===0?'Center':Math.abs(aim)+'° '+(aim>0?'right':'left')],
      [this.power,power,power+'%']
    ]){
      input.value=value;input.setAttribute('aria-valuetext',label);
      input.previousElementSibling.querySelector('output').value=label;
      const t=(value-input.min)/(input.max-input.min);
      input.style.setProperty('--t',t*100+'%')
    }
  }
  sound(){
    const b=this.btn('mute'),s=this.audio.enabled;
    b.title=s?'Mute sound':'Enable sound';
    b.setAttribute('aria-label',b.title);b.innerHTML=icon(s?'Volume2':'VolumeX',18)
  }
  refresh(){
    const {sim:s}=this,r=s.round,setup=s.phase==='ready';
    const player=s.players===1?'':'P'+(s.turn+1)+' · ';
    const call=this.$('.fg-call');
    this.root.dataset.phase=s.phase;
    this.$('.fg-board').innerHTML=card(s);
    this.$('.fg-round small').textContent=player+'Kick '+(s.index+1)+' / 5';
    this.$('.fg-round strong').textContent=r.yards+' yd';
    this.$('.fg-breeze b').textContent=(r.wind<0?'← ':'')+Math.abs(r.wind)+' mph'+(r.wind>0?' →':'');
    this.$('.fg-breeze small').textContent=r.head?Math.abs(r.head)+' mph '+(r.head>0?'headwind':'tailwind'):'Crosswind';
    this.btn('menu').querySelector('span').textContent=s.players===1?'Solo':'Two players';
    this.$('.fg-reticle').hidden=this.$('.fg-hint').hidden=!setup;
    this.$('.fg-hint span').textContent=s.index===0?'Tap to aim · Swipe up from the ball':'Aim into the wind';
    this.$('.fg-setup').hidden=!setup;
    this.$('.fg-outcome').hidden=setup;
    this.btn('replay').hidden=s.airing;
    this.btn('next').querySelector('span').textContent=s.airing?'Skip':s.finished?'Results':'Next kick';
    call.hidden=true;
    let announce=stateText(s);
    if(!setup){
      const [title,lines]=s.airing?
        [s.replay?'Replay':'In the air',r.yards+' yd · '+s.shot.power+'% power']:decision(s.path.result);
      this.$('.fg-outcome strong').textContent=title;
      this.$('.fg-outcome p').textContent=lines;
      announce=player+title+'. '+lines;
      if(!s.airing)this.call()
    }
    this.$('.fg-announce').textContent=announce;
    this.controls();this.sound()
  }
  call(){
    const r=this.sim.path.result,c=this.$('.fg-call');
    c.hidden=false;c.dataset.good=r.good;
    c.textContent=r.good?'GOOD!':r.code==='bar'||r.code==='post'?'DOINK!':'NO GOOD'
  }
  advance(seconds){
    const {sim:s}=this,p=s.path,before=s.time;
    const done=s.advance(seconds);
    const crossed=t=>t>before&&t<=s.time;
    if(crossed(p.contact?.at))this.fx.play('ring');
    if(crossed(p.ground))this.fx.play('bounce');
    if(crossed(p.result.at)){this.call();this.fx.play(p.result.good?'cheer':'miss')}
    if(done){
      if(s.finished&&s.players===1&&s.score>this.best){
        this.best=s.score;
        try{localStorage.setItem(saveKey,String(this.best))}catch{}
      }
      this.refresh()
    }
  }
  request(){
    if(this.root&&!this.queued&&!document.hidden)this.queued=requestAnimationFrame(this.paint)
  }
  render(){
    this.view.render(this.sim,this.reduce());
    if(this.ready){
      const p=this.view.reticle,ring=this.$('.fg-reticle');
      ring.style.left=p.x*100+'%';ring.style.top=p.y*100+'%'
    }
  }
  frame(t){
    this.queued=0;
    if(!this.root||document.hidden)return;
    const s=this.sim;
    const dt=clamp((t-this.last)*.001,0,.168);
    this.last=t;
    if(s.airing&&!this.menu){
      const replay=s.replay&&!this.reduce();
      const near=Math.abs(s.time-s.path.result.at)<.27;
      this.advance(dt*(replay?.51:near&&!this.reduce()?.77:1))
    }
    this.render();
    if(s.airing&&!this.menu)this.request()
  }
}
