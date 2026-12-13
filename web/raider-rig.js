import * as T from 'three';
// Procedural two-bone IK for the supplied cyberpunk character's existing rig.
// Model-space +Z faces forward; the imported pistol is normalized around its grip.
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion();
const X=V(1,0,0),Z=V(0,0,1);
function basis(a,b){const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize(),z=x.clone().cross(y).normalize();return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));}
function worldPos(b){return b.getWorldPosition(V());}
function setWorldQ(b,q){b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateWorldMatrix(true,true);}
function aimBone(b,child,target){const p=worldPos(b),d=worldPos(child).sub(p),t=target.clone().sub(p);if(d.lengthSq()<1e-10||t.lengthSq()<1e-10)return;const rot=Q().setFromUnitVectors(d.normalize(),t.normalize());setWorldQ(b,rot.multiply(b.getWorldQuaternion(Q())));}
function solve(a,b,c,target,pole){
 const p=worldPos(a),m=worldPos(b),e=worldPos(c),l1=p.distanceTo(m),l2=m.distanceTo(e);
 if(l1<1e-5||l2<1e-5)return;
 const dir=target.clone().sub(p),d=T.MathUtils.clamp(dir.length(),Math.abs(l1-l2)+.0001,l1+l2-.0001);if(dir.lengthSq()<1e-10)return;dir.normalize();
 const bend=pole.clone().sub(p);bend.addScaledVector(dir,-bend.dot(dir));if(bend.lengthSq()<1e-9)bend.copy(V(0,0,1)).addScaledVector(dir,-dir.z);if(bend.lengthSq()<1e-9)bend.copy(V(1,0,0)).addScaledVector(dir,-dir.x);bend.normalize();
 const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const knee=p.clone().addScaledVector(dir,along).addScaledVector(bend,height),tip=p.clone().addScaledVector(dir,d);
 aimBone(a,b,knee);aimBone(b,c,tip);
}
export function makeRaiderRig(actor,pistol){
 actor.updateMatrixWorld(true);
 const map=new Map();actor.traverse(b=>{if(b.isBone)map.set(b.name.toLowerCase().replace(/[^a-z0-9]/g,''),b);});
 const find=prefix=>{const p=prefix.toLowerCase().replace(/[^a-z0-9]/g,'');return [...map.entries()].find(([n])=>n.startsWith(p)&&/^\d+$/.test(n.slice(p.length)))?.[1];};
 const side=s=>({arm:find(s+'arm'),elbow:find(s+'forearm'),hand:find(s+'hand'),mid:find(s+'middle1'),index:find(s+'index1'),pinky:find(s+'pinky1'),leg:find(s+'leg'),knee:find(s+'knee'),foot:find(s+'foot')});
 const hips=find('hips'),spine=find('spine3'),L=side('l'),R=side('r');
 const required=[hips,spine,...Object.values(L),...Object.values(R)];
 if(required.some(b=>!b))throw Error('Uploaded character skeleton does not match expected arm/leg joints');
 const rest=[...map.values()].map(b=>[b,b.quaternion.clone(),b.position.clone()]);
 const local=b=>actor.worldToLocal(worldPos(b));
 const hip0=local(hips),restFoot=[L,R].map(s=>({p:local(s.foot),q:actor.getWorldQuaternion(Q()).invert().multiply(s.foot.getWorldQuaternion(Q()))}));
 function palm(s){const p=worldPos(s.hand),m=worldPos(s.mid),a=worldPos(s.index),b=worldPos(s.pinky),inv=s.hand.getWorldQuaternion(Q()).invert();return basis(m.sub(p).applyQuaternion(inv),a.sub(b).applyQuaternion(inv)).invert();}
 const palmL=palm(L),palmR=palm(R);
 const gun=new T.Group();gun.add(pistol);actor.add(gun);
 const flare=new T.Mesh(new T.SphereGeometry(.025,6,4),new T.MeshBasicMaterial({color:0xffbe55}));flare.position.set(0,.08,.234);flare.scale.set(.65,.65,2);flare.visible=false;gun.add(flare);
 let speed=0,aim=0,run=0,crouch=0,phase=0,mx=0,mz=1;
 const smooth=(a,b,k,dt)=>T.MathUtils.lerp(a,b,1-Math.exp(-k*dt));
 function wrist(s,target,pole,palmInv,axis,up,gunQ){
  solve(s.arm,s.elbow,s.hand,target,pole);
  const q=basis(axis.clone().applyQuaternion(gunQ),up.clone().applyQuaternion(gunQ)).multiply(palmInv);
  setWorldQ(s.hand,q);
 }
 function curl(s){
  for(const finger of ['middle','ring','pinky','index','thumb'])for(let i=1;i<=3;i++){const b=find(s+finger+i);if(!b)continue;const amount=finger==='index'?.13:finger==='thumb'?.18:i===1?.35:.48;b.quaternion.multiply(Q().setFromAxisAngle(Z,amount));}
 }
 return {update(state,dt){
  dt=Math.max(0,Math.min(.05,dt||0));const moving=!!state.walking;
  speed=smooth(speed,moving?1:0,10,dt);aim=smooth(aim,state.aiming||state.firing?1:0,12,dt);run=smooth(run,moving&&state.sprinting&&!state.aiming&&!state.firing?1:0,9,dt);crouch=smooth(crouch,state.crouching?1:0,9,dt);
  const v=V(state.strafe||0,0,state.forward||0);if(v.lengthSq()>.01){v.normalize();mx=smooth(mx,v.x,12,dt);mz=smooth(mz,v.z,12,dt);}
  phase+=dt*(8+run*3.8)*speed;
  for(const [b,q,p] of rest){b.quaternion.copy(q);b.position.copy(p);}actor.updateMatrixWorld(true);
  const targetHip=hip0.clone();targetHip.y-=.04*speed+.19*crouch+.025*run;targetHip.y+=Math.cos(phase*2)*.024*speed;targetHip.x+=Math.sin(phase)*.023*speed;
  hips.position.copy(hips.parent.worldToLocal(actor.localToWorld(targetHip)));hips.updateWorldMatrix(true,true);
  const actorQ=actor.getWorldQuaternion(Q()),worldX=X.clone().applyQuaternion(actorQ);
  const lean=Q().setFromAxisAngle(worldX,.07*speed+.13*run+.07*crouch);
  setWorldQ(spine,lean.multiply(spine.getWorldQuaternion(Q())));
  [L,R].forEach((s,i)=>{const angle=phase+i*Math.PI,step=Math.sin(angle)*(.29+.18*run)*speed,lift=Math.max(0,Math.cos(angle))*(.11+.08*run)*speed;
   const f=restFoot[i].p.clone();f.x+=mx*step;f.z+=mz*step;f.y+=lift;const pole=actor.localToWorld(V(f.x,.55,.7));solve(s.leg,s.knee,s.foot,actor.localToWorld(f),pole);
   setWorldQ(s.foot,actorQ.clone().multiply(Q().setFromAxisAngle(X,-.18*Math.max(0,Math.cos(angle))*speed)).multiply(restFoot[i].q));
  });
  const reload=state.reload>0?Math.sin(Math.PI*T.MathUtils.clamp(1-state.reload/1.35,0,1)):0;
  const recoil=state.flash>0?Math.min(1,state.flash/.08):0;
  // A continuous transition between low-ready, sprint carry and two-handed aim.
  const gx=-.075-.055*run,gy=1.28+.13*aim-.08*run-.18*crouch,gz=.32+.12*aim-.07*run;
  gun.position.set(gx+Math.sin(phase)*.018*speed,gy+Math.cos(phase*2)*.012*speed,gz-.035*recoil);
  gun.rotation.set(.34*(1-aim)+.32*run-(state.pitch||0)*aim-.14*recoil-.22*reload,.10*(1-aim)-.25*run,.05+run*.22);
  gun.updateWorldMatrix(true,true);const gq=gun.getWorldQuaternion(Q());
  const rW=gun.localToWorld(V(-.014,.018,-.075)),lW=gun.localToWorld(V(.070+.09*reload,-.012-.14*reload,-.015-.03*reload));
  wrist(R,rW,actor.localToWorld(V(-.46,1.04-.16*crouch,.10)),palmR,V(.035,-.035,.11),V(0,1,0),gq);
  wrist(L,lW,actor.localToWorld(V(.43,1.02-.16*crouch,.10)),palmL,V(-.08,-.04,.065),V(0,1,0),gq);
  curl('r');curl('l');actor.updateMatrixWorld(true);flare.visible=!!state.flash;
 }};
}
