'use strict';
// Original top-down road vehicles: tractor and semitrailer are separately
// articulated and collide at their actual footprints.
function makeHighwayTruck(id,x,lane,cabType,trailerType,color){
 const t=makeCar(id,x,roadY(x,lane),Math.atan(roadSlope(x)),'f250');
 t.spec={...t.spec,length:cabType==='hood'?132:106,width:50,mass:2.6,armor:1.40};
 t.truck=true;t.cabType=cabType;t.trailerType=trailerType;t.traffic=true;t.color=color;t.lane=lane;t.cruise=146+(id%5)*9;t.vx=t.cruise;t.vy=t.cruise*roadSlope(x);
 const len=trailerType==='tank'?245:265,L=t.spec.length/2+3+len*.5;
 const trailer=makeCar(-id,x-Math.cos(t.a)*L,t.y-Math.sin(t.a)*L,t.a,'f250');trailer.spec={...trailer.spec,length:len,width:51,mass:4.3,armor:1.6};trailer.traffic=true;trailer.truckTrailer=true;trailer.color=trailerType==='tank'?'#b5bec4':'#d7d4c9';trailer.vx=t.vx;trailer.vy=t.vy;t.trailer=trailer;return t;
}
function updateHighwayTrailer(t,dt){
 const v=t.trailer;if(!v)return;const hitch=t.spec.length*.5+3,x=t.x-Math.cos(t.a)*hitch,y=t.y-Math.sin(t.a)*hitch;
 const px=v.x,py=v.y,prevA=v.a,L=v.spec.length*.5,axle=v.spec.length*.86;
 // No sideways teleport: angular speed follows the hitch velocity and the
 // no-lateral-slip axle constraint. The pin stays exactly attached.
 const hx=v.hitchX??(v.x+Math.cos(v.a)*L),hy=v.hitchY??(v.y+Math.sin(v.a)*L);
 const hvx=(x-hx)/Math.max(dt,.001),hvy=(y-hy)/Math.max(dt,.001);
 const rate=(-Math.sin(v.a)*hvx+Math.cos(v.a)*hvy)/axle,limit=t===player?1.16:.56;
 v.a+=clamp(rate,-1.8,1.8)*dt;v.a=t.a+clamp(angleDiff(v.a,t.a),-limit,limit);
 v.x=x-Math.cos(v.a)*L;v.y=y-Math.sin(v.a)*L;v.hitchX=x;v.hitchY=y;
 v.vx=(v.x-px)/Math.max(dt,.001);v.vy=(v.y-py)/Math.max(dt,.001);v.yawRate=angleDiff(v.a,prevA)/Math.max(dt,.001);v.cool=Math.max(0,v.cool-dt);
 if(t===player){const articulation=Math.abs(angleDiff(t.a,v.a)),drag=Math.exp(-dt*(.012+articulation*articulation*.68));t.vx*=drag;t.vy*=drag;if(articulation>.95){t.yawRate*=Math.exp(-dt*2.5);}}
}
function drawTruckWheel(g,x,y,len=13,w=6){g.fillStyle='#11171a';g.fillRect(x-len/2,y-w/2,len,w);g.fillStyle='#4a545b';g.fillRect(x-len*.32,y-w*.26,len*.64,w*.52);}
function truckBox(g,x,y,w,h,rad,fill,stroke='#1b2228'){g.beginPath();g.roundRect(x,y,w,h,rad);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=.9;g.strokeStyle=stroke;g.stroke();}}
function drawHighwayTruck(g,t){
 const v=t.trailer;if(!v)return;const L=v.spec.length/2,B=v.spec.width/2;
 g.save();g.translate(v.x,v.y);g.rotate(v.a);
 if(!iaSolarMaskReady)truckBox(g,-L+3,-B+4,L*2,B*2,4,'#10161b75',null);
 for(let x of [-L+16,-L+30,-L+44])for(let side of [-1,1])drawTruckWheel(g,x,side*(B-2),13,8);
 if(t.trailerType==='tank'){
  truckBox(g,-L+2,-B+2,L*2-4,B*2-4,4,'#39434b');
  const grad=g.createLinearGradient(0,-B,0,B);grad.addColorStop(0,'#59646b');grad.addColorStop(.25,'#d4dce0');grad.addColorStop(.46,'#f0f5f5');grad.addColorStop(.78,'#818f97');grad.addColorStop(1,'#45535c');
  truckBox(g,-L+3,-B+4,L*2-6,B*2-8,B-4,grad,'#69747d');
  for(const x of [-L*.48,0,L*.48]){g.fillStyle='#58646b';g.fillRect(x-1,-B+5,2,B*2-10);truckBox(g,x-5,-5,10,10,5,'#9fa8ac','#5b646b');}
  g.fillStyle='#c1cbd0';g.fillRect(-L+7,-B+3,L*2-14,1.5);
 }else{
  const grad=g.createLinearGradient(0,-B,0,B);grad.addColorStop(0,'#a5a9a8');grad.addColorStop(.18,v.color);grad.addColorStop(.8,v.color);grad.addColorStop(1,'#868e90');truckBox(g,-L,-B,L*2,B*2,3,grad,'#5a6366');
  g.strokeStyle='#969b99';g.lineWidth=.65;for(let x=-L+12;x<L-4;x+=8){g.beginPath();g.moveTo(x,-B+4);g.lineTo(x,B-4);g.stroke();}
  g.strokeStyle='#60676a';g.strokeRect(-L+3,-B+3,5,B*2-6);
 }
 g.fillStyle='#dc4235';g.fillRect(-L-1,-B+3,3,8);g.fillRect(-L-1,B-11,3,8);
 g.fillStyle='#d9dce0';g.fillRect(-L-1,-5,2,10);if(v.marks?.length)drawDamage(g,v.marks);
 g.restore();
 const C=t.spec.length/2,D=t.spec.width/2,hood=t.cabType==='hood';g.save();g.translate(t.x,t.y);g.rotate(t.a);
 if(!iaSolarMaskReady)truckBox(g,-C+2,-D+4,C*2,D*2,4,'#0a101879',null);
 truckBox(g,-C-5,-6,10,12,2,'#555e62');
 for(let x of [C-10,-C+12])for(let side of [-1,1])drawTruckWheel(g,x,side*(D-2),15,8);
 truckBox(g,-C+1,-D+5,C*2-2,D*2-10,5,'#262c31');const roofStart=hood?-C+8:-C+4,roofEnd=hood?C-24:C-7;
 const grad=g.createLinearGradient(0,-D,0,D);grad.addColorStop(0,'#727b81');grad.addColorStop(.17,t.color);grad.addColorStop(.78,t.color);grad.addColorStop(1,'#45505a');
 truckBox(g,roofStart,-D+2,roofEnd-roofStart,D*2-4,4,grad);
 truckBox(g,roofEnd-9,-D+4,9,D*2-8,2,'#192c37','#637d88');
 if(hood){truckBox(g,roofEnd,-D+4,C-roofEnd,D*2-8,5,t.color);g.strokeStyle='#89959c';g.lineWidth=1.2;g.beginPath();g.moveTo(roofEnd+4,0);g.lineTo(C-4,0);g.stroke();}else{truckBox(g,C-8,-D+3,8,D*2-6,2,'#52616a');}
 g.fillStyle='#d4d8d6';g.fillRect(C-2,-D+3,3,8);g.fillRect(C-2,D-11,3,8);g.fillRect(C,-D+12,2,D*2-24);
 g.fillStyle='#273139';g.fillRect(roofEnd-6,-D-4,6,4);g.fillRect(roofEnd-6,D,6,4);if(t.marks?.length)drawDamage(g,t.marks);if(!t.alive){g.fillStyle='#22283194';g.fillRect(-C,-D,C*2,D*2);}
 g.restore();
}
function collideHighwayPlayer(p,other){
 for(const part of p.truck?[p,p.trailer]:[p]){if(!part||!other||part.spawnShield>0||Math.abs(other.x-part.x)>(other.spec.length+part.spec.length)*.65+10||Math.abs(other.y-part.y)>other.spec.width+part.spec.width+18)continue;
  if(part===p)collide(p,other);
  else{const vx=part.vx,vy=part.vy,hp=part.hp;collide(part,other);const loss=Math.max(0,hp-part.hp),dx=part.vx-vx,dy=part.vy-vy;p.vx+=dx*.25;p.vy+=dy*.25;p.yawRate+=clamp((-Math.sin(p.a)*dx+Math.cos(p.a)*dy)*.0025,-.4,.4);if(loss>0){damage(p,loss*.95,other,{x:part.x,y:part.y});part.hp=105;part.alive=true;p.cool=Math.max(.25,p.cool);}}
 }
}
function highwayTrafficContact(p,t){
 const parts=t.truck?[t,t.trailer]:[t];
 for(const v of parts){if(!v)continue;const old=p.hp;collideHighwayPlayer(p,v);if(t.truck&&v!==t&&p.hp<old){t.vx*=.88;t.cool=.35;t.laneAt=clock+1.2;if(!v.alive){t.alive=false;t.hp=0;}}}
}
function makePlayerHighwayTruck(st){
 const t=makeHighwayTruck(0,st.truckX,st.side>0?4:0,st.number%2?'hood':'cabover',st.number%2?'box':'tank',settings.color);
 t.x=st.truckX;t.y=st.truckY;t.a=Math.atan(roadSlope(t.x));t.vx=t.vy=0;t.traffic=false;t.spec={...t.spec,model:'Тягач',engine:'truck',drive:'RWD',mass:3.5,armor:VEHICLES.f250.armor,speed:300,boost:300,accel:550,turn:VEHICLES.f250.turn*.65};
 t.maxHp=t.hp=105;t.truckPlayer=true;t.trailer.x=t.x-Math.cos(t.a)*(t.spec.length*.5+3+t.trailer.spec.length*.5);t.trailer.y=t.y-Math.sin(t.a)*(t.spec.length*.5+3+t.trailer.spec.length*.5);t.trailer.a=t.a;t.trailer.vx=t.trailer.vy=0;t.trailer.hp=105;t.spawnShield=1.8;t.trailer.spawnShield=1.8;t.stats=player.stats;return t;
}
function addTruckPolice(h){
 const p=player;for(let i=0;i<2;i++){
  let q=i===0?h.police:h.police2;
  if(!q?.car?.alive){const x=p.x-350-i*120,lane=i===0?3:1,c=makeCar(i===0?9:8,x,roadY(x,lane),Math.atan(roadSlope(x)),'caprice');c.traffic=true;c.police=true;c.color='#e6e8ea';c.spec={...c.spec,mass:1.48,armor:1.05};c.vx=90;q={car:c,phase:'chase',stopped:0,escape:0,visible:true,person:1,door:0,ramAt:0,hits:0};}
  q.phase='chase';q.visible=true;q.ramAt=clock+3+i*2;q.ramUntil=0;if(i)h.police2=q;else h.police=q;
 }
}
function truckPoliceTick(q,index,dt){
 if(!q||!q.car.alive||!player.alive)return;
 const p=player,c=q.car,speed=Math.hypot(p.vx,p.vy),side=index===0?1:-1;
 const fx=Math.cos(p.a),fy=Math.sin(p.a),rx=-fy,ry=fx,dist=Math.hypot(p.x-c.x,p.y-c.y);
 if(clock>q.ramAt&&dist<235){q.ramUntil=clock+1.55;q.ramAt=clock+6+iaGameRand()*5;}
 const pressing=clock<(q.ramUntil||0),along=pressing?0:index===0?26:-58,flank=pressing?9:p.spec.width*.5+c.spec.width*.5+17;
 policeMotion(q,p.x+fx*along+rx*side*flank+p.vx*.19,p.y+fy*along+ry*side*flank+p.vy*.19,dt,122/SPEED_KMH);
 const old=p.hp;const contact=Math.hypot(c.x-p.x,c.y-p.y)<(p.spec.width+c.spec.width)*.53+4;collideHighwayPlayer(p,c);if(pressing&&contact&&p.hp===old&&c.alive&&p.cool<=0){damage(p,5,c,{x:c.x,y:c.y});p.cool=.4;c.cool=.4;}if(p.hp<old){q.hits++;q.ramUntil=0;}
}
// Intro and pursuit use a single patrol car. The intro leaves the same car
// behind; pursuit is activated only after one continuous second stopped.
function initHighwayPolice(h){
 const x=ROAD_START+390,y=roadCenter(x)+ROAD_HALF+43,c=makeCar(7,x,y,0,'caprice');
 c.traffic=true;c.police=true;c.color='#e6e8ea';c.spec={...c.spec,mass:1.48,armor:1.05};c.vx=c.vy=0;
 h.intro={time:0,duration:3.85,passed:false};h.police={car:c,phase:'intro',stopped:0,escape:0,visible:true,person:0,door:0,ramAt:0,hits:0};
 player.vx=278;player.vy=278*roadSlope(player.x);player.gear=3;player.rpm=4100;player.throttle=.75;player.clutch=1;
}
function policeMotion(q,x,y,dt,limit){
 const c=q.car;if(!c.alive)return;
 const speed=Math.hypot(c.vx,c.vy),dx=x-c.x,dy=y-c.y,dist=Math.hypot(dx,dy);
 let heading=Math.atan2(dy,dx),goal=Math.min(limit,Math.max(0,dist*2.2));
 // Use forward look-ahead against the same articulated traffic and scenery.
 const h=highway,fx=Math.cos(c.a),fy=Math.sin(c.a);
 if(h&&q.phase!=='intro'&&q.phase!=='depart'){
  const obs=[...h.traffic.flatMap(t=>[t,t.trailer].filter(Boolean)),...h.cones.filter(o=>!o.hit).map(o=>({...o,spec:{length:15,width:15},a:0})),...highwayBranches(h).flatMap(b=>b.objects.map(o=>({...o,spec:{length:o.r*2,width:o.r*2},a:0})))];
  let near=Infinity,avoid=0;
  for(const o of obs){if(o===c)continue;const ox=o.x-c.x,oy=o.y-c.y,along=ox*fx+oy*fy,lat=-ox*fy+oy*fx,r=o.spec.width*.5+c.spec.width*.5+8,L=o.spec.length*.5;
   if(along>0&&along<120+speed*.48+L&&Math.abs(lat)<r&&along-L<near){near=along-L;avoid=-(Math.sign(lat)||((c.id%2)?1:-1))*(1-Math.min(.9,Math.max(0,near)/260))*.85;}}
  if(near<Infinity){heading+=avoid;goal=Math.min(goal,Math.max(40,near*2));}
 }
 const angle=angleDiff(heading,c.a);c.a+=clamp(angle,-2.4*dt,2.4*dt);goal*=1-Math.min(.72,Math.abs(angle)*.25);
 const targetVX=Math.cos(c.a)*goal,targetVY=Math.sin(c.a)*goal;
 const dvx=targetVX-c.vx,dvy=targetVY-c.vy,l=Math.hypot(dvx,dvy),step=Math.min(1,235*dt/Math.max(1,l));c.vx+=dvx*step;c.vy+=dvy*step;c.x+=c.vx*dt;c.y+=c.vy*dt;
 c.cool=Math.max(0,c.cool-dt);c.flash=Math.max(0,c.flash-dt);
}
function highwayIntroTick(dt){
 const h=highway,i=h.intro,q=h.police,c=q.car,p=player;if(!i||i.time>=i.duration)return false;
 i.time=Math.min(i.duration,i.time+dt);
 // Fixed cinematic path and speed: no player control until the camera releases.
 const oldX=p.x;p.x+=278*dt;p.y=roadY(p.x,2);p.a=Math.atan(roadSlope(p.x));p.vx=(p.x-oldX)/dt;p.vy=p.vx*roadSlope(p.x);
 if(!i.passed&&p.x>=c.x+12){i.passed=true;notify('ПОЛИЦИЯ · ПРЕВЫШЕНИЕ СКОРОСТИ');}
 q.person=clamp((i.time-1.52)/.78,0,1);q.door=Math.sin(Math.PI*clamp((i.time-1.94)/.63,0,1));
 if(i.time>2.57){policeMotion(q,c.x+220,roadY(c.x,4),dt,170);q.phase='depart';}
 if(i.time>=i.duration){h.start=p.x;h.maxX=p.x;h.distance=0;h.seconds=0;q.phase='depart';q.stopped=0;notify('ПОГОНЯ · НЕ ОСТАНАВЛИВАЙСЯ');}
 return true;
}
function highwayPoliceTick(dt){
 const h=highway,q=h.police,p=player,c=q.car;if(!p.alive)return;
 if(p.truckPlayer){if(!h.police2)addTruckPolice(h);truckPoliceTick(q,0,dt);truckPoliceTick(h.police2,1,dt);}
 else if(c.alive){
  const speed=Math.hypot(p.vx,p.vy),gap=p.x-c.x;
  q.stopped=speed<12?q.stopped+dt:0;
  if(q.phase==='depart'||q.phase==='distant'){policeMotion(q,Math.max(c.x+120,p.x-300),roadY(c.x,2),dt,90/SPEED_KMH);if(q.stopped>=1||gap<250){q.phase='chase';notify('ПОЛИЦИЯ ДОГОНЯЕТ!');}}
  else if(q.phase==='backoff'){policeMotion(q,p.x-135,p.y,dt,110/SPEED_KMH);if(clock>=q.ramAt)q.phase='chase';}
  else{policeMotion(q,p.x+p.vx*.3,p.y+p.vy*.1,dt,110/SPEED_KMH);let old=p.hp;collideHighwayPlayer(p,c);if(p.hp<old){q.hits++;q.phase='backoff';q.ramAt=clock+2.1;}}
 }
 const patrols=[q,h.police2].filter(Boolean);
 for(const v of patrols){const cop=v.car;v.visible=Math.abs(cop.x-p.x)<2000;
  if(!cop.alive){if(!v.dead){v.dead=true;notify('ПАТРУЛЬ РАЗБИТ');}cop.vx*=Math.exp(-4*dt);cop.vy*=Math.exp(-4*dt);cop.x+=cop.vx*dt;cop.y+=cop.vy*dt;}
  for(const t of h.traffic)for(const part of [t,t.trailer])if(part&&Math.hypot(part.x-cop.x,part.y-cop.y)<(part.spec.length+cop.spec.length)*.7)collide(cop,part);
  for(const o of h.cones){if(!o.hit&&Math.abs((o.x-cop.x)*Math.cos(cop.a)+(o.y-cop.y)*Math.sin(cop.a))<cop.spec.length*.5+8&&Math.abs(-(o.x-cop.x)*Math.sin(cop.a)+(o.y-cop.y)*Math.cos(cop.a))<cop.spec.width*.5+8){o.hit=true;cop.vx*=.93;cop.vy*=.93;damage(cop,1,null,o);spark(o.x,o.y,5,'#ffab50',65);}}
  for(const b of highwayBranches(h))if(cop.x>b.x0-150&&cop.x<b.x1+150){for(const o of b.objects)if(Math.hypot(cop.x-o.x,cop.y-o.y)<o.r+cop.spec.length)collideObstacle(cop,o);if(b.parked&&!b.used)for(const t of [b.parked,b.parked.trailer])if(Math.hypot(cop.x-t.x,cop.y-t.y)<(cop.spec.length+t.spec.length)*.75)collide(cop,t);}
  if(!cop.alive)collideHighwayPlayer(p,cop);
 }
 if(patrols.length===2&&Math.hypot(patrols[0].car.x-patrols[1].car.x,patrols[0].car.y-patrols[1].car.y)<110)collide(patrols[0].car,patrols[1].car);
}
function drawHighwayPolice(g,h,now=performance.now(),q=h.police){
 if(!q?.visible)return;const c=q.car;drawHeadlights(g,c,now);drawCar(c);
 g.save();g.translate(c.x,c.y);g.rotate(c.a);const B=c.spec.width/2,L=c.spec.length/2;
 // Distinctive livery, lightbar, and the driver's articulated door.
 g.fillStyle='#2b5276';for(let side of [-1,1])g.fillRect(-L*.47,side===-1?-B+1:B-4,L*.95,3);
 g.fillStyle='#29496a';g.fillRect(-7,-B*.73,12,B*1.46);g.fillStyle='#eef0e8';g.font='bold 6px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('POLICE',-1,0);
 const flashing=c.alive&&q.phase!=='intro',pulse=Math.sin(now*.014)>0;
 g.fillStyle='#202a30';g.fillRect(3,-B*.77,5,B*1.54);
 for(let side of [-1,1]){let color=side<0?'#3f9dff':'#ff493e';g.shadowColor=color;g.shadowBlur=flashing&&(pulse===(side<0))?11:0;g.fillStyle=flashing&&(pulse===(side<0))?color:side<0?'#2c5c94':'#943c36';g.fillRect(3,side<0?-B*.73:2,5,B*.60);}
 g.shadowBlur=0;
 if(q===h.police&&q.door>.02&&h.intro.time<h.intro.duration){g.save();g.translate(L*.12,-B);g.rotate(q.door*-.95);truckBox(g,-L*.45,-3,L*.45,6,1,'#dbe2e5','#34424d');g.restore();}
 if(q===h.police&&h.intro.time<2.39){const f=q.person,x=lerp(-5,L*.08,f),y=lerp(-B-28,-B-5,f),stride=Math.sin(h.intro.time*19)*2.5*f;g.save();g.translate(x,y);g.fillStyle='#152532';g.fillRect(-3,-2+stride,2,6);g.fillRect(1,-2-stride,2,6);truckBox(g,-5,-5,10,9,3,'#244863','#17242f');g.fillStyle='#ddb9a0';g.beginPath();g.arc(0,-4,3.3,0,TAU);g.fill();g.fillStyle='#243b51';g.fillRect(-3,-7,6,2);if(f<.18){g.fillStyle='#b0bdc2';g.fillRect(-2,-13,5,7);g.fillStyle='#111a21';g.fillRect(-1,-15,3,3);}g.restore();}
 g.restore();
 if(c.alive){g.save();g.translate(c.x,c.y);g.rotate(-view.rotation);g.fillStyle='#18222a';g.fillRect(-24,-c.spec.length*.5-8,48,4);g.fillStyle='#78aaff';g.fillRect(-24,-c.spec.length*.5-8,48*c.hp/100,4);g.restore();}

}
