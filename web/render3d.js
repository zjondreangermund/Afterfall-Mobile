import * as THREE from 'three';
import {makeRenderQuality} from './render-quality.js?v=10';
import {makeCameraCollision} from './camera-collision.js?v=10';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {buildJungle} from './jungle-world.js?v=10';
import {makeMeshyActor,characterSource} from './meshy-rig.js?v=10';
import {makeArachnid,arachnidSource} from './arachnid-rig.js?v=10';
import {prepareSurface} from './surface-detail.js?v=10';
const catalog={
 'frontier-operative':[1.85,'height'],'rugged-vanguard':[1.85,'height'],
 'ironclad-arachnid':[1.9,'width'],'iron-wasp-gunship':[1.8,'width'],
 'iron-viper-carbine':[.87,'gun'],'9mm-pistol':[.28,'gun'],
 'ancient-sentinel':[18,'height'],'jungle-stone-arch':[11,'width'],
 'research-facility':[14,'width'],'muddy-trail':[12,'width'],
 'jungle-tree-mid':[10,'height'],'jungle-tree-far':[10,'height']
};
function status(s){for(const id of ['assetStatus','visualStatus']){const e=document.getElementById(id);if(e)e.textContent=s;}}
async function init(){
 const base=document.getElementById('view'),canvas=document.createElement('canvas');canvas.id='az3d';Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});base.after(canvas);
 const mobile=matchMedia('(pointer:coarse)').matches,renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});let qualityMode='auto';try{qualityMode=localStorage.getItem('afterzone_graphics')||'auto';}catch{}const quality=makeRenderQuality({mobile,dpr:devicePixelRatio,mode:qualityMode});renderer.setPixelRatio(quality.ratio);const qualitySelect=document.getElementById('graphicsSelect');if(qualitySelect){qualitySelect.value=quality.mode;qualitySelect.addEventListener('change',()=>{renderer.setPixelRatio(quality.setMode(qualitySelect.value));try{localStorage.setItem('afterzone_graphics',quality.mode);}catch{}});}renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x91aaa0);scene.fog=new THREE.Fog(0x91aaa0,36,110);const camera=new THREE.PerspectiveCamera(1.05*180/Math.PI,1,.08,160);
 const skyCanvas=document.createElement('canvas');skyCanvas.width=512;skyCanvas.height=256;const skyCtx=skyCanvas.getContext('2d'),skyGradient=skyCtx.createLinearGradient(0,0,0,256);skyGradient.addColorStop(0,'#5f8ca8');skyGradient.addColorStop(.48,'#bdcbbf');skyGradient.addColorStop(.62,'#85957e');skyGradient.addColorStop(1,'#313d2b');skyCtx.fillStyle=skyGradient;skyCtx.fillRect(0,0,512,256);const sky=new THREE.CanvasTexture(skyCanvas);sky.colorSpace=THREE.SRGBColorSpace;sky.mapping=THREE.EquirectangularReflectionMapping;scene.background=sky;scene.fog.color.set(0xbdcbbf);const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(sky).texture;pmrem.dispose();
 scene.add(new THREE.HemisphereLight(0xcde5ec,0x2b241a,1.0));const sun=new THREE.DirectionalLight(0xffe5b5,3.0);sun.position.set(-35,60,30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:1,far:150});sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun,sun.target);const fill=new THREE.DirectionalLight(0xb4d2ed,.6);fill.position.set(20,15,-25);scene.add(fill);
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models=new Map(),pools=new Map(),counts=new Map();let jungle;
 let loaded=0;
 async function load(id){const [size,mode]=catalog[id],g=await loader.loadAsync('/assets/meshy/'+id+'.glb?v=10'),root=g.scene;
  // Carbine was generated sideways; its barrel points along local -X.
  if(id==='iron-viper-carbine')root.rotation.y=Math.PI/2;if(id==='9mm-pistol')root.rotation.y=Math.PI;
  root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root),dim=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),scale=size/(mode==='height'?dim.y:Math.max(dim.x,dim.z));if(!Number.isFinite(scale))throw Error(id+': invalid dimensions');
  const kind=/operative|vanguard/.test(id)?'character':/carbine|pistol/.test(id)?'weapon':/arachnid|gunship/.test(id)?'robot':/tree|sentinel/.test(id)?'tree':/facility|arch/.test(id)?'stone':'ground';prepareSurface(root,kind);
  if(id==='ironclad-arachnid'){models.set(id,arachnidSource(root));}else if(mode==='height'&&/operative|vanguard/.test(id)){models.set(id,characterSource(root));}else{
   const holder=new THREE.Group();root.scale.multiplyScalar(scale);root.position.set(-center.x*scale,(mode==='gun'?-center.y:-b.min.y)*scale,-center.z*scale);holder.add(root);holder.userData.id=id;holder.updateMatrixWorld(true);models.set(id,holder);
  }
  loaded++;status('Preparing detailed jungle • '+loaded+'/12 meshes');
 }
 // Limit concurrent decoding to keep mobile peak memory bounded.
 const queue=Object.keys(catalog);await Promise.all([0,1].map(async()=>{while(queue.length)await load(queue.shift());}));
 jungle=buildJungle(scene,window.AZ_JUNGLE,{mid:models.get('jungle-tree-mid'),far:models.get('jungle-tree-far')});
 const staticModels=[];
 for(const p of window.AZ_JUNGLE.assets){const obj=models.get(p.id).clone(true);obj.position.set(p.x,p.y||0,p.z);obj.rotation.y=p.yaw||0;scene.add(obj);staticModels.push(obj);}
 const aliases={hopper:'ironclad-arachnid',wasp:'iron-wasp-gunship',scavenger:'rugged-vanguard'},box=new THREE.BoxGeometry(1,1,1),fallback=new Map();
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86});
 function geometry(id){if(fallback.has(id))return fallback.get(id);const a=window.MODELS[id];if(!a)return null;const g=new THREE.BufferGeometry(),p=[],n=[],c=[];for(let i=0;i<a.length;i+=9){p.push(...a.slice(i,i+3));n.push(...a.slice(i+3,i+6));c.push(...a.slice(i+6,i+9));}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));fallback.set(id,g);return g;}
 const arachnidSize=key=>key==='hopper'?1.8:.8;
 let char='frontier-operative',weapon='iron-viper-carbine',now=0,dt=0,last=0,shadowBaked=false,frameMs=16.7,lastFrameStamp=performance.now(),lastStatsStamp=0,pose={},w0=0,h0=0;
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;const sc=shadeCanvas.getContext('2d'),sg=sc.createRadialGradient(32,32,0,32,32,32);sg.addColorStop(0,'rgba(0,0,0,.45)');sg.addColorStop(1,'rgba(0,0,0,0)');sc.fillStyle=sg;sc.fillRect(0,0,64,64);const shadeTexture=new THREE.CanvasTexture(shadeCanvas),shadeGeometry=new THREE.PlaneGeometry(1,1);
 function instance(key){let obj,rig,arachnid;if(key==='hopper'){arachnid=makeArachnid(models.get('ironclad-arachnid'));obj=arachnid.actor;}else if(key==='ranger_body'||key==='scavenger'){rig=makeMeshyActor(models.get(key==='ranger_body'?char:'rugged-vanguard'),models.get(weapon));obj=rig.actor;}else if(aliases[key])obj=models.get(aliases[key]).clone(true);else if(key==='cube')obj=new THREE.Mesh(box,new THREE.MeshStandardMaterial({color:0xcfae69,roughness:.8}));else {const g=geometry(key);if(!g)return null;obj=new THREE.Mesh(g,mat);}scene.add(obj);let shadow=null;if(rig||arachnid){shadow=new THREE.Mesh(shadeGeometry,new THREE.MeshBasicMaterial({map:shadeTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);}return {obj,rig,arachnid,shadow};}
 function disposeActor(i){scene.remove(i.obj);if(i.shadow){scene.remove(i.shadow);i.shadow.material.dispose();}if(i.rig)i.obj.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.dispose();}});}
 function setLoadout(characterId,weaponId){const nextChar=models.has(characterId)?characterId:'frontier-operative',nextWeapon=weaponId==='9mm-pistol'?'9mm-pistol':'iron-viper-carbine',pool=pools.get('ranger_body')||[];
  if(char!==nextChar){pool.forEach(disposeActor);pools.delete('ranger_body');}else if(weapon!==nextWeapon)pool.forEach(i=>i.rig?.setWeapon(models.get(nextWeapon)));
  char=nextChar;weapon=nextWeapon;window.DATA.weapon={...window.DATA.weapon,...(weapon==='9mm-pistol'?{id:weapon,name:'9MM SIDEARM',magazine:12,reserve:72,damage:25,interval:.28}:{id:weapon,name:'IRON VIPER CARBINE',magazine:24,reserve:120,damage:30,interval:.16})};document.getElementById('weaponLabel').textContent=window.DATA.weapon.name;
 }
 const cameraResolve=makeCameraCollision(staticModels),actorFrustum=new THREE.Frustum(),projection=new THREE.Matrix4(),actorBounds=new THREE.Sphere(new THREE.Vector3(),2.5);
 const api={ready:true,detailed:true,custom:true,assets:Object.keys(catalog).filter(id=>!id.startsWith('jungle-tree-')),setLoadout,cameraResolve,
 begin(eye,target,aspect,clock,walking,phase,running,state={}){const stamp=performance.now();const elapsed=stamp-lastFrameStamp;if(elapsed<250){frameMs=frameMs*.9+elapsed*.1;if(!document.hidden&&quality.sample(elapsed))renderer.setPixelRatio(quality.ratio);}lastFrameStamp=stamp;if(stamp-lastStatsStamp>1000){lastStatsStamp=stamp;document.getElementById('visualStatus').textContent='v0.10 • '+Math.round(1000/Math.max(1,frameMs))+' FPS';}pose=state;counts.clear();now=clock;dt=Math.max(0,Math.min(.05,now-last));last=now;camera.position.set(...eye);camera.lookAt(...target);camera.aspect=aspect;camera.fov=THREE.MathUtils.damp(camera.fov,state.aiming?(aspect<.8?58:52):(aspect<.8?70:60),12,dt);camera.updateProjectionMatrix();const w=base.clientWidth,h=base.clientHeight;if(w!==w0||h!==h0){w0=w;h0=h;renderer.setSize(w,h,false);}camera.updateMatrixWorld();projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);actorFrustum.setFromProjectionMatrix(projection);for(const plane of actorFrustum.planes)plane.constant+=1.5;},
 draw(key,x,y,z,sx,sy,sz,yaw,tint,state){if(key==='ranger_leg'||key==='ranger_carbine')return;let pool=pools.get(key);if(!pool)pools.set(key,pool=[]);const idx=counts.get(key)||0;counts.set(key,idx+1);let i=pool[idx];if(!i){i=instance(key);if(!i)return;pool[idx]=i;}const o=i.obj;actorBounds.center.set(x,y+1,z);if(key!=='ranger_body'&&!actorFrustum.intersectsSphere(actorBounds)){o.visible=false;if(i.shadow)i.shadow.visible=false;return;}o.visible=true;o.position.set(x,y,z);o.rotation.set(0,yaw,0);o.scale.set(sx,sy,sz);if(i.shadow){i.shadow.visible=true;i.shadow.position.set(x,.029,z);i.shadow.scale.set(arachnidSize(key)*(1+y*.2),arachnidSize(key)*.72*(1+y*.2),1);i.shadow.material.opacity=Math.max(.08,1-y*.35);}
 if(i.rig)i.rig.update(key==='ranger_body'?pose:{walking:true,sprinting:false,aiming:true,pitch:0},dt);
 if(key==='wasp'){o.rotation.z=Math.sin(now*2+idx)*.06;}
 if(i.arachnid)i.arachnid.update(state||{},dt);
 if(key==='cube')o.material.color.setRGB(...tint);
 },
 end(){for(const [key,pool] of pools){const count=counts.get(key)||0;for(let i=count;i<pool.length;i++){pool[i].obj.visible=false;if(pool[i].shadow)pool[i].shadow.visible=false;}}if(!shadowBaked){renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);shadowBaked=true;}jungle.update(now,camera);renderer.render(scene,camera);},
 diagnostics(){return {loaded:models.size-2,fps:Math.round(1000/Math.max(1,frameMs)),character:char,weapon,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,staticModels:staticModels.length,pixelRatio:quality.ratio,graphics:quality.mode,forest:jungle.diagnostics()};}
 };
 setLoadout(document.getElementById('characterSelect')?.value,document.getElementById('weaponSelect')?.value);window.AZ3D=api;status('v0.10 • articulated enemies • detailed jungle');const start=document.getElementById('start');if(start){start.disabled=false;start.textContent='DEPLOY INTO VERDANT PASS';}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();api.ready=false;canvas.style.display='none';status('Graphics interrupted • refresh to reload the world');});
}
init().catch(e=>{console.error('AFTERZONE 3D',e);status('Models could not load: '+e.message);const b=document.getElementById('start');if(b){b.disabled=false;b.textContent='RETRY LOADING';b.onclick=()=>location.reload();}});
