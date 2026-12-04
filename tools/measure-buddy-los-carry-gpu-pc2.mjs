import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import http from 'node:http';

const repo = path.resolve(import.meta.dirname,'..');
const output = process.argv[2];
assert(output,'provide a new JSON output path');
const refs={stock:'b458085',linear:'c194ff8',carry:null};
const exact=Object.fromEntries(Object.entries(refs).map(([k,v])=>[k,v?execFileSync('git',['show',v+':index.html'],{cwd:repo,maxBuffer:8e6}).toString():fs.readFileSync(path.join(repo,'index.html'),'utf8')]));
const between=(s,a,b)=>{assert(s.includes(a)&&s.split(a)[1].includes(b),a);return s.split(a)[1].split(b)[0];};
const sourceSha256=Object.fromEntries(Object.entries(exact).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
const source=Object.fromEntries(Object.entries(exact).map(([k,v])=>[k,v.replaceAll('\r\n','\n')]));
const occ=between(source.stock,'const OCC_HELP=`','`;');
const helper={stock:'fn blocked('+between(source.stock,'fn blocked(','`;\n\nconst beginShader')};
for(const k of ['linear','carry']) helper[k]='fn blockedLos7('+between(source[k],'fn blockedLos7(','fn clearSegment7(');
const rays=Object.fromEntries(Object.entries(source).map(([k,v])=>[k,'fn clearSegment7('+between(v,'fn clearSegment7(','fn threatNear7(')]));
assert.equal(rays.stock.replace('if(blocked(','if(blockedLos7('),rays.carry);
assert.equal(rays.linear,rays.carry);
assert.equal(between(source.carry,'const OCC_HELP=`','`;'),occ);
const defs=source.stock.match(/const (?:HALF|WG|CG|OCC_BASE|PAGE_CELLS|DYNAMIC_GRID|DYNAMIC_OFFSET):[^;]+;/g);
for(const needle of ['const WG:i32','const DYNAMIC_GRID:i32','HALF:f32'])
 assert(defs.some(x=>x.includes(needle)),needle);
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tz-los-carry-qa-'));
const server=http.createServer((_,r)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end('<!doctype html><title>TZ GPU LOS isolated');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--enable-unsafe-webgpu','--no-first-run','--disable-background-networking','--disable-gpu-shader-disk-cache','--remote-debugging-port=0','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],{windowsHide:true,stdio:'ignore'});
let ws;
try{
 const file=path.join(profile,'DevToolsActivePort');
 for(let j=0;!fs.existsSync(file)&&j<150;j++)await new Promise(r=>setTimeout(r,100));
 const port=fs.readFileSync(file,'utf8').split(/\r?\n/)[0];
 const cdp='http://127.0.0.1:'+port;
 let page;
 for(let j=0;!page&&j<100;j++){page=(await(await fetch(cdp+'/json/list')).json()).find(x=>x.type==='page'&&x.url.startsWith('http://127.0.0.1:'));if(!page)await new Promise(r=>setTimeout(r,100));}
 ws=new WebSocket(page.webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let next=0;
 const call=(method,params)=>new Promise((r,j)=>{
  const id=++next;const t=setTimeout(()=>j(Error(method+' timeout')),120000);
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id!==id)return;clearTimeout(t);d.error?j(Error(JSON.stringify(d.error))):r(d.result);};
  ws.send(JSON.stringify({id,method,params}));
 });
 for(let j=0;j<40;j++){const r=await call('Runtime.evaluate',{expression:'Boolean(navigator.gpu)&&document.readyState===\'complete\'',returnByValue:true});if(r.result.value)break;await new Promise(r=>setTimeout(r,100));}
 const expression='('+fixture.toString()+')('+JSON.stringify({helper,rays,occ,defs})+')';
 const result=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
 if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));
 const version=await(await fetch(cdp+'/json/version')).json();
 const report={chrome:version.Browser,sourceSha256,...result.result.value};
 fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(report));
 assert(report.exactParity&&report.controlsPassed);
}finally{ws?.close();chrome.kill();server.close();}

async function fixture({helper,rays,occ,defs}){
 const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
 if(!adapter)throw Error('no WebGPU adapter');
 const timestamp=adapter.features.has('timestamp-query');
 if(!timestamp)throw Error('adapter lacks timestamp-query');
 const device=await adapter.requestDevice({requiredFeatures:['timestamp-query']});
 const info=adapter.info;
 const errors=[];
 device.addEventListener('uncapturederror',e=>errors.push(e.error.message));
 const WG=768,CG=48,BASE=2304,PAGE=3072,DG=384,DO=BASE+1152*PAGE+3*192*192;
 const constants='const HALF:f32=96.0;const WG:i32=768;const CG:i32=48;const OCC_BASE:u32=2304u;const PAGE_CELLS:u32=3072u;const DYNAMIC_GRID:i32=384;const DYNAMIC_OFFSET:u32='+DO+'u;';
 // Assert hardcoded production layout before generating occupancy data.
 for(const name of ['HALF','WG','CG','OCC_BASE','PAGE_CELLS','DYNAMIC_GRID','DYNAMIC_OFFSET'])if(!defs.some(s=>s.includes(name+':')))throw Error('missing production constant '+name);
 const storage=(size,usage=0)=>device.createBuffer({size,usage:GPUBufferUsage.STORAGE|usage});
 const make=(size,usage)=>device.createBuffer({size,usage});
 const occData=new Uint32Array(DO+DG*DG);
 let nextPage=0;
 function setVoxel(x,y,z,mat){
  const chunk=(x>>4)+CG*(z>>4);
  if(!occData[chunk])occData[chunk]=++nextPage;
  occData[BASE+(occData[chunk]-1)*PAGE+(x&15)+16*(z&15)+256*y]=mat;
 }
 const cv=x=>Math.floor((x+96)*4),dv=x=>Math.floor((x+96)*2);
 for(let y=0;y<8;y++)for(let z=-16;z<16;z++)setVoxel(cv(12.125),y,cv(12.125)+z,1+(z&3));
 occData[DO+dv(44.25)+DG*dv(44.25)]=4;
 for(let z=-16;z<16;z++)occData[DO+dv(44.25)+DG*(dv(44.25)+z)]=4;
 const cases=[];
 const put=(a,b,pad)=>cases.push(...a,pad,...b,0);
 put([11,.625,12.125],[13,.625,12.125],.025);
 put([43,.625,44.25],[45,.625,44.25],.025);
 put([43,1.125,44.25],[45,1.125,44.25],.025);
 put([11,2.625,12.125],[13,2.625,12.125],.025);
 put([95,1,55],[96.5,1,55],.05);
 put([0,-2,0],[30,-2,0],.025);
 put([12.125,.625,12.125],[12.135,.625,12.125],.025);
 let seed=20261204;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 const pads=[.01,.02,.025,.03,.035,.05,.25];
 while(cases.length/8<8192){
  const i=cases.length/8,w=i%5;
  const cx=[12.125,44.25,0,77,95.75][w],cz=[12.125,44.25,0,77,60][w];
  const y=[-.06,0,.19,.24,.25,.5,.625,.75,1.125,2.94,3,3.06][i%12]+(i%3-1)*.00002;
  const reach=2+rnd()*37, ang=rnd()*Math.PI*2;
  put([cx+Math.cos(ang)*reach,y,cz+Math.sin(ang)*reach],[cx-Math.cos(ang)*reach,y,cz-Math.sin(ang)*reach],pads[i%7]);
 }
 const n=cases.length/8;
 const O=storage(occData.byteLength,GPUBufferUsage.COPY_DST),Q=storage(cases.length*4,GPUBufferUsage.COPY_DST),R=storage(n*4,GPUBufferUsage.COPY_SRC);
 device.queue.writeBuffer(O,0,occData);device.queue.writeBuffer(Q,0,new Float32Array(cases));
 const groups=Object.create(null);
 for(const k of Object.keys(helper)){
  const code=constants+
   '@group(0) @binding(0) var<storage,read> O:array<u32>;@group(0) @binding(1) var<storage,read> Q:array<vec4f>;@group(0) @binding(2) var<storage,read_write> R:array<u32>;' +
   occ+helper[k]+rays[k]+'@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){let a=Q[id.x*2u];let b=Q[id.x*2u+1u];R[id.x]=select(0u,1u,clearSegment7(a.xyz,b.xyz,a.w));}';
  const module=device.createShaderModule({code});
  const diagnostics=(await module.getCompilationInfo()).messages;
  if(diagnostics.length)throw Error(JSON.stringify(diagnostics.map(x=>x.message)));
  const p=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}});
  groups[k]=[p,device.createBindGroup({layout:p.getBindGroupLayout(0),entries:[O,Q,R].map((buffer,binding)=>({binding,resource:{buffer}}))})];
 }
 const read=make(n*4,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ);
 const query=device.createQuerySet({type:'timestamp',count:2});
 const dest=make(16,GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC),clock=make(16,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ);
 async function run(k,copies,readResult=false){
  const [pipe,group]=groups[k];const enc=device.createCommandEncoder();
  const pass=enc.beginComputePass({timestampWrites:{querySet:query,beginningOfPassWriteIndex:0,endOfPassWriteIndex:1}});
  pass.setPipeline(pipe);pass.setBindGroup(0,group);
  for(let j=0;j<copies;j++)pass.dispatchWorkgroups(n/64);
  pass.end();enc.resolveQuerySet(query,0,2,dest,0);enc.copyBufferToBuffer(dest,0,clock,0,16);
  if(readResult)enc.copyBufferToBuffer(R,0,read,0,n*4);
  device.queue.submit([enc.finish()]);
  await clock.mapAsync(GPUMapMode.READ);
  const times=new BigUint64Array(clock.getMappedRange());
  const ms=Number(times[1]-times[0])/1e6;clock.unmap();
  let results;
  if(readResult){await read.mapAsync(GPUMapMode.READ);results=Array.from(new Uint32Array(read.getMappedRange()));read.unmap();}
  return {ms,results};
 }
 const matrix={};
 for(const k of Object.keys(groups))matrix[k]=(await run(k,1,true)).results;
 const expected=[0,0,1,1,0,1,1];
 const controlsPassed=expected.every((v,i)=>matrix.stock[i]===v);
 const exactParity=['linear','carry'].every(k=>matrix.stock.every((v,i)=>matrix[k][i]===v))&&!errors.length;
 const sample={stock:[],linear:[],carry:[]},orders=[['stock','linear','carry'],['linear','carry','stock'],['carry','stock','linear'],['carry','linear','stock'],['linear','stock','carry'],['stock','carry','linear']];
 for(const k of orders[0])await run(k,4);
 for(let j=0;j<18;j++)for(const k of orders[j%6])sample[k].push((await run(k,4)).ms);
 const summary=Object.fromEntries(Object.entries(sample).map(([k,a])=>{const s=[...a].sort((u,v)=>u-v);return [k,{medianMs:(s[8]+s[9])/2,p95Ms:s[17],samplesMs:a}];}));
 return {adapter:{vendor:info.vendor,architecture:info.architecture,device:info.device},n,dispatchesPerSample:4,exactParity,controlsPassed,controlsActual:matrix.stock.slice(0,expected.length),controlsExpected:expected,clearRays:matrix.stock.filter(Boolean).length,errors,summary};
}
