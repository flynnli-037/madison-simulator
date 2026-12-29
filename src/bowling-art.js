import * as T from 'three';

// Source artwork is generated here. Only the participant's own session
// needs these textures. A portable page does not fetch a picture or font.
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function sheet(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d',{alpha:false})
}
function finish(c,repeat=false){
  const texture=new T.CanvasTexture(c.canvas);
  texture.anisotropy=4;
  if(repeat)texture.wrapS=texture.wrapT=T.RepeatWrapping;
  return texture
}

// Straight-grained hard maple with staggered joints, growth rings and
// planer tracks. Fourteen pixels per board, with a narrow darkened edge.
export function maple(){
  const n=14,w=39*n,h=2048,c=sheet(w,h),pixels=c.createImageData(w,h);
  const r=random(1841),buf=pixels.data;
  for(let j=0;j<39;j++){
    const tint=(r()-.5)*.076,orange=(r()-.5)*17;
    const rings=1+r()*4,phase=r()*Math.PI*2;
    const seams=[0,Math.floor(240+r()*1420),h];
    for(let k=0;k<2;k++){
      const start=seams[k],end=seams[k+1];
      const base=1+tint+(r()-.5)*.054;
      const knots=(r()-.5)*.5,bark=r()*10;
      for(let v=start;v<end;v++){
        const t=v*.014;
        const s=Math.sin(t*.67+bark)+.04*Math.sin(t*4+bark);
        const bend=knots*Math.sin(t*.2+phase)+s*.09;
        const streak=Math.cos(t*.39+bark)*.011;
        for(let u=0;u<n;u++){
          const f=u/n,x=(f+bend)*rings*Math.PI*2;
          const g=Math.sin(x+phase+.47*Math.cos(x*.7))+Math.sin(2.63*x+t*.071)*.43;
          const edge=u===0?.928:u===1||u===n-1?.984:1;
          const light=(base+streak+g*.012+(r()-.5)*.04)*edge*(v===start?.77:1);
          const i=4*(v*w+j*n+u);
          buf[i]=Math.min(255,225*light);buf[i+1]=(174+orange)*light;
          buf[i+2]=(109+orange*1.42)*light;buf[i+3]=255
        }
      }
    }
  }
  c.putImageData(pixels,0,0);
  for(let i=0;i<220;i++){
    const x=r()*w,y=r()*h;
    c.strokeStyle=r()<.44?'#fff7e624':'#451d070f';
    c.lineWidth=.38+r()*.66;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+r()*9-4.5,y+3+r()*78);c.stroke()
  }
  return finish(c,true)
}

// A small, tileable four-octave noise field. Two independently wrapped
// coordinates give the swirls of the ball their folded resin structure.
export function speckle(){
  const n=192,r=random(579),b=new Uint8Array(n*n*4);
  const a=new Float32Array(n*n);
  for(let f=6;f<=n;f*=2){
    const s=n/f;
    const table=Float32Array.from({length:f*f},r);
    const get=(x,y)=>table[y%f*f+x%f];
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const x=Math.floor(i/s),y=Math.floor(j/s);
      const u=i/s-x,v=j/s-y;
      const A=u*u*(3-2*u),B=v*v*(3-2*v);
      const g=(1-A)*((1-B)*get(x,y)+B*get(x,y+1))+A*((1-B)*get(x+1,y)+B*get(x+1,y+1));
      a[j*n+i]+=g*Math.pow(6/f,.835)
    }
  }
  for(let i=0;i<a.length;i++){
    b[4*i]=a[i]*114;b[4*i+1]=a[(i+9321)%a.length]*114;
    b[4*i+2]=r()*256;b[4*i+3]=255
  }
  const tex=new T.DataTexture(b,n,n);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex
}

// The back wall has four projected video feeds. Use original, still
// lakeshore scenes in place of TV footage. The active pair also shows
// the current score. The atlas bottom row doubles as the lane numbers.
export function projections(){
  const w=768,h=384,c=sheet(w*2,h*2+192),r=random(392);
  const type=(s,x,y,size,color)=>{
    c.fillStyle=color;c.font='bold '+size+'px "DM Sans Variable",sans-serif';
    c.textAlign='center';c.fillText(s,x,y)
  };
  const horizon=218;
  const fade=(a,b,y0,y1)=>{
    const g=c.createLinearGradient(0,y0,0,y1);
    g.addColorStop(0,a);g.addColorStop(1,b);
    c.fillStyle=g;c.fillRect(0,y0,w,y1-y0)
  };
  const sail=(x,y,size)=>{
    c.save();c.translate(x,y);c.scale(size,size);
    c.fillStyle='#535e6d';c.fillRect(-33,0,64,5);c.fillRect(-4,-106,1,106);
    c.fillStyle='#f9f9f3';c.beginPath();c.moveTo(-7,-98);
    c.lineTo(-36,-8);c.lineTo(-7,-6);c.fill();
    c.beginPath();c.moveTo(-1,-103);c.lineTo(-1,-8);c.lineTo(29,-15);
    c.quadraticCurveTo(21,-68,-1,-103);c.fill();
    c.fillStyle='#faf4ef4d';
    for(let i=0;i<13;i++)c.fillRect(-22+r()*14,10+i*4,11+r()*22,2);
    c.restore()
  };
  c.fillStyle='#18181d';c.fillRect(0,0,2*w,h*2+192);
  for(let k=0;k<4;k++){
    c.save();c.translate(k%2*w,Math.floor(k/2)*h);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    fade(k%2?'#7397c8':'#9fadc3','#faf1df',0,horizon);
    for(let i=0;i<86;i++){
      const x=r()*w,y=r()*124+22;
      c.fillStyle='#ffffff14';c.beginPath();
      c.ellipse(x,y,r()*135+18,4+r()*8,-.024,0,Math.PI*2);c.fill()
    }
    fade('#bfc7ce','#657f9a',horizon,h);
    for(let i=0;i<1800;i++){
      const y=horizon+r()*(h-horizon);
      c.fillStyle=r()>.5?'#58658541':'#f9f5f139';
      c.fillRect(r()*w,y,2+r()*26,.75+r())
    }
    // A low, wooded shore with a few buildings peeking through.
    for(let i=0;i<w;i+=2){
      const t=.5+.5*Math.sin(i*.011+2*k);
      const y=211-12*t-15*r();
      c.fillStyle=r()<.28?'#777985':'#55677a';
      c.fillRect(i,y,2,horizon-y);
      if(r()<.035){
        c.fillStyle=r()<.5?'#a38678':'#afa499';
        c.fillRect(i,y-14,13+r()*12,21)
      }
    }
    for(let i=0;i<6;i++)sail(r()*w,227+r()*17,.16+r()*.16);
    sail([190,601,397,139][k],300,1.37);
    if(k===1){
      c.fillStyle='#e7edf3c8';c.fillRect(35,39,486,300);
      c.fillStyle='#253b5ae8';c.fillRect(42,46,472,286);
      c.fillStyle='#1e304ae8';c.fillRect(42,46,472,79);
      c.fillStyle='#cc7269';c.fillRect(42,46,10,79);
      type('LANE 4',157,103,44,'#e9edf6');
      type('S C O R E',385,101,35,'#c9d6ec')
    }
    const spot=c.createRadialGradient(w*.47,h*.41,4,w*.5,h*.5,w*.68);
    spot.addColorStop(0,'#ffffff26');spot.addColorStop(1,'#26304f42');
    c.fillStyle=spot;c.fillRect(0,0,w,h);c.restore()
  }
  for(let j=0;j<10;j++)type(String(j),(j+.5)*150,2*h+146,146,'#fffdf5');
  return finish(c)
}
