'use strict';
(() => {
 const STEP=.25, BEATS=32;
 const chords={
  G:[43,[55,59,62,64]], Em:[40,[55,59,62]], C:[36,[55,59,60,64]],
  Am:[45,[57,60,64,67]], Bm:[47,[54,57,59,62]], D:[38,[54,57,60,62]],
 };
 // Each line is a bar. Entries are [offset in beats, MIDI note, duration in beats].
 const themes={
  ready:{bpm:88,harmony:['G','Em','Am','D','G','Bm','C','D'],lead:[
   [[.5,71,.71],[1.5,69,.43],[2,67,1.59]],
   [[0,64,1.18],[1.5,67,.43],[2,71,1.48]],
   [[.5,72,.75],[1.5,76,.42],[2,74,.80],[3,72,.72]],
   [[0,69,1.55],[2,66,.72],[3,69,.79]],
   [[0,71,.92],[1,74,.78],[2,76,1.45]],
   [[.5,74,.56],[1.25,71,.63],[2,69,1.53]],
   [[0,67,.88],[1,72,.84],[2,76,.77],[3,74,.74]],
   [[0,72,.80],[1,69,.84],[2,67,1.71]],
  ]},
  finish:{bpm:102,harmony:['G','C','G','D','Em','Am','D','G'],lead:[
   [[0,74,1.1],[1.25,76,.56],[2,79,1.78]],
   [[0,76,1.09],[1.5,74,.48],[2,72,1.66]],
   [[0,71,.72],[1,67,.75],[2,69,.85],[3,71,.83]],
   [[0,74,1.48],[2,72,.84],[3,69,.74]],
   [[0,71,1.10],[1.5,76,.47],[2,79,1.55]],
   [[0,76,1.03],[1.25,74,.66],[2,72,1.58]],
   [[0,69,.68],[.75,72,.71],[1.5,74,1.19],[3,66,.75]],
   [[0,67,2.15],[2.5,71,.67],[3.25,72,.67]],
  ]},
 };
 const instruments={
  reed:{wave:'triangle',attack:.055,release:.14,amp:.115,extra:[2,.12]},
  keys:{wave:'sine',attack:.013,release:.21,amp:.061,extra:[2,.28]},
  bass:{wave:'triangle',attack:.018,release:.094,amp:.108},
  rockBass:{wave:'triangle',attack:.007,release:.055,amp:.21,extra:[2,.32]},
  horn:{wave:'triangle',attack:.024,release:.15,amp:.138,extra:[2,.21]},
 };
 const fanfare=[
  [0,67,.17,'horn',.85],[.18,71,.18,'horn',.9],[.36,74,.20,'horn',.94],
  [.55,79,.70,'horn',1],[.55,74,.62,'reed',.64],[.55,71,.57,'keys',.65],[.55,43,.62,'bass',.9],
  [.88,83,.25,'keys',.68],
 ];
 function compile(section){
  const theme=themes[section],beat=60/theme.bpm,grid=Array.from({length:BEATS/STEP},()=>[]);
  const add=(t,n,len,inst,accent=1)=>grid[Math.round(t/STEP)].push([n,len*beat,inst,accent]);
  for(let b=0;b<8;b++){
   const t=b*4,[root,notes]=chords[theme.harmony[b]];
   for(const [q,n,len] of theme.lead[b])add(t+q,n,len,'reed');
   add(t,root,1.43,'bass',section==='finish'?.82:.68);
   add(t+2,root+7,1.27,'bass',.62);
   for(const [k,q] of [.25,1,1.75,2.75,3.25].entries())
    add(t+q,notes[[0,2,1,3%notes.length,2][k]],.38+(k%2)*.14,'keys',.67);
  }
  return {beat, grid, duration:beat*BEATS};
 }
 // An original eight-bar E-minor riff. Mutes leave holes for the backbeat;
 // open fifths punctuate the phrase rather than playing every eighth note.
 const riffs=[
  [[0,40,.70],[.75,40,.18],[1,40,.22],[1.5,43,.34],[2,40,.22],[2.5,40,.20],[2.75,40,.18],[3,45,.66]],
  [[0,40,.43],[.5,40,.29],[1,40,.20],[1.5,46,.28],[2,45,.58],[2.75,40,.18],[3.25,43,.51]],
  [[0,40,.67],[.75,40,.20],[1.25,40,.19],[1.5,43,.35],[2,40,.21],[2.5,47,.32],[3,45,.57]],
  [[0,42,.46],[.5,43,.33],[1,45,.70],[2,46,.22],[2.5,45,.44],[3,43,.24],[3.5,42,.27]],
  [[0,48,.80],[1,48,.20],[1.5,48,.25],[2,40,.48],[2.5,40,.18],[3,43,.67]],
  [[0,50,.68],[.75,50,.19],[1,50,.24],[1.5,48,.36],[2,45,.66],[3,43,.23],[3.5,42,.32]],
  [[0,40,.48],[.5,40,.23],[1,43,.36],[1.5,45,.33],[2,40,.24],[2.5,40,.25],[3,46,.62]],
  [[0,45,.45],[.5,43,.33],[1,42,.35],[1.5,43,.28],[2,40,1.17],[3.5,40,.18],[3.75,40,.18]]
 ];
 const answers={
  1:[[2,71,.42],[2.5,74,.33],[3,76,.66]],
  3:[[1,79,.37],[1.5,78,.35],[2,76,.76],[3.25,71,.55]],
  5:[[0,74,.63],[1,72,.45],[1.5,69,.38],[2.0,71,1.18]],
  7:[[0,81,.38],[.5,79,.37],[1,78,.35],[1.5,74,.35],[2,76,1.23]]
 };
 function compileRock(){
  const beat=60/160,grid=Array.from({length:BEATS/STEP},()=>[]);
  const add=(q,n,len,inst,vel=1)=>grid[Math.round(q/STEP)].push([n,len*beat,inst,vel]);
  for(let bar=0;bar<8;bar++){
   const t=bar*4;
   for(const [q,n,len] of riffs[bar]){
    const open=len>=.31;
    add(t+q,n,len,open?'power':'chug',q===0?1:.89);
    add(t+q,n-12,len*.86,'rockBass',open?.94:.78);
   }
   for(const [q,n,len] of answers[bar]||[])add(t+q,n,len,'rockLead',.73);
   for(const q of (bar%2===0?[0,.75,2,2.75,3.5]:[0,.5,2,2.5]))add(t+q,0,.34,'kick',q===0?1:.82);
   add(t+1,0,.46,'snare');add(t+3,0,.46,'snare',1.06);
   if(bar===3||bar===7){add(t+3.5,0,.27,'snare',.50);add(t+3.75,0,.25,'snare',.64);}
   for(let i=0;i<8;i++)add(t+i*.5,0,i===7?.46:.22,i===7?'openHat':'hat',i%2===0?.79:.55);
   if(bar===0||bar===4)add(t,0,2.2,'crash',bar===0?1:.68);
  }
  return {beat,grid,duration:beat*BEATS};
 }
 const scores={ready:compile('ready'),race:compileRock(),finish:compile('finish')};
 function prepareRock(ac,bus){
  const cabinet=ac.createBiquadFilter(),lowCut=ac.createBiquadFilter(),drive=ac.createWaveShaper(),guitar=ac.createGain();
  cabinet.type='lowpass';cabinet.frequency.value=2920;cabinet.Q.value=.54;
  lowCut.type='highpass';lowCut.frequency.value=105;lowCut.Q.value=.63;
  drive.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i-512)*3.7/512));
  drive.oversample='2x';guitar.gain.value=.46;
  drive.connect(lowCut);lowCut.connect(cabinet);cabinet.connect(guitar);guitar.connect(bus);
  return drive;
 }
 function drumNoise(ac){
  const rate=ac.sampleRate,buf=ac.createBuffer(1,Math.ceil(rate*.95),rate),out=buf.getChannelData(0);
  let n=0x603cad8d;
  for(let i=0;i<out.length;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;out[i]=2*(n/4294967296)-1;}
  return buf;
 }
 // Each pulse is [offset, wave, start Hz, end Hz, duration, peak, optional filter Q, optional stereo pan].
 // Sample-free effects: a soft drum skin, metal sparkle, and a rounded mouth-like thump.
 const cues={
  fight:[
   [0,'sine',310,120,.116,.23],[.012,'triangle',510,205,.067,.08],
   [.095,'sine',268,109,.108,.24],[.110,'triangle',460,168,.052,.065],
   [.195,'sine',327,135,.112,.23],[.207,'triangle',585,228,.052,.077],
   [.288,'sine',236,87,.131,.29],[.300,'triangle',400,157,.062,.085],
  ],
  sushiStrike:[
   [0,'noise',3300,1750,.095,.20,.60],[.006,'triangle',705,1190,.093,.23],
   [.057,'sine',1180,1910,.155,.25],[.067,'sine',2215,3020,.111,.077],
   [.115,'triangle',1910,1960,.226,.145],[.128,'sine',4190,3930,.197,.050],
  ],
  rollBites:[
   [0,'triangle',343,149,.108,.245],[.008,'noise',780,500,.075,.09,.84],
   [.111,'triangle',293,154,.109,.225],[.120,'noise',715,410,.064,.085,.76],
   [.225,'triangle',323,139,.111,.254],[.232,'noise',820,425,.071,.091,.84],
   [.336,'triangle',279,132,.135,.238],[.347,'noise',670,387,.067,.085,.79],
  ],
  shock:[
   [0,'triangle',950,884,.051,.22],[.061,'triangle',1246,1160,.046,.19],
   [.122,'sine',1696,1612,.188,.248],[.131,'triangle',2392,2323,.117,.061],
  ],
  grass:[[0,'noise',2550,1550,.09,.10,1.1],[.101,'noise',1970,1130,.102,.08,.88]],
  pick:[[0,'sine',730,805,.065,.15],[.050,'triangle',1010,1065,.079,.089]],
  tap:[[0,'sine',575,515,.067,.13]],
  start3:[[0,'triangle',329.63,328,.29,.228],[.027,'sine',659.25,656,.20,.071]],
  start2:[[0,'triangle',392,390,.29,.236],[.018,'sine',784,781,.20,.075]],
  start1:[[0,'triangle',493.88,490,.31,.244],[.022,'sine',987.77,984,.21,.083]],
  startGo:[[0,'triangle',659.25,656,.34,.225],[.010,'sine',987.77,984,.32,.094],
   [.020,'sine',1318.51,1313,.29,.072]],
  podiumParty:[
   [0,'noise',3910,1560,.144,.45,.72,-.86],[.006,'triangle',170,84,.107,.17,0,-.86],
   [.068,'noise',4340,1810,.153,.42,.72,.86],[.072,'triangle',195,91,.10,.156,0,.86],
   ...Array.from({length:17},(_,i)=>[.29+i*.111+((i%4)-1.5)*.021,'noise',1650+(i%5)*276,820+(i%3)*150,.071+(i%3)*.013,.157-i*.0041,.67,[-.75,.56,-.20,.84,.31][i%5]])
  ],
  call:[[0,'triangle',585,263,.12,.169],[.005,'noise',1600,990,.095,.11,.64]],
 };
 const startCue=face=>({'3':'start3','2':'start2','1':'start1','GO!':'startGo'})[face]??null;
 function cardCue(group,reason){
  if(group==='fight'&&reason==='spar')return 'fight';
  if(group==='trick'&&reason==='plate')return 'sushiStrike';
  if(group==='meal')return reason==='sushi'?'rollBites':reason==='eat'?'grass':null;
  if(group==='shock'&&['alert','beetle','scold'].includes(reason))return 'shock';
  return null;
 }
 const phaseFor=(mode,hasFinish)=>mode==='result'||(mode==='race'&&hasFinish)?'finish':mode==='race'?'race':'ready';
 function createPlayer(env,status=()=>{}){
  const Context=env.AudioContext||env.webkitAudioContext;
  let ac=null,master=null,fx=null,fxOutput=null,timer=null,current=null,noise=null,phase='ready',enabled=true,
      effects=true,hidden=false,unlocked=false,fanfarePending=false,pending=null,activeFx=[];
  const recent=new Map(),activeNodes=new Map();
  let effectSerial=0,lastEffect='';

  const report=()=>status({phase,playing:Boolean(current&&ac?.state==='running'),available:Boolean(Context),enabled,effects,effectSerial,lastEffect});
  function halt(fade=.115){
   if(timer!==null){env.clearInterval(timer);timer=null;}
   if(!current)return;
   const old=current;current=null;
   const now=ac.currentTime,gain=old.bus.gain;
   if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(now);
   else{const level=gain.value;gain.cancelScheduledValues(now);gain.setValueAtTime(level,now);}
   gain.linearRampToValueAtTime(0,now+fade);
   // Do not disconnect on a wall-clock timeout: iOS may suspend audio time.
   // Each voice ends itself; disconnect the old bus once its final voice ends.
   old.retired=true;if(!old.voices)old.bus.disconnect();
  }
  function releaseVoice(track,node,at){
   track.voices++;
   node.onended=()=>{node.disconnect();if(--track.voices===0&&track.retired)track.bus.disconnect();};
   node.stop(at);
  }
  function edge(amp,at,attack,decay,tail,peak,sustain){
   const g=amp.gain;g.setValueAtTime(.0001,at);
   g.linearRampToValueAtTime(peak,at+attack);
   g.exponentialRampToValueAtTime(Math.max(.0001,peak*sustain),at+attack+decay);
   g.exponentialRampToValueAtTime(.0001,at+attack+decay+tail);
   return at+attack+decay+tail+.01;
  }
  function heavy(track,at,n,length,inst,accent){
   if(!track.drive)track.drive=prepareRock(ac,track.bus);
   if(!noise)noise=drumNoise(ac);
   const amp=ac.createGain();
   const hz=440*2**((n-69)/12);
   if(inst==='power'||inst==='chug'||inst==='rockLead'){
    const muted=inst==='chug',lead=inst==='rockLead';
    const stop=edge(amp,at,.005,Math.max(.035,length-.012),muted?.045:.10,accent*(lead?.24:muted?.49:.46),muted?.13:.55);
    const palm=ac.createBiquadFilter();palm.type='lowpass';palm.Q.value=.58;
    const bite=lead?2700:muted?1300:2300;
    palm.frequency.setValueAtTime(bite*1.63,at);
    palm.frequency.exponentialRampToValueAtTime(bite,at+.044);
    amp.connect(palm);palm.connect(track.drive);
    const pitches=lead?[[0,0,.75],[0,9,.33]]:muted?[[0,-4,.63],[7,4,.41]]:[[0,-5,.50],[7,3,.40],[12,7,.23]];
    for(const [semi,cents,mix] of pitches){
     const o=ac.createOscillator(),balance=ac.createGain();
     o.type=lead&&cents===9?'square':'sawtooth';o.frequency.setValueAtTime(hz*2**(semi/12),at);o.detune.value=cents;
     balance.gain.value=mix;o.connect(balance);balance.connect(amp);o.start(at);releaseVoice(track,o,stop);
    }
    return;
   }
   amp.connect(track.bus);
   if(inst==='kick'||inst==='snare'){
    const kick=inst==='kick',pulse=ac.createOscillator();
    pulse.type=kick?'sine':'triangle';
    pulse.frequency.setValueAtTime(kick?154:188,at);
    pulse.frequency.exponentialRampToValueAtTime(kick?48:112,at+(kick?.054:.068));
    pulse.connect(amp);pulse.start(at);
    releaseVoice(track,pulse,edge(amp,at,.002,kick?.088:.038,kick?.095:.057,(kick?.39:.12)*accent,.12));
   }
   const source=ac.createBufferSource(),eq=ac.createBiquadFilter(),gain=ac.createGain();
   source.buffer=noise;source.connect(eq);eq.connect(gain);gain.connect(track.bus);
   eq.type=inst==='snare'?'bandpass':'highpass';eq.Q.value=inst==='snare'?.76:.48;
   eq.frequency.value={kick:2400,snare:2180,hat:7300,openHat:6650,crash:4500}[inst];
   const peak={kick:.08,snare:.46,hat:.115,openHat:.145,crash:.19}[inst];
   const tail={kick:.018,snare:.14,hat:.046,openHat:.17,crash:.59}[inst];
   source.start(at);releaseVoice(track,source,edge(gain,at,.004,.025,tail,peak*accent,.50));
  }
  function tone(track,at,n,length,inst,accent){
   if(!instruments[inst]){heavy(track,at,n,length,inst,accent);return;}
   const p=instruments[inst],osc=ac.createOscillator(),amp=ac.createGain(),hz=440*Math.pow(2,(n-69)/12);
   osc.type=p.wave;osc.frequency.setValueAtTime(hz,at);osc.connect(amp);
   let overtone=null;
   if(p.extra){
    overtone=ac.createOscillator();const overtoneGain=ac.createGain();
    overtone.type='sine';overtone.frequency.setValueAtTime(hz*p.extra[0],at);
    overtoneGain.gain.value=p.extra[1];overtone.connect(overtoneGain);overtoneGain.connect(amp);
    overtone.start(at);
   }
   const end=at+Math.max(p.attack+.006,length),stop=end+p.release,envelope=amp.gain;
   envelope.setValueAtTime(0,at);envelope.linearRampToValueAtTime(p.amp*accent,at+p.attack);
   envelope.linearRampToValueAtTime(p.amp*accent*(inst==='keys'?.42:.76),end);
   envelope.linearRampToValueAtTime(0,stop);amp.connect(track.bus);
   track.voices++;
   osc.onended=()=>{amp.disconnect();if(--track.voices===0&&track.retired)track.bus.disconnect();};
   osc.start(at);osc.stop(stop+.015);if(overtone)overtone.stop(stop+.015);
  }
  function tick(){
   if(!current||ac.state!=='running')return;
   const c=current,n=ac.currentTime;
   while(c.introIndex<c.intro.length&&c.start+c.intro[c.introIndex][0]<n+.24){
    const [q,...note]=c.intro[c.introIndex++];
    if(c.start+q>=n-.07)tone(c,Math.max(n,c.start+q),...note);
   }
   // Skip stale notes rather than letting an interrupted browser play catch-up all at once.
   if(c.next<n-.08){const skip=Math.ceil((n-c.next)/c.step);c.index+=skip;c.next+=skip*c.step;}
   while(c.next<n+.24){
    for(const note of c.score.grid[c.index%c.score.grid.length])tone(c,Math.max(n,c.next),...note);
    c.next+=c.step;c.index++;
   }
  }
  function effectLevel(value){
   if(!fxOutput)return;
   const now=ac.currentTime,g=fxOutput.gain,held=g.value;
   if(typeof g.cancelAndHoldAtTime==='function')g.cancelAndHoldAtTime(now);
   else{g.cancelScheduledValues(now);g.setValueAtTime(held,now);}
   g.linearRampToValueAtTime(value,now+.024);
  }
  function dropEffects(){
   pending=null;activeFx=[];recent.clear();
   // Cancel queued follow-up pops/chews as well as the currently audible pulse.
   if(!ac)return;
   effectLevel(0);
   for(const x of activeNodes.keys()){try{x.stop(ac.currentTime+.025);}catch{}}
  }
  function duck(now,duration){
   if(!current)return;
   const g=master.gain;
   g.cancelScheduledValues(now);g.setValueAtTime(Math.min(.43,g.value),now);
   g.linearRampToValueAtTime(.275,now+.035);
   g.setValueAtTime(.275,now+Math.max(.08,duration-.065));
   g.linearRampToValueAtTime(.43,now+duration+.097);
  }
  function playEffect(name,card=false){
   const cue=cues[name];
   if(!effects||hidden||!cue||!ac)return false;
   if(ac.state!=='running'){
    if(!card&&unlocked&&!pending)pending={name,t:Date.now()};
    return false;
   }
   const now=ac.currentTime;
   activeFx=activeFx.filter(x=>x.end>now);
   if(now-(recent.get(name)??-Infinity)<(card?.095:.11)||(name!=='podiumParty'&&activeFx.length>=(card?3:2)))return false;
   recent.set(name,now);
   const duration=Math.max(...cue.map(([delay,,,,dur])=>delay+dur));
   activeFx.push({name,end:now+duration});
   const scale=name==='podiumParty'?.97:activeFx.length===1?1:activeFx.length===2?.76:.58;
   if(card||name==='start3'||name==='start2'||name==='start1')duck(now,duration);
   for(const [offset,wave,hi,lo,dur,level,q,pan] of cue){
    const at=now+(name==='startGo'?.042:.009)+offset,amp=ac.createGain();
    let x;
    if(wave==='noise'){
     if(!noise)noise=drumNoise(ac);
     x=ac.createBufferSource();x.buffer=noise;
     const filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=q;
     filter.frequency.setValueAtTime(hi,at);filter.frequency.exponentialRampToValueAtTime(lo,at+dur*.79);
     x.connect(filter);filter.connect(amp);
    }else{
     x=ac.createOscillator();x.type=wave;
     x.frequency.setValueAtTime(hi,at);x.frequency.exponentialRampToValueAtTime(lo,at+dur*.43);
     x.connect(amp);
    }
    const position=pan===undefined?null:ac.createStereoPanner?.();
    if(position){position.pan.value=pan;amp.connect(position);position.connect(fx);}
    else amp.connect(fx);
    activeNodes.set(x,name);
    x.onended=()=>{activeNodes.delete(x);amp.disconnect();position?.disconnect();};
    const stop=edge(amp,at,.008,dur*.30,dur*.62,level*scale,.38);
    x.start(at);x.stop(stop);
   }
   lastEffect=name;effectSerial++;report();
   return true;
  }
  function stopEffect(name){
   if(!ac)return;
   if(pending?.name===name)pending=null;
   activeFx=activeFx.filter(effect=>effect.name!==name);
   recent.delete(name);
   for(const [voice,effect] of activeNodes){
    if(effect===name){try{voice.stop(ac.currentTime+.018);}catch{}}
   }
  }
  function resumed(){
   sync();
   if(!pending||ac?.state!=='running')return;
   const request=pending;pending=null;
   if(Date.now()-request.t<300)playEffect(request.name);
  }
  function sync(){
   if(!enabled||hidden||!unlocked||ac?.state!=='running'){halt();report();return;}
   if(current?.phase===phase){report();return;}
   halt();
   const start=ac.currentTime+.042,score=scores[phase],bus=ac.createGain();
   bus.connect(master);bus.gain.setValueAtTime(0,ac.currentTime);bus.gain.linearRampToValueAtTime(1,start+(phase==='race'?.012:.105));
   const intro=phase==='finish'&&fanfarePending?fanfare:[];
   fanfarePending=false;
   current={phase,score,bus,start,next:start+(intro.length?1.42:0),step:score.beat*STEP,index:0,intro,introIndex:0,voices:0,retired:false};
   tick();timer=env.setInterval(tick,90);report();
  }
  function unlock(){
   if(!Context||(!enabled&&!effects)||hidden)return;
   if(!ac){
    try{
     ac=new Context();master=ac.createGain();master.gain.value=.43;master.connect(ac.destination);
     fx=ac.createGain();fx.gain.value=.68;fxOutput=ac.createGain();fxOutput.gain.value=effects?1:0;
     fx.connect(fxOutput);fxOutput.connect(ac.destination);
     ac.onstatechange=resumed;
    }catch{report();return;}
   }
   unlocked=true;
   if(ac.state==='running'){
    if(!current||pending)resumed();
    return;
   }
   // A pointer event may be too early on touch browsers. A later trusted
   // touchend/click must be able to retry without waiting on this attempt.
   try{Promise.resolve(ac.resume()).then(resumed,report);}catch{report();}
  }
  function setPhase(next){
   if(next===phase)return;
   phase=next;fanfarePending=next==='finish'&&Boolean(current)&&enabled;
   sync();
  }
  function setEnabled(on){enabled=!!on;if(!enabled)fanfarePending=false;sync();}
  function setEffects(on){effects=!!on;if(!effects)dropEffects();else if(!hidden)effectLevel(1);report();}
  function setHidden(value){hidden=Boolean(value);if(hidden){fanfarePending=false;dropEffects();}else if(effects)effectLevel(1);sync();}
  report();
  return {unlock,setPhase,setEnabled,setEffects,setHidden,playEffect,stopEffect};
 }
 function bindGestures(doc,player,soundControls){
  if(!player)return;
  const unlock=e=>{
   if(e.isTrusted&&!soundControls.some(control=>control.contains(e.target)))player.unlock();
  };
  for(const type of ['pointerup','touchend','click']){
   doc.addEventListener(type,unlock,{capture:true,passive:true});
  }
 }
 const api={scores,phaseFor,createPlayer,cardCue,startCue,bindGestures};
 if(typeof module!=='undefined')module.exports=api;else window.MarmotMusic=api;
})();
