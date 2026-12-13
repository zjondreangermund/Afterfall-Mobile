"""Master compact CC0 gunshot/reload clips. Source/provenance: audio CREDITS.md."""
import pathlib,subprocess,numpy as np,json,hashlib
out=pathlib.Path('web/assets/audio');out.mkdir(parents=True,exist_ok=True);rate=44100
src=pathlib.Path('work/sound-sources')
def read(name):
 r=subprocess.run(['ffmpeg','-v','error','-i',str(src/name),'-ac','1','-ar',str(rate),'-f','f32le','-'],capture_output=True,check=True)
 a=np.frombuffer(r.stdout,dtype='<f4').copy();nz=np.where(abs(a)>.004)[0]
 if len(nz):a=a[max(0,nz[0]-40):]
 return a

def fit(a,n):
 return np.interp(np.linspace(0,len(a)-1,n),np.arange(len(a)),a)

def emit(name,a):
 a=np.nan_to_num(a);a=a/(max(.001,float(abs(a).max())))*.86
 fade=min(500,len(a));a[-fade:]*=np.linspace(1,0,fade)
 p=out/(name+'.mp3');subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-codec:a','libmp3lame','-b:a','96k',str(p)],input=a.astype('<f4').tobytes(),check=True)
 return {'file':p.name,'duration':round(len(a)/rate,3),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
records=[]
for k in [1,2]:
 shot=read('pistol-shot-'+str(k)+'.wav');tail=read('pistol-tail.mp3');a=np.zeros(int(.85*rate));n=min(len(shot),len(a));a[:n]+=shot[:n];n=min(len(tail),len(a)-int(.08*rate));a[int(.08*rate):int(.08*rate)+n]+=tail[:n]*.16;records.append(emit('pistol-shot-'+str(k),a))
for k in [1,2]:records.append(emit('rifle-shot-'+str(k),read('rifle-shot-'+str(k)+'.opus')))
pistol=read('pistol-reload.opus');records.append(emit('pistol-reload',fit(pistol,int(1.35*rate))))
# Magazine handling followed by the recorded rifle action. Keep the action's
# original pitch rather than slowing a 0.4 s click across the entire reload.
a=np.zeros(int(1.35*rate));base=fit(pistol,int(1.08*rate));a[:len(base)]+=base*.62;cock=read('rifle-reload.opus');offset=int(.94*rate);n=min(len(cock),len(a)-offset);a[offset:offset+n]+=cock[:n]*.75;records.append(emit('rifle-reload',a))
(out/'manifest.json').write_text(json.dumps(records,indent=2)+'\n')
print('Prepared',len(records),'weapon clips;',sum(r['bytes'] for r in records),'bytes')
