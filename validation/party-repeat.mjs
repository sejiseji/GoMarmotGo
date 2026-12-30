import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'validation');
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const f=path.resolve(root,'.'+u.pathname);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(f));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/index.html';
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
  const p=await ev(`(()=>{const e=${q(s)};if(!e||!e.getClientRects().length||e.disabled)throw Error("not clickable: "+${JSON.stringify(s)});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(!e.contains(document.elementFromPoint(x,y)))throw Error("covered: "+${JSON.stringify(s)});return {x,y}})()`);
  await c('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});
  await c('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});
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
 async function nav(lang='',fresh=true,u=url){
  if(fresh)await c('Storage.clearDataForOrigin',{origin:new URL(url).origin,storageTypes:'local_storage'});
  errors=[];await c('Page.navigate',{url:u+'?seed=4'+(lang?'&lang='+lang:'')});
  for(let i=0;i<100;i++){
   try{if(await ev('document.readyState==="complete" && document.querySelectorAll("#runners button").length===6'))break}catch{}
   await sleep(60);
  }
  assert.equal(await ev('document.querySelectorAll("#runners button").length'),6,errors);
  await step(2);assert.deepEqual(errors,[]);
 }
 // Exact bounded DOM boxes and text clipping check; no CSS is changed by the harness.
 const audit=async(label,strict=true)=>{
  const d=await ev(`(()=> {
 const w=innerWidth,h=innerHeight;
 const selectors=['header','.brand','.audio-tools','#hud','#picker','#result','#runners','#reward-count','footer','.tools','#scold','#language','#music','#effects','#start','#view','#orbit','#leader','#enter','#results'];
 const issues=[],rects={};
 for(const s of selectors){const el=document.querySelector(s);if(!el||!el.getClientRects().length)continue;const r=el.getBoundingClientRect();rects[s]=[r.left,r.top,r.right,r.bottom];if(r.left<-1||r.right>w+1||r.top<-1||r.bottom>h+1)issues.push(s+' outside viewport: '+JSON.stringify(rects[s]))}
 for(const el of document.querySelectorAll('button,#results li,#rank,#picked,#course,#reward-count,.surprise-word,.surprise-label')){if(!el.getClientRects().length)continue;if(el.scrollWidth>el.clientWidth+2)issues.push('horizontal clipping: '+el.textContent.trim()+' '+el.scrollWidth+'/'+el.clientWidth);if(el.scrollHeight>el.clientHeight+2)issues.push('vertical clipping: '+el.textContent.trim()+' '+el.scrollHeight+'/'+el.clientHeight)}
 if(rects['.brand']&&rects['.audio-tools']&&rects['.brand'][2]>rects['.audio-tools'][0]+1)issues.push('brand/audio overlap');
 if(rects['#picker']&&rects.footer&&rects['#picker'][3]>rects.footer[1]+1)issues.push('picker/footer overlap');
 if(rects['#result']&&rects.footer&&rects['#result'][3]>rects.footer[1]+1)issues.push('result/footer overlap');
 const c=document.querySelector('#scene');return {issues,rects,canvas:[c.width,c.height],viewport:[w,h],lang:document.documentElement.lang};
 })()`);
 console.log(label,JSON.stringify(d.issues));
 if(strict)assert.deepEqual(d.issues,[],JSON.stringify(d));
 return d;
 };
 async function noJP(stage){
  const d=await ev(`(()=>({visible:document.body.innerText,attrs:[...document.querySelectorAll('[aria-label],[title]')].filter(e=>e.getClientRects().length).map(e=>[e.id||e.tagName,e.getAttribute('aria-label'),e.title])}))()`);
  assert(!/[\u3040-\u30ff\u3400-\u9fff]/.test(d.visible.replaceAll('日本語','')),stage+' '+d.visible);
  for(const [id,l,t] of d.attrs)if(id!=='language')assert(!/[\u3040-\u30ff\u3400-\u9fff]/.test((l||'')+(t||'')),stage+' '+id+' '+l+' '+t);
 }

 await size(390,844);await nav('en');await click('#enter');await step(2);
 await click('#effects');await sleep(300);await click('#runners button:nth-child(6)');await click('#start');
 for(let j=0;j<110&&!await visible('#result');j++)await step(10);
 assert(await visible('#result'));
 const data=()=>ev("({...document.querySelector('#effects').dataset})");
 const state=()=>ev("({...document.querySelector('#scene').dataset})");
 assert.equal((await state()).podiumReaction,'applause');
 await sleep(300);const first=await data();assert.equal(first.lastCue,'podiumParty');
 const rounds=[Number(first.cueSerial)];
 for(let k=0;k<3;k++){await step(k===0?64:60);await sleep(300);const d=await data();console.log("round",k+1,JSON.stringify(d));assert.equal(d.lastCue,'podiumParty');assert.equal(Number(d.cueSerial),rounds.at(-1)+1);rounds.push(Number(d.cueSerial))}
 await shot('baby-cheer-hit-390');
 await click('#effects');const muted=Number((await data()).cueSerial);await step(120);await sleep(200);assert.equal(Number((await data()).cueSerial),muted);
 await click('#start');await step(65);assert(await visible('#picker'));assert.equal((await state()).podiumReaction,undefined);
 assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(out,'party-repeat-results.json'),JSON.stringify({rounds,muted,correct:true,stoppedOnNextRace:true,errors},null,2));console.log(JSON.stringify({rounds,muted,correct:true,stoppedOnNextRace:true}));
}finally{ws?.close();browser.kill();server.close()}
