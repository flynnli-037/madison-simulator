import * as T from 'three';
import {HALF_FIELD,HASH,YARD} from './field-goal-sim.js';

// All marks, stadium graphics, fabric and leather are drawn for this drill.
// Nothing here depends on externally hosted photos, sprites or game assets.
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function sheet(w,h,alpha=false){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d',{alpha})
}
function texture(ctx,repeat=true){
  const t=new T.CanvasTexture(ctx.canvas);
  if(repeat)t.wrapT=t.wrapS=T.RepeatWrapping;
  t.anisotropy=4;
  return t
}
// Heavy, slightly raked stadium lettering with the supplied side bearings.
function label(g,text,x,y,w,h,color,slant=0){
  g.save();g.translate(x,y);g.transform(1,0,-slant,1,0,0);
  g.textAlign='center';g.font='1000 120px Arial, sans-serif';
  const m=g.measureText(text),unit=m.actualBoundingBoxAscent;
  g.scale(w/(m.width+5),h/(unit+3));
  g.lineJoin='bevel';g.strokeStyle=g.fillStyle=color;g.lineWidth=5;
  g.strokeText(text,0,unit*.5);g.fillText(text,0,unit*.5);
  g.restore()
}
export function paintField(){
  // A north-facing player sees the far word upright. The diagram uses X
  // for sideline distance and Z for distance back from the end line.
  const g=sheet(1024,2048),white='#fffaf0';
  g.scale(16,16);g.translate(32,8);
  g.fillStyle='#000';g.fillRect(-32,-8,64,128);
  const rect=(x,z,w,d,c=white)=>{g.fillStyle=c;g.fillRect(x-w/2,z-d/2,w,d)};
  const H=HALF_FIELD;
  for(let side=0;side<2;side++){
    g.save();
    if(side){g.translate(0,120*YARD);g.rotate(Math.PI)}
    // The 2024 field has a continuous six-foot white apron and the
    // stadium field name printed on each side, adjacent to the goal.
    rect(0,30*YARD-.91,2*(H+1.82),60*YARD+1.82);
    rect(0,30*YARD,H*2,60*YARD,'#000');
    rect(0,5*YARD,H*2,10*YARD,'#ff0000');
    label(g,'WISCONSIN',0,5*YARD,38.3,6.64,white,.055);
    for(const z of [0,10*YARD])rect(0,z,H*2+.25,.151);
    rect(0,13*YARD,.94,.11);
    rect(0,10*YARD-.05,2*H,.15);
    for(let i=1;i<=50;i++){
      const z=(i+10)*YARD;
      if(!(i%5))rect(0,z,2*H,.113);
      for(const sign of [-1,1]){
        if(i%5)rect(sign*(H-.46),z,.54,.121);
        rect(sign*(HASH+.32),z,.61,.12);
        if(i%5===0)rect(sign*(HASH+.013),z,.104,.54);
        if(i%10===0&&(!side||i!==50)){
          const x=sign*(H-7.29);
          g.save();g.translate(x,z);g.rotate(-sign*Math.PI/2);
          label(g,String(i)[0],-.674,0,1.089,1.779,white);
          label(g,'0',.674,0,1.089,1.779,white);
          g.restore();
          if(i!==50){
            g.fillStyle=white;g.beginPath();
            g.moveTo(x,z-2.18);g.lineTo(x-.44,z-1.57);g.lineTo(x+.44,z-1.57);
            g.closePath();g.fill()
          }
        }
      }
    }
    for(const sign of [-1,1]){
      rect(sign*H,30*YARD,.146,60*YARD);
      if(sign<0){
        g.save();g.translate(-H-.92,17*YARD);g.rotate(Math.PI/2);
        label(g,'BARRY ALVAREZ FIELD',0,0,20.2,1.28,'#ec0000');
        g.restore()
      }
      rect(sign*(H+3.96),35*YARD,4.08,.107);
      rect(sign*(H+6),47.5*YARD,.107,25*YARD);
      for(let i=0;i<48;i++)rect(sign*(H+3.66),.84*i-3.53,.089,.41);
      for(let i=0;i<34;i++)rect(sign*.845*i,-3.64,.397,.092);
    }
    g.restore()
  }
  const field=texture(g,false);field.anisotropy=8;return field
}
export function fibre(){
  const g=sheet(512,512),r=random(8221);
  const pixels=g.createImageData(512,512),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    d[i]=r()*255;d[i+1]=r()*255;d[i+2]=r()*255;d[i+3]=255
  }
  g.putImageData(pixels,0,0);
  return texture(g)
}
// Independent sections break up the crowd repetition. Each spectator is
// represented by a few brush strokes: jacket, sleeves, collar, hair and cap.
// The lighting changes with row and the section's orientation in the bowl.
export function fans(close=false){
  const g=sheet(1536,1024,close),r=random(close?41578:183105);
  const colors=['#bb1820','#ae1221','#e53532','#f0e6de','#be2124','#ad1520',
    '#d92d37','#901422','#f13e39','#d2b793','#ece7db','#912130','#f84643',
    '#303135','#43282c','#f3e9de','#e1252b','#bc0f22','#2f3444','#75141c'];
  const hair=['#45332f','#2f2222','#6b4730','#855735','#c59a61','#412727','#b7a89a'];
  const skin=['#cf956e','#f8c497','#976349','#eab28d','#9b6245','#edb488','#754532'];
  const pick=a=>a[Math.floor(r()*a.length)];
  const dot=(x,y,w,h,c)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  };
  if(!close){g.fillStyle='#432c2e';g.fillRect(0,0,1536,1024)}
  for(let j=-1;j<=16;j++){
    const y=j*64;
    if(!close){g.fillStyle='#655855';g.fillRect(0,y+59,1536,5)}
    for(let i=-1;i<=48;i++){
      const x=(i+(close?.5:.38+(j%2)*.31+r()*.18))*32,t=y+14+r()*(close?5:12);
      if(close){if(i<0||j<0||i>=48||j>=16)continue}
      else if(r()<.039)continue;
      const shirt=pick(colors),face=pick(skin);
      if(!close)dot(x+3,t+26,17,24,'#3d2630');
      g.save();
      g.translate(x,t);g.rotate((r()-.5)*.22);if(close)g.scale(.815,1);
      dot(0,21,14,17,shirt);
      g.fillStyle=shirt;g.fillRect(-11,17,22,21);
      for(let s of [-1,1]){
        const raise=r()<.12;
        g.strokeStyle=shirt;g.lineWidth=6.8;g.lineCap='round';
        g.beginPath();g.moveTo(s*9,11);g.lineTo(s*14,raise?6:22);g.lineTo(s*10,raise?-8:29);g.stroke();
        if(raise)dot(s*10,-9,3,4,face);
      }
      if(r()<.26){
        g.fillStyle='#fff8e598';g.fillRect(-5,14,3,10);g.fillRect(1,14,3,10)
      }
      g.fillStyle='#160a1732';g.fillRect(-11,26,23,14);
      dot(0,5,6.9,5.1,'#361f26');
      dot(-.7,-1,5.8,8.2,face);
      const cap=r()<.47?(r()<.56?'#e63334':'#f1eae3'):pick(hair);
      dot(0,-5,6.5,5.9,cap);
      if(r()<.36)dot(-.2,-2.4,7.7,1.7,cap);
      g.fillStyle='#27141a40';g.fillRect(-5,-2,10,2.5);
      g.fillStyle='#0002';g.fillRect(-5,1,4.7,3.2);
      g.restore()
    }
    if(!close){g.fillStyle='#2a101832';g.fillRect(0,y+54,1536,9)}
  }
  return texture(g)
}
export function scoreboard(){
  const g=sheet(1280,384),board=texture(g,false);
  let prev='';
  function update(sim,decision){
    const round=sim.round;
    const side=sim.turn;
    const points=sim.score+(sim.airing&&!sim.replay&&decision?.good?3:0);
    const key=[round.yards,side,points,decision?.code,sim.players].join();
    if(key===prev)return;
    prev=key;
    const band=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    band(0,0,1280,384,'#141723');
    for(const x of [0,960]){
      band(x,0,320,306,'#291c27');band(x,0,320,12,'#e32138');
      band(x,224,320,82,'#90122a');
      label(g,x?'YARDS':sim.players===2?'PLAYER '+(side+1):'POINTS',x+160,64,203,38,'#edd9c4');
      label(g,x?String(round.yards):String(points).padStart(2,'0'),x+160,152,175,103,'#ffcf5d');
      label(g,x?'MADISON':'WISCONSIN',x+160,263,231,35,'#fff4dc')
    }
    const grad=g.createLinearGradient(310,28,940,250);
    grad.addColorStop(0,'#7a0923');grad.addColorStop(.65,'#df1530');grad.addColorStop(1,'#730d25');
    band(324,0,630,306,grad);
    for(let i=0;i<14;i++){
      const x=325+i*44;
      g.beginPath();g.moveTo(x,0);g.lineTo(x+23,0);
      g.lineTo(Math.max(324,x-120),306);g.lineTo(Math.max(324,x-139),306);
      g.fillStyle='#fff1cb09';g.fill()
    }
    const title=decision?(decision.good?'GOOD!':'NO GOOD'):'WISCONSIN';
    label(g,title,641,126,decision?.good?375:535,109,'#2a071f',.052);
    label(g,title,638,120,decision?.good?375:535,109,'#fff3dd',.052);
    label(g,decision?.good?'THREE POINTS':'CAMP RANDALL',640,240,352,40,'#ffdbc0');
    band(0,310,1280,72,'#17141f');
    const city=['CAMP RANDALL','FIELD GOAL','DRIVE  '+(sim.index+1)+' / 5'];
    for(let i=0;i<3;i++)label(g,city[i],219+i*421,345,265,32,i===1?'#ffc24d':'#e6ecec');
    board.needsUpdate=true
  }
  return {board,update}
}
// Four leather panels with recessed seam tape. White college stripes stop
// at the two top panels. The raised lacing is separate geometry.
export function leather(){
  const g=sheet(1024,512),r=random(58642);
  const d=g.createImageData(1024,512);
  for(let i=0;i<d.data.length;i+=4){
    const n=(r()+r()-.97)*13;
    d.data[i]=132+n;d.data[i+1]=53+n*.83;d.data[i+2]=30+n*.66;d.data[i+3]=255
  }
  g.putImageData(d,0,0);
  for(let j=-1;j<84;j++)for(let i=-1;i<171;i++){
    const x=(i+.5*(j%2))*6+1.6*r(),y=j*6.15+r()*1.6;
    const a=1.6+r()*1.93;
    g.fillStyle='#4c200f88';g.beginPath();g.ellipse(x,y,a,2.54,0,0,Math.PI*2);g.fill();
    g.fillStyle='#f5b98578';g.fillRect(x-a*.6,y-1.98,2.6,1.2)
  }
  for(const y of [100,412])for(const x of [-128,896]){
    g.fillStyle='#fff6deed';g.fillRect(x,y-15,512,30);
    g.fillStyle='#815d4930';g.fillRect(x,y+13,512,2)
  }
  for(let i=0;i<4;i++){
    g.fillStyle='#401b11a5';g.fillRect(128+i*256-4,0,8,512);
    g.fillStyle='#2d1714';g.fillRect(128+i*256-1,0,2,512);
    g.fillStyle='#ffc79e60';g.fillRect(128+i*256+3,0,2,512)
  }
  return texture(g)
}
