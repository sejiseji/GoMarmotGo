'use strict';
const assert=require('node:assert/strict');
require('../projector.js');
const wasm=MarmotProjector.init();assert(wasm);
const seed=911;let state=seed;
const rnd=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function ref(points,camera,w,h,offset,skin){
 const raw=points.map(p=>{const a=p.map((x,i)=>x-camera.pos[i]);return [dot(a,camera.right),dot(a,camera.up),dot(a,camera.front)]});
 let clipped=[];
 for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];const f=a[2]>.25,g=b[2]>.25;if(f)clipped.push(a);if(f!==g){const t=(.25-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.25])}}
 if(clipped.length<3)return null;
 const p=clipped.map(a=>[w*.5+camera.focal*a[0]/a[2],h*.49-camera.focal*a[1]/a[2]]);
 if(p.every(t=>t[0]<-1)||p.every(t=>t[0]>w+1)||p.every(t=>t[1]<-1)||p.every(t=>t[1]>h+1))return null;
 return {p,skin:skin?.length===p.length&&raw.every(t=>t[2]>.25)?skin:null,z:clipped.reduce((a,b)=>a+b[2],0)/clipped.length+offset};
}
let cases=0,accepted=0,clipped=0;
for(let k=0;k<64;k++){
 const yaw=rnd()*6,pitch=rnd()*.9,sa=Math.sin(yaw),ca=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const camera={pos:[rnd()*3,rnd()*3,rnd()*3],right:[ca,0,-sa],up:[-sa*sp,cp,-ca*sp],front:[-sa*cp,-sp,-ca*cp],focal:160+rnd()*500};
 const w=320+Math.floor(rnd()*800),h=360+Math.floor(rnd()*400);wasm.begin(camera,w,h);
 const records=[];
 for(let j=0;j<160;j++){
  const n=3+Math.floor(rnd()*30),offset=rnd()*.03-.015;
  const cx=(rnd()-.5)*24,cy=(rnd()-.5)*24,cz=(rnd()-.3)*14;
  const points=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;let r=.02+rnd()*5;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r,cz+(rnd()-.5)*8]});
  const skin=j%3?Array(n).fill('#abc123'):null,face={color:'#fed321',skin,layer:1};
  const expected=ref(points,camera,w,h,offset,skin);
  assert(wasm.add(points,offset,face));records.push({face,expected});
 }
 assert(wasm.finish(()=>{throw Error('unexpected fallback')}));
 for(const {face,expected} of records){
  cases++;
  if(!expected){assert.equal(face.rejected,true);continue}
  accepted++;if(!expected.skin)clipped++;
  assert.deepEqual(face.p,expected.p);assert.deepEqual(face.skin,expected.skin);assert.equal(face.z,expected.z);
 }
}
console.log(JSON.stringify({seed,cases,accepted,rejected:cases-accepted,acceptedWithoutSkin:clipped,exact:true},null,2));
