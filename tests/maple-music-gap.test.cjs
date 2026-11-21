const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(process.env.TINY_TEST_HTML||require('node:path').join(__dirname,'../index.html'),'utf8');
const a=html.indexOf('const music67='),b=html.indexOf('function updateBombAudio(){',a);
assert.ok(a>=0&&b>a);
function fixture(arrangement){
 const starts=[],mix=[],alloc={osc:0,noise:0};let allowed=true,oldNow=0;
 function gain() {return {gain:{value:0,cancelScheduledValues(t){mix.push(['cancel',t]);},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v,t){mix.push([v,t]);this.value=v;},exponentialRampToValueAtTime(){}},connect(){}}}
 const audio={currentTime:0,sampleRate:400,createGain:gain,
  createOscillator(){alloc.osc++;return {frequency:{value:0,setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(){}},type:'sine',connect(){},start(t){starts.push({type:this.type,t,f:this.frequency.value});},stop(){}}},
  createBuffer(_channels,n){alloc.noise++;return {getChannelData:()=>new Float32Array(n)};},
  createBufferSource(){return {connect(){},start(t){starts.push({type:'noise',t});}};},createBiquadFilter(){return {frequency:{value:0},connect(){}};}
 };
 const counters=new Int32Array(110),playerValues=new Float32Array(32);
 const c=vm.createContext({audio,audioMix9:{},SANDBOX25:true,counters,playerValues,preloadVoices70(){},audioAllowed9:()=>allowed&&!c.paused&&!c.muted,paused:false,muted:false});
 function useArrangement(next){counters[101]=next===2?1:0;playerValues[24]=next===1?61:0;}
 useArrangement(arrangement);vm.runInContext(html.slice(a,b),c);
 const state=()=>vm.runInContext('({step:music67.step,next:music67.next,on:music67.on})',c);
 const update=(now)=>{assert.ok(now>=oldNow);oldNow=audio.currentTime=now;starts.length=0;alloc.osc=alloc.noise=0;vm.runInContext('updateMusic67()',c);assert.equal(starts.length,alloc.osc+alloc.noise);return [...starts];};
 return {state,update,useArrangement,c,mix,setAllowed:value=>allowed=value};
}
const bass=[0,0,3,0,5,3,0,-2,0,0,3,0,7,5,3,2],lead=[12,12,15,14,10,10,12,7],E2=82.41;
function notes(step,time,level){
 const i=step%16,f=E2*Math.pow(2,bass[i]/12);
 const result=[{type:'sawtooth',t:time,f},{type:'square',t:time,f:f*2},{type:'noise',t:time}];
 if(level>=1&&i%4===0)result.push({type:'sine',t:time,f:120});
 if(level>=1&&i%8===4)result.push({type:'noise',t:time});
 if(level===2&&i%2===0)result.push({type:'sine',t:time,f:E2*4*Math.pow(2,lead[(i/2)%8]/12)},{type:'sine',t:time,f:6});
 return result;
}
function near(a,b){assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);}
function equalNotes(x,y){
 assert.equal(x.length,y.length);x.forEach((n,i)=>{assert.equal(n.type,y[i].type);near(n.t,y[i].t);if(n.f!==undefined)near(n.f,y[i].f);});
}
for(const level of [0,1,2])test('steady 60Hz preserves two 16-eighth cycles, arrangement '+level,()=>{
 const f=fixture(level),all=[];for(let i=0;i<=480;i++)all.push(...f.update(i/60));
 let next=.05;const expected=[];for(let j=0;j<f.state().step;j++){expected.push(...notes(j,next,level));next+=30/(level===2?150:132);}
 assert.ok(f.state().step>=32);equalNotes(all,expected);near(f.state().next,next);
});
function compareGap(from,to,gap) {
 const f=fixture(from);for(let i=0;i<=60;i++)f.update(i/60);f.useArrangement(to);
 const now=1+gap,before=f.state(),eighth=30/(to===2?150:132),actual=f.update(now);
 assert.ok(actual.length>0);assert.ok(actual.every(n=>n.t>=now&&n.t<now+.25),'expired or too-far node');
 const expected=[];let step=before.step,next=before.next;while(next<now-1e-9){next+=eighth;step++;}
 // Repeated-addition noise can move a beat exactly at the lookahead edge by about 1e-13.
 const atEdge=Math.abs(next+eighth-(now+.25))<1e-8;
 while(next<now+.25-1e-9){expected.push(...notes(step,next,to));next+=eighth;step++;}
 if(atEdge&&actual.length>expected.length){expected.push(...notes(step,next,to));next+=eighth;step++;}
 equalNotes(actual,expected);assert.equal(f.state().step,step);near(f.state().next,next);
 return actual.length;
}
test('one and five second stalls build only future lookahead at all arrangement levels',()=>{
 for(const level of [0,1,2])for(const gap of [1,5])assert.ok(compareGap(level,level,gap)<=12);
});
test('long boss gap and a boss transition use current tempo and preserve score phase',()=>{
 assert.ok(compareGap(2,2,30)<=12);assert.ok(compareGap(0,2,5)<=12);
});
test('pause and mute fades still restart without replaying old notes',()=>{
 for(const flag of ['paused','muted']){
  const f=fixture(2);f.update(0);const before=f.state();f.c[flag]=true;assert.deepEqual(f.update(1),[]);assert.equal(f.state().on,false);assert.equal(f.state().step,before.step);
  f.c[flag]=false;const actual=f.update(6);equalNotes(actual,notes(before.step,6.05,2));assert.equal(f.state().on,true);
  assert.deepEqual(f.mix, [['cancel',0],[.5,.6],['cancel',1],[0,1.6],['cancel',6],[.5,6.6]]);
 }
});
test('an eighth at the same audio-clock time survives roundoff without scheduling in the past',()=>{
 const f=fixture(2);f.update(0);const before=f.state(),eighth=.2;
 const skipped=37,now=before.next+skipped*eighth+1e-12,actual=f.update(now);
 assert.ok(actual.every(n=>n.t>=now));equalNotes(actual,[...notes(before.step+skipped,now,2),...notes(before.step+skipped+1,now+eighth,2)]);
});
