import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,textureCompress,meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import sharp from 'sharp';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});await MeshoptEncoder.ready;
const input=process.argv[2]||'../upload/9_mm.glb',doc=await io.read(input);
// Strip the artist's presentation backdrop, which is ten times the gun size.
for(const n of doc.getRoot().listNodes())if(n.getMesh()?.listPrimitives().every(p=>p.getMaterial()?.getName()==='Plane'))n.dispose();
for(const m of doc.getRoot().listMaterials()){m.setEmissiveFactor([0,0,0]);m.setExtension('KHR_materials_emissive_strength',null);}
// Mesh/texture authorship is preserved. Limit texture residency for phone GPUs.
await doc.transform(dedup(),prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024]}),meshopt({encoder:MeshoptEncoder,level:'high'}));
await io.write('web/assets/meshy/9mm-pistol.glb',doc);

const path='web/assets/meshy/manifest.json',list=JSON.parse(await readFile(path,'utf8')),source=await readFile(input);const record={id:'9mm-pistol',source:'9_mm.glb',sha256:createHash('sha256').update(source).digest('hex'),sourceBytes:source.length,webBytes:(await stat('web/assets/meshy/9mm-pistol.glb')).size,palette:'original textures; presentation backdrop removed',triangles:doc.getRoot().listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((n,p)=>n+p.getIndices().getCount()/3,0),0)};await writeFile(path,JSON.stringify([...list.filter(r=>r.id!=='9mm-pistol'),record],null,2)+'\n');
