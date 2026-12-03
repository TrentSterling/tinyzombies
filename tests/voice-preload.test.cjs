const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(process.env.TZ_VOICE_FIXTURE||require('node:path').join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function preloadVoices70('), end=html.indexOf('// Optional decoded callout only;',start);
const code=html.slice(start,end);
const music=html.slice(html.indexOf('function updateMusic67('),html.indexOf('function updateBombAudio('));
const turn=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({bank='chatterbox-matched',failIndex=false,failIds=[]}={}){
 const ids=['welcome','neighbors','boss','loot','effect','escape','reloading','level_1_zombie_panic','lost','rescue'];
 const pending=[],attempts=[],inDecode=[];
 let peak=0;
 const v={started:false,buf:new Map(),variants:new Map()};
 const c={voiceFiles70:v,voiceBank70:bank,readVoiceVariants101:()=>new Map(),
 fetch:async url=>{
   const [ , , requested, asset]=url.split('/');
   if(asset==='index.json')return {ok:!failIndex||requested==='voice',json:async()=>ids};
   if(asset==='variants101.json')return {ok:false};
   const id=asset.slice(0,-4);
   attempts.push([requested,id]);
   let resolve;
   const wait=new Promise(r=>{resolve=r});
   pending.push(()=>resolve({ok:requested==='voice'||!failIds.includes(id),arrayBuffer:async()=>id}));
   peak=Math.max(peak,pending.length+inDecode.length);
   return wait;
 },
 audio:{decodeAudioData(id){let resolve;const wait=new Promise(r=>{resolve=r});inDecode.push(()=>resolve({id}));peak=Math.max(peak,pending.length+inDecode.length);return wait;}}
 };
 vm.createContext(c);vm.runInContext(code,c);
 return {v,ids,pending,inDecode,attempts,peak:()=>peak,run:()=>vm.runInContext('preloadVoices70()',c),
  async drain(){for(let i=0;i<80&&v.buf.size<ids.length;i++){await turn();pending.shift()?.();await turn();inDecode.shift()?.();}await turn();}};
}
test('opening cues get four bounded fetch/decode slots and no duplicate preload',async()=>{
 const f=fixture();f.run();f.run();await turn();
 assert.deepEqual(f.attempts.map(x=>x[1]),['welcome','neighbors','level_1_zombie_panic','reloading']);
 assert.equal(f.pending.length,4);
 f.pending.shift()();await turn();assert.equal(f.inDecode.length,1);
 assert.equal(f.attempts.length,4,'waiting decode must still occupy its slot');
 await f.drain();assert.equal(f.peak(),4);assert.equal(f.v.buf.size,10);assert.equal(f.attempts.length,10);
});
test('missing clips and a missing selected bank still load through original voice bank',async()=>{
 const fallback=fixture({failIds:['reloading']});fallback.run();await fallback.drain();
 assert.deepEqual(fallback.attempts.filter(x=>x[1]==='reloading'),[['chatterbox-matched','reloading'],['voice','reloading']]);
 assert.equal(fallback.peak(),4);assert.equal(fallback.v.buf.size,10);
 const original=fixture({failIndex:true});original.run();await original.drain();
 assert.equal(original.v.buf.size,10);assert.ok(original.attempts.every(x=>x[0]==='voice'));
});
test('music first entry does not preload voices before audio is allowed',()=>{
 let enabled=false,preloads=0;
 const c={SANDBOX25:true,audio:{currentTime:0},audioMix9:{},
  music67:{on:false,bus:{gain:{cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){}}}},
  counters:[],playerValues:[],audioAllowed9:()=>enabled,preloadVoices70:()=>preloads++};
 vm.createContext(c);vm.runInContext(music,c);
 vm.runInContext('updateMusic67()',c);assert.equal(preloads,0);
 // Suppress music scheduling, leaving the real preloading branch in place.
 c.music67.on=true;c.music67.next=1;enabled=true;
 vm.runInContext('updateMusic67()',c);assert.equal(preloads,1);
});