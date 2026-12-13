import * as T from 'three';
import {makeVisibility,instanceEntries,compactInstances} from './scenery-visibility.js?v=10';
export function buildJungle(scene,J,templates={}){
 let seed=41231;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const group=new T.Group();scene.add(group);
 const trail=z=>3.2*Math.sin((z+4)*.095)+1.2*Math.sin(z*.21);
 function tex(kind){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),im=ctx.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,n=(rnd()-.5)*37+Math.sin(x*.13+Math.sin(y*.09)*2)*13+Math.sin(y*.21+x*.06)*8;const base=kind==='dirt'?[105,83,57]:kind==='bark'?[87,70,48]:kind==='rock'?[125,129,113]:kind==='wall'?[121,133,117]:[68,82,43];const stripe=kind==='bark'?Math.sin(x*.4+Math.sin(y*.04))*17:0;for(let k=0;k<3;k++)im.data[i+k]=base[k]+n+stripe;im.data[i+3]=255;}ctx.putImageData(im,0,0);for(let i=0;i<950;i++){const x=rnd()*256,y=rnd()*256;ctx.fillStyle=kind==='ground'?(rnd()<.5?'#263a224f':'#a58d4a50'):'#29291e24';ctx.beginPath();ctx.ellipse(x,y,1+rnd()*6,.4+rnd()*2,rnd()*6.28,0,6.28);ctx.fill();}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
 const mat=(color,map=null,roughness=.96)=>new T.MeshStandardMaterial({color,map,roughness});
 const groundTex=tex('ground');groundTex.repeat.set(22,22);const ground=new T.Mesh(new T.PlaneGeometry(130,130),mat(0xffffff,groundTex));ground.rotation.x=-Math.PI/2;ground.position.y=-.035;ground.receiveShadow=true;group.add(ground);
 const dirt=tex('dirt');dirt.repeat.set(2,1);const pathP=[],pathUV=[],pathI=[];
 for(let i=0;i<=94;i++){const z=-47+i,x=trail(z),w=2.0+Math.sin(z*.44)*.38;pathP.push(x-w,.005,z,x+w,.005,z);pathUV.push(0,i/4,1,i/4);if(i<94){let a=i*2;pathI.push(a,a+2,a+1,a+1,a+2,a+3);}}
 const pathG=new T.BufferGeometry();pathG.setAttribute('position',new T.Float32BufferAttribute(pathP,3));pathG.setAttribute('uv',new T.Float32BufferAttribute(pathUV,2));pathG.setIndex(pathI);pathG.computeVertexNormals();const pathMat=mat(0xc0b29b,dirt);pathMat.side=T.DoubleSide;const pathMesh=new T.Mesh(pathG,pathMat);pathMesh.receiveShadow=true;group.add(pathMesh);
 const bark=mat(0xffffff,tex('bark')),stone=mat(0xffffff,tex('rock')),wallMat=mat(0xffffff,tex('wall')),metal=mat(0x414c43),moss=mat(0x40582e),wood=mat(0x58422c);
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.65,1,1,9),sphere=new T.IcosahedronGeometry(1,1),rockG=new T.IcosahedronGeometry(1,2);
 const rp=rockG.attributes.position;for(let i=0;i<rp.count;i++){let x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i);let d=1+.12*Math.sin(x*12+z*5)*Math.cos(y*11)+.07*Math.sin(z*17+y*8);rp.setXYZ(i,x*d,y*d,z*d);}rockG.computeVertexNormals();
 const obj=new T.Object3D(),matrix=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);const batches=new Map();
 function place(name,g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,color=null){if(!batches.has(name))batches.set(name,{g,m,items:[]});obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(sx,sy,sz);obj.updateMatrix();batches.get(name).items.push({matrix:obj.matrix.clone(),color});}
 function branch(a,b,r){let A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);q.setFromUnitVectors(up,d.clone().normalize());obj.position.copy(A.add(B).multiplyScalar(.5));obj.quaternion.copy(q);obj.scale.set(r,d.length(),r);obj.updateMatrix();if(!batches.has('trunk'))batches.set('trunk',{g:cyl,m:bark,items:[]});batches.get('trunk').items.push({matrix:obj.matrix.clone()});}
 // Curved individual leaf surfaces; combined into one small frond mesh, then instanced.
 function frond(palm=false){const p=[],ids=[];function leaf(x,y,z,dx,dy,dz,width){const length=Math.hypot(dx,dz)||1,nx=-dz/length,nz=dx/length,base=p.length/3;p.push(x,y,z,x+dx*.48+nx*width,y+dy*.55+.055,z+dz*.48+nz*width,x+dx*.48,y+dy*.5+.1,z+dz*.48,x+dx*.48-nx*width,y+dy*.55+.055,z+dz*.48-nz*width,x+dx,y+dy,z+dz);ids.push(base,base+1,base+2,base,base+2,base+3,base+1,base+4,base+2,base+2,base+4,base+3);}
 const n=palm?13:8;for(let i=1;i<=n;i++){let t=i/(n+1),z=t*(palm?2.6:1.4),y=Math.sin(t*Math.PI*.87)*(palm?.8:.52)-t*(palm?.43:0);for(let s of [-1,1])leaf(0,y,z,s*Math.sin(t*Math.PI)*(.68+(palm?.16:0)),.08,.35,.07+(palm?.025:0));}leaf(0,0,0,0,.15,palm?2.65:1.55,.035);let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);g.computeVertexNormals();return g;}
 const frondG=frond(),palmG=frond(true),leafMat=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.82});const greens=[0x3e6c29,0x567c32,0x6a8740,0x234b27,0x759348],canopyMat=mat(0xffffff);
 const shadowC=document.createElement('canvas');shadowC.width=shadowC.height=64;const sc=shadowC.getContext('2d'),grad=sc.createRadialGradient(32,32,4,32,32,32);grad.addColorStop(0,'rgba(10,20,7,.52)');grad.addColorStop(.65,'rgba(10,20,7,.25)');grad.addColorStop(1,'rgba(10,20,7,0)');sc.fillStyle=grad;sc.fillRect(0,0,64,64);const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowC),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});const shadowG=new T.PlaneGeometry(1,1);
 function shadow(x,z,sx,sz){place('shade',shadowG,shadowMat,x,.023,z,sx,sz,1,-Math.PI/2);}
 const detailedTrees=[];
 for(const t of J.trees){if(t.type!=='palm'&&templates.mid){detailedTrees.push(t);continue;}const x=t.x,z=t.z,h=t.h,r=t.r,dx=Math.sin(t.angle)*h*.095,dz=Math.cos(t.angle)*h*.095,top=[x+dx,h,z+dz];branch([x,-.08,z],[x+dx*.4,h*.53,z+dz*.4],r);branch([x+dx*.4,h*.52,z+dz*.4],top,r*.65);shadow(x,z,h*.75,h*.7);for(let i=0;i<4;i++){const a=t.angle+i*1.57;branch([x+Math.sin(a)*r*2.3,.015,z+Math.cos(a)*r*2.3],[x,.65,z],r*.38);}
 if(t.type==='palm'){for(let i=0;i<10;i++)place('palm',palmG,leafMat,top[0],h,top[2],1.1,1,1.1,-.1+rnd()*.32,t.angle+i*6.28/10,0,greens[i%5]);}
 else{for(let i=0;i<6;i++){let a=t.angle+i*1.047,dist=1.3+rnd()*1.25,y=h*.80+rnd()*1.5,b=[top[0]+Math.cos(a)*dist,y,top[2]+Math.sin(a)*dist];branch([x+dx*.65,h*.65,z+dz*.65],b,r*.40);for(let j=0;j<3;j++)place('canopy',sphere,canopyMat,b[0]+(rnd()-.5)*1.8,y+rnd()*.8,b[2]+(rnd()-.5)*1.8,1.4+rnd()*.7,.65+rnd()*.55,1.3+rnd()*.8,0,rnd()*6.28,0,greens[Math.floor(rnd()*greens.length)]);for(let j=0;j<3;j++)place('fern',frondG,leafMat,b[0],y-.45,b[2],1.2,1,1.2,.25,a+j*2,0,greens[j%5]);}}
 }
 for(const r of J.rocks){place('rock',rockG,stone,r.x,r.h*.35,r.z,r.sx*.52,r.h*.64,r.sz*.52,0,r.angle,0);shadow(r.x,r.z,r.sx*1.5,r.sz*1.5);for(let j=0;j<3;j++)place('moss',sphere,moss,r.x+(rnd()-.5)*r.sx*.5,r.h*.57+rnd()*.14,r.z+(rnd()-.5)*r.sz*.5,.24+rnd()*.37,.06,.22+rnd()*.30,0,rnd()*6.28,0);}
 for(const f of J.plants){const n=f.type==='fern'?6:4;for(let i=0;i<n;i++)place('fern',frondG,leafMat,f.x,.06,f.z,f.s*.55,f.s*(f.type==='fern'?.58:.7),f.s*.55,.04,f.a+i*6.28/n,0,greens[(i+Math.floor(f.a))%5]);}
 for(let i=0;i<350;i++){let z=(rnd()-.5)*86,x=(rnd()-.5)*86;if(Math.abs(x-trail(z))<1.5)continue;let s=.04+rnd()*.14;place('rock',rockG,stone,x,s*.36,z,s*1.8,s*.5,s,0,rnd()*6.28,0);}
 // Two enterable research ruins, matching the shared collision layout.
 for(const w of J.walls){place('wall',box,wallMat,w.x,w.h/2,w.z,w.sx,w.h,w.sz);place('beam',box,metal,w.x,w.h+.055,w.z,w.sx+.05,.11,w.sz+.05);for(let i=0;i<5;i++){const t=(i-2)/5;let x=w.x+(w.sx>w.sz?t*w.sx:0),z=w.z+(w.sz>w.sx?t*w.sz:0);place('moss',sphere,moss,x,w.h*.72+rnd()*w.h*.25,z,.35,.12,.33,0,rnd()*6.28,0);}}
 for(let i=0;i<25;i++){const a=i*6.283/25,r=55+rnd()*11;place('cliff',rockG,stone,Math.cos(a)*r,2+rnd()*5,Math.sin(a)*r,6+rnd()*7,8+rnd()*9,6+rnd()*6,0,a,0);}
 // Northern extraction zone; physical pad is a ground decal, not an obstacle.
 const pad=new T.Mesh(new T.CircleGeometry(2.8,40),new T.MeshStandardMaterial({color:0x355d46,roughness:.9}));pad.rotation.x=-Math.PI/2;pad.position.set(J.exit.x,.035,J.exit.z);group.add(pad);
 const ring=new T.Mesh(new T.RingGeometry(2.42,2.65,48),new T.MeshBasicMaterial({color:0x7effa5,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(J.exit.x,.047,J.exit.z);group.add(ring);
 const beacon=new T.Mesh(new T.CylinderGeometry(.035,.13,5,12),new T.MeshBasicMaterial({color:0x69ff9c,transparent:true,opacity:.55,depthWrite:false}));beacon.position.set(J.exit.x,2.5,J.exit.z);group.add(beacon);
 for(let i=0;i<3;i++){const a=i*2.094;place('beam',box,metal,J.exit.x+Math.sin(a)*2.5,.43,J.exit.z+Math.cos(a)*2.5,.20,.86,.20);place('moss',sphere,moss,J.exit.x+Math.sin(a)*2.5,.88,J.exit.z+Math.cos(a)*2.5,.18,.1,.18);}
 for(const [name,b] of batches){const im=new T.InstancedMesh(b.g,b.m,b.items.length);b.items.forEach((v,i)=>{im.setMatrixAt(i,v.matrix);if(v.color!==null&&v.color!==undefined)im.setColorAt(i,new T.Color(v.color));});im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();im.castShadow=!['fern','shade','moss'].includes(name);im.receiveShadow=true;group.add(im);}
 const propBatches=group.children.filter(o=>o.isInstancedMesh).map(instanceEntries);
 const treeBatches=[];
 for(const [level,root] of Object.entries(templates)){
  root.updateMatrixWorld(true);root.traverse(part=>{if(!part.isMesh)return;const im=new T.InstancedMesh(part.geometry,part.material,detailedTrees.length);im.castShadow=level==='mid';im.receiveShadow=true;group.add(im);
   detailedTrees.forEach((t,i)=>{obj.position.set(t.x,-.05,t.z);obj.rotation.set(0,t.angle,0);const s=t.h/10;obj.scale.set(s*(.88+(i%3)*.06),s,s*(.88+(i%3)*.06));obj.updateMatrix();matrix.multiplyMatrices(obj.matrix,part.matrixWorld);im.setMatrixAt(i,matrix);});
   const record=instanceEntries(im);treeBatches.push({...record,level});if(level==='far'){im.count=0;im.visible=false;}});
 }
 const view=makeVisibility();let nearIds=new Set();
 return {update(time,camera){beacon.material.opacity=.43+.12*Math.sin(time*2.1);
  if(!camera||!view.refresh(camera,time))return;
  // Hysteresis keeps a tree in the same level while the camera hovers at 22 m.
  const nextNear=new Set();for(let i=0;i<detailedTrees.length;i++){const t=detailedTrees[i],d=Math.hypot(camera.position.x-t.x,camera.position.z-t.z);if(d<(nearIds.has(i)?24:21))nextNear.add(i);}nearIds=nextNear;
  for(const b of treeBatches)compactInstances(b,(e,i)=>view.frustum.intersectsSphere(e.sphere)&&(b.level==='mid'?nearIds.has(i):!nearIds.has(i)));
  for(const b of propBatches)compactInstances(b,e=>view.frustum.intersectsSphere(e.sphere));
 },diagnostics(){const tris=b=>(b.mesh.geometry.index?.count||b.mesh.geometry.attributes.position.count)/3;return {trees:detailedTrees.length,near:treeBatches.filter(b=>b.level==='mid').reduce((n,b)=>n+b.mesh.count,0),far:treeBatches.filter(b=>b.level==='far').reduce((n,b)=>n+b.mesh.count,0),treeTriangles:treeBatches.reduce((n,b)=>n+tris(b)*b.mesh.count,0),previousTreeTriangles:treeBatches.reduce((n,b)=>n+tris(b)*b.entries.length,0),propInstances:propBatches.reduce((n,b)=>n+b.mesh.count,0),previousPropInstances:propBatches.reduce((n,b)=>n+b.entries.length,0)};}};
}
