import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {buildJungle} from './jungle-world.js?v=6';
import {makeMeshyActor,characterSource} from './meshy-rig.js?v=6';
const catalog={
 'frontier-operative':[1.85,'height'],'rugged-vanguard':[1.85,'height'],
 'ironclad-arachnid':[1.9,'width'],'iron-wasp-gunship':[1.8,'width'],
 'iron-viper-carbine':[.87,'gun'],'9mm-pistol':[.28,'gun'],
 'ancient-sentinel':[18,'height'],'jungle-stone-arch':[11,'width'],
 'research-facility':[14,'width'],'muddy-trail':[12,'width']
};
function status(s){for(const id of ['assetStatus','visualStatus']){const e=document.getElementById(id);if(e)e.textContent=s;}}
async function init(){
 const base=document.getElementById('view'),canvas=document.createElement('canvas');canvas.id='az3d';Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});base.after(canvas);
 const mobile=matchMedia('(pointer:coarse)').matches,renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.2:1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x91aaa0);scene.fog=new THREE.Fog(0x91aaa0,36,110);const camera=new THREE.PerspectiveCamera(1.05*180/Math.PI,1,.08,160);
 scene.add(new THREE.HemisphereLight(0xd8ebe0,0x353a26,1.9));const sun=new THREE.DirectionalLight(0xffe8bd,2.5);sun.position.set(-25,50,28);scene.add(sun);const fill=new THREE.DirectionalLight(0xb4d2ed,.6);fill.position.set(20,15,-25);scene.add(fill);
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models=new Map(),pools=new Map(),counts=new Map();const jungle=buildJungle(scene,window.AZ_JUNGLE);
 let loaded=0;
 async function load(id){const [size,mode]=catalog[id],g=await loader.loadAsync('/assets/meshy/'+id+'.glb'),root=g.scene;
  // Carbine was generated sideways; its barrel points along local -X.
  if(id==='iron-viper-carbine')root.rotation.y=Math.PI/2;if(id==='9mm-pistol')root.rotation.y=Math.PI;
  root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root),dim=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),scale=size/(mode==='height'?dim.y:Math.max(dim.x,dim.z));if(!Number.isFinite(scale))throw Error(id+': invalid dimensions');
  if(mode==='height'&&/operative|vanguard/.test(id)){models.set(id,characterSource(root));}else{
   const holder=new THREE.Group();root.scale.multiplyScalar(scale);root.position.set(-center.x*scale,(mode==='gun'?-center.y:-b.min.y)*scale,-center.z*scale);holder.add(root);holder.userData.id=id;holder.updateMatrixWorld(true);models.set(id,holder);
  }
  loaded++;status('Preparing jungle • '+loaded+'/10 models');
 }
 // Limit concurrent decoding to keep mobile peak memory bounded.
 const queue=Object.keys(catalog);await Promise.all([0,1].map(async()=>{while(queue.length)await load(queue.shift());}));
 const staticModels=[];
 for(const p of window.AZ_JUNGLE.assets){const obj=models.get(p.id).clone(true);obj.position.set(p.x,p.y||0,p.z);obj.rotation.y=p.yaw||0;scene.add(obj);staticModels.push(obj);}
 const aliases={hopper:'ironclad-arachnid',wasp:'iron-wasp-gunship',scavenger:'rugged-vanguard'},box=new THREE.BoxGeometry(1,1,1),fallback=new Map();
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86});
 function geometry(id){if(fallback.has(id))return fallback.get(id);const a=window.MODELS[id];if(!a)return null;const g=new THREE.BufferGeometry(),p=[],n=[],c=[];for(let i=0;i<a.length;i+=9){p.push(...a.slice(i,i+3));n.push(...a.slice(i+3,i+6));c.push(...a.slice(i+6,i+9));}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));fallback.set(id,g);return g;}
 let char='frontier-operative',weapon='iron-viper-carbine',now=0,dt=0,last=0,pose={},w0=0,h0=0;
 function instance(key){let obj,rig;if(key==='ranger_body'||key==='scavenger'){rig=makeMeshyActor(models.get(key==='ranger_body'?char:'rugged-vanguard'),models.get(weapon));obj=rig.actor;}else if(aliases[key])obj=models.get(aliases[key]).clone(true);else if(key==='cube')obj=new THREE.Mesh(box,new THREE.MeshStandardMaterial({color:0xcfae69,roughness:.8}));else {const g=geometry(key);if(!g)return null;obj=new THREE.Mesh(g,mat);}scene.add(obj);return {obj,rig};}
 function disposeActor(i){scene.remove(i.obj);if(i.rig)i.obj.traverse(o=>{if(o.isSkinnedMesh){o.geometry.dispose();o.skeleton.dispose();}});}
 function setLoadout(characterId,weaponId){char=models.has(characterId)?characterId:'frontier-operative';weapon=weaponId==='9mm-pistol'?'9mm-pistol':'iron-viper-carbine';const pool=pools.get('ranger_body')||[];pool.forEach(disposeActor);pools.delete('ranger_body');window.DATA.weapon={...window.DATA.weapon,...(weapon==='9mm-pistol'?{id:weapon,name:'9MM SIDEARM',magazine:12,reserve:72,damage:25,interval:.28}:{id:weapon,name:'IRON VIPER CARBINE',magazine:24,reserve:120,damage:30,interval:.16})};document.getElementById('weaponLabel').textContent=window.DATA.weapon.name;}
 const api={ready:true,detailed:true,custom:true,assets:Object.keys(catalog),setLoadout,
 begin(eye,target,aspect,clock,walking,phase,running,state={}){pose=state;counts.clear();now=clock;dt=Math.max(0,Math.min(.05,now-last));last=now;camera.position.set(...eye);camera.lookAt(...target);camera.aspect=aspect;camera.updateProjectionMatrix();const w=base.clientWidth,h=base.clientHeight;if(w!==w0||h!==h0){w0=w;h0=h;renderer.setSize(w,h,false);}},
 draw(key,x,y,z,sx,sy,sz,yaw,tint){if(key==='ranger_leg'||key==='ranger_carbine')return;let pool=pools.get(key);if(!pool)pools.set(key,pool=[]);const idx=counts.get(key)||0;counts.set(key,idx+1);let i=pool[idx];if(!i){i=instance(key);if(!i)return;pool[idx]=i;}const o=i.obj;o.visible=true;o.position.set(x,y,z);o.rotation.set(0,yaw,0);o.scale.set(sx,sy,sz);
 if(i.rig)i.rig.update(key==='ranger_body'?pose:{walking:true,sprinting:false,aiming:true,pitch:0},dt);
 if(key==='wasp'){o.rotation.z=Math.sin(now*2+idx)*.06;}
 if(key==='hopper'){o.rotation.z=Math.sin(now*9+idx)*.025;}
 if(key==='cube')o.material.color.setRGB(...tint);
 },
 end(){for(const [key,pool] of pools){const count=counts.get(key)||0;for(let i=count;i<pool.length;i++)pool[i].obj.visible=false;}jungle.update(now);renderer.render(scene,camera);},
 diagnostics(){return {loaded:models.size,character:char,weapon,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,staticModels:staticModels.length};}
 };
 setLoadout(document.getElementById('characterSelect')?.value,document.getElementById('weaponSelect')?.value);window.AZ3D=api;status('v0.6 • 10 coloured models • Verdant Pass');const start=document.getElementById('start');if(start){start.disabled=false;start.textContent='DEPLOY INTO VERDANT PASS';}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();api.ready=false;canvas.style.display='none';status('Graphics interrupted • refresh to reload the world');});
}
init().catch(e=>{console.error('AFTERZONE 3D',e);status('Models could not load: '+e.message);const b=document.getElementById('start');if(b){b.disabled=false;b.textContent='RETRY LOADING';b.onclick=()=>location.reload();}});
