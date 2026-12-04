import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const repo=process.argv[2],out=process.argv[3];
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const candidate=fs.readFileSync(path.join(repo,'index.html'));
const baseline=execFileSync('git',['show','ad92e97:index.html'],{cwd:repo,maxBuffer:8e6});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pendingNet=0, peakNet=0;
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
 const profile=path.join(out,label),sha=createHash('sha256').update(variant==='base'?baseline:candidate).digest('hex');
 try{
 chromeProc=spawn(chrome,['--headless=new','--mute-audio','--enable-unsafe-webgpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--window-size=1280,720','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
 const until=Date.now()+15000,portfile=path.join(profile,'DevToolsActivePort');while(!fs.existsSync(portfile)&&Date.now()<until)await sleep(100);
 const port=fs.readFileSync(portfile,'utf8').split(/\r?\n/)[0],cdp='http://127.0.0.1:'+port;
 const version=await (await fetch(cdp+'/json/version')).json(),targets=await (await fetch(cdp+'/json/list')).json();
 browser=await connect(version.webSocketDebuggerUrl);page=await connect(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
 const P=page.call;
 const evaljs=async expression=>{const x=await P('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},20000);if(x.exceptionDetails)throw Error(JSON.stringify(x.exceptionDetails));return x.result.value;};
 await P('Runtime.enable');await P('Network.enable');await P('Network.setCacheDisabled',{cacheDisabled:true});await P('Page.enable');
 await P('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await P('Page.addScriptToEvaluateOnNewDocument',{source:`
   window.testQA={n:0,peak:0,starts:0,ends:0,first:null,last:null,gaps:[],peakVoice:0,voicesLoading:0};
   // No Parsec audio even if the operating system speech path bypasses Chrome tab mute.
   window.fixtureSpeech={speaking:false,pending:false,starts:0,cancels:0,getVoices(){return[]},speak(){this.speaking=true;this.starts++},cancel(){this.speaking=this.pending=false;this.cancels++}};Object.defineProperty(window,"speechSynthesis",{value:fixtureSpeech});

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
 const url='http://127.0.0.1:'+server.address().port+'/'+variant+'.html?seed=73129&diagnostics=1';
 const nav=Date.now();await P('Page.navigate',{url});let ready;
 const waitUntil=Date.now()+120000;
 while(Date.now()<waitUntil){ready=await evaljs(`({ready:!!window.__TINY_READY__,ms:performance.now(),label:document.querySelector('#boot-status93')?.textContent,hidden:document.querySelector('#boot')?.hidden})`);if(ready.ready)break;await sleep(75);}
 if(!ready.ready)throw Error('boot timeout '+JSON.stringify(ready));
 const titleMs=Date.now()-nav;
 const actual=await evaljs(`(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(location.href)).arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join(''))()`);if(actual!==sha)throw Error('document SHA mismatch');
 async function pointer(x,y,action){await P('Input.dispatchMouseEvent',{type:action||'mouseMoved',x,y,button:action?'left':'none',buttons:action==='mousePressed'?1:0,clickCount:action?1:0});}
 async function key(code,down){await P('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',key:code.startsWith('Key')?code.at(-1).toLowerCase():code,code,windowsVirtualKeyCode:code==='Escape'?27:code.at(-1).charCodeAt(0)});}
 async function shot(name){const a=await P('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,label+'-'+name+'.png'),Buffer.from(a.data,'base64'));}
 await evaljs('testQA.gaps=[]; testQA.play=performance.now(); true;');await pointer(640,370,'mousePressed');await pointer(640,370,'mouseReleased');
 const initial=await evaljs('({p:Array.from(playerValues.slice(0,4)),audio:audio?.state})');
 const t0=Date.now();let log=[],seen=new Map(),mouseDown=false,reloads=0;
 async function sample(){return await evaljs(`({p:Array.from(playerValues.slice(0,4)),sim:playerValues[24],frame,kills:counters[0],alive:counters[7],shots:counters[41],spawned:counters[16],voice:voiceFiles70.buf.size,expected:voiceFiles70.ids?.size??0,debug:__tinyDebugView.getSnapshot(),errors:diagnostics.errors,stopped,fps,gpuMs,adapter:diagnostics.adapter, target:(()=>{let best=null;for(let i=0;i<Math.min(audioZData9.length/16,settings.zombies);i++){const o=i*16,z=audioZData9;if(z[o+3]<=0)continue;const d=Math.hypot(z[o]-playerValues[0],z[o+2]-playerValues[2]);const s=screenPoint(z[o],z[o+2],1.0);if(s[0]<45||s[0]>width-45||s[1]<45||s[1]>height-45||d<1)continue;if(!best||d<best.d)best={d,s};}return best;})()})`);}
 while(Date.now()-t0<playSecs*1000){
  const s=await sample();log.push(s);if(s.errors?.length||s.stopped)throw Error('game failed '+JSON.stringify(s));for(const e of s.debug.events)seen.set(JSON.stringify(e),e);
  const age=Date.now()-t0;
  if(playSecs>20){
   if(age>1400&&!mouseDown){await pointer(965,335,'mousePressed');mouseDown=true;}
   if(s.target?.s)await P('Input.dispatchMouseEvent',{type:'mouseMoved',x:s.target.s[0],y:s.target.s[1],button:'none',buttons:mouseDown?1:0});
   if(age>6500&&age<7800&&!s.mGo&&log.length&& !globalThis.moved){globalThis.moved=true;await key('KeyD',true);}
   if(age>8000&&globalThis.moved===true){globalThis.moved=false;await key('KeyD',false);}
   if(age>12000+reloads*4000&&reloads<7){reloads++;await key('KeyR',true);await key('KeyR',false);}
  }
  await sleep(280);
 }
 await shot('end');if(mouseDown)await pointer(965,335,'mouseReleased');

 const readyBank=await evaljs("({ids:[...voiceFiles70.ids],loaded:[...voiceFiles70.buf.keys()],early:['level_1_zombie_panic','reloading'].map(id=>[id,voiceFiles70.buf.has(id)])})");
 if(readyBank.ids.length!==108||readyBank.loaded.length!==108||!readyBank.early.every(x=>x[1]))throw Error('Voice bank incomplete '+JSON.stringify(readyBank));
 const tail=await evaljs("([...voiceFiles70.ids].slice(-12).sort((a,b)=>voiceFiles70.buf.get(b).duration-voiceFiles70.buf.get(a).duration)[0])");
 const muteBefore=await evaljs("(()=>{stopRecordedVoice117();fixtureSpeech.cancel();const clip=voiceFiles70.buf.get("+JSON.stringify(tail)+");startRecordedVoice117(clip);return {playing:voiceFiles70.src.buffer===clip,duration:clip.duration}})()");
 await key('KeyM',true);await key('KeyM',false);await sleep(120);
 const muteAfter=await evaljs("({muted:settings.muted,playing:!!voiceFiles70.src,speech:fixtureSpeech.speaking})");
 await key('KeyM',true);await key('KeyM',false);await sleep(180);
 const resume=await evaljs("({muted:settings.muted,playing:!!voiceFiles70.src,speech:fixtureSpeech.speaking})");
 const speechBefore=await evaljs("(()=>{stopRecordedVoice117();fixtureSpeech.cancel();announce65('Silent fallback fixture',true);return {speaking:fixtureSpeech.speaking,cancels:fixtureSpeech.cancels}})()");
 await key('Escape',true);await key('Escape',false);await sleep(200);
 const speechAfter=await evaljs("({paused:settings.paused,speaking:fixtureSpeech.speaking,cancels:fixtureSpeech.cancels,errors:diagnostics.errors})");
 const lifecycle={loaded:readyBank.loaded.length,firstDecoded:readyBank.loaded.slice(0,4),lastDecoded:readyBank.loaded.slice(-4),tail,muteBefore,muteAfter,resume,speechBefore,speechAfter};
 if(!muteBefore.playing||!muteAfter.muted||muteAfter.playing||muteAfter.speech||resume.muted||resume.playing||resume.speech||!speechBefore.speaking||!speechAfter.paused||speechAfter.speaking||speechAfter.cancels!==speechBefore.cancels+1||speechAfter.errors.length)throw Error('Lifecycle '+JSON.stringify(lifecycle));
 const o=await evaljs(`({...testQA,gaps:testQA.gaps.slice(0,2500)})`);
 const q=(a,t)=>a.slice().sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*t)-1)]??null;
 const after=log.at(-1),summary={label,sha,query:new URL(url).search,chrome:version.Browser,titleMs,readyInPageMs:ready.ms,firstDecodeAfterPlayMs:o.first===null?null:o.first-o.play,lastDecodeAfterPlayMs:o.last===null?null:o.last-o.play,decoded:o.ends,decodePeak:o.peak,pendingFetchPeak:o.peakVoice,serverOggPeak:peakNet,frameGapP95:q(o.gaps,.95),frameGapMax:q(o.gaps,1),initial,after,voiceEvents:[...seen.values()],reloadInputs:reloads,issues:page.issues,lifecycle};
 fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify({summary,log},null,2)); const moved=Math.hypot(after.p[0]-initial.p[0],after.p[2]-initial.p[2]); if(o.peak>4||o.peakVoice>4||after.voice!==108||after.expected!==108||after.shots<30||after.kills<1||moved<0.5||page.issues.length)throw Error(JSON.stringify({moved,after,peak:o.peak,voice:o.peakVoice,issues:page.issues})); console.log(JSON.stringify({moved,shots:after.shots,kills:after.kills,sim:after.sim,peaks:[o.peak,o.peakVoice],lifecycle,errors:page.issues.length,sha}));
 }finally{
 if(browser){try{await browser.call('Browser.close',{},2500);}catch{}browser.close();}
 page?.close();if(chromeProc&&!chromeProc.killed&&chromeProc.exitCode===null) chromeProc.kill();
 }
}
try{await run('voice-combined','candidate',32);}finally{server.close();}
