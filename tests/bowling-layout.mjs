// Run against a Vite dev server. All game inputs and the scorekeeper are
// live. Only the GL presentation is replaced for this layout check.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url=new URL(process.env.URL||'http://127.0.0.1:5174/');
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
const errors=[];
const fixture=`
 import '/src/style.css';
 import '/src/hud.css';
 import '/src/panels.css';
 import {BowlingSession} from '/src/bowling-session.js';
 const audio={enabled:true};
 window.bowling=new BowlingSession({game:{},audio,mute(){audio.enabled=!audio.enabled},leave(){window.left=true}});
 bowling.open();
 document.fonts.ready.then(()=>window.ok=true)
`;
const sizes=[
  [320,568],[360,640],[375,667],[390,844],[428,926],[480,854],[540,705],
  [660,816],[667,833],[744,1080],[820,1180],[1024,768],[1440,850],
  [320,320],[428,313],[480,320],[568,320],[623,338],[640,360],[661,414],[740,360],[844,390],
  [936,430],[768,665],[845,545],[981,768],[1270,650]
];
try{
  const page=await browser.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  await page.routeWebSocket('**/*',()=>{});
  await page.route('**/*',route=>{
    const request=route.request(),path=new URL(request.url()).pathname;
    if(request.resourceType()==='document')return route.fulfill({contentType:'text/html',
      body:'<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1">'+
        '<body><script type=module>'+fixture+'</script></body></html>'});
    if(path==='/src/bowling-view.js')return route.fulfill({contentType:'text/javascript',
      body:'export class BowlingView{width=390;resize(){}render(){}dispose(){}pick(){return .06}}'});
    return route.continue()
  });
  await page.goto(url.href);
  await page.waitForFunction(()=>window.ok);
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const problems=await page.evaluate(()=>{
      const problems=[],rect=o=>o.getBoundingClientRect();
      const {root}=bowling,field=bowling.field;
      const same=(a,b)=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
      const check=(scope,state)=>{
        const c=Array.from(scope.querySelectorAll('button:enabled,input:enabled')).filter(e=>e.getClientRects().length);
        for(let i=0;i<c.length;i++){
          const a=c[i],r=rect(a),label=a.id||a.dataset.bowling||a.dataset.pin||a.textContent;
          if(r.top<-.2||r.bottom>innerHeight+.2||r.left<-.2||r.right>innerWidth+.2)
            problems.push(state+' outside '+label);
          const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
          if(!a.contains(hit))problems.push(state+' unavailable '+label);
          for(const b of c.slice(i+1)){
            if(a.dataset.pin!=null&&b.dataset.pin!=null)continue;
            if(same(r,rect(b)))problems.push(state+' overlap '+label+' / '+(b.id||b.dataset.bowling))
          }
        }
      };
      for(const players of [1,2]){
        bowling.start(players,players===1?3:10);
        if(players===2){
          for(let i=0;i<18;i++)bowling.sim.card.add(10);
          bowling.sim.card.add(10);bowling.sim.card.add(10);
          Object.assign(bowling.shot,{aim:-.58,hook:-100,power:100});bowling.refresh()
        }
        if(rect(field).height<Math.min(145,innerHeight*.46))problems.push('cramped lane');
        if(!bowling.btn('camera').getClientRects().length)problems.push('missing wide view');
        check(root,players+'P');
        for(const e of root.querySelectorAll('.bn-slider span,.bn-box>span,.bn-name,.bn-turn strong,.bn-row')){
          if(e.clientWidth&&e.scrollWidth>e.clientWidth+1)problems.push('clips '+e.textContent)
        }
      }
      for(const which of ['menu','help','scores']){
        bowling.show(which);
        if(bowling.shade.scrollWidth>innerWidth+.5)problems.push(which+' too wide');
        if(which==='scores'){
          const card=bowling.$('.bn-details');
          for(const e of card.querySelectorAll('.bn-row,.bn-box>span,.bn-name,.bn-total'))
            if(e.scrollWidth>e.clientWidth+1)problems.push('clips score '+e.textContent);
          if(card.scrollWidth>card.clientWidth+1)problems.push('scorecard too wide')
        }
        for(const button of bowling.shade.querySelectorAll('button')){
          button.scrollIntoView({block:'center'});
          const p=rect(button),hit=document.elementFromPoint(p.left+p.width/2,p.top+p.height/2);
          if(!button.contains(hit))problems.push(which+' cannot reach '+button.textContent)
        }
        bowling.dismiss()
      }
      return [...new Set(problems)]
    });
    if(problems.length)errors.push({width,height,problems})
  }
  await page.setViewportSize({width:390,height:844});
  const tap=s=>page.tap('[data-bowling="'+s+'"]');
  await tap('menu');await page.tap('[data-players="2"]');await page.tap('[data-frames="3"]');
  await tap('start');
  assert.deepEqual(await page.evaluate(()=>[bowling.sim.card.players,bowling.sim.card.frames]),[2,3]);
  await tap('camera');
  assert(await page.evaluate(()=>bowling.view.wide&&bowling.btn('camera').getAttribute('aria-pressed')==='true'));
  await page.keyboard.press('KeyV');
  assert(await page.evaluate(()=>!bowling.view.wide&&bowling.btn('camera').getAttribute('aria-pressed')==='false'));
  await tap('mute');assert.equal(await page.evaluate(()=>bowling.audio.enabled),false);
  await page.tap('[data-pin="2"]');
  assert(await page.evaluate(()=>bowling.shot.aim>.1));
  await page.keyboard.press('KeyA');await page.keyboard.press('ArrowDown');
  assert.deepEqual(await page.evaluate(()=>[bowling.shot.hook,bowling.shot.power]),[-5,70]);
  await page.keyboard.press('Space');await page.keyboard.press('KeyH');
  assert(await page.evaluate(()=>bowling.sim.moving&&bowling.menu==='help'));
  const time=await page.evaluate(()=>bowling.sim.time);
  await page.waitForTimeout(130);
  assert.equal(await page.evaluate(()=>bowling.sim.time),time);
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');
  assert(await page.evaluate(()=>window.left&&!bowling.root));
  console.log(JSON.stringify({layouts:sizes.length*2,errors}));assert.deepEqual(errors,[])
}finally{await browser.close()}
