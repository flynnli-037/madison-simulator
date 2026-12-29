// Run with Vite serving the app. Reuse the real simulation, menus and
// keyboard/touch input. Only the WebGL surface is replaced for layout tests.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const sizes=[
  [320,568],[340,640],[360,640],[375,667],[390,844],[414,852],[430,932],
  [476,697],[520,662],[540,715],[568,796],[598,644],[667,891],[768,1024],
  [820,1170],[900,1360],[320,382],[412,364],[480,320],[568,320],[578,330],
  [583,324],[620,375],[663,375],[695,390],[717,395],[740,360],[812,390],
  [844,390],[920,410],[915,535],[1024,576],[1280,782],[1440,900],[1920,1080]
];
const url=process.env.URL||'http://127.0.0.1:5174/';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
const fixture=`
 import '/src/style.css';
 import '/src/hud.css';import '/src/panels.css';
 import {FieldGoalSession} from '/src/field-goal-session.js';
 const audio={enabled:true};
 window.fg=new FieldGoalSession({game:{},audio,mute(){audio.enabled=!audio.enabled},leave(){window.left=true}});
 fg.open();document.fonts.ready.then(()=>window.ok=true)
`;
const stub=`
 export class FieldGoalView{
  resize(field){this.rect=field.getBoundingClientRect();this.width=this.rect.width;this.height=this.rect.height}
  render(){this.origin={x:.5,y:.82};this.reticle={x:.5,y:.30}}
  dispose(){}aim(x){return (x/this.width-.5)*14}
 }
`;
const errors=[];
try{
  const page=await browser.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const request=route.request(),u=new URL(request.url());
    if(request.resourceType()==='document')return route.fulfill({contentType:'text/html',
      body:'<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">'+
        '<body><script type="module">'+fixture+'</script></body></html>'});
    if(u.pathname==='/src/field-goal-view.js')return route.fulfill({contentType:'text/javascript',body:stub});
    return route.continue()
  });
  await page.goto(url);
  await page.waitForFunction(()=>window.ok,null,{timeout:60000});
  let count=0;
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const stats=await page.evaluate(()=>{
      const problems=[],root=fg.root;
      const rect=o=>o.getBoundingClientRect();
      const overlap=(a,b)=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
      const check=(state,scope=root)=>{
        const q=scope.querySelectorAll('button,input,.fg-board,.fg-mast>div,.fg-round,.fg-breeze,.fg-slider span,.fg-outcome>div');
        const visible=Array.from(q).filter(e=>e.getClientRects().length);
        for(let i=0;i<visible.length;i++){
          const a=visible[i],r=rect(a),key=a.dataset.fg||a.id||a.className||a.textContent.trim().slice(0,12);
          if(r.top<-.3||r.bottom>innerHeight+.3||r.left<-.3||r.right>innerWidth+.3)
            problems.push(state+' outside '+key);
          if(a.matches('button,input')){
            const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            if(!a.contains(hit))problems.push(state+' blocked '+key)
          }
          if(a.scrollWidth>a.clientWidth+2)problems.push(state+' overflow '+key);
          for(const b of visible.slice(i+1))if(overlap(r,rect(b)))
            problems.push(state+' overlap '+key+' vs '+(b.dataset.fg||b.id||b.className));
        }
      };
      for(const players of [1,2]){
        fg.sim.reset(players);fg.adjust(-13.75,100);fg.refresh();check('ready'+players);
        if(rect(fg.field).height<155)problems.push('too little field');
        fg.show('menu');check('menu',fg.modal);fg.dismiss();
        fg.go();check('flight');fg.go();check('miss');
        fg.sim.reset(players);fg.refresh();
        for(let i=0;i<players*5;i++){
          fg.sim.launch();fg.advance(10);if(!fg.sim.finished)fg.sim.next()
        }
        check('final');
        fg.go();fg.dismiss()
      }
      return problems
    });
    if(stats.length)errors.push([width,height,stats]);
    count+=2;
    if(process.env.CAPTURE&&[320,375,390,568,812,1024,1440].includes(width)){
      await page.evaluate(()=>{fg.sim.reset(2);fg.refresh()});
      await page.screenshot({path:process.env.OUT+'/'+width+'-'+height+'.png'})
    }
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{fg.sim.reset(1);fg.refresh();fg.field.focus()});
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('Shift+ArrowUp');
  assert.deepEqual(await page.evaluate(()=>fg.sim.shot),{aim:-1,power:49});
  await page.keyboard.press('Space');await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>fg.sim.score),3);
  await page.tap('[data-fg=replay]');await page.tap('[data-fg=next]');
  assert.equal(await page.evaluate(()=>fg.sim.results.length),1);
  await page.tap('[data-fg=next]');assert.equal(await page.evaluate(()=>fg.sim.index),1);
  await page.tap('[data-fg=menu]');await page.tap('[data-side="2"]');
  await page.tap('[data-fg=start]');assert.equal(await page.evaluate(()=>fg.sim.players),2);
  await page.tap('[data-fg=help]');await page.keyboard.press('Escape');
  await page.tap('header [data-fg=leave]');assert(await page.evaluate(()=>window.left&&!fg.root));
  assert.deepEqual(errors,[]);
  console.log(count,'field layouts, input, replay and safe exits passed')
}finally{await browser.close()}
