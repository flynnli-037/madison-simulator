/** Hilldale: the shops along Price Place and The Plaza, Target, the two ramps
 * and the hotel. The district data gives every tenant its stretches of wall,
 * see tests/hilldale-references.md. This file only says what a tenant looks
 * like. The south end and the corner at Heather Crest follow photographs.
 * The fronts north of them are estimates. Names are lettered, never logos. */
import {shade} from './mesh.js';
import {streetBuilding,survey,part,entrance,lettering,bladeSign} from './street-kit.js';
import {face,blade,belt,glazing,recess,doors,threshold} from './landmark-corridor-kit.js';
import {flatCanopy,slopedAwning,mixedText} from './street-university-ave.js';
import {STREET_BRICK as B,CUT_STONE as S,ENAMEL,IRON_SASH as I,MILK_GLASS,PANELS as P} from './landmark-surfaces.js';

// Smooth painted stucco. The siding tile would draw boards.
const SI=ENAMEL;
const red=0x8c4b38,brown=0x6c4a3c,tan=0xb08e6c,buff=0xc2ab8a,cream=0xe3dbc8,white=0xeae7df,grey=0x9a9b98,
  slate=0x56636f,charcoal=0x33373b,ink=0x24272a,limestone=0xd0c6b2,ivory=0xf6f1e6;
const clear=0xccd7d9,tower=0x86a9ad;

/* ---- Tenants ------------------------------------------------------------
 * [lettering, wall, {sign, ink, awning, canopy, frame, base, upper, blade}]
 * sign is the color of a band behind the letters. Without it they stand on
 * the wall. A name that is not listed gets a plain front of its own. */
const plain=[[B,red],[B,tan],[S,limestone],[SI,white],[B,brown],[P,grey]];
const tenants={
  "Macy's":["MACY'S",[B,buff],{ink:0xb3272d,size:1.1}],
  'Cafe Hollander':['CAFE HOLLANDER',[B,brown],{sign:0x20362c,ink:0xe9d9a8,awning:[0x25463a]}],
  'Free People':['FREE PEOPLE',[SI,white],{ink,frame:0x5d6a5d}],
  'Forage Kitchen':['FORAGE KITCHEN',[SI,0xd9d4c6],{sign:0x3c5a41,awning:[0x3c5a41]}],
  Blended:['BLENDED',[P,grey],{sign:charcoal}],
  'Crescendo Espresso Bar':['CRESCENDO',[B,red],{sign:0x2c2522,awning:[0x7b2f28]}],
  bluemercury:['BLUEMERCURY',[S,white],{ink:0x1f3b57,canopy:0x1f3b57}],
  UNTUCKit:['UNTUCKIT',[P,slate],{ink:ivory}],
  'title nine':['TITLE NINE',[B,tan],{sign:0x8d2f2c}],
  'Title Nine':['TITLE NINE',[B,tan],{sign:0x8d2f2c}],
  'Kendra Scott':['KENDRA SCOTT',[SI,0xf0ecdf],{ink:0x3a3a3a,awning:[0xe5c64f]}],
  Bartaco:['BARTACO',[SI,white],{ink:0x2b3f4c,awning:[0xe8e3d4,0x3f6d86]}],
  'The University Book Store':['UNIVERSITY BOOK STORE',[B,red],{sign:0x8f1d22}],
  'Apple Store, Hilldale':['',[S,0xd6d3cb],{open:true,frame:0xb9bcbd}],
  'L.L.Bean':['L.L.BEAN',[SI,0xd8d0bd],{ink:0x24452f,canopy:0x24452f}],
  'Wisconsin Design Team':['WISCONSIN DESIGN TEAM',[B,tan],{sign:ink}],
  "Morgan's Shoes":["MORGAN'S SHOES",[B,brown],{sign:0x2c3f50}],
  "Metcalfe's Market":["METCALFE'S MARKET",[B,tan],{sign:0x2f5234,size:.6}],
  'Paper Source':['PAPER SOURCE',[SI,white],{ink:0x3c5f74,awning:[0x6fa3b2]}],
  'Fannie May':['FANNIE MAY',[S,limestone],{sign:0x6b2536}],
  'White House Black Market':['WHITE HOUSE BLACK MARKET',[SI,white],{sign:ink}],
  Spectrum:['SPECTRUM',[P,grey],{sign:0x12405f}],
  LoveSac:['LOVESAC',[P,charcoal],{ink:ivory}],
  'Sur La Table':['SUR LA TABLE',[S,cream],{ink:0x5c1f22,awning:[0x5c1f22]}],
  Madewell:['MADEWELL',[SI,0xe6e2d6],{ink}],
  'Faherty Madison':['FAHERTY',[SI,0xa98f72],{ink:ivory,canopy:0x5f4a36}],
  Lush:['LUSH',[P,ink],{ink:ivory}],
  Rowan:['ROWAN',[SI,0xe9d8cc],{ink:0x8a4a3c}],
  Anthropologie:['ANTHROPOLOGIE',[SI,0xc9bda6],{ink:0x3b372f,frame:0x59493a}],
  Indochino:['INDOCHINO',[B,brown],{sign:0x1d2733}],
  Evereve:['EVEREVE',[S,cream],{ink,canopy:ink}],
  'North Italia':['NORTH ITALIA',[B,red],{sign:0x2a2725,awning:[0x2a2725]}],
  'Shake Shack':['SHAKE SHACK',[P,charcoal],{ink:ivory,canopy:0x4a7a3f}],
  'Ulla Eyewear':['ULLA EYEWEAR',[SI,white],{ink}],
  Twigs:['TWIGS',[B,tan],{sign:0x3d4a35}],
  "Levi's":["LEVI'S",[B,red],{sign:0xa3222b}],
  Lululemon:['LULULEMON',[S,0xdedad0],{ink:0xa5262c}],
  '[solidcore] Madison':['[SOLIDCORE]',[P,slate],{ink:ivory,canopy:0xa9744f,pier:[B,red],frame:0x5d4636,blade:ink,num:'536'}],
  'Smile Doctors Braces':['SMILE DOCTORS',[SI,white],{ink:0xa4312f,awning:[0x6d2326]}],
  FreshFin:['FRESHFIN',[B,tan],{sign:0x1f5f73}],
  'Sushi Muramoto':['SUSHI MURAMOTO',[B,brown],{sign:ink,awning:[0x702722]}],
  Bambu:['BAMBU',[B,tan],{sign:0x3f6a3a}],
  'Chocolate Shoppe':['CHOCOLATE SHOPPE',[B,red],{sign:0x4d2c20,awning:[0xe8dcc6,0x6a3a28]}]
};
// The former cinema at the south end, from photographs of 2025. The map has
// no tenants there yet. Each row is the south and north end of a front.
const southEnd=[
  [609,619,{text:'SWEETGREEN',wall:[P,0x3b4043],ink:ivory,frame:0x1f3a30,base:[ENAMEL,0x24473a],h:4.9}],
  [602.5,609,{text:'GORJANA',wall:[SI,white],ink:0x8a683f,frame:0xcbb595,h:4.9,bays:1}],
  [586.1,602.5,{text:'SEPHORA',wall:[SI,0xe9e5da],sign:ink,frame:ink,h:4.9,stripes:true,slots:7}],
  [561,586.1,{text:'',wall:[P,0x26364a],frame:0x26364a,glass:true}]
];
const named=name=>{
  const [text,wall,o]=tenants[name]||[name.toUpperCase(),plain[[...name].reduce((a,c)=>a+c.charCodeAt(0),0)%plain.length],{sign:name?ink:0}];
  return {text,wall,...o}
};

/* ---- One shop front ---------------------------------------------------- */
function signage(m,e,s,y,top){
  const {text}=s,L=e.len;
  if(m.buildingLod===2||!text||L<3)return;
  const h=Math.min(s.size??.5,(top-y)*.62),c=L/2,d=s.sign?.145:.05,mid=(y+top)/2;
  if(s.sign){
    const w=Math.min(L-.5,Math.max(3.2,text.length*h*.95+1));
    m.box(c,mid,.07,w,top-y-.08,.13,s.sign,ENAMEL)
  }
  // The alphabet has no brackets or full stops. Draw them as small bars.
  const width=Math.min(L*.82,text.length*h*.86),color=s.ink??ivory,bare=text.replace(/[[\].]/g,' ').trim();
  if(text[0]==='['){
    for(const a of [-1,1]){
      const x=c+a*(width/2+h*.1);
      face(m,x-.03,x+.03,mid-h/2,mid+h/2,color,ENAMEL,d+.01);
      for(const k of [-1,1])face(m,Math.min(x,x-a*h*.22),Math.max(x,x-a*h*.22),mid+k*h/2-.03,mid+k*h/2+.03,color,ENAMEL,d+.01)
    }
    mixedText(m,bare,c,mid,d,width*.88,h*.86,color)
  }else mixedText(m,bare,c,mid,d,width,h,color);
  m.uaveMetrics?.push({kind:'sign',wall:e.index,signBot:y,signTop:top,text})
}
function front(m,e,top,level,foot,s){
  const L=e.len,near=!m.buildingLod,[tile,tint]=s.wall,frame=s.frame??ink,back=near?-.36:0;
  const ground=Math.max(level(0),level(L/2),level(L)),signTop=Math.min(top-.1,ground+4.75),signBot=signTop-.78;
  const head=signBot-.14,end=Math.min(.55,L*.09),piers=s.pier??s.wall;
  const count=s.bays??Math.max(1,Math.round((L-end*2)/4.6)),gap=count>1?.36:0,width=(L-end*2-gap*(count-1))/count;
  face(m,0,L,head,top,tint,tile);
  for(const x of [end/2,L-end/2]){
    blade(m,x,end,foot,top,.1,piers[1],piers[0]);
    if(near)blade(m,x,end+.04,foot,level(x)+.5,.13,shade(limestone,.84),S)
  }
  belt(m,0,L,top-.14,top+.05,.16,shade(s.sign||tint,.72),ENAMEL);
  if(s.stripes&&m.buildingLod<2)for(let i=0,n=Math.round(L/.36);i<n;i++)if(i%2)face(m,L*i/n,L*(i+1)/n,signTop+.02,signTop+.2,ink,ENAMEL,.02);
  const middle=count>>1;
  for(let i=0;i<count;i++){
    const l=end+i*(width+gap),r=l+width,c=(l+r)/2,g=level(c),sill=g+(s.open?.08:.42);
    if(i)blade(m,l-gap/2,gap,foot,head,.05,s.base?.[1]??frame,ENAMEL,back);
    const pane=(a,b)=>{
      if(b-a<.3)return face(m,a,b,foot,head,frame,ENAMEL);
      face(m,a,b,foot,sill,s.base?.[1]??shade(tint,.62),s.base?.[0]??S,.02);
      recess(m,a,b,sill,head,-back,frame,ENAMEL);
      glazing(m,a,b,sill,head,back,Math.max(1,Math.round((b-a)/1.5)),s.open?1:2,clear,I);
      if(near)m.panel((a+b)/2,head-.06,back+.04,b-a-.2,.07,0xffe4ad,MILK_GLASS)
    };
    if(i===middle&&width>=2.5&&!s.closed){
      const half=width>3.4?.98:.72,dg=level(c),inset=near?-.52:0;
      entrance(m,s.text||'Hilldale',c,dg,inset);
      face(m,c-half,c+half,foot,dg+.01,limestone,S);
      recess(m,c-half,c+half,dg,head,-inset,frame,ENAMEL);
      if(near)threshold(m,level,c-half,c+half,inset,.3,dg);
      if(half>.9)doors(m,c,dg,inset,1,frame,0xe6ebe6);
      else{
        face(m,c-half,c+half,dg,dg+2.34,frame,ENAMEL,inset+.03);
        glazing(m,c-half+.13,c+half-.13,dg+.24,dg+2.2,inset+.05,1,1,0xe2e8e4)
      }
      if(head>dg+2.4)glazing(m,c-half,c+half,dg+2.36,head,inset+.03,1,1,clear,I);
      pane(l,c-half-.05);pane(c+half+.05,r);
      for(const x of [c-half,c+half])blade(m,x,.1,foot,head,.03,frame,ENAMEL,inset);
      if(near&&s.num)mixedText(m,s.num,c,dg+2.5,inset+.06,1,.2,ivory)
    }else pane(l,r);
    const meta={wall:e.index,shop:s.text};
    if(s.awning)slopedAwning(m,l+.05,r-.05,ground,signBot,1.05,s.awning[0],s.awning[1],meta);
    else if(s.canopy)flatCanopy(m,l-.02,r+.02,ground,signBot,1,s.canopy,0,meta)
  }
  signage(m,e,s,signBot,signTop);
  if(s.blade&&L>6)bladeSign(m,end+.3,signTop-.2,s.blade,ivory,s.text.replace(/[^A-Z]/g,''))
}
// Blank sides and service courts: masonry, a base course and the odd door.
function service(m,e,top,level,foot,[tile,tint]){
  const L=e.len;
  face(m,0,L,foot,top,tint,tile);
  if(m.buildingLod===2||L<3)return;
  const base=Math.max(level(0),level(L))+.75;
  if(base<top-1)belt(m,0,L,base-.12,base,.05,shade(tint,.76),S);
  if(m.buildingLod)return;
  for(let i=1,n=Math.floor(L/9);i<=n;i++)blade(m,L*i/(n+1),.5,foot,top,.1,shade(tint,.92),tile);
  for(let x=5;x<L-4;x+=19){
    const g=level(x);
    face(m,x-.5,x+.5,g,g+2.15,0x6f6c66,ENAMEL,.02);
    m.box(x,g+2.45,.14,.24,.16,.2,0xf7e0b0,MILK_GLASS)
  }
}
function macys(m,e,top,level,foot){
  // A stone portal two storeys high in the brick block.
  const L=e.len,c=L/2,g=level(c),w=Math.min(9.6,L-3),near=!m.buildingLod,d=near?-.7:0;
  face(m,0,c-w/2,foot,top,buff,B);face(m,c+w/2,L,foot,top,buff,B);face(m,c-w/2,c+w/2,g+6.4,top,limestone,S);
  for(const a of [-1,1])blade(m,c+a*(w/2+.35),.9,foot,g+7.5,.24,limestone,S);
  belt(m,c-w/2-.8,c+w/2+.8,g+7.3,g+7.65,.34,shade(limestone,1.05),S);
  recess(m,c-w/2,c+w/2,g,g+6.4,-d,limestone,S);
  face(m,c-w/2,c+w/2,foot,g+.01,limestone,S);
  entrance(m,"Macy's",c,g,d);
  doors(m,c,g,d,2,0x4b4a48,0xe6ebe6);
  for(const [a,b] of [[c-w/2,c-1.98],[c+1.98,c+w/2]])glazing(m,a,b,g,g+2.5,d,2,1,clear,I);
  glazing(m,c-w/2,c+w/2,g+2.55,g+6.4,d,6,2,clear,I);
  lettering(m,"MACY'S",c,g+6.85,.05,4.6,.72,0xb3272d)
}
// The corner of blue glass over a dark ground floor.
function glassTower(m,e,top,level,foot,s){
  const L=e.len,near=!m.buildingLod;
  front(m,e,Math.min(top,level(L/2)+4.7),level,foot,{...s,wall:[ENAMEL,0x26364a]});
  const y=Math.min(top,level(L/2)+4.7);
  glazing(m,0,L,y,top,near?-.02:0,Math.max(1,Math.round(L/1.5)),3,tower,I);
  belt(m,0,L,y-.06,y+.16,.14,0x8f9699,ENAMEL)
}
function southWall(m,e,top,level,foot){
  // Cream stucco panels between brown piers on a brick base.
  const L=e.len,n=Math.round(L/8.8);
  for(let i=0;i<n;i++){
    const l=L*i/n,r=L*(i+1)/n,c=(l+r)/2,g=level(c),dark=i===1;
    face(m,l,r,foot,g+2.9,dark?0x4f3d44:red,B);
    face(m,l,r,g+2.9,top,dark?0x57444b:cream,dark?B:SI);
    belt(m,l,r,g+2.82,g+3.08,.08,tan,S);belt(m,l,r,top-1.5,top-1.28,.08,tan,S);
    blade(m,l+.35,.7,foot,top,.16,brown,B);
    if(i%3===2&&m.buildingLod<2){
      face(m,c-.95,c+.95,g,g+2.3,0x22304a,ENAMEL,.03);
      entrance(m,'',c,g,0)
    }
  }
  blade(m,L-.35,.7,foot,top,.16,brown,B)
}

/* ---- The mall ----------------------------------------------------------- */
// Brick of each roof piece where no tenant faces a street.
const body=b=>b[0]===37570557?(b[4]>9.5?[B,buff]:b[4]>9?[B,brown]:[B,tan]):b[0]===487083430?[B,tan]:[B,red];
const big=new Set(["Macy's","Metcalfe's Market"]);
const layouts=new WeakMap();
function layout(b,w){
  let plan=layouts.get(b);
  if(plan)return plan;
  const wall=body(b),tall=b[4]>7.5;
  const zones=[[{wall,draw:(m,e,top,level,foot)=>service(m,e,top,level,foot,wall)}]];
  const add=(s,draw)=>zones.push(tall&&!s.whole?[{h:s.h??5.4,wall:s.wall,draw},upper(s)]:[{wall:s.wall,draw}])-1;
  const upper=s=>({wall:s.upper??s.wall,draw:(m,e,top,level,foot)=>{
    const y=s.h??5.4;
    face(m,0,e.len,y,top,s.wall[1],s.wall[0]);
    belt(m,0,e.len,top-.3,top+.06,.18,shade(s.wall[1],.8),ENAMEL);
    if(s.slots)for(let i=0,n=Math.max(2,Math.round(s.slots*e.len/16));i<n;i++){
      const x=e.len*(i+.5)/n;
      glazing(m,x-.36,x+.36,top-2.2,top-1.45,.02,1,1,0x8797a0,I)
    }
  }});
  const fronts=(w.west?.shops||[]).filter(s=>s[0]===b[0]),longest=new Map();
  for(const [,name,,x,z,X,Z] of fronts)longest.set(name,Math.max(longest.get(name)||0,Math.hypot(X-x,Z-z)));
  const cache=new Map();
  const once=(key,make)=>{if(!cache.has(key))cache.set(key,make());return cache.get(key)};
  const split=e=>{
    if(e.ring)return null;
    // The low piece beside Kendra Scott is the way in to the department store.
    if(b[0]===37570557&&b[6][0].length===8&&e.mx> -4296){
      const p=part(e,0,e.len,0);p.part=once('portal',()=>add({wall,whole:true},macys));return [p]
    }
    const cuts=[];
    for(const [,name,,x,z,X,Z] of fronts){
      const at=(x,z)=>[(x-e.x)*e.dx+(z-e.z)*e.dz,Math.abs((x-e.x)*e.nx+(z-e.z)*e.nz)];
      const [u,p]=at(x,z),[v,q]=at(X,Z);
      if(Math.max(p,q)>.2||Math.min(u,v)<-.2||Math.max(u,v)>e.len+.2)continue;
      cuts.push([Math.max(0,Math.min(u,v)),Math.min(e.len,Math.max(u,v)),name])
    }
    if(!cuts.length)return null;
    cuts.sort((a,b)=>a[0]-b[0]);
    const list=[];
    let from=0;
    for(const [l,r,name] of cuts){
      if(l-from>.15)list.push(part(e,from,l,0));
      const p=part(e,l>from+.15?l:from,r,0);
      p.part=kind(p,name);list.push(p);from=r
    }
    if(e.len-from>.15)list.push(part(e,from,e.len,0));
    return list
  };
  const kind=(e,name)=>{
    const end=b[0]===37570557&&b[4]>9&&b[4]<9.5;
    if(end&&e.mx< -4296&&e.mz>612)return once('south',()=>add({wall,whole:true},southWall));
    const spot=end&&!name&&southEnd.find(([a,c])=>e.mz>a&&e.mz<c)?.[2];
    if(spot?.glass)return once('glass',()=>add({...spot,whole:true},(m,e,top,level,foot)=>glassTower(m,e,top,level,foot,spot)));
    const s=spot?.text&&e.len<8&&spot.slots?{...spot,text:'',closed:true}:spot||named(name);
    // Only the corner of sweetgreen turns the south side. Short returns
    // repeat the wall of their shop without a name.
    if(e.len<2.6)return once('return '+s.text+s.wall,()=>add({...s,whole:true},(m,e,top,level,foot)=>face(m,0,e.len,foot,top,s.wall[1],s.wall[0])));
    if(big.has(name)){
      if(name==="Macy's")return once(name+(e.len>40),()=>add({wall,whole:true},e.len>40?macys:(m,e,top,level,foot)=>service(m,e,top,level,foot,wall)));
      // The market opens on its parking side. Its other walls are brick.
      if(e.mz>300||e.len<40)return 0;
      return once(name,()=>add(s,(m,e,top,level,foot)=>{
        const a=e.len*.3,c=e.len*.7;
        face(m,0,a,foot,top,wall[1],wall[0]);face(m,c,e.len,foot,top,wall[1],wall[0]);
        const {x,y,z,cos,sin}=m,[X,,Z]=m.point(a,0,0);
        m.x=X;m.z=Z;
        front(m,part(e,a,c,0),top,(u,d)=>{
          m.x=x;m.z=z;const g=level(u+a,d);m.x=X;m.z=Z;return g
        },foot,s);
        Object.assign(m,{x,y,z,cos,sin})
      }))
    }
    // A shop that turns a corner has its door and name on the longest side.
    const side=!spot&&e.len<longest.get(name)-.3&&e.len<12,own=side?{...s,text:e.len>6?s.text:'',closed:true}:s;
    return once(name+'/'+s.text+'/'+own.text+side,()=>add(own,(m,e,top,level,foot)=>front(m,e,top,level,foot,own)))
  };
  // The zones of an elevation have to exist before the building starts.
  const parts=new Map(survey(b,w).walls.map(e=>[e,split(e)]));
  plan={split:e=>parts.get(e),zones,pick:e=>e.part??0,crown:{type:'coping',tint:0x77736a,h:.3,d:.12}};
  layouts.set(b,plan);
  return plan
}
const mall=(m,b,w,lod)=>streetBuilding(m,b,w,lod,layout(b,w));

/* ---- Around the mall ---------------------------------------------------- */
const bay=(p,w,h,y,o)=>({p,w,h,y,...o});
// Target fills the block on University Avenue. Parking is under the store.
// Walls are numbered as in the survey: 1 to 9 face the avenue, west to east.
function target(m,b,w,lod){
  const base=[B,0x84503f],stucco=[SI,0xcfb084],floor=4.9;
  const upper=(m,e,top)=>{
    face(m,0,e.len,floor,top,stucco[1],stucco[0]);
    belt(m,0,e.len,floor-.18,floor+.2,.14,cream,S);belt(m,0,e.len,top-.42,top+.05,.2,0xb7a07f,ENAMEL);
    if(!m.buildingLod)for(let i=1,n=Math.floor(e.len/7);i<n;i++)face(m,e.len*i/n-.03,e.len*i/n+.03,floor+.3,top-.45,0xa08a6c,ENAMEL,.012)
  };
  const side=(m,e,top,level,foot)=>{service(m,e,Math.min(top,floor),level,foot,base);upper(m,e,top)};
  // Openings of the parking level, between brick piers.
  const garage=(m,e,top,level,foot)=>{
    const L=e.len,n=Math.max(1,Math.round(L/6.4)),d=m.buildingLod?0:-.8;
    for(let i=0;i<n;i++){
      const l=L*i/n+.5,r=L*(i+1)/n-.5,g=Math.max(level(l),level(r)),sill=g+1.05,head=Math.min(floor-.7,g+3.3);
      face(m,l-.5,l,foot,floor,...[base[1],base[0]]);face(m,r,r+.5,foot,floor,base[1],base[0]);
      if(head<sill+.5){face(m,l,r,foot,floor,base[1],base[0]);continue}
      face(m,l,r,foot,sill,base[1],base[0]);face(m,l,r,head,floor,base[1],base[0]);
      recess(m,l,r,sill,head,-d,base[1],B);face(m,l,r,sill,head,0x211f1e,0,d)
    }
  };
  // West end: a tall box of milky glass in dark bars, set against the stucco.
  const lantern=(m,e,top,level,foot)=>{
    side(m,e,top,level,foot);
    const c=e.len*.42,W=15,y=floor+.5,h=top-y-.5;
    if(m.buildingLod===2)return m.panel(c,y+h/2,.05,W,h,0xe7ebe8,ENAMEL);
    m.box(c,y+h/2,.5,W,h,1,0xe9eeea,MILK_GLASS);
    for(let i=0;i<=8;i++)m.box(c-W/2+W*i/8,y+h/2,1.02,.07,h,.06,0x3a3e40,ENAMEL);
    for(let j=0;j<=3;j++)m.box(c,y+h*j/3,1.02,W,.07,.06,0x3a3e40,ENAMEL);
    m.box(c,top-.25,.62,W+.7,.36,1.5,0x8d9294,ENAMEL)
  };
  // Middle: brick up to the roof with a ribbon window.
  const ribbon=(m,e,top,level,foot)=>{
    const L=e.len,y=floor+2.3,h=y+2.1,d=m.buildingLod?0:-.18;
    garage(m,e,top,level,foot);
    face(m,0,L,floor,y,base[1],base[0]);face(m,0,L,h,top-.9,base[1],base[0]);
    for(const [l,r] of [[0,1.6],[L-1.6,L]])face(m,l,r,y,h,base[1],base[0]);
    recess(m,1.6,L-1.6,y,h,-d,0xb9bdbe,ENAMEL);
    glazing(m,1.6,L-1.6,y,h,d,Math.round(L/1.7),1,clear,I);
    belt(m,0,L,floor-.18,floor+.2,.14,cream,S);
    face(m,0,L,top-.9,top,stucco[1],stucco[0]);belt(m,0,L,top-.3,top+.05,.22,0x8d9294,ENAMEL)
  };
  // East end: the lobby at the corner, glass below a flat grey canopy.
  const lobby=(m,e,top,level,foot)=>{
    const L=e.len,g=Math.max(level(0),level(L)),near=!m.buildingLod,head=Math.min(floor+.3,g+3.9),d=near?-.3:0;
    face(m,0,L,head,top,stucco[1],stucco[0]);belt(m,0,L,top-.42,top+.05,.2,0xb7a07f,ENAMEL);
    face(m,0,L,foot,g+.12,limestone,S);
    recess(m,0,L,g+.12,head,-d,0x8d9294,ENAMEL);
    const c=L/2,dg=level(c),sides=L>6?[[0,c-1.1],[c+1.1,L]]:[[0,L]];
    for(const [l,r] of sides)glazing(m,l,r,g+.12,head,d,Math.max(1,Math.round((r-l)/1.6)),2,clear,I);
    if(L>6){
      face(m,c-1.1,c+1.1,foot,dg+.02,limestone,S);doors(m,c,dg+.02,d,1,0x8d9294,0xe6ebe6);
      entrance(m,'Target',c,dg,d);glazing(m,c-1.1,c+1.1,dg+2.45,head,d+.01,1,1,clear,I)
    }
    if(m.buildingLod<2)m.box(L/2,head+.16,.85,L+.4,.3,1.9,0x9fa3a4,ENAMEL)
  };
  const wall=draw=>[{wall:base,draw}];
  streetBuilding(m,b,w,lod,{
    zones:[wall(side),wall(lantern),wall(ribbon),wall(lobby),wall((m,e,top,level,foot)=>{garage(m,e,top,level,foot);upper(m,e,top)})],
    pick:e=>e.ring?0:e.index===1?1:e.index===5||e.index===7?2:e.index>8&&e.index<14?3:e.index===3||e.index===14?4:0,
    crown:{type:'none'},roof:0xb5b2ab,
    extra(m,b,plan,lod){
      if(lod===2)return;
      const walls=new Map(plan.walls.filter(e=>!e.ring).map(e=>[e.index,e])),h=b[4];
      const on=(i,draw)=>{const e=walls.get(i);if(e){m.at(e.x,b[3],e.z,e.angle);draw(e.len)}};
      // A square tower over the lobby carries the name.
      on(9,L=>{
        m.box(L-3.6,h-.1,-3.2,7.2,3.8,7.2,0xb7a07f,ENAMEL);
        lettering(m,'TARGET',L-3.6,h+.4,.42,6.2,1.25,0xb3202a);
        lettering(m,'CVS PHARMACY',L*.33,h-3.6,.06,8,.8,0xb3202a)
      });
      on(7,L=>{m.box(L-4,4.1,.1,3.2,.62,.16,0xa8232a,ENAMEL);lettering(m,'PARKING',L-4,4.1,.19,2.6,.34,ivory)})
    }
  })
}
// Two parking ramps of 2006 along Midvale Boulevard: orange brick on the
// columns, concrete bands and a green steel stair at each end.
const ramps={38342990:['NORTH GARAGE',[22,23,24]],107454800:['SOUTH GARAGE',[7,8,9,25,26,27]]};
function ramp(m,b,w,lod){
  const [name,stairs]=ramps[b[0]],n=b[5];
  const stair=(m,e,top,level,foot)=>{
    const L=e.len,g=Math.min(level(0),level(L));
    face(m,0,L,foot,g+.1,limestone,S);
    glazing(m,0,L,g+.1,top,0,Math.max(1,Math.round(L/1.35)),n*2,tower,I);
    if(m.buildingLod===2)return;
    for(let i=0;i<=n;i++)m.box(L/2,g+.1+(top-g-.1)*i/n,.04,L,.2,.1,0x3f6b52,ENAMEL);
    for(const x of [.07,L-.07])m.box(x,(top+g)/2,.05,.14,top-g,.12,0x3f6b52,ENAMEL);
    if(L>5){
      m.box(L/2,Math.min(top-.5,g+3.1),.14,L-.5,.62,.1,0x2f5140,ENAMEL);
      lettering(m,name,L/2,Math.min(top-.5,g+3.1),.2,L-1,.34,ivory)
    }
  };
  streetBuilding(m,b,w,lod,{
    zones:[[{type:'deck',n,wall:[S,0xbdb5a5]}],[{type:'deck',n,wall:[B,0xa9603f]}],[{wall:[S,limestone],draw:stair}]],
    pick:e=>stairs.includes(e.index)?2:e.len<9?1:0,
    crown:{type:'coping',tint:0xa9603f,tile:B,h:.5,d:.1},
    extra(m,b,plan,lod){
      // Brick piers stand in front of the concrete on the long sides.
      if(lod===2)return;
      for(const e of plan.walls)if(!e.ring&&e.len>=9&&!stairs.includes(e.index)&&e.party<1){
        m.at(e.x,b[3],e.z,e.angle);
        for(let i=0,k=Math.round(e.len/9);i<=k;i++){
          const x=Math.min(e.len-.5,Math.max(.5,e.len*i/k)),[X,,Z]=m.point(x,0,.2);
          blade(m,x,1,Math.min(0,w.altitude(X,Z)-b[3])-.4,b[4]+.1,.14,0xa9603f,B)
        }
      }
    }
  })
}
// SpringHill Suites, from one distant photograph: a pale slab with dark
// stripes between the windows. Its low wing is a guess.
function hotel(m,b,w,lod){
  const pale=[P,0xd9d8d2],dark=[P,0x45484b],tall=b[4]>20;
  const rooms={wall:pale,n:10,bays:[bay(3.7,1.8,1.75,.72,{c:2}),bay(3.7,1.8,1.75,.72,{c:2,strip:dark})]};
  streetBuilding(m,b,w,lod,tall?{
    zones:[{h:4.6,wall:[S,0x8e8a82],n:1,bays:[bay(4.4,3.1,2.9,.6,{c:3})],belt:0x45484b,beltTile:ENAMEL},rooms],
    crown:{type:'coping',tint:0x45484b,h:.7,d:.16},
    signs:[{edge:4,x:.5,y:b[4]-1.3,w:13.5,h:1.5,bg:0x45484b,text:'SPRINGHILL SUITES',size:.55}]
  }:{
    zones:[{h:4.2,wall:[S,0x8e8a82],n:1,bays:[bay(4.6,3.2,2.6,.6,{c:3})],belt:0x45484b,beltTile:ENAMEL},{wall:pale,bays:[bay(4.6,2.6,1.6,.7,{c:3})]}],
    crown:{type:'coping',tint:0x45484b,h:.5,d:.14}
  })
}
// The former brew pub south of Heather Crest. The map calls it vacant.
function brewPub(m,b,w,lod){
  const brick=[B,0x6f4b3a];
  streetBuilding(m,b,w,lod,{
    zones:[{wall:brick,n:1,sash:I,sill:cream,lintel:cream,plinth:0x8f8675,bays:[bay(4.6,2.5,2.5,.8,{c:3})]}],
    crown:{type:'coping',tint:cream,tile:S,h:.3,d:.12},
    extra(m,b,plan,lod){
      if(lod===2)return;
      for(const e of plan.walls)if(!e.ring&&e.len>14){
        m.at(e.x,b[3],e.z,e.angle);
        for(const [f,y] of [[.34,.7],[.2,1.3]]){
          const l=e.len/2-Math.min(7,e.len*f),r=e.len-l;
          m.box((l+r)/2,b[4]+y/2,-.2,r-l,y,.4,brick[1],B);belt(m,l-.05,r+.05,b[4]+y-.1,b[4]+y+.08,.06,cream,S,-.44)
        }
        belt(m,0,e.len,b[4]-1.05,b[4]-.8,.06,cream,S)
      }
    }
  })
}
// A low grey row at the corner of Frey Street. Which side each name is on
// is a guess.
function cornerRow(m,b,w,lod){
  const wall=[P,0xa3a5a4],shop=(text,sign)=>[{wall,draw:(m,e,top,level,foot)=>front(m,e,top,level,foot,{text,wall,sign,ink:ivory,canopy:0x3a3d3f})}];
  streetBuilding(m,b,w,lod,{
    zones:[[{wall,n:1,bays:[bay(4.2,2.6,2.5,.5,{c:3})]}],shop('CHASE',0x1d5a8c),shop('LASERAWAY',0x3a3d3f),shop('CAVA',0x2b2a29)],
    pick:e=>({0:1,4:2,2:3}[e.index]??0),crown:{type:'coping',tint:0x55585a,h:.4,d:.14}
  })
}

export const hilldaleModels=new Map([
  ...[37570557,487083430,988226307,988226308,988226310,988226312].map(id=>[id,mall]),
  ...Object.keys(ramps).map(id=>[Number(id),ramp]),
  [119917654,target],[545369207,hotel],[107454783,brewPub],[107456774,cornerRow]
]);
