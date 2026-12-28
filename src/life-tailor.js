import {cross,vec,unit,rgb,shade} from './mesh.js';
import {clamp,TAU,PI} from './geo.js';

// Signed surface codes share one draw with the campus texture array.
export const cloth=-1,denim=-2,knit=-3,nylon=-4,skin=-5,hair=-6,
  lens=-7,leather=-8,metal=-9,rubber=-10,fleece=-11,helmet=-12,eye=-13;
const zip=0x878680,buckle=0x282828;
export const sides=[-1,1];
export function mark(m,tile,fn){
  const start=m.tile.length;fn();
  for(let i=start;i<m.tile.length;i++)if(!m.tile[i])m.tile[i]=tile
}
export function cord(m,pts,r,color,tile=0,n=5){
  for(let i=1;i<pts.length;i++)m.tube(pts[i-1],pts[i],r,r,color,n,tile)
}
// Central differences across displaced rings keep both tailored surfaces and
// small creases smooth. Each ring closes with a duplicate texture seam.
export function surface(m,rows,n,sample,mat,cap=true){
  const start=m.tile.length,verts=[];
  for(let i=0;i<rows;i++){
    const ring=[];
    for(let j=0;j<n;j++)ring.push(sample(i,j/n*TAU,j));
    verts.push(ring)
  }
  for(let i=0;i<rows;i++){
    const before=verts[Math.max(0,i-1)],after=verts[Math.min(rows-1,i+1)];
    const ring=verts[i];
    for(let j=0;j<=n;j++){
      const k=j%n,{p,tint,uv,tile=mat}=ring[k];
      const dy=vec(before[k].p,after[k].p);
      const dx=vec(ring[(k+n-1)%n].p,ring[(k+1)%n].p);
      const normal=unit(cross(dx,dy));
      m.v(p,normal,rgb(tint),uv?.[0]??j/n,uv?.[1]??p[1],tile);
      if(i&&j){
        const v=start+i*(n+1)+j;
        m.idx.push(v-n-2,v-n-1,v,v-n-2,v,v-1)
      }
      if(cap&&j>1&&j<n){
        const v=start+i*(n+1);
        if(!i)m.idx.push(v,v+j,v+j-1);
        if(i===rows-1)m.idx.push(v,v+j-1,v+j)
      }
    }
  }
}
const round=(v,k)=>Math.sign(v)*Math.abs(v)**k;
// Sections are height, width and depth radii, center offset and occlusion.
// A little asymmetry in both ring height and radius models cloth bunching.
function sew(m,sections,n,dye,tile,phase=0,fold=0,power=.91){
  surface(m,sections.length,n,(i,u)=>{
    const [h,w,d,z=0,t=1,alternate]=sections[i];
    const f=i/(sections.length-1);
    const s=Math.sin(u),c=Math.cos(u);
    const bend=phase+u*2.0+6.1*h;
    const crease=.55*Math.sin(53*h+1.35*Math.cos(bend))+.28*Math.sin(91*h+3*u+phase)+.19*Math.sin(33*h-u*3);
    const ripple=fold*Math.min(1,9*f,9-9*f)*(.25*Math.sin(u*6+phase+4*h)+crease);
    const lift=fold*Math.min(1,5*f,5-5*f)*(1.1*Math.cos(bend)+.77*Math.sin(u*3+phase));
    const p=[round(s,power)*(w+ripple),h+lift,z+round(c,power)*(d+.94*ripple)];
    const ao=fold?1+.056*crease+.022*Math.cos(4*u+h*17):1;
    return {p,tint:shade(alternate??dye,t*ao)}
  },tile)
}
// Follow the measured garment with a rounded, padded cross section. The
// width axis turns from the shoulder across the chest and under the arm.
function webbing(m,s,bag,high,{path,buckle:clip}){
  const curve=[];
  for(let i=0;i<path.length;i++){
    const a=path[i],b=path[i+1];
    curve.push(a);
    if(high&&i<7){
      const prev=path[i-1]||a,after=path[i+2];
      curve.push(a.map((v,j)=>(9*(v+b[j])-prev[j]-after[j])*.0625))
    }
  }
  const centers=curve.map(([x,y,z])=>[s*x,y,z]);
  const sections=curve.map(([,,,radius,nx,ny,nz],i)=>{
    const axis=unit(vec(centers[Math.max(0,i-1)],centers[Math.min(curve.length-1,i+1)]));
    const side=unit(cross(axis,[s*nx,ny,nz]));
    const normal=cross(side,axis);
    return {side,normal,radius}
  });
  surface(m,curve.length,high?8:4,(i,u)=>{
    const {side,normal,radius}=sections[i];
    const a=u+(high?0:PI*.25),dx=round(Math.sin(a),.46),dn=round(Math.cos(a),.52);
    const w=radius*dx*(high?1:1.13),h=(radius>.018?.0065:.0038)*dn;
    const p=centers[i].map((v,j)=>v+w*side[j]+h*normal[j]);
    const edge=Math.abs(dx)>.97;
    return {p,tint:shade(bag,(edge?.71:dn>0?1.09:.83)*(radius>.018?1:.79))}
  },nylon);
  // Tip the buckle to lie flush with the curved webbing.
  const [x,y,z]=clip;
  m.at(s*x,y,z,-.239*s);
  m.box(0,0,0,.051,.038,.014,buckle,rubber);
  if(high){
    m.box(0,0,.007,.037,.029,.005,shade(bag,.88),nylon);
    m.box(0,0,.011,.045,.005,.005,0x565956,metal)
  }
  m.at()
}
function straps(m,s,bag,high,fit){
  if(fit)return webbing(m,s,bag,high,fit);
  // Flat, padded canvas follows the tops of the shoulders and then
  // narrows to flexible webbing where it wraps around the waist.
  const path=[
    [.093,.51,-.157,.024],[.109,.581,-.131,.031],[.125,.606,-.07,.031],
    [.132,.608,.005,.031],[.131,.584,.083,.03],[.123,.532,.124,.03],
    [.119,.44,.137,.028],[.123,.347,.127,.024],[.139,.288,.114,.018],
    [.161,.248,.086,.017],[.188,.214,.047,.016],[.195,.192,-.047,.016],
    [.164,.162,-.137,.017],[.126,.132,-.208,.018]
  ];
  const pt=(i,t)=>{
    const [x,y,z,r]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const normal=unit([s*.39,b[2]-a[2],a[1]-b[1]]);
    const bend=Math.max(0,(i-7)/6);
    const v=[s*(x+t*r*(1-bend)),y+t*r*bend,z-(x-.085)*t*.28];
    return {v,normal}
  };
  for(let i=1;i<path.length;i++){
    for(const sign of [-1,1]){
      const a=pt(i-1,sign),b=pt(i,sign),A=pt(i-1,0),B=pt(i,0);
      A.v[2]+=.005;B.v[2]+=.005;
      const shadeAt=i<8?1.09:.74;
      const norm=unit([s*(sign*.36+.2),b.normal[1]*2,b.normal[2]*2]);
      m.quad(a.v,b.v,B.v,A.v,shade(bag,shadeAt*(sign<0?.94:1)),nylon,1,1,0,0,norm);
      if(high)cord(m,[a.v,b.v],.0035,shade(bag,.73),nylon,4)
    }
  }
  const x=.122,y=.395,z=.135;
  m.box(s*x,y,z,.053,.046,.021,buckle,nylon);
  if(high){
    m.box(s*x,y,z+.014,.036,.027,.008,shade(bag,.79),nylon);
    m.box(s*x,y,z+.021,.047,.006,.006,0x535755,nylon)
  }
}
export function backpack(m,bag,high,style,fit){
  const n=high?15:9;
  const trim=shade(bag,.67),lit=shade(bag,1.21);
  const sec=[[.077,.102,.056,-.174,.59],[.099,.142,.081,-.179,.82],[.145,.153,.094,-.185,.95],
    [.231,.154,.098,-.186],[.367,.148,.093,-.186,.99],[.471,.139,.084,-.168,1.08],
    [.516,.114,.073,-.155,1.11],[.541,.072,.054,-.152,1.12],[.546,.041,.043,-.15]];
  sew(m,sec,n,bag,nylon,style,.005,.674);
  sew(m,[[.103,.091,.034,-.257,.65],[.126,.111,.037,-.264,.94],[.178,.12,.042,-.268],
    [.245,.119,.037,-.265],[.279,.106,.037,-.261,1.06],[.294,.064,.029,-.253]],n,lit,nylon,3,.003,.63);
  for(const s of sides)straps(m,s,bag,high,fit);
  if(!high)return;
  for(const s of sides){
    cord(m,[[s*.146,.135,-.206],[s*.156,.287,-.216],[s*.146,.42,-.214],[s*.129,.492,-.2],[s*.087,.537,-.189],[0,.551,-.187]],.006,trim,nylon,4);
    cord(m,[[s*.115,.166,-.295],[s*.113,.248,-.289],[s*.091,.278,-.291],[0,.284,-.295]],.004,trim,nylon,4)
  }
  m.box(0,.392,-.281,.067,.036,.011,0xb69874,leather);
  m.box(0,.393,-.288,.045,.007,.002,0x775042,leather);
  cord(m,[[-.048,.521,-.161],[-.036,.573,-.159],[.036,.573,-.159],[.048,.521,-.161]],.011,trim,nylon,5);
  cord(m,[[.084,.278,-.29],[.077,.262,-.31],[.072,.228,-.314]],.005,zip,metal,4);
  if(style%3){
    m.cyl(-.152,.217,-.181,.04,.161,trim,9,.042,nylon);
    m.cyl(-.152,.328,-.181,.035,.074,0x83928e,10,.029,metal);
    m.cyl(-.152,.376,-.181,.03,.028,0x2a2b2c,9,.03,rubber)
  }
}
function pocket(m,s,coat,high){
  const edge=[[s*.083,.09,.125],[s*.112,.15,.105],[s*.132,.208,.085]];
  cord(m,edge,.008,shade(coat,.7),cloth,4);
  if(high){
    cord(m,edge.map(([x,y,z])=>[x+s*.006,y,z+.002]),.005,shade(coat,1.09),cloth,4);
    m.box(s*.131,.207,.091,.01,.021,.009,zip,metal)
  }
}
// Fit each jacket separately at shoulder, waist and hip. The remaining
// dimensions set the chest depth, back length, sleeve and trouser ease.
// Dressing the rig this way leaves the floor, table and pedal targets fixed.
const fits=[
  [1.051,1.014,1.023,1.039,1.038,1.021,.998],
  [.928,.849,.962,.955,.952,.902,.943],
  [1.064,1.132,1.051,1.096,.987,1.08,1.046],
  [1.078,.984,1.012,1.022,1.029,1.063,1.029],
  [.895,.862,.98,.943,.956,.91,.89],
  [.939,.927,1.032,1.016,1.014,.941,1.007],
  [1.035,.938,.949,.936,1.043,.976,.948],
  [.961,.93,1.052,1.037,.978,.946,.992],
  [1.083,1.092,1.093,1.126,.968,1.091,1.089],
  [1.039,1.056,1.036,1.072,1.041,1.045,.997],
  [.897,.861,.978,.917,.943,.909,.918],
  [.936,.896,.939,.927,1.036,.895,.913],
  [1.061,1.114,1.12,1.109,.989,1.062,1.104],
  [.947,.874,.947,.938,1.042,.904,.961],
  [.982,.959,1.033,.998,1.018,.974,1.021],
  [1.096,1.141,1.071,1.086,1.043,1.113,1.081],
  [.884,.859,.941,.915,.968,.894,.891],
  [.944,.898,1.031,.972,1.02,.943,.969],
  [1.02,.954,.96,.99,1.043,.986,.931],
  [.937,1.006,1.094,1.043,.986,.985,1.035],
  [1.076,.971,1.004,1.049,1.031,1.028,1.011],
  [.941,.892,.954,.931,.988,.93,.937],
  [.927,.879,.983,.944,.947,.894,.924],
  [1.011,1.022,1.049,1.044,.968,1.024,1.02]
];
export const build=style=>fits[style][0];
export const jacketLength=style=>fits[style][4];
export function fitJacket(m,first,style){
  const [shoulders,waist,hips,chest,length]=fits[style];
  for(let i=first*3;i<m.pos.length;i+=3){
    const y=m.pos[i+1],z=m.pos[i+2];
    const low=clamp((.166-y)/.143),high=clamp((y-.19)/.257);
    const breadth=waist+(hips-waist)*low+(shoulders-waist)*high;
    const depth=clamp((y-.073)/.244)*clamp((.632-y)/.102);
    const thickness=1+(chest-1)*depth+(waist-1)*(1-depth)*.56;
    const bend=clamp((y-.227)/.246)*clamp((.642-y)/.19)*clamp(z*11.7);
    m.pos[i]*=breadth;
    m.pos[i+1]*=length;
    m.pos[i+2]=z*thickness+bend*(.009*(.6+Math.cos(style)));
    m.ns[i]/=breadth;m.ns[i+1]/=length;m.ns[i+2]/=thickness
  }
}
export function fitLimb(m,first,style,arm){
  const r=fits[style][arm?5:6];
  for(let i=first*3;i<m.pos.length;i+=3){
    const radius=arm?1+(r-1)*clamp((.31-m.pos[i+1])/.131):r;
    m.pos[i]*=radius;m.pos[i+2]*=radius;
    m.ns[i]/=radius;m.ns[i+2]/=radius
  }
}
// Knitted scarves and folded collars vary the neckline without changing
// the skeleton, so the fabric remains under the chin during a nod.
function neckline(m,coat,style,n,hoodie){
  const scarf=[5,17,21].includes(style);
  const open=[2,10,11,15,22].includes(style);
  if(scarf){
    const yarn=style===17?0x4b3838:style===21?0x9a4852:0x645747;
    sew(m,[[.519,.113,.103,.005,.79],[.541,.133,.119,.006,1.09],
      [.566,.128,.115,.006,.82],[.574,.14,.119,.007,1.034],
      [.597,.133,.121,.01,1.157],[.613,.116,.111,.002,.942],
      [.632,.109,.097,-.005,1.01],[.633,.071,.067,-.002,.673]],n,yarn,knit,style,.007,.84);
    sew(m,[[.281,.042,.009,.137,.83],[.294,.043,.012,.141,1.071],
      [.365,.041,.013,.15,1.057],[.451,.039,.015,.147,1.032],
      [.534,.044,.02,.116,.951],[.593,.037,.016,.108,.806]],n,yarn,knit,style,.006,.74);
  }else if(open){
    const lining=style%2?0x28282a:0xc7bfae;
    sew(m,[[.563,.13,.088,-.006,.78],[.571,.114,.098,-.006,.94],
      [.589,.094,.082,-.002,1.064],[.609,.075,.072,-.002,.96],
      [.609,.062,.06,-.002,.679]],n,lining,knit,style,.002);
    const folds=[[.389,.001,.152,.152],[.423,.017,.153,.152],
      [.464,.036,.154,.15],[.527,.061,.143,.137],[.569,.076,.126,.117],
      [.589,.078,.11,.097],[.604,.072,.091,.076]];
    for(const s of sides){
      const seam=[];
      for(let i=0;i<folds.length;i++){
        const [y,x,z,d]=folds[i];
        const b=[s*x,y,d];
        if(i){
          const [h,,a]=folds[i-1];
          m.quad([0,h,a],seam[i-1],b,[0,y,z],lining,knit,1,1,0,0,[s*.181,.36,1])
        }
        seam.push(b)
      }
      const outside=[s*.119,.548,.117];
      m.tri(seam[2],seam[4],outside,shade(coat,.839),cloth);
      m.quad(outside,seam[4],seam[6],[s*.122,.597,-.016],shade(coat,.968),cloth,1,1,0,0,[s*.36,.49,1]);
      cord(m,seam,.0044,shade(coat,.411),nylon,5)
    }
  }else{
    sew(m,[[.563,.118,.093,-.005,.89],[.586,.112,.102,0,1.07],[.604,.094,.094,.002,.98],
      [.613,.087,.085,-.001,.86],[.611,.064,.064,-.005,.49]],n,shade(coat,.92),hoodie?fleece:knit,4,.005)
  }
  return scarf?.28:open?.393:.609
}
export function jacket(m,coat,bag,style,high,seated=false){
  const n=high?20:12;
  const puff=style%4===0,hoodie=style%4===3||style%5===2;
  const waist=style%3===1?.161:.174;
  const outer=hoodie?fleece:puff?nylon:cloth;
  const yoke=style%6===5?shade(coat,.67):coat;
  const sec=[
    [-.043,.194,.148,-.012,.655],[-.021,.196,.152,-.012,.81],[.006,.193,.15,-.014,.91],
    [.024,.194,.157,-.007,.94],[.052,.195,.151,-.008,.96],[.096,.183,.141,-.007,.89],
    [.117,.181,.146,-.006,1.03],[.158,waist,.131,-.008,.96],[.215,waist+.002,.128,-.007],
    [.263,.172,.131,-.004],[.329,.182,.136,.001,1.02],[.389,.191,.143,.002,1.04],
    [.464,.201,.136,0,.98],[.486,.207,.127,0,.94,yoke],[.527,.211,.125,-.005,1.03,yoke],
    [.556,.189,.116,-.001,1.07,yoke],[.581,.153,.104,.001,1.01,yoke],[.598,.097,.084,-.001,.82,yoke]
  ];
  if(puff){
    for(let i=0;i<5;i++){
      const h=.08+i*.094,r=i<2?.184:.187+.004*i;
      sec.push([h-.013,r,.145,-.004,1],[h,r-.009,.134,-.008,.72],[h+.012,r,.145,-.006,1.03])
    }
    sec.sort((a,b)=>a[0]-b[0]);
    for(let i=sec.length-1;i>0;i--)if(sec[i][0]-sec[i-1][0]<.007)sec.splice(i,1)
  }
  sew(m,sec,n,coat,outer,style,puff?.0052:.0048,.921);
  // A folded hood with a dark lining, a zip placket and slanted pockets.
  sew(m,[[.462,.097,.048,-.128,.64],[.501,.147,.077,-.12,.82],[.566,.163,.087,-.109,.91],
    [.606,.149,.084,-.081],[.622,.115,.067,-.076,1.04],[.625,.096,.058,-.073,.67]],n,coat,outer,style+1,.009);
  const zipEnd=neckline(m,coat,style,n,hoodie);
  if(!hoodie||zipEnd<.6){
    const points=sec.filter(([h])=>h<=zipEnd).map(([h,,d,z])=>[0,h,d+z+.01]);
    cord(m,points,.0055,shade(coat,.46),nylon,4);
    if(high){
      cord(m,points.map(([x,y,z])=>[x+.007,y,z-.002]),.003,shade(coat,1.12),cloth,4);
      const [x,y,z]=points.at(-1);
      cord(m,[[x,y,z],[x,y-.018,z+.004],[x+.005,y-.038,z+.01]],.0042,zip,metal);
    }
    for(const s of sides)pocket(m,s,coat,high)
  }else{
    for(const s of sides){
      const z=s<0?.435:.411;
      cord(m,[[s*.046,.599,.094],[s*.042,.523,.143],[s*.052,z,.157]],.004,0xc6beb0,cloth,5);
      m.cyl(s*.052,z,.157,.005,.025,0x6b675f,5,.005,metal);
      cord(m,[[s*.144,.062,.107],[s*.09,.204,.112],[0,.204,.135]],.004,shade(coat,.79),cloth,4)
    }
  }
  if(style%3===0||style%7===2)m.panel(.074,.424,.146,.042,.041,0xffffff,22);
  if(!seated&&style%7!==0)backpack(m,bag,high,style)
}
export function leg(m,pants,style,side,shin,high){
  const n=high?13:8;
  const sec=shin?[
    [0,.065,.067,0,.9],[.026,.066,.068,0,.81],[.053,.064,.071,.002,1.01],
    [.087,.064,.07,.006,.96],[.143,.064,.072,.009,.97],[.192,.061,.069,.01,1.01],
    [.251,.054,.06,.006,1.02],[.308,.049,.055,.002,1.03],[.342,.051,.058,.001,.93],
    [.367,.048,.054,.001,.84],[.382,.054,.061,.001,1.05],[.403,.052,.059,.002,.89],
    [.423,.055,.061,.002,1.01],[.441,.051,.056,.003,.78],[.45,.05,.055,.003,.79]
  ]:[
    [-.026,.071,.071,0,.55],[.032,.087,.088,.002,.64],[.068,.093,.104,.002,.85],
    [.101,.094,.105,.001,.91],[.157,.09,.097,.002,1.02],[.215,.083,.092,.003,1.04],
    [.276,.078,.087,.001,1.06],[.347,.069,.074,0,1.01],[.382,.068,.072,.001,.95],
    [.403,.067,.071,.001,.82],[.419,.069,.074,0,1.05],[.44,.065,.069,0,.96],[.459,.065,.067,0,.9]
  ];
  if(!high)for(let i=sec.length-2;i>0;i-=3)sec.splice(i,1);
  sew(m,sec,n,pants,denim,style*.43+side,.0047,.952);
  if(high&&shin)sew(m,[[.413,.056,.062,.001,.87],[.423,.057,.063,.001,1.1],[.447,.054,.059,.001,.83]],n,pants,denim,style,.002)
}
export function sleeve(m,coat,style,side,fore,high){
  const n=high?13:8;
  const sec=fore?[
    [0,.061,.063,0,.87],[.018,.058,.064,0,.77],[.041,.064,.067,0,1.06],
    [.063,.059,.063,0,.93],[.104,.063,.064,0,1.01],[.146,.06,.061,0,1.06],
    [.198,.054,.057,0,.92],[.221,.056,.059,0,1.04],[.239,.049,.051,0,.91],
    [.254,.046,.047,0,.78]
  ]:[
    [-.059,.024,.037,0,.9],[-.048,.045,.052,0,1.04],[-.027,.06,.07,0,1.061],
    [-.007,.067,.078,0,1.063],[.017,.071,.081,0,1.056],[.041,.072,.082,0,1.041],
    [.073,.069,.08,0,1.01],[.108,.068,.073],
    [.151,.065,.071],[.192,.062,.069,0,1.03],[.242,.056,.063,0,.94],
    [.263,.063,.069,0,1.02],[.281,.057,.059,0,.82],[.298,.063,.065],[.31,.061,.063,0,.87]
  ];
  const dark=style%6===5?shade(coat,.68):coat;
  if(!fore)for(let i=0;i<4;i++)sec[i][5]=dark;
  if(!high)for(let i=sec.length-2;i>1;i-=4)sec.splice(i,1);
  const fabric=style%4===0?nylon:style%4===3||style%5===2?fleece:cloth;
  sew(m,sec,n,coat,fabric,style+side*1.67,.0034,.932);
  if(fore)sew(m,[[.244,.046,.046,0,.77],[.252,.045,.045],[.277,.042,.042,0,.93],[.283,.041,.041,0,.75]],
      n,shade(coat,.86),knit,0,.0009)
}
export function trainer(m,color,style,high){
  const n=high?16:10;
  const soles=style%3===0?0xbfa482:0xd7d6cd;
  sew(m,[[-.082,.053,.131,.062,.47],[-.076,.059,.142,.066,.88],[-.069,.061,.145,.066,.94]],n,0x434142,rubber,0,0,.739);
  sew(m,[[-.071,.061,.143,.065,.82],[-.065,.062,.145,.066,1.05],[-.046,.061,.144,.065]],n,soles,rubber,0,0,.733);
  sew(m,[[-.048,.061,.144,.065,.78],[-.038,.061,.141,.066,.91],[-.02,.06,.138,.065,1.05],
    [-.004,.056,.124,.053,1.09],[.006,.053,.092,.021],[.021,.054,.075,.006],
    [.039,.051,.061,-.007,.89],[.046,.046,.057,-.008,.72]],n,color,leather,1,.0018,.75);
  if(!high)return;
  const stitch=style%3===1?0x999788:0xf1eee4;
  for(const s of sides){
    cord(m,[[s*.054,-.038,-.035],[s*.059,-.021,.044],[s*.055,.011,.058]],.004,shade(color,1.21),leather,4);
    cord(m,[[s*.053,.008,.06],[s*.053,-.033,.12],[s*.051,-.036,.166]],.004,shade(color,.69),leather,4)
  }
  for(let i=0;i<4;i++){
    const y=.024-i*.0065,z=.069+i*.018;
    cord(m,[[-.028,y,z],[0,y+.004,z+.009],[.028,y-.004,z+.013]],.0037,stitch,cloth,4)
  }
}
