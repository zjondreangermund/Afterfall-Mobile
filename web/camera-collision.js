import * as T from 'three';
import {computeBoundsTree,acceleratedRaycast} from 'three-mesh-bvh';
export function makeCameraCollision(objects){
 for(const root of objects){root.updateMatrixWorld(true);root.traverse(part=>{if(part.isMesh){if(!part.geometry.boundsTree)computeBoundsTree.call(part.geometry,{maxLeafTris:12});part.raycast=acceleratedRaycast;}});}
 const raycaster=new T.Raycaster();raycaster.firstHitOnly=true;
 return function resolve(origin,desired){const from=new T.Vector3(...origin),to=new T.Vector3(...desired),dir=to.clone().sub(from),distance=dir.length();if(distance<.01)return desired;dir.normalize();let allowed=distance;
  for(const [ox,oy] of [[0,0],[-.16,0],[.16,0],[0,.16]]){raycaster.set(from.clone().add(new T.Vector3(ox,oy,0)),dir);raycaster.far=distance+.2;for(const hit of raycaster.intersectObjects(objects,true)){if(hit.distance>.18){allowed=Math.min(allowed,Math.max(.42,hit.distance-.30));break;}}}
  return from.addScaledVector(dir,allowed).toArray();
 };
}
