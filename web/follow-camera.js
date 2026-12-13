(function(root){
 const norm=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d);};
 function create(){let eye=null,lastOrigin=null;return {reset(){eye=null;lastOrigin=null;},update(player,{aim=0,crouch=false,portrait=false,dt=1/60,resolve=null}={}){
  const yaw=player.yaw,pitch=player.pitch,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[-Math.cos(yaw),0,Math.sin(yaw)],pivot=[player.x,1.46-(crouch?.18:0)+(player.y||0),player.z],distance=(portrait?3.9:4.2)-aim*1.75,shoulder=(portrait?.40:.62)*(1-aim*.35);
  const wanted=pivot.map((v,i)=>v-forward[i]*distance+right[i]*shoulder+(i===1?.30*(1-aim):0));wanted[1]=Math.max(.55,wanted[1]);
  if(!eye||!lastOrigin||Math.hypot(pivot[0]-lastOrigin[0],pivot[2]-lastOrigin[2])>3)eye=wanted.slice();
  const blend=1-Math.exp(-18*Math.min(.05,dt));eye=eye.map((v,i)=>v+(wanted[i]-v)*blend);if(resolve)eye=resolve(pivot,eye);lastOrigin=pivot;
  // Converge toward a point well in front of the shoulders. The reticle ray,
  // weapon pose and shot all use this same target.
  const target=pivot.map((v,i)=>v+forward[i]*28),direction=norm(target.map((v,i)=>v-eye[i]));return {eye:eye.slice(),target,direction};
 }};}
 root.AFFollowCamera={create};
})(typeof window==='undefined'?globalThis:window);
