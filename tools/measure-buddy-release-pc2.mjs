import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {doorMedical} from './buddy-door-medical-fixture-pc2.mjs';
import {buddyCombat} from './buddy-combat-fixture-pc2.mjs';
import {buddySerialBoundaries} from './buddy-serial-boundaries-fixture-pc2.mjs';
const repo=process.argv[2],out=process.argv[3];
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const candidate=fs.readFileSync(path.join(repo,'index.html'));
const baseline=execFileSync('git',['show','b458085:index.html'],{cwd:repo,maxBuffer:8e6});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(out,{recursive:true});
let pendingNet=0, peakNet=0, sharedCombatInput, sharedBoundaryInput;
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
   window.buddyTrace=[];
   window.firstInput=[];
   for(const k of ['pointerdown','keydown'])window.addEventListener(k,e=>{const ms=performance.now();if(e.isTrusted)queueMicrotask(()=>window.firstInput.push({k,ms,code:e.code??null,started:typeof settings!=='undefined'&&settings.started}));},true);

   const mark=(stage,detail={})=>buddyTrace.push({stage,ms:performance.now(),...detail});
   const nativeModule=GPUDevice.prototype.createShaderModule;
   GPUDevice.prototype.createShaderModule=function(desc){
     if(!desc.label.startsWith('buddy'))return nativeModule.call(this,desc);
     mark('createShaderModule-call',{chars:desc.code.length});
     try{return nativeModule.call(this,desc);}finally{mark('createShaderModule-return');}
   };
   const nativeInfo=GPUShaderModule.prototype.getCompilationInfo;
   GPUShaderModule.prototype.getCompilationInfo=function(...args){
     if(!this.label.startsWith('buddy'))return nativeInfo.apply(this,args);
     mark('getCompilationInfo-call');
     return nativeInfo.apply(this,args).then(res=>{mark('getCompilationInfo-resolve',{messages:res.messages.length});return res;},err=>{mark('getCompilationInfo-reject');throw err;});
   };
   const nativePipeline=GPUDevice.prototype.createComputePipelineAsync;
   GPUDevice.prototype.createComputePipelineAsync=function(desc){
     if(!desc.label.startsWith('buddy'))return nativePipeline.call(this,desc);
     mark('createComputePipelineAsync-call',{entry:desc.compute.entryPoint,label:desc.label});
     const promise=nativePipeline.call(this,desc);mark('createComputePipelineAsync-return');
     return promise.then(res=>{mark('createComputePipelineAsync-resolve',{label:desc.label});return res;},err=>{mark('createComputePipelineAsync-reject');throw err;});
   };
   window.testQA={n:0,peak:0,starts:0,ends:0,first:null,last:null,gaps:[],peakVoice:0,voicesLoading:0};
   // No Parsec audio even if the operating system speech path bypasses Chrome tab mute.
   const oldSpeak=SpeechSynthesis.prototype.speak;
   SpeechSynthesis.prototype.speak=function(u){u.volume=0;return oldSpeak.call(this,u);};
   const oldDecode=BaseAudioContext.prototype.decodeAudioData;
   BaseAudioContext.prototype.decodeAudioData=function(...args){
    const q=window.testQA;q.peak=Math.max(q.peak,++q.n);q.starts++;
    return oldDecode.apply(this,args).finally(()=>{q.n--;q.ends++;q.last=performance.now();q.first??=q.last;});
   };
   const nativeFetch=window.fetch;
   window.fetch=async function(...a){const url=String(a[0]);if(!/assets\\/audio\\/.+\\.ogg$/.test(url))return nativeFetch.apply(this,a);
    const q=window.testQA;q.peakVoice=Math.max(q.peakVoice,++q.voicesLoading);
    try{return await nativeFetch.apply(this,a);}finally{q.voicesLoading--;}
   };
   let prev=0;function observe(now){if(prev&&document.querySelector('#boot')?.hidden&&window.testQA.gaps.length<2500)window.testQA.gaps.push(now-prev);prev=now;requestAnimationFrame(observe);}requestAnimationFrame(observe);
 `});
 const url='http://127.0.0.1:'+server.address().port+'/'+variant+'.html?seed=73129&diagnostics=1'+(variant==='linear'?'':'');
 const nav=Date.now();await P('Page.navigate',{url});let ready;
 const waitUntil=Date.now()+220000;
 while(Date.now()<waitUntil){ready=await evaljs(`({ready:!!window.__TINY_READY__,ms:performance.now(),label:document.querySelector('#boot-status93')?.textContent,hidden:document.querySelector('#boot')?.hidden})`);if(ready.ready)break;await sleep(75);}
 if(!ready.ready)throw Error('boot timeout '+JSON.stringify(ready));
 const titleMs=Date.now()-nav;
 const actual=await evaljs(`(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(location.href)).arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join(''))()`);if(actual!==sha)throw Error('document SHA mismatch');
 const report=await evaljs(`({completed:diagnostics.startup.completed,total:diagnostics.startup.total,history:diagnostics.startup.history,adapter:diagnostics.adapter,errors:diagnostics.errors,readyState:diagnostics.startup.status,buddyTrace:window.buddyTrace})`);
 if(report.buddyTrace.find(x=>x.stage==='getCompilationInfo-resolve')?.messages!==0||report.completed!==report.total||new Set(report.history.map(x=>x.key)).size!==report.total||report.errors.length||page.issues.length||report.readyState!=='ready')throw Error(JSON.stringify(report));
 let opening=null;
 if(process.argv.includes('--opening')){
  const stageProbe='({ms:performance.now(),started:settings.started,frame,time,pos:[playerValues[0],playerValues[2]],near:director70.last.near,close:director70.last.close,awake:counters[53],alive:director70.last.alive,shots:counters[41],errors:diagnostics.errors})';
  const before=await evaljs(stageProbe);
  if(before.started)throw Error('Opening needs real inactive title');
  const viewport=await evaljs('(()=>{const r=canvas.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})()');
  const mouse=(type)=>P('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...viewport});
  await mouse('mousePressed');await mouse('mouseReleased');
  let play;for(let i=0;i<100;i++){play=await evaljs(stageProbe);if(play.started&&play.frame>before.frame)break;await sleep(15);}
  if(!play?.started||play.frame<=before.frame)throw Error('Play was not accepted and drawn');
  const press=(type)=>P('Input.dispatchKeyEvent',{type,key:'w',code:'KeyW',windowsVirtualKeyCode:87,nativeVirtualKeyCode:87});
  let moved=null;await press('keyDown');
  try{for(let i=0;i<45;i++){const q=await evaljs(stageProbe);if(q.frame>play.frame&&Math.hypot(q.pos[0]-play.pos[0],q.pos[1]-play.pos[1])>.1){moved=q;break;}await sleep(20);}}finally{await press('keyUp');}
  if(!moved)throw Error('Deliberate WASD movement not observed on the ordinary route: '+JSON.stringify(play));
  const img=await P('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const bytes=Buffer.from(img.data,'base64');fs.writeFileSync(path.join(out,label+'-first-move.png'),bytes);
  await mouse('mousePressed');
  const samples=[];try{for(let i=0;i<10;i++){await sleep(500);samples.push(await evaljs(stageProbe));}}finally{await mouse('mouseReleased');}
  const events=await evaljs('window.firstInput');
  if(!events.some(e=>e.k==='pointerdown'&&e.ms>=before.ms&&e.ms<=play.ms)||!events.some(e=>e.k==='keydown'&&e.code==='KeyW')||!samples.some(q=>q.shots>play.shots)||samples.some(q=>q.errors.length)||page.issues.length)throw Error('Opening click, trusted W, shot or browser gate failed: '+JSON.stringify({events,samples,issues:page.issues}));
  opening={before,play,moved,samples,events,screenshotSha:createHash('sha256').update(bytes).digest('hex'),peakNear:Math.max(...samples.map(x=>x.near??0)),peakAwake:Math.max(...samples.map(x=>x.awake??0))};
 }
 const combat=process.argv.includes('--combat')?await evaljs('('+buddyCombat.toString()+')('+JSON.stringify(sharedCombatInput??null)+')'):null;
 if(combat){sharedCombatInput=combat.input;delete combat.input;}
 if(combat?.errors?.length)throw Error(JSON.stringify(combat));
 const medical=process.argv.includes('--door-medical')?await evaljs('('+doorMedical.toString()+')()'):null;
 if(medical&&page.issues.length)throw Error('Door/medical browser errors: '+JSON.stringify(page.issues));
 const boundaries=process.argv.includes('--boundaries')?await evaljs('('+buddySerialBoundaries.toString()+')('+JSON.stringify(sharedBoundaryInput??null)+')'):null;
 if(boundaries){sharedBoundaryInput=boundaries.input;delete boundaries.input;if(boundaries.errors.length||page.issues.length)throw Error('Boundary browser errors');}
 const summary={label,variant,sha,opening,combat,medical,boundaries,query:new URL(url).search,chrome:version.Browser,titleMs,titleInPageMs:ready.ms,report};
 fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify({label,titleMs,titleInPageMs:ready.ms,opening:opening&&{playMs:opening.play.ms,moveMs:opening.moved.ms,near:opening.peakNear,awake:opening.peakAwake,shots:opening.samples.at(-1).shots},combat:combat?.rows,adapter:report.adapter,completed:report.completed,buddyTrace:report.buddyTrace}));
  return summary;
 }finally{
 if(browser){try{await browser.call('Browser.close',{},2500);}catch{}browser.close();}
 page?.close();if(chromeProc&&!chromeProc.killed&&chromeProc.exitCode===null) chromeProc.kill();
 }
}
try{
 const order=process.argv.includes('reverse')?['base','linear']:['linear','base'];
 const pair=[];for(const variant of process.argv.includes('--stock-only')?['base']:process.argv.includes('--carry-only')?['linear']:order)pair.push(await run(variant,variant,0));
 if(pair.length===2&&pair[0].boundaries&&JSON.stringify(pair[0].boundaries)!==JSON.stringify(pair[1].boundaries))throw Error('Boundary State, Counter, Props or conditions differ');
 if(pair[0].medical){
  for(const r of pair){
   if(!r.medical.gates||!Object.values(r.medical.gates).every(Boolean)||r.medical.errors.length)throw Error('Door/medical gates failed: '+JSON.stringify(r.medical));
  }
  if(pair.length===2&&JSON.stringify(pair[0].medical)!==JSON.stringify(pair[1].medical))throw Error('Door/medical selected results differed across builds');
 }
 if(pair.length===2&&pair[0].combat){
  const [a,b]=pair.map(r=>r.combat);
  if(a.inputStateSha!==b.inputStateSha||a.inputUniformSha!==b.inputUniformSha)throw Error('Unmatched Buddy fixture inputs');
  for(const [k,row] of Object.entries(a.rows)){
   if(row.stateSha!==b.rows[k].stateSha||row.counterSha!==b.rows[k].counterSha)throw Error('Buddy fixture output drift: '+k);
  }
 }
}finally{server.close();}
