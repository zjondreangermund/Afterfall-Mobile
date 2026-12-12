import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {dressWorld,makeSurface} from './world-detail.js?v=3';
const status=t=>{for(const id of ['assetStatus','visualStatus']){const e=document.getElementById(id);if(e)e.textContent=t;}};
const assets={ranger_body:['ranger-detailed.glb',1.85,'height'],hopper:['ticker.glb',1.12,'height'],wasp:['wasp.glb',1.05,'width'],scavenger:['bruiser.glb',1.9,'height'],ranger_carbine:['relay.glb',.92,'gun'],loot_crate:['crate.glb',.70,'width']};
async function init(){
 const base=document.getElementById('view'),canvas=document.createElement('canvas');canvas.id='az3d';Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',display:'none'});base.after(canvas);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:!matchMedia('(pointer:coarse)').matches,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x92b2c2);scene.fog=new THREE.Fog(0x9eb2b6,52,150);const camera=new THREE.PerspectiveCamera(1.05*180/Math.PI,1,.08,160);
 scene.add(new THREE.HemisphereLight(0xd2e5f4,0x796044,1.25));const sun=new THREE.DirectionalLight(0xffdfae,2.5);sun.position.set(-35,55,20);scene.add(sun);const fill=new THREE.DirectionalLight(0xc1e0f7,.7);fill.position.set(15,10,-24);scene.add(fill);
 const loader=new GLTFLoader(),models=new Map(),geom=new Map(),pools=new Map(),counts=new Map();const draco=new DRACOLoader().setDecoderPath('/vendor/three/examples/jsm/libs/draco/');loader.setDRACOLoader(draco);loader.setMeshoptDecoder(MeshoptDecoder);const ktx=new KTX2Loader().setTranscoderPath('/vendor/three/examples/jsm/libs/basis/').detectSupport(renderer);loader.setKTX2Loader(ktx);dressWorld(scene);
 async function load(key,spec,url=('/assets/'+spec[0])){
  const g=await loader.loadAsync(url);const root=g.scene;root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());if(!Number.isFinite(size.length())||size.length()<=0)throw Error('Invalid model bounds');
  const inner=new THREE.Group();inner.add(root);
  if(spec[2]==='gun'&&size.x>size.z){inner.rotation.y=-Math.PI/2;}
  inner.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(inner),s=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());const measure=spec[2]==='height'?s.y:spec[2]==='gun'?Math.max(s.x,s.z):Math.max(s.x,s.z);if(measure<=0)throw Error('Invalid dimensions');
  const holder=new THREE.Group(),scale=spec[1]/measure;inner.scale.setScalar(scale);inner.position.set(-center.x*scale,(spec[2]==='gun'||key==='wasp'?-center.y:-b.min.y)*scale,-center.z*scale);holder.add(inner);
  models.set(key,{root:holder,clips:g.animations||[],asset:url});
 }
 const results=await Promise.allSettled(Object.entries(assets).map(([key,spec])=>load(key,spec)));
 const succeeded=Object.keys(assets).filter(k=>models.has(k));if(!models.has('ranger_body')){const reason=results[0]?.reason?.message||'Unknown asset error';status('Detailed character failed: '+reason);const b=document.getElementById('start');if(b)b.textContent='MODEL LOAD FAILED — REFRESH';renderer.dispose();canvas.remove();return;}
 function fallbackGeometry(key){if(geom.has(key))return geom.get(key);const a=key==='cube'?window.AZ_CUBE:window.MODELS[key];if(!a)return null;const g=new THREE.BufferGeometry(),p=[],n=[],c=[];for(let i=0;i<a.length;i+=9){p.push(a[i],a[i+1],a[i+2]);n.push(a[i+3],a[i+4],a[i+5]);c.push(a[i+6],a[i+7],a[i+8]);}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geom.set(key,g);return g;}
 const fallbackMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide});const surfaceMaterials=new Map();function surface(sx,sy,sz,tint){const type=sy<.2?(sx>90?'sand':sx>60||sz>60?'road':'concrete'):sy>2&&(sx<.5||sz<.5)?'wall':sy>1.8&&sx>2&&sz>2?'metal':'concrete';const k=type+'|'+tint.join(',');if(!surfaceMaterials.has(k)){const m=makeSurface(type);m.color.setRGB(...tint);surfaceMaterials.set(k,m);}return surfaceMaterials.get(k);}
 let now=0,last=0,dt=0,moving=false,sprint=false,walkPhase=0,w0=0,h0=0;
 function instance(key){const source=models.get(key);let obj,mixer=null,actions=[];if(source){obj=clone(source.root);obj.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(['hopper','wasp','scavenger','ranger_carbine'].includes(key)){const change=m=>{const t=m.clone();if(t.color)t.color.multiplyScalar(.55);t.roughness=.68;return t;};o.material=Array.isArray(o.material)?o.material.map(change):change(o.material);}}});if(source.clips.length){mixer=new THREE.AnimationMixer(obj);actions=source.clips.map(clip=>({name:clip.name.toLowerCase(),action:mixer.clipAction(clip)}));}}else{const g=fallbackGeometry(key);if(!g)return null;obj=new THREE.Mesh(g,fallbackMat.clone());}
  scene.add(obj);return {obj,mixer,actions,current:null,source};}
 function selectAnimation(inst,key){if(!inst.mixer)return;const a=inst.actions;let pick=key==='ranger_body'?(moving?(sprint?a.find(x=>/run|sprint/.test(x.name)):a.find(x=>/walk/.test(x.name))):a.find(x=>/idle|stand/.test(x.name))):a.find(x=>/walk|move|fly|idle/.test(x.name))||a[0];if(!pick&&key==='ranger_body'&&!moving){if(inst.current){inst.current.stop();inst.current=null;}return;}pick=pick||a[0];if(!pick)return;if(inst.current!==pick.action){inst.current?.fadeOut(.12);pick.action.reset().fadeIn(.12).play();inst.current=pick.action;}inst.mixer.update(dt);}
 const api={ready:true,detailed:true,begin(eye,target,aspect,clock,walking,phase,running){counts.clear();now=clock;dt=Math.max(0,Math.min(.05,now-last));last=now;moving=walking;sprint=running;walkPhase=phase;camera.position.set(...eye);camera.lookAt(...target);camera.aspect=aspect;camera.updateProjectionMatrix();const w=base.clientWidth,h=base.clientHeight;if(w!==w0||h!==h0){w0=w;h0=h;renderer.setSize(w,h,false);}},
 draw(key,x,y,z,sx,sy,sz,yaw,tint){if(key==='ranger_leg'&&models.has('ranger_body'))return;let pool=pools.get(key);if(!pool)pools.set(key,pool=[]);let idx=counts.get(key)||0;counts.set(key,idx+1);let i=pool[idx];if(!i){i=instance(key);if(!i)return;pool[idx]=i;}
 const o=i.obj;o.visible=true;o.position.set(x,y,z);o.rotation.set(0,yaw,0);o.scale.set(sx,sy,sz);if(i.source){if(key==='ranger_body'&&!i.mixer&&moving)o.position.y+=Math.abs(Math.sin(walkPhase))*.035;if(key==='wasp')o.rotation.z=Math.sin(now*2+idx)*.06;selectAnimation(i,key);}else{if(key==='cube'&&sx>.2&&sy>.02&&sz>.2){o.material=surface(sx,sy,sz,tint);}else{o.material.color.setRGB(...tint);}}},
 end(){for(const [key,pool] of pools){const count=counts.get(key)||0;for(let i=count;i<pool.length;i++)if(pool[i])pool[i].obj.visible=false;}renderer.render(scene,camera);},assets:succeeded};
 window.AZ3D=api;canvas.style.display='block';status('v0.3 • detailed raider • '+succeeded.length+'/6 models');const start=document.getElementById('start');if(start){start.disabled=false;start.textContent='DEPLOY INTO RELAY YARD';}console.info('AFTERZONE GLB assets',succeeded,results);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();api.ready=false;canvas.style.display='none';status('3D context lost — original renderer restored.');});
}
init().catch(e=>{console.error('AFTERZONE 3D renderer',e);status('3D renderer error: '+e.message);const b=document.getElementById('start');if(b)b.textContent='3D LOAD FAILED — REFRESH';});
