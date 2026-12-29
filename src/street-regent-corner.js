/** Three more buildings on Regent Street at Randall Avenue: the dark brick
 * restaurant at 1403, Regent Mart, and The Regent Apartments across the
 * street. The elevations are drawn by hand from the photographs that are
 * listed in tests/street-references.md. Local x runs from left to right as
 * seen from outside the wall. */
import {shade} from './mesh.js';
import {address,entrance,lettering} from './street-kit.js';
import {belt,blade,face,glazing,recess,shelf} from './landmark-corridor-kit.js';
import {CUT_STONE,ENAMEL,FAR_WALL,GLASS_BLOCK,IRON_SASH,LOUVRES,PANELS,SIDING,STREET_BRICK} from './landmark-surfaces.js';
import {cabinet,disc,leaf,wall} from './street-regent.js';

const ink=0x25272a,steel=0xaeb1b0,white=0xe9e8e1;

/** 1403 Regent Street: black brick over a red base, a wall of glass block, a
 * flat canopy, and a barrel vault behind the parapet. */
const blackBrick=[STREET_BRICK,0x4a4644],mauve=[STREET_BRICK,0x6b676a],soot=[STREET_BRICK,0x454347];
const red=0xb1302a,bowl=0xe2a13a;
const base=1.05,porch=1.1,front=4.72;
function redBase(m,l,r,foot,d=0){face(m,l,r,foot,base,red,STREET_BRICK,d+.015)}
function chopsticksFront(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,back=near?-porch:0,l=1.1,r=5.8,g=level(7.6);
  face(m,0,l,foot,top,blackBrick[1],STREET_BRICK);
  // The foot of the corner pier is painted white.
  face(m,0,l,foot,base,white,STREET_BRICK,.015);
  // Three lights of glass block between dark steel posts.
  face(m,l,r,foot,base,red,STREET_BRICK);
  face(m,l,r,3.86,top,blackBrick[1],STREET_BRICK);
  const w=(r-l)/3;
  for(let i=0;i<3;i++)
    glazing(m,l+w*i,l+w*(i+1),base,3.86,near?-.08:0,m.buildingLod===2?2:7,m.buildingLod===2?3:13,0x868d80,GLASS_BLOCK);
  if(near)recess(m,l,r,base,3.86,.08,ink,ENAMEL);
  if(m.buildingLod<2)for(let i=0;i<4;i++)blade(m,l+w*i,.14,base,3.86,.05,ink,ENAMEL,-.08);
  if(near)cabinet(m,(l+r)/2+.35,1.62,.62,.62,white,ink,.06);
  // The porch: a door under the sign, with a long low window on each side.
  if(near)m.quad([r,foot,0],[r,foot,back],[r,3.95,back],[r,3.95,0],shade(blackBrick[1],.8),STREET_BRICK,.4,1.4);
  const at=back+.012,door=[7.15,8.15];
  face(m,r,L,foot,near?3.95:top,blackBrick[1],STREET_BRICK,back);
  for(const [a,b] of [[r,door[0]],[door[1],L]])redBase(m,a,b,foot,back);
  leaf(m,...door,g,g+2.15,at+.01,ink,.3);
  entrance(m,'Chopsticks',(door[0]+door[1])/2,g,back);
  if(near){
    face(m,r,L,3.95,top,blackBrick[1],STREET_BRICK);
    m.quad([r,g-.03,0],[L,g-.03,0],[L,g-.03,back],[r,g-.03,back],0x9b968d,CUT_STONE,1.4,.4)
  }
  if(m.buildingLod===2)return;
  for(const [a,b] of [[r+.12,7],[8.3,9.6]])glazing(m,a,b,1.95,2.5,at,2,1,0x8f9998);
  m.panel(7.7,3.18,back+.05,1.75,.85,0xb9bab6,ENAMEL);m.panel(7.7,3.18,back+.07,1.63,.73,white,ENAMEL);
  chopsticks(m,7.18,3.18,back+.085,.62);
  lettering(m,'Chopsticks',7.96,3.22,back+.085,1.02,.17,ink);
  m.panel(9.45,1.55,at+.01,.72,.32,0x7a2430,ENAMEL);
  if(near)address(m,'1403',9.45,1.55,at+.025,.2,white)
}
/** The red panel with a bowl and its flames. */
function chopsticks(m,x,y,z,h){
  const w=h*.72;
  m.panel(x,y,z,w,h,red,ENAMEL);
  m.panel(x,y-h*.24,z+.008,w*.62,h*.16,0xe9d9b0,ENAMEL);
  for(const [u,k] of [[-.18,.3],[0,.5],[.18,.36]])
    m.tri([x+w*(u-.13),y-h*.14,z+.008],[x+w*(u+.13),y-h*.14,z+.008],[x+w*u,y+h*(k-.14),z+.008],bowl)
}
/** The short wall that turns the corner. Its street end is the open porch. */
function chopsticksSide(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,l=near?porch:0;
  face(m,l,L,foot,near?3.95:top,blackBrick[1],STREET_BRICK);
  if(near)face(m,0,L,3.95,top,blackBrick[1],STREET_BRICK);
  redBase(m,l,L,foot);
  if(m.buildingLod===2)return;
  cabinet(m,2.1,2.75,1.15,1.75,white,0xb9bab6,.1);
  chopsticks(m,1.95,2.75,.125,1.3)
}
/** The Jefferson Street side: brick at the corner, then painted masonry. */
function chopsticksLong(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,k=L-3.6;
  const tall=x=>[{l:x-.62,r:x-.12,y:1.15,h:3,c:1,n:2,trim:near?ink:undefined},{l:x+.12,r:x+.62,y:1.15,h:3,c:1,n:2,trim:near?ink:undefined}];
  wall(m,0,k,foot,top,mauve,[4.2,9.2,14,k-2.4].flatMap(tall));
  wall(m,k,L,foot,top,blackBrick,[{l:k+1.05,r:k+1.75,y:1.6,h:2.55},{l:k+2.15,r:k+2.6,y:1.6,h:2.55}]);
  redBase(m,k,L,foot)
}
function chopsticksYard(m,e,top,level,foot){
  const L=e.len;
  face(m,0,L,foot,top,soot[1],STREET_BRICK);
  if(m.buildingLod===2)return;
  cabinet(m,1.9,2.5,1.7,1.05,white,0xb9bab6,.05);
  m.panel(1.9,2.86,.07,1.56,.2,red,ENAMEL);
  lettering(m,'No parking',1.9,2.46,.07,1.4,.24,red)
}
function chopsticksRoof(m,b,plan,lod){
  const e=plan.walls.find(e=>e.index===3&&!e.ring),L=e.len;
  m.at(e.x,b[3],e.z,e.angle);
  // The brick parapet around the front block.
  const lo=b[4]-.3,deep=4.5;
  m.box(L/2,(lo+front)/2,-.14,L+.02,front-lo,.3,blackBrick[1],STREET_BRICK,3);
  m.box(.14,(lo+front)/2,-deep/2,.3,front-lo,deep,blackBrick[1],STREET_BRICK,3);
  m.box(L-.14,(lo+front)/2,-1.8,.3,front-lo,3.4,blackBrick[1],STREET_BRICK,3);
  m.box(L/2,front+.03,-.14,L+.12,.07,.4,ink,ENAMEL);
  // The vault runs along the front. Its curved ends are the olive gables.
  const x0=.25,x1=5.4,near=2.5,far=7.4,c=(near+far)/2,R=(far-near)/2,spring=4.5,rise=1.7,n=lod?6:12;
  const P=(t,x)=>[x,spring+Math.sin(t)*rise,-c+Math.cos(t)*R];
  for(let i=0;i<n;i++){
    const a=Math.PI*i/n,t=Math.PI*(i+1)/n;
    m.quad(P(a,x0),P(a,x1),P(t,x1),P(t,x0),0xdfe0da,ENAMEL);
    m.tri([x0+.1,spring,-c],P(a,x0+.1),P(t,x0+.1),0x8b8a72);
    m.tri([x1-.1,spring,-c],P(t,x1-.1),P(a,x1-.1),0x8b8a72)
  }
  for(const z of [-near,-far])m.box((x0+x1)/2,spring-.12,z,x1-x0,.36,.08,0xcfcfc8,ENAMEL);
  // The canopy reaches past the open corner to a post.
  m.box((L+.35)/2,4.08,-.05,L+1.15,.27,2.1,0x5d5852,ENAMEL);
  if(lod<2)m.box(L-.12,1.9,.62,.14,4.1,.14,ink,ENAMEL)
}
const chopsticksSpec={
  zones:[[{h:4.28,wall:soot}],...[[blackBrick,chopsticksFront],[blackBrick,chopsticksSide],[mauve,chopsticksLong],[soot,chopsticksYard]]
    .map(([skin,draw])=>[{h:4.28,wall:skin,draw}])],
  pick:e=>({3:1,2:2,4:3,1:4})[e.index]??0,
  crown:{type:'coping',h:.12,d:.05,tint:ink},roof:0x8b8984,extra:chopsticksRoof
};

/** Regent Mart: a stone front under a brown shingle roof. A wide gable over
 * the doors carries the sign. */
const rubble=[CUT_STONE,0x7f6d5b],tan=[STREET_BRICK,0xc9b189],brown=0x3a2f2a,shingle=0x5b4a42;
const eave=3.2,ridge=5.72,half=8.2;
const peak=6.8,reach=5.6,crest=5.55;
function martFront(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,g=level(6.1),sill=g+.42,head=2.72;
  const pane=(l,r,c)=>({l,r,y:sill,h:head,c,n:1,d:.12,sash:IRON_SASH,glass:0xb5bdb8,sill:0xa79a87});
  wall(m,0,L,foot,top,rubble,[
    pane(3.4,5,2),
    {l:5.05,r:7.25,y:g,h:head,d:.12,draw(d){
      // Sliding doors in a pale frame.
      face(m,5.05,7.25,g,head,0xd9d8d2,ENAMEL,d);
      glazing(m,5.17,6.13,g+.1,g+2.05,d+.02,1,2,0xaab3b1);
      glazing(m,6.17,7.13,g+.1,g+2.05,d+.02,1,2,0xaab3b1);
      glazing(m,5.17,7.13,g+2.12,head-.08,d+.02,2,1,0xaab3b1);
      entrance(m,'Regent Mart',6.15,g,d)
    }},
    pane(7.3,11.1,4),pane(14.7,18.1,3)
  ]);
  if(m.buildingLod===2)return;
  // Ice boxes stand against the stone on both sides of the windows.
  for(const [x,w] of [[1.9,1.5],[12.6,1.5]]){
    const y=level(x)+.02;
    m.box(x,y+.92,.42,w,1.84,.72,0xe3e6e8,ENAMEL);
    m.panel(x,y+1.52,.79,w-.16,.44,0x3f86bd,ENAMEL);
    if(near)m.panel(x,y+.68,.79,w-.16,1.05,0xb8c4ca,IRON_SASH,2,1)
  }
  // Fascia and soffit under the eave.
  belt(m,-.05,L+.05,top-.28,top+.02,.55,brown,ENAMEL)
}
/** The end wall is a tan gable that stands a little above the roof. */
function martEnd(m,e,top,level,foot){
  face(m,0,e.len,foot,top,tan[1],STREET_BRICK);
}
/** The west end: dark boards between stone piers, below a dark gable. */
function martWest(m,e,top,level,foot){
  const L=e.len;
  face(m,0,L,foot,top,0x3b3a36,SIDING);
  if(m.buildingLod===2)return;
  for(const x of [.4,L*.36,L*.68,L-.4])m.box(x,(foot+top)/2,.06,.8,top-foot,.2,rubble[1],CUT_STONE,3)
}
function martRoof(m,b,plan,lod){
  const e=plan.walls.find(e=>e.index===3&&!e.ring),L=e.len,D=plan.walls.find(e=>e.index===2&&!e.ring).len;
  m.at(e.x,b[3],e.z,e.angle);
  const o=.55,left=.3,right=L+.35,k=(ridge-eave)/half,low=eave-k*o,t=.16;
  const back=D+o,behind=ridge-(ridge-eave)/(D-half)*(back-half);
  const slope=(z,y,Z,Y,s)=>s>0?m.quad([left,y,z],[right,y,z],[right,Y,Z],[left,Y,Z],shingle,13,(right-left)/3,3)
    :m.quad([right,y,z],[left,y,z],[left,Y,Z],[right,Y,Z],shingle,13,(right-left)/3,3);
  slope(o,low+t,-half,ridge+t,1);slope(-back,behind+t,-half,ridge+t,-1);
  face(m,left,right,low-.06,low+t,brown,ENAMEL,o);
  // The rake and the dark boards of the west gable.
  const x=right;
  m.quad([x,low-.06,o],[x,ridge-.1,-half],[x,ridge+t,-half],[x,low+t,o],brown,ENAMEL);
  m.quad([x,ridge-.1,-half],[x,behind-.06,-back],[x,behind+t,-back],[x,ridge+t,-half],brown,ENAMEL);
  m.tri([L+.03,eave-.02,0],[L+.03,eave-.02,-D],[L+.03,ridge,-half],0x34332f,SIDING,D/3,1);
  // The tan wall closes the other end, with a stone pier on the street.
  const cap=.32;
  for(const [u,s] of [[-.02,-1],[left,1]]){
    const f=[u,eave-.1,0],r=[u,eave-.1,-D],F=[u,eave+cap,0],R=[u,eave+cap,-D],P=[u,ridge+cap,-half];
    if(s<0){m.quad(r,f,F,R,tan[1],STREET_BRICK,D/3,.15);m.tri(R,F,P,tan[1],STREET_BRICK,D/3,.8)}
    else{m.quad(f,r,R,F,tan[1],STREET_BRICK,D/3,.15);m.tri(F,R,P,tan[1],STREET_BRICK,D/3,.8)}
  }
  m.quad([-.05,eave+cap,0],[left+.03,eave+cap,0],[left+.03,ridge+cap,-half],[-.05,ridge+cap,-half],0xb5aa96,CUT_STONE,.1,2.8);
  m.quad([left+.03,eave+cap,-D],[-.05,eave+cap,-D],[-.05,ridge+cap,-half],[left+.03,ridge+cap,-half],0xb5aa96,CUT_STONE,.1,2.8);
  m.box(.13,(eave+cap)/2-.4,.05,.62,eave+cap+.8,.3,shade(rubble[1],1.12),CUT_STONE,3);
  // The sign gable, flush with the eave, runs back into the main roof.
  const a=peak-reach,c=peak+reach,y0=low+.02,z=o+.02,into=-(crest-eave)/k,z0=o-.02;
  m.tri([a+.35,y0+.12,z],[c-.35,y0+.12,z],[peak,crest-.12,z],0xcdc0a5,ENAMEL);
  m.tri([a,y0+t,z0],[peak,crest+t,z0],[peak,crest+t,into],shingle,13,2,2);
  m.tri([peak,crest+t,z0],[c,y0+t,z0],[peak,crest+t,into],shingle,13,2,2);
  const rake=(p,q)=>m.quad([p[0],p[1]-.16,z+.05],[q[0],q[1]-.16,z+.05],[q[0],q[1]+t,z+.05],[p[0],p[1]+t,z+.05],brown,ENAMEL);
  rake([a,y0],[peak,crest]);rake([peak,crest],[c,y0]);
  if(lod===2)return;
  m.box(peak+.15,4.18,z+.1,3.1,.92,.2,0x33201f,ENAMEL);
  m.panel(peak+.15,4.18,z+.212,2.96,.78,0xb3262b,ENAMEL);
  lettering(m,'Regent Mart',peak+.15,4.18,z+.225,2.7,.42,white);
  // A lamp beside the sign and the kitchen fan on the roof.
  m.cyl(peak-2.1,3.72,z+.3,.22,.3,white,lod?6:10,.08);
  m.box(13.4,5.62,-half+1.1,.75,.5,.75,steel,ENAMEL);
  m.oval(13.4,6,-half+1.1,.55,.34,.55,0xc3c6c4,lod?7:12,lod?3:5)
}
const mart={
  eave,covered:true,crown:{type:'none'},extra:martRoof,
  zones:[[{h:eave,wall:tan}],...[[rubble,martFront],[tan,martEnd],[[SIDING,0x3b3a36],martWest]].map(([skin,draw])=>[{h:eave,wall:skin,draw}])],
  pick:e=>({3:1,0:2,2:3})[e.index]??0
};

/** The Regent Apartments: seven floors of recessed windows in a cream
 * concrete frame, above an open ground floor. Fins between the windows give
 * each section its color. Two blocks step forward from the long slab. */
const cream=0xddd5bf,orange=0xb4482b,sun=0xe2c56f,ochre=0xaf8a61,umber=0x80623f,dusk=0x35332f;
const slabBrick=[STREET_BRICK,0x6a5849];
const storeys=7,first=3.35,roofline=22.05,pitch=(roofline-first)/storeys,inset=.85;
// Colors of the wall at the back of the recess and of the fins.
const plainEnd={back:0xe4dcc8,fin:orange},yellow={back:sun,fin:umber},buff={back:ochre,fin:cream};
const strip={back:0xba4a2c,fin:null,windows:1};
/** One section of the frame from l to r, with three windows on every floor. */
function section(m,l,r,style){
  const lod=m.buildingLod,near=!lod,d=near?-inset:0,n=style.windows??3,w=(r-l)/n;
  if(lod===2){
    m.quad([l,first,0],[r,first,0],[r,roofline,0],[l,roofline,0],style.back,FAR_WALL,n,storeys);
    return
  }
  face(m,l,r,first,roofline,style.back,ENAMEL,d);
  for(let k=0;k<storeys;k++){
    const y=first+pitch*k;
    for(let i=0;i<n;i++){
      // The middle window is taller, with a louvred light above it.
      const tall=n===3&&i===1,x=l+w*(i+.5),W=n===1?1:1.24,a=y+(tall?.62:.82),b=y+(tall?1.86:2.02);
      glazing(m,x-W/2,x+W/2,a,b,d+.035,2,1,0xa9b4b4);
      if(near&&tall)m.panel(x,b+.17,d+.035,W*.62,.3,0x55534c,LOUVRES)
    }
  }
  if(style.fin!==null)for(let i=1;i<n;i++)
    blade(m,l+w*i,.24,first,roofline,near?-.2:.05,style.fin,ENAMEL,d);
  for(let k=0;k<=storeys;k++){
    const y=first+pitch*k;
    belt(m,l,r,y-.27,Math.min(y+.27,roofline+.02),near?-.05:.08,cream,ENAMEL,d)
  }
}
/** Posts that divide the sections and reach the ground. */
function posts(m,xs,foot,w=.78){
  const near=!m.buildingLod;
  for(const [x,W=w] of xs)blade(m,x,W,foot,roofline+.02,near?0:.1,cream,ENAMEL,near?-inset:0)
}
/** The open ground floor: a dark parking deck behind the posts. */
function deck(m,l,r,foot,trim,depth=2.4){
  const near=!m.buildingLod,d=near?-depth:0;
  face(m,l,r,foot,first-.2,dusk,ENAMEL,d);
  if(!near)return;
  shelf(m,l,r,first-.27,d,-inset,shade(cream,.6),false,ENAMEL);
  if(trim!==undefined)face(m,l,r,first-.85,first-.27,trim,ENAMEL,-inset-.02);
  for(const [x,s] of [[l,1],[r,-1]]){
    const a=s>0?0:d,b=s>0?d:0;
    m.quad([x,foot,a],[x,foot,b],[x,first-.2,b],[x,first-.2,a],shade(cream,.62),ENAMEL)
  }
}
/** Front and back of the long sections, as bays of equal width. */
const run=(style,bays)=>(m,e,top,level,foot)=>{
  const L=e.len,w=L/bays,h=.39;
  deck(m,0,L,foot);
  for(let i=0;i<bays;i++)section(m,i*w+h,(i+1)*w-h,style);
  posts(m,Array.from({length:bays+1},(_,i)=>i===0?[h/2,h]:i===bays?[L-h/2,h]:[i*w]),foot);
  face(m,0,L,roofline,top,cream,ENAMEL)
};
/** The two forward blocks: a narrow orange strip between two wide bays. The
 * shop is in the bay beside the restaurants, the lobby in the other one. */
const forward=(shopLeft,street)=>(m,e,top,level,foot)=>{
  const L=e.len,near=!m.buildingLod,p=.78,s=2.1,w=(L-2*p-2*p-s)/2;
  const A=[p,p+w],B=[2*p+w,2*p+w+s],C=[3*p+w+s,L-p];
  section(m,...A,buff);section(m,...B,strip);section(m,...C,buff);
  posts(m,[[p/2],[p*1.5+w],[p*2.5+w+s],[L-p/2]],foot);
  face(m,0,L,roofline,top,cream,ENAMEL);
  if(!street){for(const [l,r] of [A,B,C])deck(m,l,r,foot);return}
  const [shop,lobby]=shopLeft?[A,C]:[C,A],d=near?-inset:0,g=level((B[0]+B[1])/2),head=first-.27;
  // Lobby: a glass wall set back under the block, below a red fascia. The door
  // stays within reach of the sidewalk, because the outline stops the player.
  deck(m,...lobby,foot,0x7c2f28,1.5);
  const c=(lobby[0]+lobby[1])/2,u=level(c),z=near?-1.48:.02;
  if(m.buildingLod<2){
    glazing(m,lobby[0]+.3,c-1,u+.1,2.75,z,3,1,0x9aa5a4);glazing(m,c+1,lobby[1]-.3,u+.1,2.75,z,3,1,0x9aa5a4);
    leaf(m,c-.95,c,u,2.3,z,ink,.1);leaf(m,c,c+.95,u,2.3,z,ink,.1)
  }
  entrance(m,'The Regent Apartments',c,u,near?-1.48:0);
  // The door to the stairs, with a red panel above.
  face(m,...B,foot,head,0xbdb5a1,ENAMEL,d);
  leaf(m,B[0]+.5,B[1]-.5,g,g+2.15,d+.02,ink,.15);
  face(m,...B,g+2.3,head,0x8f3426,ENAMEL,d+.03);
  // The shop, with a brick pier and its own door beside the restaurants.
  const [l,r]=shop,q=level((l+r)/2),side=shopLeft?l:r-1.1,pier=shopLeft?l+1.1:r-1.7;
  const [a,b]=shopLeft?[l+1.7,r]:[l,r-1.7];
  face(m,l,r,foot,head,0xc9c1ad,ENAMEL,d);
  leaf(m,side+.05,side+1.05,q,q+2.15,d+.02,0x6e7471,.12);
  entrance(m,shopLeft?'':'Greenbush Bakery',side+.55,q,d);
  if(m.buildingLod===2)return;
  face(m,side,side+1.1,q+2.3,head,0x8f3426,ENAMEL,d+.03);
  blade(m,pier+.3,.6,foot,head,d+.2,slabBrick[1],STREET_BRICK,d);
  glazing(m,a+.05,b-.05,q+.35,shopLeft?head-.1:head-.62,d+.03,3,1,0xb6c1bf);
  if(shopLeft)return;
  face(m,a,b,head-.58,head,0xe0ac2f,ENAMEL,d+.12);
  if(near)shelf(m,a,b,head-.58,d,d+.12,0x8a6a20,false,ENAMEL);
  for(const x of [a+.25,b-.25])m.panel(x,head-.29,d+.13,.42,.44,0x2e6b46,ENAMEL);
  lettering(m,'Greenbush Bakery',(a+b)/2,head-.29,d+.135,b-a-1.2,.36,0x2a2a22)
};
/** Dark brick set in the cream frame. The wide post is at the outer edge. */
const brickSide=outer=>(m,e,top,level,foot)=>{
  const L=e.len,a=outer?.5:.8,b=outer?.8:.5;
  face(m,0,L,foot,top,cream,ENAMEL);
  const [l,r]=outer===null?[.7,L-.7]:outer?[.12,L-b]:[a,L-.12];
  face(m,l,r,outer===null?first-.1:Math.max(foot,.1),roofline-.25,slabBrick[1],STREET_BRICK,.03)
};
/** The ends of the slab. The south half at Randall Avenue has the sign. */
const gableEnd=sign=>(m,e,top,level,foot)=>{
  const L=e.len;
  brickSide(null)(m,e,top,level,foot);
  face(m,.9,L-.9,foot,first-.55,dusk,ENAMEL,.04);
  if(!sign||m.buildingLod===2)return;
  const x=L/2,y=6;
  m.box(x,y,.14,5.1,1.75,.2,0xb9bfc0,ENAMEL);
  m.panel(x,y,.25,4.98,1.63,0xdfe4e6,ENAMEL);
  lettering(m,'The Regent',x-.72,y+.2,.285,3.3,.5,ink);
  lettering(m,'Apartments',x-.2,y-.4,.285,2.1,.24,0x6c7274);
  disc(m,x+1.78,y+.05,.285,.62,0x4c8a4f);
  lettering(m,'R',x+1.78,y+.05,.32,.6,.6,white)
};
/** The stair bay between the two brick panels, with cream spandrels. */
const stairs=ground=>(m,e,top,level,foot)=>{
  const L=e.len;
  face(m,0,L,foot,top,cream,ENAMEL);
  if(m.buildingLod===2)return;
  for(let k=0;k<=storeys;k++){
    const y=k?first+pitch*(k-1):.25;
    m.panel(L/2,y+1.42,.03,L-1.5,k?1.95:2.2,k?0xd8c795:ground,ENAMEL)
  }
};
/** The one-storey restaurants between the forward blocks. The map joins them
 * to the tower, so they are drawn here against its recessed wall. */
function restaurants(m,b,lod,w){
  const [x,z,X,Z]=dining,L=Math.hypot(X-x,Z-z),near=!lod,h=3.3,bays=3,W=L/bays;
  m.at(x,b[3],z,Math.atan2(Z-z,X-x));
  const level=u=>{const [i,,j]=m.point(u,0,.3);return w.floor(i,j)-b[3]};
  const foot=Math.min(0,level(0),level(L/2),level(L))-.9,d=near?-.7:0,head=2.72;
  m.quad([0,h,0],[L,h,0],[L,h,-4.05],[0,h,-4.05],0xa9a49b,10,L/4.25,1);
  belt(m,-.02,L+.02,head,h+.12,.06,cream,ENAMEL,d);
  for(let i=0;i<bays;i++){
    const l=i*W+.25,r=(i+1)*W-.25,g=level((l+r)/2),door=i===1?[l+.2,l+1.2]:i===2?[r-1.2,r-.2]:[l+.2,l+1.2];
    face(m,l,r,foot,g+.12,0xb0a996,ENAMEL,d);
    const [a,c]=i===2?[l,door[0]-.1]:[door[1]+.1,r];
    glazing(m,l,r,g+.12,head,d,lod===2?3:6,1,0xb6c1bf);
    leaf(m,...door,g,g+2.15,d+.03,0xc3c6c2,.1);
    entrance(m,'',(door[0]+door[1])/2,g,d);
    if(lod<2&&i===1)glazing(m,a+.5,a+3.3,g+.12,head-.1,d+.03,4,4,0xb9c4c2);
    if(near)face(m,(a+c)/2+1,(a+c)/2+1.08,g+.12,head,0xd6d2c4,ENAMEL,d+.04)
  }
  for(let i=0;i<=bays;i++)blade(m,Math.min(L-.25,Math.max(.25,i*W)),.5,foot,h,near?.03:.08,cream,ENAMEL,d);
  if(lod===2)return;
  // Kitchen fans and coolers stand on the low roof.
  for(const [u,v,p,q,s] of [[3.2,-2.1,1.7,1,1.2],[9.4,-1.9,1.5,1.3,1.3],[14.6,-2,4.2,1.5,1.7],[20.6,-2.1,1.5,1.4,1.4]]){
    m.box(u,h+.12+q/2,v,p,q,s,0x9aa09f,PANELS);
    if(near)m.panel(u,h+.12+q*.55,v+s/2+.012,p*.7,q*.5,0x747a7a,LOUVRES)
  }
}
/** Machine rooms on the forward blocks and the heads of the two stairs. */
function regentRoof(m,b,plan,lod,w){
  const y=b[3]+b[4],pale=0xd9d6cc;
  const room=(x,X,z,Z,h,tint=pale)=>{m.at((x+X)/2,y,(z+Z)/2,0);m.box(0,h/2-.1,0,X-x,h+.2,Z-z,tint,ENAMEL,0,true)};
  room(-850,-830.5,992.2,999.8,5.25);room(-842,-838,991.2,1000.6,6.95);
  room(-804.4,-795,992.2,1000.8,5.25);room(-795,-790,993,1000.4,3.2);room(-790,-784,992.2,1000.8,5.25);
  for(const [x,X,z,Z,s] of [[-888,-878.6,992.75,997.25,-1],[-757,-747,995.05,999.15,1]]){
    room(x,X,z,Z,3.05,cream);
    if(lod<2){
      m.at(s>0?X:x,y,(z+Z)/2,-s*Math.PI/2);
      m.panel(0,2.35,.03,Z-z-1.4,.6,0x6a5a4e,LOUVRES)
    }
  }
  restaurants(m,b,lod,w)
}
// West end, then east end, of the wall that the restaurants stand against.
const dining=[-830,1007.77,-804.6,1008.1];
const elevation=[
  brickSide(null),gableEnd(false),gableEnd(true),stairs(0xb4482b),stairs(0xd8c795),
  brickSide(true),brickSide(false),run(plainEnd,1),run(yellow,3),run({back:0xe4dcc8,fin:orange},3),
  forward(true,true),forward(false,true),forward(true,false),(m,e,top,level,foot)=>face(m,0,e.len,foot,top,cream,ENAMEL)
];
// Wall number to elevation. Walls 0 to 23 keep their numbers on the map.
const regentWalls={0:1,32:1,14:1,18:2,34:3,16:4,
  6:5,10:5,24:5,28:5,4:6,8:6,22:6,26:6,
  1:7,13:7,19:7,31:7,3:8,11:8,21:8,29:8,7:9,25:9,
  27:11,23:10,5:12,9:12};
const regentApartments={
  masses(b){
    const p=b[6][0];
    // The tower wall behind the restaurants, 3.7 m back from the sidewalk.
    return [[[...p.slice(0,48),-804.6,1004.05,-830,1003.75,-830,1007.77,...p.slice(50)],b[4],tower]]
  }
};
const tower={
  zones:elevation.map(draw=>[{wall:[ENAMEL,cream],draw}]),pick:e=>regentWalls[e.index]??13,
  crown:{type:'coping',h:.34,d:.07,tint:0xe3dcc8},roof:0xa9a49b,plant:null,extra:regentRoof
};

export const regentCorner=new Map([
  [392534758,chopsticksSpec],
  [212096876,mart],
  [241508513,regentApartments]
]);
