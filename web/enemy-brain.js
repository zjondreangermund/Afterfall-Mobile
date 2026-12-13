// Gameplay owns the state/timers. Rendering consumes the same pose; animation
// never advances movement, visibility checks or damage on its own.
(function(root){
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function turn(e,yaw,dt){e.yaw+=Math.max(-dt*3.8,Math.min(dt*3.8,wrap(yaw-e.yaw)));}
 function enter(e,state){e.state=state;e.stateTime=0;}
 function create(e){return Object.assign(e,{state:'patrol',stateTime:0,y:0,walkSpeed:0,travel:0,bodyRaise:0,lock:0,attackHit:false});}
 function alertFromHit(e,player){
  e.aggroTime=20;e.lastKnownX=player.x;e.lastKnownZ=player.z;e.lock=0;
  if(e.state!=='jump'&&e.state!=='recover')enter(e,'alert');
 }
 function step(e,player,dt,world){
  if(!e.state)create(e);dt=Math.min(.05,Math.max(0,dt));e.stateTime+=dt;e.hit=Math.max(0,(e.hit||0)-dt);e.walkSpeed=0;e.aggroTime=Math.max(0,(e.aggroTime||0)-dt);
  const dx=player.x-e.x,dz=player.z-e.z,dist=Math.hypot(dx,dz),visible=dist<(e.aggroTime>0?45:15)&&world.clearLine(e.x,e.z,player.x,player.z),flying=e.type==='wasp';if(visible){e.lastKnownX=player.x;e.lastKnownZ=player.z;}
  function walk(tx,tz,speed){const dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz);if(d<.15)return;turn(e,Math.atan2(dx,dz),dt);const beforeX=e.x,beforeZ=e.z;world.move(e,dx/d*speed*dt,dz/d*speed*dt,.62);const moved=Math.hypot(e.x-beforeX,e.z-beforeZ);e.walkSpeed=moved/Math.max(dt,.001);e.travel+=moved;}
  if(flying){e.y=1.5+Math.sin(world.clock*1.6+e.offset)*.08;if(visible){turn(e,Math.atan2(dx,dz),dt);if(dist>5.5)walk(player.x,player.z,1.8);e.cd-=dt;if(dist<10&&e.cd<=0){e.cd=2;world.damage(8,e);}}else walk(e.homeX+Math.sin(world.clock*.25+e.offset)*2,e.homeZ+Math.cos(world.clock*.25+e.offset)*2,.75);return;}
  if(e.state==='patrol'){
   e.y=0;e.bodyRaise=Math.max(0,e.bodyRaise-dt*2);
   if(visible){enter(e,'alert');e.lock=0;}else walk(e.homeX+Math.sin(world.clock*.22+e.offset)*3,e.homeZ+Math.cos(world.clock*.18+e.offset)*3,.85);
  }else if(e.state==='alert'){
   // Plant every foot, extend the bent knees and keep watching the target.
   e.y=0;e.bodyRaise=Math.min(1,e.bodyRaise+dt*1.8);
   if(!visible){enter(e,'search');e.lock=0;}else{turn(e,Math.atan2(dx,dz),dt);e.lock+=dt;if(e.lock>=(e.aggroTime>0?.50:1.15)&&e.bodyRaise>=.95){
    if(dist<=12&&Math.abs(wrap(Math.atan2(dx,dz)-e.yaw))<.2){e.launchX=e.x;e.launchZ=e.z;const length=Math.min(11.5,dist);e.landX=e.x+dx/Math.max(dist,.01)*length;e.landZ=e.z+dz/Math.max(dist,.01)*length;e.attackHit=false;e.jumpDuration=.65+length*.022;e.jumpHeight=Math.min(2.2,1.2+length*.09);enter(e,'crouch');}
    else if(dist>12)enter(e,'stalk');
   }}
  }else if(e.state==='stalk'){
   e.y=0;e.bodyRaise=Math.max(.15,e.bodyRaise-dt*1.5);
   if(!visible)enter(e,'search');else if(dist<=11){enter(e,'alert');e.lock=0;}else walk(player.x,player.z,1.35);
  }else if(e.state==='crouch'){
   e.bodyRaise=Math.max(-.55,e.bodyRaise-dt*6);e.y=0;
   // Loss of sight cancels the committed jump until the actual launch.
   if(!visible){enter(e,'search');e.lock=0;}else if(e.stateTime>=.26)enter(e,'jump');
  }else if(e.state==='jump'){
   const t=Math.min(1,e.stateTime/(e.jumpDuration||.75)),targetX=e.launchX+(e.landX-e.launchX)*t,targetZ=e.launchZ+(e.landZ-e.launchZ)*t;
   world.move(e,targetX-e.x,targetZ-e.z,.62);e.y=4*(e.jumpHeight||1.6)*t*(1-t);e.bodyRaise=.1;
   if(!e.attackHit&&t>.4&&t<.95&&e.y<.85&&Math.hypot(player.x-e.x,player.z-e.z)<1.25&&world.clearLine(e.x,e.z,player.x,player.z)){e.attackHit=true;world.damage(18,e);}
   if(t>=1){e.y=0;enter(e,'recover');}
  }else if(e.state==='recover'){
   e.y=0;e.bodyRaise=-.3*(1-Math.min(1,e.stateTime/.8));if(e.stateTime>.95){enter(e,visible?'alert':'patrol');e.lock=0;}
  }else if(e.state==='search'){
   e.y=0;e.bodyRaise=Math.max(0,e.bodyRaise-dt*1.3);if(visible){enter(e,'alert');e.lock=0;}else if(e.aggroTime>0&&Number.isFinite(e.lastKnownX))walk(e.lastKnownX,e.lastKnownZ,1.25);else if(e.stateTime>1.3)enter(e,'patrol');
  }
 }
 root.AFEnemyBrain={create,step,alertFromHit};
})(typeof window==='undefined'?globalThis:window);
