import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,weld,meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import {readFile,writeFile,stat} from 'node:fs/promises';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const base='web/assets/meshy/',report=JSON.parse(await readFile(base+'manifest.json','utf8'));
for(const r of report){if((process.argv.includes('--environment-only')&&!/arch|facility|sentinel|trail|arachnid/.test(r.id))||r.id==='9mm-pistol'||(process.argv.includes('--characters-only')&&!/operative|vanguard/.test(r.id)))continue;const p=base+r.id+'.glb',d=await io.read(p);await d.transform(weld(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'high'}));await io.write(p,d);r.webBytes=(await stat(p)).size;console.log(r.id,r.webBytes);}

if(!process.argv.includes('--characters-only'))for(const id of ['jungle-tree-mid','jungle-tree-far']){const p=base+id+'.glb';try{const d=await io.read(p);await d.transform(weld(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'high'}));await io.write(p,d);console.log(id,(await stat(p)).size);}catch(e){if(e.code!=='ENOENT')throw e;}}
await writeFile(base+'manifest.json',JSON.stringify(report,null,2)+'\n');
