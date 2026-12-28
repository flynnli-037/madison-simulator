import {addTip} from './near-canopy.js';
import {overhang,trailGrowth} from './woodbine.js';
import {grow,through,wound,onWood} from './arbor.js';
import {random,clamp,TAU,PI} from './geo.js';
import {plus,vec,cross,shade} from './mesh.js';

// An open crown is grown around a handful of scaffold limbs. Terminal branches
// and their leaves follow the same paths at both geometric levels of detail.
const up=[0,1,0];
// The three-component basis is evaluated several hundred times on a
// mature tree, including when a new stand streams in during a ride.
function unit(v){
  const x=v[0],y=v[1],z=v[2],k=1/(Math.sqrt(x*x+y*y+z*z)||1);
  return [x*k,y*k,z*k]
}
const lerp=(p,q,t)=>plus(p,vec(p,q),t);
const shifted=(p,a,r,h)=>[p[0]+Math.sin(a)*r,p[1]+h,p[2]+Math.cos(a)*r];

function branch(b,p,q,ra,rb,n=5,tint=0xd6cbb6){
  const d=vec(p,q);
  b.tube(p,q,ra,rb,tint,n,11,Math.hypot(...d)/Math.max(.42,ra*5.26))
}
// Two folded half sprays. The central vein rises out from the tip of an
// actual twig. Off-axis light is interpolated away from the canopy's core.
export function bough(b,start,axis,width,tilt,color,tex,N,fold=.173,tree=false){
  const U=unit(axis);
  const L=unit(cross(U,Math.abs(U[1])>.96?[1,0,0]:up)),A=cross(U,L);
  const c=Math.cos(tilt),s=Math.sin(tilt),r=width*.5;
  const V=[L[0]*c+A[0]*s,L[1]*c+A[1]*s,L[2]*c+A[2]*s];
  const F=cross(V,U),R=[V[0]*r,V[1]*r,V[2]*r],t=plus(start,axis);
  const back=plus(start,F,-fold*width);
  const tip=plus(t,F,-fold*width);
  const lo=plus(back,R,-1),hi=plus(back,R),a=plus(tip,R,-1),z=plus(tip,R);
  if(!tree||tex<60.5||tex>69.5){
    b.quad(lo,start,t,a,color,tex,.5,1,0,0,unit(plus(N,V,-.25)));
    b.quad(start,hi,z,t,color,tex,.5,1,.5,0,unit(plus(N,V,.25)));
    return
  }
  // Array layers still round to the original photographs. Bit 1/32
  // distinguishes a tree from a matching low shrub. 1/16 marks partial
  // leaf fall, and 1/4 marks a replacement by a near three-dimensional shoot.
  tex+=.03125;
  // Light follows a rounded volume. The twig axis stays put, while the
  // outermost foliage twists and bends under the weight of the blades.
  // Index 1 (insertion), 2 (leader) and the span from 0 to 5 define the
  // frame for the matching three-dimensional shoot at close range.
  const twist=V[1]*.123+U[0]*.097;
  for(let i=0;i<3;i++){
    const curl=F[i]*width*twist+axis[i]*twist*.46;
    a[i]+=R[i]*.15+curl;
    z[i]-=R[i]*.15+curl
  }
  a[1]-=width*.043;z[1]-=width*.043;
  const L0=unit(plus(N,V,-.522)),R0=unit(plus(N,V,.522));
  const L1=unit(plus(L0,U,.324)),R1=unit(plus(R0,U,.324));
  const n=unit(plus(N,U,.491)),k=b.tile.length;
  b.v(lo,L0,color,0,0,tex);b.v(start,N,color,.5,0,tex);
  b.v(t,n,color,.5,1,tex);b.v(a,L1,color,0,1,tex);
  b.v(start,N,color,.5,0,tex);b.v(hi,R0,color,1,0,tex);
  b.v(z,R1,color,1,1,tex);b.v(t,n,color,.5,1,tex);
  b.idx.push(k,k+1,k+2,k,k+2,k+3,k+4,k+5,k+6,k+4,k+6,k+7)
}

function shoot(b,start,axis,width,tilt,color,tex,N,fold){
  bough(b,start,axis,width,tilt,color,tex,N,fold,true)
}

// Older lower limbs develop short shoots where the canopy opens up.
// Use an independent seed to preserve the crown layout as levels change.
function spurGrowth(limb,wood,foliage,R,angle,tone,species,seed,heavy){
  const r=random(seed);
  const start=.545+r()*.789;
  const span=heavy?3:1;
  const axis=angle+(r()<.5?-1:1)*(.893+r()*.926);
  for(let j=0;j<span;j++){
    const o=onWood(limb,start+j*.59,2);
    const a=axis+j*2.49+.674*r(),ext=.524+r()*.991;
    const m=shifted(o,a+.239,ext*.413,.131+ext*.263);
    const p=shifted(m,a-.17,ext*.587,ext*(r()-.284)*.87);
    const thick=Math.max(heavy?.019:.036,R*(.136+r()*.104));
    grow(wood,[o,m,p],[thick,thick*.738,heavy?.011:.016],seed+j,4,1);
    if(!heavy){
      // On open-grown trees a fork reaches for the light halfway down
      // the lower lateral. Avoid a long exposed stick with all of its
      // leaves crowded at the very end.
      const bud=random(seed+17059),b=a+(bud()>.5?1:-1)*(.846+bud());
      const mid=shifted(m,b-.185,.153+.123*bud(),.089+.184*bud());
      const end=shifted(mid,b+.251,.224+.168*bud(),.168*(bud()-.489));
      grow(wood,[m,mid,end],[.016,.0098,.0048],seed+3,3,1);
      for(let s=0;s<2;s++){
        const phi=b+(s===0?-.32:1.08),len=.646+.227*bud();
        const ax=unit([Math.sin(phi),bud()-.328,Math.cos(phi)]);
        const tile=(s===0?61:61.0625)+3*species+Math.floor(3*bud());
        shoot(foliage,s===0?end:mid,ax.map(v=>v*len),len*.856,(s?-.656:.652)+bud()-.43,
          tone,tile,unit(plus(ax,up,.58)),.163)
      }
    }
    for(let k=0;k<3;k++){
      const b=a+(k-1)*1.31+r()*.492;
      const q=shifted(p,b,.218+r()*.59,(r()-.32)*.774);
      const twig=random(seed+317*j+73*k);
      const bend=shifted(lerp(p,q,.45),b+1.54,.17*(twig()-.51),.081*(twig()-.654));
      grow(wood,[p,bend,q],[.012,.0074,.00291],seed+k,3,1);
      if(r()<.127)continue;
      const n=unit([Math.sin(b),.314+r()*.394,Math.cos(b)]);
      const width=.624+.47*r(),leaf=shade(tone,.622+.34*r());
      const dir=unit([n[0],r()-.283,n[2]]).map(v=>v*width);
      shoot(foliage,q,dir,width*.868,(r()-.5)*3.099,leaf,61+3*species+Math.floor(3*r()),n,.156);
      if(k!==1){
        const pivot=lerp(p,bend,.763);
        const s=shifted(pivot,b+.939,.313+r()*.279,r()*.39);
        grow(wood,[pivot,s],[.008,.003],seed+k*16,3,1);
        const delta=unit([n[2],r()-.55,-n[0]]).map(v=>v*width*.96);
        shoot(foliage,s,delta,width*.807,r()*2.98,leaf,61.0625+3*species+Math.floor(3*r()),n,.137);
        if(!heavy&&twig()<.73){
          const len=.363+.372*twig();
          const ax=unit([-n[2],twig()-.54,n[0]]).map(v=>v*len);
          shoot(foliage,bend,ax,len*.869,twig()*2.86,tone,61.0625+species*3+Math.floor(3*twig()),n,.17)
        }
      }
    }
  }
}

export function hardwood(t,ground,lod,trunk,crown,traits,tips,world,layered=false){
  const [x,z,H]=t,{wide,s,species}=traits;
  const rng=random(s),tint=random(s+5149),small=random(s+9866),near=lod===0;
  const sway=rng()*TAU,lean=H*(rng()-.51)*.131;
  const Y=ground,h=H*(.946+.123*rng()),W=wide*(.947+.18*rng());
  const clipped=x>28&&x<56&&z>=10&&z<64;
  const taper=H*(.014+.008*rng()),split=h*(.18+.142*rng());
  const groundPt=[x,Y,z],fork=shifted(groundPt,sway,lean*.58,split);
  const head=shifted(fork,sway+.44,lean*.59,h*.354);
  const foot=shifted(groundPt,sway+1.7,lean*.134,h*.065);
  const belly=shifted(groundPt,sway+.33,lean*.38,split*.6);
  const column=shifted(groundPt,sway,lean*.64,h*.469);
  const bark=0xd3cbc2,skin=H<5.32?11:species===2||s%5===2?11.2:11.1;
  const path=[[x,Y-.49,z],groundPt,lerp(groundPt,foot,.39),foot,belly,fork,column,head];
  const trail=trailGrowth(t,path,world,s);
  let trunkShape;
  if(near){
    trunkShape=grow(trunk,path,[1.72,1.447,1.168,1.063,1.022,.913,.678,.247].map(v=>v*taper),s,H>=11?24:17,2,true,skin);
    // Buttress roots and the ridges of an old trunk.
    for(let j=0;j<8;j++){
      const a=j*.7854+small()*.489,sz=.7+small()*.79;
      const start=shifted(groundPt,a,taper*2.87*sz,-.28);
      const bend=shifted(groundPt,a-.18,taper*1.42,.14*sz);
      start[1]=Math.min(Y-.21,world.altitude(start[0],start[2])-.174);
      bend[1]=Math.min(bend[1],world.altitude(bend[0],bend[2])+.126*sz);
      const end=shifted(foot,a,taper*.739,taper*small());
      grow(trunk,[start,bend,end],[taper*.071,taper*.476,taper*.252],s+j*5.77,6,2,false,skin)
    }
    for(let i=0;i<(s%3);i++){
      const angle=i*2.4+s;
      const p=shifted(lerp(belly,fork,small()),angle,taper*.62,.1);
      const q=shifted(p,angle,taper*.481,taper*.24);
      wound(trunk,p,q,taper*(.212+.077*Math.sin(angle)),angle,skin)
    }
  }else{
    branch(trunk,[x,Y-.52,z],fork,taper*1.345,taper*.844,7,bark);
    branch(trunk,fork,head,taper*.869,taper*.287,6,bark)
  }
  overhang(t,path,taper,skin,trunk,crown,traits,trail,near,shoot,trunkShape);
  const primary=species===0?[1.054,.855+tint()*.325,.77+tint()*.314]:
    species===1?[1.165,.957+tint()*.361,.869+tint()*.263]:[.987+tint()*.19,1.055+tint()*.19,.946];
  const highCrown=clamp(7/h)*.138;
  const boughs=7;
  for(let i=0;i<boughs;i++){
    const f=(i+rng()*.64)/(boughs-.58),a=sway+i*2.399+(rng()-.5)*.59;
    const outward=i===boughs-1?.19:(.72+.229*rng())*(1.-f*f*.48);
    const crownH=(.459+highCrown+f*(.393-highCrown)+(rng()-.48)*.13)*h;
    const attach=clamp(f**.82*.95);
    const anchor=near?through(path,5.+2.*attach):lerp(fork,head,attach);
    const meet=shifted(head,a,outward*W+.012,-(head[1]-Y)+crownH);
    const elbow=shifted(lerp(anchor,meet,.46),a+(rng()-.5)*2.26,W*(rng()-.39)*.37,h*(rng()-.324)*.08);
    const R=taper*(.445+.17*rng())*(1.-.53*f);
    let limb;
    if(near){
      const step=shifted(lerp(anchor,elbow,.418),a+.97,W*(.026+.019*Math.sin(s+i)),h*.018);
      const bend=shifted(lerp(elbow,meet,.572),a-1.75,-.036*W,h*(.01+.016*Math.cos(s+2.1*i)));
      limb=[anchor,step,elbow,bend,meet];
      grow(trunk,limb,[1.285,.936,.746,.494,.178].map(r=>r*R),s+i*1.37,8,2,false,skin,{trunk:trunkShape,at:5.+2.*attach});
      if(h>9.6&&i<(trail?4:2)&&W>2.78)
        spurGrowth(limb,trunk,crown,R,a,primary,species,s+i*491+21861,!!trail);
    }else{
      branch(trunk,anchor,elbow,R,R*.691,5);
      branch(trunk,elbow,meet,R*.73,.019,4)
    }
    const count=4+(i%2);
    for(let j=0;j<count;j++){
      const b=a+j*2.399+.53*rng();
      const part=clamp((j+rng())/count);
      const from=near?onWood(limb,2.+part*2.,2):lerp(elbow,meet,part);
      const off=(.124+.354*rng())*W;
      const tip=shifted(lerp(elbow,meet,.689+.365*rng()),b,off,h*(rng()-.416)*.29);
      tip[1]=Math.max(Y+Math.min(3.42,h*.48),tip[1]);
      const knuckle=shifted(lerp(from,tip,.481),b+1.42,(rng()-.54)*W*.176,(rng()-.5)*h*.123);
      const spur=[from,knuckle,tip];
      if(near){
        const previous=part>.792?onWood(limb,1.751+part*2.,2):null;
        const high=Math.min(from[1],tip[1])-Y>12.2;
        const wood=[R*(.56-.219*part),R*(.321-.067*part),clamp(.093*R,.008,.017)];
        grow(trunk,spur,wood,s+3*i+j,5,2,false,skin,{previous,high})
      }
      else branch(trunk,from,tip,R*.36,.013,3);
      const lateral=near?onWood(spur,1.89,2):tip;
      for(let k=0;k<3;k++){
        const d=b+k*2.399+.41*rng();
        const p=shifted(tip,d,(k===0?.031:.157+rng()*.202)*W,(rng()-.53)*h*.174);
        p[1]=clamp(p[1],Y+Math.min(3.,h*.451),Y+.918*h);
        const normal=unit([p[0]-head[0],(p[1]-Y-.643*h)*1.52,p[2]-head[2]]);
        const shadeScale=clamp(.971+.136*normal[1]+(rng()-.454)*.213,.74,1.18);
        // Alternate buds along real branch segments instead of fanning
        // four identical sprays from one point. At medium range the first
        // shoot grows from the last visible stem and supports the next.
        const base=k===0?tip:lateral;
        const joint=!near?tip:k===0?lerp(tip,p,.5):shifted(lerp(base,p,.534),d+1.4,W*.024,h*.009);
        if(near){
          const bud=s+131*i+11*j+k;
          // Keep a fork thinner than the wood supporting it, including
          // the short branches on the sheltered side of a young tree.
          const heel=Math.min(.018,(k?.117:.102)*R);
          const high=Math.min(base[1],p[1])-Y>12.2;
          const origin={high,parent:!high&&heel>.0147?vec(lateral,tip):null};
          if(k===0)grow(trunk,[tip,p],[heel,.004],bud,3,1,false,11,origin);
          else grow(trunk,[base,joint,p],[heel,.681*heel,.003],bud,3,1,false,11,origin)
        }
        const season=random(s+37*i+632*j+881*k+74517);
        const age=season(),lower=1.-f,tipDir=unit(vec(joint,p));
        const sprays=near?(clipped?3:4):2;
        const ext=Math.min(W,near?5.4:6.49);
        let stem;
        for(let u=0;u<sprays;u++){
          const at=u===0?1:u===1?.683+.201*season():u===2?.38+.232*season():.123+.21*season();
          let contact=u===0?tip:stem;
          if(near)contact=u===0?p:at<.5?lerp(base,joint,at*2):lerp(joint,p,at*2-1);
          const ang=d+u*2.3996+small()*.718;
          // The medium branch represents two neighbouring sprays. Limit
          // blade enlargement on tall trees so changing LOD preserves
          // the gaps and silhouette of the irregular outer canopy.
          const w=near?Math.min(1.89,.37+ext*(.151+small()*.132)):
            Math.min(2.573,.294+ext*(.273+small()*.154));
          const vertical=.412+(small()-.61)*1.87+normal[1]*.395;
          const length=w*(u===0?1.04+.216*season():(near?.828:.776)+.295*season());
          const out=[Math.cos(ang)+.681*normal[0]+.132,vertical-lower*.207,Math.sin(ang)+.687*normal[2]];
          const follow=u===0?(near?.859:k===0?.683:1.39):(near?.19:.712);
          const axis=unit(plus(out,tipDir,follow)).map(v=>v*length);
          if(trail)axis[1]=Math.max(trail.y+2.962+.369*w-contact[1],axis[1]);
          if(!near&&u===0)stem=plus(contact,axis,.329+.287*season());
          const col=primary.map((v,index)=>v*shadeScale*(index===1?.903+small()*.217:.918+small()*.139));
          // Ripeness is correlated among neighbours on a single spur.
          // A sheltered underside often stays green into the first frost.
          if(species===0&&age<.224){col[0]*=.768;col[1]*=1.169}
          else if(species===1&&age>.779){col[1]*=1.354;col[2]*=.931}
          else if(species===2&&age>.818){col[0]*=1.259;col[1]*=1.066}
          const which=Math.floor(small()*3);
          const sparse=season()<(near?.327:.231)+(age>.758?.133:0);
          const tile=61+3*species+which+(sparse?.0625:0);
          const theta=(small()-.5)*PI;
          const broad=unit(plus(normal,unit(axis),.331));
          const span=w*((near?.786:.735)+small()*.381);
          // Recover individual leaves on the closest sprays. One index
          // references the stored fold, root and span of the two quads.
          // Only enrolled sprays carry the 1/4 marker.
          const paired=layered&&near&&contact[1]-Y<12.2;
          if(paired)tips.push({offset:crown.tile.length,root:contact,shade:col,variant:3+which});
          shoot(crown,contact,axis,span,theta,col,paired?tile+.25:tile,broad,.096+small()*.129);
          // Real branches spread and bend downwards through the lower
          // hemisphere. Each terminus hosts an additional leaf-bearing twig.
          if(near&&u<(p[1]-Y<h*.647?2:1)&&p[1]-Y<Math.min(h*.893,14.2)){
            const angle=ang+1.12+small()*.72;
            const length=clamp(w*(.917+.354*small()),.85,1.727);
            const vertical=Math.max(-.59,(small()-.671)*1.22+.39*normal[1]);
            const tipAxis=unit([Math.cos(angle)+normal[0],vertical,Math.sin(angle)+normal[2]]).map(c=>c*length);
            const clearance=trail?trail.y+3.21:Y+2.09;
            if(contact[1]+tipAxis[1]<clearance)tipAxis[1]=clearance-contact[1];
            addTip(tips,contact,tipAxis,length*(.841+.226*small()),theta+.732,shade(col,1.061),which)
          }
        }
      }
    }
  }
}
