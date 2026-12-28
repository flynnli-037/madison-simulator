/** Offline release smoke test. Pass the package directory as an argument.
 * Set PACKAGE_URL to compare the inline JS with a running production server. */
import {existsSync,readFileSync} from 'node:fs';
import {inflateRawSync,crc32} from 'node:zlib';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {root} from '../scripts/standalone.mjs';
import {title} from '../scripts/package.mjs';

const out=resolve(process.argv[2]||join(root,'..'));
const path=join(out,title+'.html');
const html=readFileSync(path,'utf8');
const archive=readFileSync(join(out,title+'-source.zip'));
const end=archive.length-22;
assert.equal(archive.readUInt32LE(end),0x06054b50,'Missing ZIP end record');
const names=new Set();
let cursor=archive.readUInt32LE(end+16);
for(let i=0;i<archive.readUInt16LE(end+10);i++){
  assert.equal(archive.readUInt32LE(cursor),0x02014b50);
  const n=archive.readUInt16LE(cursor+28),offset=archive.readUInt32LE(cursor+42);
  const name=archive.toString('utf8',cursor+46,cursor+46+n);
  assert(name.startsWith(title+'/')&&!name.includes('..')&&!name.includes('\\'),name);
  assert(!/(?:\/(?:node_modules|dist|__pycache__)\/|\/tests\/.*\.jpe?g$|\/tmp-wave\.glsl$|\.pyc$)/i.test(name),name);
  assert.equal(archive.readUInt32LE(offset),0x04034b50);
  assert.equal(archive.toString('utf8',offset+30,offset+30+n),name);
  const file=name.slice(title.length+1);
  assert(!names.has(file),'Duplicate archive entry '+file);
  names.add(file);
  const start=offset+30+n+archive.readUInt16LE(offset+28);
  const bytes=archive.subarray(start,start+archive.readUInt32LE(cursor+20));
  const data=archive.readUInt16LE(cursor+10)===8?inflateRawSync(bytes):bytes;
  assert.equal(data.length,archive.readUInt32LE(cursor+24),file);
  assert.equal(crc32(data),archive.readUInt32LE(cursor+16),file);
  if(file==='public/credits.txt')assert(html.includes(data.toString()),'Missing credits');
  else if(file.startsWith('public/'))assert(html.includes(data.toString('base64')),'Stale build or missing asset: '+file);
  cursor+=46+n+archive.readUInt16LE(cursor+30)+archive.readUInt16LE(cursor+32)
}
assert.equal(cursor,end,'Corrupt ZIP index');
for(const file of ['public/world/campus.gz','public/world/height.gz','public/world/backdrop.gz','public/world/light.gz','public/world/groves.gz','public/world/henry.gz','public/world/afternoon.gz','public/art/afternoon.webp','public/art/treeline-late.webp',
  'public/art/treeline.webp','public/art/perennials.webp','public/art/close.webp','public/art/close-maps.webp',
  'public/credits.txt','public/art/terrace.webp','public/art/relief.webp','public/art/woodland.gz','public/art/woodland.webp',
  'server/meeting.js','server/local.mjs','server/site.js','drizzle/0000_rooms.sql','scripts/build-rooms.mjs',
  'vite.rooms.config.js','src/room-wire.js','src/friend-room.js','public/world/visitors.gz','src/district-worker.js','src/texture-worker.js','src/ray-worker.js','src/ray-shader.js','src/main.js','README.md','package.json','package-lock.json','scripts/package.mjs','tests/portable.mjs']){
  assert(names.has(file),'Missing '+file)
}
for(const dep of ['three','lucide','@fontsource-variable/dm-sans','@fontsource-variable/fraunces']){
  assert(html.includes(readFileSync(join(root,'node_modules',dep,'LICENSE'),'utf8').trim()),'Missing license for '+dep)
}
console.log('Verified all '+names.size+' ZIP entries, embedded assets and license texts.');
if(process.env.PACKAGE_URL){
  const url=process.env.PACKAGE_URL;
  const served=await fetch(url);
  assert(served.ok,'Build unavailable at '+url);
  const js=(await served.text()).match(/<script\b[^>]*\bsrc="([^"]+)"/)?.[1];
  assert(js,'Missing Vite entry in hosted build');
  const bundle=await fetch(new URL(js,served.url));
  assert(bundle.ok);
  assert(html.includes((await bundle.text()).replace(/<\/script/gi,'<\\/script')),'Different production bundle');
  console.log('Matched production JavaScript at '+url)
}

const bin=process.env.CHROME||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath:bin,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
  const context=await browser.newContext({viewport:{width:910,height:560},offline:true,serviceWorkers:'block'});
  const page=await context.newPage();
  let url=pathToFileURL(path).href;
  const trace=process.env.RT==='on';
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))});
  page.on('request',req=>{
    if(req.url()!==url&&!/^(blob|data):/.test(req.url()))requests.push(req.url().slice(0,200))
  });
  page.setDefaultTimeout(trace?130000:60000);
  try{
    await page.goto(url)
  }catch(error){
    if(!error.message.includes('ERR_BLOCKED_BY_ADMINISTRATOR'))throw error;
    // Some managed browsers disable all file:// navigation. Respect that
    // setting and feed the same bytes to a local test URL, still offline.
    console.log('Local files blocked by browser policy. Testing the HTML as an isolated offline page.');
    url=new URL(title+'.html',process.env.PACKAGE_URL||'http://127.0.0.1:3000/').href;
    await page.route(url,route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}));
    await page.goto(url)
  }
  await page.waitForSelector('#where svg');
  const ready=await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all([...document.images].map(img=>img.decode()));
    return {missing:[...document.fonts].filter(font=>font.status==='error').length,
      loaded:[...document.fonts].filter(font=>font.status==='loaded').length}
  });
  assert.equal(ready.missing,0);
  assert(ready.loaded>=2,'Expected both typefaces');
  const click=s=>page.locator(s).first().click();
  await click('#title [data-do=about]');
  for(const f of ['credits.txt','campus.gz','height.gz','backdrop.gz','groves.gz','henry.gz','light.gz','afternoon.gz']){
    const selector='#panel a[download="'+f+'"]';
    const type=await page.locator(selector).evaluate(a=>a.href.slice(0,5));
    assert.equal(type,'data:')
  }
  await page.keyboard.press('Escape');
  await click('#tools [data-do=options]');
  if(trace)await page.selectOption('#rays','on');
  await page.selectOption('#sunlight','afternoon');
  await page.waitForFunction(()=>!document.querySelector('#sunlight')?.disabled,null,{timeout:60000});
  assert.equal(await page.locator('#sunlight-status').textContent(),'');
  assert.equal(await page.locator('#sunlight').inputValue(),'afternoon');
  await click('#panel .primary[data-do=close]');
  await click('#play');
  await page.waitForSelector('#hud:visible');
  assert.equal(await page.locator('#area').textContent(),'Memorial Union Terrace');
  await page.keyboard.press('2');
  await page.waitForSelector('#speed:visible');
  await page.keyboard.press('r');
  await page.keyboard.press('m');
  await page.waitForSelector('.atlas-overlay:visible');
  await click('[data-place="bascom"]');
  await click('[data-action="travel"]');
  await page.waitForFunction(()=>document.querySelector('#area').textContent==='Bascom Hill'&&document.querySelector('#loading').hidden);
  await page.keyboard.press('1');
  await page.keyboard.press('p');
  await page.waitForSelector('#photo:visible');
  const snap=page.waitForEvent('download');
  await click('#photo [data-do=save]');
  const photo=await snap;
  assert.match(photo.suggestedFilename(),/\.png$/i);
  const png=readFileSync(await photo.path());
  assert.equal(png.readUInt32BE(0),0x89504e47);
  assert(png.length>12000,'Expected a detailed scene in the saved photo');
  const workers=await Promise.all(page.workers().filter(w=>w.url().startsWith('blob:')).map(w=>w.evaluate(()=>self.name)));
  if(await page.evaluate(()=>(navigator.deviceMemory||4)>=3)){
    assert(workers.includes('Campus geometry'),'Offline campus generation worker failed')
  }
  if(trace)assert(workers.includes('Local reflections'),'Offline ray tracing worker failed');
  console.log('Running offline workers',workers);
  assert.deepEqual(requests,[],'Unexpected resources requested while offline');
  assert.deepEqual(errors,[],'Browser errors');
  console.log('Verified offline launch, walk, bike, map travel, light switching, About downloads and photo capture.')
}finally{await browser.close()}
