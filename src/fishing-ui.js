import {clamp} from './geo.js';
import {fishingStops,tripStop} from './fishing-trip.js';
import {fish,lures,tackleById,inches,centimeters} from './fishing-catch.js';
import {symbol,lureArt,fishArt} from './fishing-icons.js';

const metre=n=>n.toFixed(1)+' m';
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
const key=k=>`<kbd aria-hidden="true">${k}</kbd>`;
const tabs=[['lures','Lures','FishingHook'],['log','Catch log','BookOpen'],
  ['guide','How to','CircleHelp'],['spots','Spots','MapPin'],['trip','Trip','Trophy']];
const title={lures:'Tackle box',log:'Catch log',guide:'How to fish',spots:'Choose a spot',trip:'Mendota Fishing Trip'};
const shortName={blade:'Spinner',crank:'Crankbait',jig:'Jig',spoon:'Spoon',minnow:'Minnow',popper:'Popper'};
const firstPull={
  blade:'Hold to reel steadily',jig:'Let the jig sink · Tap to lift',
  crank:'Hold to dive · Pause to rise',spoon:'Hold to pull · Pause for a flutter',
  popper:'Tap to pop · Pause for a strike',minnow:'Tap twice, then pause'
};
// A short instruction for the next input, based on what the lure is
// actually doing. No wall-clock timers run while the game is paused.
function tripRetrieve(f){
  switch(f.lure.id){
    case 'spoon':
      if(f.held)return f.pullAge<1.68?'Keep pulling the spoon':'Let go to make it flutter';
      return f.pulls&&f.pauseAge<1.15?'Wait for the flutter':'Hold Reel for two seconds';
    case 'popper':
      if(f.held)return 'Let go after the splash';
      return f.pulls&&f.pauseAge<.96?'Wait for a bite':'Tap Reel to pop the surface';
    case 'jig':
      if(!f.bottomTaps)return f.held?'Let go so the jig can sink':'Wait for the jig to touch bottom';
      if(f.held)return f.pullAge>.26?'Let go and let the jig drop':'Lift the jig';
      return f.pulls&&!f.onBottom?'Wait for bottom':'Tap Reel to lift the jig'
  }
}
export function tactics(f){
  const phase=f.phase;
  const reel=f.held?'Reeling':'Reel';
  const trip=f.trip;
  if(f.complete){
    const next=trip.next;
    return next?['Next','Next stop · '+next.short]:['Finish','Trip complete · 3 of 3']
  }
  if(f.hintTime>0)return [phase==='retrieve'?reel:'Cast',f.hint];
  switch(phase){
    case 'ready':
      if(!f.lane)return ['Aim','Turn toward open water'];
      if(trip.stop)return ['Cast','Tap Cast to reach the ring'];
      return ['Cast',f.casts?'Hold to cast farther':'Drag to aim · Hold, then release to cast'];
    case 'charging':return ['Release','Release to cast'];
    case 'flight':return ['Casting',trip.stop?'Watch for the splash':'Hold to reel when the lure lands'];
    case 'retrieve':{
      if(trip.stop)return [reel,tripRetrieve(f)];
      const nearBottom=f.water.depth-f.depth<.096;
      const action=f.lure.id;
      if(action==='jig'&&!f.pulls)return [reel,f.onBottom?'On the bottom · Tap to lift':'Let the jig sink · Tap to lift'];
      if(f.chase>.713)return [reel,'A fish is following'];
      if(f.profile.reach<.46&&f.age>1.87){
        if(f.lure.sink>.19)return [reel,f.held?'Pause to reach deeper fish':'Let the lure sink'];
        return [reel,'Deep water · Try a jig or spoon']
      }
      if(action==='spoon'&&!f.pulls&&f.depth>2.55&&f.profile.reach>.68)return [reel,'At depth · Hold to pull'];
      if(!f.pulls)return [reel,firstPull[action]];
      if(f.held&&f.pullAge>1.26&&action!=='blade'){
        const cue=action==='crank'?'Pause to rise':action==='spoon'?'Pause for a flutter':'Pause between pulls';
        return [reel,cue]
      }
      if(!f.held&&nearBottom&&action!=='popper')return [reel,'On the bottom · Reel to lift'];
      if(f.held&&action==='blade')return [reel,'Steady retrieve'];
      return [reel,f.lure.action]
    }
    case 'strike':return ['Strike!',f.held?'Let go and press again':'Press now to set the hook'];
    case 'fight':{
      if(f.tension>.81)return f.held?['Let go','Line tight · Ease off']:['Wait','Let tension drop'];
      if(f.tension<.17)return f.held?[reel,'Keep reeling to take up slack']:['Reel now','Slack · Hold to reel'];
      if(f.running&&f.tension>.52)return [f.held?'Let go':'Wait','Fish running · Let it pull'];
      if(trip.stop&&!f.held)return [reel,'Hold Reel while the line is green'];
      return [reel,f.energy<.21?'Reel into the net':'Keep tension in the green']
    }
    case 'lifting':return ['Landing','Into the net'];
    case 'landed':return ['Release',''];
    case 'release':return ['Released','Back to Lake Mendota'];
    default:return ['','']
  }
}

export class TackleUI{
  constructor(owner){
    this.owner=owner;
    this.hud=document.querySelector('#hud');
    const entry=this.entry=document.createElement('button');
    entry.id='go-fishing';entry.className='glass';entry.hidden=true;
    entry.title='Fish Lake Mendota (J)';entry.setAttribute('aria-label',entry.title);
    entry.setAttribute('aria-keyshortcuts','J');
    entry.innerHTML=`${symbol('FishingRod',21)}<span>Fish</span>${key('J')}`;
    entry.addEventListener('click',()=>owner.toggle());
    this.hud.querySelector('.shortcuts').prepend(entry);
    const el=this.el=document.createElement('section');
    el.id='fishing-hud';el.hidden=true;el.setAttribute('aria-label','Fishing');
    el.innerHTML=`
      <div class="depth-sounder glass">
        <div class="trip-goal" hidden>
          <i>${symbol('Trophy',18)}</i><div><small></small><b></b></div>
        </div>
        <div class="sound-sample">
          <i>${symbol('Waves',19)}</i><div><strong></strong><span></span></div>
        </div>
      </div>
      <div class="line-marker" aria-hidden="true"><i></i><b></b></div>
      <div class="tackle-deck">
        <div class="fish-call glass" hidden>
          <strong></strong><span></span><small></small>
          <button id="catch-photo" data-do="photo" aria-keyshortcuts="P"
            title="Photograph your catch (P)" aria-label="Photograph your catch">${symbol('Camera',21)}</button>
        </div>
        <div class="line-cue glass"><span></span><div class="strain" hidden>
          <div></div><i></i></div>
        </div>
        <div class="tackle-bar glass">
          <button id="fishing-tackle" title="Lures and catch log (L)" aria-haspopup="dialog" aria-keyshortcuts="L">
            <i></i><span><strong></strong><small>Lures &amp; log</small></span>${symbol('ChevronUp',15)}
          </button>
          <button id="fishing-action" aria-keyshortcuts="Space" aria-describedby="fishing-tip">
            <span></span>${key('Space')}
          </button>
          <button id="fishing-stop" title="Put away the rod (J)" aria-label="Put away the rod" aria-keyshortcuts="J">
            ${symbol('X',19)}
          </button>
        </div>
      </div>
      <div class="fishing-announce" id="fishing-tip" role="status"></div>
      <div class="fishing-announce" role="alert"></div>`;
    this.hud.append(el);
    const node=selector=>el.querySelector(selector);
    this.tackle=node('#fishing-tackle');this.action=node('#fishing-action');
    this.exit=node('#fishing-stop');
    this.cue=node('.line-cue');this.message=node('.line-cue span');
    this.sounder=node('.depth-sounder');this.waterName=node('.depth-sounder strong');
    this.goal=node('.trip-goal');this.sample=node('.sound-sample');
    this.goalTitle=node('.trip-goal small');this.objective=node('.trip-goal b');
    this.reading=node('.depth-sounder span');this.marker=node('.line-marker');
    this.range=node('.line-marker b');this.label=this.action.querySelector('span');
    this.gauge=node('.strain');this.progress=node('.strain div');this.needle=node('.strain i');
    this.card=node('.fish-call');this.live=node('[role=status]');this.alert=node('[role=alert]');
    this.exit.addEventListener('click',()=>owner.stow(true));
    this.tackle.addEventListener('click',()=>owner.tackle());
    this.action.addEventListener('pointerdown',e=>{
      if(e.button||this.pointer!=null)return;
      // Next and Finish use the native click. Opening a dialog on
      // pointerup would retarget the following touch click to its backdrop.
      this.advanceClick=owner.line.complete;
      if(this.advanceClick)return;
      e.preventDefault();this.pointer=e.pointerId;
      this.action.setPointerCapture(e.pointerId);owner.press('pad')
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      this.action.addEventListener(type,e=>{
        if(e.pointerId!==this.pointer)return;
        this.pointer=null;owner.release('pad',type!=='pointerup')
      })
    }
    this.action.addEventListener('contextmenu',e=>e.preventDefault());
    // Virtual clicks from keyboards and screen readers have no duration.
    this.action.addEventListener('click',e=>{
      if(!e.detail||this.advanceClick&&owner.line.complete)owner.tap();
      this.advanceClick=false
    });
    const box=this.box=document.createElement('dialog');
    box.id='fishing-box';box.setAttribute('aria-labelledby','fishing-title');
    document.body.append(box);
    box.addEventListener('click',e=>this.dispatch(e));
    box.addEventListener('close',()=>owner.menuClosed())
  }
  show(on){
    this.hud.classList.toggle('fishing',on);
    this.el.hidden=!on;
    if(!on)this.marker.hidden=true;
    else this.update(this.owner.line,true)
  }
  point(p){
    const visible=!this.owner.line.complete&&p&&p.z<1&&p.z> -1&&Math.abs(p.x)<.945&&p.y>-.82&&p.y<.86;
    this.marker.hidden=!visible;
    if(visible)this.marker.style.transform=
      `translate(${((p.x+1)*innerWidth*.5).toFixed(2)}px,${((1-p.y)*innerHeight*.5).toFixed(2)}px)`
  }
  labelLure(lure){
    this.current=lure;
    this.tackle.querySelector('i').innerHTML=lureArt(lure.id);
    const tag=this.tackle.querySelector('strong');
    tag.innerHTML=`<b>${lure.name}</b><em>${shortName[lure.id]}</em>`
  }
  landed(f){
    const {species,mm,best}=f.fish;
    if(this.caught===f.fish)return;
    this.caught=f.fish;
    this.card.querySelector('small').innerHTML=best?symbol('Trophy',15)+' Personal best':'Landed';
    text(this.card.querySelector('strong'),species.name);
    text(this.card.querySelector('span'),centimeters(mm)+' · '+inches(mm))
  }
  tripGoal(f){
    const {stop,won}=f.trip;
    this.goal.hidden=!stop;
    if(!stop)return;
    let objective=stop.goal;
    if(stop.id==='point'){
      if(f.bottomTaps)objective='Land and release';
      else if(f.hooked||f.inNet||f.phase==='strike')objective='Release and try again'
    }
    this.goal.classList.toggle('earned',won);
    text(this.goalTitle,(fishingStops.indexOf(stop)+1)+' / 3 · '+stop.short);
    text(this.objective,won?'✓ '+stop.earned:objective)
  }
  update(f,force=false){
    if(!f.active)return;
    const phase=f.phase,landed=phase==='landed',fight=f.hooked;
    if(!force&&this.phase===phase&&f.clock<this.next)return;
    this.next=f.clock+.043;this.phase=phase;
    if(this.el.dataset.phase!==phase)this.el.dataset.phase=phase;
    if(this.current!==f.lure)this.labelLure(f.lure);
    this.marker.classList.toggle('floating',f.floating);
    this.el.classList.toggle('stop-complete',f.complete);
    const [verb,instruction]=tactics(f);
    text(this.label,verb);
    text(this.message,instruction);
    this.card.hidden=!landed;this.cue.hidden=landed;
    this.tripGoal(f);
    this.sample.hidden=!f.lane||!f.water||f.inNet||f.complete;
    this.sounder.hidden=this.goal.hidden&&this.sample.hidden;
    if(!this.sample.hidden){
      const water=f.water,d=f.aiming?f.projected:f.distance;
      text(this.waterName,water.name+' · '+metre(water.depth));
      text(this.range,Math.round(d)+' m');
      let hint='Try for '+f.profile.best.name.toLowerCase();
      if(water.school>.731)hint='Baitfish schooling';
      if(f.profile.reach<.46)hint=f.lure.sink>.19?'Let the lure sink':'Try a sinking lure';
      if(phase==='retrieve'||phase==='strike'){
        hint=f.depth<.035?'Lure at surface':'Lure '+metre(f.depth)+' down';
        if(phase==='retrieve'&&f.onBottom)hint='On the bottom';
        else if(phase==='retrieve'&&f.lure.id==='jig'&&!f.bottomTaps)hint=metre(Math.max(.1,water.depth-f.depth))+' to bottom'
      }else if(fight){
        hint=f.fish.species.name
      }
      text(this.reading,hint)
    }
    this.gauge.hidden=!(fight||phase==='charging'||phase==='strike');
    if(!this.gauge.hidden){
      const v=fight?f.tension/1.105:phase==='charging'?f.power:f.biteLeft;
      const percent=(clamp(v)*100).toFixed(1)+'%';
      this.needle.style.left=percent;this.progress.style.width=percent;
      this.gauge.classList.toggle('at-risk',fight&&!f.safe)
    }
    if(landed)this.landed(f);
    const title=f.inNet?'Catch log':fight||phase==='strike'?'How to fish':f.trip.stop?'Trip & log':'Lures & log';
    const actionable=f.complete||!!f.lane&&!['lifting','release'].includes(phase);
    this.tackle.setAttribute('aria-label',f.lure.name+'. '+title);
    this.action.setAttribute('aria-pressed',String(f.held));
    this.action.setAttribute('aria-disabled',String(!actionable));
    this.action.classList.toggle('urgent',fight&&(f.tension>.81&&f.held||f.tension<.17&&!f.held));
    this.tackle.title=title+' (L)';
    text(this.tackle.querySelector('small'),title);
    if(landed){
      text(this.live,f.fish.species.name+', '+centimeters(f.fish.mm)+'. '+
        (f.fish.best?'A personal best. ':'')+'Press to release.')
    }else if(phase==='strike')text(this.alert,'Strike! '+instruction);
    else{
      text(this.alert,'');
      const goal=f.trip.stop&&phase==='ready'?this.goalTitle.textContent+'. '+this.objective.textContent+'. ':'';
      text(this.live,goal+instruction)
    }
  }
  lurePage(f){
    const note=f.phase==='retrieve'||f.phase==='flight'?
      'Changing lures brings your line in.':'Choose a lure to match the fish you’re after.';
    return `<p class="fish-note">${note}</p><div class="lure-tray">${lures.map(l=>`
      <button class="bait-pick" data-bait="${l.id}" aria-pressed="${f.lure.id===l.id}">
        <i>${lureArt(l.id)}</i>
        <span><strong>${l.name}</strong><small>${l.weight} · ${l.targets}</small>
          <b>${l.action}</b></span>${symbol('Check',15)}
      </button>`).join('')}</div>
      ${f.canRecall?`<button class="fish-reset" data-fishing="recall">${symbol('RotateCcw',16)} Bring line in</button>`:''}`
  }
  logPage(f){
    const {entries,total}=f.log;
    const ordered=[...fish].sort((a,b)=>Number(!!entries[b.id])-Number(!!entries[a.id]));
    return `<div class="log-totals">
        <span>${Object.keys(entries).length} of ${fish.length} species</span>
        <b>${total} landed</b></div>
      <ul class="catch-list">${ordered.map(type=>{
        const best=entries[type.id];
        const sub=best?`${best.count} landed · Best on ${tackleById(best.lure).name.toLowerCase()}`:type.habit;
        const measure=best?`<em>${centimeters(best.mm)}<small>${inches(best.mm)}</small></em>`:'';
        const idx=fish.indexOf(type);
        const suggested=lures.reduce((a,b)=>a.match[idx]>=b.match[idx]?a:b);
        let field=suggested.name+' · '+suggested.tip;
        if(best?.note){
          const n=best.note,where=n.late?'Afternoon':'Morning';
          const depth=n.down?'Lure '+metre(n.down/10)+' down':'Lure at the surface';
          field=where+' · '+n.name+' · '+metre(n.dm/10)+' deep · '+depth
        }
        return `<li><details>
          <summary>${fishArt(type.id)}
            <span><strong>${type.name}</strong><small>${sub}</small></span>${measure}
            ${symbol('ChevronDown',15)}
          </summary>
          <div class="field-note">
            ${type.mark}. ${best?type.habit:''}
            <small>${field}</small>
          </div>
        </details></li>`
      }).join('')}</ul>
      <p class="log-note">${f.log.storage?'Best lengths are saved in this browser.':'Catch records last for this session.'} All fish are released.</p>`
  }
  guidePage(f){
    const steps=[
      ['Aim over open water','Drag the view or use the arrows. Hold Cast to build range, then let go. A tap casts a medium distance.'],
      ['Work the lure',f.lure.tip+' Hold the button to reel. Release to pause.'],
      ['Set the hook','When Strike appears, let go and press again before the timer runs out.'],
      ['Play the fish','Reel to take up slack. Ease off as tension climbs into red. Aim for green until the fish reaches the net.'],
      ['Keep a photo','Use the camera beside your catch before releasing it. In photo mode, use Catch to hide or show the net.']
    ];
    return `<ol class="fish-guide">${steps.map(([name,info],i)=>`<li>
      <i>${i+1}</i><span><strong>${name}</strong><small>${info}</small></span></li>`).join('')}</ol>
      <div class="fish-keys">${key('Space')} Cast or reel ${key('L')} Tackle ${key('J')} Put rod away</div>
      <p class="fish-touch">Tap the lure for tackle. Tap × to put the rod away.</p>
      <p class="log-note">Depths are approximate. Fish activity and catches are simulated.</p>`
  }
  tripPage(f){
    const {stop,marks,next,storage}=f.trip;
    const head=next?marks.size+' of 3 goals met':'Trip complete · 3 of 3';
    const note=next?'Pick a stop to travel there with the right lure.':'A bite at the pier, a hook in the shallows and a catch off the Point.';
    return `<div class="trip-score${next?'':' finished'}">
        <i>${symbol('Trophy',21)}</i><div><strong>${head}</strong><span>${note}</span></div>
      </div>
      <div class="trip-stops">${fishingStops.map((s,i)=>{
        const completed=marks.has(s.id);
        const status=completed?'Replay':s===stop?'Retry':s===next&&marks.size?'Next':'Start';
        return `<button data-trip="${s.id}">
          <i>${lureArt(s.lure)}</i>
          <span><small>${completed?'✓ Complete':s.mode==='kayak'?'Kayak':'Pier'} · ${shortName[s.lure]}</small>
          <strong>${i+1}. ${s.name}</strong><span>${s.tip}</span></span>
          <b>${status}${symbol('ChevronRight',14)}</b>
        </button>`
      }).join('')}</div>
      ${stop?`<button class="fish-reset" data-fishing="free">${symbol('FishingHook',17)} Free fishing here</button>`:''}
      <p class="log-note">${storage?'Progress is saved in this browser.':'Progress lasts for this session.'} Depths and fish behavior are simulated.</p>`
  }
  spotPage(){
    this.spots=this.owner.spots();
    return `<p class="fish-note">Free fishing from shore, a pier or a kayak at rest.</p>
      <div class="fish-spots">${this.spots.map((spot,i)=>`
        <button data-spot="${i}"><i>${symbol(spot.icon,22)}</i>
          <span><strong>${spot.name}</strong><small>${spot.detail}</small></span>
          ${symbol('ChevronRight',17)}</button>`).join('')}</div>`
  }
  page(name){
    const box=this.box,f=this.owner.line;
    const engaged=f.hooked||f.inNet||f.phase==='strike';
    const available=engaged?tabs.slice(1,3):f.trip.stop?[tabs[4],...tabs.slice(1,4)]:tabs;
    if(!available.some(([id])=>id===name))name=engaged?f.inNet?'log':'guide':'trip';
    const content=name==='lures'?this.lurePage(f):name==='log'?this.logPage(f):
      name==='guide'?this.guidePage(f):name==='trip'?this.tripPage(f):this.spotPage();
    const focus=box.open;
    box.dataset.page=name;
    box.innerHTML=`<div class="panel-inner"><header>
        <div><small>${symbol('FishingRod',16)} Lake Mendota</small><h2 id="fishing-title">${title[name]}</h2></div>
        <button data-fishing="close" title="Close" aria-label="Close">${symbol('X',18)}</button>
      </header>
      <div class="tabs" role="group" aria-label="Fishing">
        ${available.map(([id,label,icon])=>`<button data-section="${id}" aria-pressed="${id===name}">
          ${symbol(icon,16)}${label}</button>`).join('')}
      </div><div class="fishing-content">${content}</div></div>`;
    if(!focus)box.showModal();
    box.scrollTop=0;
    box.querySelector(focus?'[aria-pressed=true]':'[data-fishing=close]')?.focus({preventScroll:true})
  }
  dispatch(e){
    const btn=e.target.closest('button'),box=this.box;
    if(!btn){
      if(e.target===box){
        const b=box.getBoundingClientRect();
        if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)box.close()
      }
      return
    }
    const d=btn.dataset,f=this.owner.line;
    if(d.section)this.page(d.section);
    if(d.fishing==='close')box.close();
    if(d.fishing==='free')this.owner.free();
    if(d.trip)this.owner.travel(tripStop(d.trip),true);
    if(d.fishing==='recall'){f.recall();box.close()}
    if(d.bait&&f.select(d.bait)){
      if(f.active)box.close();else this.page('spots')
    }
    if(d.spot!==undefined){
      box.close();this.owner.travel(this.spots[Number(d.spot)])
    }
  }
}
