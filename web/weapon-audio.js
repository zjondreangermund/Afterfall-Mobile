// Recorded, hosted weapon effects. Unlock the AudioContext from a user gesture;
// decode once and overlap independent one-shots rather than restarting an <audio>.
(function(root){
 const files={pistol1:'pistol-shot-1.mp3',pistol2:'pistol-shot-2.mp3',rifle1:'rifle-shot-1.mp3',rifle2:'rifle-shot-2.mp3',pistolReload:'pistol-reload.mp3',rifleReload:'rifle-reload.mp3'};
 function create({contextFactory,fetcher=typeof fetch==='function'?fetch.bind(root):null,storage=root.localStorage,onState=()=>{}}={}){
  let context=null,master=null,ready=null,muted=false,shotIndex=0,reloadVoice=null,playedShots=0,playedReloads=0;const buffers=new Map(),voices=new Set();
  try{muted=storage?.getItem('afterzone_muted')==='1';}catch{}
  const raw=fetcher?Promise.all(Object.entries(files).map(async([id,name])=>{const r=await fetcher('/assets/audio/'+name+'?v=10');if(!r.ok)throw Error(name+' HTTP '+r.status);return [id,await r.arrayBuffer()];})):Promise.resolve([]);raw.catch(()=>{});
  function state(){return {supported:!!(contextFactory||root.AudioContext||root.webkitAudioContext),ready:buffers.size===6,muted,voices:voices.size,playedShots,playedReloads};}
  function ensure(){if(context)return context;const Factory=contextFactory||(()=>new(root.AudioContext||root.webkitAudioContext)({latencyHint:'interactive'}));context=Factory();master=context.createGain();master.gain.value=muted?0:.75;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-10;limiter.knee.value=10;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.15;master.connect(limiter);limiter.connect(context.destination);return context;}
  function unlock(){try{const ctx=ensure();if(ctx.state==='suspended')ctx.resume().catch(()=>{});if(!ready)ready=raw.then(async items=>{await Promise.all(items.map(async([id,bytes])=>buffers.set(id,await ctx.decodeAudioData(bytes.slice(0)))));onState(state());return true;}).catch(e=>{onState({...state(),error:e.message});return false;});return ready;}catch(e){onState({...state(),error:e.message});return Promise.resolve(false);}}
  function play(id,{gain=1,rate=1,duration=null}={}){if(!context||muted||!buffers.has(id))return null;while(voices.size>=10){const old=voices.values().next().value;old.stop();voices.delete(old);}const source=context.createBufferSource(),g=context.createGain();source.buffer=buffers.get(id);source.playbackRate.value=duration?source.buffer.duration/duration:rate;g.gain.value=gain;source.connect(g);g.connect(master);source.onended=()=>{voices.delete(source);source.disconnect();g.disconnect();if(reloadVoice===source)reloadVoice=null;};voices.add(source);source.start();return source;}
  function shot(weapon){unlock();const pistol=weapon==='9mm-pistol';shotIndex=(shotIndex+1)%2;const voice=play((pistol?'pistol':'rifle')+(shotIndex+1),{gain:pistol?.78:.90,rate:1+(shotIndex?-.012:.012)});if(voice)playedShots++;return voice;}
  function reload(weapon,duration=1.35){unlock();if(reloadVoice){reloadVoice.stop();reloadVoice=null;}reloadVoice=play(weapon==='9mm-pistol'?'pistolReload':'rifleReload',{gain:.85,duration});if(reloadVoice)playedReloads++;return reloadVoice;}
  function stopReload(){if(reloadVoice){reloadVoice.stop();reloadVoice=null;}}
  function setMuted(value){muted=!!value;try{storage?.setItem('afterzone_muted',muted?'1':'0');}catch{}if(master)master.gain.value=muted?0:.75;onState(state());}
  return {unlock,shot,reload,stopReload,setMuted,state,async test(weapon){const ok=await unlock();if(ok)shot(weapon);return ok;}};
 }
 root.AFWeaponAudio={create,files};
})(typeof window==='undefined'?globalThis:window);
