// Adapt only raster resolution. Meshes, textures, lights and gameplay are retained.
export function makeRenderQuality({mobile=false,dpr=1,mode='auto'}={}){
 let selected=['auto','quality','performance'].includes(mode)?mode:'auto',ratio,slow=0,fast=0,cooldown=2;
 const ceiling=()=>Math.min(dpr,selected==='quality'?(mobile?1.5:1.75):selected==='performance'?1:mobile?1.25:1.75),floor=()=>Math.min(dpr,selected==='performance'?.85:1);
 const reset=()=>{ratio=selected==='performance'?floor():ceiling();slow=fast=0;cooldown=2;};reset();
 return {get mode(){return selected;},get ratio(){return ratio;},setMode(value){selected=['auto','quality','performance'].includes(value)?value:'auto';reset();return ratio;},sample(ms){
  if(selected!=='auto'||!Number.isFinite(ms)||ms<1||ms>250)return false;
  const dt=ms/1000;cooldown=Math.max(0,cooldown-dt);if(cooldown)return false;
  slow=ms>42?slow+dt:Math.max(0,slow-dt*2);fast=ms<27?fast+dt:0;
  let next=ratio;if(slow>3)next=Math.max(floor(),ratio-.125);else if(fast>10)next=Math.min(ceiling(),ratio+.125);
  if(next===ratio)return false;ratio=next;slow=fast=0;cooldown=5;return true;
 }};
}
