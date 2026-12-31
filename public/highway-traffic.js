'use strict';
// Original top-down road vehicles: tractor and semitrailer are separately
// articulated and collide at their actual footprints.
function makeHighwayTruck(id,x,lane,cabType,trailerType,color){
 const t=makeCar(id,x,roadY(x,lane),Math.atan(roadSlope(x)),'f250');
 t.spec={...t.spec,length:cabType==='hood'?132:106,width:50,mass:8,armor:1.40};
 t.truck=true;t.cabType=cabType;t.trailerType=trailerType;t.traffic=true;t.color=color;t.lane=lane;t.cruise=146+(id%5)*9;t.vx=t.cruise;t.vy=t.cruise*roadSlope(x);
 const len=trailerType==='tank'?245:265,L=t.spec.length/2+3+len*.5;
 const trailer=makeCar(-id,x-Math.cos(t.a)*L,t.y-Math.sin(t.a)*L,t.a,'f250');trailer.spec={...trailer.spec,length:len,width:51,mass:15,armor:1.6};trailer.traffic=true;trailer.truckTrailer=true;trailer.color=trailerType==='tank'?'#b5bec4':'#d7d4c9';trailer.vx=t.vx;trailer.vy=t.vy;t.trailer=trailer;return t;
}
function iaTruckPin(t){return t.iaFifthWheel||t.tanker||t.iaDesertChase? t.spec.length*.5-17:t.spec.length*.5+3;}
function iaTrailerPin(t){return t.trailer.spec.length*.5-(t.iaFifthWheel||t.tanker||t.iaDesertChase?22:0);}
function iaTruckLink(t,reset=false){const v=t.trailer,h=iaTruckPin(t),l=iaTrailerPin(t);v.hitchX=t.x-Math.cos(t.a)*h;v.hitchY=t.y-Math.sin(t.a)*h;if(reset){v.a=t.a;v.iaHitchYaw=0;v.vx=t.vx;v.vy=t.vy;}v.x=v.hitchX-Math.cos(v.a)*l;v.y=v.hitchY-Math.sin(v.a)*l;}
function iaArticulatedTrailer(t,dt){
 const v=t.trailer,oldX=v.x,oldY=v.y,oldA=v.a,h=iaTruckPin(t),l=iaTrailerPin(t),hx=t.x-Math.cos(t.a)*h,hy=t.y-Math.sin(t.a)*h,d=Math.max(.001,dt);
 const hvx=(hx-(v.hitchX??(v.x+Math.cos(v.a)*l)))/d,hvy=(hy-(v.hitchY??(v.y+Math.sin(v.a)*l)))/d,axle=l+v.spec.length*.32;
 const forward=hvx*Math.cos(v.a)+hvy*Math.sin(v.a),side=-hvx*Math.sin(v.a)+hvy*Math.cos(v.a),grip=clamp(t.customGrip||1,.12,1),speed=Math.hypot(t.vx,t.vy);
 // Inertial lag at the trailer axle, with lateral tyre saturation. A pin constrains position, not direction.
 const target=clamp(side/Math.max(15,axle)*(.84*grip+.13),-2.2,2.2);
 v.iaHitchYaw=lerp(v.iaHitchYaw||0,target,1-Math.exp(-dt*(3.2+grip*2.4)));
 v.a+=v.iaHitchYaw*dt;const joint=angleDiff(v.a,t.a),limit=1.48;
 if(Math.abs(joint)>limit){v.a=t.a+Math.sign(joint)*limit;v.iaHitchYaw=angleDiff(v.a,oldA)/d;}
 iaTruckLink(t);v.vx=(v.x-oldX)/d;v.vy=(v.y-oldY)/d;v.yawRate=angleDiff(v.a,oldA)/d;
 const fx=Math.cos(t.a),fy=Math.sin(t.a),u=t.vx*fx+t.vy*fy,prev=t.iaJointU??u,delta=u-prev; t.iaJointU=u;
 // Trailer mass resists acceleration and carries momentum during braking; never apply a lock-dependent brake.
 if(t.truckPlayer){const pull=clamp(delta,-16,16)*.23, lateral=clamp(side*.10,-24,24)*dt;
 t.vx-=fx*pull- fy*lateral;t.vy-=fy*pull+fx*lateral; t.yawRate+=clamp(-side*.0018,-.13,.13)*dt;
 const drag=Math.exp(-dt*(.018+Math.abs(joint)*.018));t.vx*=drag;t.vy*=drag;}
 v.rearSlip=clamp(Math.abs(side)/Math.max(25,speed)*.8,0,1);
 chassisState(v);suspensionStep(v,clamp(delta*.07,-.45,.45),clamp(v.yawRate*.70+side*.004,-.85,.85),{spring:17,damping:5.5},dt);v.cool=Math.max(0,v.cool-dt);
}
function updateHighwayTrailer(t,dt){
 if(t.trailer&&(t.iaFifthWheel||t.tanker||t.iaDesertChase||t.truckPlayer))return iaArticulatedTrailer(t,dt);
 const v=t.trailer;if(!v)return;const hitch=t.spec.length*.5+3,x=t.x-Math.cos(t.a)*hitch,y=t.y-Math.sin(t.a)*hitch;
 const px=v.x,py=v.y,prevA=v.a,L=v.spec.length*.5,axle=v.spec.length*.86;
 // No sideways teleport: angular speed follows the hitch velocity and the
 // no-lateral-slip axle constraint. The pin stays exactly attached.
 const hx=v.hitchX??(v.x+Math.cos(v.a)*L),hy=v.hitchY??(v.y+Math.sin(v.a)*L);
 const hvx=(x-hx)/Math.max(dt,.001),hvy=(y-hy)/Math.max(dt,.001);
 const grip=t.tanker?.8:1, rate=(-Math.sin(v.a)*hvx+Math.cos(v.a)*hvy)/axle*grip,limit=t===player?1.16:t.tanker?.66:.56;
 // The pin is an unpowered joint. Inertia and tyres determine trailer orientation.
 v.iaHitchYaw=lerp(v.iaHitchYaw||0,rate,1-Math.exp(-dt*(t.tanker?7:10)));v.a+=clamp(v.iaHitchYaw,-1.8,1.8)*dt;v.a=t.a+clamp(angleDiff(v.a,t.a),-limit,limit);
 v.x=x-Math.cos(v.a)*L;v.y=y-Math.sin(v.a)*L;v.hitchX=x;v.hitchY=y;
 v.vx=(v.x-px)/Math.max(dt,.001);v.vy=(v.y-py)/Math.max(dt,.001);v.yawRate=angleDiff(v.a,prevA)/Math.max(dt,.001);chassisState(v);suspensionStep(v,clamp((Math.hypot(v.vx,v.vy)- (v.iaPrevSpeed||Math.hypot(v.vx,v.vy)))*.03,-.35,.35),clamp(v.yawRate*.45,-.55,.55),{spring:22,damping:7},dt);v.iaPrevSpeed=Math.hypot(v.vx,v.vy);v.cool=Math.max(0,v.cool-dt);
 if(t===player){const articulation=Math.abs(angleDiff(t.a,v.a)),drag=Math.exp(-dt*(.012+articulation*articulation*.68));t.vx*=drag;t.vy*=drag;if(articulation>.95){t.yawRate*=Math.exp(-dt*2.5);}}
}
function drawTruckWheel(g,x,y,len=13,w=6){g.fillStyle='#11171a';g.fillRect(x-len/2,y-w/2,len,w);g.fillStyle='#4a545b';g.fillRect(x-len*.32,y-w*.26,len*.64,w*.52);}
function truckBox(g,x,y,w,h,rad,fill,stroke='#1b2228'){g.beginPath();g.roundRect(x,y,w,h,rad);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=.9;g.strokeStyle=stroke;g.stroke();}}
function drawHighwayTruck(g,t){
 const v=t.trailer;if(!v)return;const L=v.spec.length/2,B=v.spec.width/2;
 g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.translate(v.x,v.y);g.rotate(v.a);g.transform(1,0,0,1,0,(v.roll||0)*3);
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
 g.fillStyle=iaTruckRunning(t)?'#dc4235':'#593331';g.fillRect(-L-1,-B+3,3,8);g.fillRect(-L-1,B-11,3,8);
 g.fillStyle='#d9dce0';g.fillRect(-L-1,-5,2,10);if(v.marks?.length)drawDamage(g,v.marks);
 g.restore();
 if(t.iaFifthWheel||t.tanker||t.iaDesertChase||t.truckPlayer){g.save();g.beginPath();g.rect(-100000,-100000,200000,200000);g.save();g.translate(v.x,v.y);g.rotate(v.a);g.rect(-L,-B,L*2,B*2);g.restore();g.clip('evenodd');iaDrawTruckCab(g,t);g.restore();}else iaDrawTruckCab(g,t);
 iaTruckRoofShadows(g,t);
 if(t.traffic||t.tanker||t.truck)iaTruckMarkers(g,t,false);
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
 t.maxHp=t.hp=105;t.truckPlayer=true;t.iaFifthWheel=true;t.spec.length+=32;t.spec.turn*=1.23;t.trailer.x=t.x-Math.cos(t.a)*(t.spec.length*.5+3+t.trailer.spec.length*.5);t.trailer.y=t.y-Math.sin(t.a)*(t.spec.length*.5+3+t.trailer.spec.length*.5);t.trailer.a=t.a;t.trailer.vx=t.trailer.vy=0;iaTruckLink(t,true);t.trailer.hp=105;t.spawnShield=1.8;t.trailer.spawnShield=1.8;t.stats=player.stats;return t;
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

// Images sampled from the actual Peterbilt 379 (Overdrive, Doug Schwartz),
// Kenworth K100 (Overdrive, Twin Pine Farm / TruckPaper) photographs.
// Panel photographs are cropped to painted material, not a pasted perspective vehicle.
const iaTruckPhotoData=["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"];
const iaTruckPhotos=iaTruckPhotoData.map(s=>{if(typeof Image!=='function')return null;const i=new Image();i.onload=()=>{if(typeof v34InvalidateCache==='function')v34InvalidateCache();};i.src='data:image/jpeg;base64,'+s;return i;});
function iaTruckTexture(g,index,x,y,w,h,alpha=.72){const im=iaTruckPhotos[index];if(!im?.complete||!im.naturalWidth)return;g.save();g.globalAlpha*=alpha;g.drawImage(im,x,y,w,h);g.restore();}
function iaDrawTruckCab(g,t){
 const C=t.spec.length/2,D=t.spec.width/2,hood=t.cabType==='hood',ken=hood&&(t.iaTruckStyle==='kenworth'||(!t.iaTruckStyle&&(t.id??0)%2===1)),newFrame=!!(t.iaFifthWheel||t.tanker||t.iaDesertChase||t.truckPlayer),nose=C-1,back=-C+3,frontAxle=hood?C-15:C-23,rearAxle=-C+13,cabFront=hood?C-(ken?40:35):C-3,cabBack=newFrame?cabFront-(hood?37:43):hood?-C*.30:-C*.02,sleeperBack=cabBack-(newFrame?10:15);
 g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.translate(t.x,t.y);g.rotate(t.a);g.transform(1,0,0,1,-(t.pitch||0)*2,(t.roll||0)*3);
 if(!iaSolarMaskReady)truckBox(g,back+3,-D+5,C*2-5,D*2,3,'#0b10175c',null);
 // Separate chassis, dual drive wheels and fifth-wheel.
 for(const y of [-7,7])truckBox(g,back,y-2,C*2-4,4,1,'#30373a');
 for(const x of [rearAxle,rearAxle+15,frontAxle]){g.fillStyle='#454c4e';g.fillRect(x-2,-D+4,4,D*2-8);for(const side of [-1,1]){drawTruckWheel(g,x,side*(D-3),15,9);if(x!==frontAxle)drawTruckWheel(g,x,side*(D-10),15,6);}}
 for(const side of [-1,1]){const y=side*(D*.60)-5;const tx=newFrame?sleeperBack-28:cabBack-14;truckBox(g,tx,y,25,10,4,'#a2a9a6','#555c5d');g.fillStyle='#d9dfdc';g.fillRect(tx+4,y+2,17,2);}
 truckBox(g,back+3,-11,19,22,4,'#545b5d','#242829');g.fillStyle='#151a1c';g.fillRect(back+7,-2,12,4);if(!newFrame)truckBox(g,-C-4,-4,11,8,2,'#727c80');
 // A narrow hood and independent fenders are distinctive conventional tractors.
 if(hood){
  for(const side of [-1,1]){const y=side*(D-8)-7;truckBox(g,cabFront+4,y,nose-cabFront-6,14,5,t.color);g.fillStyle='#b9c6c9';g.fillRect(nose-5,y+3,3,8);}
  const grad=g.createLinearGradient(0,-D,0,D);grad.addColorStop(0,'#547480');grad.addColorStop(.4,t.color);grad.addColorStop(1,'#374e59');
  truckBox(g,cabFront,-D*.48,nose-cabFront,D*.96,3,grad);iaTruckTexture(g,ken?4:0,cabFront+3,-D*.42,nose-cabFront-6,D*.84,.92);
  g.strokeStyle='#c1d0d1';g.lineWidth=.8;g.beginPath();g.moveTo(cabFront+3,0);g.lineTo(nose-3,0);g.stroke();
  truckBox(g,nose-4,-D*.46,5,D*.92,1,'#a8b3b8');for(let y=-D*.4;y<D*.4;y+=2){g.fillStyle='#3b4549';g.fillRect(nose-3,y,3,.6);}if(ken)iaTruckTexture(g,5,nose-4,-D*.44,4,D*.88,.95);
 }
 // Cabover: short broad cab, large two-pane windscreen, not a full-length box.
 const gradient=g.createLinearGradient(0,-D,0,D);gradient.addColorStop(0,'#637986');gradient.addColorStop(.18,t.color);gradient.addColorStop(.72,t.color);gradient.addColorStop(1,'#48525a');
 truckBox(g,sleeperBack,-D+2,cabFront-sleeperBack,D*2-4,4,gradient);
 if(hood)iaTruckTexture(g,1,sleeperBack+3,-D+5,Math.max(5,cabFront-sleeperBack-12),D*2-10,.80);
 const winX=cabFront-10;truckBox(g,winX,-D+4,9,D*2-8,2,'#233e4d','#6f8790');g.fillStyle='#8fa7b0';g.fillRect(winX+1,-D+7,2,D*2-14);g.fillStyle='#263a46';g.fillRect(winX,-.7,9,1.4);
 g.strokeStyle='#263137';g.lineWidth=.8;g.beginPath();g.moveTo(cabBack,-D+4);g.lineTo(cabBack,D-4);g.stroke();
 if(!hood){truckBox(g,nose-4,-D*.64,4,D*1.28,1,'#8c9a9e');for(let y=-D*.59;y<D*.59;y+=2)g.fillStyle='#414d51',g.fillRect(nose-3,y,2,.65);}
 for(const side of [-1,1]){const y=side*(D+2);g.strokeStyle='#879297';g.lineWidth=1.4;g.beginPath();g.moveTo(winX+2,side*(D-1));g.lineTo(winX-1,y+side*3);g.stroke();truckBox(g,winX-4,y+side*2-2,6,4,1,'#47575e');truckBox(g,cabBack-3,side*(D-3)-2,6,4,1,'#b8c5c6');g.fillStyle='#ffce6f';g.fillRect(cabFront-2,side*(D-6)-1,2,2);}
 truckBox(g,nose-1,-D+1,3,D*2-2,1,'#cad3d4');g.fillStyle=iaTruckRunning(t)?(iaTruckHighBeam(t)?'#ffffff':'#fff7cb'):'#77766a';g.fillRect(nose-1,-D+4,3,7);g.fillRect(nose-1,D-11,3,7);
 if(t.marks?.length)drawDamage(g,t.marks);g.restore();
}
function iaParkedTruckParts(o){
 const cabover=o.type.startsWith('cabover'),r=MAP_OBJECTS[o.type][1],len=cabover?100:132,tl=2*r-len-3,a=(o.rot||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a),cx=o.x+(r-len/2)*co,cy=o.y+(r-len/2)*si;
 const h=cx-Math.cos(a)*(len/2+3),k=cy-Math.sin(a)*(len/2+3),seed=((Math.floor(o.x*3+o.y*7)%7)+7)%7,ta=a+([0,0,0,-.10,.12,-.17,.18][seed]||0),v={x:h-Math.cos(ta)*tl/2,y:k-Math.sin(ta)*tl/2,a:ta,spec:{length:tl,width:51},color:'#c3c6be'};
 return {x:cx,y:cy,a,spec:{length:len,width:50},id:seed,iaTruckStyle:seed%2?'kenworth':'peterbilt',cabType:cabover?'cabover':'hood',trailerType:o.type.endsWith('Tank')?'tank':'box',color:cabover?'#8c5850':'#597b8a',trailer:v,alive:true};
}

// Amber running lights use actual articulated part coordinates, not the cab's transform.
function iaTruckMarkerPoints(t){
 const out=[],add=(p,x,y)=>{const co=Math.cos(p.a),si=Math.sin(p.a);out.push([p.x+x*co-y*si,p.y+x*si+y*co]);};
 const C=t.spec.length/2,D=t.spec.width/2,F=t.cabType==='hood'?C-35:C-3;
 for(const y of [-D*.46,0,D*.46])add(t,F-13,y);
 for(const side of [-1,1]){if(t.iaFifthWheel||t.tanker||t.truckPlayer||t.iaDesertChase){const front=t.cabType==='hood'?C-(t.iaTruckStyle==='kenworth'?40:35):C-3,back=front-(t.cabType==='hood'?37:43)-10;add(t,front-4,side*(D-3));add(t,back-16,side*D*.76);}else for(const x of [F-4,-C*.28,-C+12])add(t,x,side*(D-2));const v=t.trailer;if(v){const L=v.spec.length/2,B=v.spec.width/2,count=Math.max(3,Math.round(v.spec.length/42));for(let i=0;i<count;i++)add(v,-L+10+(2*L-20)*i/(count-1),side*(B-2));}}
 return out;
}
function iaTruckRunning(t){return t.alive&&!t.tankerStopped&&!t.lightsOff&&!t.tankerEscaped;}
function iaTruckHazard(t){return !t.tankerEscaped&&(!t.alive||t.tankerStopped);}
function iaTruckHazardOn(t){return iaTruckHazard(t)&&Math.floor(clock/.45)%2===0;}
function iaTruckHighBeam(t){const d=clock-(t.iaTruckWarnAt??-100);return !iaTruckHazard(t)&&(d>=0&&d<1.5?(d<.5||d>=1):!!t.highBeam);}
function iaTruckHazardPoints(t){
 const pos=[],add=(p,x,y)=>{const co=Math.cos(p.a),si=Math.sin(p.a);pos.push([p.x+x*co-y*si,p.y+x*si+y*co]);};
 for(const side of [-1,1]){add(t,t.spec.length/2-3,side*(t.spec.width/2-4));if(t.trailer)add(t.trailer,-t.trailer.spec.length/2+3,side*(t.trailer.spec.width/2-4));else add(t,-t.spec.length/2+3,side*(t.spec.width/2-4));}return pos;
}
function iaTruckMarkers(g,t,night){
 const running=iaTruckRunning(t),hazard=iaTruckHazardOn(t);if(!running&&!hazard)return;
 g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';
 for(const [x,y] of hazard?iaTruckHazardPoints(t):iaTruckMarkerPoints(t)){
  if(night&&(!v34DiskMayTouchView(x,y,8)||!v34Clear(player.x,player.y,x,y,player,t)))continue;
  if(night){g.globalCompositeOperation='screen';sv32Pool(g,x,y,hazard?10:5,hazard?.85:.55,'#ffad31');g.globalCompositeOperation='source-over';}
  g.fillStyle=night?'#ffe6a1':'#eba93e';g.beginPath();g.arc(x,y,hazard?2.15:night?1.55:1.25,0,TAU);g.fill();
 }
 g.restore();
}
// Render physical parts whenever in view. Darkness is applied afterwards;
// visibility must not depend on whether a lamp happens to hit a sample point.
function iaTruckVisible(t){if(t===player)return true;if(t.tankerEscaped||t.sv32Gone)return false;return [t,t.trailer].some(p=>p&&v34DiskMayTouchView(p.x,p.y,Math.hypot(p.spec.length,p.spec.width)/2+8));}
function iaTruckCutIn(t,p){
 if(!p?.alive||p===t||iaTruckHazard(t)||t.roadblock)return false;
 const co=Math.cos(t.a),si=Math.sin(t.a),dx=p.x-t.x,dy=p.y-t.y,da=p.a-t.a,cl=Math.abs(Math.cos(da)),sl=Math.abs(Math.sin(da));
 const x=dx*co+dy*si,y=-dx*si+dy*co,hl=(p.spec.length*cl+p.spec.width*sl)/2,hw=(p.spec.length*sl+p.spec.width*cl)/2;
 const gap=x-hl-t.spec.length/2,metres=3.6/SPEED_KMH;
 return x>t.spec.length/2&&gap<=2*metres&&gap>=-3*metres&&Math.abs(y)<t.spec.width/2+hw&&t.vx*co+t.vy*si>5/SPEED_KMH;
}
function iaTruckWarnTick(t,p){
 const near=iaTruckCutIn(t,p),was=t.iaTruckCutIn;t.iaTruckCutIn=near;
 if(near&&!was&&clock-(t.iaTruckWarnAt??-100)>=3.6){t.iaTruckWarnAt=clock;iaTruckHorn(t);}
}
function iaTruckHorn(t){
 if(!settings.soundEnabled||!audioCtx||!audioMaster||audioCtx.state!=='running')return;
 try{
  const start=audioCtx.currentTime,dist=Math.hypot(t.x-player.x,t.y-player.y),vol=.19/(1+dist/450);
  for(const [delay,duration] of [[0,1.7],[2.2,.3],[2.7,.3]]){
   const at=start+delay,end=at+duration,amp=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1150;filter.Q.value=.55;
   amp.gain.setValueAtTime(.0001,at);amp.gain.linearRampToValueAtTime(vol,at+.008);amp.gain.setValueAtTime(vol,end-Math.min(.095,duration*.32));amp.gain.exponentialRampToValueAtTime(.0001,end);
   filter.connect(amp).connect(audioMaster);
   for(const [freq,level] of [[155,.58],[207,.42]]){const osc=audioCtx.createOscillator(),mix=audioCtx.createGain();osc.type='sawtooth';osc.frequency.setValueAtTime(freq,at);mix.gain.value=level;osc.connect(mix).connect(filter);osc.start(at);osc.stop(end+.01);osc.onended=()=>{osc.disconnect();mix.disconnect();if(freq===207){filter.disconnect();amp.disconnect();}};}
  }
 }catch(e){console.warn('truck horn',e);}
}

function iaTruckShadowShapes(t){
 const out=[],add=(p,cx,hx,hy,h,rounded=false)=>{const co=Math.cos(p.a),si=Math.sin(p.a),x=p.x+cx*co,y=p.y+cx*si;
  let pts;if(rounded){const r=Math.min(hx,hy),z=hx-r;pts=[];for(let i=0;i<=6;i++){const a=-Math.PI/2+i*Math.PI/6;pts.push([z+r*Math.cos(a),r*Math.sin(a)]);}for(let i=0;i<=6;i++){const a=Math.PI/2+i*Math.PI/6;pts.push([-z+r*Math.cos(a),r*Math.sin(a)]);}}else pts=[[-hx,-hy],[hx,-hy],[hx,hy],[-hx,hy]];
  out.push({x,y,a:p.a,hx,hy,r:Math.hypot(hx,hy),height:h,vehicle:t,part:p,pts:pts.map(([u,v])=>[x+u*co-v*si,y+u*si+v*co])});};
 const L=t.spec.length/2,B=t.spec.width/2,hood=t.cabType==='hood',F=hood?L-35:L-3,back=hood?-L*.30-15:-L*.02-15;
 add(t,(F+back)/2,(F-back)/2,B-2,38);if(hood)add(t,(F+L-1)/2,(L-1-F)/2,B*.48,22);
 add(t,(-L+4+back)/2,Math.max(2,(back+L-4)/2),B-5,6);
 const v=t.trailer;if(v){const a=v.spec.length/2,b=v.spec.width/2,tank=t.trailerType==='tank';add(v,0,a-(tank?3:0),b-(tank?4:0),43,tank);}
 return out;
}

function iaTruckRoofShadows(g,t){
 if(matchMode!=='custom'||!iaSolarMaskReady||!customRun?.survival)return;
 const sun=iaSolarLight();if(sun.strength<=.001)return;
 const shapes=iaTruckShadowShapes(t),roofs=shapes.filter(p=>p.height>=20),trace=pts=>{for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);g.closePath();};
 // A lower surface only receives the shadow from the portion above its own height.
 for(const roof of roofs){g.save();g.beginPath();trace(roof.pts);g.clip();g.beginPath();let hit=false;
  for(const p of roofs){if(p.part===roof.part||p.height<=roof.height)continue;const delta=p.height-roof.height,top=p.pts.map(([x,y])=>[x+sun.dx*delta,y+sun.dy*delta]);iaSolarSweep(g,p.pts,top);hit=true;}
  if(hit){g.fillStyle='rgba(15,23,33,'+iaSolarOpacity+')';g.fill();}g.restore();
 }
}
