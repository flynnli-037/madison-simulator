// Optional local Vite check with WebGL. MOBILE=1 exercises touch input.
// Set OUT to a directory to capture the two drives for visual review.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const touch=process.env.MOBILE==='1',tag=touch?'phone':'desktop';
const url=new URL(process.env.URL||'http://127.0.0.1:5174/');
for(const [k,v] of Object.entries({start:'stadium',fieldgoal:'1',quality:'performance',rt:'off'}))
  url.searchParams.set(k,v);
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']});
const errors=[];
try{
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:760},
    isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  page.setDefaultTimeout(150000);
  await page.routeWebSocket(u=>u.protocol==='ws:'&&(u.hostname==='127.0.0.1'||u.hostname==='localhost'),()=>{});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,1000))});
  const wait=fn=>page.waitForFunction(fn,null,{polling:150});
  const select=q=>touch?page.tap(q):page.click(q);
  const action=key=>select('#field-goal [data-fg="'+key+'"]:visible');
  const capture=async name=>{
    if(!process.env.OUT)return;
    mkdirSync(process.env.OUT,{recursive:true});
    await page.screenshot({path:process.env.OUT+'/fieldgoal-'+tag+'-'+name+'.jpg',quality:95})
  };
  const key=s=>page.keyboard.press(s);
  const ready=async()=>{
    await wait(()=>window.tour?.game.fieldgoal?.ready&&!tour.game.fieldgoal.queued);
    assert.equal(await page.evaluate(()=>tour.game.renderer.getContext().getError()),0)
  };
  const settle=async()=>{
    await wait(()=>!tour.game.fieldgoal.sim.airing&&!tour.game.fieldgoal.queued);
    assert.equal(await page.evaluate(()=>tour.game.renderer.getContext().getError()),0)
  };
  const kick=async(aim,power)=>{
    await ready();
    await page.locator('#fg-aim').fill(String(aim));
    await page.locator('#fg-power').fill(String(power));
    await action('kick');
    await page.evaluate(()=>{const s=tour.game.fieldgoal;if(s.sim.airing)s.go()});
    await settle()
  };
  await page.goto(url.href);
  if(await page.isVisible('#title'))await select('#play');
  await ready();
  const before=await page.evaluate(()=>tour.game.fieldgoal.view.original.size.toArray());
  await capture('start');
  await action('help');await key('Escape');
  await action('mute');await action('mute');
  const spot=await page.evaluate(()=>{
    const {view}=tour.game.fieldgoal,{origin,rect}=view;
    return {x:origin.x*rect.width+rect.left,y:origin.y*rect.height+rect.top}
  });
  if(touch){
    const cdp=await page.context().newCDPSession(page);
    const drag=(type,delta)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:delta===null?[]:
      [{x:spot.x,y:spot.y-delta,id:1}]});
    await drag('touchStart',0);await drag('touchMove',105);await drag('touchEnd',null)
  }else{
    await key('ArrowLeft');await key('Shift+ArrowDown');
    assert.equal(await page.inputValue('#fg-aim'),'-1');
    assert.equal(await page.inputValue('#fg-power'),'47');
    await key('Space')
  }
  await wait(()=>tour.game.fieldgoal.sim.phase!=='ready');await settle();
  assert.equal(await page.evaluate(()=>tour.game.fieldgoal.sim.score),3);
  await capture('good');
  await action('replay');
  await page.evaluate(()=>{const s=tour.game.fieldgoal;if(s.sim.airing)s.go()});
  await settle();
  assert.equal(await page.evaluate(()=>tour.game.fieldgoal.sim.results.length),1);
  for(const [aim,power] of [[2,49],[-3,63],[-4,67],[6,88]]){
    await action('next');await ready();
    if(power===88)await capture('last');
    await kick(aim,power)
  }
  await action('next');await wait(()=>tour.game.fieldgoal.menu==='result');
  assert.deepEqual(await page.evaluate(()=>{
    const s=tour.game.fieldgoal;
    return [s.sim.score,s.best,s.sim.center[0],s.sim.results.length]
  }),[15,15,5,5]);
  await capture('score');
  await action('again');await ready();
  assert.equal(await page.evaluate(()=>tour.game.fieldgoal.sim.score),0);
  await action('menu');await select('#field-goal [data-side="2"]');
  await action('start');await kick(-8,48);await action('next');await ready();
  assert.deepEqual(await page.evaluate(()=>{
    const s=tour.game.fieldgoal.sim;
    return [s.players,s.index,s.turn,s.results[0].code,s.shot.aim]
  }),[2,0,1,'post',0]);
  await capture('pair');
  await kick(0,43);await action('next');await ready();
  assert.deepEqual(await page.evaluate(()=>{
    const s=tour.game.fieldgoal.sim;
    return [s.turn,s.index,s.scores]
  }),[0,1,[0,3]]);
  if(touch)await action('leave');else await key('Escape');
  await wait(()=>!document.querySelector('#field-goal')&&(!tour.view||tour.view()==='game'));
  if(await page.isVisible('#hud')){
    await wait(()=>!document.getElementById('fieldgoal-near').hidden);
    await select('#fieldgoal-near');await ready();
    assert.equal(await page.evaluate(()=>tour.game.fieldgoal.sim.index),1);
    await action('leave');
    await wait(()=>!document.querySelector('#field-goal')&&tour.view()==='game')
  }else{
    // Isolated harness can check renderer ownership before the next world frame.
    assert.deepEqual(await page.evaluate(()=>{
      const r=tour.game.renderer;return [r.domElement.width,r.domElement.height]
    }),before);
    assert.deepEqual(await page.evaluate(()=>{
      const s=tour.game.fieldgoal;
      const closed=[!!s.root,!!s.view,!!s.queued,s.fx.events.size];
      s.open();const resume=[s.sim.index,s.sim.turn,s.sim.scores];
      s.close(false);return [closed,resume]
    }),[[false,false,false,0],[1,0,[0,3]]])
  }
  assert.deepEqual(errors,[]);
  console.log('Field goals '+tag+' passed, five makes, live kick, replay, post hit, device record, two players and exit')
}finally{await browser.close()}
