import {icon} from './interface.js';
import {RACK} from './bowling-sim.js';

const btn=(key,glyph,title,text='')=>`<button type="button" data-bowling="${key}" aria-label="${title}" title="${title}">${icon(glyph,18)}${text?'<span>'+text+'</span>':''}</button>`;
const emblem=`<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
  <g transform="rotate(-22 20 24)">
    <path fill="#fdf0cf" d="M14 43q-6-10-1-21c4-9 0-12 1-16a4 4 0 0 1 8 0c1 5-3 9 1 16q5 11-1 21Z"/>
    <path d="M14 12h8m-8 4h8" stroke="#a61e31" stroke-width="2.2"/>
  </g>
  <g transform="translate(10 0) rotate(13 20 23)">
    <path fill="#fff8ea" d="M14 43q-6-10-1-21c4-9 0-12 1-16a4 4 0 0 1 8 0c1 5-3 9 1 16q5 11-1 21Z"/>
    <path d="M14 12h8m-8 4h8" stroke="#a61e31" stroke-width="2.2"/>
  </g>
  <circle cx="34" cy="32" r="13.7" fill="#f1aa58" stroke="#2a171b" stroke-width="1.5"/>
  <path d="M27 29a8 8 0 0 1 10-6" stroke="#fff5ce" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <g fill="#42262a"><circle cx="38" cy="27" r="1.8"/><circle cx="33" cy="29" r="1.7"/><circle cx="38" cy="33" r="2"/></g>
</svg>`;
const rack=RACK.map((_,i)=>{
  const row=Math.floor((Math.sqrt(8*i+1)-1)*.5);
  const offset=i-row*(row+1)/2-row*.5;
  return `<button tabindex="-1" type="button" data-pin="${i}" aria-label="Aim at pin ${i+1}" style="--col:${offset};--row:${row}">${i+1}</button>`
}).join('');
function slider(key,title,min,max,step,label){
  return `<label class="bn-slider bn-${key}">
    <span>${title}<output for="bowling-${key}"></output></span>
    <input type="range" id="bowling-${key}" data-line="${key}" min="${min}" max="${max}" step="${step}" aria-label="${label}">
  </label>`
}
export const screen=`
  <header>
    <div class="bn-brand">
      ${btn('leave','ChevronLeft','Leave bowling')}
      ${emblem}
      <div><small>The Sett <span>· Union South</span></small><h1 id="bowling-title">Bowling</h1></div>
    </div>
    ${btn('camera','Camera','Wide view','Wide view')}
    <button type="button" class="bn-card" data-bowling="scores" aria-label="Open scorecard"></button>
    <div class="bn-tools">
      ${btn('menu','UsersRound','New game or change players','1 player')}
      ${btn('mute','Volume2','Mute sound')}
      ${btn('help','CircleHelp','How to bowl')}
    </div>
  </header>
  <div class="bn-field" role="region" aria-label="Lane four. Tap or drag to aim." tabindex="0">
    <div class="bn-rack" role="group" aria-label="Tap a standing pin to aim">${rack}<b>Aim at a pin</b></div>
    <div class="bn-result" hidden><strong></strong><span></span></div>
  </div>
  <footer>
    <div class="bn-board">
      <div class="bn-turn"><i></i><strong></strong><span></span></div>
      <div class="bn-controls">
        ${slider('aim','Aim',-28.5,28.5,.25,'Aim across the boards')}
        ${slider('hook','Hook',-100,100,5,'Hook left or right')}
        ${slider('power','Speed',0,100,1,'Delivery speed')}
        <button class="bn-roll" type="button" data-bowling="bowl" aria-keyshortcuts="Space">
          ${icon('ArrowUp',20)}<span>Bowl</span><kbd>Space</kbd>
        </button>
      </div>
    </div>
  </footer>
  <div class="bn-shade" hidden>
    <section role="region" aria-labelledby="bn-heading">
      ${btn('back','X','Back to the lane')}
      <small>The Sett · Union South</small>
      <h2 id="bn-heading"></h2><div class="bn-copy"></div>
    </section>
  </div>
  <span class="bn-live" role="status" aria-live="polite"></span>`;

export function scores(card,turn=card.turn,frame=card.frame,all=false){
  const start=all?0:Math.max(0,Math.min(card.frames-3,frame-1));
  const n=all?card.frames:3;
  return card.rows.map((row,i)=>{
    const values=card.scores(i);
    const cells=row.slice(start,start+n).map((f,k)=>{
      const index=start+k;
      const hot=turn===i&&frame===index&&!card.finished;
      const marks=f.map((_,j)=>card.mark(f,j)).join(' ');
      const label='Frame '+(index+1)+(marks?', '+marks:'')+(values[index]===null?'':', total '+values[index]);
      return `<span class="bn-box ${hot?'bn-active':''}" aria-label="${label}">
        <span><i>${index+1}</i><b>${marks}</b></span>
        <strong>${values[index]??(f.length?'…':'')}</strong>
      </span>`
    }).join('');
    return `<span class="bn-row ${all&&n===10?'bn-sheet ':''}${turn===i?'bn-playing':''}" data-who="${i}">
      <span class="bn-name"><i></i>${card.players===1?'You':'P'+(i+1)}</span>
      ${cells}
      <span class="bn-total"><small>Score</small>${card.total(i)}</span>
    </span>`
  }).join('')
}

export const choices=(players,frames)=>`
  <div class="bn-pick" aria-label="Players">
    <button data-players="1" aria-pressed="${players===1}">${icon('UserRound',18)}1 player</button>
    <button data-players="2" aria-pressed="${players===2}">${icon('UsersRound',18)}2 players</button>
  </div>
  <p>${players===1?'Set your own best score this visit.':'Pass the device after each frame.'}</p>
  <div class="bn-pick" aria-label="Frames">
    <button data-frames="3" aria-pressed="${frames===3}">3 frames</button>
    <button data-frames="10" aria-pressed="${frames===10}">10 frames</button>
  </div>
  <p>${frames===3?'A quick game. A perfect round scores 90.':'A full game. A perfect round scores 300.'}</p>
  <button data-bowling="start" class="bn-main">Start new game ${icon('ArrowRight',17)}</button>`;

export const instructions=`
  <p>Drag across the lane to aim, or tap a pin on the diagram. Follow the dots to the gap beside the front pin. Press <b>Bowl</b> to roll.</p>
  <p>Tap the camera or press V to see the full approach. You can still aim in the wide view.</p>
  <p><b>Hook</b> bends the ball left or right near the pins. Slower deliveries curve more. The aim slider counts boards from the center.</p>
  <p>Knock down all ten in one roll for a <b>strike (X)</b>. A strike adds your next two rolls. Clear the rest on your second roll for a <b>spare (/)</b> and add your next roll.</p>
  <p>The final frame gives you the bonus rolls you earn. Tap the scorecard to see the totals. An ellipsis means a bonus is pending.</p>
  <p class="bn-keys"><b>Keyboard</b> &nbsp; ← → aim, Shift for fine aim, ↑ ↓ speed, A and D for hook, Space to bowl and Esc to go back.</p>
  <button data-bowling="back" class="bn-main">Back to the lane</button>`;

export function summary(game,best){
  const {card}=game;
  const result=card.players===1?
    'Best this visit · '+best+' of '+card.frames*30:
    'Player 1 · '+card.total(0)+' &nbsp; · &nbsp; Player 2 · '+card.total(1);
  return `<p class="bn-end">${result}</p>
    <div class="bn-details">${scores(card,card.turn,card.frame,true)}</div>
    <button data-bowling="again" class="bn-main">${icon('RotateCcw',18)}Play again</button>
    <div class="bn-options">
      <button data-bowling="menu">${icon('UsersRound',17)}New game</button>
      <button data-bowling="leave">Leave bowling</button>
    </div>`
}
