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
 const old=u.pathname.startsWith('/old/');
 const f=path.resolve(root,'.'+(old?u.pathname.slice(4):u.pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html; charset=utf-8');if(f.endsWith('/race.js')){
  let source=fs.readFileSync(f,'utf8');
  if(old)source=source.replace(/const E=\(x,y,z,a,b,c,col,detail=8\)=>\{[\s\S]*?\n  \};/,'const E=(x,y,z,a,b,c,col,detail=8)=>ellipse(p,0,[x,y,z,a,b,c,col],detail,detail===10?6:4,false);');
  source=source.replace('size();reset();refreshLanguage();requestAnimationFrame(frame);','window.__babyBake={tile:babyTile,cache:babyTiles};size();reset();refreshLanguage();requestAnimationFrame(frame);');
  res.end(source);
 }else res.end(fs.readFileSync(f));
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
 await size(1280,720);
 const runs=[];
 for(const old of [true,false]){
  await nav('en',true,old?url.replace('/index.html','/old/index.html'):url);
  const result=await ev(`(()=>{
    const {tile,cache}=window.__babyBake;cache.clear();
    const timings=[],keys=[],start=performance.now();
    for(const stand of [false,true])for(let e=0;e<2;e++)for(let d=0;d<16;d++)for(let k=0;k<(stand?1:4);k++){
     const t=performance.now(),v=tile(d,e,k,stand);timings.push(performance.now()-t);
     keys.push([d,e,k,stand,v.img.width,v.img.height]);
    }
    const coldMs=performance.now()-start;
    const t=performance.now();for(let r=0;r<10;r++)for(const [d,e,k,s] of keys)tile(d,e,k,s);
    const warmMs=performance.now()-t;
    const c=document.createElement('canvas');c.width=832;c.height=416;const g=c.getContext('2d');
    g.fillStyle='#27313c';g.fillRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;
    for(let i=0;i<8;i++){const d=i*2;g.drawImage(tile(d,0,0,true).img,i*104,0,104,104);g.drawImage(tile(d,1,0,true).img,i*104,104,104,104);g.drawImage(tile(d,0,0,false).img,i*104+12,208,80,80);g.drawImage(tile(d,1,2,false).img,i*104+12,312,80,80)}
    timings.sort((a,b)=>a-b);
    return {tiles:cache.size,allDimensions: [...new Set(keys.map(k=>k.slice(4).join('x')))],coldMs,warmMs,p95:timings[Math.floor(timings.length*.95)],max:timings.at(-1),sheet:c.toDataURL('image/png')};
  })()`);
  assert.equal(result.tiles,160);assert.deepEqual(result.allDimensions,['80x80','104x104']);
  const sheet=result.sheet;delete result.sheet;fs.writeFileSync(path.join(out,old?'baby-tiles-before.png':'baby-tiles-smooth.png'),Buffer.from(sheet.split(',')[1],'base64'));
  runs.push({old,...result});assert.deepEqual(errors,[]);
 }
 fs.writeFileSync(path.join(out,'baby-smooth-bake.json'),JSON.stringify(runs,null,2));console.log(JSON.stringify(runs));
}finally{ws?.close();browser.kill();server.close()}
