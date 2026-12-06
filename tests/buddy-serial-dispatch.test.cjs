const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const marker='function pass(enc,name,binding,count,extra={})';
const start=html.indexOf(marker);assert.ok(start>=0&&start===html.lastIndexOf(marker));
const source=html.slice(start,html.indexOf('\n',start));
const bindings={buddyBegin:'begin-state',buddyFinish:'finish-state'};
const compute={buddyBegin:'begin',buddy:'agent',buddyFinish:'finish',world:'world'};
const invoke=vm.runInNewContext('('+source+')',{bindings,compute});
function recorder(){
 const calls=[];
 const enc={beginComputePass(ops){calls.push(['pass',ops]);return {
  setPipeline(name){calls.push(['pipeline',name]);},
  setBindGroup(index,group){calls.push(['bindings',index,group]);},
  dispatchWorkgroups(n){calls.push(['dispatch',n]);},
  end(){calls.push(['end']);}
 };}};
 return {enc,calls};
}
test('Buddy encodes setup, three ordered agent dispatches and mirrors as one timed pass',()=>{
 const {enc,calls}=recorder(),stamp={querySet:{},beginningOfPassWriteIndex:2,endOfPassWriteIndex:3};
 invoke(enc,'buddy','agent-state-parity-B',1,{timestampWrites:stamp});
 assert.equal(calls[0][1].label,'buddy');assert.equal(calls[0][1].timestampWrites,stamp);
 assert.deepEqual(calls.slice(1),[
  ['pipeline','begin'],['bindings',0,'begin-state'],['dispatch',1],
  ['pipeline','agent'],['bindings',0,'agent-state-parity-B'],['dispatch',1],['dispatch',1],['dispatch',1],
  ['pipeline','finish'],['bindings',0,'finish-state'],['dispatch',1],['end'],
 ]);
});
test('Unrelated passes keep their original binding and minimum dispatch count',()=>{
 const {enc,calls}=recorder();invoke(enc,'world','world-state',0);
 assert.equal(calls[0][1].label,'world');
 assert.deepEqual(calls.slice(1),[['pipeline','world'],['bindings',0,'world-state'],['dispatch',1],['end']]);
});
