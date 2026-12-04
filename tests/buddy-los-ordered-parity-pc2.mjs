import assert from 'node:assert/strict';
import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const clear=html.split('fn clearSegment7(')[1].split('fn threatNear7(')[0];
assert.match(clear,/if\(blockedLos7\(q,vec3f\(pad,\.06,pad\)\)\)\{return false;\}/);
const f=Math.fround;
const mult=(a,b)=>f(f(a)*f(b)),add=(a,b)=>f(f(a)+f(b)),sub=(a,b)=>f(f(a)-f(b));
const HAL=96,GRID=384,WG=768, max=(x,l,h)=>Math.max(l,Math.min(h,x));
function verify(p,h,seed){
 const result=(mode)=>{
  const seen=[];
  if([0,2].some(i=>add(Math.abs(p[i]),h[i])>f(HAL-.2)))return {blocked:true,seen};
  const query=(kind,x,y,z,mask)=>{
   seen.push([kind,x,y,z,mask]);
   // Test clear full visits, hits at various earlier offsets, and several individual bits.
   const word=((x*171+y*637+z*911+seed*103)>>>0)%19===0?1<<(((x+y+z+seed)>>>0)%12):0;
   return seed%5===0?false:!!(word&mask);
  };
  const scan=(kind,lo,hi,mask)=>{
   if(mode==='stock'){
    for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(let x=lo[0];x<=hi[0];x++){
     if(query(kind,x,y,z,mask))return true;
    }
   }else if(mode==='carry'){
    const width=hi[0]-lo[0]+1,height=hi[1]-lo[1]+1,depth=hi[2]-lo[2]+1;
    let [x,y,z]=lo;
    if(width>0&&height>0&&depth>0)for(let j=0;j<width*depth*height;j++){
     if(query(kind,x,y,z,mask))return true;
     if(++x>hi[0]){x=lo[0];if(++z>hi[2]){z=lo[2];++y;}}
    }
   }else{
    const width=hi[0]-lo[0]+1,height=hi[1]-lo[1]+1,depth=hi[2]-lo[2]+1;
    if(width>0&&height>0&&depth>0)for(let j=0;j<width*depth*height;j++){
     const x=lo[0]+j%width,z=lo[2]+Math.trunc(j/width)%depth,y=lo[1]+Math.trunc(j/(width*depth));
     if(query(kind,x,y,z,mask))return true;
    }
   }
   return false;
  };
  const min=p.map((v,i)=>sub(v,h[i])),mx=p.map((v,i)=>add(v,h[i]));
  if(min[1]<3&&mx[1]>=0){
   const low=max(Math.floor(mult(min[1],4)),0,11),high=max(Math.floor(mult(mx[1],4)),0,11);
   const mask=((1<<(high+1))-1)^((1<<low)-1);
   const col=v=>max(Math.floor(mult(add(v,HAL),2)),0,GRID-1);
   if(scan('dynamic',[col(min[0]),0,col(min[2])],[col(mx[0]),0,col(mx[2])],mask))return {blocked:true,seen};
  }
  const voxel=(v,i)=>Math.floor(mult(add(v,i===1?0:HAL),4));
  return {blocked:scan('static',min.map((v,i)=>Math.max(0,voxel(v,i))),mx.map((v,i)=>Math.min(i===1?11:WG-1,voxel(v,i))),4095),seen};
 };
 const stock=result('stock');
 for(const mode of ['linear','carry'])assert.deepEqual(result(mode),stock,JSON.stringify({mode,p,h,seed}));
}
let checked=0;
const above=[-0.00002,-0.0000002,0,0.0000002,0.00002], pads=[.01,.02,.025,.03,.035,.05,.25];
for(const x of [-96,-95.8,-95.5,-16.25,-.5,0,.25,95.5,95.8,96])
 for(const z of [-95.55,-.25,0,47.5,95.79])
  for(const y of [-.06,0,.19,.25,.5,2.75,2.94,3,3.06,4.5])
   for(const e of above)for(const h of pads){
    const p=[f(x+e),f(y+e),f(z-e)];verify(p,[f(h),f(.06),f(h)],checked++);
   }
let rng=20261204;
const rnd=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/2**32;};
for(let i=0;i<18000;i++){
 const x=(rnd()-.5)*198,z=(rnd()-.5)*198,y=rnd()*5-1;
 const eps=above[i%above.length],p=[x,y,z].map(v=>f(i%2===0?v:Math.round(v*4)/4+eps));
 const h=f(pads[i%pads.length]);verify(p,[h,f(.06),h],checked++);
}
console.log(checked+' ordered grid/edge cases passed (dynamic mask, static cell, hits and empty ranges)');
