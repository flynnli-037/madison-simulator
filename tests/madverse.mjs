// Verify what visitors see and where keyboard and touch activations take them.
// Intercept GitHub locally. Opening the repository must not share an invite.
import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
const url=process.env.URL||process.env.GAME_URL||'http://127.0.0.1:5174/';
const repo='https://github.com/odysa/madverse';
const sizes=[
  [1920,1080],[1440,900],[1366,768],[1280,720],[1024,600],[990,585],
  [933,430],[920,325],[844,390],[812,375],[780,615],[750,580],[740,360],
  [667,375],[640,320],[568,320],[493,304],[480,320],[390,325],[320,320],[320,280],[340,400],[414,375],[449,366],[451,412],[540,312],
  [810,1080],[768,1024],[665,748],[660,610],[630,770],[544,610],
  [481,589],[430,932],[390,844],[386,810],[375,667],[360,740],[320,568]
];
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu']});
const out=process.env.CAPTURE;
if(out)mkdirSync(out,{recursive:true});
try{
  const problems=[];
  for(const mobile of [false,true]){
    const context=await browser.newContext({hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
    const errors=[],requests=[];
    await context.addInitScript(()=>{window.requestIdleCallback=()=>1});
    context.on('weberror',e=>errors.push(e.error()));
    // Keep layout and availability checks independent of a live server.
    const probes=[];
    let health=204;
    await context.route('**/healthz',route=>{
      probes.push({method:route.request().method(),status:health});
      return route.fulfill({status:health,headers:{'Access-Control-Allow-Origin':'*'}})
    });
    await context.route('https://github.com/**',route=>{
      const r=route.request();
      requests.push({url:r.url(),referrer:r.headers().referer});
      return route.fulfill({contentType:'text/plain',body:'Repository'})
    });
    const page=await context.newPage();
    await page.routeWebSocket(u=>u.protocol==='ws:',()=>{});
    await page.goto(url);
    await page.waitForSelector('#where svg');
    await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('.cover').decode()});
    const online=page.locator('#play-online'),start=page.locator('#play');
    const checkChoices=async available=>{
      await online.waitFor();
      assert.match(await online.textContent(),/Play online/);
      if(available){
        await page.waitForSelector('#play-online:enabled')
      }else{
        const status=online.locator('#online-status').filter({hasText:/^\s*Not available\s*$/});
        await status.waitFor();
        assert.equal(await online.evaluate(b=>b.disabled),true)
      }
      assert.equal(await start.isVisible(),true);
      assert.equal(await start.isEnabled(),true);
      assert.equal((await start.textContent()).trim(),'Play solo')
    };
    await page.waitForFunction(()=>document.querySelector('#play-online:enabled')||
      document.querySelector('#online-status')?.textContent.trim()==='Not available');
    const configured=probes.length>0;
    await checkChoices(configured);
    const contribute=page.locator('#contribute');
    assert.match(await page.title(),/^Madverse/);
    assert.equal(await page.locator('h1').textContent(),'Madverse');
    assert.match(await page.locator('[property="og:title"]').getAttribute('content'),/^Madverse/);
    assert.equal(await contribute.getAttribute('href'),repo);
    const card=await page.locator('[property="og:image"]').getAttribute('content');
    const base='https://odysa.github.io/madverse/';
    assert.equal(card,base+'art/terrace-gameplay.jpg');
    assert.equal(await page.locator('[name="twitter:image"]').getAttribute('content'),card);
    assert.deepEqual(await page.evaluate(async path=>{
      const preview=new Image();
      preview.src=new URL(path,location.href);
      await preview.decode();
      return [preview.naturalWidth,preview.naturalHeight]
    },card.slice(base.length)),[1200,630]);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      const issues=await page.evaluate(()=>{
        const bad=[],seen=[];
        const q='.brand, #tools a, #tools button, .homecoming h1, .homecoming p, #where, #title .modes, #play, #play-online, #featured h2, #featured button, footer button, .weather';
        for(const el of document.querySelectorAll(q)){
          const a=el.getBoundingClientRect();
          if(!a.width||!a.height)continue;
          const id=el.id||el.dataset.do||el.className||el.tagName;
          if(el.matches('.start-actions button')&&el.scrollWidth>el.clientWidth+1)bad.push(id+' overflows');
          if(a.left<-.5||a.top<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5)bad.push(id+' clipped');
          for(const [b,n] of seen){
            if(a.left+.5<b.right&&a.right>b.left+.5&&a.top+.5<b.bottom&&a.bottom>b.top+.5)bad.push(id+' overlaps '+n)
          }
          if(el.matches('button,a')&&!el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))bad.push(id+' blocked');
          seen.push([a,id])
        }
        if(document.querySelector('#contribute').offsetHeight<39)bad.push('GitHub');
        return bad
      });
      if(issues.length)problems.push({mobile,width,height,issues});
      if(out&&((mobile===(height>width))||issues.length))
        await page.screenshot({path:out+'/cover-'+width+'-'+height+(mobile?'-m':'')+'.jpg',quality:96})
    }
    const dialog=page.locator('#panel[open][data-name=online]');
    if(configured){
      if(mobile)await online.tap();else await online.press('Enter');
      await dialog.locator('[data-do=join-world]').waitFor();
    }
    await page.evaluate(()=>{location.hash='room=23456789ABCDEFGH'});
    await dialog.waitFor({state:'hidden'});
    await online.waitFor({state:'hidden'});
    assert.equal((await start.textContent()).trim(),'Start exploring');
    await page.evaluate(()=>{location.hash=''});
    await checkChoices(configured);
    if(configured){
      health=503;
      await page.reload();
      await checkChoices(false);
      assert.ok(probes.some(p=>p.status===503));
      assert.ok(probes.every(p=>p.method==='GET'))
    }
    assert.deepEqual(requests,[]);
    const open=async(link,destination)=>{
      const [child]=await Promise.all([
        context.waitForEvent('page'),
        mobile?link.tap():link.press('Enter')
      ]);
      await child.waitForLoadState();
      assert.equal(child.url(),destination);
      assert.equal(await child.evaluate(()=>opener===null),true);
      assert.deepEqual(requests.at(-1),{url:destination,referrer:undefined});
      await child.close();
      assert.equal(await page.locator('#loading').isHidden(),true);
      assert.equal(await page.locator('#title').isVisible(),true)
    };
    await open(contribute,repo);
    await page.locator('#title [data-do="about"]').click();
    const panel=page.locator('#panel .about');
    assert.match(await panel.textContent(),/Madison and metaverse/);
    assert.equal(await panel.getByText('Watch 30 seconds of gameplay').getAttribute('href'),base+'watch/');
    const details=panel.getByText('Share a campus detail');
    await details.scrollIntoViewIfNeeded();
    if(out&&mobile)await page.screenshot({path:out+'/about.jpg',quality:95});
    await open(details,repo+'/issues/new?template=campus-detail.yaml');
    assert.equal(await panel.getByText('contribute on GitHub').getAttribute('href'),repo);
    await page.keyboard.press('Escape');
    await page.evaluate(()=>document.body.classList.add('playing'));
    assert.equal(await contribute.isHidden(),true);
    assert.deepEqual(errors,[]);
    await context.close()
  }
  assert.deepEqual(problems,[]);
  console.log(sizes.length*2,'Madverse layouts, repository and campus report links verified')
}finally{await browser.close()}
