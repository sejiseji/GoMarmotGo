'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.argv[2];if(!base)throw Error('Usage: node validation/free-specials-core.cjs /absolute/path/to/published-base');
const old=require(path.join(base,'race.js')),now=require('../race.js');
const source=fs.readFileSync(path.join(base,'race.js'),'utf8'),latest=fs.readFileSync(path.join(__dirname,'../race.js'),'utf8');
assert.equal(source.split('const rewardKey=')[0],latest.split('const rewardKey=')[0]);
const special=['straw','scarf','crown','shades','grass'];
assert.deepEqual(now.specialOutfits,special);
for(const id of special){
 assert(now.outfitAllowed(0,id));
 assert.deepEqual(now.selectedOutfits(now.changeOutfit({},id)),Array(6).fill(id));
 let profile=now.setOutfitMode({},'individual');
 for(let i=0;i<6;i++){profile=now.changeOutfit(profile,id,i);assert.equal(now.selectedOutfits(profile)[i],id)}
 for(let winner=0;winner<6;winner++){
  const rank=[winner,...Array.from({length:6},(_,i)=>i).filter(i=>i!==winner)];
  const other=Array(6).fill(id);other[winner]='';
  assert.equal(now.specialShowcase(other,rank,1),null);
  assert.equal(now.specialShowcase(Array(6).fill(id),rank,1).id,winner);
 }
}
assert.deepEqual(now.raceRecord({hits:4,outfit:'hat'}),old.raceRecord({hits:4,outfit:'hat'}));
assert.deepEqual(now.raceRecord({completed:true,glasses:true}),old.raceRecord({completed:true,glasses:true}));
assert(!now.outfitAllowed(0,'glasses'));assert(!now.outfitAllowed(1,'mustache'));assert(!now.outfitAllowed(2,'hat'));assert(now.outfitAllowed(3,'hat'));
assert.deepEqual(now.recordFinish({},0,0,'scarf').next,old.recordFinish({},0,0,'scarf').next);
for(const f of ['index.html','race.js','i18n.js','style.css']){
 const txt=fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 assert(!/marmotStore|marmot-store-state|marmot-native-active|StoreKit|purchase|restore-purchases|ショップ|購入|shop-toggle|shop-panel/i.test(txt),f);
}
console.log('PASS exact simulation prefix, old saves and legacy unlocks, all free selections, 30 winner-only contracts, no purchase/native bridge');
