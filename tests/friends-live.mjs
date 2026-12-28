// Two real player sessions. Run on the room-enabled dev server with WebGL 2.
// Use DRAW_LIMIT=1 to cap idle repainting between steps on software GL.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const afloat=process.env.AFLOAT==='1',fishing=process.env.ANGLING==='1';
const base=process.env.URL||'http://127.0.0.1:5227/';
const out=process.env.OUT||'../scratch',tag=process.env.TAG||'players-';
mkdirSync(out,{recursive:true});
const chromiumPath=process.env.CHROME||'/usr/bin/chromium';
const browser=await chromium.launch({executablePath:chromiumPath,
  args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
const errors=[],requests=[];
const start=Date.now(),log=(...a)=>console.log(Math.round((Date.now()-start)/1000)+'s',...a);
const shot=(page,name)=>page.screenshot({path:out+'/'+tag+name+'.jpg',quality:94,timeout:85000});
const tap=(page,s)=>page.locator(s).first().click({timeout:125000});
const wait=(page,fn,arg)=>page.waitForFunction(fn,arg,{timeout:120000,polling:145});
const peers=(page,n)=>wait(page,n=>tour.friends.room?.status==='live'&&tour.friends.room.peers.size===n,n);
async function enter(link,phone){
  const page=await browser.newPage({viewport:phone?{width:390,height:812}:{width:965,height:583},
    hasTouch:phone,isMobile:phone,deviceScaleFactor:1});
  page.setDefaultTimeout(125000);
  page.on('console',m=>{
    if(m.type()==='error'){errors.push(m.text());console.error('console',m.text().slice(0,490))}
  });
  page.on('pageerror',e=>{console.error('Game error',e.message);errors.push(e.message)});
  page.on('request',r=>{if(r.url().includes('/api/lakeside/'))requests.push(r.method())});
  await page.routeWebSocket(u=>u.protocol==='ws:'&&u.hostname==='127.0.0.1',()=>{});
  const url=new URL(link);
  url.searchParams.set('quality','performance');url.searchParams.set('rt','off');
  if(afloat){url.searchParams.set('mode','sail');url.searchParams.set('start','terrace');url.searchParams.set('light','afternoon')}
  if(fishing){url.searchParams.set('mode','walk');url.searchParams.set('start','mendota')}
  await page.goto(url.href);
  await wait(page,()=>window.tour||document.querySelector('#panel[data-name=error]'));
  await page.evaluate(slow=>{
    if(!window.tour)throw Error(document.querySelector('#panel').textContent);
    if(slow==='afloat'){
      // The helm test drives the real physics clock at chosen intervals,
      // while two independent browsers exchange samples in real time.
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>cb.name==='update'?-1:raf(cb);
      return
    }
    if(!slow)return;
    const {game}=tour;
    const draw=game.render.bind(game);
    game.render=(dt,opt)=>{
      if(dt===0||opt?.force||game.force||!game.ready)draw(dt,opt)
    }
  },afloat||fishing?'afloat':process.env.DRAW_LIMIT==='1');
  await tap(page,'#play');
  await wait(page,()=>!document.querySelector('#hud').hidden&&document.querySelector('#loading').hidden);
  log('Ready',phone?'touch':'desktop');
  return page
}
async function render(page,name){
  const report=await page.evaluate(()=>{
    const {game:g,friends:f,state:s}=tour;
    g.render(0);
    const gl=g.renderer.getContext(),peer=[...f.room.peers.values()][0];
    const p=peer.motion.read(performance.now());
    const record=f.company?.records.get(peer.id);
    const pixels=g.canvas.toDataURL('image/jpeg',.966).split(',')[1];
    return {name:peer.name,mode:p.mode,d:Math.hypot(s.x-p.x,s.z-p.z),
      label:document.querySelector('.friend-label')?.textContent,visible:record?.actor.mesh.visible,
      model:record?.actor.source?.id,count:g.renderer.info.render.calls,pixels,gl:gl.getError()}
  });
  const {pixels,...r}=report;
  writeFileSync(out+'/'+tag+name+'.jpg',Buffer.from(pixels,'base64'));
  log(name,r);
  assert.equal(r.gl,0);
  assert(r.model&&r.visible&&r.count>25&&r.d>.8);
  return r
}
try{
  const a=await enter(base,false);
  assert.equal(requests.length,0);
  await a.keyboard.press('v');
  await a.waitForSelector('#friends [data-room="create"]');
  await shot(a,'new');
  assert.equal(await a.isChecked('#friends [name="direct"]'),false);
  await tap(a,'[data-room="create"]');await peers(a,0);
  const code=await a.evaluate(()=>tour.friends.room.code);
  const {href}=await a.evaluate(async()=>{
    const {inviteURL}=await import('/src/room-meet.js');
    const {friends,state}=tour;
    return {href:inviteURL(friends.room.code,state)}
  });
  assert.equal(new URL(href).hash,'#room='+code);
  await tap(a,'[data-room="copy-link"]');
  await wait(a,()=>!document.querySelector('#friend-link').hidden||
    document.querySelector('.room-status').textContent.includes('copied'));
  if(await a.isVisible('#friend-link'))assert.equal(await a.inputValue('#friend-link'),href);
  const b=await enter(href,true);
  await b.waitForSelector('[data-room="join"]');
  assert.equal(await b.evaluate(()=>!!tour.friends.room),false);
  await peers(a,0);
  await shot(b,'consent');
  await tap(b,'[data-room="join"]');
  await Promise.all([peers(a,1),peers(b,1)]);
  assert.equal(new URL(b.url()).hash,'');
  await shot(a,'members');await shot(b,'list');
  await tap(b,'[data-room="meet"]');
  await wait(b,()=>tour.view()==='game'&&document.querySelector('#loading').hidden);
  await wait(a,()=>{const s=tour.state,p=[...tour.friends.room.peers.values()][0].motion.read(performance.now());
    return Math.hypot(s.x-p.x,s.z-p.z)>2});
  await tap(a,'.room-resume');
  if(fishing){
    const {testFishing}=await import('./fishing-friends.mjs');
    await testFishing({a,b,wait,log,out,tag})
  }else if(afloat){
    const {testBoats}=await import('./two-boats.mjs');
    await testBoats({a,b,wait,log,out,tag})
  }else{
    assert.equal((await render(b,'friend')).name,'Cardinal');
    await shot(b,'touch');
    await a.keyboard.press('y');
    await wait(b,()=>[...tour.friends.room.peers.values()][0].motion.samples.at(-1).greeting===1);
    const greeting=await render(b,'hello');
    assert.match(greeting.label,/Waving/);
    await a.keyboard.press('3');
    await wait(b,()=>[...tour.friends.room.peers.values()][0].motion.read(performance.now()).mode==='recumbent');
    assert.equal((await render(b,'recumbent')).mode,'recumbent');
    await a.keyboard.press('2');
    await wait(b,()=>[...tour.friends.room.peers.values()][0].motion.read(performance.now()).mode==='bike');
    assert.equal((await render(b,'bike')).mode,'bike');
  }
  await tap(b,'#tools [data-do="friends"]');
  await tap(b,'[data-room="leave"]');
  await peers(a,0);
  assert.equal(await a.locator('.friend-label').count(),0);
  assert.equal(await b.evaluate(()=>tour.friends.company),null);
  await a.keyboard.press('v');
  await tap(a,'[data-room="leave"]');
  assert.equal(await a.evaluate(()=>tour.friends.company),null);
  assert.deepEqual(errors,[]);
  if(fishing)log('Consent, pier and kayak casting, visible lure, stowing and leaving passed.');
  else if(afloat)log('Consent, two boats, five rig channels and leaving passed.');
  else log('No network calls before consent. Invitation, one mobile guest, meeting, wave, riding and leaving passed.')
}finally{await browser.close()}
