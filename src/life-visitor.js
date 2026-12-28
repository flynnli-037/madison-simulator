import * as T from 'three';
import {clamp} from './geo.js';
import {build,jacketLength} from './life-tailor.js';
import {visitorMaterial} from './life-visitor-material.js';

// The asset's right arm is on the negative X side in the exported frame.
// The procedural solver uses an older convention named for the side seen
// by a viewer facing the character. Keep its routes and hand targets.
const V=T.Vector3,M=T.Matrix4;
const cast=[
  'm06','f14','m04','f09','f14','m20','f07','m11',
  'm06','m04','m17','m09','m20','f09','m09','f07',
  'm07','f05','m17','f04','m11','m16','f09','m07'
];
// Keep the person seated by the lower pier distinct from the recurring
// walker who passes directly beside their chair with the same style.
// Opposing walkers meet at different points on the shore loop. Keep
// lookalikes from passing one another next to the Terrace tables. Slots
// are fixed for each trip so a visitor remains recognizable after a turn.
const shoreline=[
  'f09','f05','f09','f05','m11','m06','m11','m07','m06','m07','m20','m16','m20'
];
const guests={3:'f04',6:'f07',10:'m17',12:'m20',14:'m09',17:'f05'};
// These hairstyles fit under the foam liner without intersecting it.
const regular={width:.966,height:-.016,depth:.98,ear:.089,chin:-.03};
const helmets={m07:regular,m11:regular,m16:regular,m20:regular,
  f09:{width:.932,height:-.025,depth:.96,ear:.081,chin:-.029}};
const dyes={
  0:[.81,.87,.91],2:[.84,1.16,1.13],5:[1.27,.967,.89],
  11:[.871,1.15,1.34],13:[1.18,.96,.84],15:[.81,1.07,1.23],
  16:[1.15,.973,.916],18:[1.11,.883,.776],19:[.716,.828,.901],
  20:[1.32,1.006,.932]
};
export function visitorFor(light,agent){
  const id=(agent.seated&&guests[agent.style])||shoreline[agent.shoreSlot]||cast[agent.style];
  return light.visitors?.get(id)
}

// Bind space to solver space for a limb. The solver's second column points
// from the proximal joint to the distal joint. Its length is already the
// ratio of the measured reach to the nominal reach for this phase of gait.
const Y=new V(0,1,0);
function link(a,b,length,width,roll){
  const axis=b.clone().sub(a),span=axis.length();
  axis.normalize();
  const z=roll??new V(0,-axis.z,axis.y),x=new V().crossVectors(axis,z).normalize();
  z.crossVectors(x,axis).normalize();
  const inverse=new M().makeBasis(x,axis,z).setPosition(a).invert();
  return inverse.premultiply(new M().makeScale(width,length/span,width))
}

const lasts=new WeakMap();
function shoe(asset,joint,foot,toe){
  // Fit the actual sole of each style to the heel/toe roll used by the
  // gait solver. Exported boots, sneakers and flats have different lasts.
  let feet=lasts.get(asset);
  if(!feet)lasts.set(asset,feet={});
  if(feet[joint])return feet[joint];
  const {position,jointIds}=asset.geometry.attributes;
  const forward=toe.clone().sub(foot);forward.y=0;forward.normalize();
  const across=new V().crossVectors(Y,forward);
  const frame=new M().makeBasis(across,Y,forward).invert();
  const point=new V(),box=new T.Box3(),sole=[];
  for(let i=0;i<position.count;i++){
    if(jointIds.getX(i)===joint&&position.getY(i)<.052){
      sole.push(i);
      box.expandByPoint(point.fromBufferAttribute(position,i).applyMatrix4(frame))
    }
  }
  const c=box.getCenter(new V()),k=.262/(box.max.z-box.min.z);
  frame.premultiply(new M().makeScale(.978,.945,k))
    .setPosition(-.978*c.x,-.082-.945*box.min.y,.062-k*c.z);
  // A rounded toe rises sooner than the rectangular contact assumed by
  // the stride solver. Tabulate that offset in metres by pitch so even a
  // lifted heel keeps its toe on the path. Shared by all users of a shoe.
  const profile=new Float32Array(41).fill(Infinity);
  for(const i of sole){
    point.fromBufferAttribute(position,i).applyMatrix4(frame);
    for(let j=0;j<profile.length;j++){
      const a=(j-20)*.05,z=a<0?-.069:.193;
      const h=Math.cos(a)*(point.y+.082)-Math.sin(a)*(point.z-z);
      profile[j]=Math.min(profile[j],h)
    }
  }
  return feet[joint]={frame,profile,foot}
}

// A padded strap lies against the jacket instead of following a fixed
// torso outline. Measure the garment once per size, from the centre of
// the chest over the shoulder and around the side under the arm.
const fitted=new WeakMap();
function harness(asset,style,inverse){
  let cache=fitted.get(asset);
  if(!cache)fitted.set(asset,cache=new Map());
  if(cache.has(style))return cache.get(style);
  const {position,region}=asset.geometry.attributes;
  const index=asset.geometry.index.array;
  const positions=new Array(position.count),surface=[];
  for(let i=0;i<position.count;i++){
    if(region.getX(i)>.5)continue;
    // Only a strip of the coat can cross a strap. Reject the feet,
    // trousers and sleeves before transforming individual vertices.
    const x=position.getX(i),y=position.getY(i);
    if(x<-.08||x>.35||y<.78||y>1.67)continue;
    const p=new V(x,y,position.getZ(i)).applyMatrix4(inverse);
    if(p.x>-.062&&p.x<.31&&p.y>.04&&p.y<.78)positions[i]=p
  }
  for(let k=0;k<index.length;k+=3){
    const a=positions[index[k]],b=positions[index[k+1]],c=positions[index[k+2]];
    if(a&&b&&c)surface.push({a,b,c,
      x0:Math.min(a.x,b.x,c.x),x1:Math.max(a.x,b.x,c.x),
      y0:Math.min(a.y,b.y,c.y),y1:Math.max(a.y,b.y,c.y)})
  }
  const ray=new T.Ray(),hit=new V(),path=[];
  const place=(a,b,c,x,y,z,r,min)=>{
    ray.origin.set(a,b,c);ray.direction.set(x,y,z).normalize();
    let d=min;
    for(const tri of surface){
      // Each probe lies either on a shoulder's X plane or on the waist's
      // Y plane. A cheap interval test removes nearly all triangles.
      if(x===0?a<tri.x0||a>tri.x1:b<tri.y0||b>tri.y1)continue;
      if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))
        d=Math.max(d,hit.distanceTo(ray.origin))
    }
    const p=ray.at(d+.011,hit);
    path.push([p.x,p.y,p.z,r,x||.257,y,z]);
  };
  const narrow=asset.id[0]==='f',mid=narrow?.314:.35,depth=narrow?-.049:-.017;
  for(const [x,angle,r] of [[.106,-.815,.02],[.109,-.485,.025],[.112,-.187,.026],[.117,.097,.026],
    [.117,.363,.025],[.111,.638,.025],[.108,1.098,.024],[.116,1.58,.021]])
    place(x,mid,depth,0,Math.cos(angle),Math.sin(angle),r,.117);
  for(const [y,angle] of [[.27,.517],[.24,.864],[.211,1.39],[.188,1.954],[.164,2.492],[.138,2.968]])
    place(.072,y,-.013,Math.sin(angle),0,Math.cos(angle),.014,.061);
  path[0][2]=Math.min(-.147,path[0][2]);path[13][2]=-.148;
  const low=path[7],high=path[6];
  const buckle=[(low[0]+high[0])*.5,(low[1]+high[1])*.5,(low[2]+high[2])*.5+.006];
  const fit={path,buckle};
  cache.set(style,fit);return fit
}

// Seat compression and relaxed arm supports at the actual Terrace tables.
// Each arm is [wrist clearance, elbow swivel, finger slope, setback]. A
// thick sweatshirt needs more clearance than a bare forearm. Setbacks keep
// the inside elbow on the near side of the round edge as the torso leans.
const seating={
  f04:{lift:.011,arms:[[.187,.25,-.107],[.043,.41,.039]]},
  f05:{lift:.003,arms:[[.044,.37,.021],[.043,.388,.029]]},
  f07:{lift:0,arms:[[.043,.366,.039],[.043,.41,.039]]},
  m09:{lift:0,arms:[[.047,.358,.024],[.059,.331,-.074,.064]]},
  m17:{lift:0,arms:[[.063,.72,0],[.065,.701,-.134,.034]]},
  m20:{lift:-.01,arms:[[.049,.302,-.002],[.049,.37,-.002]]}
};

const p=new V(),aim=new V(),z=new V(),x=new V(),origin=new V();
const roll=new M(),hand=new M(),shin=new M();
function plantFoot(solver,index,bind,pose,sole,slope){
  const {frame,profile,foot}=sole;
  const ankle=pose[index];
  ankle.multiplyMatrices(solver[index],frame);
  if(slope!==null){
    const m=solver[index].elements;
    const f=clamp(20+20*(Math.atan2(m[6],m[5])+slope),0,39.999);
    const i=Math.floor(f);
    ankle.elements[13]-=profile[i]+(f-i)*(profile[i+1]-profile[i])
  }
  // Each boot has a different sole thickness. Finish the shin at the
  // corresponding exported ankle rather than stretching the sock seam.
  origin.setFromMatrixPosition(solver[index-1]);
  aim.copy(foot).applyMatrix4(ankle).sub(origin);
  z.set(0,-aim.z,aim.y).normalize();x.crossVectors(aim,z).normalize();
  shin.makeBasis(x,aim.multiplyScalar(1/.447),z).setPosition(origin);
  pose[index-1].multiplyMatrices(shin,bind[index-1])
}
function placeHand(actor,key,side,fore,out,inverse){
  const m=actor.matrices;
  p.set(0,.279,0).applyMatrix4(fore);
  if(side<0&&actor.visitor.cup){
    // Keep a paper cup upright as the elbow moves. Set the cup axis
    // from the measured radius of the grip, level with the knuckles.
    hand.makeRotationY(actor.seated?.163:.235).multiply(roll.makeRotationX(Math.PI/2)).setPosition(p);
    const center=actor.visitor.cup;
    if(actor.seated)center.set(.073,.039,0);
    else center.set(.069,.045,0);
    center.applyMatrix4(hand);
    m.pedal.identity().setPosition(center)
  }else if(actor.wave&&side>0){
    // The waving wrist follows the raised forearm, including the turn
    // into the gesture while the other hand stays on the handlebar.
    hand.copy(fore).multiply(roll.makeRotationY(actor.wave*.53))
  }else if(actor.ride){
    // The grip sweeps back 43 mm over its 125 mm span. Align the
    // knuckles along its axis and curl the fingers down over the bar.
    z.set(side*.125,0,-.043).normalize();
    aim.set(side*.043,-.012,.125).normalize();
    x.crossVectors(aim,z).normalize();
    hand.makeBasis(x,aim,z).premultiply(m.steer)
  }else if(actor.seated){
    // Lay the palm on the table, independently of the elbow angle.
    const gesture=side>0?actor.manner.gesture:0;
    const support=actor.visitor.seating?.arms[side<0?0:1];
    aim.setFromMatrixColumn(fore,1);
    aim.y=support?support[2]+.071*gesture:clamp(aim.y,-.093,.13);
    aim.normalize();
    z.set(0,-aim.z,aim.y).normalize();x.crossVectors(aim,z).normalize();
    hand.makeBasis(x,aim,z).multiply(roll.makeRotationY(side*(1.37-.98*gesture)));
  }else hand.copy(m[key]);
  out.multiplyMatrices(hand.setPosition(p),inverse)
}

export class Visitor{
  constructor(asset,actor){
    this.asset=asset;
    if(actor.ride||actor.recumbent)this.helmet=helmets[asset.id];
    if(actor.seated)this.seating=seating[asset.id];
    if(actor.coffee&&(!actor.seated||asset.id==='m17'))this.cup=new V();
    const {style}=actor;
    const inv=this.bind=[],pose=this.pose=Array.from({length:15},()=>new M());
    const read=name=>new V(...asset.joints[name]);
    const pelvis=read('Pelvis'),neck=read('Head');
    const length=clamp(.632/(neck.y-pelvis.y),.939,1.054)*(.72+.28*jacketLength(style));
    const breadth=clamp(.19/read('L UpperArm').x,.934,1.095)*(.65+.35*build(style));
    const scale=new V(breadth,length,.989);
    inv[0]=new M().makeScale(breadth,.971,.989).setPosition(pelvis.clone().multiplyScalar(-.971));
    inv[1]=new M().makeScale(...scale.toArray()).setPosition(pelvis.clone().multiply(scale).negate());
    inv[2]=new M().makeTranslation(-neck.x,-neck.y,-neck.z);
    this.head=neck.clone().sub(pelvis).multiply(scale);
    this.shoulder=[];
    this.soles=[];
    for(let i=0;i<2;i++){
      const j=i*5+3,get=name=>read((i?'L ':'R ')+name);
      const hip=get('Thigh'),knee=get('Calf'),foot=get('Foot');
      const shoulder=get('UpperArm'),elbow=get('Forearm'),wrist=get('Hand');
      this.shoulder.push(shoulder.clone().sub(pelvis).multiply(scale));
      inv[j]=link(hip,knee,.459,1);
      inv[j+1]=link(knee,foot,.447,.991);
      const sole=shoe(asset,j+2,foot,get('Toe0'));
      this.soles.push(sole);inv[j+2]=sole.frame;
      inv[j+3]=link(shoulder,elbow,.31,1);
      inv[j+4]=link(elbow,wrist,.279,.981);
      inv[13+i]=link(wrist,get('Finger2'),.084,.923,get('Finger4').sub(get('Finger1')));
    }
    this.pack=!actor.idle&&!!(actor.walk?.grip||style%7&&![3,7,11,13,16,22].includes(style));
    if(this.pack)this.fit=harness(asset,style,inv[1]);
    this.shader=visitorMaterial(asset,pose,actor,dyes[style]||[1,1,1],this)
  }
  update(actor,grade=0){
    const m=actor.matrices,b=this.bind,o=this.pose;
    const left=m.lthigh.elements,right=m.rthigh.elements;
    const yaw=-.43*Math.atan2(right[14]-left[14],right[12]-left[12]);
    const shift=Math.atan2(right[13]-left[13],right[12]-left[12]);
    o[0].makeRotationFromEuler(actor.euler.set(actor.seated?.102:actor.ride?.211:actor.recumbent?-.332:actor.paddling?.108:.024,yaw,shift,'YXZ'))
      .setPosition(origin.setFromMatrixPosition(m.body)).multiply(b[0]);
    o[1].multiplyMatrices(m.body,b[1]);o[2].multiplyMatrices(m.head,b[2]);
    const links=actor.u.pose.value;
    const slope=actor.walk?Math.atan(grade):null;
    for(let i=0;i<2;i++){
      const j=3+5*i;
      o[j].multiplyMatrices(links[j],b[j]);
      plantFoot(links,j+2,b,o,this.soles[i],slope);
      o[j+3].multiplyMatrices(links[j+3],b[j+3]);
      o[j+4].multiplyMatrices(links[j+4],b[j+4])
    }
    placeHand(actor,'front',-1,m.lfore,o[13],b[13]);
    placeHand(actor,'rear',1,m.rfore,o[14],b[14]);
  }
}
