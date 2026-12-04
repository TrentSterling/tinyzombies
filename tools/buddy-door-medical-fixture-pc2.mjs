export async function doorMedical(){
 cancelAnimationFrame(frameCallback);await device.queue.onSubmittedWorkDone();
 const door=world.doors7.find(d=>d.startDoor);
 if(!door||door.x!==-60.25||door.z!==52)throw Error('wrong authored Maple door '+JSON.stringify({door,start:world.start}));
 const word=Math.floor((door.x+96)*2)+384*Math.floor((door.z+96)*2);
 if(word!==113735)throw Error('wrong dynamic cell');
 const off=L7.team7, mx=door.x,mz=door.z, dt=1/30;
 settings.started=true;settings.paused=false;settings.zombies=0;
 const output={seed:runSeed,stage,door:{slot:door.index,x:mx,z:mz,word},scenarios:{}};
 async function gpu(b,o,n,type=Float32Array){return new type(await readBuffer(b,o*4,n*4));}
 async function read(){
  const s=await gpu(S,0,L7.player7+4), p=await gpu(Props,door.index*16,16), c=await gpu(C,74,3,Uint32Array);
  const [mask]=await gpu(O,DYNAMIC_OFFSET+word,1,Uint32Array);
  return {ticks:frame,hp:s[3],down:s[L7.player7],pos:[s[0],s[2]],mission:[s[L7.mission5+1],s[L7.mission5+2]],kit:s[off+19],botHP:s[off+3],bot:[s[off],s[off+2]],goal:s[off+8],action:s[off+9],progress:s[off+40],revives:c[0],heals:c[1],toggles:c[2],mask:mask&4095,closed:p[5],doorY:p[1]};
 }
 async function step(n,press=false){
  if(press)keys.add('KeyE');else keys.delete('KeyE');
  for(let i=0;i<n;i++){
   if(i%12===0)await device.queue.onSubmittedWorkDone();
   frame++;time+=dt;updateUniforms(dt);
   uniformData[44]=0;device.queue.writeBuffer(U,0,uniformData);
   const enc=device.createCommandEncoder();stampThisFrame=false;runSimulation(enc);device.queue.submit([enc.finish()]);
  }
  keys.delete('KeyE');
  return read();
 }
 async function setup(mode,forceInitialPlan=false){
  reset();await device.queue.onSubmittedWorkDone();frame=0;time=0;
  const s=await gpu(S,0,4096);
  s.set([mx-.53,0,mz,mode==='heal'?26:mode==='revive'?0:100],L7.pos);
  s.set([1,0,0,0],L7.look);
  s[L7.journey7]=0;s[L7.chooser]=0;s[L7.goal+3]=0;s[L7.squad7+1]=-1;s[L7.escape+1]=0;
  s[L7.player7]=mode==='revive'?40:0;s[L7.player7+1]=0;
  for(let i=0;i<3;i++){
   const o=off+i*128;
   s.set([i===0?mx+.53:mx-44,0,mz,i===0?100:0],o);
   s[o+8]=0;s[o+9]=0;s[o+11]=0;s[o+19]=i===0?1:0;s[o+20]=-1;s[o+21]=0;s[o+23]=100;s[o+40]=0;s[o+42]=i===0?1:0;s[o+61]=2;
   if(i>0)s[L13.botLife+i*4+1]=1;
  }
  s.set(s.slice(off,off+4),L7.buddy);s[L7.rescue]=2;s[L7.rescue+2]=1;
  if(forceInitialPlan){
   s[off+8]=mode==='revive'?2:3;s[off+9]=mode==='revive'?4:5;s[off+10]=-1;s[off+11]=2;
   const words=new Uint32Array(s.buffer);words[off+32]=mode==='revive'?4:5;words[off+33]=1;words[off+34]=0;
  }
  device.queue.writeBuffer(S,0,s);playerValues.set(s);
 }
 for(const mode of ['heal','revive']){
  await setup(mode,true);
  const baseline=await read(),blockedStart=await step(1),blockedEnd=await step(89);
  output.scenarios[mode+'Closed']={baseline,blockedStart,blockedEnd};
 }
 for(const mode of ['heal','revive']){
  await setup(mode==='heal'?'heal':'door',mode==='heal');
  const baseline=await read(),toggle=await step(1,true);
  if(mode==='revive'){
   const s=await gpu(S,0,4096);s[L7.pos+3]=0;s[L7.player7]=40;s[L7.player7+1]=0;
   device.queue.writeBuffer(S,0,s);playerValues.set(s);
  }
  const next=await step(1);let done;
  for(let n=0;n<12;n++){done=await step(12);if(done.revives||done.heals)break;}
  const settled=await step(12);
  output.scenarios[mode+'Open']={baseline,toggle,next,done,settled};
 }
 const q=output.scenarios;
 const closed=(a)=>(a.mask&255)===255&&a.closed===1&&a.toggles===0;
 const opened=(a)=>(a.mask&255)===0&&(a.mask&3584)===3584&&a.closed===0&&a.toggles===1;
 const gates={
  closedHeal:closed(q.healClosed.blockedEnd)&&q.healClosed.blockedEnd.hp===26&&q.healClosed.blockedEnd.kit===1&&q.healClosed.blockedStart.progress===0&&q.healClosed.blockedEnd.heals===0,
  closedRevive:closed(q.reviveClosed.blockedEnd)&&q.reviveClosed.blockedEnd.hp===0&&q.reviveClosed.blockedEnd.down>0&&q.reviveClosed.blockedStart.progress===0&&q.reviveClosed.blockedEnd.revives===0,
  realToggle:['healOpen','reviveOpen'].every(k=>closed(q[k].baseline)&&opened(q[k].toggle)&&q[k].toggle.mission[0]===8&&q[k].toggle.mission[1]===door.index),
  nextTickOnly:q.healOpen.toggle.progress===0&&q.healOpen.next.progress>0&&opened(q.healOpen.next),
  completedHeal:q.healOpen.done.hp===100&&q.healOpen.settled.heals===1&&q.healOpen.settled.kit===0&&q.healOpen.settled.revives===0,
  completedRevive:q.reviveOpen.done.hp===60&&q.reviveOpen.done.down===0&&q.reviveOpen.settled.revives===1&&q.reviveOpen.settled.heals===0&&q.reviveOpen.settled.kit===1,
 };
 return {...output,gates,errors:diagnostics.errors};
}
