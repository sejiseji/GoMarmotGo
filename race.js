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
 {name:'クローバー草原',length:177,curve:s=>7*Math.sin(s/15)+4*Math.sin(s/32),
  ground:'#637c57',haze:'#8e9e77',grass:['#586f4a','#7c8e5d','#4e684a'],dirt:['#bb9c78','#9d8e68','#c1a37f','#a88f6f'],
  ridge:['#a7b8b2','#849c94','#758e80','#778e73','#879878'],sky:['#7ca0ae','#d9d9b1'],sun:'#efe6bb',bloom:'#d4d4ac',decor:'flower'},
 {name:'こもれび峠',length:174,curve:s=>10*Math.sin(s/13)+3*Math.sin(s/5.9),
  ground:'#526c56',haze:'#798d75',grass:['#48634f','#6e8061','#3e5a4a'],dirt:['#ac9278','#89856a','#b29980','#977f69'],
  ridge:['#92a8a8','#708c89','#607d77','#657d70','#73897b'],sky:['#6d91a4','#c5d3b4'],sun:'#e4ddaf',bloom:'#c7b681',decor:'pine'},
 {name:'夕焼けの岩場',length:182,curve:s=>-9*Math.sin(s/13)+5*Math.sin(s/22),
  ground:'#8f735f',haze:'#b59777',grass:['#866a54','#ad8c64','#735a4e'],dirt:['#bd9377','#a7876a','#c69d7e','#ac826a'],
  ridge:['#b8a2ad','#a18491','#927482','#987b78','#ad8b7d'],sky:['#9188a1','#e1b79d'],sun:'#f6d2a4',bloom:'#e2c498',decor:'rock'}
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
const dashTimeScale=2;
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
   r.rushStart=time;r.rushEnd=time+dashTimeScale*(1.20+rush.draw()*.68);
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
    call.phase='boost';call.until=time+dashTimeScale*1.78;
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
// Fixed post-finish blocking. Ranks stay tied to the recorded finish order,
// regardless of who the player picked or where the racing camera was aimed.
const finishMarks=[[0,.88],[-1.77,.10],[1.77,.10],[-2.84,-1.65],[.92,-4.01],[2.84,-1.65]];
const winnerFoodNames=['キャベツ','小松菜','チンゲン菜','ブロッコリー','クローバー','野草','ニンジン','バナナ'];
function makeWinnerFood(seed){
 const q=rng(seed^0x59102C86), total=winnerFoodNames.length*6;
 return Array.from({length:total},(_,i)=>({kind:i%winnerFoodNames.length,side:(i+Math.floor(i/winnerFoodNames.length))%2?1:-1,
  phase:(i+.17+q()*.64)/total,rate:1/(2.35+q()*1.8),spread:.27+q()*.87,
  spin:(q()<.5?-1:1)*(.32+q()*.74),tilt:(q()-.5)*.78,scale:.72+q()*.46,drift:q()*Math.PI*2}));
}
function winnerFoodAt(drop,age,reduced=false,out={}){
 if(reduced){
  const col=drop.kind%2,row=Math.floor(drop.kind%4/2);
  out.u=.62+.105*row-.025*col;out.x=(drop.kind<4?-1:1)*(.56+.53*col+.075*row);
  out.angle=(drop.kind%4-1.5)*.24;out.alpha=.94;out.size=1;return out;
 }
 const elapsed=Math.max(0,age)*drop.rate+drop.phase,cycle=Math.floor(elapsed),u=elapsed-cycle;
 // Each fixed slot gets a different flutter on its next lap. No objects are spawned per lap.
 const wobble=drop.drift+cycle*2.39996+u*5.4;
 out.u=u;
 out.x=drop.side*(drop.spread*mix(1.13,.66,u)+.12*smooth(u*3))+.10*Math.sin(wobble);
 out.angle=drop.tilt+drop.spin*(u-.5)+.34*Math.sin(wobble+.60);
 out.alpha=1-smooth((u-.88)/.12);out.size=drop.scale*mix(.88,1.10,u);
 return out;
}
const rewardKey='go-marmot-rewards-v1';
const outfitOptions={glasses:{after:1,name:'メガネ'},mustache:{after:2,name:'ヒゲメガネ'},hat:{after:3,name:'黒ハット'},straw:{after:0,name:'麦わら帽子'},scarf:{after:0,name:'スカーフ'},crown:{after:0,name:'王冠'},shades:{after:0,name:'サングラス'},grass:{after:0,name:'腰蓑'}};
const specialOutfits=['straw','scarf','crown','shades','grass'];
const isSpecial=id=>specialOutfits.includes(id);
function outfitAllowed(completed,id){
 return typeof id==='string'&&Object.hasOwn(outfitOptions,id)&&completed>=outfitOptions[id].after;
}
const desiredAllowed=(completed,id)=>outfitAllowed(completed,id);
function effectiveOutfit(completed,id){return outfitAllowed(completed,id)?id:'';}
function raceRecord(data){
 const hits=Number.isSafeInteger(data?.hits)&&data.hits>0?data.hits:0;
 // At least one prior race is known for old saves; old misses were not counted.
 const races=Number.isSafeInteger(data?.races)&&data.races>0?data.races:0;
 const completed=Math.max(races,hits,data?.completed===true?1:0);
 const choice=typeof data?.outfit==='string'?data.outfit:data?.glasses===true?'glasses':'';
 const outfit=desiredAllowed(completed,choice)?choice:'';
 // Old saves and the original matching mode remain valid. Individual choices
 // are independent of the favorite racer and sanitized against free unlocks.
 const next={hits,races:completed,outfit};
 if(data?.outfitMode==='individual'||data?.outfitMode==='all'||Array.isArray(data?.individualOutfits)){
  next.outfitMode=data?.outfitMode==='individual'?'individual':'all';
  next.individualOutfits=entrants.map((_,i)=>{
   const value=Array.isArray(data?.individualOutfits)?data.individualOutfits[i]:outfit;
   return desiredAllowed(completed,value)?value:'';
  });
 }
 return next;
}
function selectedOutfits(profile){
 const r=raceRecord(profile);
 return (r.outfitMode==='individual'?r.individualOutfits:entrants.map(()=>r.outfit)).map(id=>effectiveOutfit(r.races,id));
}
function setOutfitMode(profile,mode){
 const r=raceRecord(profile);
 if(mode!=='all'&&mode!=='individual')return r;
 return {...r,outfitMode:mode,individualOutfits:r.individualOutfits||entrants.map(()=>r.outfit)};
}
function changeOutfit(profile,id,racer=null){
 const r=raceRecord(profile);
 if(id!==''&&!outfitAllowed(r.races,id))return r;
 if(r.outfitMode!=='individual'){
  return {...r,outfit:r.outfit===id?'':id};
 }
 if(!Number.isInteger(racer)||racer<0||racer>=entrants.length)return r;
 const a=r.individualOutfits.slice();
 a[racer]=a[racer]===id?'':id;
 return {...r,individualOutfits:a};
}
function recordFinish(profile,picked,winner,outfit){
 const next=raceRecord(profile),hit=picked===winner;
 if(next.races<Number.MAX_SAFE_INTEGER)next.races++;
 if(hit&&next.hits<Number.MAX_SAFE_INTEGER)next.hits++;
 const unlocked=Object.entries(outfitOptions).find(([,v])=>v.after===next.races)?.[0]||'';
 return {next,hit,unlocked,adjust:outfit==='glasses'};
}
const zeroPose={stand:0,heading:0,roll:0,lean:0,lift:0,head:0,move:0,arms:0,phase:0,adjust:0,glassesLift:0};
// Special finish effects are exclusive to the actual first-place wearer.
// Their repeated show is renderer-only; no rank or time can be changed.
const specialActDuration=5.2;
const FURNACE_LEVEL=.145, SCARF_OUTER='#260f1b', SCARF_LINING='#9e172b';
// Original twin panels: one strip per tail. A shared wind runs from the
// collar to the tips, but independent phases, lengths, centres and twists
// keep the two silhouettes separate. Sections are geometric, not coloured bands.
function scarfPanel(panel,u,phase,flare,reduced=false){
 const side=panel===0?1:-1;
 const time=reduced?1.6:phase;
 const x=-.225-(.46+flare*(panel===0?1.8:1.55))*u;
 const y=-.025+side*(.047+flare*.33*u)+flare*(.08+.17*Math.sin(time*5.4-u*4.4+panel*.75))*u;
 const z=-.145-(.16+panel*.10)*u+flare*(.12*Math.sin(time*4.7-u*5.2+panel*.85)-.14)*u;
 const width=(.115+flare*(panel===0?.53:.43))*((.37+.63*smooth(u/.22))*(1-.58*smooth((u-.68)/.32)));
 // Actual ribbon twist exposes black outside or red lining as a single
 // continuous cloth surface. The lower panel folds farther around.
 const theta=(panel===0?.32:2.78)+flare*((panel===0?.42:.44)*Math.sin(time*4.5-u*5.9+panel*1.08)+(panel===0?1.05:-1.05)*smooth((u-.5)/.5));
 return [[x,y-Math.cos(theta)*width*.5,z-Math.sin(theta)*width*.5],[x,y+Math.cos(theta)*width*.5,z+Math.sin(theta)*width*.5]];
}
function clipAboveY(points,level){
 const kept=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],f=a[1]>=level,g=b[1]>=level;
  if(f)kept.push(a);
  if(f!==g){const u=(level-a[1])/(b[1]-a[1]);kept.push([mix(a[0],b[0],u),level,mix(a[2],b[2],u)]);}
 }
 return kept;
}
function specialShowcase(outfits,ranks,age,reduced=false){
 const id=ranks[0],outfit=outfits[id];
 if(!isSpecial(outfit))return null;
 const local=Math.max(0,age)%specialActDuration;
 return {id,rank:0,outfit,age:reduced?1.6:local};
}
function specialPose(id,age,reduced=false){
 const t=reduced?1.6:Math.max(0,age),phase=t*9.2;
 const ease=smooth(t/.33)*smooth((specialActDuration-t)/.36);
 if(id==='straw')return {...zeroPose,stand:.82,head:.065+.055*Math.sin(t*19),special:id,phase:t,static:reduced};
 if(id==='scarf'){
  const reveal=reduced?1:smooth((t-.16)/.42)*smooth((specialActDuration-t)/.40),
   shift=reduced?.36:.36+.045*Math.sin(t*2.0);
  return {...zeroPose,stand:mix(.69,.91,reveal),head:mix(.23,-.26,reveal),heading:mix(.07,-shift,reveal),
   lean:mix(.09,-.03,reveal),roll:-.05*reveal,arms:reveal,special:id,phase:t,flare:reveal,static:reduced};
 }
 if(id==='crown')return {...zeroPose,stand:.90,head:-.07,lift:.98*smooth(t/.85)*smooth((specialActDuration-t)/.65),special:id,phase:t,static:reduced};
 if(id==='shades'){
  const loop=t%2.6,sink=reduced?.42:1.91*smooth((loop-.49)/.90)*smooth((2.46-loop)/.74);
  const thumb=reduced?1:smooth(loop/.22);
  return {...zeroPose,stand:.89,lift:-sink,head:-.08,special:id,phase:t,thumb,static:reduced};
 }
 if(id==='grass')return {...zeroPose,stand:.91,head:reduced?0:.055*Math.cos(phase),roll:reduced?0:.12*Math.sin(phase),heading:reduced?0:.26*Math.sin(phase*.5),lift:reduced?0:.075*Math.abs(Math.sin(phase)),special:id,phase:t,static:reduced};
 return null;
}
function costumeDance(id,age,reduced=false,track=false,side=1){
 if(id!=='mustache'&&id!=='hat')return null;
 age=Math.max(0,age);
 if(reduced)return {...zeroPose,stand:.91,arms:.45,head:.035,dance:id,static:true};
 if(id==='mustache'){
  const phase=age*Math.PI*2*1.82+(track?(side===-1?.65:0):0),sway=Math.sin(phase);
  const power=track?smooth(age/.18)*smooth((1.83-age)/.29):1;
  return {...zeroPose,stand:.88+.04*Math.cos(phase*2),heading:.18*sway,roll:.13*sway*power,
   lift:.10*Math.pow(Math.abs(Math.sin(phase)),1.5)*power,head:-.055*Math.cos(phase),arms:.58,
   move:(track?.12:.57)*sway*power,phase,dance:id,power};
 }
 if(track){
  const power=smooth(age/.18)*smooth((1.83-age)/.30),drift=-side*.51*smooth((age-.12)/1.24)*power;
  return {...zeroPose,stand:.88,heading:side*1.16*power,move:drift,phase:age*14,dance:id,power};
 }
 // Two backwards passes, changing facing between passes. The eyes stay in
 // three-quarter view and the return begins without teleporting.
 const loop=age%4.0,half=loop<2?0:1,local=loop%2,sign=half?-1:1;
 const travel=smooth(local/1.65);
 const swap=smooth((local-1.65)/.35),power=1-.73*Math.sin(swap*Math.PI);
 return {...zeroPose,stand:.88,heading:sign*mix(1.30,-1.30,swap),move:sign*mix(.82,-.82,travel),
  phase:age*15,arms:.38,dance:id,power};
}
function finishPose(rank,age,reduced=false,adjustGlasses=false){
 age=Math.max(0,age);
 const still=zeroPose;
 if(rank===1)return {...still,stand:.53,head:.025};
 if(rank===2){
  const bow=reduced?1:smooth((age-.24)/.67);
  return {...still,stand:.58+.065*(1-bow),head:.11+bow*.49};
 }
 if(rank>=3){
  const drop=reduced?1:smooth((age-.10-(rank-3)*.15)/.59);
  return {...still,heading:(rank===3?-1.55:rank===4?1.37:1.68)*smooth(drop*1.1),
   roll:Math.PI*drop,lean:.035*drop,lift:.29*Math.sin(Math.PI*drop)+.075*drop,arms:drop};
 }
 if(reduced)return {...still,stand:.93,arms:.92,phase:1.45};
 const period=adjustGlasses?4.26:3.44,t=age%period, phase=t*23;
 if(t<.83){
  const end=smooth((t-.54)/.29);
  return {...still,stand:mix(.86,0,end),heading:.42*Math.sin(t*9.5),roll:-.19*end,
    lift:.105*Math.abs(Math.sin(phase)),move:.17*Math.sin(phase*.5),arms:mix(.50,.95,end),phase};
 }
 if(t<2.08){
  const u=(t-.83)/1.25, flip=smooth(u);
  return {...still,heading:.37-.72*flip,roll:-.19+Math.PI*4*flip,
   lift:.14+.18*Math.sin(Math.PI*u)+.12*Math.abs(Math.sin(flip*Math.PI*4)),arms:.95,phase};
 }
 if(t<2.60){
  const u=smooth((t-2.08)/.52);
  return {...still,heading:mix(-.35,Math.PI*2,u),stand:.96*u,roll:mix(-.19,0,u),
    lift:.14*(1-u)+.44*Math.sin(Math.PI*u),arms:1,phase};
 }
 const hold=smooth((t-2.60)/.24)*smooth((period-t)/.27);
 const adjust=adjustGlasses?smooth((t-2.69)/.32)*smooth((3.87-t)/.28):0;
 const glassesLift=adjustGlasses?.052*smooth((t-3.02)/.10)*smooth((3.69-t)/.22):0;
 return {...still,stand:.87+.07*hold,heading:-.10*hold+.12*adjust,roll:-.09*hold,lift:.02,
   head:.075*adjust-.13*(glassesLift/.052),arms:.51+.45*hold-.54*adjust,phase:1.4,adjust,glassesLift};
}
// Only a correct prediction replaces the five non-winners' podium reactions.
function podiumPose(rank,age,reduced=false,adjust=false,outfit='',correct=false){
 if(rank===0)return costumeDance(outfit,age,reduced)||finishPose(rank,age,reduced,adjust);
 if(!correct)return finishPose(rank,age,reduced,adjust);
 const t=Math.max(0,age), phase=t*(2.43+(rank%3)*.11)-(rank-1)*.108;
 const beat=(.5+.5*Math.cos(phase*Math.PI*2))**3.2;
 const side=Math.sign(finishMarks[rank][0]);
 return {...zeroPose,stand:reduced?.77:.77+.025*Math.sin(phase*Math.PI*2),
  heading:-side*.30,head:reduced?-.035:-.035+.037*Math.sin(phase*Math.PI*2+.6),
  applaud:true,clap:reduced?.66:beat};
}
const PARTY_REPEAT=3; // Repeat the correct-prediction celebration until the next race.
function partyBeat(age){
 const safe=Math.max(0,age), round=Math.floor(safe/PARTY_REPEAT);
 return {round,phase:safe-round*PARTY_REPEAT};
}
function advanceParty(state,age,visible,play){
 if(!state)return;
 const {round,phase}=partyBeat(age);
 if(round<=state.round)return;
 state.round=round;
 // Never replay old pops after a tab has been suspended or out of sight.
 if(visible&&phase<.25)play();
}
const partyColors=['#fff5ae','#f58c82','#ffbe65','#83e2bd','#8ecfff','#c9a9ff','#fff3df'];
function partyConfetti(seed){
 const random=rng(seed^0x439e671), pieces=[];
 for(const side of [-1,1])for(let i=0;i<54;i++){
  pieces.push({side,delay:(side>0?.07:0)+(i<37?0:.24)+random()*.16,
   life:1.18+random()*1.25,vx:.17+random()*.51,vy:-.66+random()*.53,y:.43+random()*.16,
   width:2+random()*4.4,spin:2.7+random()*8,phase:random()*6.28,color:partyColors[i%partyColors.length],ribbon:i%5===0});
 }
 return pieces;
}
const bodyProfile=[
 [-.94,.46,0,0],[-.89,.48,.30,.30],[-.77,.51,.47,.405],
 [-.57,.535,.552,.483],[-.31,.540,.575,.504],[-.09,.553,.563,.494],
 [.13,.575,.502,.449],[.32,.612,.413,.376],[.49,.667,.324,.302],
 [.63,.730,.256,.231],[.73,.763,.188,.165],[.80,.776,0,0]
];
const torsoCores=[
 [0,.530,-.31,.40,.35,.50],  // trunk
 [0,.706,.505,.125,.110,.154] // upper chest
];
function interiorJointBits(x,y,z){
 let hits=0;
 for(let i=0;i<torsoCores.length;i++){
  const [cx,cy,cz,a,b,c]=torsoCores[i],dx=(x-cx)/a,dy=(y-cy)/b,dz=(z-cz)/c;
  if(dx*dx+dy*dy+dz*dz<1)hits|=1<<i;
 }
 return hits;
}
// Both dimensions share one scale so a square world pixel stays square.
function rasterSize(w,h,maxW=770,maxH=560){
 if(!(w>0&&h>0&&Number.isFinite(w)&&Number.isFinite(h)))return null;
 const scale=Math.min(1,maxW/w,maxH/h);
 return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))];
}
function fitRaster(canvas,w,h,maxW,maxH){
 const dims=rasterSize(w,h,maxW,maxH);
 if(!dims)return false; // Dormant or hidden: keep the last usable buffer.
 const [nw,nh]=dims;
 if(canvas.width!==nw)canvas.width=nw;
 if(canvas.height!==nh)canvas.height=nh;
 return true;
}
// Map input through the same centered, uniform cover scale as CSS.
function rasterPoint(rect,w,h,clientX,clientY){
 const scale=Math.max(rect.width/w,rect.height/h);
 if(!(scale>0&&Number.isFinite(scale)))return null;
 return [w/2+(clientX-rect.left-rect.width/2)/scale,
         h/2+(clientY-rect.top-rect.height/2)/scale];
}
if(typeof module!=='undefined')module.exports={specialOutfits,specialShowcase,specialPose,scarfPanel,clipAboveY,FURNACE_LEVEL,SCARF_OUTER,SCARF_LINING,effectiveOutfit,rasterSize,fitRaster,rasterPoint,makeRace,makeMeet,makeBeetle,makeSushi,makeNigiri,makeRush,rushRate,normalPace,makeScold,canScold,requestScold,simulate,newStartles,newCutIns,order,courses,countFace,START_COUNT,lineupPan,choicePoseBag,previewPose,frontCameraTarget,packShot,packDistance,finishPose,podiumPose,partyConfetti,partyBeat,advanceParty,finishMarks,winnerFoodNames,makeWinnerFood,winnerFoodAt,raceRecord,recordFinish,outfitAllowed,selectedOutfits,setOutfitMode,changeOutfit,costumeDance,interiorJointBits,torsoCores,bodyProfile};

if(typeof document!=='undefined'){
const $=id=>document.getElementById(id), canvas=$('scene'), ctx=canvas.getContext('2d',{alpha:false});
const stage=canvas.closest('main');
const locale=window.MarmotLocale,t=(key,...args)=>locale.t(key,...args),racerName=i=>t('racer.'+i),courseName=c=>t('course.'+courses.indexOf(c));
let lastMusicState=null,lastGain=null;
locale.apply();
const bgmButton=$('music'),seButton=$('effects'),musicApi=window.MarmotMusic;
const panStrip=$('lineup-pan'),panCanvas=panStrip.querySelector('canvas');
let entered=false;
const panContext=panCanvas.getContext('2d'),panMotion=matchMedia('(prefers-reduced-motion: reduce)');
let panRefresh=-1,panDirty=true;

const music=musicApi?.createPlayer(window,state=>{
 lastMusicState=state;
 bgmButton.dataset.musicPhase=state.phase;bgmButton.dataset.musicPlaying=String(state.playing);
 bgmButton.setAttribute('aria-pressed',String(state.enabled));
 bgmButton.textContent=state.enabled?'BGM ON':'BGM OFF';
 bgmButton.disabled=!state.available;
 seButton.disabled=!state.available;seButton.setAttribute('aria-pressed',String(state.effects));
 seButton.textContent=state.effects?'SE ON':'SE OFF';
 seButton.dataset.lastCue=state.lastEffect;seButton.dataset.cueSerial=String(state.effectSerial);
 syncMusicTitle();
});
function syncMusicTitle(){
 const state=lastMusicState;
 bgmButton.title=t(!state?.available&&state?'bgmUnavailable':!state||state.enabled&&!state.playing?'bgmFirst':'bgmToggle');
}
let musicPreference=true,effectPreference=true;
try{musicPreference=localStorage.getItem('go-marmot-bgm')!=='off';effectPreference=localStorage.getItem('go-marmot-se')!=='off';}catch{}
music?.setEnabled(musicPreference);music?.setEffects(effectPreference);
bgmButton.addEventListener('click',()=>{
 musicPreference=!musicPreference;music?.setEnabled(musicPreference);
 try{localStorage.setItem('go-marmot-bgm',musicPreference?'on':'off');}catch{}
 if(entered)music?.unlock();
});
seButton.addEventListener('click',()=>{
 effectPreference=!effectPreference;music?.setEffects(effectPreference);
 try{localStorage.setItem('go-marmot-se',effectPreference?'on':'off');}catch{}
 if(entered){music?.unlock();if(effectPreference)music?.playEffect('tap');}
});
$('enter').addEventListener('click',e=>{
 if(entered)return;
 // iOS can require a real gesture. Resume the ready soundtrack in this
 // handler, before showing the picker rather than on a racer selection.
 music?.unlock();
 entered=true;
 $('entry').hidden=true;canvas.closest('main').classList.remove('entering');
 $('hud').hidden=false;$('picker').hidden=false;$('start').closest('footer').hidden=false;
 musicApi?.bindGestures(document,music,[bgmButton,seButton]);
 if(e.detail===0)controls[picked].focus({preventScroll:true});
});
// Keep browser visibility and sound in sync without any native bridge.
let visibilityRebase=false;
document.addEventListener('visibilitychange',()=>{visibilityRebase=true;music?.setHidden(document.hidden);});
music?.setHidden(document.hidden);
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
let ceremony=null,raceOutfits=entrants.map(()=>''),settleAt=null,reward=raceRecord(null),outfitTarget=0;
try{reward=raceRecord(JSON.parse(localStorage.getItem(rewardKey)));}catch{}
function saveReward(){try{localStorage.setItem(rewardKey,JSON.stringify(reward));}catch{}}
function outfitNow(racer){return mode==='ready'?effectiveOutfit(reward.races,reward.outfitMode==='individual'?reward.individualOutfits[racer]:reward.outfit):raceOutfits[racer]||'';}
$('wardrobe-toggle').addEventListener('click',()=>{
 if(mode!=='ready')return;
 const panel=$('wardrobe-panel');panel.hidden=!panel.hidden;
 $('picker').classList.toggle('wardrobe-open',!panel.hidden);
 $('wardrobe-toggle').setAttribute('aria-expanded',String(!panel.hidden));syncReward();
});
function syncReward(){
 const individual=reward.outfitMode==='individual',current=individual?reward.individualOutfits[outfitTarget]:reward.outfit;
 $('reward-count').textContent=t('correctHits',reward.hits);
 $('outfit-mode-all').setAttribute('aria-pressed',String(!individual));
 $('outfit-mode-individual').setAttribute('aria-pressed',String(individual));
 $('outfit-target-row').hidden=!individual;
 $('outfit-target').replaceChildren(...entrants.map((_,i)=>{
  const o=document.createElement('option');o.value=String(i);
  const id=effectiveOutfit(reward.races,reward.individualOutfits?.[i]??reward.outfit);
  o.textContent=racerName(i)+' · '+t(id?'outfit.'+id:'outfit.none');
  return o;
 }));
 $('outfit-target').value=String(outfitTarget);
 $('outfit-clear').disabled=!individual||!current;
 $('outfit-options').setAttribute('aria-label',t(individual?'outfitForRacer':'outfitAll',racerName(outfitTarget)));
 for(const [id,item] of Object.entries(outfitOptions)){
  const button=$(id),enabled=outfitAllowed(reward.races,id),active=current===id;
  button.disabled=!enabled;button.setAttribute('aria-pressed',String(active));
  const name=t('outfit.'+id);
  button.title=enabled?(individual?t('outfitToggleIndividual',racerName(outfitTarget),name):t('outfitToggle',name)):t('outfitLocked',name,item.after+1);
  button.setAttribute('aria-label',button.title);
  $(id+'-state').textContent=enabled?(active?'ON':'OFF'):t('outfitUnlock',item.after+1);
 }
 $('wardrobe-toggle').textContent=t($('wardrobe-panel').hidden?'wardrobeToggle':'wardrobeClose');
 if(mode==='ready')$('start').disabled=false;
 const active=mode==='ready'?selectedOutfits(reward):raceOutfits;
 canvas.dataset.outfits=JSON.stringify(active);
 if(active[0]&&active.every(v=>v===active[0]))canvas.dataset.outfit=active[0];else delete canvas.dataset.outfit;
}
for(const modeId of ['all','individual'])$('outfit-mode-'+modeId).addEventListener('click',()=>{
 if(mode!=='ready')return;
 if(modeId==='individual'&&reward.outfitMode!=='individual')outfitTarget=picked;
 reward=setOutfitMode(reward,modeId);saveReward();music?.playEffect('tap');syncReward();
});
$('outfit-target').addEventListener('change',()=>{
 if(mode!=='ready')return;
 outfitTarget=clamp(Number($('outfit-target').value)|0,0,entrants.length-1);syncReward();
});
$('outfit-clear').addEventListener('click',()=>{
 if(mode!=='ready'||reward.outfitMode!=='individual')return;
 reward=changeOutfit(reward,'',outfitTarget);saveReward();music?.playEffect('tap');syncReward();
});
for(const id of Object.keys(outfitOptions))$(id).addEventListener('click',()=>{
 if(mode!=='ready'||!outfitAllowed(reward.races,id))return;
 reward=changeOutfit(reward,id,outfitTarget);saveReward();music?.playEffect('tap');syncReward();
});

const leaderLock={id:-1,proposal:-1,since:0};
let yaw=.96, pitch=.38, distance=9.4, camX=0, camZ=0, camY=1, last=0, now=0, raceTime=0, raceTicks=0, raceDebt=0, count=0, hudTimer=0, previousNotice='', drag=null, hit=[];
// Renderer-only identity palettes. The seeded race data is untouched.
const racerPalette=[
 {fur:'#e1c09a',accent:'#e2cf8a',pale:'#fff1cc'},
 {fur:'#ad624e',accent:'#ec666d',pale:'#ffc6c9'},
 {fur:'#575246',accent:'#83c45e',pale:'#caedaa'},
 {fur:'#939b9e',accent:'#42b9d5',pale:'#b7f0ff'},
 {fur:'#685c70',accent:'#bc86db',pale:'#e3c8fa'},
 {fur:'#be8a34',accent:'#ffad3f',pale:'#ffe09a'}
];
const controls=entrants.map(([name],i)=>{
 const col=racerPalette[i].accent;
 const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false');
 const s=document.createElement('span');s.className='swatch';s.style.background=col;s.setAttribute('aria-hidden','true');
 const label=document.createElement('span');label.className='racer-name';label.textContent=racerName(i);b.append(s,label);b.addEventListener('click',()=>choose(i));$('runners').append(b);return b;
});
const pips=entrants.map((_,i)=>{const col=racerPalette[i].accent,n=document.createElement('span');n.className='pip';n.style.background=col;$('meter').append(n);return n});
function choose(i){
 if(!entered||mode!=='ready')return;
 music?.playEffect('pick');picked=i;
 const name=nextChoicePose();selectionPose={name,at:now,side:poseRandom()<.5?-1:1};selectionSpark={at:now};
 canvas.dataset.choicePose=name;canvas.dataset.choiceSpark='on';
 const p=position(actors[i]);if(wide){camX=p.x;camZ=p.z}hud();syncReward();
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
 resetRaceFX(seed);resetBabyCrowd(seed);
 ceremony=null;raceOutfits=entrants.map(()=>'');settleAt=null;lastGain=null;delete canvas.dataset.finishDance;delete canvas.dataset.glassesAdjust;delete canvas.dataset.ceremony;delete canvas.dataset.podiumReaction;delete canvas.dataset.specialAct;delete canvas.dataset.specialPerformer;delete canvas.dataset.specialActAge;$('special-act').hidden=true;mode='ready';music?.setPhase(musicApi.phaseFor(mode,false));raceTime=0;raceTicks=0;raceDebt=0;count=0;wide=false;leaderLock.id=-1;leaderLock.proposal=-1;previousNotice='';clearSelectionPose();clearFeed();clearSurprises();
 $('picker').hidden=!entered;$('result').hidden=true;showCount('');$('start').textContent=t('start');$('start').disabled=false;
 $('course').textContent=courseName(course);$('distance').textContent=Math.round(routeLength())+' m';
 syncCameraButtons();
 const p=position(actors[picked]),middle=position(actors[2]);
 if(facePreview){camX=p.x;camZ=p.z;yaw=p.direction+.25;pitch=.19;distance=3.1;}
 else{camX=middle.x;camZ=middle.z;camY=.96;yaw=middle.direction+.30;pitch=.37;distance=13.6;}
 hud();syncReward();
}
function routeLength(){let l=0;for(let k=1;k<=course.length;k++)l+=Math.hypot(1,course.curve(k)-course.curve(k-1));return l}
function updateCall(){
 const b=$('scold');b.hidden=mode!=='race';
 if(mode==='race'){
  b.disabled=!canScold(actors[picked],playerCalls);
  $('scold-count').textContent=t('remaining',playerCalls.left);
 }
}
function hud(){
 updateCall();
 const a=actors[picked], sorted=order(actors);
 const label=mode==='ready'?t('ready'):Number.isFinite(a.finished)?t('rankFinish',sorted.indexOf(a)+1):t('rankRace',sorted.indexOf(a)+1,actors.length);
 $('rank').textContent=label;$('picked').textContent=t('picked',racerName(a.i));$('picked').style.color=racerPalette[a.i].pale;
 for(const [i,b] of controls.entries()){b.setAttribute('aria-pressed',String(i===picked));pips[i].classList.toggle('pick',i===picked);pips[i].style.left=(2+96*clamp(actors[i].s/course.length,0,1))+'%'}
}
function finish(){
 if(mode==='result')return;
 mode='result';clearRaceFX();clearSurprises();clearFeed();hud();$('result').hidden=false;$('count').textContent='';
 const ranked=order(actors),winnerOutfit=raceOutfits[ranked[0].i]||'',gain=recordFinish(reward,picked,ranked[0].i,winnerOutfit);
 reward=gain.next;saveReward();syncReward();
 lastGain=gain;
 const line=course.length+4.6, origin=pathPoint(line,0), aim=pathPoint(line+1,0);
 const angle=Math.atan2(aim[0]-origin[0],aim[2]-origin[2]);
 ceremony={at:now,correct:gain.hit,party:gain.hit?{round:-1,pieces:partyConfetti(startSeed^ranked[0].i)}:null,angle,x:origin[0],z:origin[2],ranks:ranked.map(r=>r.i),adjust:gain.adjust,outfit:winnerOutfit,food:makeWinnerFood(startSeed^Math.floor(now*1000)^ranked[0].i)};
 yaw=angle+.035;pitch=.57;camX=origin[0];camY=-.07;camZ=origin[2];resetBabyHearts();
 canvas.dataset.ceremony='on';canvas.dataset.podiumReaction=gain.hit?'applause':'standard';
 syncCameraButtons();
 renderResult();
 $('start').disabled=false;$('start').textContent=t('next');updateCall();
}
function renderResult(){
 if(!lastGain)return;
 const ranked=order(actors),gain=lastGain,rewardLine=$('result-reward');
 rewardLine.hidden=!gain.hit&&!gain.unlocked;
 rewardLine.textContent=gain.unlocked?t('gainedOutfit',t('outfit.'+gain.unlocked)):t('hit',reward.hits);
 $('result-head').textContent=t('resultHead',racerName(picked),ranked.findIndex(r=>r.i===picked)+1);
 $('results').replaceChildren(...ranked.map(r=>{const li=document.createElement('li');li.textContent=t('resultLine',racerName(r.i),r.finished.toFixed(1));if(r.i===picked)li.style.color=racerPalette[r.i].pale;return li}));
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
 if(!entered)return;
 if(mode==='result'){music?.stopEffect?.('podiumParty');music?.playEffect('tap');reset();return}
 if(mode==='ready'){clearSelectionPose();raceOutfits=selectedOutfits(reward);mode='count';syncReward();count=START_COUNT;showCount(countFace(count));$('picker').hidden=true;$('start').disabled=true;$('start').textContent=t('watching');hud()}
});
$('scold').addEventListener('click',()=>{
 if(mode==='race'&&requestScold(actors,picked,raceTime,playerCalls,raceMeet,raceSushi)){music?.playEffect('call');updateCall();}
});
function syncCameraButtons(){
 $('view').setAttribute('aria-pressed',String(wide));$('view').textContent=t(wide?'favoriteCamera':'packCamera');
 $('leader').setAttribute('aria-pressed',String(leaderFollow));
 $('view').hidden=mode==='result';$('leader').hidden=mode==='result';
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
 if(drag.total<=4&&mode==='ready'){const [x,y]=rasterPoint(canvas.getBoundingClientRect(),canvas.width,canvas.height,e.clientX,e.clientY)??[Infinity,Infinity];
 const close=hit.map(o=>({...o,d:Math.hypot(x-o.x,y-o.y)})).sort((a,b)=>a.d-b.d)[0];if(close&&close.d<30)choose(close.i)}
 drag=null});
canvas.addEventListener('pointercancel',()=>{drag=null});canvas.addEventListener('lostpointercapture',()=>{drag=null});

const v=(x,y,z)=>[x,y,z], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
let camera, polygons, rings, surface, targetCanvas=canvas, pickedPolys=[],drawPickSparkles=[];
const outlineMask=document.createElement('canvas'),outlineInk=document.createElement('canvas');
const maskCtx=outlineMask.getContext('2d'),inkCtx=outlineInk.getContext('2d');
const tintCache=new Map();
function tint(color,m){
 const q=Math.round(m*100);let row=tintCache.get(color);
 if(!row){row=new Map();tintCache.set(color,row)}
 const cached=row.get(q);if(cached!==undefined)return cached;
 m=q/100;let n=parseInt(color.slice(1),16), rgb=[(n>>16)&255,(n>>8)&255,n&255].map(c=>Math.round(clamp(c*m,0,255)));
 const out='#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('');row.set(q,out);return out;
}
function transform(point){
 const a=[point[0]-camera.pos[0],point[1]-camera.pos[1],point[2]-camera.pos[2]];
 return [dot(a,camera.right),dot(a,camera.up),dot(a,camera.front)];
}
function screen(p){return [targetCanvas.width*.5+camera.focal*p[0]/p[2],targetCanvas.height*.49-camera.focal*p[1]/p[2]]}
function see(p){const t=transform(p);return t[2]>.21?screen(t):null}
function projectJS(points,color,offset=0,layer=surface,skin=null){
 let raw=points.map(transform), clipped=[];
 for(let i=0;i<raw.length;i++){
  const a=raw[i],b=raw[(i+1)%raw.length];const f=a[2]>.25,g=b[2]>.25;
  if(f)clipped.push(a);if(f!==g){const t=(.25-a[2])/(b[2]-a[2]);clipped.push([mix(a[0],b[0],t),mix(a[1],b[1],t),.25])}
 }
 if(clipped.length<3)return;
 const p=clipped.map(screen);
 if(p.every(t=>t[0]<-1)||p.every(t=>t[0]>targetCanvas.width+1)||p.every(t=>t[1]<-1)||p.every(t=>t[1]>targetCanvas.height+1))return;
 return {p,color,skin:skin?.length===p.length&&raw.every(t=>t[2]>.25)?skin:null,layer,z:clipped.reduce((a,b)=>a+b[2],0)/clipped.length+offset};
}
// Batch geometry across the main scene. Icons and cached portraits keep the immediate path.
const wasmProjector=new URLSearchParams(location.search).get('projector')==='js'?null:globalThis.MarmotProjector?.init();
let projectionBatch=null, specialClipY=null;
function beginProjection(){
 projectionBatch=wasmProjector?polygons:null;
 if(projectionBatch)wasmProjector.begin(camera,targetCanvas.width,targetCanvas.height);
 canvas.dataset.projector=projectionBatch?'wasm':'js';
}
function flushProjection(){
 if(!projectionBatch)return;
 const ok=wasmProjector.finish(projectJS);projectionBatch=null;
 polygons=polygons.filter(f=>!f.rejected);
 pickedPolys=pickedPolys.filter(f=>!f.rejected);
 canvas.dataset.projector=ok?'wasm':'js-fallback';
}
function poly(points,color,offset=0,layer=surface,skin=null,seam=false){
 if(specialClipY!==null&&layer===1){
  if(points.some(p=>p[1]<specialClipY)){
   const kept=clipAboveY(points,specialClipY);
   if(kept.length<3)return;
   points=kept;skin=null;
  }
 }
 if(projectionBatch===polygons){
  const face={color,skin,layer,seam};
  if(wasmProjector.add(points,offset,face)){polygons.push(face);return}
 }
 const face=projectJS(points,color,offset,layer,skin);
 if(face){if(seam)face.seam=true;polygons.push(face);}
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
function ellipse(origin,heading,spec,segments=8,bands=5,soft=false,rig=null){
 const [lx,ly,lz,a,b,c,col,tilt=0]=spec,cs=Math.cos(heading),sn=Math.sin(heading),ct=Math.cos(tilt),st=Math.sin(tilt);
 const [x,y,z]=rig?rig.point([lx,ly,lz]):v(origin.x+cs*lx+sn*lz,ly,origin.z-sn*lx+cs*lz);
 for(const f of shell(segments,bands)){
  const nx=f.n[0]/a,ny=f.n[1]/b,nz=f.n[2]/c;
  const n0=ny*ct-nz*st,n1=ny*st+nz*ct;
  const n=rig?rig.vector([nx,n0,n1]):[cs*nx+sn*n1,n0,-sn*nx+cs*n1];
  if(dot(n,[camera.pos[0]-x,camera.pos[1]-y,camera.pos[2]-z])<=0)continue;
  const shade=.80+.25*dot(n,[-.4,.85,.34])/Math.hypot(...n);
  const verts=f.vertices.map(([xx,yy,zz])=>{const sx=xx*a,sy=yy*b,sz=zz*c,sz2=sy*st+sz*ct;const dy=sy*ct-sz*st;const q=rig?rig.vector([sx,dy,sz2]):v(cs*sx+sn*sz2,dy,-sn*sx+cs*sz2);return v(x+q[0],y+q[1],z+q[2])});
  const skin=soft?f.vertices.map(([xx,yy,zz])=>{
   const ny=yy/b,nz=zz/c,nx=xx/a,h=ny*st+nz*ct,up=ny*ct-nz*st;
   const q=rig?rig.vector([nx,up,h]):v(cs*nx+sn*h,up,-sn*nx+cs*h);
   return tint(col,.83+.22*dot(q,[-.35,.86,.36])/Math.hypot(nx,ny,nz));
  }):null;
  poly(verts,tint(col,shade),0,surface,skin);
 }
}
function pathPoint(s,d,y=0){
 const a=Math.atan2(course.curve(s+.1)-course.curve(s-.1),.2);return v(course.curve(s)+Math.cos(a)*d,y,s-Math.sin(a)*d);
}
const trailStart=-25,trailStep=2.8;
function strip(s,t,a,b,c,d,y=0){
 return [pathPoint(s,a,y),pathPoint(s,b,y),pathPoint(t,d,y),pathPoint(t,c,y)];
}
// Build once per course. The same vertices stay on the ground as the camera turns.
// A separate generator leaves all the route, scenery and race draws untouched.
function groundDetail(seed,edge){
 const rnd=rng(seed^0x1946dd72), chunks=[];
 const rock=course.decor==='rock';
 const turf=rock?['#7f724f','#b59b66','#725d40']:course.grass;
 const [sand,,light,dark]=course.dirt;
 const pale=tint(light,1.12), soil=tint(dark,.86);
 for(let s=trailStart;s<course.length+26;s+=trailStep){
  const t=s+trailStep, u=s+(.32+rnd()*.36)*trailStep;
  const faces=[], add=(points,color,layer)=>faces.push([points,color,layer]);
  const ground=(z,d)=>pathPoint(z,d,.024);
  // Broken shoulders of light sand, with a narrow darker lip beneath the turf.
  for(const side of [-1,1]){
   const verge=(z,x)=>ground(z,edge(z,side)+side*x);
   const a=verge(s,.04),b=verge(t,.04),c=verge(u,-.16-rnd()*.47);
   add([a,b,c,verge(s+.21,-.14)],pale+'58',.032);
   add([c,b,verge(t-.14,-.09)],soil+'35',.033);
   add([verge(s,.36),verge(s,.58),verge(u,.73),verge(t,.46),verge(u,.29)],turf[2]+'90',.014);
   const g=verge(u,.40),h=verge(s,.55),i=verge(u-3.3+rnd()*5,1.05+rnd()*3.3),j=verge(t+.8,rnd()*2+.74);
   add([h,i,g],turf[0]+'35',.004);
   add([g,i,j,verge(t,.49)],turf[rnd()<.46?1:0]+'2c',.005);
   add([j,i,verge(u-3+rnd()*6,4+rnd()*6)],turf[0]+'1e',.003);
   add([verge(u,.46),verge(t,.52),verge(t-.45,.16)],turf[0]+'ce',.036);
   // Flat, angular blades in small fans. No blade overhangs the racing line.
   for(let k=0;k<(rock?2:3);k++){
    const z=s+rnd()*trailStep,d=edge(z,side)+side*(k?.93+rnd()*2.9:.46+rnd()*.36);
    const height=(.12+rnd()*.19)*(rock?.82:1);
    const left=pathPoint(z-.13,d),right=pathPoint(z+.11,d);
    add([left,right,pathPoint(z-.22,d+side*.08,height*.74)],turf[2],.08);
    add([left,right,pathPoint(z+.075,d+side*.11,height)],turf[1],.081);
    add([ground(z-.05,d-.07),ground(z+.13,d+.06),pathPoint(z+.26,d-.10*side,height*.66)],turf[0],.082);
   }
  }
  // Long patches of compacted soil. Keep the center open and vary the spacing.
  for(let k=0;k<5;k++){
   const z=s+trailStep*rnd(), d=(rnd()-.5)*7.45;
   const l=.42+rnd()*1.88, w=.08+rnd()*.39;
   add([ground(z-.22,d),ground(z,d-w),ground(z+l*.75,d-w*.33),
     ground(z+l,d+w*.18),ground(z+.18,d+w*.5)],k%2?pale+'35':soil+'24',.029);
  }
  // Little pairs of flecks catch the light on one side. Most lie near the edges.
  for(let k=0;k<5;k++){
   const z=s+trailStep*rnd(), d=k<2?(rnd()-.5)*6.7:(rnd()<.5?-1:1)*(3.22+rnd()*1.01);
   const a=.028+rnd()*.066, b=a*(1.04+rnd()*.86);
   const l=ground(z-b,d),r=ground(z+b,d+a*.38),tip=ground(z,d-a);
   add([l,tip,r,ground(z,d+a*.93)],soil+'8e',.052);
   add([l,tip,r],pale+'cc',.053);
   add([ground(z+.18,d+.11),ground(z+.32,d+.13),ground(z+.24,d+.18)],soil+'83',.052);
  }
  chunks.push({center:ground(s+trailStep*.5,0),faces});
 }
 return chunks;
}
function drawGroundDetail(start,end){
 for(let k=start;k<end;k++){
  const {center,faces}=world.detail[k], z=transform(center)[2];
  if(z< -9||z>41)continue;
  const fade=smooth((41-z)/18);
  for(const [points,color,layer] of faces){
   let ink=color;
   if(fade<1){
    const alpha=color.length===7?255:parseInt(color.slice(7),16);
    ink=color.slice(0,7)+Math.round(alpha*fade).toString(16).padStart(2,'0');
   }
   poly(points,ink,0,layer);
  }
 }
}

// All of these meshes and their distant alternatives are precomputed when a
// course is made. Nothing here participates in the race or equipment RNG.
function scenicPine(k,coarse=false){
 const faces=[],count=coarse?5:6,tiers=3;
 const ring=(r,y)=>Array.from({length:count},(_,i)=>{const a=i*Math.PI*2/count;return k(Math.cos(a)*r,y,Math.sin(a)*r)});
 const trunk0=ring(.105,0),trunk1=ring(.085,1.16);
 const bark=['#76664e','#655a46','#826e50'];
 for(let j=0;j<count;j++){const n=(j+1)%count;faces.push([[trunk0[j],trunk0[n],trunk1[n],trunk1[j]],bark[j%3]]);}
 const shades=['#3e6853','#527d5d','#608669','#4b7358','#365b4a','#41674f'];
 for(let i=0;i<tiers;i++){
  const z=i/(tiers-1),y=.48+z*1.57,r=1.06-z*.56;
  const base=ring(r,y),shoulder=ring(r*.41,y+.69+z*.08),tip=k(.035,y+1.49-z*.15,-.07);
  for(let j=0;j<count;j++){const n=(j+1)%count;
   // Solid tapered facets from every azimuth, not a flat pine sign.
   faces.push([[base[j],base[n],shoulder[n],shoulder[j]],shades[(j+i)%shades.length]]);
   if(!coarse)faces.push([[shoulder[j],shoulder[n],tip],shades[(j+i+1)%shades.length]]);
   else faces[faces.length-1]=[[base[j],base[n],tip],shades[(j+i)%shades.length]];
  }
 }
 return faces;
}
function scenicRoundTree(k,coarse=false){
 const faces=[],n=coarse?5:7,ring=(r,h)=>Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n;return k(r*Math.cos(a),h,r*.86*Math.sin(a))});
 const lo=ring(.105,0),hi=ring(.075,1.22);
 for(let j=0;j<n;j++){const a=(j+1)%n;faces.push([[lo[j],lo[a],hi[a],hi[j]],j%2?'#8c7353':'#9e8865']);}
 const low=ring(.69,.95),mid=ring(1.16,1.46),top=ring(.92,2.07),tip=k(-.12,2.42,.12);
 const shades=['#80a76c','#8fb379','#a2be83','#93b777','#729b63','#66925e','#779e69'];
 for(let j=0;j<n;j++){const a=(j+1)%n;faces.push([[low[j],low[a],mid[a],mid[j]],shades[(j+4)%7]]);
  if(coarse)faces.push([[mid[j],mid[a],tip],shades[j%7]]);
  else faces.push([[mid[j],mid[a],top[a],top[j]],shades[j%7]],[[top[j],top[a],tip],shades[(j+1)%7]]);
 }
 return faces;
}
function scenicMesa(k,coarse=false){
 const count=coarse?5:7,faces=[];
 const ring=(r,h,shift=0)=>Array.from({length:count},(_,i)=>{const a=i*Math.PI*2/count;const wob=1+.12*Math.sin(i*2.3+1.2);return k(r*wob*Math.cos(a)+shift,h,r*.78*wob*Math.sin(a))});
 const rings=[ring(1.45,0),ring(1.32,.46,.04),ring(.86,.67,.08),ring(.72,1.63,.18),ring(.46,1.93,.10)];
 const pal=[['#ad7a65','#c2987c','#866274','#bc9576'],['#e2b88f','#c49778','#a57b7c','#d1a581'],['#b18273','#946d75','#7e596e','#c09983'],['#d4a08d','#ce997f','#9e7880','#e3b491']];
 if(coarse){rings.splice(1,1);}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<count;j++){const a=(j+1)%count;faces.push([[rings[i][j],rings[i][a],rings[i+1][a],rings[i+1][j]],pal[Math.min(i,pal.length-1)][j%4]]);}
 faces.push([rings[rings.length-1],'#e5bb95']);
 return faces;
}
function makeWorld(seed){
 const r=rng(seed), trail=[], scuffs=[], scenery=[], marks=[];
 const [,verge,lightDirt,darkDirt]=course.dirt;
 const edge=(z,side)=>side*(4.36+.14*Math.sin(z*.61+side*1.5)+.10*Math.sin(z*.23));
 for(let s=trailStart;s<course.length+26;s+=trailStep){
  const t=s+trailStep+.12,l=edge(s,-1),rr=edge(s,1),ll=edge(t,-1),rt=edge(t,1);
  // The running surface is continuous; lightly irregular boundaries, not crosswise bands.
  trail.push([strip(s,t,l,rr,ll,rt,.011),strip(s,t,l-.50,l+.045,ll-.50,ll+.045,.008),strip(s,t,rr-.045,rr+.50,rt-.045,rt+.50,.008)]);
 }
 // Rare longitudinal wear in the packed dirt, not a repeating paint stripe.
 const soil=rng(seed^0x5F917930);
 for(let q=trailStart+soil()*3;q<course.length+24;q+=3.3+soil()*4.1){
  if(Math.abs(q)<1.3||Math.abs(q-course.length)<1.3)continue;
  for(let j=0;j<2;j++){
   const s=q+soil()*.56,t=s+.45+soil()*1.82;
   const d=(soil()-.5)*5.8,w=.09+soil()*.25;
   const face=[pathPoint(s,d,.038),pathPoint(s+.13,d+w,.038),pathPoint(t-.15,d+w*.54,.038),pathPoint(t,d-w*.52,.038),pathPoint(s+.24,d-w*.63,.038)];
   scuffs.push({s,face,color:coatMix(course.dirt[0],j?lightDirt:darkDirt,.29)});
  }
 }
 const add=(x,z,faces,tall=false,farFaces=null)=>scenery.push({x,z,faces,tall,farFaces});
 for(let s=trailStart+4;s<course.length+23;s+=3+r()*5.5){
  const side=r()<.5?-1:1,d=side*(2.56+r()*1.61),n=.18+r()*.64,t=s+.23+r()*1.35;
  if(Math.abs(s)<1.2||Math.abs(s-course.length)<1.2)continue;
  // A few almost tone-on-tone worn patches; none cuts across the racing line.
  scuffs.push({s,face:[pathPoint(s,d-n*.55,.037),pathPoint(s+.19,d+n*.52,.037),pathPoint(t,d+n*.25,.037),pathPoint(t+.29,d-n*.30,.037),pathPoint(s+.09,d-n*.68,.037)],color:r()<.57?lightDirt:darkDirt});
 }
 for(const side of [-1,1]){
  const tuft=(s,d,size,flower)=>{
   const [x,,z]=pathPoint(s,d), a=r()*Math.PI*2,c=Math.cos(a)*size,sn=Math.sin(a)*size;
   const p=(u,y,w=0)=>v(x+c*u+sn*w,y*size,z-sn*u+c*w);
   const faces=[[[p(-.18,.009),p(.13,.009),p(-.39,.42)],course.grass[0]],
    [[p(-.12,.01),p(.16,.01),p(.19,.63,.05)],course.grass[1]],
    [[p(.03,.012),p(.23,.012),p(.43,.36,.08)],course.grass[2]]];
   if(flower)faces.push([[p(.10,.58,.05),p(.22,.65,.05),p(.31,.58,.05),p(.22,.51,.05)],course.bloom]);
   add(x,z,faces);
  };
  for(let s=trailStart+r()*9;s<course.length+26;s+=8.5+r()*12){
   const d=side*(5.9+r()*5.7),n=2+Math.floor(r()*3);
   for(let i=0;i<n;i++)tuft(s+(r()-.5)*3.5,d+(r()-.5)*1.9,.50+r()*.72,course.decor==='flower'&&r()<.56);
  }
  for(let s=trailStart+3+r()*12;s<course.length+24;s+=13+r()*16){
   const d=side*(13+r()*12), n=course.decor==='pine'?2+Math.floor(r()*3):2+Math.floor(r()*2);
   for(let i=0;i<n;i++){
    const sz=s+(r()-.5)*5.8,sd=d+(r()-.5)*4.3;
    if(course.decor==='flower'){tuft(sz,sd,.75+r()*.73,r()<.43);continue;}
    const [x,,z]=pathPoint(sz,sd),size=.54+r()*.78,a=r()*Math.PI*2,c=Math.cos(a)*size,sn=Math.sin(a)*size;
    const p=(u,y,w=0)=>v(x+c*u+sn*w,y*size,z-sn*u+c*w), faces=[];
    if(course.decor==='pine'){
     add(x,z,scenicPine(p),true,scenicPine(p,true));continue;
    }else{
     const low=[p(-1.06,0),p(.13,0,1),p(1,0,.10),p(.46,0,-.64),p(-.73,0,-.66)];
     const top=[p(-.63,.47,-.05),p(.29,.47,.56),p(.65,.55,.04),p(.27,.85,-.31),p(-.39,.69,-.44)];
     const colors=['#ae8e77','#9e7b68','#8d6e61','#947461','#a8896f'];
     for(let j=0;j<low.length;j++){const k=(j+1)%low.length;faces.push([[low[j],top[j],top[k],low[k]],colors[j]]);}
     faces.push([[top[0],top[1],top[2],top[3],top[4]],'#bfa18a']);
    }
    add(x,z,faces,course.decor==='pine');
   }
  }
  for(let s=5+r()*5;s<course.length-3;s+=15+r()*16){
   const d=side*(4.97+r()*.35),[x,,z]=pathPoint(s,d),p=(i,y,j=0)=>pathPoint(s+i,d+j,y);
   add(x,z,[[[p(-.08,0),p(.08,0),p(.07,.48),p(-.06,.53)],'#78634e'],
    [[p(-.06,.53),p(.07,.48),p(.07,.46,.12),p(-.06,.51,.12)],'#c9b18f'],
    [[p(.08,0),p(.08,0,.12),p(.07,.46,.12),p(.07,.48)],'#675544']]);
  }
 }
 // Independent scenery stream: the existing race, route, scenery and event RNGs are untouched.
 const sr=rng(seed^0x6eafcc19),extra=[];
 for(const side of [-1,1]){
  const style=course.decor;
  for(let s=trailStart+3;s<course.length+22;s+=2.9+sr()*4.8){
   const d=side*(6.2+sr()*4.5),[x,,z]=pathPoint(s,d);
   // Tiny wildflowers, clustered ferns or sage. Two-tone blades and simple petals.
   const faces=[],sz=.65+sr()*.8,ca=Math.cos(sr()*6.28),sa=Math.sqrt(Math.max(0,1-ca*ca)),k=(u,y,w=0)=>v(x+sz*(u*ca+w*sa),y*sz,z+sz*(-u*sa+w*ca));
   const leaf=style==='rock'?['#8d8058','#c0ad6c']:style==='pine'?['#4c7952','#82a65d']:['#679447','#9bb45d'];
   for(let i=0;i<3;i++){const off=(i-1)*.15,h=.31+sr()*.42;
    faces.push([[k(off-.06,0),k(off+.09,0),k(off+(i-1)*.24,h,.15)],leaf[i%2]]);
   }
   if(style!=='pine'){
    const flower=style==='rock'?['#e6bd77','#d69887']:['#ffebaf','#f8e3d8','#e1acd4'];
    for(let i=0;i<2;i++){const bx=(i-.5)*.33,by=.52+sr()*.16,r=.087+sr()*.05;
     faces.push([[k(bx-.025,.10),k(bx+.025,.10),k(bx+.028,by),k(bx-.018,by)],leaf[0]]);
     const p=k(bx,by),a=k(bx-r,by),b=k(bx,by+r,.06),c=k(bx+r,by),d=k(bx,by-r,-.035);
     faces.push([[a,b,c,d],flower[Math.floor(sr()*flower.length)]],[[k(bx-r*.37,by),k(bx,by+r*.4),k(bx+r*.37,by),k(bx,by-r*.4)],'#b78f49']);
    }
   }
   add(x,z,faces);
  }
  for(let s=trailStart+7+sr()*6;s<course.length+23;s+=(style==='pine'?8:15)+sr()*8){
   const d=side*(12.8+sr()*8.5),[x,,z]=pathPoint(s,d),sz=.8+sr()*.85,theta=sr()*6.28,ca=Math.cos(theta),sa=Math.sin(theta);
   const k=(u,y,w=0)=>v(x+sz*(u*ca+w*sa),y*sz,z+sz*(-u*sa+w*ca)),faces=[];
   if(style==='pine'){
    add(x,z,scenicPine(k),true,scenicPine(k,true));continue;
   }else if(style==='rock'){
    add(x,z,scenicMesa(k),true,scenicMesa(k,true));continue;
   }else{
    add(x,z,scenicRoundTree(k),true,scenicRoundTree(k,true));continue;
   }
  }
  // Broad ground is continuous, muted and gently modulated. Adjacent
  // cells share edges, so an orbit cannot reveal pointed radial wedges.
  const groundPal=style==='rock'?['#a78b61','#b1946b','#9c815d']:style==='pine'?['#638361','#74906c','#537b57']:['#7e9b65','#8aa873','#729456'];
  const bound=(s,j)=>side*(j===0?4.82:j===1?8.8+.45*Math.sin(s*.18):j===2?16+.85*Math.sin(s*.09+side):31+1.4*Math.sin(s*.07));
  for(let s=trailStart;s<course.length+27;s+=5.6){
   const t=s+5.6, faces=[];
   for(let j=0;j<3;j++){
    const k=.5+.5*Math.sin(s*.12+j*.7+side)*Math.cos(s*.033+side);
    const tone=coatMix(groundPal[0],groundPal[j%2?2:1],.24+.44*k);
    const points=[pathPoint(s,bound(s,j),-.009),pathPoint(t,bound(t,j),-.009),pathPoint(t,bound(t,j+1),-.009),pathPoint(s,bound(s,j+1),-.009)];
    faces.push([points,tone+(j===0?'':'b8')]);
   }
   extra.push({s,faces});
  }
 }
 // Secondary, spatially distinct scenic landmarks. Independent RNG streams
 // keep route and all race events unchanged. Groups hug the course from
 // outside the safe verge, with many open gaps rather than repetitive lines.
 const lr=rng(seed^0x71eabb92),landPatches=[];
 const patchInk=course.decor==='rock'?['#dbc28c25','#765f5320','#a07d5d36','#d4b77b35']:course.decor==='pine'?['#8fad752d','#324f4230','#72976d3b','#a4b38122']:['#b9d28b35','#496f4630','#a7bb7040','#b6c97b30'];
 const patch=(s,d,rx,rz,col)=>{
  const p=[],theta=lr()*6.28;
  for(let i=0;i<8;i++){const a=theta+i*Math.PI/4,w=.76+lr()*.24;p.push(pathPoint(s+Math.cos(a)*rz*w,d+Math.sin(a)*rx*w,-.002));}
  landPatches.push({s,points:p,color:col});
 };
 function cloverGroup(s,d,count,big=false){
  const [x,,z]=pathPoint(s,d),faces=[],farFaces=[];
  patch(s,d,1.75,2.65,'#a6c47a52');
  patch(s+.9,d+Math.sign(d)*.65,.72,1.0,'#c6d58b48');
  for(let i=0;i<count;i++){
   const a=lr()*6.28,ds=Math.cos(a)*(.4+lr()*2.5),dd=Math.sin(a)*(.4+lr()*1.8);
   const sz=s+ds,sd=d+dd;
   if(Math.abs(sd)<5.7)continue;
   const [px,,pz]=pathPoint(sz,sd),h=.26+lr()*.45,w=(.15+lr()*.13)*(big?1.28:1),theta=lr()*6.28,ca=Math.cos(theta),sa=Math.sin(theta);
   const stemColor=i%2?'#6f9b50':'#7ba65b', bloom=['#fff5d5','#f4eee0','#f0c5d9','#d895b7','#fff2df'][Math.floor(lr()*5)];
   const k=(u,y,z=0)=>v(px+u*ca+z*sa,y,pz-u*sa+z*ca);
   const petals=Array.from({length:10},(_,j)=>{const a=j*Math.PI/5,r=j%2?.70*w:w;return k(Math.cos(a)*r,h+Math.sin(a)*r*.54,Math.sin(a)*r*.73);});
   // Five soft petal lobes and small trefoil foliage, anchored to world.
   faces.push([[k(-.021,0),k(.022,0),k(.035,h),k(-.015,h)],stemColor],
    [[k(0,.06),k(-w*.83,.09,-.02),k(-w,.14,.05),k(-w*.45,.17,.09),k(.01,.10,.11)],'#83aa60'],
    [petals,bloom]);
   farFaces.push([petals,bloom]);
  }
  add(x,z,faces,false,farFaces);
 }
 for(const side of [-1,1]){
  let style=course.decor;
  for(let s=trailStart+4+lr()*5;s<course.length+25;s+=9+lr()*13){
   const d=side*(8.25+lr()*9);
   patch(s,d,1.6+lr()*1.4,2+lr()*1.8,patchInk[Math.floor(lr()*patchInk.length)]);
   patch(s+2.4+lr()*3,d+side*(1.4+lr()*2),1.2+lr()*2.7,1.3+lr()*3.0,patchInk[Math.floor(lr()*patchInk.length)]);
   if(style==='flower'){
    // White and dusty rose blooms gather in drifts, not one flower per tile.
    cloverGroup(s,side*(6.85+lr()*1.1),15,true);
    cloverGroup(s+2.7,d+side*1.3,11);
    if(lr()<.65)cloverGroup(s-3.1,d+side*1.1,8);
   }else if(style==='rock'){
    // Low, golden scrub catches warm edge light; dark exposed earth keeps
    // shaded areas cool. Silhouettes stay well outside the racing lane.
    for(let i=0;i<5;i++){
     const ss=s+(lr()-.5)*4,dd=d+(lr()-.5)*3,[x,,z]=pathPoint(ss,dd),theta=lr()*6.28,sz=.7+lr()*.5;
     const ca=Math.cos(theta)*sz,sa=Math.sin(theta)*sz,k=(u,y,w=0)=>v(x+u*ca+w*sa,y*sz,z-u*sa+w*ca);
     const f=[[[k(-.1,0),k(.21,0),k(-.31,.43,-.05)],'#b59c64'],[[k(-.06,0),k(.12,0),k(.09,.63,.05)],'#e8c783'],[[k(-.02,0),k(.25,0),k(.48,.40,.15)],'#b69d5c']];
     add(x,z,f);
    }
   }
  }
  for(let s=trailStart+9+lr()*8;s<course.length+23;s+=25+lr()*13){
   const d=side*(18+lr()*10);
   const n=style==='pine'?4:style==='rock'?3:2;
   for(let i=0;i<n;i++){
    const ss=s+(lr()-.5)*7,dd=d+(lr()-.5)*4,[x,,z]=pathPoint(ss,dd),t=lr()*6.28,ca=Math.cos(t),sa=Math.sin(t),
      sz=style==='rock'?(i===0?2.3+lr()*.7:.95+lr()*1.0):style==='pine'?(i===0?1.55+lr()*.5:.8+lr()*.5):1.15+lr()*.4;
    const k=(u,y,w=0)=>v(x+sz*(u*ca+w*sa),y*sz,z+sz*(-u*sa+w*ca));
    const fn=style==='rock'?scenicMesa:style==='pine'?scenicPine:scenicRoundTree;
    add(x,z,fn(k),true,fn(k,true));patch(ss,dd,1.8*sz,1.5*sz,patchInk[1]);
   }
  }
  // A restrained finish frame outside the baby ring, behind the goal.
  const finish=course.length-1.2,d=side*8.8;
  patch(finish,d,1.3,2.3,patchInk[0]);
  if(style==='flower')cloverGroup(finish,d,10,true);
  else{
   const [x,,z]=pathPoint(finish,d),k=(u,y,w=0)=>pathPoint(finish+w,d+u,y);
   const fn=style==='pine'?scenicPine:scenicMesa;
   // Compact, low shapes; frame the finish without covering the characters.
   const mini=(u,y,w=0)=>k(u*.54,y*.42,w*.54);
   add(x,z,fn(mini,true),true);
  }
 }
 for(const s of [0,course.length]){
  const faces=[];
  for(let j=0;j<10;j++)for(let k=0;k<2;k++){
   const a=-4.32+j*.864,b=a+.864;
   faces.push([strip(s+k*.37-.37,s+k*.37,a,b,a,b,.07),(j+k)%2?'#f3e7cc':'#34433a',.16]);
  }
  if(s===0){
   for(const d of [-4.56,4.56]){
    const inward=d<0?1:-1;
    faces.push([[pathPoint(s,d),pathPoint(s,d+.11),pathPoint(s,d+.11,1.8),pathPoint(s,d,1.8)],'#b39569',1]);
    faces.push([[pathPoint(s,d+.08*inward,1.71),pathPoint(s,d+.76*inward,1.68),
     pathPoint(s+.035,d+.65*inward,1.47),pathPoint(s,d+.08*inward,1.44)],'#d4b788',1]);
   }
  }
  if(s>0){
   for(const d of [-4.6,4.6])faces.push([[pathPoint(s,d),pathPoint(s,d+.19),pathPoint(s,d+.19,3.25),pathPoint(s,d,3.25)],'#d2b991',1]);
   for(let j=0;j<10;j++){const a=-4.6+j*.92,b=a+.92;
    faces.push([[pathPoint(s,a,2.78),pathPoint(s,b,2.78),pathPoint(s,b,3.25),pathPoint(s,a,3.25)],j%2?'#34433a':'#f3e7cc',1]);}
  }
  marks.push({s,faces});
 }
 return {trail,scuffs,scenery,marks,verge,extra,landPatches,detail:groundDetail(seed,edge),footprints:makeFootprints(seed),sparkles:makeSparkles(seed),gradients:new Map()};
}
// Scenic art is pre-baked once per world. Camera parallax only moves the cached strips.
const landscapePalette={
 flower:{sky:['#83c9de','#bbdfd3','#f7eac3'],cloud:['#fffbe2','#d6e6d8'],hills:['#b0cbd0','#89aca6','#759b8d','#638c6d'],hillbase:['#d4d8bc','#abbda4','#87a682','#749869'],ground:['#8fae77','#557c47'],sun:'#fff5c5',cloudAlpha:.84,style:0},
 pine:{sky:['#80b4ca','#b4d2cb','#f0e7b9'],cloud:['#fff5d0','#c3d9d8'],hills:['#a9c0bc','#84a7a4','#63877b','#416958'],hillbase:['#d0d8b6','#a0b8a1','#789781','#608569'],ground:['#91a57a','#426e4c'],sun:'#fff0b3',cloudAlpha:.56,style:1},
 rock:{sky:['#8179af','#cf91a7','#f9cb91'],cloud:['#ffdfb1','#c995ab'],hills:['#c1adca','#a085a5','#91677e','#745966'],hillbase:['#e4bdad','#cf9b9b','#b78985','#b18a78'],ground:['#bca180','#a88a60'],sun:'#ffe2a2',cloudAlpha:.68,style:2},
};
function makeLandscapeArt(style){
 const ink=landscapePalette[style],r=rng(0x574A2CF1+ink.style*101),W=1024,H=220;
 const clouds=document.createElement('canvas');clouds.width=W;clouds.height=H;
 const g=clouds.getContext('2d');
 const cloud=(cx,cy,w,h)=>{
  const grad=g.createLinearGradient(0,cy-h,0,cy+h);
  grad.addColorStop(0,ink.cloud[0]);grad.addColorStop(.6,ink.cloud[0]);grad.addColorStop(1,ink.cloud[1]);
  g.fillStyle=grad;g.globalAlpha=.71;g.beginPath();g.ellipse(cx,cy,w*.5,h*.42,0,0,Math.PI*2);g.fill();
  // Overlapping soft scallops, then transparent fine wisps. No per-frame paths.
  for(let k=0;k<6;k++){const x=cx-w*.44+k*w*.175,y=cy-h*(.08+r()*.13),rw=w*(.12+r()*.12),rh=h*(.28+r()*.24);
   g.beginPath();g.ellipse(x,y,rw,rh,0,0,Math.PI*2);g.fill();}
  g.globalAlpha=.25;g.beginPath();g.ellipse(cx+w*.16,cy+h*.23,w*.62,h*.1,0,0,Math.PI*2);g.fill();
  g.globalAlpha=1;
 };
 for(const [x,y,w,h] of [[145,52,174,35],[462,91,238,36],[784,39,165,27],[904,139,121,18],[245,151,89,15],[603,24,114,13]])cloud(x,y,w,h);
 const ridges=[];
 for(let row=0;row<4;row++){
  const tile=document.createElement('canvas');tile.width=W;tile.height=H;const p=tile.getContext('2d');
  const rr=rng(0x3ebda0f8+ink.style*37+row*389),n=row===3?(style==='rock'?30:64):row===2?29:21;
  const raw=Array.from({length:n},(_,i)=>.48+.19*Math.sin(i/n*Math.PI*4+row*1.12)+.13*Math.sin(i/n*Math.PI*6+row*2)+(.13+row*.017)*(rr()-.5));
  // Keep random variation local but take the edge off needless zig-zags.
  for(let i=0;i<n;i++)raw[i]=mix(raw[i],(raw[(i+n-1)%n]+raw[(i+1)%n])*.5,.31);
  const points=Array.from({length:n+1},(_,i)=>[i*W/n,H*(.82-.70*raw[i%n])]);
  const gradient=p.createLinearGradient(0,H*.12,0,H);gradient.addColorStop(0,ink.hills[row]);gradient.addColorStop(1,ink.hillbase[row]);
  p.beginPath();p.moveTo(0,H);for(const pt of points)p.lineTo(...pt);p.lineTo(W,H);p.closePath();p.fillStyle=gradient;p.fill();
  // A few low-contrast planes hint at separate ridges, rock strata and forest slopes.
  for(let i=1;i<n-2;i+=3+(i%2)){
   const [x,y]=points[i],next=points[i+1],prev=points[i-1];
   p.fillStyle=i%4===1?'#fff9df19':'#203c411b';p.beginPath();
   const low=mix(y,H,.40+rr()*.29);p.moveTo(x,y);p.lineTo(next[0],next[1]);p.lineTo(next[0]+W/n*(1+rr()*1.6),low+rr()*21);
   p.lineTo(prev[0]+W/n*(.2+rr()*.6),low-rr()*12);p.closePath();p.fill();
  }
  if(row===3&&style!=='rock'){
   // Individually varied silhouettes merged into the strip image, not hundreds of draw calls.
   for(let i=1;i<n*2-1;i++){
    const x=i*W/(n*2),k=Math.floor(i/2),y=mix(points[k][1],points[k+1][1],i%2? .5:0)+4;
    const h=5+rr()*(style==='pine'?18:10),w=style==='pine'?h*.31:h*.62;
    p.fillStyle=ink.hills[3];p.beginPath();
    if(style==='pine'){p.moveTo(x-w,y+4);p.lineTo(x,y-h);p.lineTo(x+w,y+4);}
    else {p.ellipse(x,y-h*.35,w,h*.56,0,0,Math.PI*2);}
    p.fill();
   }
  }
  ridges.push(tile);
 }
 // Low-contrast rolling terrain below the silhouettes. Fade to transparent so
 // the perspective-correct course geometry blends into the same palette.
 const plains=document.createElement('canvas');plains.width=W;plains.height=110;const pg=plains.getContext('2d');
 const pr=rng(0x3b17fd+ink.style*251);
 for(let i=0;i<4;i++){
  const y=i*15+8;pg.beginPath();pg.moveTo(0,y);
  for(let t=0;t<=20;t++)pg.lineTo(t*W/20,y+5*Math.sin(t/20*Math.PI*4+i*1.7)+4*Math.sin(t/20*Math.PI*8+i));
  pg.lineTo(W,y+33);pg.lineTo(0,y+35);pg.closePath();
  const grad=pg.createLinearGradient(0,y,0,y+35);grad.addColorStop(0,ink.hillbase[(i+2)%4]+'65');grad.addColorStop(1,ink.ground[0]+'00');
  pg.fillStyle=grad;pg.fill();
 }
 for(let n=0;n<19;n++){
  const x=30+pr()*(W-60),y=10+pr()*60,spread=15+pr()*30;
  // Subtle scenic drifts in the far foothills. Rendered once to the same
  // strip cache. No per-frame detail texture generation.
  for(let i=0;i<4;i++){
   const px=x+(pr()-.5)*spread*1.5,py=y+(pr()-.5)*6,w=(6+pr()*20)*(.4+y/95);
   pg.fillStyle=style==='rock'?'#94747135':style==='pine'?'#456b5631':'#668a5130';
   pg.beginPath();pg.ellipse(px,py,w,1+y/35,0,0,Math.PI*2);pg.fill();
  }
  if(style==='pine'){
   for(let i=0;i<6;i++){const px=x+(i-2.5)*4+pr()*4,h=2+pr()*5+y*.04;pg.fillStyle='#4d705f42';pg.beginPath();pg.moveTo(px-h*.35,y);pg.lineTo(px,y-h);pg.lineTo(px+h*.35,y);pg.fill();}
  }else if(style==='rock'&&n%3===0){
   const q=3+y*.055;pg.fillStyle='#906b7870';pg.beginPath();pg.moveTo(x-spread*.45,y);pg.lineTo(x-spread*.32,y-q);pg.lineTo(x-spread*.09,y-q);pg.lineTo(x-spread*.04,y-q*1.45);pg.lineTo(x+spread*.12,y-q*1.45);pg.lineTo(x+spread*.22,y-q*.5);pg.lineTo(x+spread*.35,y);pg.fill();
  }else if(style==='flower'&&n%2===0){
   for(let i=0;i<7;i++){const px=x+(pr()-.5)*spread*.8,py=y+pr()*2;pg.fillStyle=i%2?'#f7e8c452':'#e8d0cf42';pg.fillRect(px,py,2,1);}
  }
 }
 return {ink,clouds,ridges,plains};
}
function hillLayer(horizon){
 // A horizontal ground plane projects to this horizon. Never paint sky below
 // it, even if the finite scenery polygons end or leave openings during orbit.
 const w=canvas.width,h=canvas.height,base=Math.floor(clamp(horizon,0,h)),
  range=Math.max(1,Math.round(base/5)*5),key=h+':'+range;
 const art=world.landscape??=makeLandscapeArt(course.decor),ink=art.ink;
 let grad=world.gradients.get(key);
 if(!grad){
  if(world.gradients.size>38)world.gradients.clear();
  const sky=ctx.createLinearGradient(0,0,0,range);
  sky.addColorStop(0,ink.sky[0]);sky.addColorStop(.53,ink.sky[1]);sky.addColorStop(1,ink.sky[2]);
  const ground=ctx.createLinearGradient(0,range-1,0,range+h*.40);
  ground.addColorStop(0,ink.ground[0]);ground.addColorStop(1,ink.ground[1]);
  grad={sky,ground};world.gradients.set(key,grad);
 }
 // Opaque, continuous ground underlay for every downward ray. The local
 // world-space road, shadows, slope facets and props are drawn over it.
 ctx.fillStyle=grad.ground;ctx.fillRect(0,0,w,h);
 const tile=(img,y,wid,hei,shift)=>{
  const x=-((shift%wid)+wid)%wid;
  for(let q=x;q<w;q+=wid)ctx.drawImage(img,Math.floor(q),y,Math.ceil(wid)+1,hei);
 };
 if(base>0){
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,base);ctx.clip();
 ctx.fillStyle=grad.sky;ctx.fillRect(0,0,w,base);
 const sun=.71-Math.sin(yaw+.21)*.17,sx=w*sun,sy=Math.max(h*.036,base*.34);
 const radius=Math.min(h*.043,w*.048);
 // Tiny diffuse halo is just three filled discs, not a fullscreen effect.
 for(let i=3;i>0;i--){ctx.globalAlpha=.09;ctx.fillStyle=ink.sun;ctx.beginPath();ctx.arc(sx,sy,radius*(1+i*.55),0,Math.PI*2);ctx.fill();}
 ctx.globalAlpha=1;ctx.fillStyle=ink.sun;ctx.beginPath();ctx.arc(sx,sy,radius,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=ink.cloudAlpha;
 tile(art.clouds,0,w*1.55,base*.89,w*(yaw*.092+camZ*.0011));
 ctx.globalAlpha=1;
 const tall=[.95,.73,.53,.32];
 for(let i=0;i<4;i++){
  const hei=Math.max(10,Math.min(h*.215,base*.96)*tall[i]);
  tile(art.ridges[i],base-hei+2,w*(1.50-i*.13),hei+3,w*(.21*i+yaw*(.105+i*.044)+camZ*(.0011+i*.00093)));
 }
 ctx.restore();
 }
 if(base<h)tile(art.plains,base,w*1.48,h*.20,w*(yaw*.26+camZ*.008));
}
function track(){
 for(const {s,faces} of world.extra)if(s>camZ-42&&s<camZ+75)for(const [points,color] of faces)poly(points,color,0,.001);
 for(const {s,points,color} of world.landPatches)if(s>camZ-36&&s<camZ+55)poly(points,color,0,.002);
 const start=Math.max(0,Math.floor((camZ-52-trailStart)/trailStep)),end=Math.min(world.trail.length,Math.ceil((camZ+70-trailStart)/trailStep));
 for(let k=start;k<end;k++){
  const [middle,left,right]=world.trail[k];
  poly(left,world.verge,0,.01);poly(right,world.verge,0,.01);poly(middle,course.dirt[0],0,.02);
 }
 drawGroundDetail(start,end);
 for(const {s,face,color} of world.scuffs)if(s>camZ-43&&s<camZ+48)poly(face,color,0,.04);
 for(const {s,faces} of world.marks)if(s>camZ-55&&s<camZ+75)for(const [points,color,layer] of faces)poly(points,color,0,layer);
}
function decor(){
 const [cx,,cz]=camera.pos;
 for(const {x,z,faces,tall,farFaces} of world.scenery){
  if(Math.abs(z-camZ)>52||Math.abs(x-camX)>43)continue;
  const d=(x-cx)**2+(z-cz)**2;
  if(tall&&d<19)continue;
  const detail=farFaces&&d>23*23?farFaces:faces;
  for(const [points,color] of detail)poly(points,color,0,1);
 }
}
// Ring profiles: [forward z, center height, half width, half height].
// The neck and rump share one skin; the head overlaps the neck at its rotation joint.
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
// Cached cut-in portraits use a continuous curved cuff-to-paw surface.
const cardPawProfile=[
 [0,0,0,0],[.12,0,.066,.060],[.30,0,.081,.069],
 [.54,0,.077,.075],[.73,0,.080,.082],[.86,0,.072,.072],
 [.95,0,.048,.050],[1,0,0,0]
];
const paletteCache=new Map();
function coatMix(a,b,t){
 let row=paletteCache.get(a);if(!row){row=new Map();paletteCache.set(a,row)}
 let cell=row.get(b);if(!cell){cell=new Map();row.set(b,cell)}
 const key=Math.round(t*32),cached=cell.get(key);if(cached!==undefined)return cached;
 const d=[a,b].map(c=>parseInt(c.slice(1),16));
 const h=[16,8,0].map(sh=>Math.round(mix((d[0]>>sh)&255,(d[1]>>sh)&255,t)).toString(16).padStart(2,'0'));
 const c='#'+h.join('');cell.set(key,c);return c;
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
  return {id:i*n+j,pos:[a*u,y+b*v,z],normal:mag?[nx/mag,ny/mag,nz/mag]:[0,0,i===0?-1:1],band,side:u,elevation:v};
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
 const mesh={vertices:points.flat(),faces};cache.set(key,mesh);return mesh;
}
function paintForm(profile,n,turn,paint,soft=false,refine=false,joint=null){
 const mesh=form(profile,n,refine),transformed=new Array(mesh.vertices.length);
 for(const a of mesh.vertices){
  if(joint){
   const local=joint.local(a.pos);
   const coord=joint.weight(a)>.01?joint.inverse(local):null;
   transformed[a.id]={pos:joint.place(local),coord,bits:coord?interiorJointBits(...coord):0};
  }else transformed[a.id]={pos:turn(a.pos)};
 }
 const lamp=[-.35,.86,.36],eye=camera.pos;
 for(const f of mesh.faces){
  const ids=f.verts,i0=transformed[ids[0].id],i1=transformed[ids[1].id],i2=transformed[ids[2].id];
  const i3=ids.length===4?transformed[ids[3].id]:null;
  if(joint&&(i0.bits&i1.bits&i2.bits&(i3?.bits??3)))continue;
  const a=i0.pos,b=i1.pos,c=i2.pos,
    ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2];
  const nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;
  if(nx*(eye[0]-a[0])+ny*(eye[1]-a[1])+nz*(eye[2]-a[2])<=0)continue;
  const l=Math.hypot(nx,ny,nz);
  if(l<.00001)continue;
  const shade=.85+.18*(nx*lamp[0]+ny*lamp[1]+nz*lamp[2])/l;
  const points=i3?[a,b,c,i3.pos]:[a,b,c];
  const skin=soft?ids.map(vert=>{
   const t=transformed[vert.id];
   if(!t.color){
    const tip=turn(vert.pos.map((x,k)=>x+vert.normal[k]*.012));
    const dx=tip[0]-t.pos[0],dy=tip[1]-t.pos[1],dz=tip[2]-t.pos[2];
    const power=(dx*lamp[0]+dy*lamp[1]+dz*lamp[2])/Math.max(Math.hypot(dx,dy,dz),.001);
    const base=paint(vert),sampled=t.coord?joint.blend(vert,t.coord,base):null;
    t.color=tint(sampled?.color??base,.85+.18*(sampled?mix(power,sampled.power,sampled.weight):power));
   }
   return t.color;
  }):null;
  let flat=paint(f);
  if(joint&&!soft&&i0.coord&&i1.coord&&i2.coord&&(!i3||i3.coord)){
   const ct=[];
   for(let k=0;k<3;k++)ct[k]=(i0.coord[k]+i1.coord[k]+i2.coord[k]+(i3?.coord[k]??0))/ids.length;
   flat=joint.blend(f,ct,flat)?.color??flat;
  }
  poly(points,tint(flat,shade),0,surface,skin);
 }
}

function ceremonyPosition(rank){
 const [x,z]=finishMarks[rank],a=ceremony.angle,cs=Math.cos(a),sn=Math.sin(a);
 return {x:ceremony.x+cs*x+sn*z,z:ceremony.z-sn*x+cs*z,direction:a};
}
function wholeBodyRig(p,heading,pose){
 const cs=Math.cos(heading),sn=Math.sin(heading),rc=Math.cos(pose.roll),rs=Math.sin(pose.roll);
 const pc=Math.cos(pose.lean),ps=Math.sin(pose.lean);
 const vector=([x,y,z])=>{
  const a=rc*x-rs*y,b=rs*x+rc*y,up=pc*b-ps*z,forward=ps*b+pc*z;
  return [cs*a+sn*forward,up,-sn*a+cs*forward];
 };
 const point=([x,y,z])=>{
  const q=vector([x,y-.54,z]);return [p.x+q[0],.54+q[1]+pose.lift,p.z+q[2]];
 };
 return {vector,point};
}
// Per-race renderer state. Two rear paw contacts, six reusable flecks per runner.
function makeFootprints(seed){
 return entrants.map((_,i)=>({
  draw:rng(seed^0x51d1fe03^Math.imul(i+1,0x83769)),
  raised:[false,false], cursor:0, flecks:Array.from({length:6},()=>({end:0}))
 }));
}
function groundOval(x,z,cs,sn,rx,rz,ink,layer){
 const ring=[];
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,u=Math.cos(a)*rx,w=Math.sin(a)*rz;
  ring.push(v(x+cs*u+sn*w,.04,z-sn*u+cs*w));
 }
 poly(ring,ink,0,layer);
}
function bodyShade(p,cs,sn,stand,bob,near){
 const back=.11+.48*stand, x=p.x-sn*back,z=p.z-cs*back;
 const reach=.98-.39*stand, float=smooth((bob+.02)/.15);
 groundOval(x+.075,z-.065,cs,sn,.63,reach+.13,'#472e2430',.20);
 if(near){
  groundOval(x,z,cs,sn,.51,reach,'#422b263b',.201);
  groundOval(x,z,cs,sn,.37,reach*.78,fadeInk('#38221c',.25-.14*float),.202);
 }
}
function fadeInk(ink,opacity){
 return ink+Math.round(opacity*255).toString(16).padStart(2,'0');
}
function pawShade([x,y,z],cs,sn,front){
 // Pads have a vertical radius of .066. Their compact contact core falls
 // away first, leaving a faint broad patch until the paw has lifted clear.
 const h=Math.max(0,y-.087);
 if(h>=.17)return;
 const w=front?.133:.158, l=front?.19:.24;
 groundOval(x,z,cs,sn,w+.36*h,l+.28*h,fadeInk('#36231c',.26*(1-smooth(h/.17))),.212);
 if(h<.071)groundOval(x,z,cs,sn,w*.78,l*.78,fadeInk('#291c19',.56*(1-smooth(h/.071))),.213);
}
// Read the two rear pad positions from the animated model. A held pad can
// trigger only once, including during the very first stride out of the gate.
function rearStrike(trail,side,[x,y,z],cs,sn,speed,sprint){
 const foot=side===1?1:0;
 if(y>.126)trail.raised[foot]=true;
 if(y>.096||!trail.raised[foot])return;
 trail.raised[foot]=false;
 const dash=sprint>.47, draw=trail.draw, force=clamp(speed/6,.68,1.10);
 // The shorter inside pair dissipates by the next footfall. The traveling
 // pair crosses one more step. Both gaits reuse the original six slots.
 const span=Math.PI/(1.65*1.30*speed);
 for(let j=0;j<(dash?4:2);j++){
  const f=trail.flecks[trail.cursor];
  trail.cursor=(trail.cursor+1)%trail.flecks.length;
  const inner=dash&&j<2, chip=(j&1)===1;
  const back=speed*((chip?.53:.24)+draw()*.11)*(inner?.51:1);
  const lateral=side*((chip?.46:1.18)+draw()*.52)*(inner?-1:1);
  f.x=x-sn*.15;f.z=z-cs*.15;
  f.vx=cs*lateral-sn*back;f.vz=-sn*lateral-cs*back;
  f.start=raceTime;
  f.dash=dash;f.chip=chip;
  f.life=dash?Math.min(inner?.17:.345,span*(inner?1.09:1.93)):(chip?.33:.39);
  f.end=raceTime+f.life;
  f.r=(chip?.127:.225)*(dash?1.72:1)*(inner?.79:1)*force*(.92+.16*draw());
  f.h=(chip?.52:.18)*(dash?1.64:1)*(inner?.51:1)*force*(.90+.20*draw());
  f.turn=(draw()-.5)*.8;f.spin=side*(1.4+draw()*1.7);
  f.ink=tint(course.dirt[3],chip?.67:.94);
  f.light=tint(course.dirt[2],chip?1.07:inner?1.20:1.31);
 }
}
function drawKicks(trail){
 for(const f of trail.flecks){
  if(f.end<=raceTime)continue;
  const age=raceTime-f.start,t=age/f.life;
  const x=f.x+f.vx*age,z=f.z+f.vz*age;
  const arc=4*t*(1-t),fade=1-smooth((t-.48)/.52);
  const size=f.r*(f.chip?1-.31*t:.67+.61*smooth(t*2.1));
  const y=.035+size*(f.chip?.71:.49)+f.h*arc;
  if(fade<.016)continue;
  // Project in world space so a turning view preserves the launch point
  // and a receding clod gets smaller. Stay beneath every runner and prop.
  if(!f.chip){
   const width=size*(.84-.23*arc);
   groundOval(x,z,1,0,width,width*.78,fadeInk('#653b26',(.23-.11*arc)*fade),.215);
  }
  const angle=f.turn*(f.chip?1:.31)+(f.chip?f.spin*t:0);
  const c=Math.cos(angle)*size,s=Math.sin(angle)*size;
  const point=(u,w)=>{
   const a=u*c-w*s,b=u*s+w*c;
   return [x+camera.right[0]*a+camera.up[0]*b,y+camera.up[1]*b,z+camera.right[2]*a+camera.up[2]*b];
  };
  const alpha=fade*(f.chip?.99:.89);
  if(f.chip){
   const a=point(-.88,-.12),b=point(-.29,.83),tip=point(.84,.45),d=point(.62,-.54),e=point(-.23,-.71);
   poly([a,b,tip,d,e],fadeInk(f.ink,alpha),0,.237);
   poly([a,b,tip,point(.23,.04)],fadeInk(f.light,alpha),0,.238);
  }else{
   // A low, rolling scallop, with a sunlit crown and a shaded underside.
   const a=point(-1.15,-.14),b=point(-.92,.37),d=point(-.56,.44),e=point(-.24,.79);
   const g=point(.25,.76),h=point(.59,.39),i=point(.91,.32),j=point(1.12,-.12);
   poly([a,b,d,e,g,h,i,j,point(.69,-.55),point(-.76,-.54)],fadeInk(f.ink,alpha),0,.23);
   poly([a,b,d,e,g,h,i,j,point(.51,-.22),point(.05,-.09),point(-.53,-.28)],fadeInk(f.light,alpha),0,.231);
   poly([d,e,g,point(.43,.56),point(-.11,.55)],fadeInk('#fff2cf',.81*fade),0,.232);
  }
 }
}

// A separate stream per runner. Six packets of seven colours cover 0.4 s.
// Only the renderer owns this state. No course, footfall or race draws are used.
const prism=['#ff3769','#ff8526','#ffe52d','#40f594','#2deaff','#5882ff','#ca68ff'];
function makeSparkles(seed){
 return entrants.map((_,i)=>({
  draw:rng(seed^0x6a47c21d^Math.imul(i+1,0x769ccb)),
  next:0,until:0,cursor:0,
  slots:Array.from({length:42},()=>({start:-Infinity,end:0}))
 }));
}
// Cache both silhouettes, their coloured edges and their light falloff once.
let sparkAtlas;
function makeSparkAtlas(){
 const img=document.createElement('canvas');
 img.width=64*prism.length;img.height=128;
 const g=img.getContext('2d');
 for(let i=0;i<prism.length;i++)for(const star of [false,true]){
  g.save();g.translate(i*64+32,star?96:32);
  const col=prism[i],glow=g.createRadialGradient(0,0,0,0,0,32);
  glow.addColorStop(0,col+'ea');glow.addColorStop(.43,col+'80');glow.addColorStop(1,col+'00');
  g.fillStyle=glow;g.fillRect(-32,-32,64,64);
  const shape=(size,ink)=>{
   g.beginPath();
   if(star){
    g.moveTo(0,-size);
    for(let k=0;k<4;k++){
     g.quadraticCurveTo(size*.14,-size*.14,size,0);g.rotate(Math.PI/2);
    }
   }else g.arc(0,0,size,0,2*Math.PI);
   g.fillStyle=ink;g.fill();
  };
  shape(star?31:21,col);
  shape(star?19:10,'#fffff3');
  g.restore();
 }
 return img;
}
function dashSparkles(r,p,cs,sn,active){
 const trail=world.sparkles[r.i];
 if(panMotion.matches){
  if(trail.until)for(const f of trail.slots)f.end=0;
  trail.until=trail.next=0;
  return;
 }
 if(!active)trail.next=0;
 else if(raceTicks>=trail.next){
  trail.next=(trail.next||raceTicks)+4;
  const draw=trail.draw,shift=Math.floor(draw()*7),side=draw()<.5?-1:1;
  for(let j=0;j<7;j++){
   const f=trail.slots[trail.cursor];
   trail.cursor=(trail.cursor+1)%trail.slots.length;
   const u=side*(j%2?-1:1),across=u*(.50+.44*draw()),behind=1.17*draw()-.13;
   f.x=p.x+cs*across-sn*behind;f.z=p.z-sn*across-cs*behind;
   f.y=.91+((j*3%7)+draw())*.238;
   const lateral=u*(.12+.83*draw()),back=.58+draw()*1.52;
   f.vx=cs*lateral-sn*back;f.vz=-sn*lateral-cs*back;f.vy=.18+draw()*.93;
   f.start=raceTime;f.end=raceTime+.40;
   f.hue=(j+shift)%7;f.star=j%2===0;
   f.radius=j===2?.285+draw()*.065:f.star?.153+draw()*.102:.053+draw()*.046;
   f.phase=draw()*Math.PI*2;f.rate=20+draw()*19;
   trail.until=f.end;
  }
 }
 if(raceTime>=trail.until)return;
 sparkAtlas??=makeSparkAtlas();
 for(const f of trail.slots){
  if(raceTime>=f.end)continue;
  const age=raceTime-f.start,t=age/.40;
  const q=transform([f.x+age*f.vx,f.y+age*f.vy,f.z+age*f.vz]);
  if(q[2]<.35)continue;
  const [x,y]=screen(q);
  const pulse=.5+.5*Math.cos(f.phase+age*f.rate);
  const fade=(.52+.48*smooth(t/.13))*(1-smooth((t-.43)/.57));
  const opacity=fade*(.43+.57*pulse);
  const size=Math.min(targetCanvas.height*.043,f.radius*camera.focal/q[2])*(.68+.36*pulse)*(1-.27*t);
  if(opacity<.025||size<.49||x+size<0||x-size>targetCanvas.width||y+size<0||y-size>targetCanvas.height)continue;
  // Paint behind the whole pack and the course markers, above the dust.
  polygons.push({layer:.245,z:q[2],p:[x-size,y-size,size*2,f.hue*64,f.star?64:0,opacity]});
 }
}

// Short-lived actor-specific world-space effects. Independent seed and fixed
// slots: no clock, controls, simulation state or original RNG are changed.
const raceFXLimit=84;
let raceFX=null, eventFXAtlas;
const fxColors=['#f4dfab','#ffab79','#f0d374','#d4e7a6','#9de7e9','#e8b8ff'];
const fxKinds={
 launch:[4,.56,.30,0], shock:[6,.60,1.16,1], fight:[5,.54,.89,1],
 meal:[5,.68,1.03,3], trick:[7,.66,.99,2], sprint:[5,.53,.75,4], finish:[10,.90,1.32,5]
};
function resetRaceFX(seed){
 raceFX={slots:Array.from({length:raceFXLimit},()=>({end:0})),cursor:0,pick:rng(seed^0x367fac13),
  finished:Array(entrants.length).fill(false),sprinting:Array(entrants.length).fill(false)};
 delete canvas.dataset.raceFx; delete canvas.dataset.raceFxVisible;
}
function clearRaceFX(){
 if(raceFX)for(const f of raceFX.slots)f.end=0;
 delete canvas.dataset.raceFx;delete canvas.dataset.raceFxVisible;
}
function emitRaceFX(kind,r){
 if(panMotion.matches||!raceFX||!r||!fxKinds[kind])return;
 const [count,life,height,tile]=fxKinds[kind],p=position(r),draw=raceFX.pick;
 for(let i=0;i<count;i++){
  const f=raceFX.slots[raceFX.cursor];raceFX.cursor=(raceFX.cursor+1)%raceFXLimit;
  const a=draw()*Math.PI*2,d=.49+draw()*.53;
  const x=Math.cos(a),z=Math.sin(a);
  f.x=p.x+x*d;f.z=p.z+z*d;
  f.y=kind==='launch'?.12+draw()*.12:height+draw()*.28;
  f.vx=x*(.85+draw()*.8);f.vz=z*(.7+draw()*.7);
  f.vy=.70+draw()*(kind==='finish'?2.0:1.35);
  f.radius=(kind==='launch'?.13:.10)+draw()*.12;
  f.start=raceTime;f.life=life*(.78+draw()*.23);f.end=f.start+f.life;f.tile=kind==='finish'?(i%3===0?2:5):tile;
 }
 canvas.dataset.raceFx=kind;
}
function tickRaceFX(){
 if(!raceFX)return;
 for(const r of actors){
  if(!raceFX.finished[r.i]&&Number.isFinite(r.finished)){
   raceFX.finished[r.i]=true;emitRaceFX('finish',r);
  }
  const sprint=r.rushEnd>raceTime&&r.rushPose>.67&&!r.meet&&!r.left;
  if(sprint&&!raceFX.sprinting[r.i])emitRaceFX('sprint',r);
  raceFX.sprinting[r.i]=sprint;
 }
}
function buildEventFXAtlas(){
 const img=document.createElement('canvas');img.width=fxColors.length*32;img.height=32;
 const out=img.getContext('2d');
 for(let i=0;i<fxColors.length;i++){
  out.save();out.translate(i*32+16,16);out.fillStyle=fxColors[i];
  out.beginPath();
  if(i===0){ // dust puff
   out.arc(-3,2,9,0,Math.PI*2);out.arc(4,-2,9,0,Math.PI*2);out.fill();
  }else if(i===1||i===2||i===4){ // four-point impact twinkle
   out.moveTo(0,-13);out.lineTo(3,-3);out.lineTo(11,0);out.lineTo(3,3);out.lineTo(0,13);out.lineTo(-3,3);out.lineTo(-11,0);out.lineTo(-3,-3);out.closePath();out.fill();
   out.fillStyle='#fff7df';out.fillRect(-2,-2,4,4);
  }else{ // airy leaf/petal
   out.ellipse(0,0,6,11,.66,0,Math.PI*2);out.fill();
   out.fillStyle='#fff9df88';out.fillRect(-1,-5,2,7);
  }
  out.restore();
 }
 return img;
}
function drawRaceFX(){
 if(!raceFX||panMotion.matches||mode!=='race'){if(panMotion.matches)clearRaceFX();return}
 let visible=0;
 for(const f of raceFX.slots){
  if(raceTime>=f.end)continue;
  const age=raceTime-f.start,t=age/f.life;
  const y=Math.max(.06,f.y+age*f.vy-1.8*age*age),q=transform([f.x+age*f.vx,y,f.z+age*f.vz]);
  if(q[2]<.4)continue;
  const [x,sy]=screen(q),d=Math.min(targetCanvas.height*.029,f.radius*camera.focal/q[2])*(.68+.32*Math.sin(Math.PI*t))*2;
  const opacity=(f.tile===0?.54:.86)*(1-smooth((t-.22)/.78));
  if(d<1.2||opacity<.035||x+d<0||x-d>targetCanvas.width||sy+d<0||sy-d>targetCanvas.height)continue;
  eventFXAtlas??=buildEventFXAtlas();
  polygons.push({layer:.246,z:q[2],p:[x-d*.5,sy-d*.5,d,f.tile,opacity]});visible++;
 }
 if(canvas.dataset.raceFxVisible!==String(visible))canvas.dataset.raceFxVisible=String(visible);
 if(!visible&&raceFX.slots.every(f=>raceTime>=f.end))delete canvas.dataset.raceFx;
}

// The following children are spectators, not racers. They use a separate
// seed, fixed formation offsets, and the same course coordinate as the tail.
const BABY_COUNT=42, BABY_TILE=80, BABY_DIRECTIONS=16, babyTiles=new Map();
let babyCrowd=[],heartSlots=[],heartCursor=0,heartIndex=0,heartNext=0,babyHeartTile=null;
const BABY_HEART_LIMIT=24;
function resetBabyHearts(){
 heartSlots=Array.from({length:BABY_HEART_LIMIT},()=>({end:0}));heartCursor=heartIndex=0;heartNext=0;
 canvas.dataset.babyHearts='0';
}
function babyHeartSprite(){
 if(babyHeartTile)return babyHeartTile;
 const img=document.createElement('canvas');img.width=img.height=24;const g=img.getContext('2d');
 g.beginPath();g.moveTo(12,21);g.bezierCurveTo(8,17,2,13,2,8);g.bezierCurveTo(2,2,9,1,12,6);g.bezierCurveTo(15,1,22,2,22,8);g.bezierCurveTo(22,13,16,18,12,21);g.closePath();
 g.fillStyle='#ef7390';g.fill();g.strokeStyle='#fff0de';g.lineWidth=1.3;g.stroke();
 g.fillStyle='#ffbdc5';g.beginPath();g.ellipse(7.5,7,2.1,1.7,-.5,0,Math.PI*2);g.fill();
 babyHeartTile=img;return img;
}
function drawBabyHearts(positions){
 if(mode!=='race'||panMotion.matches||!positions.length){canvas.dataset.babyHearts='0';return}
 if(raceTime>=heartNext){
  heartNext=raceTime+.105;
  const b=positions[(heartIndex++*11)%positions.length],f=heartSlots[heartCursor++%BABY_HEART_LIMIT],a=b.direction;
  const side=heartIndex%2?1:-1;
  f.x=b.x+.11*Math.cos(a)*side;f.z=b.z-.11*Math.sin(a)*side;
  f.y=.63*b.size;f.vx=.18*Math.cos(a)*side-.25*Math.sin(a);f.vz=-.18*Math.sin(a)*side-.25*Math.cos(a);
  f.start=raceTime;f.end=raceTime+1.12;f.size=.105+.025*(heartIndex%3);
 }
 let drawn=0;
 for(const f of heartSlots){
  if(raceTime>=f.end||f.end===0)continue;
  const age=raceTime-f.start,u=age/1.12,q=transform([f.x+f.vx*age,f.y+.72*age,f.z+f.vz*age]);
  if(q[2]<.4)continue;
  const [x,y]=screen(q),d=clamp(f.size*2*camera.focal/q[2],6.2,13);
  const opacity=.88*smooth(u/.11)*(1-smooth((u-.50)/.50));
  if(opacity<.04||x+d<0||x-d>targetCanvas.width||y+d<0||y-d>targetCanvas.height)continue;
  polygons.push({p:[x-d/2,y-d/2,d],sprite:babyHeartSprite(),opacity,layer:1,z:q[2]+.02});drawn++;
 }
 canvas.dataset.babyHearts=String(drawn);
}
function resetBabyCrowd(seed){
 const r=rng(seed^0x29DA8831);
 babyCrowd=[];
 // Broad middle and tapered front/rear; small irregular offsets avoid a
 // marching grid without letting the children cross the racing boundary.
 for(const [row,count] of [5,7,8,8,8,6].entries()){
  const shift=(r()-.5)*.26;
  for(let col=0;col<count;col++){
   const lane=(col-(count-1)*.5)*.91+shift+(r()-.5)*.20;
   const back=2.14+row*1.12+(r()-.5)*.45+.13*Math.abs(lane);
   babyCrowd.push({back,lane,phase:r()*Math.PI*2,size:.91+r()*.24,tempo:.91+r()*.18});
  }
 }
 resetBabyHearts();canvas.dataset.babyCount=String(BABY_COUNT);canvas.dataset.babyDirections=String(BABY_DIRECTIONS);canvas.dataset.babyCelebration='0';
}
function babyPositions(){
 if(!babyCrowd.length||mode==='result'||ceremony)return [];
 const tail=actors.reduce((a,b)=>a.s<=b.s?a:b), moving=mode==='race'&&!panMotion.matches?clamp(tail.speed/4.7,0,1):0;
 const runT=mode==='race'?raceTime:now*.22;
 return babyCrowd.map((b,i)=>{
  const step=(tail.s*.87*b.tempo+runT*2.1*moving+b.phase),wobble=panMotion.matches?0:Math.sin(step)*.095*moving,
    s=tail.s-b.back+(panMotion.matches?0:Math.sin(step+b.phase)*.095*moving),
    direction=Math.atan2(course.curve(s+.10)-course.curve(s-.10),.20),
    d=b.lane+wobble,xyz=pathPoint(s,d);
  const gait=moving>.10?Math.floor(((step/(Math.PI*2))%1+1)%1*4):0;
  return {x:xyz[0],z:xyz[2],s,direction,gait,size:b.size,moving,i};
 });
}
// Small 3-D juvenile meshes baked into sixteen camera-relative directions,
// two elevation bands, four running phases. Each visible baby costs one
// cached body sprite and one ground shadow, not a full adult mesh.
function babyTile(direction,elevation,gait,stand=false){
 const key=direction+':'+elevation+':'+(stand?'cheer':gait);
 if(babyTiles.has(key))return babyTiles.get(key);
 const img=document.createElement('canvas');img.width=img.height=stand?104:BABY_TILE;
 const out=img.getContext('2d'),angle=direction*2*Math.PI/BABY_DIRECTIONS,pitch=elevation?.73:.31,sa=Math.sin(angle),ca=Math.cos(angle),sp=Math.sin(pitch),cp=Math.cos(pitch),D=5,F=284;
 const old=[camera,polygons,rings,surface,targetCanvas];let anchor,scale;
 try{
  camera={pos:v(sa*cp*D,.31+sp*D,ca*cp*D),front:v(-sa*cp,-sp,-ca*cp),right:v(ca,0,-sa),up:v(-sa*sp,cp,-ca*sp),focal:F};
  polygons=[];rings=[];surface=1;targetCanvas=img;
  const p={x:0,z:0},phase=gait*Math.PI/2,bob=.018*Math.abs(Math.sin(phase));
  // Rounder silhouette and vertex-normal lighting, baked only when a tile is first needed.
  // Preserve the same atlas dimensions, number of directions and per-frame sprite count.
  const E=(x,y,z,a,b,c,col,detail=8)=>{
   const [segments,bands]=detail===10?[20,12]:detail===8?[16,9]:[12,7];
   ellipse(p,0,[x,y,z,a,b,c,col],segments,bands,true);
  };
  if(stand){
   E(0,.38,-.035,.244,.31,.23,'#c4a17b',10);
   E(0,.215,-.20,.15,.12,.15,'#a48666');
   E(0,.76,.075,.235,.235,.23,'#c9ab86',10);
   E(0,.696,.269,.167,.134,.126,'#e8cfab');
   E(0,.45,.133,.181,.219,.104,'#e0c19a');
   for(const side of [-1,1]){
    E(side*.181,.923,.03,.083,.087,.064,'#b59470');
    E(side*.183,.932,.068,.051,.052,.021,'#80614d',6);
    E(side*.123,.805,.252,.028,.036,.019,'#41342b',6);
    E(side*.126,.816,.265,.009,.010,.009,'#fff5dc',6);
    E(side*.203,.50,.12,.086,.135,.092,'#a58665',8);
    E(side*.204,.583,.208,.081,.09,.079,'#8f7359',6);
    E(side*.137,.096,.05,.105,.088,.12,'#8f7359',8);
   }
   E(0,.735,.369,.060,.041,.043,'#514136',8);
   E(0,.66,.34,.030,.016,.017,'#775d49',6);
  }else{
  E(0,.26+bob,-.12,.26,.235,.37,'#c4a17b',10);
  E(0,.29+bob,-.43,.15,.11,.15,'#a48666');
  E(0,.37+bob,.255,.242,.24,.254,'#c9ab86',10);
  E(0,.305+bob,.455,.175,.145,.135,'#e8cfab');
  for(const side of [-1,1]){
   E(side*.184,.53+bob,.21,.085,.09,.064,'#b59470');
   E(side*.187,.542+bob,.248,.052,.054,.021,'#80614d',6);
   E(side*.121,.419+bob,.442,.028,.038,.019,'#41342b',6);
   E(side*.125,.432+bob,.456,.009,.010,.009,'#fff5dc',6);
   E(side*.154,.345+bob,.427,.057,.03,.030,'#c7a47c',6);
   for(const front of [-1,1]){
    const swing=Math.sin(phase+((front===side)?0:Math.PI));
    E(side*.172,.088+Math.max(0,swing)*.055,front*.235+swing*.105,.082,.070,.113,'#8f7359',6);
   }
  }
  E(0,.345+bob,.555,.064,.043,.046,'#514136',8);
  E(0,.270+bob,.529,.033,.016,.018,'#775d49',6);
  }
  paintPolys(out);
  const q=transform([0,0,0]);anchor=screen(q);scale=F/q[2];
 }finally{[camera,polygons,rings,surface,targetCanvas]=old;}
 const tile={img,anchor,scale};babyTiles.set(key,tile);canvas.dataset.babyCachedDirections=String(new Set([...babyTiles.keys()].map(k=>k.split(':')[0])).size);return tile;
}
function celebrationBabyPositions(age){
 const a=ceremony.angle,ca=Math.cos(a),sa=Math.sin(a);
 const centerZ=-1.34,phaseOffset=.075;
 return babyCrowd.map((b,i)=>{
  const theta=2*Math.PI*(i+.13*Math.sin(b.phase))/BABY_COUNT+phaseOffset,
   lx=4.70*Math.sin(theta),
   // Give the foreground racers clear breathing room without moving the rear arc.
   lz=centerZ+3.93*Math.cos(theta)+1.72*Math.max(0,Math.cos(theta))**1.35;
  const phase=((Math.max(0,age)*1.32+b.phase/(Math.PI*2))%1);
  const lift=panMotion.matches?0:(phase<.66?.35*Math.sin(Math.PI*phase/.66):0)*smooth(age/.27);
  return {x:ceremony.x+ca*lx+sa*lz,z:ceremony.z-sa*lx+ca*lz,
   direction:a+Math.atan2(-lx,centerZ-lz),gait:0,size:b.size*.95,stand:true,lift,i};
 });
}
function drawBabyCrowd(positions){
 let drawn=0;
 for(const b of positions){
  const q=transform([b.x,b.lift||0,b.z]);if(q[2]<.40||q[2]>95)continue;
  const factor=camera.focal/q[2]*b.size;
  if(factor<2.0)continue;
  const [x,y]=screen(q),margin=factor*1.40;
  if(x+margin<0||x-margin>targetCanvas.width||y+margin<0||y-margin>targetCanvas.height)continue;
  const theta=Math.atan2(camera.pos[0]-b.x,camera.pos[2]-b.z)-b.direction;
  const direction=((Math.round(theta*BABY_DIRECTIONS/(2*Math.PI))%BABY_DIRECTIONS)+BABY_DIRECTIONS)%BABY_DIRECTIONS;
  const elevation=Math.atan2(camera.pos[1],Math.hypot(camera.pos[0]-b.x,camera.pos[2]-b.z))>.52?1:0;
  const tile=babyTile(direction,elevation,b.gait,b.stand),scale=factor/tile.scale;
  const ca=Math.cos(b.direction),sa=Math.sin(b.direction);
  groundOval(b.x,b.z,ca,sa,.25*b.size,(b.stand?.23:.40)*b.size,'#67513c31',.205);
  polygons.push({p:[x-tile.anchor[0]*scale,y-tile.anchor[1]*scale,tile.img.width*scale],sprite:tile.img,layer:1,z:q[2]-.09});
  drawn++;
 }
 canvas.dataset.babyVisible=String(drawn);
 canvas.dataset.babyTiles=String(babyTiles.size);
 if(positions.length&&!positions[0].stand){
  const rear=Math.min(...actors.map(r=>r.s));
  canvas.dataset.babyTailGap=(rear-Math.max(...positions.map(b=>b.s))).toFixed(3);
 }
}
function marmot(r,portrait=false,outline=false,resultRank=-1){
 const firstPolygon=polygons.length,outfit=outfitNow(r.i),wearing=outfit==='glasses'||outfit==='mustache';
 const afterGoal=mode==='race'&&!portrait&&Number.isFinite(r.finished)?raceTime-r.finished:Infinity;
 const trackDance=afterGoal<1.83?costumeDance(outfit,afterGoal,panMotion.matches,true,r.i%2?-1:1):null;
 const showcase=resultRank>=0?specialShowcase(raceOutfits,ceremony.ranks,now-ceremony.at,panMotion.matches):null;
 let pose=resultRank<0?trackDance:podiumPose(resultRank,now-ceremony.at,panMotion.matches,ceremony.adjust,outfit,ceremony.correct);
 if(showcase){
  if(showcase.rank===resultRank)pose=specialPose(showcase.outfit,showcase.age,panMotion.matches);
  else{
   const self=ceremonyPosition(resultRank),target=ceremonyPosition(showcase.rank);
   const facing=Math.atan2(target.x-self.x,target.z-self.z)-self.direction;
   if(showcase.outfit==='crown'){
    const bow=smooth(showcase.age/.7)*smooth((specialActDuration-showcase.age)/.35);
    pose={...zeroPose,stand:mix(.73,.20,bow),head:.72*bow,heading:facing,bow:true};
   }else{
    pose={...podiumPose(Math.max(1,resultRank),showcase.age,panMotion.matches,false,'',true),heading:facing*.52};
   }
  }
 }
 const p=resultRank>=0?ceremonyPosition(resultRank):position(r),[name]=r.info,{fur,accent,bib= racerPalette[r.i].pale}=racerPalette[r.i];
 if(pose){p.x+=Math.cos(p.direction)*pose.move;p.z-=Math.sin(p.direction)*pose.move;}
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
 const joinStrength=hero?1:1-smooth((far-8.4)/1.4);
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
 const stand=pose?pose.stand:portrait?(lineupShot?.08:mealPortrait?.79:.86):mix(reactionStand,.96,sprint)*(1-nap);
 const stride=pose?0:clamp(r.speed/6,0,1),cycle=r.step*1.30;
 const gather=Math.sin(cycle*2),beam=Math.sin(cycle*2+.65);
 const bob=pose?(resultRank===2&&!pose.applaud&&!pose.special&&!pose.bow?-.185:0):(.032+.031*gather)*stride*(1-stand)+Math.sin(now*2.6+r.phase)*.008*(.4+stand)+sprint*(.034+.052*Math.abs(Math.sin(cycle)))+.13*flinch+.085*plateFlinch-.094*nap+.025*raise*Math.sin(ct*9.4)-.027*relaxed;
 const heading=p.direction+(pose?.heading??(delta*faceTo+.58*nap)),cs=Math.cos(heading),sn=Math.sin(heading);
 const angle=1.29*stand+.062*beam*stride*(1-stand)+push*.081-.25*reach-.31*pickRoll-.30*pickBite+.12*fright-sprint*.085+.16*flinch-.13*nap, c=Math.cos(angle),s=Math.sin(angle);
 const coat=coatMix(fur,'#3d373a',.12), throat=coatMix(accent,bib,.26);
 const dark=coatMix(fur,'#2b2428',.64), hood=coatMix(fur,'#373036',.40);
 const patch=coatMix(hood,'#e1c8a4',.52), pads=coatMix(dark,fur,.16);
 const rig=pose?wholeBodyRig(p,heading,pose):null;
 const toWorld=rig?rig.point:([x,y,z])=>v(p.x+cs*x+sn*z,y,p.z-sn*x+cs*z);
 const modelEllipse=(origin,h,args,n,b,soft)=>ellipse(origin,h,args,n,b,soft,rig);
 const spineX=1+.033*stand,spineY=1-.35*nap,spineZ=1+.034*gather*stride*(1-stand);
 const spine=([x,y,z])=>{
  const dy=(y-.40)*spineY,dz=(z+.63)*spineZ;
  return [x*spineX, Math.max(.045,.40+c*dy+s*dz+bob), -.63+c*dz-s*dy];
 };
 const inverseSpine=([x,y,z])=>{
  const dy=y-.40-bob,dz=z+.63;
  // The clamp at ground level is not invertible; keep low faces instead.
  if(y<=.051)return [0,0,3];
  return [x/spineX,.40+(c*dy-s*dz)/spineY,-.63+(s*dy+c*dz)/spineZ];
 };
 const paintBody=f=>{
  const underside=clamp((-f.elevation-.14)*1.23,0,1);
  const collar=smooth((f.band-4)/5)*smooth((Math.abs(f.side)-.33)/.64);
  const frosted=.042+.15*smooth((f.elevation+.15)/1.15)+.13*collar;
  const top=coatMix(coat,'#e2d0b9',frosted);
  const mantle=clamp((f.band-2)/6,0,1);
  // Colour remains strongest at the chest and visible flanks, keeping each
  // back naturally varied in fur tone even from a high or rear view.
  const flank=.62*smooth((Math.abs(f.side)-.46)/.40)*smooth((f.band-.8)/2.0)*smooth((8.2-f.band)/2.4)*smooth((.61-f.elevation)/.76);
  const shoulder=.21*smooth((f.band-3.8)/1.7)*smooth((7.6-f.band)/1.8)*smooth((.83-f.elevation)/.60);
  return coatMix(top,throat,Math.max(underside*(.78+.16*mantle),flank,shoulder));
 };
 const joint=(local,weightFor)=>({
  place:toWorld,local,inverse:inverseSpine,weight:weightFor,
  blend:(f,q,base)=>{
   const amount=weightFor(f);
   if(amount<=.01||q[2]<-.885||q[2]>.756)return null;
   const hi=bodyProfile.findIndex(row=>row[0]>=q[2]),a=bodyProfile[hi-1],b=bodyProfile[hi];
   const t=clamp((q[2]-a[0])/(b[0]-a[0]),0,1);
   const mid=mix(a[1],b[1],t),width=mix(a[2],b[2],t),height=mix(a[3],b[3],t);
   const x=q[0]/width,y=(q[1]-mid)/height,r=Math.hypot(x,y);
   // Blend only through the contact strip, not over the nose or paws.
   const wet=amount*(1-smooth((r-.99)/.32));
   if(wet<.012)return null;
   const rs=Math.max(.001,r),elev=y/rs,side=x/rs;
   const dz=b[0]-a[0],gx=side/width,gy=elev/height;
   const gz=-(gx*(b[2]-a[2])*side+gy*(b[1]-a[1]+(b[3]-a[3])*elev))/dz;
   const sx=gx/spineX,sy=gy/spineY,sz=gz/spineZ,up=c*sy+s*sz,forward=-s*sy+c*sz;
   const n=rig?rig.vector([sx,up,forward]):[cs*sx+sn*forward,up,-sn*sx+cs*forward];
   return {color:coatMix(base,paintBody({band:hi-1+t,side,elevation:elev}),wet),
    power:dot(n,[-.35,.86,.36])/Math.max(.001,Math.hypot(...n)),weight:wet*.78};
  }
 });
 if(!portrait){
 if(resultRank<0)bodyShade(p,cs,sn,stand,bob,far<20);
 else{
  disc(p.x-.05,.035,p.z-.07,.59,.91,'#1b282347',.15,.2);
  if(far<20)disc(p.x,.042,p.z-.055,.435,.67,'#1b262250',.13,.2);
 }
 if(r.i===picked&&!pose)disc(p.x,.07,p.z,.705,.86,bib+'53',.08,.205);
 if(pose?.special==='shades')specialClipY=FURNACE_LEVEL+.0001;
 const tailSide=Math.sin(cycle*.66+r.phase)*.09*stride*(1-stand)+push*.035;
 paintForm(tailProfile,near?12:8,([x,y,z])=>toWorld([x+tailSide*clamp((-.79-z)*1.6,0,1),y+bob*.5,z+.07*stand]),f=>coatMix(dark,coat,.30+Math.max(0,f.elevation)*.32),near);
 }
 if(pose?.special==='shades')specialClipY=FURNACE_LEVEL+.0001;
 paintForm(bodyProfile,hero?26:near?20:12,pt=>toWorld(spine(pt)),paintBody,near,hero);
 const neck=spine([0,.780,.645]);neck[1]-=.11*nap;
 if(resultRank===2&&!pose?.applaud&&!pose?.special&&!pose?.bow)neck[2]+=.060;
 const look=pose?0:portrait?0:aside*(.84+.10*Math.sin(ct*2.6))+relaxed*.17+(nap>0?.25*nap:engaged?.056*push:stand*Math.sin(now*5.6+r.phase)*.46*(1-chew)*(1-fright)*(1-snackSit)+.037*Math.sin(cycle+r.phase)*stride*(1-stand))*(1-.84*cw);
 const roll=pose?pose.head-.19*stand:-.19*stand+.045*beam*stride*(1-stand)+reach*.46+.15*chew+.075*Math.sin(soloT*30)*chew-.24*hold+.10*push-.24*fright-.12*sprint-.19*flinch+.22*nap+.19*snackSit+.051*snackChew+.29*pickRoll+.19*Math.abs(aside)-.21*relaxed+.09*scratch,hc=Math.cos(look),hs=Math.sin(look),tc=Math.cos(roll),ts=Math.sin(roll);
 // Keep the rear connection to the neck and shorten the face forward of the eyes.
 const headDepth=z=>z>0?.70:.96;
 const placeHead=([x,y,z])=>{
  const yp=y*(y>0?1.075:1.06),zp=z*headDepth(z);
  const yy=tc*yp-ts*zp,zz=ts*yp+tc*zp;
  return [neck[0]+hc*x+hs*zz,neck[1]+yy,neck[2]-hs*x+hc*zz];
 };
 const face=(args,seg,bands)=>{
  const [x,y,z,a,b,d,col,tilt=0]=args;
  modelEllipse(p,heading,[...placeHead([x,y,z]),a,b,d*headDepth(z),col,tilt+roll],hero?Math.max(seg,12):seg,hero?Math.max(bands,6):bands,near)
 };
 const mouth=placeHead([0,-.116,.362]);
 const glassRise=pose?.glassesLift||0;
 const length=sushiHere?.57*(1-.74*smooth((soloT-.95)/1.51)):0;
 const rollY=.117;
 const lifting=sushiHere?pathPoint(raceSushi.s,lane(r.i),rollY):null;
 const localGround=lifting?[cs*(lifting[0]-p.x)-sn*(lifting[2]-p.z),rollY,
  sn*(lifting[0]-p.x)+cs*(lifting[2]-p.z)]:null;
 const held=sushiHere?localGround.map((n,i)=>mix(n,[mouth[0],mouth[1]-.043-length*.42+.01*snackChew,mouth[2]+.038][i],liftRoll)):null;
 if(!portrait){
 const trail=world.footprints[r.i];
 const kicking=mode==='race'&&!pose&&r.finished===Infinity&&r.speed>1.6&&r.stop<.23&&
  !engaged&&!r.left&&raceTime>=(r.plateUntil||0)&&!panMotion.matches;
 if(!kicking){
  trail.raised.fill(false);
  for(const f of trail.flecks)f.end=0;
 }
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
  if(pose){
   if(pose.special){
    if(front){
     let hand;
     if(pose.special==='straw')hand=placeHead([slot*.23,-.145,.47]);
     else if(pose.special==='grass'){
      const a=pose.static?0:Math.sin(pose.phase*9.2+slot*Math.PI*.5);
      hand=[slot*(.60+.16*a),1.10+.26*slot*a,.00+.23*a];
     }else if(pose.special==='scarf'){
      // A planted heroic silhouette, with the near arm reaching out and
      // the other guarding the chest. No weapon or copied character asset.
      const reveal=pose.arms;
      const ready=slot<0?[slot*.31,.92,.23]:[slot*.29,1.00,.22];
      const heroic=slot<0?[-.47,.99,.40]:[.60,1.54,.08];
      hand=ready.map((v,k)=>mix(v,heroic[k],reveal));
     }else if(pose.special==='crown')hand=[slot*.36,.96,.02];
     else if(pose.special==='shades'){
      const down=[slot*.38,.70,.15],up=[.64,1.46,.10];
      hand=slot===1?down.map((v,k)=>mix(v,up[k],pose.thumb)):down;
     }else hand=[slot*.37,.63,.15];
     for(let k=0;k<3;k++)base[k]=hand[k];
    }else if(pose.special==='scarf'){
     // Solve the support-paw local y against world y=.08 under the whole-body
     // rig, so the asymmetric hero stance does not hover as torso leans.
     const x=slot*(.32+.14*pose.arms),z=slot<0?-.53:-.78;
     const y=.54+((.08-.54-pose.lift+Math.sin(pose.lean)*z)/Math.cos(pose.lean)-Math.sin(pose.roll)*x)/Math.cos(pose.roll);
     base[0]=x;base[1]=y;base[2]=z;
    }
   }else if(pose.bow){
    const tip=front?[slot*.28,.11,.42]:[slot*.31,.08,-.63];
    for(let k=0;k<3;k++)base[k]=tip[k];
   }else if(pose.dance==='mustache'){
    const wave=Math.sin(pose.phase+slot*Math.PI*.5),amp=pose.static?0:pose.power;
    const tip=front?placeHead([slot*(.18+.080*Math.max(0,-wave)), -.13-.16*(1-amp*Math.max(0,wave)),.428]):
     [slot*.29,.095+.11*amp*Math.max(0,wave),-.64+wave*.17*amp];
    for(let k=0;k<3;k++)base[k]=tip[k];
   }else if(pose.dance==='hat'){
    const wave=Math.sin(pose.phase+slot*Math.PI*.5),amp=pose.static?0:pose.power;
    const step=front?[slot*.32,.58+.10*amp*Math.max(0,wave),-.02+wave*.18*amp]:
     [slot*.27,.077+.092*amp*Math.max(0,Math.cos(pose.phase+slot*Math.PI*.5)),-.64+wave*.32*amp];
    for(let k=0;k<3;k++)base[k]=step[k];
   }else if(resultRank===0){
    const pedal=Math.sin(pose.phase+slot*Math.PI*.5);
    const stunt=front?[slot*(.36+.26*pose.arms),.66+pose.stand*(.34+.24*pedal),.12+.32*pedal]:
       [slot*(.33+.30*pose.arms),.115+.36*(1-pose.stand)*Math.max(0,pedal),-.60+.40*(1-pose.stand)*pedal];
    const weight=front?pose.arms:(1-pose.stand)*pose.arms;
    for(let k=0;k<3;k++)base[k]=mix(base[k],stunt[k],weight);
    if(front&&slot===1&&wearing&&pose.adjust>0){
     const touch=placeHead([.225,.057+glassRise,.387]);
     touch[0]+=.017;
     for(let k=0;k<3;k++)base[k]=mix(base[k],touch[k],pose.adjust);
    }
   }else if(pose.applaud){
    // Bring both paws together in front of the chest, with a stationary pair of supporting feet.
    const paw=front?[slot*mix(.302,.095,pose.clap),mouth[1]-.270+.039*pose.clap,mouth[2]+.242+.054*pose.clap]:
     [slot*.304,.074,-.49];
    for(let k=0;k<3;k++)base[k]=paw[k];
   }else if(resultRank>=3){
    const floppy=front?[slot*.41,.15,.49]:[slot*.40,.11,-.66];
    for(let k=0;k<3;k++)base[k]=mix(base[k],floppy[k],pose.arms);
   }else if(resultRank===1){
    // Arms hang outside the belly instead of crossing its silhouette.
    const numb=front?[slot*.445,.35,.215]:[slot*.355,.072,-.51];
    for(let k=0;k<3;k++)base[k]=numb[k];
   }else{
    // Seat on back haunches; all four paws stay outside the chest and hips.
    const seated=front?[slot*.260,.072,.428]:[slot*.439,.070,-.177];
    for(let k=0;k<3;k++)base[k]=seated[k];
   }
  }
  return base
 };
 for(const side of [-1,1])for(const front of [false,true]){
  const base=foot(side,front);
  if(resultRank<0){
   const pad=toWorld(base);
   if(far<22)pawShade(pad,cs,sn,front);
   // Propulsion comes from the rear pair in both gaits. Never use swinging hands.
   if(!front&&kicking)rearStrike(trail,side,pad,cs,sn,r.speed,sprint);
  }
  const root=spine([side*(front?.322:.365),front?.48:.44,front?.31:-.57]);
  if(!front){
   const thigh=spine([side*.395,.44,-.55]);
   modelEllipse(p,heading,[...thigh,.185,.211,.276,coatMix(paintBody({elevation:-.29,side:side*.90,band:2.8}),throat,.13),-angle],near?12:8,near?7:5,near);
  }
  const m=[mix(base[0],root[0],.55),mix(base[1],root[1],.55),mix(base[2],root[2],.55)];
  const dy=root[1]-base[1],dz=root[2]-base[2];
  if(front){
   const sleeve=coatMix(coat,throat,.40+.20*stand);
   const dx=base[0]-root[0],ay=-dy,az=-dz,len=Math.hypot(dx,ay,az)||1;
   const side=Math.hypot(ay,az)||1, by=az/side,bz=-ay/side;
   const ux=(az*by-ay*bz)/len,uy=dx*bz/len,uz=-dx*by/len;
   const limb=([x,y,z])=>[
    root[0]+dx*z+ux*x,root[1]+ay*z+uy*x+by*y,root[2]+az*z+uz*x+bz*y
   ];
   // Keep the wrist and tap gestures unchanged; only the shoulder's hidden
   // tip and contact band share the torso's treatment.
   paintForm(forelimbProfile,near?12:8,q=>toWorld(limb(q)),
    f=>coatMix(sleeve,pads,smooth((f.band-2.1)/4.2)*.73),near,hero,joinStrength?joint(limb,f=>joinStrength*.92*(1-smooth((f.band-1.1)/2.5))):null);
  }else modelEllipse(p,heading,[...m,.132,Math.max(.12,Math.hypot(dy,dz)*.56),.149,
   coatMix(dark,coat,.58),Math.atan2(dz,dy)],near?12:7,near?7:5,near);
  const curl=pose?.dance==='hat'&&!front?.035:pose?.applaud?(front?.14:.035):resultRank===1?(front?.49:.035):resultRank===2?.055:front?stand*1.05-raise*.57+scratch*.28+.30*fright+.15*snackSit-.44*sprint:.04;
  const thumbs=front&&side===1&&pose?.special==='shades'&&pose.thumb>.20;
  const heroFist=front&&pose?.special==='scarf';
  const pawColor=front?coatMix(coat,pads,.84):pads;
  if(thumbs){
   // Fist and separate upward thumb, not just a rotated paw. The world
   // clipping plane also clips the thumb so it is the last visible part.
   const h=pose.thumb;
   modelEllipse(p,heading,[...base,.118,.105,.108,pawColor,.05],near?11:8,near?7:5,near);
   modelEllipse(p,heading,[base[0]-.068,base[1]+.117*h,base[2]+.025,.046,.153*h,.051,pawColor,-.10],10,6,true);
   modelEllipse(p,heading,[base[0]-.075,base[1]+.245*h,base[2]+.024,.044,.054*h,.045,coatMix(pawColor,fur,.12),0],8,5,true);
   for(let k=0;k<3;k++)modelEllipse(p,heading,[base[0]+.048,base[1]-.050+k*.049,base[2]+.079,.055,.033,.049,coatMix(pawColor,dark,.18),0],7,4,true);
  }else modelEllipse(p,heading,[...base,heroFist?.115:front?.093:.114,heroFist?.087:.066,heroFist?.116:front?.154:.192,pawColor,heroFist?.13:curl],near?10:7,near?6:4,near);
  if(far<18&&!thumbs&&!heroFist){
   for(let k=-1;k<=1;k++)modelEllipse(p,heading,[base[0]+k*.037,base[1]-.009,base[2]+(front?.129:.161)*Math.cos(curl),.016,.025,.045,coatMix(dark,bib,.22),curl],5,3);
  }
 }
  if(kicking)drawKicks(trail);
  if(mode==='race')dashSparkles(r,p,cs,sn,kicking&&r.rushEnd>raceTime&&sprint>.67);
 }
 paintForm(headProfile,hero?28:near?22:14,pt=>toWorld(placeHead(pt)),f=>{
  const lip=smooth((.22-f.elevation)/.48)*clamp((f.band-2)*.16-f.elevation*.16,0,.61);
  const brow=.22*smooth(1-Math.abs(f.band-4))*smooth((f.elevation-.79)/.21)*smooth((.35-Math.abs(f.side))/.35);
  const tone=coatMix(hood,coat,.15+Math.max(0,-f.elevation)*.39);
  const cheek=clamp((Math.abs(f.side)-.61)*2.2,0,.72)*clamp((.17-f.elevation)*2.6,0,.93)*smooth((f.band-1.5)/1.2)*smooth((5.2-f.band)/1.2);
  const edge=clamp((.43-Math.abs(f.side))*4.2,0,1)*clamp((f.elevation-.81)*7,0,1);
  const forehead=.58*smooth(1-Math.abs(f.band-4.5)/2)*edge;
  return coatMix(coatMix(tone,patch,Math.max(lip,brow)),throat,Math.max(cheek,forehead));
 },near,hero,joinStrength?joint(placeHead,f=>joinStrength*.64*(1-smooth((f.band-1.35)/2.15))*smooth((.26-f.elevation)/.66)):null);
 for(const side of [-1,1]){
  face([side*.193,.142,-.135,.073,.080,.058,hood,-.11],7,5);
  face([side*.212,.157,-.091,.041,.041,.021,coatMix(dark,bib,.31),-.11],6,4);
 }
 // Fur-covered jaw, split upper lip and two incisors on the upper jaw.
 const specialChew=pose?.special==='straw'?(.012+.025*Math.abs(Math.sin(pose.phase*18))):0;
 const jawOpen=portrait?(lineupShot?.019:faceMode==='shock'?.093:mealPortrait?.030:.065):(.010+specialChew+(pose?.applaud?.027:0)+.015*Math.abs(snackChew)+.018*chew+.034*fright+.023*flinch)*(1-nap);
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
 const blink=!portrait&&(!pose||resultRank!==1)&&(nap>.52||Math.sin(now*1.44+r.phase*16)>.995);
 const eyeY=.051,eyeZ=.172,open=portrait?(faceMode==='shock'?.055:mealPortrait?.021:.041):(pose?.applaud?.028:resultRank===1?.016:resultRank===2?.010:clamp(.024+.012*alert+.019*fright+.014*flinch-.006*snackSit-.015*relaxed+.012*raise,.010,.059));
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
 if(wearing&&far<37){
  const mount=q=>toWorld(placeHead(q));
  drawSpectacles(mount,glassRise,near);
  if(glassRise>.033){
   const x=-.186,y=.174+glassRise,t=(glassRise-.033)/.019;
   poly([[x,y+.068*t,.382],[x+.032*t,y,.382],[x,y-.058*t,.382],[x-.032*t,y,.382]].map(mount),'#fff4c7',-.065);
  }
 }
 if(outfit==='mustache'&&far<37)drawMustache(q=>toWorld(placeHead(q)),pose?.phase||0,!!pose?.dance&&!pose.static);
 if(outfit==='hat'&&far<68)drawBlackHat(q=>toWorld(placeHead(q)),near);
 if(isSpecial(outfit)&&far<68){
  const head=q=>toWorld(placeHead(q)),body=q=>toWorld(spine(q));
  drawSpecialCostume(outfit,head,body,pose,now,near);
  if(pose?.special==='straw')drawWatermelon(head,pose.phase);
  if(pose?.special==='grass')drawFireDance(toWorld,pose);
 }
 specialClipY=null;
 if(outline)pickedPolys=polygons.slice(firstPolygon).filter(f=>f.layer===1);
 if(chew>.18){
  const stalk=[mouth[0],mouth[1]-.09,mouth[2]+.016];
  modelEllipse(p,heading,[...stalk,.027,.022,.092,'#4d7a40',-.57+Math.sin(soloT*28)*.06],6,3);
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
   const grip=[serve[0]+side*(wrap?.105:.077),serve[1]-.035,serve[2]-.021];
   const wrist=[grip[0]+side*.066,grip[1]-.177,grip[2]-.166];
   const tip=[grip[0]-side*.018,grip[1]+.091,grip[2]+.048];
   const paw=([x,y,t])=>{
    const bulge=Math.sin(t*Math.PI);
    return [mix(wrist[0],tip[0],t)+x*.96-side*.016*bulge,
     mix(wrist[1],tip[1],t)+y*.56,
     mix(wrist[2],tip[2],t)-y*.83+.052*bulge];
   };
   const sleeve=coatMix(coat,throat,.68);
   paintForm(cardPawProfile,20,q=>toWorld(paw(q)),
    f=>coatMix(sleeve,pads,smooth((f.band-1.1)/3.9)*.91),
    true,true,joint(paw,f=>.94*(1-smooth((f.band-.8)/3.1))));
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
 if(portrait||pose)return;
 if(r.i===picked&&mode==='ready'&&selectionSpark){
  const age=now-selectionSpark.at;
  if(age<.72){
   const star=see(toWorld(spine([0,.66,.06])));
   if(star)drawPickSparkles.push({p:star,age,color:racerPalette[r.i].pale});
  }
 }
 const anchor=see(toWorld(placeHead([0,.44,.03])));
 if(anchor){
  if(mode==='ready')hit.push({i:r.i,x:anchor[0],y:anchor[1]+13});
  if(r.i===picked||alert>.62||flinch>.2)rings.push({p:anchor,picked:r.i===picked,alert:(flinch>.2||fright>.35||alert>.62&&!chew&&!engaged&&!sushiHere&&!nap&&call?.phase!=='boost')&&mode==='race',nap:nap>.56,name,tag:racerPalette[r.i].pale});
 }
}
// Small end caps and fillings are geometry, so they remain visible from orbiting cameras.
// Open brass-and-ink rims are real mesh faces parented to the head; no tint
// fills the lenses, so eyes and blinks stay readable in the lineup and cut-ins.
function drawMustache(place,phase,moving){
 for(const side of [-1,1]){
  const flutter=moving?Math.sin(phase+side*.5)*.025:0;
  const tip=[side*.225,-.064+flutter,.414];
  const pts=[[0,-.103,.451],[side*.075,-.086,.459],[side*.141,-.132,.442],
   [side*.195,-.116+flutter*.8,.422],tip,[side*.214,-.140,.415],
   [side*.153,-.186,.434],[side*.076,-.170,.452],[side*.025,-.133,.455]];
  poly(pts.map(place),'#302321',-.053);
  poly([[side*.025,-.104,.464],[side*.074,-.085,.464],[side*.134,-.129,.452],[side*.071,-.110,.468]].map(place),'#75534a',-.065);
 }
}
function drawBlackHat(place,near){
 const n=near?16:10;
 const ring=(r,d,y,tilt=0)=>Array.from({length:n},(_,i)=>{
  const a=i*Math.PI*2/n,x=r*Math.cos(a),z=d*Math.sin(a);
  return place([x,y+tilt*x,z-.015]);
 });
 const brim0=ring(.297,.365,.174,-.10),brim1=ring(.295,.357,.205,-.10);
 const base=ring(.199,.225,.198,-.10),band=ring(.192,.216,.254,-.10),crown=ring(.159,.188,.429,-.10);
 const segments=(a,b,shade)=>{
  for(let i=0;i<n;i++){const j=(i+1)%n;poly([a[i],a[j],b[j],b[i]],shade(i),-.004);}
 };
 segments(brim0,brim1,i=>i<n*.55?'#343039':'#25232c');
 poly(brim1,'#29262f',-.008);
 segments(base,band,i=>i<n*.55?'#51414a':'#3d313b');
 segments(band,crown,i=>['#393541','#302c37','#27252e','#27242d'][Math.floor(i*4/n)]);
 poly(crown,'#3e3947',-.012);
}
// Special outfit geometry follows the character rig; no external assets or music.
// Only the currently showcased character has the animated prop.
function drawSpecialCostume(id,head,body,pose,clock,near){
 const n=near?16:10;
 const ringY=(rx,rz,y,z0=-.01)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return head([rx*Math.cos(a),y,z0+rz*Math.sin(a)]);});
 const ringZ=(rx,ry,z,y=.53)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return body([rx*Math.cos(a),y+ry*Math.sin(a),z]);});
 const walls=(a,b,palette)=>{for(let i=0;i<a.length;i++){const j=(i+1)%a.length;poly([a[i],a[j],b[j],b[i]],palette[i%palette.length],-.012);}};
 if(id==='straw'){
  const brim=ringY(.36,.41,.205),edge=ringY(.36,.41,.180),base=ringY(.225,.246,.205),band=ringY(.22,.24,.259),top=ringY(.170,.188,.397);
  walls(edge,brim,['#9d7136','#cda25a','#e4bb70']);walls(base,band,['#a34a3e','#7a302b']);walls(band,top,['#d6ae65','#e5c47e','#c79d53']);
  poly(brim,'#e8c47b',-.010);poly(top,'#f4dac0',-.015);
  // Narrow concentric straw weave rings (not a black hat reskin).
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
   const q=(x,r)=>head([r*Math.cos(x),.209,(r*1.12)*Math.sin(x)-.01]);
   poly([q(a,.30),q(b,.30),q(b,.292),q(a,.292)],'#bb9451',-.021);
  }
 }else if(id==='crown'){
  const base=ringY(.235,.248,.176),upper=ringY(.232,.245,.260);
  walls(base,upper,['#e1a938','#ffd563','#b77921','#f3c050']);
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,m=(a+b)/2;
   poly([base[i],base[(i+1)%n],upper[(i+1)%n],upper[i]],'#f9d15b',-.019);
   if(i%2===0){
    const tip=head([.225*Math.cos(m),.444,.239*Math.sin(m)-.01]);
    poly([upper[i],upper[(i+1)%n],tip],i%4?'#f7bd37':'#ffdb68',-.012);
    const c=head([.237*Math.cos(m),.308,.251*Math.sin(m)-.01]);
    const w=.043, horizontal=[Math.sin(m)*w,0,-Math.cos(m)*w];
    poly([[c[0]-horizontal[0],c[1],c[2]-horizontal[2]],[c[0],c[1]+.045,c[2]],[c[0]+horizontal[0],c[1],c[2]+horizontal[2]],[c[0],c[1]-.039,c[2]]],i%4?'#a92f42':'#2f858e',-.032);
   }
  }
 }else if(id==='scarf'){
  const flare=pose?.special==='scarf'?pose.flare:0,t=pose?.special==='scarf'?pose.phase:clock;
  const costumeActive=flare>.08;
  const color=costumeActive?SCARF_OUTER:'#285c72',lining=costumeActive?SCARF_LINING:'#1a3f4e';
  const a=Array.from({length:n},(_,i)=>{const q=i*2*Math.PI/n;return head([.297*Math.cos(q),-.045+.202*Math.sin(q),-.19]);});
  const b=Array.from({length:n},(_,i)=>{const q=i*2*Math.PI/n;return head([.30*Math.cos(q),-.045+.223*Math.sin(q),-.07]);});
  walls(a,b,costumeActive?[color,color,'#391c28']:[color,lining,color]);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const face=(a,b,c)=>{
   const normal=cross(sub(b,a),sub(c,a)),length=Math.hypot(...normal)||1;
   const centre=a.map((v,i)=>(v+b[i]+c[i])/3);
   const sign=dot(normal,sub(camera.pos,centre))>=0?1:-1;
   const ink=sign>0?color:lining;
   const light=.97+.14*sign*dot(normal,[-.35,.86,.36])/length;
   poly([a,b,c],tint(ink,light),-.012,1,null,true);
  };
  // Two continuous cloth panels with stable winding. Camera-facing physical
  // side determines the material; no coloured stripe or alpha mask.
  for(let panel=0;panel<2;panel++){
   const count=costumeActive?20:8, rings=Array.from({length:count+1},(_,k)=>scarfPanel(panel,k/count,t,flare,pose?.static).map(head));
   for(let k=0;k<count;k++){
    const [a,b]=rings[k],[c,d]=rings[k+1];
    face(a,b,d);face(a,d,c);
   }
  }
 }else if(id==='shades'){
  for(const side of [-1,1]){
   const lens=Array.from({length:12},(_,i)=>{const a=i*2*Math.PI/12,x=side*.13+Math.cos(a)*.119;return head([x,.068+.087*Math.sin(a),.351+.087*(1-Math.abs(x)/.25)]);});
   poly(lens,'#e3b961',-.025);
   const inner=Array.from({length:12},(_,i)=>{const a=i*2*Math.PI/12,x=side*.13+Math.cos(a)*.104;return head([x,.068+.072*Math.sin(a),.363+.087*(1-Math.abs(x)/.25)]);});
   poly(inner,'#171b2b',-.034);
   poly([[side*.13-.06,.094,.430],[side*.13-.018,.130,.43],[side*.13+.035,.130,.43],[side*.13-.003,.094,.43]].map(head),'#628397',-.041);
   poly([[side*.24,.093,.35],[side*.26,.093,.19],[side*.23,.103,-.11],[side*.224,.071,-.11]].map(head),'#c59941',-.014);
  }
  poly([[-.027,.090,.445],[.027,.090,.445],[.027,.066,.445],[-.027,.066,.445]].map(head),'#cda954',-.034);
 }else if(id==='grass'){
  const active=pose?.special==='grass'&&!pose.static,phase=active?pose.phase*9.2:clock*2;
  walls(ringZ(.57,.525,-.28),ringZ(.60,.54,-.40),['#d3a64f','#98763d','#e9c773']);
  for(let j=0;j<22;j++){
   const a=j*2*Math.PI/22, b=a+.24, wiggle=active?.10*Math.sin(phase+j*.8):0, tail=.95+.045*(j%3)+wiggle;
   const stem=(r,ry,z,a)=>body([r*Math.cos(a),.535+ry*Math.sin(a),z]);
   // Flat tapered straw strips with varied lengths preserve the leg silhouette.
   poly([stem(.595,.535,-.37,a),stem(.595,.535,-.37,b),stem(.72,.65,-tail,(a+b)*.5+wiggle)],['#b5984f','#d4b36b','#8b913e','#e3c681'][j%4],-.012);
  }
 }
}
function drawWatermelon(place,t){
 const u=(t%1.2)/1.2,bite=smooth((u-.43)/.33),r=.26, z=.67, oy=-.19;
 const wedge=(radius,y)=>[[0,y,z],...Array.from({length:11},(_,i)=>{
  const a=Math.PI+i*Math.PI/10;return [radius*Math.cos(a),y+radius*Math.sin(a),z];
 })];
 // Green rind remains as the pink flesh is bitten away over repeated bites.
 poly(wedge(r,oy).map(place),'#4c8b43',-.085);
 poly(wedge(r-.025,oy+.009).map(place),'#c5d77f',-.087);
 poly(wedge(r-.052,oy+.021).map(place),'#e85d5e',-.091);
 for(let i=0;i<5;i++){
  const a=Math.PI*(1.13+.18*i),x=Math.cos(a)*.14,y=oy+.018+Math.sin(a)*.14;
  if(i<Math.floor(bite*2.5))continue;
  poly([[x,y+.015,z+.014],[x+.010,y-.001,z+.014],[x,y-.017,z+.014],[x-.009,y-.001,z+.014]].map(place),'#522b34',-.094);
 }
 // A scalloped bite opening represented by pale exposed rind, animated area.
 if(bite>.12){
  const x=-.11+.1*bite,y=oy+.024,r=.037+.069*bite;
  const biteArc=Array.from({length:8},(_,i)=>{const a=Math.PI+i*Math.PI/7;return [x+r*Math.cos(a),y+r*Math.sin(a),z+.018];});
  poly([[x-r,y,z+.018],...biteArc,[x+r,y,z+.018]].map(place),'#b7d081',-.097);
 }
}
function drawFireDance(place,pose){
 const phase=pose.static?0:pose.phase*9.2;
 for(const side of [-1,1]){
  const a=pose.static?0:Math.sin(phase+side*Math.PI*.5);
  const h=[side*(.60+.16*a),1.10+.26*side*a,.23*a];
  const top=[h[0]+side*.14,h[1]+.36,h[2]+.015],tip=[top[0]+side*.03,top[1]+.29,top[2]];
  poly([[h[0]-.033,h[1]-.12,h[2]],[h[0]+.033,h[1]-.12,h[2]],[top[0]+.032,top[1],top[2]],[top[0]-.032,top[1],top[2]]].map(place),'#735137',-.025);
  const fire=(scale,ink,shift)=>{
   const flick=pose.static?0:Math.sin(phase*1.6+side+shift)*.06;
   poly([[top[0]-.11*scale,top[1]-.01,top[2]+shift],[top[0]+.07*scale,top[1]-.02,top[2]+shift],[top[0]+.12*scale,top[1]+.12*scale,top[2]+shift],[tip[0]+flick,top[1]+.31*scale,top[2]+shift],[top[0]-.045*scale,top[1]+.19*scale,top[2]+shift],[top[0]-.12*scale,top[1]+.095*scale,top[2]+shift]].map(place),ink,-.045-shift);
  };
  fire(1.25,'#ec582b',0);fire(.83,'#ffb633',.026);fire(.46,'#fff2aa',.045);
 }
}
function drawSpecialStage(p,id,pose){
 // Upright marmots support their weight on rear paws (.71 m behind origin).
 // Place the raised platform under that contact point, not in front of it.
 if(id==='crown')p={...p,x:p.x-.52*Math.sin(p.direction),z:p.z-.52*Math.cos(p.direction)};
 const ring=(rx,rz,y)=>Array.from({length:18},(_,i)=>{const a=i*2*Math.PI/18;return [p.x+rx*Math.cos(a),y,p.z+rz*Math.sin(a)];});
 const walls=(a,b,colors)=>{for(let i=0;i<a.length;i++){const j=(i+1)%a.length;poly([a[i],a[j],b[j],b[i]],colors[i%colors.length],.01,1);}};
 if(id==='crown'){
  const h=Math.max(.06,pose.lift),base=ring(1.02,.93,.03),mid=ring(.98,.88,h*.82),top=ring(1.08,1.00,h);
  walls(base,mid,['#735745','#8b6a49','#a18458']);walls(mid,top,['#b89253','#dfbd76']);
  poly(top,'#bda16d',.003,1);poly(ring(.88,.76,h+.006),'#d0bb88',.004,1);
 }else{
  // All opaque furnace walls and liquid lie on or below one world-space
  // surface, so their painter layers are strictly before the clipped body.
  // From any above-plane camera, a ray that meets a visible limb must
  // reach that limb *before* the horizontal pool. Never sort a whole disc
  // against the body using mean z, which could paint lava across its face.
  p={...p,x:p.x-.47*Math.sin(p.direction),z:p.z-.47*Math.cos(p.direction)};
  const level=FURNACE_LEVEL,base=ring(1.17,1.01,.032),rim=ring(1.13,.97,level),inner=ring(.91,.77,level);
  for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length;
   poly([base[i],base[j],rim[j],rim[i]],['#493b37','#674a3e','#372e2b'][i%3],.01,.27);
   poly([rim[i],rim[j],inner[j],inner[i]],['#332d30','#715040','#4b332c'][i%3],.02,.28);
  }
  poly(inner,'#d75b28',0,.29);
  const c=[p.x,level,p.z],phase=pose.static?0:pose.phase;
  const bands=[.91,.66,.42,.17].map((rx,i)=>ring(rx,rx*.846,level));
  for(let k=0;k<bands.length-1;k++)for(let i=0;i<18;i++){
   const j=(i+1)%18,pulse=.5+.5*Math.sin(phase*4-i*.7+k*1.6);
   const color=k===0?'#e77c2f':k===1?'#ffae39':'#ffcf55';
   poly([bands[k][i],bands[k][j],bands[k+1][j],bands[k+1][i]],tint(color,.92+.09*pulse),0,.291+k*.001);
  }
  poly(bands[3],'#ffe19a',0,.295);
  // Small liquid highlights stay within the horizontal pool, never form
  // floating faces in front of the torso or thumb.
  for(let k=0;k<9;k++){
   const a=k*2*Math.PI/9+phase*.30,rx=.55+.09*Math.sin(phase*3+k),x=p.x+Math.cos(a)*rx,z=p.z+Math.sin(a)*rx*.80;
   const blink=.5+.5*Math.sin(phase*5+k),w=.025+.018*blink;
   poly([[x-w,level,z],[x,level,z-w*.6],[x+w,level,z],[x,level,z+w*.6]],blink>.6?'#fff0ad':'#e98231',0,.297);
  }

 }
}

function drawSpectacles(place,lift,near){
 const ink='#342728',brass='#e4bc77',rim='#6f4b33';
 const tube=(a,b,r,col)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;
  const x=-dy*r/n,y=dx*r/n;
  poly([[a[0]+x,a[1]+y,a[2]],[b[0]+x,b[1]+y,b[2]],[b[0]-x,b[1]-y,b[2]],[a[0]-x,a[1]-y,a[2]]].map(place),col,-.018);
  poly([[a[0],a[1]-r,a[2]],[b[0],b[1]-r,b[2]],[b[0],b[1]+r,b[2]],[a[0],a[1]+r,a[2]]].map(place),col,-.017);
 };
 const steps=near?12:8, y=.060+lift;
 for(const side of [-1,1]){
  const at=(i,isOuter)=>{
   const a=i*2*Math.PI/steps, x=side*.130+Math.cos(a)*(isOuter?.116:.091);
   return [x,y+Math.sin(a)*(isOuter?.100:.075),.331+.098*(1-Math.min(1,Math.abs(x)/.251))];
  };
  for(let i=0;i<steps;i++){
   const next=i+1,a=at(i,true),b=at(next,true),c=at(next,false),d=at(i,false);
   poly([a,b,c,d].map(place),i<steps*.42?brass:ink,-.025);
   const rear=q=>[q[0],q[1],q[2]-.035];
   poly([rear(a),a,b,rear(b)].map(place),rim,-.012);
  }
  tube([side*.241,y+.026,.342],[side*.260,y+.034,.201],.017,ink);
  tube([side*.260,y+.034,.201],[side*.233,.099+lift*.45,-.122],.013,rim);
 }
 const mid=[0,y+.032,.440];tube([-.025,y+.015,.419],mid,.014,brass);tube(mid,[.025,y+.015,.419],.014,brass);
}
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
function paintPolys(out,edge=null,light=null){
 polygons.sort((a,b)=>a.layer-b.layer||b.z-a.z);
 for(const {p,color,skin,layer,z,sprite,opacity,seam} of polygons){
  if(light&&layer>=.2){light(out);light=null;}
  if(edge&&layer>=1&&z<=edge.z){drawOutline(out,edge);edge=null}
  if(sprite){if(opacity!==undefined)out.globalAlpha=opacity;out.drawImage(sprite,p[0],p[1],p[2],p[2]);if(opacity!==undefined)out.globalAlpha=1;continue;}
  if(layer===.246){
   const [x,y,d,tile,alpha]=p;
   out.globalAlpha=alpha;out.drawImage(eventFXAtlas,tile*32,0,32,32,x,y,d,d);out.globalAlpha=1;
   continue;
  }
  if(layer===.245){
   const [x,y,d,u,w,alpha]=p;
   out.globalAlpha=alpha;out.drawImage(sparkAtlas,u,w,64,64,x,y,d,d);out.globalAlpha=1;
   continue;
  }
  tracePoly(out,p);
  const fill=skinFill(out,p,skin,color);
  if(skin||seam){out.strokeStyle=fill;out.lineWidth=seam?.70:.58;out.lineJoin='round';out.stroke();}
  out.fillStyle=fill;out.fill();
 }
 if(edge)drawOutline(out,edge);
}
function cardPortrait(id,mode,side=0){
 const key=id+':'+mode+':'+side+':'+outfitNow(id);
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

function spawnSurprise(beat){
 const {id,partner,group,reason}=beat,card=document.createElement('div');
 const head=document.createElement('div'),labels=document.createElement('div'),stamp=document.createElement('span');
 const pair=group==='fight', ids=pair?[id,partner]:[id];
 card.className='surprise-card '+group;card.dataset.racer=String(id);
 card.dataset.racers=ids.join(',');card.dataset.reason=reason;
 head.className='surprise-face';
 labels.className='surprise-labels';
 for(const [k,i] of ids.entries()){
  const {accent:color,pale}=racerPalette[i], src=cardPortrait(i,group==='meal'?reason:group,pair?(k===0?-1:1):0);
  const img=document.createElement('canvas');img.width=src.width;img.height=src.height;
  img.getContext('2d').drawImage(src,0,0);
  head.append(img);
  const label=document.createElement('span');label.className='surprise-label';
  label.textContent=racerName(i);label.style.setProperty('--lite',pale);labels.append(label);
  if(pair){const tint=coatMix('#101015',color,.37);card.style.setProperty(k===0?'--fight-a':'--fight-b',tint)}
 }
 stamp.className='surprise-word';stamp.textContent=t('caption.'+group);
 card.append(head,labels,stamp);
 surpriseLanes[group].append(card);
 const cue=musicApi?.cardCue(group,reason);if(cue)music?.playEffect(cue,true);
 surpriseDeck.unshift({card,group,until:now+(pair?1.86:1.67)});
 const older=surpriseDeck.filter(o=>o.group===group).slice(4);
 for(const old of older){old.card.remove();surpriseDeck.splice(surpriseDeck.indexOf(old),1);}
 if(group==='trick')addRaceNotice('event.trick',id,beat.hit);
 if(group==='shock'&&id!==picked){
  addRaceNotice(reason==='beetle'?'event.beetleOther':'event.alert',id);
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
function noticeText(key,args){
 if(key==='event.trick')return t(key,racerName(args[0]),args[1]);
 return t(key,...args.map(racerName));
}
function addRaceNotice(key,...args){
 const identity=JSON.stringify([key,...args]);
 if(raceFeed[0]?.identity===identity)return;
 const line=document.createElement('div');
 line.className='race-note';line.textContent=noticeText(key,args);
 $('notice').append(line);raceFeed.unshift({line,key,args,identity,until:now+3.6});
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
  if(!fitRaster(panCanvas,panStrip.clientWidth,panStrip.clientHeight,500,Infinity))return;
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
function winnerLight(out,p){
 const floor=see([p.x,.055,p.z]),top=see([p.x,4.7,p.z]);
 const side=see([p.x+camera.right[0]*1.06,.055,p.z+camera.right[2]*1.06]);
 if(!floor||!top||!side||floor[1]<=top[1])return;
 const [x,y]=floor,[tx,ty]=top,rx=Math.max(5,Math.abs(side[0]-x));
 const w=canvas.width,h=canvas.height;
 out.save();
 const veil=out.createRadialGradient(x,y-rx*.63,rx*.65,x,y-rx*.43,Math.max(w,h)*.77);
 veil.addColorStop(0,'#1b182b00');veil.addColorStop(.65,'#18162936');veil.addColorStop(1,'#15152464');
 out.fillStyle=veil;out.fillRect(0,0,w,h);
 const gleam=out.createLinearGradient(0,ty,0,y);
 gleam.addColorStop(0,'#fff1b400');gleam.addColorStop(.15,'#fff4c24f');gleam.addColorStop(.78,'#ffdf8a29');gleam.addColorStop(1,'#fff5cf64');
 out.fillStyle=gleam;
 out.beginPath();out.moveTo(tx-rx*.21,ty);out.lineTo(tx+rx*.21,ty);out.lineTo(x+rx,y);
 out.quadraticCurveTo(x,y+rx*.57,x-rx,y);out.closePath();out.fill();
 out.translate(x,y);out.scale(1,.39);
 const pool=out.createRadialGradient(0,0,0,0,0,rx*1.10);
 pool.addColorStop(0,'#fff3c783');pool.addColorStop(.70,'#f9d89b46');pool.addColorStop(1,'#ffe8ac00');
 out.fillStyle=pool;out.fillRect(-rx*1.10,-rx*1.10,rx*2.20,rx*2.20);
 out.restore();
}
let winnerFoodAtlas;
const foodGlyphs=[
 // Cabbage: pale rounded head, layered outer leaves, pale ribs.
 [
  ['M7 27 Q4 16 12 12 Q16 5 25 7 Q32 4 38 11 Q45 12 44 23 Q48 31 40 36 Q36 44 25 43 Q17 46 10 39 Q3 35 7 27Z','#719450','#354f38',1.9],
  ['M10 25 Q6 17 16 16 Q18 10 25 11 Q35 8 37 16 Q44 20 40 29 Q40 37 31 38 Q20 44 14 36 Q9 35 10 25Z','#a8c77a','#648750',1.1],
  ['M22 15 Q32 10 36 19 Q41 27 33 34 Q23 39 18 29 Q15 23 22 15Z','#cee09a'],
  ['M14 33 Q16 27 24 24 Q27 20 26 16 M31 13 Q30 20 33 24 Q35 30 29 36 M25 39 Q22 35 17 34',null,'#789951',1.3],
  ['M22 16 Q24 13 28 13 M19 21 Q20 18 22 17',null,'#e5e8b4',1.5]
 ],
 // Komatsuna: three long oval leaves with narrow straight stems.
 [
  ['M22 41 L20 29 Q9 25 8 17 Q7 10 11 8 Q17 7 21 15 Q21 6 26 5 Q32 5 33 13 Q41 9 42 17 Q42 26 30 31 L27 42Z','#3e743f','#264830',1.9],
  ['M24 29 Q14 24 11 14 Q11 10 15 13 Q22 17 24 29Z','#689b48'],
  ['M26 29 Q21 17 26 9 Q30 7 30 14 Q31 22 26 29Z','#79a953'],
  ['M28 30 Q30 18 38 16 Q41 19 35 25Z','#518d4b'],
  ['M23 41 Q24 33 15 17 M25 40 L27 13 M26 41 Q27 32 37 21',null,'#b5c778',1.6]
 ],
 // Bok choy: light bulbous stalks beneath a broad, darker frill.
 [
  ['M12 30 Q6 26 7 19 Q4 13 10 11 Q13 5 21 10 Q25 3 32 8 Q40 6 41 14 Q46 16 42 23 Q38 29 34 30 Q33 42 24 43 Q15 43 12 30Z','#417b4b','#304c38',1.8],
  ['M9 16 Q13 11 19 15 L24 24 Q14 24 9 16Z M22 14 Q23 7 30 10 Q34 15 28 22Z M31 24 Q34 13 40 16 Q41 22 31 24Z','#6aa058'],
  ['M12 24 Q18 21 25 33 Q22 24 24 15 Q26 13 28 17 L30 32 Q33 25 39 22 Q41 24 37 29 Q32 34 32 38 Q28 44 21 42 Q16 41 14 34Z','#cbdba4','#7a9e68',1.3],
  ['M21 25 Q24 30 24 39 M35 26 Q29 31 28 40',null,'#f4ebc7',1.7]
 ],
 // Broccoli: a wide scalloped crown with branching visible stalks.
 [
  ['M12 22 Q6 21 6 16 Q5 10 12 9 Q14 4 20 6 Q25 2 29 7 Q36 4 39 10 Q45 11 44 17 Q45 23 37 25 L32 26 L30 41 Q25 45 20 41 L17 29Z','#417646','#2f4c37',1.9],
  ['M16 23 Q19 22 24 29 L24 23 L29 22 L28 29 Q31 25 37 23 L31 31 L29 40 Q25 43 21 39 L19 31Z','#8fb66a','#547f4e',1.0],
  ['M9 17 Q8 11 14 11 Q18 5 23 11 Q26 5 30 10 Q37 7 39 14 Q43 17 38 20 Q35 22 30 18 Q27 23 23 19 Q19 22 16 17 Q12 21 9 17Z','#5c984e'],
  ['M13 13 L15 12 M22 14 L24 12 M30 13 L32 12 M35 17 L37 17',null,'#92bb68',2.0]
 ],
 // Clover: three distinct heart-shaped leaflets, each marked with a soft chevron.
 [
  ['M23 39 Q30 34 26 22',null,'#31543c',4.0],
  ['M23 39 Q30 34 26 22',null,'#89b878',2.05],
  ['M25 23 Q12 18 15 10 Q18 5 23 10 Q28 4 32 9 Q37 15 25 23Z','#69a957','#325d42',1.6],
  ['M24 23 Q16 12 9 17 Q5 21 10 24 Q4 27 9 31 Q16 35 24 23Z','#75ad60','#325d42',1.6],
  ['M26 24 Q35 13 42 19 Q45 23 40 26 Q45 30 39 33 Q32 36 26 24Z','#559b52','#325d42',1.6],
  ['M18 13 L24 16 L29 12 M10 23 L16 24 L16 28 M36 22 L34 26 L39 27',null,'#b7d17a',1.55]
 ],
 // Wild grass: springy narrow blades and tiny golden seedheads.
 [
  ['M13 42 Q18 34 17 23 Q15 17 8 12 Q16 13 23 26 Q22 10 26 5 Q26 23 27 30 Q32 15 40 12 Q34 23 34 30 Q38 25 44 25 Q34 34 31 43 Q22 46 13 42Z','#94ac59','#42583a',1.55],
  ['M13 42 Q8 34 7 28 Q16 33 19 40 Q17 30 14 24 Q24 31 25 41 Q31 32 36 30 Q35 38 30 43Z','#6a9850','#42583a',1.1],
  ['M22 42 L25 9 M28 43 Q29 32 38 16',null,'#c5cb74',1.3],
  ['M23 14 L25 7 L27 6 L28 10 L25 16Z M36 19 L38 13 L42 10 L42 14Z','#dec585']
 ],
 // Carrot: orange cone with a crisp leafy top.
 [
  ['M22 16 Q25 8 19 5 Q26 3 28 9 Q31 4 36 5 Q38 9 33 12 Q40 10 43 14 Q37 18 29 18Z','#62954f','#3b5839',1.65],
  ['M9 37 Q9 30 15 20 Q20 11 27 13 Q36 17 34 23 Q29 33 11 42 Q7 44 9 37Z','#e88937','#864d2c',1.9],
  ['M11 36 Q13 27 19 19 Q23 14 28 17 Q21 19 11 36Z','#ffc462'],
  ['M20 21 L24 24 M17 27 L20 29 M25 25 L29 25',null,'#a85728',1.5]
 ],
 // Banana: warm crescent, brown tips and one creamy inner highlight.
 [
  ['M10 8 Q13 6 16 9 Q13 19 23 26 Q31 30 38 27 L42 28 L42 32 Q38 33 36 35 Q26 43 15 36 Q3 29 7 15 L10 11Z','#eec45f','#705738',2],
  ['M12 11 Q9 27 20 31 Q31 36 39 28 Q36 36 28 37 Q17 41 10 31 Q5 25 12 11Z','#c99537'],
  ['M13 14 Q14 24 25 28 Q30 30 33 29',null,'#fff0a5',2.7],
  ['M10 8 Q12 6 16 8 L15 12 L10 11Z M38 28 L42 28 L42 32 L39 33Z','#766341']
 ]
];
function foodAtlas(){
 if(winnerFoodAtlas)return winnerFoodAtlas;
 winnerFoodAtlas=foodGlyphs.map(glyph=>{
  const tile=document.createElement('canvas');tile.width=48;tile.height=48;
  const ink=tile.getContext('2d');ink.lineCap='round';ink.lineJoin='round';
  for(const [shape,fill,stroke,width] of glyph){
   const path=new Path2D(shape);
   if(fill){ink.fillStyle=fill;ink.fill(path);}
   if(stroke){ink.strokeStyle=stroke;ink.lineWidth=width;ink.stroke(path);}
  }
  return tile;
 });
 return winnerFoodAtlas;
}
function winnerFoodRain(out,p,age,reduced){
 const floor=see([p.x,.06,p.z]);if(!floor)return;
 const [center,y]=floor,w=canvas.width,h=canvas.height;
 const span=Math.min(w*.32,h*.46),tile=clamp(Math.min(w,h)*.085,17,28);
 const atlas=foodAtlas(), drops=ceremony.food, pose={};
 // Painted after the light and behind the racers. Even a dense volley cannot cover a face.
 out.save();
 for(let k=0;k<(reduced?atlas.length:drops.length);k++){
  const drop=drops[k];winnerFoodAt(drop,age,reduced,pose);
  const size=tile*pose.size,x=center+pose.x*span,py=mix(-tile*.68,y+tile*.36,pose.u);
  if(x<-size||x>w+size||py<-size)continue;
  out.save();out.translate(x,py);out.rotate(pose.angle);out.globalAlpha=pose.alpha;
  out.drawImage(atlas[drop.kind],-size*.5,-size*.5,size,size);out.restore();
 }
 out.restore();
}
function winnerStars(out,p,age,reduced){
 out.save();
 for(let i=0;i<(reduced?6:18);i++){
  const u=reduced?(i+.5)/6:(i*.61803+age*(.36+.075*(i%3)))%1;
  const angle=i*2.39996+(reduced?0:age*(i%2?.8:-.72));
  const r=.61+.66*(i%5)/4, q=see([p.x+r*Math.cos(angle),.17+u*2.26,p.z+r*Math.sin(angle)]);
  if(!q)continue;
  const a=reduced?.75:Math.sin(Math.PI*u)**1.1;
  const [x,y]=q, k=(i%4===0?4:2.3)*(.65+.55*a);
  out.globalAlpha=a;out.fillStyle=i%5===0?'#fff':'#ffe5a2';
  out.beginPath();out.moveTo(x,y-k);out.lineTo(x+k*.27,y-k*.24);out.lineTo(x+k*.76,y);
  out.lineTo(x+k*.26,y+k*.24);out.lineTo(x,y+k);out.lineTo(x-k*.27,y+k*.24);
  out.lineTo(x-k*.76,y);out.lineTo(x-k*.27,y-k*.24);out.closePath();out.fill();
 }
 out.restore();
}
function partyOverlay(out,age,reduced){
 if(!ceremony.party)return;
 const w=canvas.width,h=canvas.height;
 if(!reduced&&age>2.75)return;
 out.save();
 if(!reduced){
  for(const side of [-1,1]){
   const t=age-(side>0?.07:0);
   if(t<0||t>.21)continue;
   const x=side<0?7:w-7,y=h*.52;
   out.save();out.translate(x,y);out.scale(side<0?1:-1,1);
   out.globalAlpha=(1-t/.21)*.88;
   for(let j=0;j<7;j++){
    const angle=(j-3)*.24-.53,reach=(10+t*194)*(j%2?.67:1);
    out.strokeStyle=j%2?'#ffb86b':'#fff4aa';out.lineWidth=j%2?1.4:2.2;
    out.beginPath();out.moveTo(Math.cos(angle)*3,Math.sin(angle)*3);
    out.lineTo(Math.cos(angle)*reach,Math.sin(angle)*reach);out.stroke();
   }
   out.restore();
  }
 }
 for(const [i,p] of ceremony.party.pieces.entries()){
  if(reduced&&i%5!==0)continue;
  const t=reduced?.64+(i%4)*.08:age-p.delay;
  if(t<0||t>p.life)continue;
  const inward=p.vx*t*(1-.23*t),x=w*(p.side<0?inward:1-inward),y=h*(p.y+p.vy*t+.33*t*t);
  if(x<-6||x>w+6||y<-9||y>h+9)continue;
  out.save();out.translate(x,y);out.rotate(p.phase+t*p.spin*p.side);
  out.globalAlpha=(reduced?.64:1)*smooth((p.life-t)/.51);
  out.fillStyle=p.color;out.strokeStyle=p.color;
  const q=p.width*(.42+.58*Math.abs(Math.cos(p.phase+t*8)));
  if(p.ribbon){
   out.lineWidth=1.45;out.beginPath();out.moveTo(-p.width*1.75,0);
   out.quadraticCurveTo(-p.width*.46,-p.width*.92,0,0);
   out.quadraticCurveTo(p.width*.78,p.width*.93,p.width*1.52,0);out.stroke();
  }else out.fillRect(-q*.5,-p.width*.48,q,p.width*.96);
  out.restore();
 }
 out.restore();
}
function renderCeremony(dt){
 const w=canvas.width,h=canvas.height,age=now-ceremony.at;
 const act=specialShowcase(raceOutfits,ceremony.ranks,age,panMotion.matches);
 const tweaking=ceremony.adjust&&finishPose(0,age,panMotion.matches,true).adjust>.80;
 if(tweaking)canvas.dataset.glassesAdjust='on';else delete canvas.dataset.glassesAdjust;
 if(auto&&!drag&&!panMotion.matches){
  const want=ceremony.angle+.20*Math.sin(age*.55);
  yaw+=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw))*(1-Math.exp(-dt*3));
 }
 const a=Math.atan2(Math.sin(yaw-ceremony.angle),Math.cos(yaw-ceremony.angle));
 yaw=ceremony.angle+clamp(a,-.63,.63);
 pitch=clamp(pitch,.48,.72);
 const focal=Math.min(w*.86,h*.72)*1.45, minFit=focal*13.4/w;
 distance=Math.max(14.4,minFit);
 const split=w/h>=1.5&&canvas.clientWidth>=620;
 camX=ceremony.x-1.34*Math.sin(ceremony.angle)+(split?1.10*Math.cos(ceremony.angle):0);
 camZ=ceremony.z-1.34*Math.cos(ceremony.angle)-(split?1.10*Math.sin(ceremony.angle):0);camY=split?-2.00:-.73;
 if(act&&act.outfit==='crown'){
  const e=panMotion.matches?1:smooth(act.age/.42)*smooth((specialActDuration-act.age)/.35);
  distance=mix(distance,12.3,e);camY=mix(camY,split?-.65:.18,e);
 }else if(act){
  const p=ceremonyPosition(act.rank),e=panMotion.matches?1:smooth(act.age/.42)*smooth((specialActDuration-act.age)/.35);
  distance=mix(distance,8.6,e);camX=mix(camX,p.x,e);camZ=mix(camZ,p.z,e);camY=mix(camY,split?-.65:.25,e);
 }
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 camera={pos:v(camX+sy*cp*distance,camY+sp*distance,camZ+cy*cp*distance),
  front:v(-sy*cp,-sp,-cy*cp),right:v(cy,0,-sy),up:v(-sy*sp,cp,-cy*sp),focal};
 hillLayer(h*.49-camera.focal*Math.tan(pitch));
 polygons=[];rings=[];hit=[];pickedPolys=[];beginProjection();surface=0;track();surface=1;decor();
 const cheer=celebrationBabyPositions(age);
 drawBabyCrowd(cheer);canvas.dataset.babyCelebration=String(cheer.length);
 canvas.dataset.babyJumping=String(cheer.filter(b=>b.lift>.025).length);
 canvas.dataset.babyMaxLift=Math.max(...cheer.map(b=>b.lift)).toFixed(3);
 const winner=ceremonyPosition(0),special=act?null:costumeDance(ceremony.outfit,age,panMotion.matches);
 if(act){
  canvas.dataset.specialAct=act.outfit;canvas.dataset.specialPerformer=String(act.id);canvas.dataset.specialActAge=act.age.toFixed(3);
  delete canvas.dataset.finishDance;
  const label=$('special-act');label.hidden=false;
  const title=t('wardrobeShowcase',racerName(act.id),t('outfit.'+act.outfit));
  if(label.textContent!==title)label.textContent=title;
  const floor=ceremonyPosition(act.rank),pose=specialPose(act.outfit,act.age,panMotion.matches);
  if(act.outfit==='crown'||act.outfit==='shades')drawSpecialStage(floor,act.outfit,pose);
 }else{
  delete canvas.dataset.specialAct;delete canvas.dataset.specialPerformer;delete canvas.dataset.specialActAge;$('special-act').hidden=true;
 }
 if(special){
  canvas.dataset.finishDance=special.dance;
  winner.x+=Math.cos(winner.direction)*special.move;winner.z-=Math.sin(winner.direction)*special.move;
 }
 ceremony.ranks.forEach((id,rank)=>marmot(actors[id],false,id===picked,rank));
 flushProjection();paintPolys(ctx,silhouetteOutline(pickedPolys),out=>{
  if(!act){winnerLight(out,winner);winnerFoodRain(out,winner,age,panMotion.matches);}
 });
 // No extra star supporter effect; the base confetti still marks a correct pick.
 if(ceremony.party)partyOverlay(ctx,partyBeat(age).phase,panMotion.matches);
}
function render(dt){
 if(ceremony){renderCeremony(dt);return;}
 const w=canvas.width,h=canvas.height,a=actors[picked],ap=position(a);
 const active=actors.filter(r=>!Number.isFinite(r.finished)), visible=active.length?active:actors;
 const kids=babyPositions(),runnerPack=visible.map(position),pack=wide?runnerPack.concat(kids):runnerPack,zMin=Math.min(...pack.map(p=>p.z)),zMax=Math.max(...pack.map(p=>p.z));
 const lineup=mode==='ready'||mode==='count';
 const first=leaderFollow&&!lineup?frontCameraTarget(active,actors,leaderLock,raceTime):null;
 const targetLabel=$('camera-target');
 targetLabel.hidden=!leaderFollow;
 if(leaderFollow){
  const caption=first?t('leaderCaption',racerName(first.i)):t('leaderWaiting');
  if(targetLabel.textContent!==caption)targetLabel.textContent=caption;
 }
 if(first)canvas.dataset.cameraFocus=String(first.i);else delete canvas.dataset.cameraFocus;
 const fp=first?position(first):null;
 const rival=a.meet?position(actors[a.meet.partner]):null;
 const blendPair=a.meet?smooth((raceTime-a.meet.beat.start)/.43)*smooth((a.meet.beat.end-raceTime)/.35)*.5:0;
 const portrait=facePreview&&lineup&&!wide;
 const preview=mode==='ready'&&selectionPose?previewPose(selectionPose.name,now-selectionPose.at):null;
 const inspect=!wide&&!drag&&!panMotion.matches&&preview?(.82*preview.weight):0;
 const baseX=portrait?ap.x+Math.sin(ap.direction)*.63:wide?(Math.min(...pack.map(p=>p.x))+Math.max(...pack.map(p=>p.x)))*.5:lineup?runnerPack.reduce((s,p)=>s+p.x,0)/runnerPack.length:fp?fp.x:rival?mix(ap.x,rival.x,blendPair):ap.x;
 const baseZ=portrait?ap.z+Math.cos(ap.direction)*.63:(wide||lineup)?(zMin+zMax)/2:fp?fp.z:rival?mix(ap.z,rival.z,blendPair):ap.z;
 const guided=auto&&!drag&&!lineup;
 const director=guided?packShot(pack,now,fp,panMotion.matches):null;
 if(guided)canvas.dataset.cameraMode='auto-pack';else delete canvas.dataset.cameraMode;
 const alpha=1-Math.exp(-dt*(guided?5.2:wide?3.3:fp?5.4:7.5));
 const tx=mix(baseX,ap.x+Math.sin(ap.direction)*.10,inspect),tz=mix(baseZ,ap.z+Math.cos(ap.direction)*.10,inspect);
 camX=mix(camX,director?.x??tx,alpha);camZ=mix(camZ,director?.z??tz,alpha);
 const wardrobeOpen=lineup&&entered&&!$('wardrobe-panel').hidden;
 camY=mix(camY,director?.y??(portrait?(standPreview?1.10:.86):wide?.35:wardrobeOpen?-.65:mix(.95,1.18,inspect)),alpha);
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
 }else distance=mix(distance,portrait?(standPreview?4.65:3.1):wide?Math.max(17,(zMax-zMin)*.7+13,packDistance(pack,{x:camX,y:camY,z:camZ},yaw,zoomPitch,w,h,focal,17)):lineup?mix(13.6,7.4,inspect):base,alpha);
 const sa=Math.sin(yaw),ca=Math.cos(yaw),sp=Math.sin(zoomPitch),cp=Math.cos(zoomPitch);
 camera={pos:v(camX+sa*cp*distance,camY+sp*distance,camZ+ca*cp*distance),front:v(-sa*cp,-sp,-ca*cp),right:v(ca,0,-sa),up:v(-sa*sp,cp,-ca*sp),focal};
 hillLayer(h*.49-camera.focal*Math.tan(zoomPitch));
 polygons=[];rings=[];hit=[];pickedPolys=[];drawPickSparkles=[];beginProjection();surface=0;track();surface=1;decor();drawRaceFX();drawBabyHearts(kids);drawBabyCrowd(kids);for(const r of actors)marmot(r,false,r.i===picked);drawCourseSushi();drawBeetle();drawNigiri();
 flushProjection();paintPolys(ctx,silhouetteOutline(pickedPolys));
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
let stageW=0,stageH=0,resizeDue=true,nextSizeAudit=0;
function size(){
 const w=stage.clientWidth,h=stage.clientHeight;
 if(w!==stageW||h!==stageH)panDirty=true;
 stageW=w;stageH=h;
 // Safari can lay out a restored page after its first resize signal.
 // Retry while unmeasurable; don't replace a valid canvas with a 1×1 buffer.
 resizeDue=!fitRaster(canvas,stageW,stageH);
 return !resizeDue;
}
function scheduleSize(){resizeDue=true;panDirty=true;}
addEventListener('resize',scheduleSize);
addEventListener('pageshow',scheduleSize);
window.visualViewport?.addEventListener('resize',scheduleSize);
document.addEventListener('visibilitychange',scheduleSize);
if(typeof ResizeObserver==='function'){
 const observer=new ResizeObserver(scheduleSize);
 observer.observe(stage);
 observer.observe(panStrip);
}
function frame(ms){
 // Freeze under a hidden browser tab and rebase on return.
 if(document.hidden){last=ms;requestAnimationFrame(frame);return;}
 if(visibilityRebase){last=ms;visibilityRebase=false;scheduleSize();}

 // Audit layout even if an embedded browser never delivered resize.
 if(resizeDue||ms>=nextSizeAudit){
  size();nextSizeAudit=ms+250;
 }else fitRaster(canvas,stageW,stageH);
 const dt=Math.min(.05,(ms-last)/1000||.016);last=ms;now+=dt;
 if(selectionSpark&&now-selectionSpark.at>=.72){selectionSpark=null;delete canvas.dataset.choiceSpark;}
 if(selectionPose&&!previewPose(selectionPose.name,now-selectionPose.at)){selectionPose=null;delete canvas.dataset.choicePose;}
 if(mode==='count'){
  count-=dt;
  const face=countFace(count);
  if(face==='GO!'){mode='race';music?.setPhase(musicApi.phaseFor(mode,false));raceTime=0;for(const r of actors)emitRaceFX('launch',r);}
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
   for(const beat of newCutIns(actors,startleSeen,raceTime,raceNigiri)){
    emitRaceFX(beat.group,actors[beat.id]);
    if(beat.group==='fight'&&Number.isInteger(beat.partner))emitRaceFX('fight',actors[beat.partner]);
    spawnSurprise(beat);
   }
   tickRaceFX();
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
   if(event==='spar')addRaceNotice('event.spar',a.i,a.meet.partner);
   else if(event==='sushi'||event==='otherSushi')addRaceNotice('event.sushi',eatingRace.i);
   else if(event==='sushiMeal')addRaceNotice('event.sushiMeal',a.i);
   else if(['scold','nap','rush','beetle','eat','alert'].includes(event))addRaceNotice('event.'+event,a.i);
   else if(event==='other')addRaceNotice('event.other',...raceMeet.active.ids);
   else if(['alert','eat','spar','beetle','sushi','sushiMeal','nap'].includes(previousNotice))addRaceNotice('event.resume');
  }
  previousNotice=event;
  if(done){
   settleAt??=raceTime;
   if(!raceOutfits.some(id=>costumeDance(id,0))||panMotion.matches||raceTime-settleAt>=1.02)finish();
  }
 }
 if(now>hudTimer){hud();hudTimer=now+.12}
 if(ceremony?.party)advanceParty(ceremony.party,now-ceremony.at,!document.hidden,()=>music?.playEffect('podiumParty'));
 tickSurprises();tickFeed();if(!resizeDue){render(dt);renderLineupPan();}requestAnimationFrame(frame);
}
function refreshLanguage(){
 locale.apply();syncMusicTitle();
 for(const lang of ['ja','en'])$('entry-'+lang).setAttribute('aria-pressed',String(locale.language===lang));
 controls.forEach((b,i)=>b.querySelector('.racer-name').textContent=racerName(i));
 $('course').textContent=courseName(course);
 $('start').textContent=t(mode==='ready'?'start':mode==='result'?'next':'watching');
 syncReward();hud();syncCameraButtons();
 if(mode==='result')renderResult();
 for(const o of surpriseDeck){
  const ids=o.card.dataset.racers.split(',').map(Number);
  o.card.querySelectorAll('.surprise-label').forEach((el,i)=>el.textContent=racerName(ids[i]));
  o.card.querySelector('.surprise-word').textContent=t('caption.'+o.group);
 }
 for(const row of raceFeed)row.line.textContent=noticeText(row.key,row.args);
}
for(const lang of ['ja','en'])$('entry-'+lang).addEventListener('click',()=>{locale.set(lang);refreshLanguage();});
$('language').addEventListener('click',()=>{locale.toggle();refreshLanguage();});
size();reset();refreshLanguage();requestAnimationFrame(frame);
}
