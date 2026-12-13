import * as T from 'three';
// Keep immutable source entries, then upload only visible instances. A zero-scale
// matrix still submits all vertices; count must be the compacted population.
export function makeVisibility(){
 const matrix=new T.Matrix4(),frustum=new T.Frustum(),lastPosition=new T.Vector3(Infinity,0,0),lastRotation=new T.Quaternion();let last=-Infinity,lastFov=-1;
 return {frustum,refresh(camera,time,force=false){
  const moved=lastPosition.distanceToSquared(camera.position)>.04||1-Math.abs(lastRotation.dot(camera.quaternion))>.00002||Math.abs(lastFov-camera.fov)>.05;
  if(!force&&time-last<.1&&!moved)return false;
  last=time;lastPosition.copy(camera.position);lastRotation.copy(camera.quaternion);lastFov=camera.fov;
  camera.updateMatrixWorld();matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(matrix);
  for(const p of frustum.planes)p.constant+=1.5;return true;
 }};
}
export function instanceEntries(mesh){
 mesh.updateWorldMatrix(true,false);mesh.geometry.computeBoundingSphere();const entries=[],matrix=new T.Matrix4(),world=new T.Matrix4();
 for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);world.multiplyMatrices(mesh.matrixWorld,matrix);const color=mesh.instanceColor?new T.Color():null;if(color)mesh.getColorAt(i,color);entries.push({matrix:matrix.clone(),sphere:mesh.geometry.boundingSphere.clone().applyMatrix4(world),color});}
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);if(mesh.instanceColor)mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
 return {mesh,entries,visible:null};
}
export function compactInstances(record,accept){
 const {mesh,entries}=record,picks=[];for(let i=0;i<entries.length;i++)if(accept(entries[i],i))picks.push(i);
 if(record.visible&&picks.length===record.visible.length&&picks.every((id,i)=>id===record.visible[i]))return false;
 for(let i=0;i<picks.length;i++){const e=entries[picks[i]];mesh.setMatrixAt(i,e.matrix);if(e.color)mesh.setColorAt(i,e.color);}
 mesh.count=picks.length;mesh.visible=picks.length>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;record.visible=picks;return true;
}
