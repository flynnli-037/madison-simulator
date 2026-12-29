// State Street Metro Rapid shelters. Both open onto the carriageway.
// The eastbound canopy is a packed building. The westbound one comes
// from the street survey. Keep the roof, posts and screen in one frame.
export const eastStop=1310765325;
export const eastFrame={x:876.15,z:250.95,a:Math.PI+Math.atan2(.1,7.1)};
export const westFrame={x:717.01,z:238.47,a:.0158};
export const back=-1.57,front=.84,span=3.17;

export function atStop({x,z,a},u,v){
  return [x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
}

export function backScreen(frame){
  return [...atStop(frame,-span,back-.065),...atStop(frame,span,back-.065),
    ...atStop(frame,span,back+.065),...atStop(frame,-span,back+.065)]
}

export function canopy(m,o,lod,w){
  const frame=0x262d30,trim=0x50595a;
  m.at(o.x,o.y,o.z,o.a);
  m.box(0,2.81,-.068,7.04,.36,3.19,frame);
  m.box(0,3.012,-.068,7.11,.063,3.26,trim);
  for(const x of [-span,span])for(const z of [back,front]){
    m.box(x,1.21,z,.132,2.91,.132,frame);
    if(!lod){
      const [X,,Z]=m.point(x,0,z);
      m.box(x,w.altitude(X,Z)-o.y+.018,z,.218,.077,.218,trim,-3);
      m.box(x,2.542,z,.26,.192,.255,trim)
    }
  }
}

export function eastCanopy(m,b,w,lod){
  const {x,z}=eastFrame;
  canopy(m,{...eastFrame,y:w.altitude(x,z)},lod,w);
  m.at()
}

// OSM 425645645 and 1441901390 have the same twelve nodes in a
// different order at 542 State. Keep the named shop as the one exterior.
// Both records still occupy their original places in the offline survey.
export function markShopOverlap(buildings){
  const shell=buildings.find(b=>b[0]===425645645);
  if(!shell)return;
  const shop=buildings.find(b=>b[0]===1441901390);
  if(!shop)return;
  const a=shell[6][0],b=shop[6][0];
  if(a.length!==b.length)return;
  const start=b.findIndex((x,i)=>i%2===0&&x===a[0]&&b[i+1]===a[1]);
  if(start>=0&&a.every((n,i)=>n===b[(start+i)%b.length]))shell.sharedFacade=true
}
