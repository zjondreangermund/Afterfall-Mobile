import * as T from 'three';
// World-space grain retains detail on supplied meshes without UVs, including
// instanced trees. Baked colours continue to define wood, stone, moss and metal.
export function detailMaterial(material,kind='stone'){
 const m=material.clone();m.side=T.DoubleSide;
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 afWorld;');
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
vec4 afP=vec4(transformed,1.0);
#ifdef USE_INSTANCING
 afP=instanceMatrix*afP;
#endif
 afWorld=(modelMatrix*afP).xyz;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 afWorld;
float afHash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float afNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(afHash(i),afHash(i+vec3(1,0,0)),f.x),mix(afHash(i+vec3(0,1,0)),afHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(afHash(i+vec3(0,0,1)),afHash(i+vec3(1,0,1)),f.x),mix(afHash(i+vec3(0,1,1)),afHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`);
  const wood=kind==='tree',metal=kind==='robot'||kind==='weapon';
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 afScale=vec3(${wood?'22.,2.,22.':metal?'28.,28.,28.':'7.,7.,7.'});
float afGrain=afNoise(afWorld*afScale)*.65+afNoise(afWorld*afScale*3.7)*.35;
diffuseColor.rgb*=mix(.62,1.25,afGrain);
float afPatches=afNoise(afWorld*.65);diffuseColor.rgb*=mix(.86,1.07,afPatches);
`);
 };
 m.customProgramCacheKey=()=>`afterfall-detail-7-${kind}`;return m;
}
export function prepareSurface(root,kind){root.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>detailMaterial(m,kind)):detailMaterial(o.material,kind);o.castShadow=true;o.receiveShadow=true;}});}
