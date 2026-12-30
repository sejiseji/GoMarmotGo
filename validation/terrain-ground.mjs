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
 res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html; charset=utf-8');if(f.endsWith('/race.js')){
  let s=fs.readFileSync(f,'utf8');
  // Test-only pixel capture: after ground underlay and after sky, before
  // ground contours and world geometry. No production debug hook is shipped.
  const before='ctx.fillStyle=grad.ground;ctx.fillRect(0,0,w,h);';
  const after='if(base<h)tile(art.plains,base,w*1.48,h*.20,w*(yaw*.26+camZ*.008));';
  assert(s.includes(before)&&s.includes(after));
  s=s.replace(before,before+"\n const auditBefore=window.__auditGround?ctx.getImageData(0,0,w,h).data:null;");
  s=s.replace(after,`if(auditBefore){
   const actual=Math.floor(Math.max(0,Math.min(h,h*.49+camera.focal*camera.front[1]/camera.up[1])));
   const data=ctx.getImageData(0,0,w,h).data;let different=0,checked=0;
   for(let i=actual*w*4;i<data.length;i+=4){checked++;if(data[i]!==auditBefore[i]||data[i+1]!==auditBefore[i+1]||data[i+2]!==auditBefore[i+2]||data[i+3]!==auditBefore[i+3])different++}
   window.__groundAudit={actual,base,different,checked,w,h,pitch:Math.asin(-camera.front[1]),course:course.decor};
  }`+after);
  res.end(s);
 } else res.end(fs.readFileSync(f));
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


 const records=[];
 const drag=async(dx,dy,w,h)=>{
  const x=Math.floor(w*.52),y=Math.floor(h*.48);
  await c('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
  await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+dx,y:y+dy,button:'left',buttons:1});
  await c('Input.dispatchMouseEvent',{type:'mouseReleased',x:x+dx,y:y+dy,button:'left',buttons:0,clickCount:1});
  await step(4);
 };
 const auditGround=async(stage,seed)=>{
  const a=await ev('(()=>{window.__auditGround=true;__advance(1);window.__auditGround=false;return window.__groundAudit})()');
  assert(a);assert.equal(a.base,a.actual);assert.equal(a.different,0,JSON.stringify(a));assert(a.checked>0);
  records.push({stage,seed,...a});return a;
 };
 for(const [seed,w,h] of [[1,760,980],[5,390,844],[4,1280,720]]){
  await size(w,h);await nav('en',true,url,seed);await click('#enter');await step(2);
  await auditGround('entry',seed);
  // Full orbit and vertical tilt using real pointer events, before race.
  for(const [dx,dy] of [[120,130],[115,-100],[-120,180],[-120,-140],[150,80],[-150,-80]]){await drag(dx,dy,w,h);await auditGround('ready-drag',seed)}
  await click('#start');await step(135);await auditGround('race',seed);
  for(const [dx,dy] of [[110,90],[-110,-90]]){await drag(dx,dy,w,h);await auditGround('race-drag',seed)}
  for(let j=0;j<120&&!await visible('#result');j++)await step(10);
  assert(await visible('#result'));await step(6);assert.equal(await ev("document.querySelector('#scene').dataset.babyCelebration"),'42');
  for(const [dx,dy] of [[0,0],[100,80],[-170,-90],[170,110],[-100,-110]]){
   if(dx||dy)await drag(dx,dy,w,h);const a=await auditGround('goal-drag',seed);
   if(dx===-170)await shot('terrain-goal-'+seed);
  }
  assert.deepEqual(errors,[]);
 }
 const report={frames:records.length,checkedPixels:records.reduce((s,r)=>s+r.checked,0),different:records.reduce((s,r)=>s+r.different,0),courses:[...new Set(records.map(r=>r.course))],records};
 assert.equal(report.courses.length,3);
 fs.writeFileSync(path.join(out,'terrain-ground-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({...report,records:undefined}));
}finally{ws?.close();browser.kill();server.close()}
