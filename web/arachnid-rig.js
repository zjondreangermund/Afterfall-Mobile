import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
function aim(b,child,target){const p=b.getWorldPosition(V()),a=child.getWorldPosition(V()).sub(p),d=target.clone().sub(p);if(a.lengthSq()<1e-8||d.lengthSq()<1e-8)return;const q=Q().setFromUnitVectors(a.normalize(),d.normalize()).multiply(b.getWorldQuaternion(Q()));b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateWorldMatrix(true,true);}
function solve(a,b,c,target,pole){const p=a.getWorldPosition(V()),m=b.getWorldPosition(V()),e=c.getWorldPosition(V()),l1=p.distanceTo(m),l2=m.distanceTo(e),dir=target.clone().sub(p),d=T.MathUtils.clamp(dir.length(),Math.abs(l1-l2)+.001,l1+l2-.001);dir.normalize();const bend=pole.clone().sub(p);bend.addScaledVector(dir,-bend.dot(dir)).normalize();const along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));aim(a,b,p.clone().addScaledVector(dir,along).addScaledVector(bend,h));aim(b,c,p.clone().addScaledVector(dir,d));}
export function arachnidSource(root){
 root.rotation.y=Math.PI;root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root),c=b.getCenter(V()),size=b.getSize(V()),s=1.9/Math.max(size.x,size.z);let m;root.traverse(o=>{if(o.isMesh)m=o;});const geometry=m.geometry.clone();
 for(const name of ['position','normal']){const a=geometry.attributes[name],arr=[];for(let i=0;i<a.count;i++)arr.push(a.getX(i),a.getY(i),a.getZ(i));geometry.setAttribute(name,new T.Float32BufferAttribute(arr,3));}
 geometry.applyMatrix4(m.matrixWorld);geometry.translate(-c.x,-b.min.y,-c.z);geometry.scale(s,s,s);return {geometry,material:m.material};
}
export function makeArachnid(source){
 const actor=new T.Group(),bones=[],legs=[];
 function bone(name,p,parent=null){const b=new T.Bone();b.name=name;b.userData.rest=V(...p);b.userData.index=bones.length;b.position.copy(b.userData.rest);if(parent)b.position.sub(parent.userData.rest);bones.push(b);(parent||actor).add(b);return b;}
 const body=bone('thorax',[0,.51,0]);
 for(const side of [-1,1])for(let j=0;j<3;j++){
  const z=[.4,0,-.36][j],kz=[.66,-.04,-.66][j],fz=[.88,-.08,-.88][j];
  const hip=bone(`hip-${side}-${j}`,[side*.23,.49,z],body),knee=bone(`knee-${side}-${j}`,[side*[.60,.68,.58][j],[.72,.67,.65][j],kz],hip),foot=bone(`foot-${side}-${j}`,[side*[.69,.93,.67][j],.035,fz],knee);
  legs.push({side,j,hip,knee,foot,rest:foot.userData.rest.clone(),anchor:null,swingStart:null,swing:false,tripod:(j%2+(side===1?1:0))%2});
 }
 const geo=source.geometry.clone(),p=geo.attributes.position,idx=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4),point=V(),delta=V(),projection=V();
 const segments=legs.flatMap(l=>[{l,b:l.hip,a:l.hip.userData.rest,z:l.knee.userData.rest},{l,b:l.knee,a:l.knee.userData.rest,z:l.foot.userData.rest}]);
 for(let i=0;i<p.count;i++){
  point.fromBufferAttribute(p,i);
  if(Math.abs(point.x)<.255&&Math.abs(point.z)<.60){idx[i*4]=0;weights[i*4]=1;continue;}
  const near=segments.map(s=>{delta.copy(s.z).sub(s.a);const t=T.MathUtils.clamp(projection.copy(point).sub(s.a).dot(delta)/delta.lengthSq(),0,1);projection.copy(s.a).addScaledVector(delta,t);return {s,dist:point.distanceToSquared(projection)};}).sort((a,b)=>a.dist-b.dist);
  const first=near[0],second=near.find(n=>n!==first&&n.s.l===first.s.l),blend=1/(1+Math.exp(-(second.dist-first.dist)*100));idx[i*4]=first.s.b.userData.index;weights[i*4]=blend;idx[i*4+1]=second.s.b.userData.index;weights[i*4+1]=1-blend;
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));const mesh=new T.SkinnedMesh(geo,source.material);mesh.castShadow=false;mesh.receiveShadow=true;actor.add(mesh);actor.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;
 const rest=bones.map(b=>b.quaternion.clone());let lastTravel=0;
 return {actor,legs,mesh,update(state={},dt=0){
  bones.forEach((b,i)=>b.quaternion.copy(rest[i]));const raise=state.bodyRaise||0;body.position.y=.51+raise*.25;body.rotation.x=state.state==='crouch'?.10:state.state==='jump'?-.12:0;actor.updateMatrixWorld(true);
  const walking=(state.walkSpeed||0)>.05,air=state.state==='jump',travel=state.travel||0,phase=travel/.58;
  for(const l of legs){
   const restFoot=actor.localToWorld(l.rest.clone()),cycle=((phase+l.tripod*.5)%1+1)%1,swing=walking&&cycle>.62;let target;
   if(air){const f=l.rest.clone();f.x*=.73;f.z*=.8;f.y=.32;target=actor.localToWorld(f);l.anchor=null;}
   else{
    if(!l.anchor||l.anchor.distanceTo(restFoot)>.85||travel<lastTravel){l.anchor=restFoot.clone();l.anchor.y=.035;l.swing=false;}
    if(swing){if(!l.swing)l.swingStart=l.anchor.clone();const t=(cycle-.62)/.38,next=l.rest.clone();next.z+=.20;target=l.swingStart.clone().lerp(actor.localToWorld(next),t);target.y=.035+Math.sin(t*Math.PI)*.16;l.anchor=target.clone();}
    else{if(l.swing)l.anchor.y=.035;target=l.anchor.clone();}l.swing=swing;
   }
   solve(l.hip,l.knee,l.foot,target,actor.localToWorld(V(l.side*1.3,1.15,[.7,-.05,-.7][l.j])));
  }
  lastTravel=travel;actor.updateMatrixWorld(true);
 }};
}
