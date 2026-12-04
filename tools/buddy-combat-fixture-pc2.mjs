export async function buddyCombat(shared){
 cancelAnimationFrame(frameCallback);
 await device.queue.onSubmittedWorkDone();
 if(!device.features.has('timestamp-query'))throw Error('GPU timestamp-query required');
 const sampleN=20,zCount=640;
 settings.started=true;
 settings.paused=false;
 settings.zombies=zCount;
 frame=123;time=100;
 updateUniforms(1/60);
 uniformData[44]=zCount;
 const input=shared??{state:Array.from(new Uint32Array(await readBuffer(S))),uniforms:Array.from(new Uint32Array(uniformData.buffer))};
 const stWords=new Uint32Array(input.state),uniformWords=new Uint32Array(input.uniforms);
 if(new Float32Array(uniformWords.buffer)[44]!==zCount)throw Error('incorrect live zombie count');
 device.queue.writeBuffer(U,0,uniformWords);
 const st0=new Float32Array(stWords.buffer),cc0=new Uint32Array(C.size/4);
 const z=new Float32Array(zCount*32);
 for(let i=0;i<zCount;i++){
  const rad=1.3+((i*71)%637)*8.6/637,theta=i*2.399963229728653;
  const px=rad*Math.cos(theta)+.02,pz=rad*Math.sin(theta)+.03;
  const off=i*32;z.set([px,0,pz,100],off);z[off+7]=1;
 }
 const origProps=new Float32Array(Props.size/4);
 const make=(size,usage)=>device.createBuffer({size,usage});
 const qs=device.createQuerySet({type:'timestamp',count:2});
 const query=make(16,GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC);
 const read=make(16,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ);
 device.queue.writeBuffer(Props,0,origProps);
 device.queue.writeBuffer(zA,0,z);
 device.queue.writeBuffer(zB,0,z);
 const clear=device.createCommandEncoder();
 clear.clearBuffer(O);device.queue.submit([clear.finish()]);
 const heads=new Uint32Array(zHeads.size/4);
 for(let i=0;i<zCount;i++){
  const cell=Math.floor(z[32*i]+96)+192*Math.floor(z[32*i+2]+96);
  heads[ZHEADS+i]=heads[cell];heads[cell]=i+1;heads[ZHEADS+MAX_Z+cell]++;
 }
 device.queue.writeBuffer(zHeads,0,heads);
 // Same input state per dispatch. The CPU builds identical ordered heads and links.
 const scenarios=[['dense-open',100],['dense-revive',0],['dense-heal',28]];
 const rows={};
 async function hash(b){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
 }
 for(const [label,hp] of scenarios){
  const st=st0.slice();
  st.set([0,0,0,hp],L7.pos);st.set([0,0,0,0],L7.goal);
  st[L7.aux]=100;st[L7.chooser]=0;st[L7.player7]=+!hp;st[L7.journey7]=1;st[L7.squad7+1]=-1;
  const pos=[[-.55,0,.25,100],[.46,0,.26,100],[.18,0,-.64,100]];
  st.set(pos[0],L7.buddy);st[L7.rescue+2]=1;
  for(let i=0;i<3;i++){
   const off=L7.team7+L7.buddyStride*i;
   st.set(pos[i],off);st[off+42]=1;st[off+19]=1;
   st[off+8]=0;st[off+11]=0;st[off+20]=-1;
  }
  const values=[];
  let control;
  for(let i=-2;i<sampleN;i++){
   device.queue.writeBuffer(S,0,st);
   device.queue.writeBuffer(C,0,cc0);
   const enc=device.createCommandEncoder();
   pass(enc,'buddy',bindings.buddy[zParity],1,{timestampWrites:{querySet:qs,beginningOfPassWriteIndex:0,endOfPassWriteIndex:1}});
   enc.resolveQuerySet(qs,0,2,query,0);enc.copyBufferToBuffer(query,0,read,0,16);device.queue.submit([enc.finish()]);
   await read.mapAsync(GPUMapMode.READ);const a=new BigUint64Array(read.getMappedRange());const ms=Number(a[1]-a[0])/1e6;read.unmap();
   if(i>=0)values.push(ms);
   if(i===0){
    const final=await readBuffer(S),c=await readBuffer(C),counters=new Uint32Array(c),after=new Float32Array(final);
    const bot=(id)=>{const off=L7.team7+id*L7.buddyStride;return Array.from(after.slice(off+8,off+12));};
    control={stateSha:await hash(final),counterSha:await hash(c),plans:counters[72],goapExpanded:counters[73],goals:[bot(0),bot(1),bot(2)]};
   }
  }
  const ordered=values.slice().sort((a,b)=>a-b);
  if(!control?.plans)throw Error('Buddy planner did not run '+label);
  rows[label]={...control,medianMs:(ordered[9]+ordered[10])/2,p95Ms:ordered[18],values};
 }
 return {input,rows,errors:diagnostics.errors,zCount,sampleN,inputStateSha:await hash(stWords.buffer),inputUniformSha:await hash(uniformWords.buffer)};
}
