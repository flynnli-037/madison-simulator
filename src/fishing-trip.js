// Simulated casting positions on the same water grid used for paddling.
// Each pin names the regular campus stop shown if the player changes mode.
export const fishingStops=[
  {id:'pier',pin:'mendota',name:'Goodspeed Family Pier',short:'Goodspeed Pier',
    mode:'walk',icon:'Anchor',x:145.38,z:-35.6,yaw:245,pitch:-7,
    detail:'On foot · At the end of the wooden pier',
    lure:'spoon',event:'strike',goal:'Get a bite',earned:'Bite on the spoon',
    tip:'Pull the spoon for two seconds. Pause and let it flutter until a fish bites.'},
  {id:'willow',pin:'lakeshore',name:'Willow Creek Delta',short:'Willow Creek',
    mode:'kayak',icon:'Kayak',x:-1750,z:-247,yaw:175,pitch:-6,
    detail:'Kayak · Shallows near the creek mouth',
    lure:'popper',event:'hook',goal:'Hook a fish',earned:'Hook set',
    tip:'Tap the popper across the shallows. When Strike appears, press again to set the hook.'},
  {id:'point',pin:'picnic',name:'Off Picnic Point',short:'Picnic Point',
    mode:'kayak',icon:'Kayak',x:-1150,z:-1475,yaw:237,pitch:-6,
    detail:'Kayak · Over the drop-off',
    lure:'jig',event:'returned',goal:'Touch bottom first',earned:'Fish released',
    tip:'Let the jig touch bottom, then lift it in short taps. Land and release a fish on that cast.'}
];
export const tripStop=id=>id==='mendota'?fishingStops[0]:fishingStops.find(s=>s.id===id);

const key='mendota.fishing.trip.v1';
// A saved stamp survives replays. Only success in this visit advances
// the on-screen controls. Free fishing cannot award a stamp.
export class FishingTrip{
  constructor(storage){
    this.storage=storage;this.marks=new Set();this.begin();
    try{
      const data=JSON.parse(storage?.getItem(key)||'[]');
      if(Array.isArray(data))for(const {id} of fishingStops)if(data.includes(id))this.marks.add(id)
    }catch{/* A damaged record or private storage need not block play. */}
  }
  begin(stop){
    this.stop=stop;this.won=false
  }
  get next(){
    // A link to Willow Creek can go on to the Point, then loop back
    // for the pier if the visitor has not tried that stop yet.
    const start=this.won?fishingStops.indexOf(this.stop)+1:0;
    for(let i=0;i<fishingStops.length;i++){
      const stop=fishingStops[(start+i)%fishingStops.length];
      if(!this.marks.has(stop.id))return stop
    }
  }
  record(event,line){
    const stop=this.stop;
    if(!stop||this.won||event!==stop.event||!line.fish)return;
    if(stop.id==='point'&&!line.bottomTaps)return;
    this.won=true;
    if(this.marks.has(stop.id))return;
    this.marks.add(stop.id);
    try{this.storage?.setItem(key,JSON.stringify([...this.marks]))}
    catch{this.storage=null}
  }
}
