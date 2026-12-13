(function(root){
 function create(blocks,limit=45){
  const size=4,cells=new Map(),key=(x,z)=>x+','+z;
  blocks.forEach((b,id)=>{for(let x=Math.floor((b.x-b.sx/2)/size);x<=Math.floor((b.x+b.sx/2)/size);x++)for(let z=Math.floor((b.z-b.sz/2)/size);z<=Math.floor((b.z+b.sz/2)/size);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(id);}});
  function candidates(x0,z0,x1,z1){const ids=new Set();for(let x=Math.floor(Math.min(x0,x1)/size);x<=Math.floor(Math.max(x0,x1)/size);x++)for(let z=Math.floor(Math.min(z0,z1)/size);z<=Math.floor(Math.max(z0,z1)/size);z++)for(const id of cells.get(key(x,z))||[])ids.add(id);return ids;}
  function blocked(x,z,r=.35){if(Math.abs(x)>limit-r||Math.abs(z)>limit-r)return true;for(const id of candidates(x-r,z-r,x+r,z+r)){const b=blocks[id];if(Math.abs(x-b.x)<b.sx/2+r&&Math.abs(z-b.z)<b.sz/2+r)return true;}return false;}
  function clearLine(x,z,tx,tz){const dx=tx-x,dz=tz-z;for(const id of candidates(x,z,tx,tz)){const b=blocks[id];let lo=0,hi=1;for(const [p,d,c,h] of [[x,dx,b.x,b.sx/2+.02],[z,dz,b.z,b.sz/2+.02]]){if(Math.abs(d)<1e-8){if(Math.abs(p-c)>=h){lo=2;break;}}else{let a=(c-h-p)/d,v=(c+h-p)/d;if(a>v)[a,v]=[v,a];lo=Math.max(lo,a);hi=Math.min(hi,v);}}if(lo<=hi&&hi>.001&&lo<.999)return false;}return true;}
  return {blocked,clearLine};
 }
 root.AFSpatial={create};
})(typeof window==='undefined'?globalThis:window);
