import {icon} from './interface.js';
import {drills,windText,YARD,BAR} from './field-goal-sim.js';

const ball=`<svg aria-hidden="true" viewBox="0 0 36 36" width="39" height="39" fill="none">
  <g transform="rotate(42,18,18)">
   <path d="M18 1Q36 18 18 35Q0 18 18 1Z" fill="#d08a51" stroke="#ffd699" stroke-width="1.6"/>
   <path d="M18 1Q13 18 18 35Q0 18 18 1Z" fill="#942f1f"/>
   <path d="M11.5 10H24.5M11.5 26H24.5" stroke="#fff6e0" stroke-width="2.6"/>
   <path d="M18 12V24M14.7 14H21.3M14.7 17H21.3M14.7 20H21.3M14.7 23H21.3" stroke="#fff6e0" stroke-width="1.7"/>
  </g>
</svg>`;
const tool=(key,name,svg)=>`<button type="button" title="${name}" aria-label="${name}" data-fg="${key}">${icon(svg,18)}</button>`;
const range=(key,title,min,max,step)=>`<label class="fg-slider">
  <span>${title}<output for="fg-${key}"></output></span>
  <input type="range" id="fg-${key}" aria-label="${title}" min="${min}" max="${max}" step="${step}">
</label>`;
const wind=`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none">
  <path d="M2 8h12a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 1-2.5 2.5M4 16h6a2.5 2.5 0 1 1-2.5 2.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
</svg>`;

export const layout=`
<header>
  <div class="fg-mast">
    ${tool('leave','Back to campus (Esc)','ChevronLeft')}
    ${ball}
    <div><small>Camp Randall Stadium</small><h1 id="fg-title">Field goals</h1></div>
  </div>
  <div class="fg-board"></div>
  <div class="fg-tools">
    <button data-fg="menu" aria-label="New game and number of players">${icon('UsersRound',18)}<span></span></button>
    ${tool('help','How to kick (H)','CircleHelp')}
    ${tool('mute','Mute sound','Volume2')}
  </div>
</header>
<div class="fg-field" tabindex="-1" aria-label="Aim by moving across the field, or swipe up from the ball to kick. Use arrows and Space on a keyboard.">
  <div class="fg-round"><small></small><strong></strong></div>
  <div class="fg-breeze">${wind}<div><b></b><small></small></div></div>
  <span class="fg-reticle" aria-hidden="true"><i></i></span>
  <div class="fg-hint" aria-hidden="true"><span></span></div>
  <span class="fg-call" hidden aria-hidden="true"></span>
</div>
<footer>
  <div class="fg-setup">
    ${range('aim','Aim',-14,14,.25)}
    ${range('power','Power',0,100,1)}
    <button data-fg="kick" class="fg-primary">Kick${icon('ArrowUp',19)}<kbd>Space</kbd></button>
  </div>
  <div class="fg-outcome" hidden>
    <div><strong></strong><p></p></div>
    <button class="fg-replay" data-fg="replay" aria-label="Replay last kick">${icon('RotateCcw',17)}<span>Replay</span></button>
    <button class="fg-primary" data-fg="next"><span></span>${icon('ArrowRight',18)}</button>
  </div>
</footer>
<div class="fg-modal" hidden>
  <section role="dialog" aria-modal="true" aria-labelledby="fg-heading">
    <div class="fg-titlebar"><h2 id="fg-heading"></h2>${tool('back','Close','X')}</div>
    <div class="fg-content"></div>
  </section>
</div>
<p role="status" class="fg-announce" aria-atomic="true"></p>`;

export const help=`
  <p>Five kicks, starting at 23 yards. Send the ball between the yellow posts and over the crossbar for three points.</p>
  <h3>Read the wind</h3>
  <p>The white ring shows your aim before the wind blows. Aim left in a rightward wind, and right in a leftward wind. A headwind takes distance off the kick.</p>
  <h3>Take the kick</h3>
  <p>Tap the field or slide to aim. Set power and press Kick. You can also swipe up from the ball. A longer swipe adds power, and the angle sets your aim.</p>
  <p>On a keyboard use ← → to aim and ↑ ↓ for power. Hold Shift for smaller steps. Space kicks, skips the flight or advances to the next attempt.</p>
  <p>Replay shows your attempt in slow motion from the sideline. With reduced motion, the original camera stays in place.</p>
  <h3>Win on accuracy</h3>
  <p>One or two people play on this device. If the score is tied, center hits decide the winner. A center hit passes cleanly within one yard of center and 4–20 feet above the bar.</p>
  <button class="fg-primary" data-fg="back">Back to the field</button>`;

export function choices(n){
  return `<p>Try five distances from 23 to 50 yards in shifting winds.</p>
    <div class="fg-modes">${['Solo','Two players'].map((s,i)=>`
      <button data-side="${i+1}" aria-pressed="${n===i+1}">${icon(i?'UsersRound':'UserRound',19)}${s}</button>`).join('')}
    </div>
    <p>${n===1?'Beat your best score on this device.':'Take turns on this device with the same kicks and winds.'} A new drive clears this scorecard.</p>
    <button class="fg-primary" data-fg="start">Start new drive</button>`
}
export function card(sim,all=false){
  const rows=[];
  for(let player=0;player<sim.players;player++){
    const active=sim.turn===player;
    const marks=drills.map(({yards},i)=>{
      const r=sim.outcome(i,player);
      const kind=r?.center?'center':r?.good?'good':r?'miss':i===sim.index&&active?'here':'';
      const label=kind==='center'?'center hit':kind==='good'?'good':kind==='miss'?'miss':kind==='here'?'current':'up next';
      return `<span class="fg-${kind}" aria-label="${yards} yards, ${label}" title="${yards} yd · ${label}">${all?yards:
        r?.center?'★':r?.good?icon('Check',15):r?icon('X',15):yards}</span>`
    }).join('');
    rows.push(`<div class="fg-card" data-active="${active}">
      <b>${sim.players===2?'P'+(1+player):'YDS'}</b>${marks}
      <strong>${sim.scores[player]}<small>pts</small></strong>
    </div>`)
  }
  return rows.join('')
}
const feet=m=>Math.max(1,Math.round(m/.3048));
export function decision(result){
  const r=result,dist=feet(r.offset);
  if(r.good){
    const label=r.center?'Center hit':'Field goal';
    return [label+' · +3',feet(r.y-BAR)+' ft above the bar'+(r.center?' · ★':'')]
  }
  if(r.code==='short')return ['Short',Math.max(1,Math.ceil(r.offset/YARD))+' yd short · Add power.'];
  if(r.code==='low')return ['Too low','Below the bar · Add power.'];
  if(r.code==='bar')return ['Off the crossbar','A little more power.'];
  if(r.code==='post')return ['Off the upright','Aim a little more '+(r.contactX>0?'left.':'right.')];
  return ['Wide '+r.code,dist+' ft wide · Aim farther '+(r.code==='right'?'left.':'right.')]
}
export function stateText(sim){
  const who=sim.players===2?'Player '+(1+sim.turn)+'. ':'';
  return who+'Kick '+(1+sim.index)+' of 5, '+sim.round.yards+' yards. Wind '+windText(sim.round)+'.'
}
export function summary(sim,best){
  const people=sim.players;
  const title=people===2?(sim.winner===null?'Tie game':'Player '+(1+sim.winner)+' wins'):
    sim.score===15?'Five for five!':sim.score+' of 15 points';
  const details=sim.scores.slice(0,people).map((points,i)=>{
    const long=drills.reduce((n,d,j)=>sim.outcome(j,i).good?d.yards:n,0);
    return `<div class="fg-stat"><b>${people===2?'P'+(1+i):'Made'}</b>
      <span>${points/3} / 5</span><span>${long?long+' yd':'—'}</span><span>★ ${sim.center[i]}</span></div>`
  }).join('');
  return [title,`<div class="fg-data">${card(sim,true)}</div>
    <div class="fg-stat"><small></small><small>Kicks</small><small>Longest</small><small>Center</small></div>
    ${details}
    <p>${people===1?'Best on this device · '+best+' points.':
      sim.scores[0]===sim.scores[1]?'Center hits break tied scores.':'Five attempts each.'}</p>
    <button class="fg-primary" data-fg="again">Play again</button>
    <button class="fg-exit" data-fg="leave">Return to campus</button>`]
}
