"""Render the actual supplied character geometry for front/back identification."""
import bpy,os
from mathutils import Vector
for slug in ['frontier-operative','rugged-vanguard']:
 for side,eye in [('front',(2.5,-6,2.3)),('back',(-2.5,6,2.3))]:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  bpy.ops.import_scene.gltf(filepath=os.path.abspath('web/assets/meshy/'+slug+'.glb'))
  objs=[o for o in bpy.context.selected_objects if o.type=='MESH'];coords=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box];lo=Vector([min(v[k] for v in coords) for k in range(3)]);hi=Vector([max(v[k] for v in coords) for k in range(3)]);scale=1.85/(hi.z-lo.z)
  for o in objs:o.scale*=scale;o.location.z-=lo.z*scale
  bpy.ops.object.camera_add(location=eye);cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.95))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.25;bpy.context.scene.camera=cam
  for location,energy,size in [(tuple(Vector(eye)*.5+Vector((0,0,3))),500,4),((3,-2,3),170,3)]:
   bpy.ops.object.light_add(type='AREA',location=location);light=bpy.context.object;light.data.energy=energy;light.data.size=size;light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
  sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False;sc.world.color=(.22,.26,.25);sc.render.resolution_x=480;sc.render.resolution_y=560;sc.render.resolution_percentage=100;sc.render.film_transparent=True;sc.render.filepath=os.path.abspath('work/'+slug+'-'+side+'.png');bpy.ops.render.render(write_still=True)
