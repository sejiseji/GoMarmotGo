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
 const selectors=['header','.brand','.audio-tools','#hud','#entry','#entry-ja','#entry-en','#enter','#picker','#result','#runners','#reward-count','footer','.tools','#scold','#language','#music','#effects','#start','#view','#orbit','#leader','#enter','#results'];
 const issues=[],rects={};
 for(const s of selectors){const el=document.querySelector(s);if(!el||!el.getClientRects().length)continue;const r=el.getBoundingClientRect();rects[s]=[r.left,r.top,r.right,r.bottom];if(r.left<-1||r.right>w+1||r.top<-1||r.bottom>h+1)issues.push(s+' outside viewport: '+JSON.stringify(rects[s]))}
 for(const el of document.querySelectorAll('button,#results li,#rank,#picked,#course,#reward-count,.surprise-word,.surprise-label')){if(!el.getClientRects().length)continue;if(el.scrollWidth>el.clientWidth+2)issues.push('horizontal clipping: '+el.textContent.trim()+' '+el.scrollWidth+'/'+el.clientWidth);if(el.scrollHeight>el.clientHeight+2)issues.push('vertical clipping: '+el.textContent.trim()+' '+el.scrollHeight+'/'+el.clientHeight)}
 // Inspect actual text ink bounds: the flex item's box can shrink without its unbroken text.
 const title=document.querySelector('h1'),audio=document.querySelector('.audio-tools');
 if(title&&audio){const range=document.createRange();range.selectNodeContents(title);const t=range.getBoundingClientRect(),a=audio.getBoundingClientRect();
  if(t.left<0||t.right>w+1)issues.push('title text outside viewport');
  if(t.top<a.bottom&&t.bottom>a.top&&t.right>a.left-3)issues.push('title text/audio overlap: '+JSON.stringify([t.right,a.left]));
  if(rects['.brand']&&rects['.audio-tools']&&rects['.brand'][1]<rects['.audio-tools'][3]&&rects['.brand'][3]>rects['.audio-tools'][1]&&rects['.brand'][2]>rects['.audio-tools'][0]+1)issues.push('brand/audio overlap');
 }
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
 const smoke=[];
 for(const [w,h,lang] of [[320,568,'en'],[375,667,'en'],[390,844,'en'],[400,800,'ja'],[414,896,'en'],[480,800,'ja'],[540,900,'en'],[667,375,'en'],[760,980,'ja'],[951,1226,'ja'],[1280,720,'en'],[390,844,'ja']]){
  await size(w,h);await nav(lang);
  assert(await visible('#entry-ja'));assert(await visible('#entry-en'));
  assert.equal(await ev(q('#entry-'+lang)+'.getAttribute("aria-pressed")'),'true');
  await click('#entry-'+(lang==='en'?'ja':'en'));assert.equal(await ev('document.documentElement.lang'),lang==='en'?'ja':'en');
  await click('#entry-'+lang);assert.equal(await ev('document.documentElement.lang'),lang);
  const entry=await audit(w+'x'+h+'-'+lang+' entry',false);
  if(w===760||w===951)await shot('header-entry-'+w);
  await click('#enter');await step(2);
  const picker=await audit(w+'x'+h+'-'+lang+' picker',false);
  if(lang==='en')await noJP('picker');
  await shot('layout-'+w+'x'+h+'-'+lang);
  smoke.push({w,h,lang,entry,picker,errors:[...errors]});
 }
 fs.writeFileSync(path.join(out,'smoke.json'),JSON.stringify(smoke,null,2));
 assert(smoke.every(s=>!s.errors.length&&!s.entry.issues.length&&!s.picker.issues.length));
 if(process.argv.includes('--smoke')){console.log('smoke done');process.exitCode=0;}
 else {
 async function full(label,w,h,lang,sw){
  await size(w,h);await nav(lang);assert(await visible('#enter'));assert.equal(await txt('#enter'),lang==='en'?'Tap to play':'タップして遊ぶ');
  await click('#entry-'+lang);await shot(label+'-entry');await click('#enter');await step(2);
  if(lang==='en'){await noJP('picker');assert.deepEqual(await ev("[...document.querySelectorAll('#runners button')].map(e=>e.innerText.trim())"),['Komugi','Momo','Mame','Sora','Sumire','Hachimitsu'])}
  await audit(label+' picker');await shot(label+'-picker');
  await click('#runners button:nth-child(1)');await step(2);
  assert.equal(await ev(q('#runners button:nth-child(1)')+'.getAttribute("aria-pressed")'),'true');
  await click('#start');await step(8);assert(!await visible('#picker'));await shot(label+'-count');
  for(let i=0;i<100;i++){await step(1);if(await visible('#scold'))break}
  assert(await visible('#scold'));await step(20);
  await click('#scold');await step(1);
  assert.equal(await txt('#scold-count'),lang==='en'?'1 left':'残り1回');
  if(lang==='en'){assert((await txt('#notice')).includes('Hey!'));await noJP('race')}
  await audit(label+' race');await shot(label+'-race');
  if(sw){
   const old=await ev(q('#meter .pip.pick')+'.style.cssText');
   await click('#language');assert.equal(await ev('document.documentElement.lang'),'ja');
   assert.equal(await txt('#scold-count'),'残り1回');assert.equal(await ev(q('#meter .pip.pick')+'.style.cssText'),old);
   assert((await txt('#notice')).includes('コラッ！'));await shot(label+'-switched-ja');
   await click('#language');assert.equal(await ev('document.documentElement.lang'),'en');assert.equal(await txt('#scold-count'),'1 left');
   assert((await txt('#notice')).includes('Hey!'));await noJP('switched en');
  }
  await click('#view');assert.equal(await ev(q('#view')+'.getAttribute("aria-pressed")'),'true');
  await click('#leader');assert.equal(await ev(q('#leader')+'.getAttribute("aria-pressed")'),'true');
  await step(3);assert((await txt('#camera-target')).startsWith(lang==='en'?'Leader:':'先頭カメラ：'));
  await click('#orbit');await step(4);await click('#leader');await click('#orbit');
  const observedCards=new Set(), observedNotices=new Set();
  for(let i=0;i<130;i++){
   await step(10);
   for(const v of await ev("[...document.querySelectorAll('.surprise-word')].map(e=>e.textContent)"))observedCards.add(v);
   for(const v of await ev("[...document.querySelectorAll('.race-note')].map(e=>e.textContent)"))observedNotices.add(v);
   if(lang==='en'&&i%8===0)await noJP('race event '+i);
   if(await visible('#result'))break;
  }
  assert(await visible('#result'),label+' race did not finish');await step(10);assert.equal(await ev("document.querySelectorAll('#results li').length"),6);
  await audit(label+' result');await shot(label+'-result');if(lang==='en')await noJP('result');
  const result=await ev("[...document.querySelectorAll('#results li')].map(e=>e.innerText)"),reward=await ev("JSON.parse(localStorage.getItem('go-marmot-rewards-v1'))");
  if(sw){await click('#language');assert((await txt('#result-head')).includes('位！'));assert.deepEqual(await ev("JSON.parse(localStorage.getItem('go-marmot-rewards-v1'))"),reward);await click('#language');assert.deepEqual(await ev("[...document.querySelectorAll('#results li')].map(e=>e.innerText)"),result)}
  await click('#start');await step(2);assert(await visible('#picker'));assert.equal(await ev(q('#glasses')+'.disabled'),false);assert.equal(await ev(q('#mustache')+'.disabled'),true);
  await audit(label+' next');if(lang==='en')await noJP('next');assert.deepEqual(errors,[]);
  return {result,reward,cards:[...observedCards],notices:[...observedNotices],errors:[...errors]};
 }
 const phone=await full('phone-en',390,844,'en',true);
 const desktop=await full('desktop-ja',1280,720,'ja',false);
 const parse=(rows,names)=>rows.map(row=>{const [name,val]=row.trim().split(/\s+/);return [names.indexOf(name),Number(val.replace(/[s秒]$/,''))]});
 assert.deepEqual(parse(phone.result,['Komugi','Momo','Mame','Sora','Sumire','Hachimitsu']),parse(desktop.result,['こむぎ','もも','まめ','そら','すみれ','はちみつ']));assert.deepEqual(phone.reward,desktop.reward);
 // Persist the selected language without altering stored races; explicit URL is supported.
 await size(390,844);await nav('en');await click('#entry-ja');assert.equal(await ev('document.documentElement.lang'),'ja');await nav('',false);assert.equal(await ev('document.documentElement.lang'),'ja');await nav('en',false);assert.equal(await ev('document.documentElement.lang'),'en');
 await click('#language');assert((await ev('location.href')).includes('lang=ja'));await c('Page.reload');await sleep(300);await step(2);assert.equal(await ev('document.documentElement.lang'),'ja');
 await size(1280,720);await nav('en',false,pathToFileURL(path.join(root,'index.html')).href);assert.equal(await txt('#enter'),'Tap to play');await click('#enter');await step(2);assert(await visible('#picker'));
 const results={phone,desktop,localFileEntry:true,preference:true};fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(results,null,2));console.log('PASS',JSON.stringify(results));
 }
}finally{ws?.close();browser.kill();server.close()}
