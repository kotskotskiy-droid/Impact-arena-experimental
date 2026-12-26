'use strict';
// Assign stable jobs to AI teammates. Only a designated attacker aims at the
// ball; the other cars defend the goal and create open passing lanes.
let footballPlanAt=-1,footballRoles=new Map(),footballJam=0,footballRelease=0,footballPriority=null;
function resetFootballAI(){footballPlanAt=-1;footballRoles=new Map();footballJam=footballRelease=0;footballPriority=null;}
function assignFootballRoles(){
 const ball=sportBall;if(!ball)return;
 if(clock<footballPlanAt&&[...footballRoles.keys()].every(id=>cars.some(c=>c.id===id&&c.alive)))return;
 const old=footballRoles;footballRoles=new Map();footballPlanAt=clock+1.15;
 for(let team=0;team<2;team++){
  const members=cars.filter(c=>c.alive&&c.team===team&&c!==player);if(!members.length)continue;
  const dir=team?-1:1,own=team?W-fieldInset():fieldInset();
  const behindX=ball.x-dir*110;
  const cost=c=>Math.hypot(c.x-behindX,c.y-ball.y)+Math.abs(angleDiff(Math.atan2(ball.y-c.y,ball.x-c.x),c.a))*32+(old.get(c.id)==='striker'?-125:0);
  const striker=[...members].sort((a,b)=>cost(a)-cost(b))[0];footballRoles.set(striker.id,'striker');
  let other=members.filter(c=>c!==striker);
  if(other.length){const keeper=[...other].sort((a,b)=>Math.abs(a.x-own)-(old.get(a.id)==='keeper'?90:0)-Math.abs(b.x-own)+(old.get(b.id)==='keeper'?90:0))[0];footballRoles.set(keeper.id,'keeper');}
  for(let c of other)if(!footballRoles.has(c.id))footballRoles.set(c.id,'support');
 }
}
function footballBot(c,dt,policy){
 const ball=sportBall,iq=botIQ(),agg=botAgg(),speed=Math.hypot(c.vx,c.vy),brainState=brain(c),dir=c.team?-1:1,ownGoal=c.team?W-fieldInset():fieldInset(),otherGoal=W-ownGoal;
 if(!ball||ball.out)return {gas:0,brake:speed>12?.45:0,steer:0};
 assignFootballRoles();
 let role=footballRoles.get(c.id)||'keeper',distance=Math.hypot(c.x-ball.x,c.y-ball.y);
 // During a pinch one striker gets the ball, the rest create space.
 if(footballRelease>0&&role==='striker'&&footballPriority!==c.id)role='yield';
 const lead=clamp(distance/(speed+240),.11,.42),ax=clamp(ball.x+ball.vx*lead,fieldInset()+30,W-fieldInset()-30),ay=clamp(ball.y+ball.vy*lead,fieldInset()+30,H-fieldInset()-30);
 let tx,ty,opts={avoidCars:true,teamOnly:false,speed:(210+agg*70)*policy,stop:false};
 if(role==='keeper'){
  // Goalkeeper tracks the angle of the shot, not the ball itself.
  tx=ownGoal+dir*(135+clamp(Math.abs(ax-ownGoal)-300,0,120)*.55);
  ty=clamp(ay,H/2-180,H/2+180);opts.speed=190;opts.stop=true;
 }else if(role==='support'||role==='yield'){
  const lane=(c.id%2?1:-1);
  tx=clamp(ax+dir*(role==='yield'?-220:170),fieldInset()+110,W-fieldInset()-110);
  ty=clamp(ay+lane*(role==='yield'?255:230),fieldInset()+80,H-fieldInset()-80);opts.stop=true;opts.speed=235;
 }else{
  // Pick a shooting line toward the goal; reach the back of the ball along
  // a curved approach rather than orbiting or pushing directly at opponents.
  let gx=otherGoal-ax,gy=H/2-ay,len=Math.hypot(gx,gy)||1,nx=gx/len,ny=gy/len;
  const longitudinal=(ax-c.x)*nx+(ay-c.y)*ny,lateral=(c.x-ax)*(-ny)+(c.y-ay)*nx,reach=c.spec.length*.5+ball.r;
  const shotHeading=Math.atan2(ny,nx),angle=Math.abs(angleDiff(shotHeading,c.a));
  if(brainState.footballBack>0){brainState.footballBack-=dt;return {gas:0,brake:.9,steer:brainState.side*.55};}
  if(distance<reach+36&&speed<26){brainState.footballStuck=(brainState.footballStuck||0)+dt;if(brainState.footballStuck>.6){brainState.footballStuck=0;brainState.footballBack=.68;return {gas:0,brake:.8,steer:brainState.side*.55};}}else brainState.footballStuck=0;
  const lined=longitudinal>reach*.55&&Math.abs(lateral)<Math.max(45,longitudinal*.45)&&angle<1.1;
  if(lined){tx=ax+nx*125;ty=ay+ny*125;opts.avoidCars=false;opts.speed=(320+agg*55)*policy;opts.boost=angle<.23&&distance>140;const ctl=botSteer(c,tx,ty,dt,opts);if(angle<.45&&distance<190){ctl.gas=1;ctl.brake=0;}return ctl;}
  // Go around the outside if approaching from the wrong side.
  const runup=reach+90;
  let side=Math.abs(lateral)>8?Math.sign(lateral):brainState.side;
  tx=ax-nx*runup;ty=ay-ny*runup;
  if(longitudinal<reach*.35){tx-=ny*side*135;ty+=nx*side*135;opts.speed=190;}
  else if(distance<runup+25&&angle>1.2&&speed<30){brainState.footballBack=.48;return {gas:0,brake:.8,steer:side*.7};}
  opts.speed=Math.min(opts.speed,245);
 }
 return botSteer(c,clamp(tx,M+48,W-M-48),clamp(ty,M+48,H-M-48),dt,opts);
}
function footballUnjam(dt,ball){
 const near=cars.filter(c=>c.alive&&Math.hypot(c.x-ball.x,c.y-ball.y)<c.spec.length*.60+ball.r+30);
 const speed=Math.hypot(ball.vx,ball.vy);
 footballRelease=Math.max(0,footballRelease-dt);
 if(!ball.out&&ball.z<25&&near.length>=2&&speed<48)footballJam+=dt;
 else footballJam=Math.max(0,footballJam-dt*2.4);
 if(footballJam<.85||footballRelease>0)return;
 footballJam=0;footballRelease=2.8;footballPlanAt=-1;assignFootballRoles();
 const candidates=near.filter(c=>footballRoles.get(c.id)==='striker').sort((a,b)=>Math.hypot(a.x-ball.x,a.y-ball.y)-Math.hypot(b.x-ball.x,b.y-ball.y));
 footballPriority=candidates[0]?.id??null;
 // A ball squeezed between bumpers can hop out. Choose the least crowded
 // direction and use a short physical impulse, never teleport the ball.
 let best=0,bestScore=-Infinity;
 for(let i=0;i<12;i++){const a=i*TAU/12,x=ball.x+Math.cos(a)*120,y=ball.y+Math.sin(a)*120;let score=Math.min(...near.map(c=>Math.hypot(x-c.x,y-c.y)));if(x<fieldInset()+35||x>W-fieldInset()-35||y<fieldInset()+35||y>H-fieldInset()-35)score-=180;if(score>bestScore){best=a;bestScore=score;}}
 ball.vx+=Math.cos(best)*155;ball.vy+=Math.sin(best)*155;ball.vz=Math.max(ball.vz,152);ball.z=Math.max(ball.z,12);
 for(const c of near){if(c!==player&&c.id!==footballPriority){let b=brain(c);b.footballBack=.42;b.reverse=.48;}}
}
