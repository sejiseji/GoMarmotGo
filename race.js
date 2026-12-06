'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function rng(s){return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=t+Math.imul(t^(t>>>7),61|t)^t;return ((t^(t>>>14))>>>0)/4294967296}}
const entrants=[
 ['こむぎ','#dfb990','#efd3ac'],['もも','#d28489','#efb9b9'],['まめ','#83a474','#bfd7ac'],
 ['そら','#6eacb7','#a7d9e0'],['すみれ','#aa89bc','#d9bee9'],['はちみつ','#d7a934','#f4dc91']
];
const courses=[
 {name:'クローバー草原',length:177,curve:s=>7*Math.sin(s/15)+4*Math.sin(s/32), ground:'#557e55', grass:['#5f905c','#6e9d61','#49744e'], dirt:['#d6b282','#c9a174'], ridge:['#779083','#50755f'], sky:['#476e77','#add4af'], bloom:'#e8efd1',decor:'flower'},
 {name:'こもれび峠',length:174,curve:s=>10*Math.sin(s/13)+3*Math.sin(s/5.9), ground:'#3f6a56', grass:['#47795f','#588870','#345c4c'], dirt:['#ba9a77','#ad8b69'], ridge:['#6c9693','#476f6b'], sky:['#365e72','#a4c9b7'], bloom:'#ebc885',decor:'pine'},
 {name:'夕焼けの岩場',length:182,curve:s=>-9*Math.sin(s/13)+5*Math.sin(s/22), ground:'#976854', grass:['#aa785c','#a06e54','#805949'], dirt:['#e4b181','#d09d73'], ridge:['#be867e','#976379'], sky:['#765a83','#efbd9b'], bloom:'#ecbcb0',decor:'rock'}
];
function makeRace(seed){
 const random=rng(seed);
 const runners=entrants.map((info,i)=>({i,info,s:0,speed:0,pace:5.78+random()*.60,phase:random()*7,step:0,stop:0,left:0,finished:Infinity,
   breaks:[4.1+random()*5,10.1+random()*5.6].map(t=>({t,d:.96+random()*1.46,on:random()<.64}))}));
 // Keep the original random pace and pause schedule. Choose the gesture separately.
 const gesture=rng(seed^0x487A37F1);
 for(const r of runners)for(const b of r.breaks)b.kind=gesture()<.32?'eat':'alert';
 const paceDraw=rng(seed^0x35A0C56B);
 for(const r of runners){
  r.wave={start:paceDraw()*2*Math.PI,period:3.8+paceDraw()*3.8,
   amount:.69+paceDraw()*.38,shortPhase:paceDraw()*2*Math.PI,shortPeriod:1.9+paceDraw()*1.7};
 }
 const late=rng(seed^0x6e139B21);
 for(const r of runners)r.breaks.push({t:18.9+late()*5.1,d:.88+late()*1.35,on:late()<.47,kind:late()<.19?'eat':'alert'});
 return runners;
}
function makeMeet(seed){
 const pick=rng(seed^0x327158E1);
 return {available:pick()<.62,time:4.1+pick()*3.9,key:pick(),duration:2.30+pick()*.31,active:null};
}
function matchNeighbours(runners,time,length,meet){
 if(!meet)return;
 if(meet.active&&time>=meet.active.end){
  for(const i of meet.active.ids)runners[i].meet=null;
  meet.active=null;
 }
 if(!meet.available||time<meet.time)return;
 if(time>10.25){meet.available=false;return}
 const possible=[];
 for(let i=0;i<runners.length-1;i++){
  const a=runners[i],b=runners[i+1];
  if(a.finished!==Infinity||b.finished!==Infinity||a.scold||b.scold||a.left>0||b.left>0||a.stop>.20||b.stop>.20||
   Math.min(a.speed,b.speed)<3.45||Math.abs(a.s-b.s)>.79||Math.max(a.s,b.s)>length-12)continue;
  possible.push(i);
 }
 if(!possible.length)return;
 const i=possible[Math.floor(meet.key*possible.length)], a=runners[i],b=runners[i+1];
 const beat={ids:[i,i+1],start:time,end:time+meet.duration};
 // Both keep their longitudinal race position; the near-lane movement is a pose offset.
 a.meet={partner:i+1,side:1,beat};b.meet={partner:i,side:-1,beat};
 meet.available=false;meet.active=beat;
}
function makeBeetle(seed){
 const pick=rng(seed^0x712651A5);
 return {stage:pick()<.35?'waiting':'off',time:7.9+pick()*3.4,key:pick(),lane:-1,s:0,start:0};
}
function beetleBeat(runners,time,length,beetle){
 if(!beetle||beetle.stage==='off')return;
 if(beetle.stage==='waiting'){
  if(time<beetle.time)return;
  if(time>12.5){beetle.stage='off';return}
  const pool=runners.filter(r=>r.finished===Infinity&&r.speed>3.8&&r.left<=0&&!r.meet&&!r.scold&&r.s<length-15&&
   !r.breaks.some(b=>b.on&&!b.used&&b.t<time+1.26));
  if(!pool.length)return;
  const r=pool[Math.floor(beetle.key*pool.length)];
  beetle.lane=r.i;beetle.s=r.s+3.8;beetle.start=time;beetle.stage='drop';return;
 }
 if(beetle.stage==='fly'){
  if(time-beetle.start>.98)beetle.stage='off';
  return;
 }
 const r=runners[beetle.lane];
 if(r.s>=beetle.s-.99&&r.left<=0&&!r.meet&&!r.scold){
  r.left=1.42;r.kind='beetle';r.soloStart=time;r.soloDuration=1.42;
  beetle.start=time;beetle.stage='fly';beetle.flew=true;
 }else if(time-beetle.start>1.45){
  beetle.start=time;beetle.stage='fly';
 }
}
function makeSushi(seed){
 const pick=rng(seed^0x5A13852B);
 return {stage:pick()<.52?'waiting':'off',time:4.6+pick()*7.5,key:pick(),lane:-1,s:0,starts:0};
}
function sushiBeat(runners,time,length,sushi,beetle){
 if(!sushi||sushi.stage==='off'||sushi.stage==='dropped')return;
 if(sushi.stage==='held'){
  if(!runners[sushi.lane].left||runners[sushi.lane].kind!=='sushi')sushi.stage='off';
  return;
 }
 if(sushi.stage==='waiting'){
  if(time<sushi.time)return;
  if(time>13.55){sushi.stage='off';return}
  const pool=runners.filter(r=>r.finished===Infinity&&r.s<length-15&&r.speed>4.3&&!r.left&&!r.meet&&!r.scold&&
   !(beetle?.lane===r.i&&['drop','fly'].includes(beetle.stage))&&
   !r.breaks.some(b=>b.on&&!b.used&&b.t<time+1.85));
  if(!pool.length)return;
  const r=pool[Math.floor(sushi.key*pool.length)];
  sushi.lane=r.i;sushi.s=r.s+6.4;sushi.stage='ground';return;
 }
 const r=runners[sushi.lane];
 if(r.s>=sushi.s-1.01&&r.speed>3.65&&!r.left&&!r.meet&&!r.scold&&r.finished===Infinity){
  r.left=2.66;r.kind='sushi';r.soloStart=time;r.soloDuration=r.left;
  sushi.stage='held';sushi.starts=time;sushi.picked=true;
 }else if(r.s>sushi.s+.78||r.finished!==Infinity)sushi.stage='off';
}
function makeNigiri(seed){
 const draw=rng(seed^0x57CE412B);
 return {stage:draw()<.68?'waiting':'off',time:14.3+draw()*4,key:draw(),lane:-1,s:0};
}
function nigiriBeat(runners,time,length,item){
 if(!item||item.stage==='off')return;
 if(item.stage==='waiting'){
  if(time<item.time)return;
  if(time>22){item.stage='off';return}
  const pool=runners.filter(r=>r.finished===Infinity&&r.s<length-31&&r.speed>4&&!r.left&&!r.meet&&!r.scold&&
   !r.breaks.some(b=>b.on&&!b.used&&b.t<time+1.15));
  if(!pool.length)return;
  const r=pool[Math.floor(item.key*pool.length)];
  item.lane=r.i;item.s=r.s+4.8;item.stage='ground';return;
 }
 const eater=runners[item.lane];
 if(item.stage==='ground'){
  if(eater.s>=item.s-.86&&eater.finished===Infinity&&!eater.left&&!eater.meet&&!eater.scold){
   eater.kind='nigiri';eater.left=1.12;eater.soloStart=time;eater.soloDuration=eater.left;
   item.starts=time;item.stage='held';
  }else if(eater.s>item.s+.85||eater.finished!==Infinity)item.stage='off';
 }else if(item.stage==='held'){
  if(eater.kind!=='nigiri'||eater.finished!==Infinity){item.stage='off';return}
  if(eater.left>0)return;
  item.targets=runners.filter(r=>r.i!==eater.i&&r.finished===Infinity).map(r=>r.i);
  if(!item.targets.length){item.stage='off';return}
  item.launch=time;item.land=time+.58;item.stage='flying';
 }else if(item.stage==='flying'&&time>=item.land){
  const hit=item.targets.filter(i=>runners[i].finished===Infinity);
  for(const i of hit){
   const r=runners[i];r.plateHit=time;r.plateUntil=time+1.48;r.speed=0;
  }
  item.hit=hit;item.impact=time;item.stage='off';
 }
}
// Probability is per unit time, and depends on the gap rather than the rank or selection.
function normalPace(r,t){
 const w=r.wave, theta=t*2*Math.PI;
 return r.pace+w.amount*Math.sin(w.start+theta/w.period)+.26*Math.sin(w.shortPhase+theta/w.shortPeriod);
}
function rushRate(gap){
 const lag=clamp((gap-.8)/12,0,1);
 return .004+.122*smooth(lag);
}
function makeRush(seed){
 return {draw:rng(seed^0x2D2C5099)};
}
function rushBeat(runners,time,dt,length,rush){
 if(!rush)return;
 const lead=Math.min(length,Math.max(...runners.map(r=>r.s)));
 for(const r of runners){
  const paused=r.left>0||r.meet||time<(r.plateUntil||0), finished=r.finished!==Infinity;
  if(r.rushEnd&&(time>=r.rushEnd||paused||finished)){
   r.rushEnd=0;r.rushCool=time+5.6+rush.draw()*3.4;
  }
  if(!r.rushEnd&&!r.scold&&!paused&&!finished&&time>5.25&&r.speed>3.9&&r.stop<.22&&
     r.s<length-5&&time>=(r.rushCool||0)&&(r.rushCount||0)<2&&
     rush.draw()<1-Math.exp(-rushRate(lead-r.s)*dt)){
   r.rushStart=time;r.rushEnd=time+1.20+rush.draw()*.68;
   r.rushCount=(r.rushCount||0)+1;r.rushGain=2.85+rush.draw()*1.25;
  }
  const on=r.rushEnd?1:0;
  r.rushPose=mix(r.rushPose||0,on,1-Math.exp(-dt*(on?11:9)));
 }
}
function makeScold(seed){return {left:2,draw:rng(seed^0x71B3DB5E)}}
function canScold(r,choice){return choice.left>0&&r.finished===Infinity&&!r.scold}
function requestScold(runners,idx,time,choice,meet,sushi){
 const r=runners[idx];
 if(!canScold(r,choice))return false;
 choice.left--;
 if(r.meet){
  runners[r.meet.partner].meet=null;r.meet=null;
  if(meet)meet.active=null;
 }
 if(sushi?.stage==='held'&&sushi.lane===idx){
  const eaten=smooth((time-sushi.starts-.95)/1.51);
  sushi.remaining=.57*(1-.74*eaten);
  sushi.stage='dropped';sushi.s=r.s+.47;
 }
 r.left=.30;r.kind='scold';r.rushEnd=0;
 r.scold={phase:'flinch',until:time+.30,outcome:choice.draw()<.5?'dash':'nap',start:time};
 return true;
}
function scoldBeat(runners,time){
 for(const r of runners){
  const call=r.scold;if(!call)continue;
  if(r.finished!==Infinity){r.scold=null;continue}
  if(time<call.until)continue;
  if(call.phase==='flinch'){
   if(call.outcome==='dash'){
    call.phase='boost';call.until=time+1.78;
    r.left=0;r.rushStart=time;r.rushEnd=call.until;r.rushGain=4.20;
   }else{
    call.phase='nap';call.until=time+3.10;call.napStart=time;
    r.left=3.10;r.kind='sulk';r.soloStart=time;r.soloDuration=r.left;
   }
  }else{
   r.scold=null;r.left=0;
  }
 }
}
function simulate(runners,time,dt,length,meet,beetle,sushi,rush,nigiri){
 scoldBeat(runners,time);
 matchNeighbours(runners,time,length,meet);
 beetleBeat(runners,time,length,beetle);
 sushiBeat(runners,time,length,sushi,beetle);
 nigiriBeat(runners,time,length,nigiri);
 for(const r of runners)if(r.finished===Infinity){
  for(const b of r.breaks)if(!b.used&&time>=b.t){b.used=true;if(b.on&&r.s<length-9&&!r.meet&&!r.scold&&r.left<=0){r.left=b.d;r.kind=b.kind||'alert';r.soloStart=time;r.soloDuration=b.d}}
 }
 rushBeat(runners,time,dt,length,rush);
 for(const r of runners){
  if(Number.isFinite(r.finished)){r.speed=Math.max(0,r.speed-dt*7);r.step+=r.speed*dt*1.65;if(r.speed>0)r.s+=r.speed*dt;continue}
  const old=r.s, plateStop=time<(r.plateUntil||0), parked=plateStop||r.left>0||Boolean(r.meet);
  r.left=Math.max(0,r.left-dt);
  r.stop=mix(r.stop,parked?1:0,1-Math.exp(-dt*(parked?11:7)));
  const target=parked?0:normalPace(r,time)+(r.rushEnd?r.rushGain:0);
  r.speed=plateStop?0:mix(r.speed,target,1-Math.exp(-dt*(parked?23:7)));
  if(parked&&r.speed<.12)r.speed=0;
  r.s+=r.speed*dt;r.step+=r.speed*dt*1.65;
  if(r.s>=length&&old<length)r.finished=time-dt+dt*(length-old)/(r.s-old);
 }
 if(sushi?.stage==='held'&&runners[sushi.lane].left===0)sushi.stage='off';
 return runners.every(r=>Number.isFinite(r.finished));
}
function newStartles(runners,seen){
 const beats=[];
 for(const r of runners){
  let reason=r.left>0&&['alert','beetle'].includes(r.kind)?r.kind:'';
  if(r.scold?.phase==='flinch')reason='scold';
  if(!reason)continue;
  const stamp=reason==='scold'?r.scold.start:r.soloStart;
  const key=reason+':'+stamp;
  if(seen[r.i]===key)continue;
  seen[r.i]=key;beats.push({id:r.i,reason});
 }
 return beats;
}
function newCutIns(runners,seen,time,nigiri){
 const cards=newStartles(runners,seen).map(b=>({...b,group:'shock'}));
 if(nigiri?.hit?.length&&seen.plate!==nigiri.impact){
  seen.plate=nigiri.impact;
  cards.push({id:nigiri.lane,reason:'plate',group:'trick',hit:nigiri.hit.length});
 }
 const meals=seen.meals??=[];
 for(const r of runners){
  if(r.left<=0||!['sushi','eat'].includes(r.kind)||time-r.soloStart<(r.kind==='sushi'?.76:.50))continue;
  const key=r.kind+':'+r.soloStart;
  if(meals[r.i]===key)continue;
  meals[r.i]=key;
  cards.push({id:r.i,reason:r.kind,group:'meal'});
 }
 const pair=runners.find(r=>r.meet)?.meet?.beat;
 if(pair&&pair.ids.length===2&&time-pair.start>=.56&&time<pair.end&&seen.pair!==pair.start){
  seen.pair=pair.start;
  const [id,partner]=pair.ids;
  cards.push({id,partner,reason:'spar',group:'fight'});
 }
 return cards;
}
const START_COUNT=3, countFace=remaining=>remaining<=.000001?'GO!':String(Math.ceil(remaining-.000001));
function lineupPan(remaining,reduced=false){
 if(remaining<=.07||remaining>START_COUNT)return null;
 const elapsed=START_COUNT-remaining;
 return {
  opacity:smooth(elapsed/.17)*smooth((remaining-.07)/.22),
  lane:reduced?.5:smooth((elapsed-.13)/2.48),
 };
}
const choicePoses=['look-away','paws-up','scratch','daydream'];
const choiceSpan={'look-away':1.85,'paws-up':1.73,scratch:2.13,daydream:2.16};
function choicePoseBag(draw){
 let next=[],last=null;
 return ()=>{
  if(!next.length){
   next=[...choicePoses];
   for(let i=next.length-1;i>0;i--){const j=Math.floor(draw()*(i+1));[next[i],next[j]]=[next[j],next[i]];}
   if(next[0]===last)[next[0],next[1]]=[next[1],next[0]];
  }
  return last=next.shift();
 };
}
function previewPose(pose,age){
 const span=choiceSpan[pose];
 if(!span||age<0||age>=span)return null;
 return {age,span,weight:smooth(age/.29)*smooth((span-age)/.39)};
}
const order=rs=>[...rs].sort((a,b)=>a.finished!==b.finished?a.finished-b.finished:b.s-a.s||a.i-b.i);
function frontCameraTarget(active,all,lock,time){
 if(!active.length){
  lock.proposal=-1;
  return order(all)[0]||null;
 }
 let leader=active[0];
 for(const r of active)if(r.s>leader.s||(r.s===leader.s&&r.i<leader.i))leader=r;
 const held=active.find(r=>r.i===lock.id);
 if(!held||held===leader||leader.s-held.s>.65){
  lock.id=leader.i;lock.proposal=-1;return leader;
 }
 if(lock.proposal!==leader.i){lock.proposal=leader.i;lock.since=time;}
 if(time-lock.since>=.18){lock.id=leader.i;lock.proposal=-1;return leader;}
 return held;
}

// A front-quarter tracking shot pans side to side around the pack; it never
// deliberately revolves around the rear. Framing uses the last runner too.
function packShot(pack,t,focus=null,reduced=false){
 let sx=0,sz=0,front=pack[0],rear=pack[0];
 for(const p of pack){
  sx+=Math.sin(p.direction);sz+=Math.cos(p.direction);
  if(p.z>front.z)front=p;
  if(p.z<rear.z)rear=p;
 }
 const heading=Math.atan2(sx,sz),spread=front.z-rear.z;
 const chord=Math.atan2(front.x-rear.x,Math.max(.01,spread));
 const delta=Math.atan2(Math.sin(chord-heading),Math.cos(chord-heading));
 const forward=heading+clamp(delta,-.50,.50)*.57*smooth((spread-4)/18);
 const sf=Math.sin(forward),cf=Math.cos(forward);
 let sideLo=Infinity,sideHi=-Infinity,longLo=Infinity,longHi=-Infinity;
 for(const p of pack){
  const d=p.x*sf+p.z*cf,u=p.x*cf-p.z*sf;
  sideLo=Math.min(sideLo,u);sideHi=Math.max(sideHi,u);longLo=Math.min(longLo,d);longHi=Math.max(longHi,d);
 }
 const orbit=reduced?0:.37*Math.sin(t*.48);
 const side=(sideLo+sideHi)*.5+(reduced?0:.30*Math.sin(t*.48));
 const center=(longLo+longHi)*.5,span=longHi-longLo;
 let x=side*cf+center*sf,z=-side*sf+center*cf;
 if(focus){
  // Give the leader a little extra screen space without losing the tail.
  x+=clamp((focus.x-x)*.16,-.8,.8);
  z+=clamp((focus.z-z)*.16,-1.7,1.7);
 }
 return {x,z,y:1.02,yaw:forward+orbit,forward,pitch:.33+.135*smooth((span-8)/28)};
}
function packDistance(pack,aim,yaw,pitch,w,h,focal,minimum){
 const sn=Math.sin(yaw),cs=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 let need=minimum;
 const sx=Math.max(.412*w,1),sy=Math.max(.248*h,1);
 for(const p of pack){
  // A margin around the physical runner keeps body, head, and space
  // between the framing and the mobile HUD from falling off the edge.
  const x=p.x-aim.x,z=p.z-aim.z,y=.77-aim.y;
  const right=x*cs-z*sn,depth=x*sn+z*cs;
  const up=y*cp-depth*sp,front=depth*cp+y*sp;
  need=Math.max(need,front+.92+focal*Math.max((Math.abs(right)+.92)/sx,(Math.abs(up)+.85)/sy));
 }
 return need;
}
if(typeof module!=='undefined')module.exports={makeRace,makeMeet,makeBeetle,makeSushi,makeNigiri,makeRush,rushRate,normalPace,makeScold,canScold,requestScold,simulate,newStartles,newCutIns,order,courses,countFace,START_COUNT,lineupPan,choicePoseBag,previewPose,frontCameraTarget,packShot,packDistance};

if(typeof document!=='undefined'){
const $=id=>document.getElementById(id), canvas=$('scene'), ctx=canvas.getContext('2d',{alpha:false});
const bgmButton=$('music'),seButton=$('effects'),musicApi=window.MarmotMusic;
const panStrip=$('lineup-pan'),panCanvas=panStrip.querySelector('canvas');
const panContext=panCanvas.getContext('2d'),panMotion=matchMedia('(prefers-reduced-motion: reduce)');
let panRefresh=-1,panDirty=true;

const music=musicApi?.createPlayer(window,state=>{
 bgmButton.dataset.musicPhase=state.phase;bgmButton.dataset.musicPlaying=String(state.playing);
 bgmButton.setAttribute('aria-pressed',String(state.enabled));
 bgmButton.textContent=state.enabled?'BGM ON':'BGM OFF';
 bgmButton.disabled=!state.available;
 seButton.disabled=!state.available;seButton.setAttribute('aria-pressed',String(state.effects));
 seButton.textContent=state.effects?'SE ON':'SE OFF';
 seButton.dataset.lastCue=state.lastEffect;seButton.dataset.cueSerial=String(state.effectSerial);
 bgmButton.title=!state.available?'このブラウザはBGMに対応していません':state.enabled&&!state.playing?'最初の操作でBGMが鳴ります':'BGMを切り替え';
});
let musicPreference=true,effectPreference=true;
try{musicPreference=localStorage.getItem('go-marmot-bgm')!=='off';effectPreference=localStorage.getItem('go-marmot-se')!=='off';}catch{}
music?.setEnabled(musicPreference);music?.setEffects(effectPreference);
bgmButton.addEventListener('click',()=>{
 musicPreference=!musicPreference;music?.setEnabled(musicPreference);
 try{localStorage.setItem('go-marmot-bgm',musicPreference?'on':'off');}catch{}
 if(musicPreference)music?.unlock();
});
seButton.addEventListener('click',()=>{
 effectPreference=!effectPreference;music?.setEffects(effectPreference);
 try{localStorage.setItem('go-marmot-se',effectPreference?'on':'off');}catch{}
 if(effectPreference){music?.unlock();music?.playEffect('tap');}
});
const isSoundControl=e=>bgmButton.contains(e.target)||seButton.contains(e.target);
document.addEventListener('pointerup',e=>{if(e.isTrusted&&!isSoundControl(e))music?.unlock();},{passive:true,capture:true});
document.addEventListener('click',e=>{if(e.isTrusted&&e.detail===0&&!isSoundControl(e))music?.unlock();},{capture:true});
document.addEventListener('visibilitychange',()=>music?.setHidden(document.hidden));
const surpriseDeck=[],startleSeen=[],portraitCache=new Map(),raceFeed=[];
const surpriseLanes={};
for(const [i,key] of ['shock','meal','fight','trick'].entries()){
 const lane=document.createElement('div');
 lane.className='surprise-lane';lane.dataset.kind=key;lane.style.setProperty('--lane',String(i));
 $('surprises').append(lane);surpriseLanes[key]=lane;
}
const params=new URLSearchParams(location.search), facePreview=params.get('face')==='1', standPreview=facePreview&&params.get('pose')==='stand';
const startSeed=params.has('seed')?Number(params.get('seed'))|0:Math.floor(Math.random()*2147483647);
const random=rng(startSeed^0x5643654), nextSeed=()=>Math.floor(random()*2147483647);
const poseRandom=rng(startSeed^0x4C1927D1),nextChoicePose=choicePoseBag(poseRandom);
let selectionPose=null, selectionSpark=null;
function clearSelectionPose(){selectionPose=null;selectionSpark=null;delete canvas.dataset.choicePose;delete canvas.dataset.choiceSpark;}

let deck=[], course, actors, world, raceMeet, raceBeetle, raceSushi, raceRush, raceNigiri, playerCalls, picked=0, mode='ready', auto=false, wide=false, leaderFollow=false;
const leaderLock={id:-1,proposal:-1,since:0};
let yaw=.96, pitch=.38, distance=9.4, camX=0, camZ=0, camY=1, last=0, now=0, raceTime=0, raceTicks=0, raceDebt=0, count=0, hudTimer=0, previousNotice='', drag=null, hit=[];
const controls=entrants.map(([name,col],i)=>{
 const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false');
 const s=document.createElement('span');s.className='swatch';s.style.background=col;s.setAttribute('aria-hidden','true');
 b.append(s,name);b.addEventListener('click',()=>choose(i));$('runners').append(b);return b;
});
const pips=entrants.map(([_,col])=>{const n=document.createElement('span');n.className='pip';n.style.background=col;$('meter').append(n);return n});
function choose(i){
 if(mode!=='ready')return;
 music?.playEffect('pick');picked=i;
 const name=nextChoicePose();selectionPose={name,at:now,side:poseRandom()<.5?-1:1};selectionSpark={at:now};
 canvas.dataset.choicePose=name;canvas.dataset.choiceSpark='on';
 const p=position(actors[i]);if(wide){camX=p.x;camZ=p.z}hud();
}
function lane(i){return (i-2.5)*1.22}
function position(r){const s=r.s;const direction=Math.atan2(course.curve(s+.10)-course.curve(s-.10),.20);
 return {x:course.curve(s)+Math.cos(direction)*lane(r.i),z:s-Math.sin(direction)*lane(r.i),direction}}
function reset(){
 if(!deck.length){
  deck=[0,1,2];for(let i=2;i>0;i--){let j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  if(course===courses[deck[0]])[deck[0],deck[1]]=[deck[1],deck[0]];
 }
 course=courses[deck.shift()];const seed=nextSeed();actors=makeRace(seed);raceMeet=makeMeet(seed);raceBeetle=makeBeetle(seed);raceSushi=makeSushi(seed);raceNigiri=makeNigiri(seed);raceRush=makeRush(seed);playerCalls=makeScold(seed);world=makeWorld(nextSeed());
 mode='ready';music?.setPhase(musicApi.phaseFor(mode,false));raceTime=0;raceTicks=0;raceDebt=0;count=0;wide=false;leaderLock.id=-1;leaderLock.proposal=-1;previousNotice='';clearSelectionPose();clearFeed();clearSurprises();
 $('picker').hidden=false;$('result').hidden=true;showCount('');$('start').textContent='レース開始';$('start').disabled=false;
 $('course').textContent=course.name;$('distance').textContent=Math.round(routeLength())+' m';
 syncCameraButtons();
 const p=position(actors[picked]);camX=p.x;camZ=p.z;if(facePreview){yaw=p.direction+.25;pitch=.19;distance=3.1}hud();
}
function routeLength(){let l=0;for(let k=1;k<=course.length;k++)l+=Math.hypot(1,course.curve(k)-course.curve(k-1));return l}
function updateCall(){
 const b=$('scold');b.hidden=mode!=='race';
 if(mode==='race'){
  b.disabled=!canScold(actors[picked],playerCalls);
  $('scold-count').textContent='残り'+playerCalls.left+'回';
 }
}
function hud(){
 updateCall();
 const a=actors[picked], sorted=order(actors);
 const label=mode==='ready'?'レース前':Number.isFinite(a.finished)?(sorted.indexOf(a)+1)+'位でゴール':(sorted.indexOf(a)+1)+' / '+actors.length+' 位';
 $('rank').textContent=label;$('picked').textContent='推し：'+a.info[0];$('picked').style.color=a.info[2];
 for(const [i,b] of controls.entries()){b.setAttribute('aria-pressed',String(i===picked));pips[i].classList.toggle('pick',i===picked);pips[i].style.left=(2+96*clamp(actors[i].s/course.length,0,1))+'%'}
}
function finish(){
 mode='result';clearSurprises();clearFeed();hud();$('result').hidden=false;$('count').textContent='';
 const ranked=order(actors);$('result-head').textContent=entrants[picked][0]+'、'+(ranked.findIndex(r=>r.i===picked)+1)+'位！';
 $('results').replaceChildren(...ranked.map(r=>{const li=document.createElement('li');li.textContent=r.info[0]+' '+r.finished.toFixed(1)+'秒';if(r.i===picked)li.style.color=r.info[2];return li}));
 $('start').disabled=false;$('start').textContent='次のレース';updateCall();
}
function showCount(face){
 const node=$('count');
 if(node.textContent===face)return;
 node.textContent=face;
 node.classList.toggle('go-launch',face==='GO!');
 if(face==='GO!'){
  const rays=document.createElement('span');rays.className='go-rays';rays.setAttribute('aria-hidden','true');
  for(const [i,angle] of [-169,-140,-108,-66,-33,16,52,120,159].entries()){
   const ray=document.createElement('i');ray.style.setProperty('--angle',angle+'deg');
   ray.style.setProperty('--streak-scale',String(.64+(i%4)*.15));rays.append(ray);
  }
  node.append(rays);
 }
 const cue=musicApi?.startCue(face);
 if(cue)music?.playEffect(cue);
}
$('start').addEventListener('click',()=>{
 if(mode==='result'){music?.playEffect('tap');reset();return}
 if(mode==='ready'){clearSelectionPose();mode='count';count=START_COUNT;showCount(countFace(count));$('picker').hidden=true;$('start').disabled=true;$('start').textContent='観戦中';hud()}
});
$('scold').addEventListener('click',()=>{
 if(mode==='race'&&requestScold(actors,picked,raceTime,playerCalls,raceMeet,raceSushi)){music?.playEffect('call');updateCall();}
});
function syncCameraButtons(){
 $('view').setAttribute('aria-pressed',String(wide));$('view').textContent=wide?'推しカメラ':'全体カメラ';
 $('leader').setAttribute('aria-pressed',String(leaderFollow));
}
$('view').addEventListener('click',()=>{
 music?.playEffect('tap');wide=!wide;if(wide)leaderFollow=false;syncCameraButtons();
});
$('leader').addEventListener('click',()=>{
 music?.playEffect('tap');leaderFollow=!leaderFollow;
 if(leaderFollow)wide=false;
 leaderLock.id=-1;leaderLock.proposal=-1;syncCameraButtons();
});
$('orbit').addEventListener('click',()=>{music?.playEffect('tap');auto=!auto;$('orbit').setAttribute('aria-pressed',String(auto))});
canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.total+=Math.abs(dx)+Math.abs(dy);if(drag.total>4){yaw-=dx*.011;pitch=clamp(pitch+dy*.006,.16,1.15)}
 drag.x=e.clientX;drag.y=e.clientY});
canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;
 if(drag.total<9&&mode==='ready'){const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*canvas.width/b.width,y=(e.clientY-b.top)*canvas.height/b.height;
 const close=hit.map(o=>({...o,d:Math.hypot(x-o.x,y-o.y)})).sort((a,b)=>a.d-b.d)[0];if(close&&close.d<30)choose(close.i)}
 drag=null});
canvas.addEventListener('pointercancel',()=>{drag=null});canvas.addEventListener('lostpointercapture',()=>{drag=null});

const v=(x,y,z)=>[x,y,z], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
let camera, polygons, rings, surface, targetCanvas=canvas, pickedPolys=[],drawPickSparkles=[];
const outlineMask=document.createElement('canvas'),outlineInk=document.createElement('canvas');
const maskCtx=outlineMask.getContext('2d'),inkCtx=outlineInk.getContext('2d');
const tintCache=new Map();
function tint(color,m){
 m=Math.round(m*100)/100;const key=color+'@'+m;if(tintCache.has(key))return tintCache.get(key);
 let n=parseInt(color.slice(1),16), rgb=[(n>>16)&255,(n>>8)&255,n&255].map(c=>Math.round(clamp(c*m,0,255)));
 const out='#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('');tintCache.set(key,out);return out;
}
function transform(point){
 const a=[point[0]-camera.pos[0],point[1]-camera.pos[1],point[2]-camera.pos[2]];
 return [dot(a,camera.right),dot(a,camera.up),dot(a,camera.front)];
}
function screen(p){return [targetCanvas.width*.5+camera.focal*p[0]/p[2],targetCanvas.height*.49-camera.focal*p[1]/p[2]]}
function see(p){const t=transform(p);return t[2]>.21?screen(t):null}
function poly(points,color,offset=0,layer=surface,skin=null){
 let raw=points.map(transform), clipped=[];
 for(let i=0;i<raw.length;i++){
  const a=raw[i],b=raw[(i+1)%raw.length];const f=a[2]>.25,g=b[2]>.25;
  if(f)clipped.push(a);if(f!==g){const t=(.25-a[2])/(b[2]-a[2]);clipped.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.25])}
 }
 if(clipped.length<3)return;
 const p=clipped.map(screen);
 if(p.every(t=>t[0]<-1)||p.every(t=>t[0]>targetCanvas.width+1)||p.every(t=>t[1]<-1)||p.every(t=>t[1]>targetCanvas.height+1))return;
 polygons.push({p,color,skin:skin?.length===p.length&&raw.every(t=>t[2]>.25)?skin:null,layer,z:clipped.reduce((a,b)=>a+b[2],0)/clipped.length+offset});
}
function disc(x,y,z,rx,rz,color,offset=0,layer=surface){
 poly(Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return v(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz)}),color,offset,layer);
}
const shells=new Map();
function shell(segments,bands){
 const key=segments+':'+bands;if(shells.has(key))return shells.get(key);
 const faces=[];
 const sphere=(i,j)=>{const a=i/segments*Math.PI*2,b=j/bands*Math.PI;return [Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)]};
 for(let j=0;j<bands;j++)for(let i=0;i<segments;i++){
  const vertices=j===0?[sphere(i,j),sphere(i+1,j+1),sphere(i,j+1)]:j===bands-1?[sphere(i,j),sphere(i+1,j),sphere(i,j+1)]:[sphere(i,j),sphere(i+1,j),sphere(i+1,j+1),sphere(i,j+1)];
  const ni=(i+.5)/segments*2*Math.PI,nj=(j+.5)/bands*Math.PI;
  faces.push({vertices,n:[Math.sin(nj)*Math.cos(ni),Math.cos(nj),Math.sin(nj)*Math.sin(ni)]});
 }
 shells.set(key,faces);return faces;
}
function ellipse(origin,heading,spec,segments=8,bands=5,soft=false){
 const [lx,ly,lz,a,b,c,col,tilt=0]=spec,cs=Math.cos(heading),sn=Math.sin(heading),ct=Math.cos(tilt),st=Math.sin(tilt);
 const x=origin.x+cs*lx+sn*lz,z=origin.z-sn*lx+cs*lz,y=ly;
 for(const f of shell(segments,bands)){
  const nx=f.n[0]/a,ny=f.n[1]/b,nz=f.n[2]/c;
  const n0=ny*ct-nz*st,n1=ny*st+nz*ct;
  const n=[cs*nx+sn*n1,n0,-sn*nx+cs*n1];
  if(dot(n,[camera.pos[0]-x,camera.pos[1]-y,camera.pos[2]-z])<=0)continue;
  const shade=.80+.25*dot(n,[-.4,.85,.34])/Math.hypot(...n);
  const verts=f.vertices.map(([xx,yy,zz])=>{const sx=xx*a,sy=yy*b,sz=zz*c,sz2=sy*st+sz*ct;return v(x+cs*sx+sn*sz2,y+sy*ct-sz*st,z-sn*sx+cs*sz2)});
  const skin=soft?f.vertices.map(([xx,yy,zz])=>{
   const ny=yy/b,nz=zz/c,nx=xx/a,h=ny*st+nz*ct;
   return tint(col,.83+.22*( -.35*(cs*nx+sn*h)+.86*(ny*ct-nz*st)+.36*(-sn*nx+cs*h))/Math.hypot(nx,ny,nz));
  }):null;
  poly(verts,tint(col,shade),0,surface,skin);
 }
}
function makeWorld(seed){
 const r=rng(seed), list=[];
 for(let z=-27;z<course.length+27;z+=2.9)for(let side of [-1,1]){
  for(let k=0;k<2;k++){
   const x=course.curve(z)+side*(6.1+k*10+r()*10),zz=z+r()*2;
   list.push({x,z:zz,s:.5+r(),n:r(),color:course.grass[Math.floor(r()*3)],phase:r()*6});
  }
 }
 return list;
}
function hillLayer(horizon){
 const w=canvas.width,h=canvas.height, base=horizon+10;
 const g=ctx.createLinearGradient(0,0,0,base);g.addColorStop(0,course.sky[0]);g.addColorStop(1,course.sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.fillStyle=course.decor==='rock'?'#ffdcac':'#e9efcf';
 const sun=((w*.77-yaw*w*.08)%(w*1.55)+w*1.55)%(w*1.55)-w*.1;ctx.beginPath();ctx.arc(sun,Math.max(h*.095,horizon*.43),Math.max(15,w*.075),0,Math.PI*2);ctx.fill();
 for(let k=0;k<2;k++){
  ctx.beginPath();ctx.moveTo(0,base);for(let x=-18;x<w+26;x+=18){
   const j=x/w+yaw*.19, ridge=Math.abs(Math.sin(j*8.5+k*3))*.6+Math.abs(Math.sin(j*23.2+.3+k*5))*.4;
   ctx.lineTo(x,base-(.1+ridge)*h*(k===0?.18:.12));
  }ctx.lineTo(w,base+4);ctx.lineTo(0,base+4);ctx.closePath();ctx.fillStyle=course.ridge[k];ctx.fill();
 }
 ctx.fillStyle=course.ground;ctx.fillRect(0,base+3,w,h);
}
function pathPoint(s,d,y=0){
 const a=Math.atan2(course.curve(s+.1)-course.curve(s-.1),.2);return v(course.curve(s)+Math.cos(a)*d,y,s-Math.sin(a)*d);
}
function ribbon(s,t,a,b,col,y=0,offset=0){
 poly([pathPoint(s,a,y),pathPoint(s,b,y),pathPoint(t,b,y),pathPoint(t,a,y)],col,offset);
}
function track(){
 const near=Math.max(-24,Math.floor((camZ-52)/2)*2),far=Math.min(course.length+25,camZ+70);
 for(let z=near;z<far;z+=2){
  const scale=Math.round(z*.5), tintIndex=((scale%2)+2)%2;
  ribbon(z,z+2,-4.35,4.35,course.dirt[tintIndex],.01);
  for(const d of [-4.35,4.35]){
   ribbon(z,z+2,d-.09,d+.09,'#eee1bd',.045,-.12);
   if(scale%3===0)ribbon(z+.24,z+.98,d*.7-.055,d*.7+.055,'#ffffff55',.05,-.13);
  }
 }
 for(const s of [0,course.length]){
  for(let j=0;j<10;j++)for(let k=0;k<2;k++)
   ribbon(s+k*.37-.37,s+k*.37,-4.32+j*.864,-4.32+(j+1)*.864,(j+k)%2?'#f4eedb':'#23382c',.07,-.36);
 }
 const s=course.length;
 for(const d of [-4.6,4.6]){const a=pathPoint(s,d,0),b=pathPoint(s,d,3.25);
  poly([a,v(a[0]+.19,0,a[2]),v(b[0]+.19,3.25,b[2]),b],'#e9d4a0',0,1);
 }
 for(let j=0;j<10;j++){let a=-4.6+j*.92,b=a+.92;
  poly([pathPoint(s,a,2.78),pathPoint(s,b,2.78),pathPoint(s,b,3.25),pathPoint(s,a,3.25)],j%2?'#1f473b':'#e8e9c7',0,1)}
}
function decor(){
 for(const o of world){
  if(Math.abs(o.z-camZ)>52||Math.abs(o.x-camX)>43)continue;
  const {x,z,s,n}=o;
  disc(x,.0,z,.67*s,.50*s,o.color,0,.1);
  if(n>.68&&course.decor==='pine'){
   poly([v(x-.10,0,z),v(x+.10,0,z),v(x+.10,s*2.5,z),v(x-.10,s*2.5,z)],'#665044');
   for(let k=0;k<3;k++){const a=(1.07-k*.20)*s,y=(.48+k*.58)*s;
    poly([v(x-a,y,z),v(x,y+1.3*s,z),v(x,y,z+.7*a)],'#315741');
    poly([v(x,y,z+.7*a),v(x,y+1.3*s,z),v(x+a,y,z)],'#467b56');
    poly([v(x-a,y,z),v(x,y+1.3*s,z),v(x+a,y,z)],'#38634b',.1);
   }
  }else if(n>.58&&course.decor==='rock'){
   ellipse({x,z},n*7,[0,.23*s,0,.69*s,.51*s,.58*s,'#af8b76'],6,3);
  }else{
   const t=Math.sin(now*1.6+o.phase)*.10*s;
   for(let k=-1;k<=1;k++){
    const a=x+k*.20*s,h=(.24+.14*(k+1))*s;
    poly([v(a-.06*s,0,z),v(a+.07*s,0,z),v(a+k*.09*s+t,h,z+.03)],o.color);
    if(n>.63)poly([v(a+t-.09*s,h,z),v(a+t,h+.09*s,z),v(a+t+.10*s,h,z),v(a+t,h-.07*s,z)],course.bloom);
   }
  }
 }
}
// Ring profiles: [forward z, center height, half width, half height].
// The neck and rump share one skin; the head overlaps the neck at its rotation joint.
const bodyProfile=[
 [-.94,.46,0,0],[-.89,.48,.30,.30],[-.77,.51,.47,.405],
 [-.57,.535,.552,.483],[-.31,.540,.575,.504],[-.09,.553,.563,.494],
 [.13,.575,.502,.449],[.32,.612,.413,.376],[.49,.667,.324,.302],
 [.63,.730,.256,.231],[.73,.763,.188,.165],[.80,.776,0,0]
];
const headProfile=[
 [-.30,-.017,0,0],[-.251,-.002,.163,.159],[-.143,.013,.246,.224],[-.031,.012,.257,.214],
 [.105,-.008,.238,.188],[.223,-.040,.197,.150],[.310,-.063,.160,.118],
 [.366,-.074,.124,.091],[.395,-.072,0,0]
];
const tailProfile=[
 [-1.44,.235,0,0],[-1.38,.244,.080,.065],[-1.26,.262,.127,.091],[-1.12,.278,.136,.103],
 [-.97,.318,.106,.103],[-.836,.431,.086,.086],[-.678,.437,0,0]
];
// Each forelimb is a single tapered piece, not two intersecting shells.
const forelimbProfile=[
 [-.18,0,0,0],[-.04,0,.164,.169],[.21,0,.148,.150],
 [.49,0,.123,.125],[.75,0,.103,.104],[.93,0,.093,.093],[1.13,0,0,0]
];
const paletteCache=new Map();
function coatMix(a,b,t){
 const key=a+b+Math.round(t*32);
 if(paletteCache.has(key))return paletteCache.get(key);
 const d=[a,b].map(c=>parseInt(c.slice(1),16));
 const h=[16,8,0].map(sh=>Math.round(mix((d[0]>>sh)&255,(d[1]>>sh)&255,t)).toString(16).padStart(2,'0'));
 const c='#'+h.join('');paletteCache.set(key,c);return c;
}
const formCache=new WeakMap();
function form(profile,n,refine){
 let cache=formCache.get(profile);
 if(!cache){cache=new Map();formCache.set(profile,cache);}
 const key=n+':'+refine;
 if(cache.has(key))return cache.get(key);
 // Insert rings only where useful. Clamp interpolation to neighboring values
 // to avoid overshoot, folds, or a wider neck than either design ring.
 const rings=profile.flatMap((a,i)=>{
  if(!refine||i===profile.length-1)return [{row:a,band:i}];
  const b=profile[i+1],before=profile[Math.max(0,i-1)],after=profile[Math.min(profile.length-1,i+2)];
  const mid=a.map((x,j)=>j===0?(x+b[j])*.5:clamp((9*(x+b[j])-before[j]-after[j])/16,Math.min(x,b[j]),Math.max(x,b[j])));
  return [{row:a,band:i},{row:mid,band:i+.5}];
 });
 const points=rings.map(({row:[z,y,a,b],band},i)=>Array.from({length:n},(_,j)=>{
  const angle=Math.PI*2*j/n, u=Math.cos(angle),v=Math.sin(angle);
  const lo=rings[Math.max(0,i-1)].row,hi=rings[Math.min(rings.length-1,i+1)].row;
  const dz=hi[0]-lo[0],dx=(hi[2]-lo[2])*u,dy=hi[1]-lo[1]+(hi[3]-lo[3])*v;
  const nx=b*u*dz,ny=a*v*dz,nz=-a*v*dy-b*u*dx,mag=Math.hypot(nx,ny,nz);
  return {pos:[a*u,y+b*v,z],normal:mag?[nx/mag,ny/mag,nz/mag]:[0,0,i===0?-1:1],band,side:u,elevation:v};
 }));
 const faces=[];
 for(let i=0;i<points.length-1;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n;
  const verts=i===0?[points[i][j],points[i+1][k],points[i+1][j]]:
           i===points.length-2?[points[i][j],points[i][k],points[i+1][j]]:
           [points[i][j],points[i][k],points[i+1][k],points[i+1][j]];
  const angle=(j+.5)*Math.PI*2/n;
  faces.push({verts,band:(rings[i].band+rings[i+1].band)*.5,side:Math.cos(angle),elevation:Math.sin(angle)});
 }
 const mesh={points,faces};cache.set(key,mesh);return mesh;
}
function paintForm(profile,n,turn,paint,soft=false,refine=false){
 const mesh=form(profile,n,refine);
 const transformed=new Map();
 for(const ring of mesh.points)for(const a of ring)transformed.set(a,{pos:turn(a.pos)});
 for(const f of mesh.faces){
  const world=f.verts.map(a=>transformed.get(a));
  const points=world.map(t=>t.pos),[a,b,c]=points;
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const normal=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const l=Math.hypot(...normal);
  if(l<.00001||dot(normal,[camera.pos[0]-a[0],camera.pos[1]-a[1],camera.pos[2]-a[2]])<=0)continue;
  const shade=.85+.18*dot(normal,[-.35,.86,.36])/l;
  const skin=soft?world.map((t,i)=>{
   if(!t.color){
    const vert=f.verts[i];
    const tip=turn(vert.pos.map((x,k)=>x+vert.normal[k]*.012));
    const n=tip.map((x,k)=>x-t.pos[k]);
    const power=dot(n,[-.35,.86,.36])/Math.max(Math.hypot(...n),.001);
    t.color=tint(paint(vert),.85+.18*power);
   }
   return t.color;
  }):null;
  poly(points,tint(paint(f),shade),0,surface,skin);
 }
}
function marmot(r,portrait=false,outline=false){
 const firstPolygon=polygons.length;
 const p=position(r),[name,accent,bib]=r.info, fur='#9e7959';
 const engaged=r.meet;
 const mt=engaged?raceTime-engaged.beat.start:0, mr=engaged?engaged.beat.end-raceTime:0;
 const faceTo=engaged?smooth(mt/.38)*smooth(mr/.37):0;
 const hold=engaged?smooth((mt-.29)/.37)*smooth((mr-.13)/.35):0;
 const duo=engaged?position(actors[engaged.partner]):null;
 const opponent=duo?Math.atan2(duo.x-p.x,duo.z-p.z):p.direction;
 const delta=Math.atan2(Math.sin(opponent-p.direction),Math.cos(opponent-p.direction));
 const push=hold*Math.sin((mt-.56)*14.5)*(engaged?.side||0);
 const separation=duo?Math.hypot(duo.x-p.x,duo.z-p.z):0;
 const mx=duo?(duo.x+p.x)*.5:p.x,mz=duo?(duo.z+p.z)*.5:p.z;
 const stepIn=hold*(clamp((separation-.56)*.5,.18,.49)+push*.042);
 p.x+=Math.sin(opponent)*stepIn;p.z+=Math.cos(opponent)*stepIn;
 const soloT=clamp(raceTime-(r.soloStart||0),0,r.soloDuration||0);
 const edible=mode==='race'&&!engaged&&r.kind==='eat'&&r.left>0;
 const chew=edible?smooth((soloT-.25)/.29)*smooth(r.left/.31):0;
 const sushiHere=mode==='race'&&raceSushi.stage==='held'&&raceSushi.lane===r.i&&r.kind==='sushi'&&r.left>0;
 const nigiriHere=mode==='race'&&raceNigiri.stage==='held'&&raceNigiri.lane===r.i&&r.kind==='nigiri';
 const pickBite=nigiriHere?smooth(soloT/.18)*smooth((.39-soloT)/.20):0;
 const liftBite=nigiriHere?smooth((soloT-.16)/.32):0;
 const bitePose=nigiriHere?smooth(soloT/.35)*smooth(r.left/.23):0;
 const throwPose=mode==='race'&&raceNigiri.stage==='flying'&&raceNigiri.lane===r.i?smooth((raceTime-raceNigiri.launch)/.085)*smooth((raceNigiri.land-raceTime)/.36):0;
 const plateFlinch=mode==='race'&&raceTime<(r.plateUntil||0)?smooth((raceTime-r.plateHit)/.10)*smooth((r.plateUntil-raceTime)/.20):0;
 const pickRoll=sushiHere?smooth(soloT/.17)*smooth((.78-soloT)/.25):0;
 const liftRoll=sushiHere?smooth((soloT-.43)/.49):0;
 const snackSit=sushiHere?smooth((soloT-.43)/.48)*smooth(r.left/.29):0;
 const snackChew=sushiHere&&soloT>.86?Math.sin((soloT-.86)*28)*snackSit:0;
 const fright=mode==='race'&&!engaged&&r.kind==='beetle'&&r.left>0?smooth(soloT/.17)*smooth(r.left/.25):0;
 const reach=edible?smooth(soloT/.14)*smooth((.53-soloT)/.21):0;
 const far=Math.hypot(camera.pos[0]-p.x,camera.pos[2]-p.z);if(far>89)return;
 const lineupShot=portrait?.mode==='lineup',hero=!lineupShot&&(portrait||far<4.8),near=hero||far<14;
 const call=r.scold, flinch=call?.phase==='flinch'?Math.sin(Math.PI*clamp((raceTime-call.start)/.30,0,1)):0;
 const nap=call?.phase==='nap'?smooth((raceTime-call.napStart)/.39)*smooth((call.until-raceTime)/.38):0;
 const alert=smooth(r.stop);
 const sprint=mode==='race'&&!engaged?smooth(r.rushPose||0)*(1-alert)*(1-fright):0;
 const choosePose=!portrait&&mode==='ready'&&r.i===picked&&selectionPose?previewPose(selectionPose.name,now-selectionPose.at):null;
 const cue=choosePose?selectionPose.name:'',cw=choosePose?.weight||0,ct=choosePose?.age||0;
 const relaxed=cue==='daydream'?cw:0,raise=cue==='paws-up'?cw:0,scratch=cue==='scratch'?cw:0;
 const aside=cue==='look-away'?cw*selectionPose.side:0;
 const idle=mode==='ready'?(standPreview&&r.i===picked?.92:.11)+Math.sin(now*2+r.phase)*.025:
 engaged?faceTo*.93:edible?chew*.73:sushiHere?snackSit*.79:nigiriHere?bitePose*.77:throwPose?throwPose*.65:plateFlinch?.82*plateFlinch:['sushi','sulk'].includes(r.kind)?0:flinch?flinch*.67:fright?fright*.88:alert;
 const faceMode=portrait?.mode, mealPortrait=faceMode==='sushi'||faceMode==='eat'||faceMode==='trick';
 const reactionStand=raise>.001?mix(idle,.76,raise):scratch>.001?mix(idle,.66,scratch):relaxed>.001?mix(idle,.25,relaxed):idle;
 const stand=portrait?(lineupShot?.08:mealPortrait?.79:.86):mix(reactionStand,.96,sprint)*(1-nap);
 const stride=clamp(r.speed/6,0,1),cycle=r.step*1.30;
 const gather=Math.sin(cycle*2),beam=Math.sin(cycle*2+.65);
 const bob=(.032+.031*gather)*stride*(1-stand)+Math.sin(now*2.6+r.phase)*.008*(.4+stand)+sprint*(.034+.052*Math.abs(Math.sin(cycle)))+.13*flinch+.085*plateFlinch-.094*nap+.025*raise*Math.sin(ct*9.4)-.027*relaxed;
 const heading=p.direction+delta*faceTo+.58*nap,cs=Math.cos(heading),sn=Math.sin(heading);
 const angle=1.29*stand+.062*beam*stride*(1-stand)+push*.081-.25*reach-.31*pickRoll-.30*pickBite+.12*fright-sprint*.085+.16*flinch-.13*nap, c=Math.cos(angle),s=Math.sin(angle);
 const coat=coatMix(fur,'#3d373a',.21), throat=coatMix(accent,bib,.36);
 const dark=coatMix(fur,'#2b2428',.64), hood=coatMix(fur,'#373036',.40);
 const patch=coatMix(hood,'#e1c8a4',.52), pads=coatMix(dark,fur,.16);
 const toWorld=([x,y,z])=>v(p.x+cs*x+sn*z,y,p.z-sn*x+cs*z);
 const spine=([x,y,z])=>{
  const dy=(y-.40)*(1-.35*nap),dz=(z+.63)*(1+.034*gather*stride*(1-stand));
  return [x*(1+.033*stand), Math.max(.045,.40+c*dy+s*dz+bob), -.63+c*dz-s*dy];
 };
 const paintBody=f=>{
  const underside=clamp((-f.elevation-.14)*1.23,0,1);
  const collar=smooth((f.band-4)/5)*smooth((Math.abs(f.side)-.33)/.64);
  const frosted=.042+.15*smooth((f.elevation+.15)/1.15)+.13*collar;
  const top=coatMix(coat,'#e2d0b9',frosted);
  const mantle=clamp((f.band-2)/6,0,1);
  // Same belly and throat markings on every racer; only their hue changes.
  return coatMix(top,throat,underside*(.64+.32*mantle));
 };
 if(!portrait){
 disc(p.x,.035,p.z-.04,.59,.91,'#10231e52',.15,.2);
 if(r.i===picked)disc(p.x,.07,p.z,.72,.90,bib+'9c',.08,.2);
 if(sprint>.38){
  for(let i=0;i<3;i++){
   const t=(now*6+i/3)%1;
   const [x,_,z]=toWorld([Math.sin(i*7+cycle)*.16,.025,-.63-t*.66]);
   disc(x,.061,z,(.047+t*.074)*sprint,(.027+t*.043)*sprint,'#ead0a1'+Math.round((1-t)*130).toString(16).padStart(2,'0'),0,.22);
  }
 }
 const tailSide=Math.sin(cycle*.66+r.phase)*.09*stride*(1-stand)+push*.035;
 paintForm(tailProfile,near?12:8,([x,y,z])=>toWorld([x+tailSide*clamp((-.79-z)*1.6,0,1),y+bob*.5,z+.07*stand]),f=>coatMix(dark,coat,.30+Math.max(0,f.elevation)*.32),near);
 }
 paintForm(bodyProfile,hero?26:near?20:12,pt=>toWorld(spine(pt)),paintBody,near,hero);
 const neck=spine([0,.780,.645]);neck[1]-=.11*nap;
 const look=portrait?0:aside*(.84+.10*Math.sin(ct*2.6))+relaxed*.17+(nap>0?.25*nap:engaged?.056*push:stand*Math.sin(now*5.6+r.phase)*.46*(1-chew)*(1-fright)*(1-snackSit)+.037*Math.sin(cycle+r.phase)*stride*(1-stand))*(1-.84*cw);
 const roll=-.19*stand+.045*beam*stride*(1-stand)+reach*.46+.15*chew+.075*Math.sin(soloT*30)*chew-.24*hold+.10*push-.24*fright-.12*sprint-.19*flinch+.22*nap+.19*snackSit+.051*snackChew+.29*pickRoll+.19*Math.abs(aside)-.21*relaxed+.09*scratch,hc=Math.cos(look),hs=Math.sin(look),tc=Math.cos(roll),ts=Math.sin(roll);
 // Keep the rear connection to the neck and shorten the face forward of the eyes.
 const headDepth=z=>z>0?.70:.96;
 const placeHead=([x,y,z])=>{
  const yp=y*(y>0?1.075:1.06),zp=z*headDepth(z);
  const yy=tc*yp-ts*zp,zz=ts*yp+tc*zp;
  return [neck[0]+hc*x+hs*zz,neck[1]+yy,neck[2]-hs*x+hc*zz];
 };
 const face=(args,seg,bands)=>{
  const [x,y,z,a,b,d,col,tilt=0]=args;
  ellipse(p,heading,[...placeHead([x,y,z]),a,b,d*headDepth(z),col,tilt+roll],hero?Math.max(seg,12):seg,hero?Math.max(bands,6):bands,near)
 };
 const mouth=placeHead([0,-.116,.362]);
 const length=sushiHere?.57*(1-.74*smooth((soloT-.95)/1.51)):0;
 const rollY=.117;
 const lifting=sushiHere?pathPoint(raceSushi.s,lane(r.i),rollY):null;
 const localGround=lifting?[cs*(lifting[0]-p.x)-sn*(lifting[2]-p.z),rollY,
  sn*(lifting[0]-p.x)+cs*(lifting[2]-p.z)]:null;
 const held=sushiHere?localGround.map((n,i)=>mix(n,[mouth[0],mouth[1]-.043-length*.42+.01*snackChew,mouth[2]+.038][i],liftRoll)):null;
 if(!portrait){
 const foot=(slot,front)=>{
  const phase=cycle+(slot===1?Math.PI:0)+(front?.72*Math.PI:0);
  const motion=stride*(1-stand), lift=Math.max(0,Math.cos(phase))*.160*motion;
  const fi=slot*(front?.255:.29),strideZ=Math.sin(phase)*.245*motion;
  const running=[fi,.087+lift,(front?.37:-.59)+strideZ];
  const upright=front?[slot*.234,.76+Math.sin(now*4+r.phase+slot)*.023,-.10]:[slot*.326,.08,-.71];
  const base=running.map((n,i)=>mix(n,upright[i],stand));
  if(sprint>0){
   const x=cycle+(slot===1?Math.PI:0), swing=Math.sin(x), up=Math.max(0,Math.cos(x));
   // Only the rear paws strike the track. The forepaws swing counter to the rear stride.
   const dashPaw=front?[slot*.195,.97+.10*swing,-.19-.233*swing]:
        [slot*.218,.079+.22*up,-.635+.318*swing];
   for(let k=0;k<3;k++)base[k]=mix(base[k],dashPaw[k],sprint);
  }
  if(nap>0){
   const lying=front?[slot*.235,.064,.56]:[slot*.31,.082,-.65];
   for(let k=0;k<3;k++)base[k]=mix(base[k],lying[k],nap);
  }
  if(front){
   if(raise>0){
    const wiggle=panMotion.matches?0:Math.sin(ct*10+slot*.65);
    const up=[slot*(.375+.025*wiggle),mouth[1]+.25+.023*wiggle,mouth[2]+.035];
    for(let k=0;k<3;k++)base[k]=mix(base[k],up[k],raise);
   }else if(scratch>0){
    const rub=panMotion.matches?0:Math.sin(ct*29+slot*1.18);
    const hand=spine([slot*(.20+.028*rub),.056,-.17+.099*rub]);
    hand[2]+=.08;hand[1]+=.045;
    for(let k=0;k<3;k++)base[k]=mix(base[k],hand[k],scratch);
   }else if(hold>0){
    // Match both forepaws to a shared contact plane rather than shadowboxing.
    const press=.080+push*.061+slot*Math.sin(mt*13.4)*.039;
    const wx=mx+cs*slot*.14+sn*press-p.x,wz=mz-sn*slot*.14+cs*press-p.z;
    const hand=[cs*wx-sn*wz,1.24+push*.06+slot*Math.sin(mt*14.5)*.055,sn*wx+cs*wz];
    for(let k=0;k<3;k++)base[k]=mix(base[k],hand[k],hold);
   }else if(sushiHere){
    const holdRoll=smooth(soloT/.30)*smooth(r.left/.26);
    const grasp=[held[0]+slot*mix(Math.max(.067,length*.32),.10,liftRoll),held[1]-.018,held[2]-.015];
    for(let k=0;k<3;k++)base[k]=mix(base[k],grasp[k],holdRoll);
   }else if(throwPose>0){
    const hand=[mouth[0]+slot*.35,mouth[1]-.15,mouth[2]+.33];
    for(let k=0;k<3;k++)base[k]=mix(base[k],hand[k],throwPose);
   }else if(nigiriHere||plateFlinch>0){
    const hand=[mouth[0]+slot*.116,mix(.20,mouth[1]-.14,liftBite||plateFlinch),mouth[2]+.015];
    const weight=nigiriHere?smooth(soloT/.24)*smooth(r.left/.19):plateFlinch*.88;
    for(let k=0;k<3;k++)base[k]=mix(base[k],hand[k],weight);
   }else if(chew>0||fright>0){
    const bite=fright?[mouth[0]+slot*.103,mouth[1]-.068,mouth[2]+.040]:
                    [mouth[0]+slot*.073,mouth[1]-.100+Math.sin(soloT*28+slot*.3)*.009,mouth[2]-.017];
    for(let k=0;k<3;k++)base[k]=mix(base[k],bite[k],Math.max(chew,fright));
   }
  }
  return base
 };
 for(const side of [-1,1])for(const front of [false,true]){
  const base=foot(side,front);
  const root=spine([side*(front?.322:.365),front?.48:.44,front?.31:-.57]);
  if(!front){
   const thigh=spine([side*.395,.44,-.55]);
   ellipse(p,heading,[...thigh,.185,.211,.276,coatMix(coat,throat,.18),-angle],near?12:8,near?7:5,near);
  }
  const m=[mix(base[0],root[0],.55),mix(base[1],root[1],.55),mix(base[2],root[2],.55)];
  const dy=root[1]-base[1],dz=root[2]-base[2];
  if(front){
   const sleeve=coatMix(coat,throat,.40+.20*stand);
   const dx=base[0]-root[0],ay=-dy,az=-dz,len=Math.hypot(dx,ay,az)||1;
   const side=Math.hypot(ay,az)||1, by=az/side,bz=-ay/side;
   const ux=(az*by-ay*bz)/len,uy=dx*bz/len,uz=-dx*by/len;
   paintForm(forelimbProfile,near?12:8,([x,y,z])=>toWorld([
    root[0]+dx*z+ux*x,root[1]+ay*z+uy*x+by*y,root[2]+az*z+uz*x+bz*y
   ]),f=>coatMix(sleeve,pads,smooth((f.band-2.1)/4.2)*.73),near,hero);
  }else ellipse(p,heading,[...m,.132,Math.max(.12,Math.hypot(dy,dz)*.56),.149,
   coatMix(dark,coat,.47),Math.atan2(dz,dy)],near?12:7,near?7:5,near);
  const curl=front?stand*1.05-raise*.57+scratch*.28+.30*fright+.15*snackSit-.44*sprint:.04;
  ellipse(p,heading,[...base,front?.093:.114,.066,front?.154:.192,front?coatMix(coat,pads,.84):pads,curl],near?10:7,near?6:4,near);
  if(far<18){
   for(let k=-1;k<=1;k++)ellipse(p,heading,[base[0]+k*.037,base[1]-.009,base[2]+(front?.129:.161)*Math.cos(curl),.016,.025,.045,coatMix(dark,bib,.22),curl],5,3);
  }
 }
 }
 paintForm(headProfile,hero?28:near?22:14,pt=>toWorld(placeHead(pt)),f=>{
  const lip=smooth((.22-f.elevation)/.48)*clamp((f.band-2)*.16-f.elevation*.16,0,.61);
  const brow=.22*smooth(1-Math.abs(f.band-4))*smooth((f.elevation-.79)/.21)*smooth((.35-Math.abs(f.side))/.35);
  const tone=coatMix(hood,coat,.15+Math.max(0,-f.elevation)*.39);
  const cheek=clamp((Math.abs(f.side)-.61)*2.2,0,.72)*clamp((.17-f.elevation)*2.6,0,.93)*smooth((f.band-1.5)/1.2)*smooth((5.2-f.band)/1.2);
  const edge=clamp((.43-Math.abs(f.side))*4.2,0,1)*clamp((f.elevation-.81)*7,0,1);
  const forehead=.58*smooth(1-Math.abs(f.band-4.5)/2)*edge;
  return coatMix(coatMix(tone,patch,Math.max(lip,brow)),throat,Math.max(cheek,forehead));
 },near,hero);
 for(const side of [-1,1]){
  face([side*.193,.142,-.135,.073,.080,.058,hood,-.11],7,5);
  face([side*.212,.157,-.091,.041,.041,.021,coatMix(dark,bib,.31),-.11],6,4);
 }
 // Fur-covered jaw, split upper lip and two incisors on the upper jaw.
 const jawOpen=portrait?(lineupShot?.019:faceMode==='shock'?.093:mealPortrait?.030:.065):(.010+.015*Math.abs(snackChew)+.018*chew+.034*fright+.023*flinch)*(1-nap);
 const muzzle=coatMix(hood,'#d5bca1',.45), chin=coatMix(muzzle,'#dac1a2',.19);
 face([0,-.142-jawOpen*.60,.292,.133,.060,.108,chin,.10],10,5);
 for(const side of [-1,1]){
  face([side*.058,-.101,.338,.070,.056,.067,muzzle,-.13],8,5);
 }
 face([0,-.042,.394,.081,.038,.043,'#372e2c',-.13],9,5);
 face([0,-.148-jawOpen*.55,.354,.082,.018+jawOpen*.63,.064,'#3b2926',.08],9,5);
 if(far<23){
  // Rounded corners without a round "ball" silhouette. Rear vertices sit inside the lip.
  for(const side of [-1,1]){
   const lx=side*.022, half=.018, top=-.137;
   const outline=[[-half,.003],[half,.003],[half,-.033],[half*.68,-.049],[-half*.65,-.049],[-half,-.037]];
   const enamel=side===1?'#cdb88f':'#deca9e';
   const front=outline.map(([x,y])=>toWorld(placeHead([lx+x,top+y,.410+(y+.038)*.16])));
   const back=outline.map(([x,y])=>toWorld(placeHead([lx+x,top+y,.385+(y+.038)*.16])));
   poly(front,enamel,-.013);
   for(let j=0;j<front.length;j++){const k=(j+1)%front.length;poly([front[j],front[k],back[k],back[j]],tint(enamel,j===2||j===3?.78:.87));}
  }
 }
 const blink=!portrait&&(nap>.52||Math.sin(now*1.44+r.phase*16)>.995);
 const eyeY=.051,eyeZ=.172,open=portrait?(faceMode==='shock'?.055:mealPortrait?.021:.041):clamp(.024+.012*alert+.019*fright+.014*flinch-.006*snackSit-.015*relaxed+.012*raise,.010,.059);
 const eyeSkin=(side,y,z,relief)=>{
  const idx=headProfile.findIndex(row=>row[0]>=z);
  const a=headProfile[idx-1],b=headProfile[idx];
  const t=(z-a[0])/(b[0]-a[0]),mid=mix(a[1],b[1],t),h=mix(a[3],b[3],t),w=mix(a[2],b[2],t);
  const x=w*Math.sqrt(Math.max(0,1-Math.pow((y-mid)/h,2)));
  return toWorld(placeHead([side*(x+relief),y,z]));
 };
 const eyePatch=(side,outline,col,relief)=>{
  poly(outline.map(([z,y])=>eyeSkin(side,eyeY+y,eyeZ+z,relief)),col,-.029-relief*.7);
 };
 for(const side of [-1,1]){
  // Paint eyelids and pupil on the head surface, not on protruding spheres.
  const mid=eyeSkin(side,eyeY,eyeZ,0);
  const lookNormal=toWorld(placeHead([side*.95,.22,.55])).map((x,i)=>x-toWorld(placeHead([0,0,0]))[i]);
  if(dot(lookNormal,camera.pos.map((x,i)=>x-mid[i]))<.010)continue;
  eyePatch(side,[[-.064,.004],[-.038,.029],[.015,.038],[.055,.020],[.068,-.005],[.047,-.026],[-.020,-.030],[-.054,-.018]],
   coatMix(hood,'#312a2b',.29),.008);
  const e=blink?.004:open;
  eyePatch(side,[[-.052,-.001],[-.034,e*.48],[-.013,e*.64],[.014,e*.61],[.038,e*.42],
   [.055,-.003],[.041,-e*.60],[.018,-e*.88],[-.005,-e],[-.030,-e*.78],[-.044,-e*.47]],'#302627',.013);
  eyePatch(side,[[-.064,.004],[-.038,.032],[.015,.041],[.057,.020],[.062,-.002],[.037,e*.42],
   [.014,e*.60],[-.013,e*.62],[-.034,e*.45]],coatMix(hood,coat,.45),.014);
  if(!blink&&far<12)eyePatch(side,[[.019,.002],[.030,.003],[.032,-.003],[.025,-.008],[.018,-.005]],'#c3b194',.016);
 }
 if(outline)pickedPolys=polygons.slice(firstPolygon).filter(f=>f.layer===1);
 if(chew>.18){
  const stalk=[mouth[0],mouth[1]-.09,mouth[2]+.016];
  ellipse(p,heading,[...stalk,.027,.022,.092,'#4d7a40',-.57+Math.sin(soloT*28)*.06],6,3);
 }
 if(sushiHere&&r.left>.15){
  drawRoll(toWorld,held,length,.117,.26*(1-liftRoll)+.12*snackSit,liftRoll*.88);
 }
 if(nigiriHere){
  const start=pathPoint(raceNigiri.s,lane(r.i),.13);
  const place=toWorld([mouth[0],mouth[1]-.14,mouth[2]+.055]);
  const [x,y,z]=start.map((n,i)=>mix(n,place[i],liftBite));
  nigiriModel({x,z},heading,y,soloT<.59);
 }
 if(mealPortrait){
  const wrap=faceMode==='sushi';
  const serve=[mouth[0],mouth[1]-(wrap?.216:.105),mouth[2]+.048];
  for(const side of [-1,1]){
   ellipse(p,heading,[serve[0]+side*(wrap?.105:.077),serve[1]-.035,serve[2]-.021,.078,.101,.086,pads,.48],7,5);
  }
  if(faceMode==='trick'){
   const [x,y,z]=toWorld([serve[0],serve[1]-.13,serve[2]+.10]);
   nigiriModel({x,z},heading,y,true);
  }else if(wrap)drawRoll(toWorld,serve,.43,.094,.44,.84);
  else{
   const [x,y,z]=serve;
   for(let k=-1;k<=1;k++){
    const points=[[x+.025*k,y-.070,z],[x+.030*k+.020,y-.063,z+.020],[x+.064*k,y+.072+.023*k,z+.051]];
    poly(points.map(toWorld),k===0?'#a2ab64':'#537f43',-.025);
   }
  }
 }
 if(portrait)return;
 if(r.i===picked&&mode==='ready'&&selectionSpark){
  const age=now-selectionSpark.at;
  if(age<.72){
   const star=see(toWorld(spine([0,.66,.06])));
   if(star)drawPickSparkles.push({p:star,age,color:r.info[2]});
  }
 }
 const anchor=see(toWorld(placeHead([0,.44,.03])));
 if(anchor){
  if(mode==='ready')hit.push({i:r.i,x:anchor[0],y:anchor[1]+13});
  if(r.i===picked||alert>.62||flinch>.2)rings.push({p:anchor,picked:r.i===picked,alert:(flinch>.2||fright>.35||alert>.62&&!chew&&!engaged&&!sushiHere&&!nap&&call?.phase!=='boost')&&mode==='race',nap:nap>.56,name,tag:r.info[2]});
 }
}
// Small end caps and fillings are geometry, so they remain visible from orbiting cameras.
function drawRoll(toWorld,center,length,radius,twist=0,vertical=0){
 const c=Math.cos(twist),s=Math.sin(twist),ct=Math.cos(vertical*Math.PI*.5),st=Math.sin(vertical*Math.PI*.5);
 const pt=(x,y,z)=>{
  const u=ct*x-st*y,w=st*x+ct*y;
  return toWorld([center[0]+c*u+s*z,center[1]+w,center[2]-s*u+c*z]);
 };
 const palette=['#253829','#293d2a','#172e24','#203625'];
 const ring=(x,r)=>Array.from({length:10},(_,i)=>pt(x,Math.cos(i*Math.PI/5)*r,Math.sin(i*Math.PI/5)*r));
 const lo=ring(-length*.5,radius),hi=ring(length*.5,radius);
 for(let i=0;i<10;i++){
  const k=(i+1)%10;poly([lo[i],hi[i],hi[k],lo[k]],palette[i%4]);
 }
 for(const sign of [-1,1]){
  const ex=sign*length*.5;
  poly(ring(ex+sign*.002,radius),'#203024');
  poly(ring(ex+sign*.005,radius*.84),'#fff0d1');
  const fillings=[[-.032,.016,'#cf613c'],[.026,.022,'#e1a941'],[.017,-.035,'#5f9a49']];
  for(const [dh,dz,tint] of fillings){
   const bits=Array.from({length:6},(_,i)=>pt(ex+sign*.009,dh+Math.cos(i*Math.PI/3)*.027,dz+Math.sin(i*Math.PI/3)*.027));
   poly(bits,tint);
  }
 }
}
function drawCourseSushi(){
 const b=raceSushi;
 if(!b||!['ground','dropped'].includes(b.stage))return;
 const [x,_,z]=pathPoint(b.s,lane(b.lane)),yaw=Math.atan2(course.curve(b.s+.1)-course.curve(b.s-.1),.20);
 const c=Math.cos(yaw),s=Math.sin(yaw);
 disc(x,.04,z,.34,.17,'#302c2254',.02,.2);
 drawRoll(([a,y,d])=>v(x+c*a+s*d,y,z-s*a+c*d),[0,.117,0],b.remaining||.57,.117,.26);
}
function nigiriModel(p,heading,y,food,tilt=0){
 ellipse(p,heading,[0,y-.065,0,.265,.045,.345,'#4485a8',tilt],10,3);
 ellipse(p,heading,[0,y-.042,0,.225,.032,.296,'#cce9ee',tilt],10,3);
 if(!food)return;
 ellipse(p,heading,[0,y+.030,0,.136,.078,.222,'#fff2d1',0],8,4);
 ellipse(p,heading,[0,y+.099,.009,.150,.049,.239,'#ed794d',0],8,4);
 for(const j of [-1,0,1]){
  ellipse(p,heading,[0,y+.139-.008*Math.abs(j),j*.085,.112,.012,.014,'#ffbc87',0],6,3);
 }
}
function drawNigiri(){
 const b=raceNigiri;
 if(b.stage==='ground'){
  const [x,y,z]=pathPoint(b.s,lane(b.lane),.095);
  nigiriModel({x,z},position(actors[b.lane]).direction,y,true);
 }else if(b.stage==='flying'){
  const t=clamp((raceTime-b.launch)/(b.land-b.launch),0,1),src=position(actors[b.lane]);
  for(const i of b.targets){
   const dst=position(actors[i]), x=mix(src.x,dst.x,t),z=mix(src.z,dst.z,t);
   nigiriModel({x,z},src.direction+t*9,1.10+1.25*Math.sin(t*Math.PI)-t*.38,false,t*6);
  }
 }else if(b.hit?.length&&raceTime-b.impact<.36){
  const t=clamp((raceTime-b.impact)/.36,0,1);
  for(const i of b.hit){
   const p=position(actors[i]), x=p.x+(i%2===0?1:-1)*.62*t;
   nigiriModel({x,z:p.z+.45*t},p.direction+t*5,.06+.65*(1-t)+.48*Math.sin(t*Math.PI),false,2+t*6);
  }
 }
}
function drawBeetle(){
 const b=raceBeetle;
 if(!b||!['drop','fly'].includes(b.stage))return;
 const t=raceTime-b.start, fly=b.stage==='fly', away=b.lane>2?1:-1;
 const h=fly?.06+.58*t+3.8*t*t:.11+1.40*Math.pow(clamp(1-t/.34,0,1),2);
 const [x,_,z]=pathPoint(b.s+(fly?.35*t:0),lane(b.lane)+(fly?away*(.58*t+2.85*t*t):0));
 const origin={x,z}, yaw=(fly?away*.97:.35)+t*.9;
 const bug=(args,n=7,k=4)=>ellipse(origin,yaw,args,n,k);
 disc(x,.046,z,.18,.22,'#1c252c54',.06,.2);
 bug([0,h+.058,-.04,.115,.080,.165,'#653b28']);
 bug([0,h+.073,.081,.087,.069,.087,'#412b22']);
 bug([0,h+.087,.155,.062,.053,.071,'#332620']);
 bug([0,h+.135,.211,.019,.025,.079,'#372a24'],6,3);
 const by=Math.sin(yaw),bx=Math.cos(yaw);
 const vtx=(a,y,w)=>v(x+bx*a+by*w,h+y,z-by*a+bx*w);
 poly([vtx(-.017,.144,.213),vtx(.018,.144,.213),vtx(.039,.208,.253),vtx(-.031,.199,.252)],'#403027');
 for(const side of [-1,1]){
  if(fly){
   const flap=Math.sin(t*97)*.090;
   poly([vtx(0,.139,.018),vtx(side*.235,.14+flap,-.144),vtx(side*.18,.14+flap*.8,-.288),vtx(side*.045,.120,-.107)],'#ebc497a8');
  }else for(let k=-1;k<=1;k++){
   const q=k*.079;
   poly([vtx(side*.073,.055,q),vtx(side*.15,.029,q-.027),vtx(side*.169,.027,q-.005),vtx(side*.082,.066,q+.014)],'#43312a');
  }
 }
}
function tracePoly(out,p){
 out.beginPath();out.moveTo(...p[0]);for(let i=1;i<p.length;i++)out.lineTo(...p[i]);out.closePath();
}
function silhouetteOutline(faces){
 if(!faces.length)return null;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,z=-Infinity;
 for(const {p,z:d} of faces){
  z=Math.max(z,d);
  for(const [x,y] of p){
   minX=Math.min(minX,x);minY=Math.min(minY,y);
   maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  }
 }
 const radius=Math.max(1,Math.min(3,Math.round(1.60*canvas.width/Math.max(1,canvas.clientWidth))));
 const a=Math.max(0,Math.floor(minX)-radius-2),b=Math.max(0,Math.floor(minY)-radius-2);
 const width=Math.min(canvas.width,Math.ceil(maxX)+radius+2)-a;
 const height=Math.min(canvas.height,Math.ceil(maxY)+radius+2)-b;
 if(width<=0||height<=0)return null;
 for(const c of [outlineMask,outlineInk])if(c.width!==width||c.height!==height){c.width=width;c.height=height}
 maskCtx.setTransform(1,0,0,1,0,0);maskCtx.clearRect(0,0,width,height);
 maskCtx.setTransform(1,0,0,1,-a,-b);maskCtx.fillStyle='#fff';maskCtx.strokeStyle='#fff';
 maskCtx.lineWidth=.62;maskCtx.lineJoin='round';
 for(const {p} of faces){tracePoly(maskCtx,p);maskCtx.fill();maskCtx.stroke();}
 inkCtx.clearRect(0,0,width,height);inkCtx.globalCompositeOperation='source-over';
 for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
  if(x*x+y*y<=radius*radius+1)inkCtx.drawImage(outlineMask,x,y);
 }
 inkCtx.globalCompositeOperation='destination-out';inkCtx.drawImage(outlineMask,0,0);
 inkCtx.globalCompositeOperation='source-over';
 return {a,b,z:z+.025};
}
function drawOutline(out,edge){
 const alpha=out.globalAlpha;out.globalAlpha=alpha*.91;
 out.drawImage(outlineInk,edge.a,edge.b);out.globalAlpha=alpha;
}
const colorVector=new Map();
function rgb(col){
 if(!colorVector.has(col)){
  const n=parseInt(col.slice(1),16);
  colorVector.set(col,[(n>>16)&255,(n>>8)&255,n&255]);
 }
 return colorVector.get(col);
}
function skinFill(out,p,skin,fallback){
 if(!skin||skin.every(c=>c===skin[0]))return skin?.[0]||fallback;
 const cs=skin.map(rgb),n=p.length;
 let a=0,b=1,dist=0;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  const dx=p[j][0]-p[i][0],dy=p[j][1]-p[i][1],d=dx*dx+dy*dy;
  const cd=Math.hypot(...cs[i].map((x,k)=>x-cs[j][k]));
  if(d>.40&&cd>dist){dist=cd;a=i;b=j}
 }
 if(dist<1)return fallback;
 // Fit the direction using all vertices, rather than following a polygon diagonal.
 const c=cs[a].map((x,i)=>cs[b][i]-x), ts=cs.map(k=>dot(k.map((x,i)=>x-cs[a][i]),c)/(dist*dist));
 const mx=p.reduce((s,k)=>s+k[0],0)/n,my=p.reduce((s,k)=>s+k[1],0)/n,mt=ts.reduce((s,k)=>s+k,0)/n;
 let xx=0,yy=0,xy=0,xt=0,yt=0;
 for(let i=0;i<n;i++){const x=p[i][0]-mx,y=p[i][1]-my,t=ts[i]-mt;xx+=x*x;xy+=x*y;yy+=y*y;xt+=x*t;yt+=y*t}
 const det=xx*yy-xy*xy,dx=p[b][0]-p[a][0],dy=p[b][1]-p[a][1],dc=dx*dx+dy*dy;
 const gx=det>.04?(yy*xt-xy*yt)/det:dx/dc,gy=det>.04?(xx*yt-xy*xt)/det:dy/dc,m=gx*gx+gy*gy;
 if(m<.000001)return fallback;
 const grad=out.createLinearGradient(mx-mt*gx/m,my-mt*gy/m,mx+(1-mt)*gx/m,my+(1-mt)*gy/m);
 grad.addColorStop(0,skin[a]);grad.addColorStop(1,skin[b]);
 return grad;
}
function paintPolys(out,edge=null){
 polygons.sort((a,b)=>a.layer-b.layer||b.z-a.z);
 for(const {p,color,skin,layer,z} of polygons){
  if(edge&&layer>=1&&z<=edge.z){drawOutline(out,edge);edge=null}
  tracePoly(out,p);
  const fill=skinFill(out,p,skin,color);
  if(skin){out.strokeStyle=fill;out.lineWidth=.58;out.lineJoin='round';out.stroke();}
  out.fillStyle=fill;out.fill();
 }
 if(edge)drawOutline(out,edge);
}
function cardPortrait(id,mode,side=0){
 const key=id+':'+mode+':'+side;
 if(portraitCache.has(key))return portraitCache.get(key);
 const img=document.createElement('canvas');img.width=148;img.height=96;
 const out=img.getContext('2d');
 const sample={i:id,info:entrants[id],s:0,speed:0,stop:1,step:0,phase:0,left:0};
 const p=position(sample);
 const d=p.direction+(side?side*.58:.29), sa=Math.sin(d),ca=Math.cos(d),pt=.09,sp=Math.sin(pt),cp=Math.cos(pt);
 const tx=p.x-.24*Math.sin(p.direction),tz=p.z-.24*Math.cos(p.direction),ty=mode==='sushi'||mode==='trick'?1.50:mode==='eat'?1.56:1.72,D=1.95;
 const saved=[camera,polygons,rings,surface,targetCanvas];
 try{
  camera={pos:v(tx+sa*cp*D,ty+sp*D,tz+ca*cp*D),front:v(-sa*cp,-sp,-ca*cp),
          right:v(ca,0,-sa),up:v(-sa*sp,cp,-ca*sp),focal:side?298:272};
  polygons=[];rings=[];surface=1;targetCanvas=img;
  marmot(sample,{mode});paintPolys(out);
 }finally{
  [camera,polygons,rings,surface,targetCanvas]=saved;
 }
 portraitCache.set(key,img);return img;
}
function clearSurprises(){
 surpriseDeck.length=0;startleSeen.length=0;delete startleSeen.meals;delete startleSeen.pair;delete startleSeen.plate;
 for(const lane of Object.values(surpriseLanes))lane.replaceChildren();
}
const captions={shock:'びっくりした',meal:'食事中',fight:'喧嘩だ！',trick:'寿司で妨害'};
function spawnSurprise(beat){
 const {id,partner,group,reason}=beat,card=document.createElement('div');
 const head=document.createElement('div'),labels=document.createElement('div'),stamp=document.createElement('span');
 const pair=group==='fight', ids=pair?[id,partner]:[id];
 card.className='surprise-card '+group;card.dataset.racer=String(id);
 card.dataset.racers=ids.join(',');card.dataset.reason=reason;
 head.className='surprise-face';
 labels.className='surprise-labels';
 for(const [k,i] of ids.entries()){
  const [name,color,pale]=entrants[i], src=cardPortrait(i,group==='meal'?reason:group,pair?(k===0?-1:1):0);
  const img=document.createElement('canvas');img.width=src.width;img.height=src.height;
  img.getContext('2d').drawImage(src,0,0);
  head.append(img);
  const label=document.createElement('span');label.className='surprise-label';
  label.textContent=name;label.style.setProperty('--lite',pale);labels.append(label);
  if(pair){const tint=coatMix('#101015',color,.37);card.style.setProperty(k===0?'--fight-a':'--fight-b',tint)}
 }
 stamp.className='surprise-word';stamp.textContent=captions[group];
 card.append(head,labels,stamp);
 surpriseLanes[group].append(card);
 const cue=musicApi?.cardCue(group,reason);if(cue)music?.playEffect(cue,true);
 surpriseDeck.unshift({card,group,until:now+(pair?1.86:1.67)});
 const older=surpriseDeck.filter(o=>o.group===group).slice(4);
 for(const old of older){old.card.remove();surpriseDeck.splice(surpriseDeck.indexOf(old),1);}
 if(group==='trick')addRaceNotice(entrants[id][0]+'、お皿で'+beat.hit+'匹を足止め！');
 if(group==='shock'&&id!==picked){
  addRaceNotice(entrants[id][0]+(reason==='beetle'?'、カブトムシにびっくり！':'、立ち止まった！'));
 }
}
function tickSurprises(){
 for(let k=surpriseDeck.length-1;k>=0;k--){
  const o=surpriseDeck[k];
  if(now>o.until+.22){o.card.remove();surpriseDeck.splice(k,1);continue}
  o.card.classList.toggle('exiting',now>o.until);
 }
 const slots={shock:0,meal:0,fight:0,trick:0};
 for(const o of surpriseDeck){
  const k=slots[o.group]++;
  if(o.slot!==k){o.slot=k;o.card.style.setProperty('--stack',String(k));o.card.style.zIndex=String(8-k);}
 }
}
function clearFeed(){raceFeed.length=0;$('notice').replaceChildren();}
function addRaceNotice(message){
 if(raceFeed[0]?.message===message)return;
 const line=document.createElement('div');
 line.className='race-note';line.textContent=message;
 $('notice').append(line);raceFeed.unshift({line,message,until:now+3.6});
 while(raceFeed.length>4)raceFeed.pop().line.remove();
}
function tickFeed(){
 for(let i=raceFeed.length-1;i>=0;i--){
  const row=raceFeed[i];
  if(now>row.until+.29){row.line.remove();raceFeed.splice(i,1);continue;}
  row.line.classList.toggle('expired',now>row.until);
 }
 for(const [slot,row] of raceFeed.entries()){
  if(row.slot===slot)continue;row.slot=slot;
  row.line.style.setProperty('--feed-slot',String(slot));
  row.line.style.zIndex=String(8-slot);
 }
}
function renderLineupPan(){
 const motion=mode==='count'?lineupPan(count,panMotion.matches):null;
 if(!motion){
  if(!panStrip.hidden){panStrip.hidden=true;panRefresh=-1;delete panStrip.dataset.focus;}
  return;
 }
 if(panStrip.hidden){panStrip.hidden=false;panDirty=true;}
 panStrip.style.opacity=String(motion.opacity);
 if(!panContext||!panDirty&&now-panRefresh<.031)return;
 panRefresh=now;
 if(panDirty){
  const w=panCanvas.clientWidth,h=panCanvas.clientHeight,scale=Math.min(1,500/Math.max(w,1));
  panCanvas.width=Math.max(1,Math.round(w*scale));panCanvas.height=Math.max(1,Math.round(h*scale));
  panDirty=false;
 }
 const w=panCanvas.width,h=panCanvas.height,first=position(actors[0]),last=position(actors[actors.length-1]);
 const angle=first.direction, s=Math.sin(angle),c=Math.cos(angle), pitch=.035, cp=Math.cos(pitch),sp=Math.sin(pitch);
 const focus=motion.lane*(actors.length-1),x=mix(first.x,last.x,motion.lane)+s*.56,z=mix(first.z,last.z,motion.lane)+c*.56;
 const focal=3.30*h, d=panMotion.matches?Math.max(2.65,focal*7.86/w):2.65;
 const reach=w*d/(2*focal*1.22)+.78, targetY=.88;
 const saved={camera,polygons,rings,surface,targetCanvas};
 const bg=panContext.createLinearGradient(0,0,0,h);
 bg.addColorStop(0,coatMix(course.ridge[0],'#142019',.66));
 bg.addColorStop(.53,coatMix(course.ridge[1],'#142019',.73));
 bg.addColorStop(1,'#161c14');
 panContext.fillStyle=bg;panContext.fillRect(0,0,w,h);
 panContext.fillStyle='#e6cc8041';panContext.fillRect(0,h*.80,w,1);
 try{
  camera={pos:v(x+s*cp*d,targetY+sp*d,z+c*cp*d),front:v(-s*cp,-sp,-c*cp),
   right:v(c,0,-s),up:v(-s*sp,cp,-c*sp),focal};
  polygons=[];rings=[];surface=1;targetCanvas=panCanvas;
  for(const r of actors)if(Math.abs(r.i-focus)<reach)marmot(r,{mode:'lineup'});
  paintPolys(panContext);
 }finally{
  ({camera,polygons,rings,surface,targetCanvas}=saved);
 }
 panStrip.dataset.focus=panMotion.matches?'all':actors[Math.round(focus)].info[0];
}
function paintPickSparkle(out,{p,age,color}){
 const reduced=panMotion.matches;
 const pulse=smooth(age/.09)*smooth((.72-age)/.31);
 const travel=reduced?.18:smooth(age/.72);
 const radii=[[22,-27,5],[-26,-14,4],[31,7,3],[-15,-39,4],[-34,5,3],[10,-38,3]];
 out.save();
 for(const [i,[dx,dy,size]] of radii.entries()){
  if(reduced&&i>2)break;
  const x=Math.round(p[0]+dx*(.78+.30*travel)),y=Math.round(p[1]+dy*(.78+.30*travel)-travel*6);
  const a=pulse*(i%2===0?1:.76);
  const n=Math.max(1,Math.round(size*(.55+.55*pulse)));
  out.globalAlpha=a*.30;out.fillStyle='#fff195';out.fillRect(x-1,y-n-2,3,2*n+5);out.fillRect(x-n-2,y-1,2*n+5,3);
  out.globalAlpha=a;out.fillStyle=i%3===2?color:'#fff8c1';out.fillRect(x,y-n,1,2*n+1);out.fillRect(x-n,y,2*n+1,1);
  out.fillRect(x-1,y-1,3,3);
 }
 out.restore();
}
function render(dt){
 const w=canvas.width,h=canvas.height,a=actors[picked],ap=position(a);
 const active=actors.filter(r=>!Number.isFinite(r.finished)), visible=active.length?active:actors;
 const pack=visible.map(position),zMin=Math.min(...pack.map(p=>p.z)),zMax=Math.max(...pack.map(p=>p.z));
 const lineup=mode==='ready'||mode==='count';
 const first=leaderFollow&&!lineup?frontCameraTarget(active,actors,leaderLock,raceTime):null;
 const targetLabel=$('camera-target');
 targetLabel.hidden=!leaderFollow;
 if(leaderFollow){
  const caption=first?'先頭カメラ：'+first.info[0]:'先頭カメラ：待機中';
  if(targetLabel.textContent!==caption)targetLabel.textContent=caption;
 }
 if(first)canvas.dataset.cameraFocus=String(first.i);else delete canvas.dataset.cameraFocus;
 const fp=first?position(first):null;
 const rival=a.meet?position(actors[a.meet.partner]):null;
 const blendPair=a.meet?smooth((raceTime-a.meet.beat.start)/.43)*smooth((a.meet.beat.end-raceTime)/.35)*.5:0;
 const portrait=facePreview&&lineup&&!wide;
 const preview=mode==='ready'&&selectionPose?previewPose(selectionPose.name,now-selectionPose.at):null;
 const inspect=!wide&&!drag&&!panMotion.matches&&preview?(.82*preview.weight):0;
 const baseX=portrait?ap.x+Math.sin(ap.direction)*.63:(wide||lineup)?pack.reduce((s,p)=>s+p.x,0)/pack.length:fp?fp.x:rival?mix(ap.x,rival.x,blendPair):ap.x;
 const baseZ=portrait?ap.z+Math.cos(ap.direction)*.63:(wide||lineup)?(zMin+zMax)/2:fp?fp.z:rival?mix(ap.z,rival.z,blendPair):ap.z;
 const guided=auto&&!drag&&!lineup;
 const director=guided?packShot(pack,now,fp,panMotion.matches):null;
 if(guided)canvas.dataset.cameraMode='auto-pack';else delete canvas.dataset.cameraMode;
 const alpha=1-Math.exp(-dt*(guided?5.2:wide?3.3:fp?5.4:7.5));
 const tx=mix(baseX,ap.x+Math.sin(ap.direction)*.10,inspect),tz=mix(baseZ,ap.z+Math.cos(ap.direction)*.10,inspect);
 camX=mix(camX,director?.x??tx,alpha);camZ=mix(camZ,director?.z??tz,alpha);
 camY=mix(camY,director?.y??(portrait?(standPreview?1.10:.86):wide?.35:mix(.95,1.18,inspect)),alpha);
 if(director){
  const turn=Math.atan2(Math.sin(director.yaw-yaw),Math.cos(director.yaw-yaw));
  yaw+=turn*(1-Math.exp(-dt*3.5));pitch=mix(pitch,director.pitch,1-Math.exp(-dt*3.0));
 }
 const base=w/h<.8?10.4:9.7;
 const focal=Math.min(w*.86,h*.72)*1.45,zoomPitch=wide&&!guided?Math.max(pitch,.69):pitch;
 if(director){
  const fit=packDistance(pack,{x:camX,y:camY,z:camZ},yaw,zoomPitch,w,h,focal,wide?base+3.2:base);
  const desired=fit+.28;
  // Widen promptly and tighten slowly so the last runner doesn't pop out.
  distance=Math.max(fit,mix(distance,desired,1-Math.exp(-dt*(desired>distance?8.0:1.45))));
 }else distance=mix(distance,portrait?(standPreview?4.65:3.1):wide?Math.max(17,(zMax-zMin)*.7+13):lineup?mix(13.6,7.4,inspect):base,alpha);
 const sa=Math.sin(yaw),ca=Math.cos(yaw),sp=Math.sin(zoomPitch),cp=Math.cos(zoomPitch);
 camera={pos:v(camX+sa*cp*distance,camY+sp*distance,camZ+ca*cp*distance),front:v(-sa*cp,-sp,-ca*cp),right:v(ca,0,-sa),up:v(-sa*sp,cp,-ca*sp),focal};
 hillLayer(clamp(h*.49-camera.focal*Math.tan(zoomPitch),h*.12,h*.55));
 polygons=[];rings=[];hit=[];pickedPolys=[];drawPickSparkles=[];surface=0;track();surface=1;decor();for(const r of actors)marmot(r,false,r.i===picked);drawCourseSushi();drawBeetle();drawNigiri();
 paintPolys(ctx,silhouetteOutline(pickedPolys));
 for(const star of drawPickSparkles)paintPickSparkle(ctx,star);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 for(const r of rings){
  const [x,y]=r.p;if(x>=10&&x<=w-10&&y>=0&&y<=h){
   if(r.nap){ctx.font='bold 17px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#11251e';ctx.strokeText('Zz',x+12,y-9);ctx.fillStyle='#eff1df';ctx.fillText('Zz',x+12,y-9)}
   if(r.alert){ctx.font='bold 21px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#11251e';ctx.strokeText('！',x,y-4);ctx.fillStyle='#fff6bc';ctx.fillText('！',x,y-4)}
   if(r.picked){const py=y-(r.alert?23:4);ctx.beginPath();ctx.moveTo(x-5,py-7);ctx.lineTo(x+5,py-7);ctx.lineTo(x,py+1);ctx.closePath();ctx.fillStyle=r.tag;ctx.fill();ctx.strokeStyle='#203c31';ctx.lineWidth=1;ctx.stroke()}
  }
 }
}
function size(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const f=Math.min(1,560/h,770/w);const nw=Math.max(1,Math.round(w*f)),nh=Math.max(1,Math.round(h*f));
 if(canvas.width!==nw||canvas.height!==nh){canvas.width=nw;canvas.height=nh}
}
addEventListener('resize',()=>{size();panDirty=true;});
function frame(ms){
 const dt=Math.min(.05,(ms-last)/1000||.016);last=ms;now+=dt;
 if(selectionSpark&&now-selectionSpark.at>=.72){selectionSpark=null;delete canvas.dataset.choiceSpark;}
 if(selectionPose&&!previewPose(selectionPose.name,now-selectionPose.at)){selectionPose=null;delete canvas.dataset.choicePose;}
 if(mode==='count'){
  count-=dt;
  const face=countFace(count);
  if(face==='GO!'){mode='race';music?.setPhase(musicApi.phaseFor(mode,false));raceTime=0;}
  showCount(face);
 }
 if(mode==='race'){
  // Use a 60 Hz simulation for repeatable event seeds on 30/60/120 Hz screens.
  raceDebt+=dt;
  let done=false;
  while(raceDebt>=1/60&&!done){
   raceDebt-=1/60;
   raceTime=++raceTicks/60;
   done=simulate(actors,raceTime,1/60,course.length,raceMeet,raceBeetle,raceSushi,raceRush,raceNigiri);
   for(const beat of newCutIns(actors,startleSeen,raceTime,raceNigiri))spawnSurprise(beat);
  }
  if(music)music.setPhase(musicApi.phaseFor(mode,actors.some(r=>Number.isFinite(r.finished))));
  if(raceTicks>36)showCount('');
  const a=actors[picked],pairReady=raceMeet.active&&raceTime-raceMeet.active.start>=.64;
  const eatingRace=actors.find(r=>r.kind==='sushi'&&r.left>0);
  const rollMeal=eatingRace&&raceTime-eatingRace.soloStart>=.92;
  const selfEvent=a.kind==='sushi'&&rollMeal?'sushiMeal':a.kind;
  const choiceEvent=a.scold?.phase==='flinch'?'scold':a.scold?.phase==='nap'?'nap':null;
  const event=choiceEvent||(a.meet?(pairReady?'spar':'meeting'):a.left>0?selfEvent:a.rushEnd&&a.rushPose>.67?'rush':pairReady?'other':eatingRace?'otherSushi':'');
  if(event!==previousNotice){
   let message='';
   if(event==='spar')message=a.info[0]+'と'+actors[a.meet.partner].info[0]+'、相撲中！';
   else if(event==='sushi'||event==='otherSushi')message=eatingRace.info[0]+'、恵方巻きを発見！';
   else if(event==='sushiMeal')message=a.info[0]+'、恵方巻きをもぐもぐ…';
   else if(event==='scold')message='コラッ！ '+a.info[0]+'がビクッ！';
   else if(event==='nap')message=a.info[0]+'、ふて寝…';
   else if(event==='rush')message=a.info[0]+'、二足ダッシュ！';
   else if(event==='beetle')message=a.info[0]+'「キャッ！」';
   else if(event==='eat')message=a.info[0]+'、草をもぐもぐ…';
   else if(event==='alert')message=a.info[0]+'、立ち止まった！';
   else if(event==='other')message=raceMeet.active.ids.map(i=>actors[i].info[0]).join('と')+'が取っ組み合い！';
   else if(['alert','eat','spar','beetle','sushi','sushiMeal','nap'].includes(previousNotice))message='走り出した！';
   if(message)addRaceNotice(message);
  }
  previousNotice=event;
  if(done)finish();
 }
 if(mode==='result')simulate(actors,raceTime,dt,course.length);
 if(now>hudTimer){hud();hudTimer=now+.12}
 tickSurprises();tickFeed();render(dt);renderLineupPan();requestAnimationFrame(frame);
}
size();reset();requestAnimationFrame(frame);
}
