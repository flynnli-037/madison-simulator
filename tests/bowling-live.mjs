// Vite dev preview. Real GL, real controls and one full-speed delivery.
// Subsequent rolls fast-forward the same integrator to cover a whole game.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const touch=process.env.MOBILE==='1',tag=touch?'phone':'desktop';
const url=new URL(process.env.URL||'http://127.0.0.1:5174/');
for(const [k,v] of Object.entries({start:'union',bowling:'1',quality:'performance',rt:'off'}))url.searchParams.set(k,v);
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']});
const errors=[];
try{
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:760},
    isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  page.setDefaultTimeout(150000);
  await page.routeWebSocket(u=>u.protocol==='ws:'&&(u.hostname==='127.0.0.1'||u.hostname==='localhost'),()=>{});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500))});
  const wait=fn=>page.waitForFunction(fn,null,{polling:200});
  const select=q=>touch?page.tap(q):page.click(q);
  const action=key=>select('#bowling [data-bowling="'+key+'"]:visible');
  const capture=async name=>{
    if(!process.env.OUT)return;
    mkdirSync(process.env.OUT,{recursive:true});
    await page.screenshot({path:process.env.OUT+'/bowling-'+tag+'-'+name+'.jpg',quality:95})
  };
  const key=s=>page.keyboard.press(s);
  const ready=async()=>{
    await wait(()=>window.tour?.game.bowling?.ready&&!tour.game.bowling.queued);
    const code=await page.evaluate(()=>tour.game.renderer.getContext().getError());
    assert.equal(code,0)
  };
  const fast=async()=>{
    await action('bowl');
    await page.evaluate(()=>tour.game.bowling.sim.step(10));
    await wait(()=>!tour.game.bowling.sim.moving&&!tour.game.bowling.queued);
    assert.equal(await page.evaluate(()=>tour.game.renderer.getContext().getError()),0)
  };
  await page.goto(url.href);
  if(await page.isVisible('#title'))await select('#play');
  await ready();
  const before=await page.evaluate(()=>tour.game.bowling.view.original.size.toArray());
  await capture('start');
  await action('help');await action('back');
  if(touch)await action('camera');else await key('KeyV');
  await ready();
  assert(await page.evaluate(()=>{
    const {view:v}=tour.game.bowling,c=v.camera;
    if(!v.wide||c.position.z<24)return false;
    const {left,top,width,height}=v.rect;
    // The same physical board is selectable in either camera.
    const pt=c.position.clone().set(-.25,0,7).project(c);
    const aim=v.pick(left+width*(pt.x+1)/2,top+height*(1-pt.y)/2);
    return Math.abs(aim+.25)<1e-4
  }));
  await capture('wide');
  await action('camera');await ready();
  if(touch)await page.locator('#bowling-aim').fill('2');
  else{await key('ArrowRight');await key('ArrowRight')}
  assert.equal(await page.inputValue('#bowling-aim'),'2');
  if(touch)await action('bowl');else await key('Space');
  await wait(()=>tour.game.bowling.sim.moving);
  assert(await page.isDisabled('#bowling .bn-roll'));
  await ready();
  const first=await page.evaluate(()=>tour.game.bowling.sim.result);
  assert.equal(first.count,9);
  assert.equal(await page.locator('#bowling [data-pin]:enabled').count(),1);
  await capture('spare-attempt');
  await select('#bowling [data-pin]:enabled');
  await fast();
  assert.equal(await page.evaluate(()=>tour.game.bowling.sim.result.mark),'/');
  await page.locator('#bowling-aim').fill('2.25');
  for(let i=0;i<4;i++)await fast();
  await wait(()=>tour.game.bowling.menu==='result');
  assert.deepEqual(await page.evaluate(()=>{
    const s=tour.game.bowling;
    return [s.sim.card.total(0),s.view.coats.room.uniforms.score.value]
  }),[80,80]);
  await capture('score');
  await action('again');await ready();
  assert.equal(await page.evaluate(()=>tour.game.bowling.sim.card.total(0)),0);
  await action('menu');await select('#bowling [data-players="2"]');
  await select('#bowling [data-frames="10"]');await action('start');
  await page.locator('#bowling-aim').fill('2.25');
  await fast();
  assert.deepEqual(await page.evaluate(()=>{
    const s=tour.game.bowling;
    return [s.sim.card.players,s.sim.card.frames,s.sim.turn,s.shot.aim]
  }),[2,10,1,0]);
  await page.locator('#bowling-hook').fill('-40');
  await page.locator('#bowling-power').fill('65');
  await capture('players');
  await action('scores');await key('Escape');
  await ready();
  if(touch)await action('leave');else await key('Escape');
  await wait(()=>!document.querySelector('#bowling')&&(!tour.view||tour.view()==='game'));
  if(await page.isVisible('#hud')){
    await wait(()=>!document.getElementById('bowling-near').hidden);
    if(touch)await capture('exit');
    if(touch)await select('#bowling-near');else await key('Enter');
    await ready();
    assert.equal(await page.inputValue('#bowling-hook'),'-40');
    await select('#bowling header [data-bowling="leave"]');
    await wait(()=>!document.querySelector('#bowling')&&tour.view()==='game')
  }else{
    // An isolated renderer harness can inspect restoration before campus resizes.
    assert.deepEqual(await page.evaluate(()=>{
      const r=tour.game.renderer;
      return [r.domElement.width,r.domElement.height]
    }),before)
  }
  assert.deepEqual(errors,[]);
  console.log('Bowling '+tag+' passed: live roll, spare, strikes, 80-point finish, rematch, two players and exit')
}finally{await browser.close()}
