"""Generate shared visual/collision placements from the prepared GLBs.
Run before compression. Keeps the jungle route reachable at the player radius.
"""
import json,struct,math,collections,pathlib
import numpy as np
path=pathlib.Path('web/jungle-layout.js');s=path.read_text();J=json.loads(s[s.index('=')+1:].strip().rstrip(';'))
J['walls']=[]
J['assets']=[{'id':'ancient-sentinel','x':-24,'z':18,'y':-.18,'yaw':0,'size':18,'axis':'height'}, {'id':'jungle-stone-arch','x':0,'z':17,'y':-.25,'yaw':0,'size':11,'axis':'width'}, {'id':'research-facility','x':-14,'z':-15,'y':-.35,'yaw':0,'size':14,'axis':'width'}, {'id':'muddy-trail','x':10,'z':29,'y':-.65,'yaw':0,'size':12,'axis':'width'}]
def read(id):
 b=pathlib.Path('web/assets/meshy/'+id+'.glb').read_bytes();n=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+n]);data=b[28+n:]
 def acc(idx):
  a=doc['accessors'][idx];v=doc['bufferViews'][a['bufferView']];dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];dim={'VEC3':3,'SCALAR':1}[a['type']];return np.frombuffer(data,dtype=dt,count=a['count']*dim,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape((-1,dim))
 prim=doc['meshes'][0]['primitives'][0];a=acc(prim['attributes']['POSITION']);i=acc(prim['indices']).reshape(-1);return a.copy(),i
cells=set();footprints=[]
for a in J['assets']:
 p,ids=read(a['id']);lo=p.min(0);hi=p.max(0);d=hi-lo;scale=a['size']/(d[1] if a['axis']=='height' else max(d[0],d[2]));p-=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]);p*=scale;p+=np.array([a['x'],a['y'],a['z']]);footprints.append((a['x'],a['z'],d[0]*scale/2+.6,d[2]*scale/2+.6))
 for tri in p[ids].reshape((-1,3,3)):
  for level in [.5,1.25]:
   if tri[:,1].min()>level or tri[:,1].max()<level:continue
   points=[]
   for i,j in [(0,1),(1,2),(2,0)]:
    u,v=tri[i],tri[j]
    if (u[1]-level)*(v[1]-level)<0:
     t=(level-u[1])/(v[1]-u[1]);points.append(u+(v-u)*t)
   if len(points)!=2:continue
   u,v=points;steps=max(1,math.ceil(np.linalg.norm((v-u)[[0,2]])/.18))
   for t in np.linspace(0,1,steps+1):
    pt=u+(v-u)*t;cells.add((math.floor(pt[0]*2),math.floor(pt[2]*2)))
# Compact adjacent occupied cells in each row.
blocks=[]
for z in sorted({z for _,z in cells}):
 xs=sorted(x for x,zz in cells if zz==z);runs=[]
 for x in xs:
  if runs and x==runs[-1][1]+1:runs[-1][1]=x
  else:runs.append([x,x])
 for l,r in runs:blocks.append({'x':(l+r+1)/4,'z':(z+.5)/2,'sx':(r-l+1)/2,'sz':.5})
J['assetBlocks']=blocks
for name in ['trees','plants','rocks']:
 J[name]=[o for o in J[name] if not any(abs(o['x']-x)<sx and abs(o['z']-z)<sz for x,z,sx,sz in footprints)]
# Validate reachability with the exact movement collider, then relocate any
# pre-existing loot/enemy whose old coordinates now intersect an uploaded mesh.
obs=blocks+[{'x':t['x'],'z':t['z'],'sx':t['r']*2,'sz':t['r']*2} for t in J['trees']]+[{'x':r['x'],'z':r['z'],'sx':r['sx']*.78,'sz':r['sz']*.78} for r in J['rocks']]
def blocked(x,z):return abs(x)>44.65 or abs(z)>44.65 or any(abs(x-b['x'])<b['sx']/2+.35 and abs(z-b['z'])<b['sz']/2+.35 for b in obs)
start=(0,74);seen={start};queue=collections.deque([start])
while queue:
 x,z=queue.popleft()
 for n in [(x+1,z),(x-1,z),(x,z+1),(x,z-1)]:
  if n not in seen and not blocked(n[0]/2,n[1]/2):seen.add(n);queue.append(n)
for o in J['loot']+J['enemies']:
 n=min(seen,key=lambda n:(n[0]/2-o['x'])**2+(n[1]/2-o['z'])**2);o['x'],o['z']=n[0]/2,n[1]/2
assert (0,-80) in seen,'Extraction disconnected'
path.write_text('window.AZ_JUNGLE='+json.dumps(J,separators=(',',':'))+';\n')
pathlib.Path('web/JUNGLE-QA.json').write_text(json.dumps({'version':'0.6.0','mapMeters':[90,90],'models':len(J['assets'])+6,'assetColliderRuns':len(blocks),'reachableGridCells':len(seen),'allLootReachable':True,'extractionReachable':True,'playerRadius':.35},indent=2)+'\n')
print('Shared model collision:',len(blocks),'runs;',len(seen),'reachable cells')
