import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=process.env.MARMOT_TEST_OUTPUT||path.join(root,'validation');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const f=path.resolve(root,'.'+u.pathname);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(f));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=process.env.MARMOT_TEST_URL||'http://127.0.0.1:'+server.address().port+'/index.html';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'gomarmot-localization-browser-'));
const browser=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--mute-audio','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws;
try{
 for(let i=0;i<100&&!fs.existsSync(path.join(profile,'DevToolsActivePort'));i++)await sleep(100);
 const [port]=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n');
 const target=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let seq=0,errors=[],pending=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown'){errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text)}};
 const c=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const ev=async(expression)=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const q=s=>'document.querySelector('+JSON.stringify(s)+')';
 const visible=async s=>await ev('!!'+q(s)+'?.getClientRects().length');
 const txt=async s=>await ev(q(s)+'.innerText.trim()');
 const step=async(n)=>await ev('window.__advance('+n+')');
 const shot=async name=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await c('Page.captureScreenshot',{format:'png'})).data,'base64'));
 const click=async s=>{
  await ev(q(s)+'.scrollIntoView({block:"nearest"})');
  const p=await ev(`(()=>{const e=${q(s)};if(!e||!e.getClientRects().length||e.disabled)throw Error("not clickable: "+${JSON.stringify(s)});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(!e.contains(document.elementFromPoint(x,y)))throw Error("covered: "+${JSON.stringify(s)});return {x,y}})()`);
  await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
  await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 await c('Page.enable');await c('Runtime.enable');
 await c('Page.addScriptToEvaluateOnNewDocument',{source:`(() => {
 let now=0,next=0,pending=new Map();
 window.requestAnimationFrame=cb=>{pending.set(++next,cb);return next};
 window.cancelAnimationFrame=id=>pending.delete(id);
 window.__advance=(n=1)=>{for(let i=0;i<n;i++){now+=50;const q=[...pending.values()];pending.clear();for(const cb of q)cb(now)}return now};
 try{localStorage.setItem('go-marmot-bgm','off');localStorage.setItem('go-marmot-se','off')}catch{}
 })();`});
 async function size(w,h){
  await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<620});
 }
 async function nav(lang='',fresh=true,u=url,seed=4){
  if(fresh)await c('Storage.clearDataForOrigin',{origin:new URL(url).origin,storageTypes:'local_storage'});
  errors=[];await c('Page.navigate',{url:u+'?seed='+seed+(lang?'&lang='+lang:'')});
  for(let i=0;i<100;i++){
   try{if(await ev('document.readyState==="complete" && document.querySelectorAll("#runners button").length===6'))break}catch{}
   await sleep(60);
  }
  assert.equal(await ev('document.querySelectorAll("#runners button").length'),6,errors);
  await step(2);assert.deepEqual(errors,[]);
 }
 await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 const ids=['straw','scarf','crown','shades','grass'];
 const state=()=>ev('JSON.parse(document.querySelector("#scene").dataset.outfits)');
 async function race(){
  await click('#start');
  let done=false;
  for(let i=0;i<160;i++){await step(10);if(await visible('#result')){done=true;break}}
  assert(done,'complete actual race');assert.deepEqual(errors,[]);
  return ev('document.querySelector("#results li").textContent.trim()');
 }
 for(const [w,h,lang] of [[320,568,'ja'],[390,844,'en']]){
  await size(w,h);await nav(lang);await click('#entry-'+(lang==='ja'?'en':'ja'));await click('#entry-'+lang);
  await click('#enter');await click('#wardrobe-toggle');await step(5);
  assert.equal(await ev('document.querySelectorAll("#shop-panel,#restore-purchases,#shop-toggle").length'),0);
  for(const id of ids){await click('#'+id);assert.deepEqual(await state(),Array(6).fill(id));}
  assert(await visible('#wardrobe-panel'));await shot('free-wardrobe-'+lang);
  assert.equal(await ev('document.documentElement.lang'),lang);
  assert.deepEqual(errors,[]);
 }
 await size(390,844);await nav('en');await click('#enter');
 await click('#outfit-mode-individual');await click('#wardrobe-toggle');
 for(let i=0;i<5;i++){
  await ev('(()=>{const e=document.querySelector("#outfit-target");e.value='+i+';e.dispatchEvent(new Event("change",{bubbles:true}));})()');
  await click('#'+ids[i]);
 }
 assert.deepEqual(await state(),[...ids,'']);
 await nav('en',false);await click('#enter');assert.deepEqual(await state(),[...ids,'']);
 let winner=await race();assert.match(winner,/Hachimitsu.*29.0s/);await step(10);
 assert.equal(await ev('document.querySelector("#scene").dataset.specialAct||""'),'');
 console.log('PASS all five among nonwinners no special: '+winner);await shot('free-mixed-nonwinner');
 for(const id of ids){
  await nav('en',true);await click('#enter');await click('#wardrobe-toggle');await click('#'+id);
  assert.deepEqual(await state(),Array(6).fill(id));
  assert.equal(await race(),winner);await step(20);
  assert.equal(await ev('document.querySelector("#scene").dataset.specialAct'),id);
  assert.equal(await ev('document.querySelector("#scene").dataset.specialPerformer'),'5');
  await shot('free-winner-'+id);console.log('PASS winner '+id+' '+winner);
 }
 for(const seed of [1,5]){
  await nav('ja',true,url,seed);await click('#enter');console.log('PASS course '+await txt('#course')+' '+await race());
 }
 assert.deepEqual(errors,[]);console.log('PASS mobile touch, bilingual, saved individual choices, 8 races and 3 courses');
}finally{
 ws?.close();browser.kill();server.close();await new Promise(r=>browser.once('exit',r));fs.rmSync(profile,{force:true,recursive:true});
}
