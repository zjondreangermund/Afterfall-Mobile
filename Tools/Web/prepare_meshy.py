"""Blender: bake vertex colours and mobile meshes from the ten supplied GLBs.
Usage: blender -b --python Tools/Web/prepare_meshy.py -- <upload-directory>
The source uploads are retained unchanged; output paths are repo relative.
"""
import bpy, numpy as np, os, sys, json, hashlib
src=os.path.abspath(sys.argv[sys.argv.index('--')+1]);out=os.path.abspath('web/assets/meshy');os.makedirs(out,exist_ok=True)
items=[('Frontier_Operative','frontier-operative',60000,'character'),('Rugged_Vanguard','rugged-vanguard',60000,'character'),('Jungle_Stone_Arch','jungle-stone-arch',110000,'stone'),('Overgrown_Research_Facility','research-facility',180000,'facility'),('Ancient_Jungle_Sentinel','ancient-sentinel',120000,'tree'),('Muddy_Jungle_Trail','muddy-trail',80000,'trail'),('Ironclad_Arachnid','ironclad-arachnid',50000,'robot'),('Iron_Wasp_Gunship','iron-wasp-gunship',30000,'drone'),('Iron_Viper_Carbine','iron-viper-carbine',15000,'weapon')]
def rgb(h):return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])**2.2
report=[]
if '--environment-only' in sys.argv:items=[i for i in items if i[3] in ('stone','facility','tree','trail','robot')]
if '--characters-only' in sys.argv:items=[i for i in items if i[3]=='character']
for key,slug,target,kind in items:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 p=os.path.join(src,'Meshy_AI_'+key+'_20261213_generate.glb');bpy.ops.import_scene.gltf(filepath=p)
 o=next(o for o in bpy.context.selected_objects if o.type=='MESH');bpy.context.view_layer.objects.active=o
 before=len(o.data.polygons);mod=o.modifiers.new('Mobile silhouette','DECIMATE');mod.ratio=min(1,target/max(1,before));bpy.ops.object.modifier_apply(modifier=mod.name)
 m=o.data
 for poly in m.polygons:poly.use_smooth=True
 n=len(m.vertices);a=np.empty(n*3,dtype=np.float32);m.vertices.foreach_get('co',a);a=a.reshape((-1,3));lo=a.min(0);hi=a.max(0);v=(a-lo)/(hi-lo);x=v[:,0];y=v[:,2];z=v[:,1]
 normals=np.empty(n*3,dtype=np.float32);m.vertices.foreach_get('normal',normals);normals=normals.reshape((-1,3));up=normals[:,2]
 noise=(np.sin(a[:,0]*89+np.sin(a[:,1]*19)*3)*np.cos(a[:,2]*53)+np.sin(a[:,1]*43+a[:,2]*27))*.04
 c=np.tile(rgb('666b60'),(n,1));metal=.0;rough=.88
 def paint(mask,color):c[mask]=rgb(color)
 if kind=='character':
  c[:]=rgb('586342' if slug=='rugged-vanguard' else '384e56');paint(y<.16,'292d2b');paint((y>.16)&(y<.49),'626448' if slug=='rugged-vanguard' else '4b5050');paint((y>.5)&(y<.80)&(abs(x-.5)<.25),'62543b' if slug=='rugged-vanguard' else '26383b');paint((y>.845)&(y<.94)&(abs(x-.5)<.15)&(z<.40),'b18062');paint((y>.80)&(y<.845)&(abs(x-.5)<.075)&(z<.35),'b18062');paint((y>.93)&(abs(x-.5)<.16),'45372b');paint((y>.39)&(y<.58)&(abs(x-.5)>.32),'33332b');paint((y>.46)&(y<.50),'39362c');paint((y>.46)&(y<.83)&(z>.68)&(abs(x-.5)<.27),'776343' if slug=='rugged-vanguard' else '725b43');rough=.82
 elif kind=='tree':
  c[:]=rgb('65503b');paint(y>.57,'335936');paint((y>.59)&(up>.28),'56753c');paint((y>.45)&(y<.61)&(up>.65),'475c31');paint((y<.13)&(up>.35),'4c6134')
 elif kind in ('stone','facility'):
  c[:]=rgb('858b7e' if kind=='stone' else '8c958b');paint((up>.38)&(noise>-.025),'4b653a');paint((y<.1)&(noise<.01),'665b45');
  if kind=='facility':paint((y>.40)&(y<.45),'3c5353');paint((y>.9)&(abs(x-.8)<.12),'566767')
 elif kind=='trail':
  c[:]=rgb('65513b');paint((y>.23)&(up>.18),'4c6539');paint(y>.51,'3b6438');paint((y<.24)&(up>.6),'7a6547')
 elif kind in ('robot','drone'):
  c[:]=rgb('4b5452');paint((y>.45)&(up>.25),'6c754f' if kind=='robot' else '626e5c');paint(y<.24,'272e2c');paint((abs(x-.5)<.20)&(y>.45)&(y<.58)&(z<.22),'b16a32');metal=.65;rough=.52
 elif kind=='weapon':
  c[:]=rgb('343f40');paint((y<.48)&(x>.57),'766c4f');paint((y>.57)&(x<.55),'525e5c');paint(x<.2,'252b2b');metal=.65;rough=.47
 shade=np.clip(1+noise*2.2,.72,1.23);c=np.clip(c*shade[:,None],0,1);cols=np.c_[c,np.ones(n)]
 attr=m.color_attributes.new(name='Colour',type='FLOAT_COLOR',domain='POINT');attr.data.foreach_set('color',cols.reshape(-1));m.color_attributes.active_color=attr
 mat=bpy.data.materials.new(slug);mat.use_nodes=True;nodes=mat.node_tree.nodes;bs=nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='Colour';mat.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color']);m.materials.clear();m.materials.append(mat)
 o.name=slug;bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
 dest=os.path.join(out,slug+'.glb');bpy.ops.export_scene.gltf(filepath=dest,export_format='GLB',use_selection=True,export_materials='EXPORT')
 report.append({'id':slug,'source':os.path.basename(p),'sha256':hashlib.sha256(open(p,'rb').read()).hexdigest(),'sourceBytes':os.path.getsize(p),'triangles':len(m.polygons),'sourceTriangles':before,'palette':kind})
 print('PREPARED',slug,len(m.polygons),flush=True)
manifest=os.path.join(out,'manifest.json')
if ('--characters-only' in sys.argv or '--environment-only' in sys.argv) and os.path.exists(manifest):
 old=json.load(open(manifest));updates={r['id']:r for r in report};report=[updates.get(r['id'],r) for r in old]
open(manifest,'w').write(json.dumps(report,indent=2)+'\n')
