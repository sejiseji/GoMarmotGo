'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..'), source=process.argv[2];
if(!source)throw Error('Usage: node validation/core.cjs /path/to/2cb72de/source');
const original=require(path.join(source,'race.js')),candidate=require(path.join(root,'race.js'));
const {tables,translate,ordinal}=require(path.join(root,'i18n.js'));
assert.equal(fs.readFileSync(path.join(source,'race.js'),'utf8').split("if(typeof document!=='undefined'){")[0],fs.readFileSync(path.join(root,'race.js'),'utf8').split("if(typeof document!=='undefined'){")[0].replace('const PARTY_REPEAT=3; // Repeat the correct-prediction celebration until the next race.','const PARTY_REPEAT=5;'));
assert.equal(fs.readFileSync(path.join(source,'music.js'),'utf8'),fs.readFileSync(path.join(root,'music.js'),'utf8'));
assert.deepEqual(Object.keys(tables.ja).sort(),Object.keys(tables.en).sort());
assert.equal(ordinal(1),'1st');assert.equal(ordinal(2),'2nd');assert.equal(ordinal(3),'3rd');assert.equal(ordinal(11),'11th');assert.equal(ordinal(23),'23rd');
assert.equal(translate('en','resultHead','Momo',2),'Momo — 2nd!');
assert.equal(translate('en','event.trick','Mame',1),'Mame blocked 1 racer with a plate!');
assert.equal(translate('en','event.trick','Mame',2),'Mame blocked 2 racers with a plate!');
function run(api,seed,course,call){
 const actors=api.makeRace(seed),meet=api.makeMeet(seed),beetle=api.makeBeetle(seed),sushi=api.makeSushi(seed),rush=api.makeRush(seed),nigiri=api.makeNigiri(seed),scold=api.makeScold(seed),seen=[],beats=[];let n=0;
 for(let step=1;step<7200;step++){
  const time=step/60;
  if(call&&[120,600,1200].includes(step))api.requestScold(actors,seed%6,time,scold,meet,sushi);
  const done=api.simulate(actors,time,1/60,api.courses[course].length,meet,beetle,sushi,rush,nigiri);
  for(const b of api.newCutIns(actors,seen,time,nigiri)){beats.push([step,b]);n++;}
  if(done)return {ranks:api.order(actors).map(a=>[a.i,a.finished]),beats,scold:scold.left,n};
 }
 throw Error('Race did not end');
}
let races=0,events=0;
for(let seed=1;seed<=30;seed++)for(let course=0;course<3;course++)for(const call of [false,true]){
 const a=run(original,seed,course,call),b=run(candidate,seed,course,call);assert.deepEqual(a,b);races++;events+=a.n;
}
console.log(JSON.stringify({races,events,localizedKeys:Object.keys(tables.en).length,coreByteIdenticalExceptPartyInterval:true,musicByteIdentical:true},null,2));
