// URL=http://127.0.0.1:5174/ node tests/bags-layout.mjs
// Test real CSS and optical projection with a no-op renderer.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const sizes=[[320,568],[344,723],[360,780],[375,653],[390,844],[414,896],[520,560],
  [356,316],[462,301],[489,322],[568,320],[650,342],[667,375],[751,571],[812,375],[844,390],
  [892,558],[896,414],[915,412],[992,565],[1100,620],[1366,768],[1536,948],[2560,1440]];
const errors=[],issues=[];
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  page.on('pageerror',e=>errors.push(String(e)));
  await page.routeWebSocket(()=>true,()=>{});
  await page.goto(process.env.URL||'http://127.0.0.1:5174/');
  await page.waitForSelector('#where svg');
  await page.evaluate(async()=>{
    const {BagsSession}=await import('/src/bags-session.js');
    const {BOARD}=await import('/src/bags-sim.js');
    await document.fonts.ready;
    const no=()=>{};
    const game={renderer:{getSize:s=>s,info:{reset:no},render:no,setRenderTarget:no,setSize:no,copyFramebufferToTexture:no},
      light:{sun:{clone:()=>({applyQuaternion:()=>({y:.5})})}},camera:{far:12000},weather:{reflect:no},
      landscape:{view:{render:no}},optics:{temporal:{reset:no},rays:{reset:no},render:no}};
    const session=new BagsSession({game,leave:no,reduce:()=>true});
    session.open();
    session.observer.disconnect();
    session.draw=no;
    window.layout=(mode,phase)=>{
      session.reset(mode);
      const {view,root,header,footer,sim}=session;
      if(phase){
        sim.winds.fill(0);
        const count=phase===1?(sim.solo?1:2):sim.limit*(sim.solo?1:2);
        for(let i=0;i<count;i++){sim.toss({x:0,p:BOARD.hole,loft:true});sim.step(2)}
        sim.winds.fill(.28);
        session.after=phase===2?.2:1;
        session.refresh()
      }
      view.resize(header,footer);
      view.render(sim,session.after,false);
      session.guide();
      const nodes=[...root.querySelectorAll('.bag-page button,.bag-now,.bag-breeze,.bag-score,h1,.bag-call')]
        .filter(e=>e.offsetWidth);
      const problems=[],name=e=>e.dataset.bags||e.className||e.tagName;
      for(let i=0;i<nodes.length;i++){
        const e=nodes[i],r=e.getBoundingClientRect();
        if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
          problems.push('clipped '+name(e));
        for(const f of nodes.slice(i+1)){
          const s=f.getBoundingClientRect();
          if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&
            Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)
            problems.push(name(e)+' overlaps '+name(f))
        }
      }
      for(const x of [-.3048,0,.3048])for(const p of [0,BOARD.hole,BOARD.length]){
        const cursor=view.project(x,p),hit=view.pick(cursor.x,cursor.y,false);
        if(Math.hypot(hit.x-x,hit.p-p)>1e-7)problems.push('touch projection');
        if(cursor.x<0||cursor.x>innerWidth||cursor.y<header.getBoundingClientRect().bottom||
           cursor.y>footer.getBoundingClientRect().top)problems.push('obscured plywood')
      }
      if(phase===0){
        for(const x of [-.47,.47]){
          for(const lateral of [false,true]){
            const next={x,p:.3,loft:false};
            if(lateral)session.set(next);
            else session.targets[sim.turn]=next; // held from a wider view
            session.guide();
            const aim=session.marker.getBoundingClientRect();
            if(aim.left<0||aim.right>innerWidth||Math.abs(session.target.x)<BOARD.width/2)
              problems.push('reticle lost after '+(lateral?'input':'rotation'))
          }
        }
      }
      if(phase===2){
        if(session.call.getBoundingClientRect().bottom>view.project(0,BOARD.length).y)
          problems.push('score obscures top of board');
        session.show('result');
        const panel=session.shade.querySelector('section');
        if(panel.scrollWidth>panel.clientWidth+1)problems.push('result horizontal overflow');
        if(panel.getBoundingClientRect().bottom>innerHeight+.5)problems.push('result outside viewport');
        if(!sim.solo){
          session.btn('tie').click();
          if(!session.ready||!session.sim.tie||session.sim.limit!==1)problems.push('tiebreak did not start')
        }
      }
      return problems
    }
  });
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const cases=await page.evaluate(()=>['cpu','pair','solo'].flatMap(mode=>[0,1,2].map(phase=>window.layout(mode,phase))));
    for(const [mode,problems] of cases.entries())if(problems.length)issues.push([width,height,mode,problems])
  }
}finally{await browser.close()}
assert.deepEqual(errors,[]);
if(issues.length)console.log(JSON.stringify(issues).slice(0,3400));
assert.equal(issues.length,0);
console.log('Board visibility, touch projection and control layouts passed',sizes.length*9)
