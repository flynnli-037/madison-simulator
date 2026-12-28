import './room-ui.css';
import * as T from 'three';
import {FriendRoom,identities,roomEndpoint} from './friend-room.js';
import {roomCode,humanCode,ROOM_SIZE} from './room-wire.js';
import {invitation,inviteURL,meetingPoint,closestPlace} from './room-meet.js';
import {Company} from './room-avatars.js';
import {icon} from './interface.js';

const action=(what,title,symbol,extra='')=>`<button type="button" data-room="${what}" class="${extra}">${icon(symbol,17)}${title}</button>`;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const titles={walk:'On foot',bike:'Bike',recumbent:'Recumbent',kayak:'Kayak',sail:'Sailboat'};
const units=m=>m>999?(m*.001).toFixed(1)+' km':Math.max(1,Math.round(m))+' m';
function rosterCard(id,person){
  // Only local bird names and colours. id is a validated, opaque hex value.
  const self=!id;
  return `<li data-member="${id}"><span class="friend-disc" style="background:${person.color};color:${person.ink}">${icon('Bird',20)}</span>
    <div><strong>${person.name}${self?' · You':''}</strong><small></small></div>
    ${self?'':`<button type="button" data-room="meet" aria-label="Meet ${person.name}">Meet${icon('Navigation',14)}</button>`}</li>`
}
const sharing=`<p class="note room-privacy">Anyone with the invitation can join. We share your in-game position, travel mode and waves. Your progress stays on your device.</p>
  <label class="rtc-option"><input type="checkbox" name="direct">
    <span><strong>Direct connection</strong><small>Optional. Faster movement when both friends enable it. WebRTC may reveal your network address to peers and Cloudflare’s connection service.</small></span>
  </label>`;
const joinField=`<form id="friend-code">
    <label for="room-code">Have an invitation?</label>
    <div><input type="text" autocomplete="off" spellcheck="false" autocapitalize="characters" id="room-code" maxlength="600"
      placeholder="Paste a link or a code" enterkeyhint="go"><button>Join ${icon('ArrowRight',16)}</button></div>
  </form>`;
const invitePage=`<p>Join your friends on campus. Each room has space for four people.</p>${sharing}
  ${action('create','Create a room','UsersRound','primary')}
  ${joinField}<p class="room-status" role="status"></p>`;
const linkedPage=`<p>You’re invited to explore campus together. Join the room or keep exploring on your own.</p>
  ${sharing}${action('join','Join your friends','UsersRound','primary')}
  ${action('cancel','Play solo','Footprints','room-plain')}`;
const activePage=`<div class="room-share">
    <label>Invitation code</label><button type="button" data-room="copy-code" aria-label="Copy room code"><span></span>${icon('Copy',16)}</button>
  </div>
  ${action('copy-link','Copy invite link','Link2','primary')}
  <input hidden id="friend-link" aria-label="Invitation link" readonly>
  <p class="room-status" role="status"></p>
  <div class="room-size"><b></b><small></small></div>
  <ul id="friend-roster"></ul>
  <div class="room-row">${action('leave','Leave room','LogOut','room-plain')}
    ${action('wave','Wave','Hand','room-wave')}</div>
  <button data-do="dismiss" class="room-resume">Continue exploring ${icon('ArrowRight',16)}</button>`;
const position=new T.Vector3();
const spot=(person,mode)=>mode==='walk'?2.06:mode==='bike'?2.13:mode==='recumbent'?1.56:mode==='sail'?2.73:1.58;
export class Friends{
  constructor({game,read,atlas,travel,toast,dismiss,popup,view}){
    Object.assign(this,{game,read,atlas,travel,toast,dismiss,popup,view});
    this.endpoint=roomEndpoint(location);
    this.invite=invitation(location.hash);
    this.records=new Map();
    this.button=document.querySelector('[data-do="friends"]');
    this.panel=document.getElementById('panel');
    this.hud=document.getElementById('hud');
    this.button.title='Friends (V)';
    this.panel.addEventListener('click',e=>{
      const b=e.target.closest('[data-room]');
      if(!b||!this.open)return;
      this.action(b.dataset.room,b)
    });
    this.panel.addEventListener('submit',e=>{
      if(e.target.id!=='friend-code')return;
      e.preventDefault();this.action('join')
    })
  }
  get open(){return this.panel.open&&this.panel.dataset.name==='friends'}
  query(q){return this.panel.querySelector(q)}
  // Let the person read the invitation. The hash never joins by itself.
  welcome(){
    if(this.invite&&this.endpoint&&!this.room)this.popup('friends')
  }
  clearInvite(){
    if(!this.invite)return;
    this.invite=null;
    try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
  }
  updateButton(){
    const room=this.room;
    this.button.classList.toggle('in-room',!!room&&!room.closed);
    const size=this.button.querySelector('span');
    const badge=room&&!room.closed?(room.status==='live'?String(room.peers.size+1):'…'):'';
    if(size.textContent!==badge)size.textContent=badge;
    this.button.setAttribute('aria-label',badge?'Friends, '+(room.status==='live'?badge+' in room':room.status):'Friends')
  }
  mount(){
    const box=this.query('#friends');
    if(!box)return;
    const room=this.room;
    this.noticeUntil=0;this.rosterKey='';
    if(!this.endpoint){
      box.innerHTML='<p>This edition is for solo play. Use the online game to meet friends.</p><a class="room-online" href="https://odysa.github.io/madison-simulator/" target="_blank" rel="noopener noreferrer">Open the online game</a>';
      return
    }
    if(room&&!room.closed){
      box.innerHTML=activePage;
      this.query('.room-share span').textContent=humanCode(room.code);
      this.refresh();
      this.query('.room-resume').focus({preventScroll:true});
      return
    }
    box.innerHTML=this.invite?linkedPage:invitePage;
    if(room?.status==='full')this.note('That room is full. Try again when someone leaves.');
    box.querySelector('.primary')?.focus({preventScroll:true})
  }
  note(text,ms=4500){
    if(!this.open)return;
    const node=this.query('.room-status');
    if(node){node.textContent=text;this.noticeUntil=performance.now()+ms}
  }
  start(code){
    if(this.room&&!this.room.closed)return;
    const direct=this.query('[name="direct"]')?.checked===true;
    this.clearInvite();
    this.room=new FriendRoom({code,read:this.read,endpoint:this.endpoint,direct,
      change:room=>this.changed(room)});
    this.mount();this.updateButton();
    this.room.start()
  }
  async copy(link){
    const room=this.room;
    if(!room)return;
    const text=link?inviteURL(room.code,this.read().state):humanCode(room.code);
    const input=this.query('#friend-link');
    try{
      await navigator.clipboard.writeText(text);
      if(this.room===room&&input?.isConnected){input.hidden=true;this.note(link?'Invite link copied':'Room code copied')}
    }catch{
      if(!input?.isConnected)return;
      input.hidden=false;input.value=text;input.focus();input.select();
      this.note('Copy the selected invitation.')
    }
  }
  async action(what,b){
    switch(what){
      case 'create':this.start(roomCode());break;
      case 'join':{
        const code=this.invite||invitation(this.query('#room-code')?.value);
        if(code)this.start(code);
        else{this.note('Enter the 16 letters and digits, or paste an invite link.');this.query('#room-code')?.focus()}
        break
      }
      case 'cancel':this.clearInvite();this.dismiss();break;
      case 'copy-link':case 'copy-code':await this.copy(what==='copy-link');break;
      case 'wave':this.dismiss();this.wave();break;
      case 'meet':await this.meet(b.closest('li').dataset.member);break;
      case 'leave':this.leave();this.dismiss();this.toast('You left the room',2300,'LogOut');break
    }
  }
  wave(){
    const r=this.room;
    if(r?.status!=='live')return;
    if(!r.peers.size){this.toast('Invite a friend to wave to',1900,'UsersRound');return}
    if(this.wavedAt&&performance.now()-this.wavedAt<1280)return;
    this.wavedAt=performance.now();
    r.wave();this.toast('You waved',1450,'Hand')
  }
  async meet(id){
    const r=this.room,p=r?.peers.get(id);
    if(!p||r.status!=='live'){this.note('Waiting for your friend to reconnect.');return}
    const time=performance.now(),s=p.motion.read(time);
    if(!s||p.age>10500){this.note('Waiting for a recent location.');return}
    const {state}=this.read();
    const others=[...r.peers.values()].filter(v=>v!==p).map(v=>v.motion.read(time));
    if(s.interior){
      if(this.enterRoom&&await this.enterRoom(s.interior))return;
      this.note('Your friend is indoors. Meet them when they step outside.');return
    }
    const destination=meetingPoint(this.game.world,state,s,others);
    if(!destination){this.note('No clear spot nearby. Ask your friend to move a few steps.');return}
    destination.name='Meet '+p.name;
    await this.travel(destination);
    if(this.view()==='game')this.toast('Near '+p.name,2100,'Navigation')
  }
  refresh(){
    if(!this.open)return;
    const r=this.room,list=this.query('#friend-roster');
    if(!list||!r||r.closed)return;
    const live=r.status==='live';
    const self=identities[r.seat];
    const count=r.peers.size+1;
    const size=this.query('.room-size');
    size.querySelector('b').textContent=self?count+' of '+ROOM_SIZE+' exploring':'Friends';
    size.querySelector('small').textContent=live?(r.fast?r.fast+' direct':r.peers.size?'Via server':'Connected'):
      r.status==='reconnecting'?'Reconnecting…':'Connecting…';
    const peers=[...r.peers.values()].sort((a,b)=>a.seat-b.seat);
    const signature=[r.id,r.seat,...peers.map(p=>p.id+'-'+p.seat)].join('/');
    if(signature!==this.rosterKey){
      list.innerHTML=(self?rosterCard('',self):'')+peers.map(p=>rosterCard(p.id,p)).join('');
      this.rosterKey=signature
    }
    const time=performance.now(),{state}=this.read();
    for(const item of list.children){
      const p=r.peers.get(item.dataset.member);
      const small=item.querySelector('small');
      if(!p){small.textContent=closestPlace(state).name;continue}
      const s=p.motion.read(time);
      if(!s)continue;
      const paused=s.paused?' · Paused':'';
      small.textContent=p.age>10500?'Waiting for location':s.interior?'Indoors'+paused:
        (s.fishing?'Fishing':titles[s.mode])+' · '+units(distance(s,state))+paused;
      item.querySelector('button').disabled=!live||p.age>10500;
    }
    this.query('[data-room="wave"]').disabled=!live||!r.peers.size;
    if(time>=this.noticeUntil)this.query('.room-status').textContent=!live?
      (r.status==='reconnecting'?'Trying again. Solo play is still available.':'Contacting the room…'):
      !r.peers.size?'Share the link with someone you trust.':'Pick Meet to travel to a friend.'
  }
  changed(room){
    if(room!==this.room)return;
    this.updateButton();
    if(room.closed){
      this.cleanup();
      if(this.open)this.mount();
      else if(room.status==='full')this.toast('The room is full',3200,'UsersRound');
      return
    }
    for(const [id,entry] of this.records)if(!room.peers.has(id)){
      entry.label.remove();this.records.delete(id);
      this.company?.remove(id);
      if(this.view()==='game')this.toast(entry.name+' left',2100,'UsersRound')
    }
    for(const [id,p] of room.peers)if(!this.records.has(id)){
      const label=document.createElement('span');
      label.className='friend-label';label.hidden=true;
      label.style.setProperty('--friend',p.color);
      label.textContent=p.name;this.hud.append(label);
      this.records.set(id,{label,name:p.name,greeting:p.motion.samples.at(-1)?.greeting??0,wave:-1e5});
      if(this.view()==='game')this.toast(p.name+' joined',2300,'UsersRound')
    }
    if(this.open)this.refresh();
    this.updateMap(performance.now())
  }
  updateMap(now){
    const peers=[];
    for(const [id,p] of this.room?.peers||[]){
      const s=p.motion.read(now);
      if(s&&p.age<19000)peers.push({id,name:p.name,color:p.color,x:s.x,z:s.z,yaw:s.yaw})
    }
    this.atlas.setPeers?.(peers)
  }
  frame(camera,dt,time,q,photo){
    const r=this.room;
    if(!r||r.closed||!r.peers.size)return;
    const now=performance.now();
    const {state,interior}=this.read();
    this.company??=new Company(this.game);
    this.company.begin();
    for(const [id,p] of r.peers){
      const entry=this.records.get(id);
      if(!entry)continue;
      const label=entry.label;
      const s=p.motion.read(now),visible=s&&p.age<19000&&(s.interior||0)===(interior||0);
      if(!visible){this.company.hide(id);label.hidden=true;continue}
      if(entry.greeting!==s.greeting){
        const back=(s.greeting-entry.greeting+256)%256;
        if(back<128){
          entry.greeting=s.greeting;entry.wave=now;
          if(this.view()==='game')this.toast(p.name+' waved',1830,'Hand')
        }
      }
      const since=(now-entry.wave)*.001;
      const d=distance(state,s);
      if(d<.58||d>185)this.company.hide(id);
      else this.company.draw(p,s,since,time,dt,d,q);
      position.set(s.x,s.y+spot(p,s.mode),s.z).project(camera);
      const shown=!photo&&d>1&&d<86&&position.z>0&&position.z<1&&Math.abs(position.x)<.89&&Math.abs(position.y)<.84;
      if(label.hidden===shown)label.hidden=!shown;
      if(shown){
        const X=Math.round((position.x+1)*.5*innerWidth),Y=Math.round((1-position.y)*.5*innerHeight);
        label.style.transform='translate('+X+'px,'+Y+'px) translate(-50%,-100%)';
        const name=p.name+(since<2.2?' · Waving':'');
        if(name!==label.textContent)label.textContent=name
      }
    }
    this.company.end();
    if(now-(this.lastMap||0)>128){this.lastMap=now;this.updateMap(now)}
  }
  cleanup(){
    for(const {label} of this.records.values())label.remove();
    this.records.clear();
    this.company?.dispose();this.company=null;
    this.atlas.setPeers?.([])
  }
  leave(){
    const r=this.room;
    if(!r)return;
    this.room=null;
    r.leave();this.cleanup();this.updateButton()
  }
}
