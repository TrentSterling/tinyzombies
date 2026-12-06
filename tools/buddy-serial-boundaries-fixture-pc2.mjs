export async function buddySerialBoundaries(shared){
 cancelAnimationFrame(frameCallback);
 await device.queue.onSubmittedWorkDone();
 const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
 settings.started=true;settings.paused=false;frame=123;time=100;updateUniforms(1/60);
 const input=shared??{state:Array.from(new Uint32Array(await readBuffer(S))),uniforms:Array.from(new Uint32Array(uniformData.buffer))};
 const state=new Float32Array(Uint32Array.from(input.state).buffer),u0=new Float32Array(Uint32Array.from(input.uniforms).buffer);
 const zero=new Uint32Array(C.size/4),props=new Float32Array(Props.size/4);
 // A known ammo cache with no visibility or reservation bits. Bot ID 0 discovers and claims it.
 props.set([4,0,0,7,0,0,0,0,0,0,0,0,0,0,0,0]);
 const inputPropsSha=await hash(props.buffer);
 const clear=device.createCommandEncoder();clear.clearBuffer(O);clear.clearBuffer(zA);clear.clearBuffer(zB);clear.clearBuffer(zHeads);device.queue.submit([clear.finish()]);
 const rows={};
 for(const mode of ['cache','zero-dt','complete','chooser','lab-down','active-again']){
  const st=state.slice(),u=u0.slice();u[32]=1/60;u[44]=0;u[60]=6;u[61]=0;u[65]=1;
  st.set([0,0,0,100],L7.pos);st.set([0,0,0,0],L7.goal);st[L7.aux]=100;st[L7.chooser]=0;st[L7.player7]=0;st[L7.journey7]=1;st[L7.squad7+1]=-1;
  st[L7.weapons+1]=0;st[L7.supplies+3]=0;st[L7.escape]=0;st[L7.mission5+3]=0;st[L7.orders]=0;
  const pos=[[-.55,0,.25,100],[.46,0,.26,100],[.18,0,-.64,100]];
  st.set(pos[0],L7.buddy);st[L7.rescue+2]=1;
  for(let i=0;i<3;i++){
   const off=L7.team7+i*L7.buddyStride;
   st.set(pos[i],off);st[off+42]=1;st[off+19]=1;st[off+8]=0;st[off+11]=0;st[off+20]=-1;
   st.set([20,0,0,0],L13.botMag+i*4);st.set([0,0,0,0],L13.botReserve+i*4);
   st.set([0,0,0,0],L13.botCommit+i*4);st[L13.botFuel+i]=0;
  }
  if(mode==='zero-dt')u[32]=0;
  if(mode==='complete')st[L7.goal+3]=1;
  if(mode==='chooser')st[L7.chooser]=1;
  if(mode==='lab-down'){u[61]=1;st[L7.player7]=10;}
  device.queue.writeBuffer(S,0,st);device.queue.writeBuffer(U,0,u);device.queue.writeBuffer(C,0,zero);device.queue.writeBuffer(Props,0,props);
  const enc=device.createCommandEncoder();pass(enc,'buddy',bindings.buddy[zParity],1);device.queue.submit([enc.finish()]);
  const [s,c,p]=await Promise.all([readBuffer(S),readBuffer(C),readBuffer(Props)]);
  const ps=new Float32Array(p),ss=new Float32Array(s),cc=new Uint32Array(c);
  const row={s:await hash(s),c:await hash(c),p:await hash(p),owner:ps[6],until:ps[7],seen:ps[9],plans:cc[72],outcome:ss[L7.goal+3],scratchClear:cc.slice(121,128).every(x=>x===0)};
  if(!row.scratchClear)throw Error('Scratch not reset in '+mode);
  if(mode==='cache'||mode==='active-again'){
   if(row.owner!==1||row.until!==105||row.plans!==3||(row.seen&2)===0||row.p===inputPropsSha)throw Error('No real ammo-cache claim: '+JSON.stringify(row));
  }else if(row.p!==inputPropsSha||row.plans!==0||row.outcome!==(mode==='complete'?1:mode==='lab-down'?2:0))throw Error('Early-out changed side effects: '+mode+' '+JSON.stringify(row));
  rows[mode]=row;
 }
 return {input,rows,errors:diagnostics.errors};
}
