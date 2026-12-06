import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const repo=process.argv[2],out=process.argv[3];
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const candidate=fs.readFileSync(path.join(repo,'index.html'));
const baseline=execFileSync('git',['show','eed943b:index.html'],{cwd:repo,maxBuffer:8e6});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(out,{recursive:true});
let pendingNet=0, peakNet=0, sharedCombatInput;
const server=http.createServer((q,r)=>{
 let p=new URL(q.url,'http://127.0.0.1').pathname;
 if(p.endsWith('.html')){r.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});return r.end(p==='/base.html'?baseline:candidate);}
 if(!p.startsWith('/assets/')){r.writeHead(404);return r.end();}
 const file=path.resolve(repo,p.slice(1));
 const root=path.join(path.resolve(repo),'assets')+path.sep;
 if(!file.startsWith(root)){r.writeHead(404);return r.end();}
 const st=fs.statSync(file,{throwIfNoEntry:false});
 if(!st?.isFile()){r.writeHead(404);return r.end();}
 r.writeHead(200,{'Content-Type':p.endsWith('.ogg')?'audio/ogg':p.endsWith('.json')?'application/json':'application/octet-stream','Content-Length':st.size,'Cache-Control':'no-store'});
 if(p.endsWith('.ogg')){peakNet=Math.max(peakNet,++pendingNet);r.on('finish',()=>--pendingNet);}
 fs.createReadStream(file).pipe(r);
});await new Promise(r=>server.listen(0,'127.0.0.1',r));
function connect(url){return new Promise((resolve,reject)=>{
 const ws=new WebSocket(url); let id=0;const req=new Map(),issues=[];
 ws.onerror=reject;ws.onopen=()=>resolve({
 issues,close:()=>ws.close(),
 call:(method,params={},timeout=8000)=>new Promise((resolve,reject)=>{
 const key=++id,timer=setTimeout(()=>{req.delete(key);reject(Error(method+' timed out'));},timeout);
 req.set(key,{resolve,reject,timer});ws.send(JSON.stringify({id:key,method,params}));})});
 ws.onmessage=e=>{const m=JSON.parse(e.data),h=req.get(m.id);if(h){req.delete(m.id);clearTimeout(h.timer);m.error?h.reject(Error(JSON.stringify(m.error))):h.resolve(m.result);}
 if(m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&m.params.type==='error') issues.push(m);
 };
});}
async function run(label,variant,playSecs){
 let chromeProc,page,browser;peakNet=0;pendingNet=0;
 const profile=path.join(out,label);fs.mkdirSync(profile);const sha=createHash('sha256').update(variant==='base'?baseline:candidate).digest('hex');
 try{
 chromeProc=spawn(chrome,['--headless=new','--mute-audio','--enable-unsafe-webgpu','--disable-background-networking','--disable-gpu-shader-disk-cache','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--window-size=1280,720','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
 const until=Date.now()+15000,portfile=path.join(profile,'DevToolsActivePort');while(!fs.existsSync(portfile)&&Date.now()<until)await sleep(100);
 const port=fs.readFileSync(portfile,'utf8').split(/\r?\n/)[0],cdp='http://127.0.0.1:'+port;
 const version=await (await fetch(cdp+'/json/version')).json(),targets=await (await fetch(cdp+'/json/list')).json();
 browser=await connect(version.webSocketDebuggerUrl);page=await connect(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
 const P=page.call;
 const evaljs=async expression=>{const x=await P('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},90000);if(x.exceptionDetails)throw Error(JSON.stringify(x.exceptionDetails));return x.result.value;};
 await P('Runtime.enable');await P('Network.enable');await P('Network.setCacheDisabled',{cacheDisabled:true});await P('Page.enable');
 await P('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await P('Page.addScriptToEvaluateOnNewDocument',{source:`
   // Avoid Parsec sound from browser/OS speech; the game otherwise runs normally.
   SpeechSynthesis.prototype.speak=function(){};

 `});
 const url='http://127.0.0.1:'+server.address().port+'/'+variant+'.html?seed=73129&diagnostics=1&horde&tier=0';
 await P('Page.navigate',{url});let ready;
 const waitUntil=Date.now()+220000;
 while(Date.now()<waitUntil){ready=await evaljs('Boolean(window.__TINY_READY__)');if(ready)break;await sleep(150);}
 if(!ready)throw Error('boot timeout');
 const actual=await evaljs(`(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(location.href)).arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join(''))()`);
 if(actual!==sha)throw Error('HTML SHA mismatch');
 const result=await evaljs('('+denseStreet.toString()+')()');
 const capture=await P('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(out,label+'.png'),Buffer.from(capture.data,'base64'),{flag:'wx'});
 const summary={label,variant,sha,query:new URL(url).search,chrome:version.Browser,issues:page.issues,...result};
 fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify(summary,null,2),{flag:'wx'});
 console.log(JSON.stringify({label,sha,quality:result.quality,loc:result.location,stats:result.stats,pressure:result.pressure,error:result.errors}));
 if(result.errors.length||page.issues.length||!result.stats.frames||!result.pressure.length)throw Error('Browser QA errors');
 return summary;
 }finally{
 if(browser){try{await browser.call('Browser.close',{},2500);}catch{}browser.close();}
 page?.close();if(chromeProc&&!chromeProc.killed&&chromeProc.exitCode===null) chromeProc.kill();
 }
}
try{
 const order=process.argv.includes('reverse')?['linear','base']:['base','linear'];
 for(const variant of process.argv.includes('--stock-only')?['base']:process.argv.includes('--carry-only')?['linear']:order)await run(variant,variant);
}finally{server.close();}

async function denseStreet(){
 const stockDraw=drawFrame;
 cancelAnimationFrame(frameCallback);
 await device.queue.onSubmittedWorkDone();
 settings.started=true;settings.paused=false;settings.muted=true;
 reset();
 await device.queue.onSubmittedWorkDone();
 const zombies=new Float32Array(await readBuffer(zA,0,settings.zombies*ZOMBIE_BYTES13));
 const state=new Float32Array(await readBuffer(S,0,4096*4));
 const initial=[],bins=[];
 for(let i=0;i<settings.zombies;i++){const o=i*ZOMBIE_FLOATS13;if(zombies[o+3]>0)initial.push([zombies[o],zombies[o+2]]);}
 const open=(x,z)=>{const k=(z+96)*192+x+96;return world.navSeed[k]<0x3fffffff;};
 // Traverse only a broad open part of the generated street network, not a fictional horde.
 for(let x=-72;x<=72;x+=4)for(let z=-72;z<=72;z+=4){
  if(Math.hypot(x-world.start[0],z-world.start[1])<22||![-2,0,2].every(dx=>[-2,0,2].every(dz=>open(x+dx,z+dz))))continue;
  let n=0;for(let i=0;i<initial.length;i++){const [a,b]=initial[i];if((a-x-.5)**2+(b-z-.5)**2<64)n++;}
  bins.push([x+.5,z+.5,n]);
 }
 bins.sort((a,b)=>b[2]-a[2]);
 const [x,z,initialNear]=bins[0];
 state.set([x,0,z,100],L7.pos);
 state[L7.journey7]=1;
 device.queue.writeBuffer(S,0,state);playerValues.set(state);
 frame=0;time=0;last=0;
 await device.queue.onSubmittedWorkDone();
 const submitted=[],callbacks=[],pressure=[],qualityRows=new Set();
 const start=performance.now();let period=-1,endNow;
 function restore(now){drawFrame=stockDraw;keys.delete('KeyS');mouse.left=false;frameCallback=requestAnimationFrame(drawFrame);endNow=now;}
 await new Promise(resolve=>{
  drawFrame=function(now){
   if(now-start>37500||time>=12){
    restore(now);resolve();return;
   }
   const before=frame;
   // One setup warp only. Scored window uses normal RAF, pass order and camera.
   mouse.x=.53;mouse.y=.4;mouse.left=time>=2;const p=Math.floor(time/3);
   if(p!==period){period=p;if(p%2===1)keys.add('KeyS');else keys.delete('KeyS');}
   stockDraw(now);
   if(time<2)return;
   callbacks.push(now);
   if(frame===before)return;
   submitted.push([now,time,cpuMs,gpuMs]);
   qualityRows.add(JSON.stringify([qualityTier25,settings.quality,width,height,renderSamples25]));
   if(!pressure.length||now-pressure.at(-1).now>500){
    const d=director70.last;
    pressure.push({now,sim:time,near:d.near,close:d.close,awake:counters[53],alive:d.alive,health:playerValues[3],down:playerValues[L7.player7],kills:counters[0],shots:counters[41],pos:[playerValues[0],playerValues[2]]});
   }
  };
  frameCallback=requestAnimationFrame(drawFrame);
 });
 function stats(a){
  const d=a.slice(1).map((x,i)=>x-a[i]).sort((x,y)=>x-y);
  const q=p=>d.length?+d[Math.ceil(p*d.length)-1].toFixed(3):null;
  return {n:d.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),over20:d.filter(v=>v>20).length,over34:d.filter(v=>v>34).length};
 }
 return {adapter:diagnostics.adapter,location:[x,z],initialNear,worldAlive:initial.length,quality:[...qualityRows].map(JSON.parse),
  errors:diagnostics.errors,pressure,stats:{frames:submitted.length,callbacks:callbacks.length,skipped:callbacks.length-submitted.length,
   wallMs:endNow-start,simSec:time,callbackGaps:stats(callbacks),submittedGaps:stats(submitted.map(x=>x[0]))},
  submitted,callbacks};
}
