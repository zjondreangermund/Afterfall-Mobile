import * as T from 'three';
let grain;
function grainMap(){if(grain)return grain;const data=new Uint8Array(256*256*4);let seed=75671;for(let y=0;y<256;y++)for(let x=0;x<256;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed/4294967296,v=146+n*65+Math.sin(x*.11+Math.sin(y*.08))*12;const i=(y*256+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}grain=new T.DataTexture(data,256,256,T.RGBAFormat);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;grain.generateMipmaps=true;grain.needsUpdate=true;return grain;}
export function detailMaterial(material,kind='stone'){
 const m=material.clone();m.side=['tree','stone','ground'].includes(kind)?T.DoubleSide:T.FrontSide;
 if(['character','robot','weapon'].includes(kind))return m;
 m.onBeforeCompile=shader=>{
  shader.uniforms.afGrain={value:grainMap()};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 afWorld;varying vec3 afWeight;');
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
vec4 afP=vec4(transformed,1.0);
#ifdef USE_INSTANCING
 afP=instanceMatrix*afP;
#endif
 afWorld=(modelMatrix*afP).xyz;afWeight=abs(normalize(objectNormal));`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D afGrain;varying vec3 afWorld;varying vec3 afWeight;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 afW=afWeight/max(dot(afWeight,vec3(1.0)),0.0001);vec3 afP=afWorld*${kind==='tree'?'vec3(2.5,.5,2.5)':'vec3(1.8)'};
float afShade=texture2D(afGrain,afP.yz).r*afW.x+texture2D(afGrain,afP.xz).r*afW.y+texture2D(afGrain,afP.xy).r*afW.z;
diffuseColor.rgb*=.72+afShade*.48;`);
 };
 m.customProgramCacheKey=()=>`afterfall-detail-8-${kind}`;return m;
}
export function prepareSurface(root,kind){root.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>detailMaterial(m,kind)):detailMaterial(o.material,kind);o.castShadow=!['character','robot','weapon'].includes(kind);o.receiveShadow=true;}});}
