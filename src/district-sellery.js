// Sellery's south court, photographed by University Housing in October 2025.
// https://www.housing.wisc.edu/undergraduate/residence-halls/sellery/
// https://www.housing.wisc.edu/wp-content/uploads/sites/168/2026/05/2025-10-14-sellery-basketball-courts-exterior-1-768x512.jpg
export function selleryPaving(w){
  if(!w.buildings.some(b=>b[0]===153640713))return;
  // The older bed crosses the entire lobby. Keep its east end and open
  // the walk to the existing doors on segment 12 of the renovated hall.
  const trim=p=>{
    if(p.length===8&&p[0]===-2&&p[1]===616.9&&p[4]===9.4&&p[5]===614.1)
      p.splice(0,4,5.7,617.1,5.8,614)
  };
  for(const p of w.gardens)trim(p);
  const courts=[];
  for(const [kind,[p]] of w.areas){
    if(kind===5)trim(p);
    if(kind!==7||p.length!==8)continue;
    if((p[0]===20.8&&p[1]===649.3)||(p[0]===38.6&&p[1]===649.7)){
      courts.push({x:(p[0]+p[4])/2,z:(p[1]+p[5])/2,a:Math.atan2(p[2]-p[0],p[1]-p[3])})
    }
  }
  w.areas.push([1,[[-2.71,611.38,5.88,611.25,5.7,617.16,3.16,623.42,.15,623.36,-2.14,617]]]);
  // Both mapped pitches share a continuous blacktop. Register the strip
  // between them for grass, walking and bicycle queries before indexing.
  if(courts.length===2){
    w.selleryCourts=courts;
    w.areas.push([7,[[36,649.6,36.5,623.9,39.1,623.9,38.6,649.7]]])
  }
}

const post=12.23,board=1.13,rim=board+.39;
export function selleryPosts(w,add){
  if(!w.selleryCourts)return;
  for(const {x,z,a} of w.selleryCourts)for(const angle of [a,a+Math.PI])
    add('basketball',x+post*Math.sin(angle),z-post*Math.cos(angle),angle)
}

// Bake the paint into the existing ground material. Each end is measured
// from the same post and rim as the street geometry.
export function selleryPaint(ctx,courts,scale,asphalt,white){
  for(const {x,z,a} of courts){
    ctx.save();
    ctx.translate(x,z);ctx.rotate(a);
    ctx.fillStyle=asphalt;
    // Overlap the concrete walks by a few centimetres. They paint last.
    const west=x<37;
    ctx.fillRect(west?-8:-9,-13.12,17,26.24);
    if(scale>=1){
      ctx.lineWidth=.113;ctx.strokeStyle=white;
      ctx.beginPath();
      ctx.moveTo(-7.6,0);ctx.lineTo(7.6,0);
      ctx.moveTo(1.83,0);ctx.arc(0,0,1.83,0,Math.PI*2);
      const hoop=rim-post,foul=hoop+3.96;
      for(let end=0;end<2;end++){
        ctx.moveTo(-1.83,-12.9);ctx.lineTo(-1.83,foul);
        ctx.lineTo(1.83,foul);ctx.lineTo(1.83,-12.9);
        ctx.moveTo(1.83,foul);ctx.arc(0,foul,1.83,0,Math.PI);
        for(const r of [6.02,6.55]){
          ctx.moveTo(r,-12.9);ctx.lineTo(r,hoop);
          ctx.arc(0,hoop,r,0,Math.PI);ctx.lineTo(-r,-12.9)
        }
        ctx.rotate(Math.PI)
      }
      ctx.stroke()
    }
    ctx.restore()
  }
}

// Bracing, backboard and rim follow this UW photo.
// https://news.wisc.edu/content/uploads/2023/10/2023-10-17TW-Fall-Campus-6485-1.jpg
export function selleryHoop(m,lod){
  const black=0x232529,orange=0xf55020,white=0xf8f2df;
  m.box(0,1.16,0,.177,2.41,.177,black);
  m.tube([0,1.96,0],[0,2.965,board],.091,.082,black,4);
  for(const i of [-1,1]){
    m.box(.887*i,3.431,board,.045,1.061,.063,black);
    m.box(0,3.431+.508*i,board,1.745,.045,.063,black);
    if(lod<2){
      m.tube([0,2.226,0],[.867*i,3.419,board-.026],.026,.026,black,4);
      m.box(.292*i,3.265,board,.044,.452,.025,white);
      m.box(0,3.265+.204*i,board,.542,.044,.025,white)
    }
  }
  if(lod>1)return;
  m.box(0,2.967,board,.172,.136,.129,black);
  m.box(0,3.011,board+.099,.134,.073,.166,orange);
  m.ring(0,3.05,rim,.229,.014,orange,lod?12:18,4,'xz',Math.PI*2,0);
  if(lod)return;
  m.box(0,.049,0,.259,.099,.259,black);
  m.tube([0,1.43,0],[0,2.621,.649],.042,.042,black,5);
  // Two angled runs of twine taper to a free-hanging opening.
  const cord=(i,h,r)=>[r*Math.cos(i*.2*Math.PI),h,rim+r*Math.sin(i*.2*Math.PI)];
  for(let i=0;i<10;i++)for(const d of [-1,1]){
    const knot=cord(i+.5*d,2.811,.148);
    m.tube(cord(i,3.046,.228),knot,.006,.006,white,3);
    m.tube(knot,cord(i+d,2.628,.139),.006,.006,white,3)
  }
}

export function selleryGlass(panes,o){
  panes.at(o.x,o.y,o.z,o.a).panel(0,3.431,board,1.756,1.017)
}
