import * as T from 'three';
import {HALF,LENGTH,R,RACK,center} from './bowling-sim.js';

// The Sett has eight lanes. https://union.wisc.edu/visit/union-south/the-sett-at-union-south
// https://terraceviews.org/celebrating-union-south/ shows the approach and lighting.
// Estimate pair spacing from the foul line in Bowling-NEW.jpg. Two
// narrow aisles have columns. The wide aisle between 4 and 5 is clear.
// The centre line of the playable lane (lane 4) stays at x=0.
const pairs=[-4.65,-.81,3.55,7.39];
export const lanes=pairs.flatMap(x=>[x-.81,x+.81]);
export const middle=(pairs[0]+pairs[3])/2;
const span=16.24;
const aisles=pairs.slice(1).map((x,i)=>({
  x:(pairs[i]+x)/2, width:x-pairs[i]-3.112, columns:i!==1
}));
const box=new T.BoxGeometry(),column=new T.CylinderGeometry(.5,.5,1,36);
const tube=new T.CylinderGeometry(.5,.5,1,10),rod=tube.clone().rotateX(Math.PI/2);
const led=2,metal=1,screen=3,channel=4,bronze=5;
const white=0xf8efdf,steel=0xaca39b;
const color=new T.Color();

// Bake the fixed millwork, fittings, trim, projectors, pinsetter and
// guard rails into one indexed draw. UVs are only used by the slides.
class Batch{
  pos=[];v=[];tint=[];kind=[];normal=[];index=[];
  point(x,y,z,nx,ny,nz,hex,style,u=0,v=0){
    color.setHex(hex,T.SRGBColorSpace).convertLinearToSRGB();
    this.pos.push(x,y,z);this.normal.push(nx,ny,nz);
    this.v.push(u,v);this.tint.push(color.r,color.g,color.b);
    this.kind.push(style)
  }
  solid(g,x,y,z,w,h,d,c,type=0){
    const a=g.attributes.position.array,b=g.attributes.normal.array;
    const base=this.pos.length/3;
    for(let i=0;i<a.length;i+=3)this.point(x+a[i]*w,y+a[i+1]*h,z+a[i+2]*d,
      b[i]/w,b[i+1]/h,b[i+2]/d,c,type);
    for(const i of g.index.array)this.index.push(base+i)
  }
  box(...args){this.solid(box,...args)}
  quad(a,b,c,d,tone,style=0,uv=[0,0,1,1]){
    const u=new T.Vector3().fromArray(a);
    const normal=new T.Vector3().fromArray(b).sub(u)
      .cross(new T.Vector3().fromArray(d).sub(u)).normalize();
    const base=this.pos.length/3;
    for(const [P,i,j] of [[a,0,1],[b,2,1],[c,2,3],[d,0,3]])
      this.point(...P,normal.x,normal.y,normal.z,tone,style,uv[i],uv[j]);
    this.index.push(base,base+1,base+2,base,base+2,base+3)
  }
  poster(x,y,z,w,h,u,v,W,H){
    this.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],0xfff8ef,screen,
      [(u+2)/1536,1-(v+H-2)/960,(u+W-2)/1536,1-(v+2)/960])
  }
  mesh(m){
    const g=new T.BufferGeometry();
    for(const [name,data,n] of [['position',this.pos,3],['normal',this.normal,3],['uv',this.v,2],
      ['tint',this.tint,3],['finish',this.kind,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    g.setIndex(this.index);
    return new T.Mesh(g,m)
  }
}

function walls(a){
  const swatches=[0x964334,0x72282b,0x393638,0xc29c67,0xb78a69,0xad7750,0xbc9c7e];
  for(const side of [-1,1]){
    const x=middle+side*span/2;
    a.box(x+side*.107,1.54,11.8,.21,3.32,28.4,0x725645);
    a.box(x,.104,11.8,.04,.208,28,0x34282a);
    a.box(x,.19,11.8,.06,.018,28,steel,metal);
    for(let i=0;i<17;i++){
      const z=-1.96+i*1.68,A=side===1?z:z+1.68;
      const B=A+1.68*side,H=.64+.32*Math.sin(i*3.249)+.8;
      const J=.66+1.12*(.5+.5*Math.sin(1+i*5.49));
      const p=[x,.212,A],q=[x,.212,B],b=[x,H,B],c=[x,J,A],u=[x,2.94,A],v=[x,2.94,B];
      const k=i*3+(side>0?2:1),get=j=>swatches[(k+j)%swatches.length];
      a.quad(p,q,b,c,get(0));a.quad(c,b,v,u,get(2));
      if(i%2)a.quad([x-side*.003,.215,A],[x-side*.003,.215,B],[x-side*.003,H,B],[x-side*.003,H,B],get(5));
      a.box(x-side*.007,1.59,z,.008,2.78,.0155,0x503232)
    }
  }
  a.box(middle,2.988,11.1,span,.14,27.2,0xeee6d3);
  // The real ceiling has broad, shallow stepped light troughs. The
  // illuminated slot is narrower than its pool of reflected light.
  for(const z of [1.25,5.81,10.37,14.93,19.49,24.05]){
    a.box(middle,2.876,z,span,.103,2.93,0xebdfc3);
    for(const side of [-1,1]){
      a.box(middle,2.82,z+side*1.403,span,.065,.20,0xe5cfad);
      a.box(middle,2.903,z+side*1.6,span,.021,.23,0xfff6d8,led);
      a.box(middle,2.897,z+side*1.81,span,.021,.182,0xfff0d5,led);
      a.box(middle,2.884,z+side*1.515,span,.065,.055,0xfff8e5,led)
    }
    for(const x of pairs){
      a.solid(tube,x,2.821,z+.76,.284,.012,.284,0xb7a784);
      a.solid(tube,x,2.812,z+.76,.201,.015,.201,0xfff8df,led)
    }
  }
  // Three supports can be seen down the outer aisle in the approach
  // photo. The sight line of lane 4 stays open all the way to the deck.
  for(const aisle of aisles){
    if(!aisle.columns)continue;
    for(const z of [3.36,9.70,16.39]){
      const {x}=aisle;
      a.solid(column,x,1.436,z,.61,3,.61,0x473630,bronze);
      a.solid(column,x,.063,z,.624,.126,.624,0x231c1a);
      a.solid(column,x,2.822,z,.626,.025,.626,0x241b1a)
    }
  }
  // Pendant projectors above each lane pair.
  for(const x of pairs){
    const z=7.88;
    a.solid(tube,x,2.68,z,.04,.49,.04,steel);
    a.box(x,2.455,z,.462,.144,.27,0xece7d9);
    a.box(x,2.379,z,.439,.017,.254,0xb3aa9c);
    a.box(x,2.436,z+.137,.36,.06,.006,0x5a554a);
    for(let i=0;i<12;i++)a.box(x-.166+i*.03,2.436,z+.142,.014,.06,.008,white)
  }
}
function gutters(a,x){
  // The channels are concave. Their rolled top lips are distinct from
  // both the maple and the return track between adjoining lanes.
  for(const side of [-1,1]){
    const cx=x+side*(HALF+.113);
    const p=i=>[cx-.111*Math.cos(i*Math.PI/12),-.001-.099*Math.sin(i*Math.PI/12)];
    for(let i=0;i<12;i++){
      const [x0,y0]=p(i),[x1,y1]=p(i+1);
      // A continuous, concave normal across the gutter prevents flat
      // stripes running the length of the lane.
      const base=a.pos.length/3;
      for(const [x,y] of [[x0,y0],[x1,y1]])for(const z of [LENGTH,-1.5])
        a.point(x,y,z,(cx-x)/.111,-(y+.001)/.099,0,0x60514c,channel);
      a.index.push(base,base+2,base+3,base,base+3,base+1)
    }
    for(const u of [HALF+.006,HALF+.221])
      a.box(x+side*u,.001,8.46,.013,.009,19.65,0x9d8d7f,metal);
    a.box(x+side*.746,.015,8.742,.041,.034,18.98,0x766963,metal);
    // Kickbacks and rubber-lined channels beside the pin deck.
    a.box(x+.765*side,.292,-.508,.067,.81,1.84,0x31272a);
    a.box(x+.731*side,.19,-.529,.009,.38,1.79,0x473a39);
    a.box(x+.73*side,.39,-.529,.021,.024,1.79,0x6d5a4b,metal)
  }
}
function lanesAndDeck(a,g){
  a.box(middle,-.187,9.33,span,.04,18.02,0x331d13);
  a.box(middle,1.31,-1.58,span,3.5,.19,0x120f15);
  a.box(middle,-.36,-1.218,span,.06,1,0x140e11);
  a.box(middle,1.88,-.263,span,2.03,1.14,0x151519);
  a.box(middle,.817,-.558,span,.085,1.97,0x17161b);
  for(let i=0;i<4;i++){
    const x=pairs[i];
    a.box(x,1.771,.304,3.16,1.804,.09,0x17151a);
    a.poster(x,.923,.354,2.963,1.709,(i%2)*768,Math.floor(i/2)*384,768,384);
    if(i===1){
      // Reuse the lane numerals for the active score. Three quads
      // baked into the same mesh, without uploading a canvas per throw.
      for(let place=0;place<3;place++){
        const s=x-(place+.64)*.365,t=s+.392;
        a.quad([s,1.303,.362],[t,1.303,.362],[t,1.995,.362],[s,1.995,.362],
          0xfff8ef,-1-place)
      }
    }
    a.box(x,.905,.346,3.11,.016,.038,0x393239);
    a.box(x,.029,8.73,.105,.061,18.88,0x5d5149,metal);
    a.box(x,.062,8.82,.081,.006,18.34,0x8d8078,metal)
  }
  for(const {x,width} of aisles){
    a.box(x,.004,8.5,width,.031,19.58,0x4b413d);
    a.box(x,.022,8.5,width-.052,.012,19.58,0x544b47);
    for(const side of [-1,1])a.box(x+side*(width/2-.021),.027,8.5,.029,.011,19.58,0x786962,metal)
  }
  for(let k=0;k<lanes.length;k++){
    const x=lanes[k],u=x-HALF,v=x+HALF;
    gutters(a,x);
    g.quad([u,0,LENGTH],[v,0,LENGTH],[v,0,-.94],[u,0,-.94],white,0,[0,k,1,k]);
    a.box(x,-.073,(LENGTH-.94)*.5,HALF*2,.143,LENGTH+.94,0xa26541);
    a.box(x,.828,.395,1.51,.21,.077,0x24202a);
    a.poster(x,.772,.448,.152,.152,(k+1)*150,768,150,192);
    a.box(x-.36,.864,.447,.13,.023,.012,k===3?0xfa5843:0x97322b,led);
    a.box(x-.261,.864,.447,.032,.023,.012,k===3?0xffb749:0x41202e,led);
    a.box(x,.757,.458,1.068,.013,.046,0xfff4cf,led);
    a.box(x,.730,.402,1.43,.019,.078,0x514748,metal);
    for(const d of [-.561,.561]){
      a.box(x+d,.837,.438,.11,.112,.009,0x110e15);
      for(let j=0;j<5;j++)a.box(x+d,.793+j*.02,.445,.11,.006,.009,0x392e31)
    }
    if(x!==0)a.box(x,.666,.293,1.37,.083,.076,0x5a4541)
  }
  const left=middle-span/2,right=middle+span/2;
  g.quad([left,0,26],[right,0,26],[right,0,LENGTH],[left,0,LENGTH],white,0,[0,-1,span/(2*HALF),-1])
}
// Side profile in the Wisconsin Union Sunburst Fest (2015) photos.
// The narrow end meets the lane. The high end wraps over the ball
// elevator, leaving a recessed mouth facing back toward the players.
function returnHood(a,x,z){
  const slices=[
    [0,.139,.227],[.049,.21,.238],[.19,.354,.241],
    [.342,.472,.242],[.5,.545,.242],[.665,.571,.242],
    [.806,.567,.24],[.842,.542,.221]
  ];
  const shell=([d,h,w])=>{
    const r=Math.min(.081,.36*h);
    const left=[[x-w,.055,z+d],[x-w,h-r,z+d]];
    for(let i=1;i<=6;i++){
      const t=i*Math.PI/12;
      left.push([x-w+r*(1-Math.cos(t)),h-r+r*Math.sin(t),z+d])
    }
    return left.concat(left.slice().reverse().map(([u,v,s])=>[2*x-u,v,s]))
  };
  const rings=slices.map(shell);
  const width=rings[0].length;
  for(let j=0;j<rings.length;j++){
    const row=rings[j],start=a.pos.length/3;
    // Estimate a smooth normal along the sweep and around each corner.
    for(let i=0;i<width;i++){
      const along=new T.Vector3().fromArray(rings[Math.min(j+1,rings.length-1)][i])
        .sub(new T.Vector3().fromArray(rings[Math.max(0,j-1)][i]));
      const across=new T.Vector3().fromArray(row[Math.min(width-1,i+1)])
        .sub(new T.Vector3().fromArray(row[Math.max(0,i-1)]));
      const normal=along.cross(across).normalize();
      a.point(...row[i],normal.x,normal.y,normal.z,0xbdb7af,metal);
      if(i&&j){
        const v=start+i;
        a.index.push(v-width-1,v-1,v,v-width-1,v,v-width)
      }
    }
  }
  const cap=(row,tone,forward)=>{
    for(let i=1;i<width/2;i++){
      const f=width-i;
      if(forward)a.quad(row[i-1],row[f],row[f-1],row[i],tone);
      else a.quad(row[f],row[i-1],row[i],row[f-1],tone)
    }
  };
  cap(rings[0],0xa29b93,false);
  const outer=rings.at(-1),inner=shell([.842,.49,.177]),rim=shell([.771,.482,.17]);
  for(let i=1;i<width;i++){
    a.quad(outer[i-1],inner[i-1],inner[i],outer[i],0x99948d);
    a.quad(inner[i-1],rim[i-1],rim[i],inner[i],0x393338)
  }
  cap(rim,0x1b181e,true);
  a.box(x,.033,z+.42,.484,.064,.844,0x797169);
  a.box(x,.072,z+.421,.477,.029,.842,0x8b837c);
  a.box(x,.046,z-.004,.147,.022,.012,0x584f48);
  for(const side of [-1,1]){
    const u=x+.243*side;
    const a1=[u,.365,z+.437],b=[u,.365,z+.602],c=[u,.255,z+.518];
    if(side===1)a.quad(a1,b,c,c,0x962027);
    else a.quad(b,a1,c,c,0x962027);
    a.box(x+.234*side,.174,z+.48,.019,.009,.672,0x918a82)
  }
}

function returns(a,scene,material){
  const count=pairs.length*6;
  const spare=new T.InstancedMesh(new T.SphereGeometry(R,14,10),material,count);
  spare.name='House balls';
  const m=new T.Matrix4(),rot=new T.Euler();
  const tones=[0x611e31,0xba2737,0xe05917,0x421728,0x6c2538,0x9c3c21];
  let slot=0;
  for(const x of pairs){
    const z=19.97;
    returnHood(a,x,z);
    for(const side of [-1,1]){
      for(const offset of [.031,.201]){
        a.solid(rod,x+side*offset,.212,z+1.665,.033,.033,1.792,0x362c2f,metal);
        a.solid(rod,x+side*offset,.189,z+1.665,.038,.041,1.792,0x231f23)
      }
      a.solid(rod,x+side*.172,.031,z+1.72,.034,.034,1.887,0x231f23,metal);
      a.solid(tube,x+side*.158,.105,z+2.443,.038,.18,.038,0x241f25,metal)
    }
    a.box(x,.209,z+2.547,.447,.041,.054,0x252026);
    a.box(x,.217,z+1.23,.426,.025,.838,0x26202a);
    a.box(x,.029,z+2.659,.382,.032,.035,0x231f23,metal);
    for(let i=0;i<6;i++){
      rot.set(.45*i+.11,.2*i,-.27*i);
      m.makeRotationFromEuler(rot).setPosition(x+.116*(i<3?-1:1),.302,z+1.704+i%3*.229);
      spare.setMatrixAt(slot,m);
      spare.setColorAt(slot++,color.setHex(tones[i]).convertLinearToSRGB())
    }
  }
  scene.add(spare);return spare
}
function sweep(a){
  a.box(0,0,0,1.376,.103,.076,0x5d5350,metal);
  a.box(0,.011,.042,1.365,.07,.018,0xb2a49a,metal);
  a.box(0,.009,.052,1.31,.032,.004,0x902936);
  a.box(0,-.054,.001,1.37,.023,.059,0x2a2626);
  for(const s of [-1,1]){
    a.box(.642*s,.22,0,.032,.498,.05,0x79706a,metal);
    a.solid(rod,.644*s,.001,.056,.027,.027,.013,steel,metal)
  }
}
export function makeRoom(scene,m){
  const a=new Batch(),g=new Batch(),w=new Batch();
  walls(a);lanesAndDeck(a,g);sweep(w);
  const spare=returns(a,scene,m.ball);
  const fixtures=a.mesh(m.room),deck=g.mesh(m.ground),guard=w.mesh(m.room);
  fixtures.name='Sett Recreation · eight lanes';
  deck.name='Maple and oil';guard.name='Sweep';
  scene.add(deck,fixtures,guard);
  return {deck,guard,spare}
}
export function pinShape(detail=18){
  // Radius and height in metres. Interpolate the outline once for a
  // round head and bell, retaining the shoulder of the black foot.
  const points=[[0,0],[.026,0],[.0275,.004],[.028,.018],[.039,.034],[.051,.058],
    [.059,.087],[.0605,.109],[.0588,.131],[.051,.155],[.04,.183],
    [.029,.209],[.0246,.23],[.024,.249],[.025,.266],[.029,.285],
    [.034,.302],[.0378,.321],[.0389,.338],[.0378,.352],
    [.033,.364],[.023,.374],[.013,.379],[0,.381]];
  const profile=points.filter((_,i)=>detail>10||i%2===1||!i)
    .map(([x,y])=>new T.Vector2(x,y-center));
  const lathe=new T.LatheGeometry(profile,detail);
  return lathe
}
// Adjacent pairs are racked for another game, but only the active rack
// needs to cast detailed shadows and articulate after a collision.
export function backgroundPins(scene,material){
  const other=lanes.filter(x=>x).sort((a,b)=>Math.abs(a)-Math.abs(b));
  const pins=new T.InstancedMesh(pinShape(10),material,70);
  const pose=new T.Matrix4();
  let k=0;
  for(const lane of other)for(const pos of RACK){
    pose.makeTranslation(pos.x+lane,center,pos.z);
    pins.setMatrixAt(k++,pose)
  }
  scene.add(pins);
  // Pack nearest pairs first. Limit the draw range as the ball closes
  // in and the outer lanes fall outside the horizontal field of view.
  return camera=>{
    const z=camera.position.z+1.4;
    const halfWidth=z*camera.aspect*Math.tan(camera.fov*Math.PI/360)+.78;
    let count=0;
    while(count<other.length&&Math.abs(other[count])<=halfWidth)count++;
    pins.count=count*10;pins.visible=count>0
  }
}
