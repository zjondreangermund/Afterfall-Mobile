import * as T from 'three';
// Bind the supplied static A-pose to a small procedural skeleton. Shared geometry
// remains immutable; each actor owns its skeleton and pose.
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
function aim(b,child,target){const p=b.getWorldPosition(V()),from=child.getWorldPosition(V()).sub(p),to=target.clone().sub(p);if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;const q=Q().setFromUnitVectors(from.normalize(),to.normalize()).multiply(b.getWorldQuaternion(Q()));b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateWorldMatrix(true,true);}
function solve(a,b,c,target,pole){const p=a.getWorldPosition(V()),m=b.getWorldPosition(V()),e=c.getWorldPosition(V()),l1=p.distanceTo(m),l2=m.distanceTo(e),dir=target.clone().sub(p),d=T.MathUtils.clamp(dir.length(),Math.abs(l1-l2)+.001,l1+l2-.001);dir.normalize();const bend=pole.clone().sub(p).addScaledVector(dir,-pole.clone().sub(p).dot(dir)).normalize(),along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));aim(a,b,p.clone().addScaledVector(dir,along).addScaledVector(bend,h));aim(b,c,p.clone().addScaledVector(dir,d));}
export function characterSource(root){
 root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root),d=b.getSize(V()),c=b.getCenter(V()),scale=1.85/d.y;let mesh;root.traverse(o=>{if(o.isMesh)mesh=o;});
 const geometry=mesh.geometry.clone();
 // Quantized GLB accessors need floating-point storage before baking matrices.
 for(const name of ['position','normal']){const a=geometry.attributes[name],data=[];for(let i=0;i<a.count;i++)data.push(a.getX(i),a.getY(i),a.getZ(i));geometry.setAttribute(name,new T.Float32BufferAttribute(data,3));}
 geometry.applyMatrix4(mesh.matrixWorld);geometry.translate(-c.x,-b.min.y,-c.z);geometry.scale(scale,scale,scale);return {geometry,material:mesh.material};
}
export function makeMeshyActor(source,weapon){
 const actor=new T.Group(),g=source.rigGeometry||source.geometry.clone(),bones=[],segments=[];
 function bone(name,pos,parent=null){const b=new T.Bone();b.name=name;const wp=V(...pos);b.position.copy(wp);if(parent)b.position.sub(parent.userData.rest);b.userData.rest=wp;b.userData.index=bones.length;bones.push(b);(parent||actor).add(b);return b;}
 const pelvis=bone('pelvis',[0,.88,0]),spine=bone('spine',[0,1.27,0],pelvis),neck=bone('neck',[0,1.60,0],spine),head=bone('head',[0,1.72,0],neck);
 const sides=[-1,1].map(s=>{const hip=bone('hip'+s,[s*.145,.88,0],pelvis),knee=bone('knee'+s,[s*.165,.47,0],hip),foot=bone('foot'+s,[s*.18,.09,.025],knee),toe=bone('toe'+s,[s*.18,.07,.15],foot),arm=bone('arm'+s,[s*.26,1.46,0],spine),elbow=bone('elbow'+s,[s*.39,1.18,0],arm),hand=bone('hand'+s,[s*.47,.98,.015],elbow);return {s,hip,knee,foot,toe,arm,elbow,hand};});
 function seg(b,c){segments.push({b,c,a:b.userData.rest,z:c.userData.rest});}
 seg(pelvis,spine);seg(spine,neck);seg(neck,head);segments.push({b:head,a:V(0,1.68,0),z:V(0,1.83,0)});for(const s of sides){seg(s.hip,s.knee);seg(s.knee,s.foot);seg(s.foot,s.toe);seg(s.arm,s.elbow);seg(s.elbow,s.hand);segments.push({b:s.hand,a:s.hand.userData.rest,z:s.hand.userData.rest.clone().add(V(s.s*.02,-.10,.012))});}
 if(!source.rigGeometry){
 const p=g.attributes.position,indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4),point=V(),d=V(),proj=V();
 for(let i=0;i<p.count;i++){
  point.fromBufferAttribute(p,i);const choices=segments;
  const near=choices.map(seg=>{d.copy(seg.z).sub(seg.a);const t=T.MathUtils.clamp(point.clone().sub(seg.a).dot(d)/d.lengthSq(),0,1);proj.copy(seg.a).addScaledVector(d,t);const armBone=/arm|elbow|hand/.test(seg.b.name),bodyPrior=(1-T.MathUtils.smoothstep(Math.abs(point.x),.24,.37))*(1-T.MathUtils.smoothstep(point.z,-.10,.02))*T.MathUtils.smoothstep(point.y,.90,1.0);return {id:seg.b.userData.index,dist:point.distanceToSquared(proj)+(armBone?bodyPrior*.12:0)};}).sort((a,b)=>a.dist-b.dist).slice(0,3);let sum=0;for(const n of near){n.w=Math.exp(-(n.dist-near[0].dist)*130);sum+=n.w;}near.forEach((n,k)=>{indices[i*4+k]=n.id;weights[i*4+k]=n.w/sum;});
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));source.rigGeometry=g;
 }
 const mesh=new T.SkinnedMesh(g,source.material);mesh.castShadow=false;mesh.receiveShadow=true;actor.add(mesh);actor.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;
 const rest=bones.map(b=>b.quaternion.clone()),gun=new T.Group();actor.add(gun);let current=null;
 function setWeapon(w){gun.clear();current=w;if(w)gun.add(w.clone(true));const flare=new T.Mesh(new T.SphereGeometry(.035,6,4),new T.MeshBasicMaterial({color:0xffcb70}));flare.position.set(0,.035,w?.userData.id==='9mm-pistol'?.14:.45);flare.scale.set(.6,.6,2);gun.add(flare);gun.userData.flare=flare;}
 setWeapon(weapon);let speed=0,aimAmount=0,aimHold=0,lastYaw=0,turnTravel=0,lastTravel=0;const direction=V(0,0,1),restFeet=sides.map(s=>s.foot.userData.rest.clone()),anchors=[null,null],swinging=[false,false],starts=[null,null];
 return {actor,setWeapon,gun,bones,sides,update(state,dt){
 dt=Math.min(.05,Math.max(0,dt));for(let i=0;i<bones.length;i++)bones[i].quaternion.copy(rest[i]);
 const turn=Math.abs(Math.atan2(Math.sin((state.yaw||0)-lastYaw),Math.cos((state.yaw||0)-lastYaw)));lastYaw=state.yaw||0;if(turn<.5)turnTravel+=turn*.22;
 const walking=!!state.walking||turn>.025;speed=T.MathUtils.damp(speed,walking?1:0,12,dt);const dx=state.strafe||0,dz=state.forward||0;if(Math.hypot(dx,dz)>.05)direction.set(dx,0,dz).normalize();
 const travel=(state.travel||0)+turnTravel,phase=travel/(state.sprinting?1.12:.75),crouch=state.crouching?.20:0;
 pelvis.position.y=.88-crouch-Math.cos(phase*Math.PI*4)*.012*speed;spine.rotation.x=state.sprinting&&state.walking?.10:0;head.rotation.x=-(state.pitch||0)*.35;actor.updateMatrixWorld(true);
 const actorQ=actor.getWorldQuaternion(Q()),local=p=>actor.localToWorld(p);
 sides.forEach((s,i)=>{
  const restFoot=restFeet[i].clone(),cycle=((phase+i*.5)%1+1)%1,swing=walking&&cycle>.58;
  if(!anchors[i]||anchors[i].distanceTo(local(restFoot.clone()))>.8||travel<lastTravel){anchors[i]=local(restFoot.clone());anchors[i].y=.055;swinging[i]=false;}
  let target=anchors[i].clone();
  if(swing){if(!swinging[i])starts[i]=target.clone();const t=(cycle-.58)/.42,next=restFoot.addScaledVector(direction,state.sprinting?.34:.22);target=starts[i].clone().lerp(local(next),t);target.y=.055+Math.sin(t*Math.PI)*(state.sprinting?.19:.13);anchors[i]=target.clone();}
  else if(swinging[i])anchors[i].y=target.y=.055;
  swinging[i]=swing;solve(s.hip,s.knee,s.foot,target,local(V(s.s*.20,.44-crouch,.65)));
  const footQ=actorQ.clone().multiply(Q().setFromAxisAngle(V(1,0,0),swing?-.18*Math.sin((cycle-.58)/.42*Math.PI):0));s.foot.quaternion.copy(s.foot.parent.getWorldQuaternion(Q()).invert().multiply(footQ));s.foot.updateWorldMatrix(true,true);
 });lastTravel=travel;
 if(state.firing||state.flash>0)aimHold=.42;else aimHold=Math.max(0,aimHold-dt);aimAmount=T.MathUtils.damp(aimAmount,state.aiming||aimHold>0?1:0,15,dt);
 const reload=state.reload?Math.sin(Math.PI*T.MathUtils.clamp(1-state.reload/1.35,0,1)):0;
 gun.position.set(-.12,1.20+aimAmount*.28-crouch-reload*.14,.24+aimAmount*.04);gun.rotation.set(.38*(1-aimAmount)-(state.pitch||0)*aimAmount-(state.flash?.06:0)+reload*.30,0,-reload*.45);
 if(state.aimTarget&&aimAmount>.01){const target=actor.worldToLocal(V(...state.aimTarget)).sub(gun.position).normalize(),q=Q().setFromUnitVectors(V(0,0,1),target);gun.quaternion.slerp(q,aimAmount*(1-reload));}
 gun.updateWorldMatrix(true,true);const gq=gun.getWorldQuaternion(Q());
 sides.forEach(s=>{const pistol=current?.userData.id==='9mm-pistol',wrist=gun.localToWorld(s.s===-1?V(-.012,-.055,-.11):V(.07,-.04,pistol?-.09:-.035+aimAmount*.11));solve(s.arm,s.elbow,s.hand,wrist,local(V(s.s*.53,1.08-crouch,.10)));s.hand.quaternion.copy(s.hand.parent.getWorldQuaternion(Q()).invert().multiply(gq));s.hand.updateWorldMatrix(true,true);});
 gun.userData.flare.visible=!!state.flash;
 }};
}
