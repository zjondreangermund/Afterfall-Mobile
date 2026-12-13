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
 const actor=new T.Group(),g=source.geometry.clone(),bones=[],segments=[];
 function bone(name,pos,parent=null){const b=new T.Bone();b.name=name;const wp=V(...pos);b.position.copy(wp);if(parent)b.position.sub(parent.userData.rest);b.userData.rest=wp;b.userData.index=bones.length;bones.push(b);(parent||actor).add(b);return b;}
 const pelvis=bone('pelvis',[0,.88,0]),spine=bone('spine',[0,1.27,0],pelvis),neck=bone('neck',[0,1.60,0],spine),head=bone('head',[0,1.72,0],neck);
 const sides=[-1,1].map(s=>{const hip=bone('hip'+s,[s*.145,.88,0],pelvis),knee=bone('knee'+s,[s*.165,.47,0],hip),foot=bone('foot'+s,[s*.18,.09,.025],knee),toe=bone('toe'+s,[s*.18,.07,.15],foot),arm=bone('arm'+s,[s*.26,1.46,0],spine),elbow=bone('elbow'+s,[s*.39,1.18,0],arm),hand=bone('hand'+s,[s*.47,.98,.015],elbow);return {s,hip,knee,foot,toe,arm,elbow,hand};});
 function seg(b,c){segments.push({b,c,a:b.userData.rest,z:c.userData.rest});}
 seg(pelvis,spine);seg(spine,neck);seg(neck,head);segments.push({b:head,a:V(0,1.68,0),z:V(0,1.83,0)});for(const s of sides){seg(s.hip,s.knee);seg(s.knee,s.foot);seg(s.foot,s.toe);seg(s.arm,s.elbow);seg(s.elbow,s.hand);}
 const p=g.attributes.position,indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4),point=V(),d=V(),proj=V();
 for(let i=0;i<p.count;i++){point.fromBufferAttribute(p,i);const near=segments.map(seg=>{d.copy(seg.z).sub(seg.a);const t=T.MathUtils.clamp(point.clone().sub(seg.a).dot(d)/d.lengthSq(),0,1);proj.copy(seg.a).addScaledVector(d,t);return {id:seg.b.userData.index,dist:point.distanceToSquared(proj)};}).sort((a,b)=>a.dist-b.dist).slice(0,3);let sum=0;for(const n of near){n.w=Math.exp(-(n.dist-near[0].dist)*100);sum+=n.w;}near.forEach((n,k)=>{indices[i*4+k]=n.id;weights[i*4+k]=n.w/sum;});}
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));const mesh=new T.SkinnedMesh(g,source.material);mesh.castShadow=true;mesh.receiveShadow=true;actor.add(mesh);actor.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;
 const rest=bones.map(b=>b.quaternion.clone()),gun=new T.Group();actor.add(gun);let current=null;
 function setWeapon(w){gun.clear();current=w;if(w)gun.add(w.clone(true));const flare=new T.Mesh(new T.SphereGeometry(.035,6,4),new T.MeshBasicMaterial({color:0xffcb70}));flare.position.set(0,.035,w?.userData.id==='9mm-pistol'?.14:.45);flare.scale.set(.6,.6,2);gun.add(flare);gun.userData.flare=flare;}
 setWeapon(weapon);let phase=0,speed=0;
 return {actor,setWeapon,update(state,dt){for(let i=0;i<bones.length;i++)bones[i].quaternion.copy(rest[i]);speed=T.MathUtils.damp(speed,state.walking?1:0,10,dt);phase+=dt*(state.sprinting?12:8)*speed;const crouch=state.crouching?.16:0;pelvis.position.y=.88-crouch+Math.cos(phase*2)*.018*speed;spine.rotation.x=state.sprinting?.12:0;actor.updateMatrixWorld(true);
 const local=p=>actor.localToWorld(p);
 for(const s of sides){const ph=phase+(s.s===1?Math.PI:0),step=Math.sin(ph)*.24*speed,lift=Math.max(0,Math.cos(ph))*.13*speed;solve(s.hip,s.knee,s.foot,local(V(s.s*.18,.09+lift,step)),local(V(s.s*.18,.5,.7)));}
 const aimed=state.aiming||state.firing;gun.position.set(-.18,1.22-crouch+(aimed?.14:0),aimed?.45:.31);gun.rotation.set((aimed?-(state.pitch||0):.25)-(state.flash?.1:0),0,state.reload?-.5:0);gun.updateWorldMatrix(true,true);
 for(const s of sides){const wrist=gun.localToWorld(s.s===-1?V(0,-.03,-.08):V(.035,.01,current?.userData.id==='9mm-pistol'?.015:.14));solve(s.arm,s.elbow,s.hand,wrist,local(V(s.s*.53,1.05-crouch,.12)));}gun.userData.flare.visible=!!state.flash;}};
}
