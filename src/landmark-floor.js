// Local datums shared by campus landmarks and their approach stairs.
// Keep movement smooth across treads, especially in bicycle mode.
import {libraryFloor,libraryWall} from './library-steps.js';
export const unionBase={x:12.58,y:5.5,z:99.72,a:.016};
const bc=Math.cos(-1.423),bs=Math.sin(-1.423);
// Survey cells are larger than the curved retaining wall and average
// the upper lawn into the brick forecourt. Recover the lower terrace
// inside the seat, with the change in grade concealed behind its back.
export function summitGrade(x,z,ground){
  const u=Math.abs((x+300.52)*bc+(z-186.88)*bs);
  const v=(z-186.88)*bc-(x+300.52)*bs;
  if(u>7.96||v< -5.99||v>3.49)return ground;
  const curve=Math.hypot(u,v-.528)-4.716;
  const cheeks=Math.max(u-6.473,-v-1.323);
  const edge=Math.max(Math.min(curve,cheeks),v-1.869);
  const t=Math.max(0,Math.min(1,edge*.932));
  return ground+(Math.min(31.239,ground)-ground)*(1-t*t*(3-2*t))
}
function summitFloor(x,z,ground){
  const u=Math.abs((x+317.33)*bc+(z-184.48)*bs);
  const d=(z-184.48)*bc-(x+317.33)*bs;
  if(d>0&&d<4.045&&u<6.973)return Math.max(ground,33.48-Math.max(d-.835,0)*.266);
  const U=Math.abs((x+300.52)*bc+(z-186.88)*bs);
  const v=(z-186.88)*bc-(x+300.52)*bs;
  if(U>=6.295&&U<11.757&&v>=-4.271&&v<2.147)return Math.max(ground,32.514-(v+4.271)*.1876);
  return ground
}
function summitWall(x,z,r){
  const u=Math.abs((x+317.33)*bc+(z-184.48)*bs);
  const d=(z-184.48)*bc-(x+317.33)*bs;
  if(Math.abs(u-1.767)<r+.049&&d>1.021-r&&d<3.898+r)return true;
  if(Math.abs(u-7.073)<r+.157&&d>.855-r&&d<4.023+r)return true;
  if(Math.abs(u-5.491)<r+.225&&Math.abs(d-.656)<r+.201)return true;
  const U=Math.abs((x+300.52)*bc+(z-186.88)*bs);
  const v=(z-186.88)*bc-(x+300.52)*bs;
  if(U>6.331+r||v< -4.991-r||v>.08+r)return false;
  return U>3.483-r&&v> -3.841-r||Math.hypot(U,v-.528)>3.341-r
}
function westStair(x,z,ground){
  const d=(108.962-x)*.999872+(70.6-z)*.016;
  const u=(z-70.6)*.999872+(108.962-x)*.016;
  if(Math.abs(u)<3.627&&d>3.69&&d<8.659)
    return Math.max(ground,3.284+Math.max(0,d-5.178)*.403);
  return ground
}
const C=Math.cos(unionBase.a),S=Math.sin(unionBase.a);
const whsA=-Math.PI*.5+.01547,cs=Math.cos(whsA),sn=Math.sin(whsA);
function societyFloor(x,z,ground){
  const u=Math.abs((x-27.926)*cs+(z-177.593)*sn);
  const v=(z-177.593)*cs-(x-27.926)*sn;
  if(v<-.05)return ground;
  if(u<34.37&&v<6.077)return Math.max(ground,5.763-Math.max(0,u-32.429)*.285);
  if(v<9.391&&u<9.183)return Math.max(ground,5.763);
  if(v<14.623&&u<6.151)return Math.max(ground,5.763-(v-9.36)*.344);
  return ground
}
function societyWall(x,z,r){
  const u=Math.abs((x-27.926)*cs+(z-177.593)*sn);
  const v=(z-177.593)*cs-(x-27.926)*sn;
  if(v<-.1)return false;
  if(u<5.821+r&&v<1.933+r)return true;
  if(v<.37+r&&u<32.487+r)return true;
  if(Math.abs(v-6.023)<.315+r&&u>9.03-r&&u<32.721+r)return true;
  if(Math.abs(u-9.124)<.304+r&&v>6.003-r&&v<9.397+r)return true;
  if(Math.abs(v-9.215)<.338+r&&u>6.139-r&&u<9.124+r)return true;
  if(Math.abs(v-10.127)<.067+r&&Math.abs(u-15.852)<.98+r)return true;
  return v>9.167-r&&v<14.203+r&&Math.min(Math.abs(u-2.083),Math.abs(u-5.923))<.066+r
}
export function unionFloor(x,z,ground){
  if(x>110&&x<125&&z>169&&z<192)return libraryFloor(x,z,ground);
  if(x> -320&&x< -292&&z>171&&z<203)return summitFloor(x,z,ground);
  if(x>99&&x<106&&z>66&&z<76)return westStair(x,z,ground);
  if(z>141&&z<214&&x>26&&x<44)return societyFloor(x,z,ground);
  if(x< -3||x>57||z<94||z>114)return ground;
  const X=(x-unionBase.x)*C+(z-unionBase.z)*S;
  const Z=(z-unionBase.z)*C-(x-unionBase.x)*S;
  const top=unionBase.y;
  if(Math.abs(X-36.85)<5.78&&Z> -4.65&&Z<1.89)
    return Math.max(ground,top-.302-Math.max(0,Z+1.897)*.389);
  const u=Math.abs(X+.24);
  if(u>14.94||Z< -1.37||Z>12.16)return ground;
  if(u<8.11&&Z<4.83)
    return Math.max(ground,top+3.17-Math.max(0,Z-.38)*.384);
  if(Z>=4.75&&Z<=7.87)return Math.max(ground,top+1.477);
  if(Z>=7.87&&u>9.46)return Math.max(ground,top+1.477-(Z-7.87)*.491);
  return ground
}

export function unionWall(x,z,r=.26){
  if(x>110&&x<125&&z>169&&z<192)return libraryWall(x,z,r);
  if(x> -320&&x< -292&&z>171&&z<203)return summitWall(x,z,r);
  if(z>141&&z<214&&x>26&&x<44)return societyWall(x,z,r);
  if(x< -3||x>29||z<98||z>113)return false;
  const u=Math.abs((x-unionBase.x)*C+(z-unionBase.z)*S+.24);
  const v=(z-unionBase.z)*C-(x-unionBase.x)*S;
  // Central dedication wall, stair cheeks and the ends of the crosswalk.
  if(v>7.53-r&&v<8.287+r&&u<9.487+r)return true;
  if(v> -1.14&&v<4.879&&Math.abs(u-8.051)<.171+r)return true;
  if(Math.abs(u-14.72)<.189+r&&v>4.72&&v<12.06)return true;
  return v>4.588-r&&v<4.935+r&&u>8.06-r&&u<14.796+r
}

