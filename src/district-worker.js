import {openDistrict,districtPacket} from './district-packets.js';
let world;
self.onmessage=({data})=>{
  if(data.seed){world=openDistrict(data.seed);return}
  const transfer=[];
  const packet=districtPacket(data,world,transfer);
  self.postMessage({packet},transfer)
};
