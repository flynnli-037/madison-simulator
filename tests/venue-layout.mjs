// The real walking HUD and chat with an outdoor game invitation, no WebGL.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const sizes=[[320,480],[320,568],[360,640],[375,667],[390,844],[430,932],[465,600],[466,570],
  [540,720],[568,320],[640,360],[660,450],[667,375],[720,400],[812,375],[844,390],[900,412],
  [480,320],[515,391],[800,602],[744,574],[768,1024],[751,571],[820,618],[966,660],[1024,768],
  [1150,580],[1198,569],[1280,720],[1440,900]];
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
 args:['--no-sandbox','--disable-webgl','--disable-gpu']});
let count=0;
const errors=[];
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestIdleCallback=()=>0});
    await page.routeWebSocket(/.*/,()=>{});
    await page.goto(process.env.URL||'http://127.0.0.1:5174/');
    await page.waitForSelector('#where svg');
    await page.evaluate(async()=>{
      const {WorldChat}=await import('/src/world-chat.js');
      const $=q=>document.querySelector(q);
      $('#title').hidden=true;$('#hud').hidden=false;
      $('#tools [data-do=options]').hidden=true;
      for(const what of ['pause','friends','chat'])$('#tools [data-do='+what+']').hidden=false;
      document.body.classList.add('playing','still');
      const mini=document.createElement('canvas');mini.className='atlas-mini';$('#map-thumb').prepend(mini);
      $('#visited').textContent='12 / 17 visited';
      const buttons=document.createElement('div');buttons.id='door-actions';
      buttons.append(...document.querySelectorAll('#hud [data-launch]'));
      $('#hud').append(buttons);
      const chat=new WorldChat({status:'live',seat:1,peers:new Map()});
      window.refreshChat=()=>{for(let i=2;i<=4;i++)chat.receive({from:i,chat:'Can I play the next round?'})};
      await document.fonts.ready
    });
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      const report=await page.evaluate(()=>{
        const $=q=>document.querySelector(q),problems=[];
        refreshChat();
        const games=[...document.querySelectorAll('#door-actions [data-launch]')];
        const visible=node=>node.getBoundingClientRect().width>0&&getComputedStyle(node).visibility!=='hidden';
        const overlaps=(a,b)=>a.right>b.left+.2&&a.left+.2<b.right&&a.top+.2<b.bottom&&a.bottom>b.top+.2;
        for(const game of games){
          game.hidden=false;
          $('#area').textContent=game.id==='bags-near'?'Alumni Park':game.id==='fieldgoal-near'?'Camp Randall Stadium':'Union South';
          for(const withChat of [false,true]){
            $('#chat-preview').hidden=!withChat;
            for(const target of [game,$('#games-button'),$('#gesture-button')].filter(Boolean)){
              if(target!==game&&!visible(target))continue;
              const r=target.getBoundingClientRect(),id=target.id;
              if(!r.width||r.height<36||r.top<0||r.bottom>innerHeight||
                 !target.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(id+':blocked');
              for(const c of document.querySelectorAll('#hud button:not(#chat-preview button),#tools,.shortcuts,#nav,#compass,.location,#chat-preview,#stick')){
                if(target===c||!visible(c)||!overlaps(r,c.getBoundingClientRect()))continue;
                problems.push(id+' overlaps '+(c.id||c.dataset.do||c.className))
              }
            }
          }
          game.hidden=true
        }
        return {problems:[...new Set(problems)],count:games.length}
      });
      count+=report.count*2;
      if(!report.count||report.problems.length)errors.push({touch,width,height,problems:report.problems});
    }
    await page.close()
  }
  console.log(JSON.stringify({count,errors}));assert.equal(errors.length,0)
}finally{await browser.close()}
