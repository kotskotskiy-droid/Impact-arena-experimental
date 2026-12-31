'use strict';
// One deterministic encounter per straight desert map. Scripted convoy is kept
// separate from traffic AI and collision damage so the scripted hit happens once.
function iaDesertTestMap(id){
 const r=customRun;if(!r?.survival)return null;r.generated??={};if(r.generated[id])return r.generated[id];
 let m;if(id==='ia-desert-entry'){m=sv711DesertLayout(id,SURV_RANGE);m.iaDesertKind='entry';}
 else if(id==='ia-desert-plain'||id==='ia-desert-city'){m=iaDesertTerrain(v34Layout(id,SURV_RANGE,id==='ia-desert-city'?'сетка':null));if(id==='ia-desert-city'){m.iaDesertKind='city';m.name='Город в пустыне · тест';}}
 else return null;
 return r.generated[id]=m;
}
function iaDesertStunTick(p,dt){
 const q=p.iaDesertStun;if(!q)return false;q.t+=dt;const f=clamp(q.t/.18,0,1);p.y=lerp(q.from,q.to,1-(1-f)**2);p.vx=p.vy=p.yawRate=0;if(q.t>=.4-1e-8)delete p.iaDesertStun;return true;
}
function iaDesertRoad(m){if(!m.desert||m.sv717Grave)return null;return m.roads?.find(r=>r.type==='asphalt'&&r.lanes>=3&&r.p.length>=2&&r.p.every(p=>Math.abs(p.y-r.p[0].y)<1)&&Math.abs(r.p.at(-1).x-r.p[0].x)>50*SV32_M+750);}
function iaDesertEventTick(r,dt){
 const m=r.map,p=player,road=iaDesertRoad(m);if(!road||!p.alive)return;
 const lo=Math.min(road.p[0].x,road.p.at(-1).x),hi=Math.max(road.p[0].x,road.p.at(-1).x),y=road.p[0].y,hw=road.width/2,d=m.iaDesertEncounter??(m.iaDesertEncounter={phase:'count',distance:0,lastX:p.x});
 if(d.phase==='done'){
  const repair=!!p.sv32Changing,on=p.x>lo&&p.x<hi&&Math.abs(p.y-y)<hw-p.spec.width/2;
  if(!repair)d.repairLatch=false;
  if(!repair||!on||d.repairLatch)return;
  d.repairLatch=true;d.repeat=true;d.phase='count';d.distance=50*SV32_M;d.lastX=p.x;d.dir=Math.cos(p.a)>=0?1:-1;
 }
 if(d.phase==='count'){
  const dx=p.x-d.lastX,dir=Math.sign(p.vx),on=p.x>lo&&p.x<hi&&Math.abs(p.y-y)<hw-p.spec.width/2&&Math.abs(p.vx)>3/SPEED_KMH&&Math.abs(p.vy)<Math.abs(p.vx)*.35;
  if(on&&dir&&(!d.dir||d.dir===dir)&&dx*dir>=0)d.distance+=Math.min(Math.abs(dx),Math.abs(p.vx)*dt*2+2);else d.distance=0;d.dir=dir;d.lastX=p.x;
  if(!d.repeat&&(d.distance<50*SV32_M||!on))return;
  const travel=d.repeat?(Math.cos(p.a)>=0?1:-1):dir;d.dir=travel;d.x=travel>0?hi:lo;if(d.repeat){const dist=Math.max(69/SPEED_KMH*2.9,view.w/(2*view.s)+100);d.x=clamp(p.x+travel*dist,lo,hi);}
  if(d.repeat){const lanes=road.lanes||4,w=road.width/lanes,idx=clamp(Math.floor((p.y-y+hw)/w),0,lanes-1),next=idx===0?1:idx===lanes-1?idx-1:idx+(p.y<y?-1:1);d.y=y-hw+(next+.5)*w;}else d.y=y+clamp(p.y-y,-hw+35,hw-35);d.end=travel>0?lo:hi;
  const a=travel>0?Math.PI:0,speed=69/SPEED_KMH,co=Math.cos(a);
  const t=makeCar(9101,d.x,d.y,a,'pickup');t.spec={...t.spec,model:'Цистерна',length:132,width:52,mass:8,armor:2,engine:'truck',drive:'RWD',height:1.6,wheelbase:.66};t.hp=t.maxHp=100;t.color='#9babae';t.truck=true;t.iaDesertChase=true;t.cabType='cabover';t.trailerType='tank';t.lightsOff=false;t.vx=co*speed;t.vy=0;t.spawnShield=0;iaTankerAlign(t);
  const v=t.trailer,b=makeCar(9102,v.x-co*(v.spec.length/2+6*SV32_M+VEHICLES.coupe.length/2),v.y,a,'coupe');b.color='#743e35';b.iaDesertChase=true;b.lightsOff=false;b.spawnShield=0;b.vx=co*speed;b.vy=0;survEquip(b);b.equipment.left=survItem('rifle');b.equipment.roof=survItem('fogBar');b.svBarEnabled=true;b.alert=false;b.hp=b.maxHp=100;b.traffic=true;t.traffic=true;
  cars.push(t,b);d.phase='run';d.t=0;d.truck=t;d.bmw=b;d.nextShot=0;d.nextHorn=0;d.steeringQueue=[];d.warned=!!d.repeat;d.warning=null;d.hit=!!d.repeat;d.followBrake=false;sv32LightCache.stamp=-1;return;
 }
 const t=d.truck,b=d.bmw;if(!t||!b){d.phase='done';return;}const speed=69/SPEED_KMH,dir=-d.dir,old=t.x;d.t+=dt;
 const remain=(d.end-t.x)*dir,turn=clamp((460-remain)/320,0,1),base=dir>0?0:Math.PI,targetY=d.repeat?d.y:y+(d.y-y)*(1-turn)+Math.sin(turn*Math.PI)*55;
 const desired=base+clamp((targetY-t.y)*dir/170,-.23,.23);const yaw=clamp(angleDiff(desired,t.a)/Math.max(dt,.001),-.7,.7);t.a+=yaw*dt;chassisState(t);suspensionStep(t,0,clamp(yaw*.55,-.35,.35),{spring:24,damping:7.6},dt);t.vx=Math.cos(t.a)*speed;t.vy=Math.sin(t.a)*speed;t.x+=t.vx*dt;t.y+=t.vy*dt;updateHighwayTrailer(t,dt);const v=t.trailer,ta=v.a;
 const rearX=v.x-Math.cos(ta)*v.spec.length/2,rearY=v.y-Math.sin(ta)*v.spec.length/2;
 const gap=((rearX-b.x)*Math.cos(ta)+(rearY-b.y)*Math.sin(ta)-b.spec.length/2-speed*dt)/SV32_M;if(gap<=4.2)d.followBrake=true;else if(gap>=5.7)d.followBrake=false;const gx=rearX-Math.cos(ta)*(5*SV32_M+b.spec.length/2),gy=rearY-Math.sin(ta)*(5*SV32_M+b.spec.length/2);d.steeringQueue.push({t:d.t,x:gx,y:gy});while(d.steeringQueue.length>1&&d.steeringQueue[1].t<=d.t-.1)d.steeringQueue.shift();
 const target=d.steeringQueue[0],dx=target.x-b.x,dy=target.y-b.y,along=dx*Math.cos(ta)+dy*Math.sin(ta),heading=ta+clamp(Math.atan2(-Math.sin(ta)*dx+Math.cos(ta)*dy,Math.max(70,along+110)),-.55,.55);
 b.a+=clamp(angleDiff(heading,b.a),-dt*1.5,dt*1.5);const bs=d.followBrake?speed*.91:speed*1.09;b.vx=lerp(b.vx,Math.cos(b.a)*bs,1-Math.exp(-dt*25));b.vy=lerp(b.vy,Math.sin(b.a)*bs,1-Math.exp(-dt*25));b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(!d.repeat&&!d.warned&&(t.x-p.x)*d.dir>0&&Math.abs(t.x-p.x)<Math.max(1,Math.abs(p.vx)+speed)*1.5+20){d.warned=true;d.warning={x:t.x+dir*speed*1.5,y:t.y,t:0};}
 if(d.warning){d.warning.t+=dt;if(d.warning.t>=1.5)d.warning=null;}
 if(d.t>=d.nextHorn&&Math.hypot(t.x-p.x,t.y-p.y)<1600){d.nextHorn=d.t+3.6;t.iaTruckWarnAt=clock;iaTruckHorn(t);}
 if(d.t>=d.nextShot){d.nextShot=d.t+.13;const {x,y:my}=svMuzzle(b,'left',survDef(b.equipment.left));survFx.push({type:'muzzle',x,y:my,a:b.a,life:.115,max:.115,owner:b});d.trace={x,y:my,tx:rearX,ty:rearY,until:clock+.08};if(Math.hypot(b.x-p.x,b.y-p.y)<1200){iaDesertShotSound(x,my);spark(rearX,rearY,2,'#ffcc65',55);}}
 if(!d.repeat&&!d.hit&&p.alive){const hit=part=>Math.abs(p.y-part.y)<(p.spec.width+part.spec.width)/2+2&&p.x>=Math.min(part.x,part.x-dir*speed*dt)-(part.spec.length+p.spec.length)/2&&p.x<=Math.max(part.x,part.x-dir*speed*dt)+(part.spec.length+p.spec.length)/2;
  if(hit(t)||hit(v)){d.hit=true;const side=Math.sign(p.y-y)||1;p.iaDesertStun={t:0,from:p.y,to:y+side*(hw+p.spec.width/2+25)};p.stunnedUntil=clock+.4;p.vx=p.vy=0;damage(p,(p.maxHp||100)*.27,t,{x:p.x,y:p.y,iaDesertHit:true});shake=9;}
 }
 if(remain<t.spec.length/2+180&&!d.tracks){d.tracks=true; m.iaDesertSkids={x:d.end,y,dir};}
 if(remain < -Math.abs(t.spec.length+v.spec.length+b.spec.length+6*SV32_M+150)){cars=cars.filter(c=>c!==t&&c!==b);r.seenCars?.delete(t.id);r.seenCars?.delete(b.id);d.truck=d.bmw=null;d.phase='done';d.repeat=false;}
}
function iaDesertDrawSkids(g,m){const q=m.iaDesertSkids;if(!q)return;g.save();g.strokeStyle='#211d17a8';g.lineWidth=5;g.lineCap='round';for(const side of [-1,1]){g.beginPath();g.moveTo(q.x-q.dir*300,q.y+side*18);g.quadraticCurveTo(q.x-q.dir*140,q.y+side*18+7,q.x-q.dir*25,q.y+side*18);g.stroke();}g.restore();}
function iaDesertDrawWarning(g){const d=customRun?.map?.iaDesertEncounter;if(!d)return;
 if(d.phase==='run'&&d.trace?.until>clock){const t=d.trace;g.save();g.strokeStyle='#ffe8a1';g.lineWidth=1.8;g.beginPath();g.moveTo(t.x,t.y);g.lineTo(t.tx,t.ty);g.stroke();g.restore();}
 if(!d.warning)return;const warn=d.warning;
 g.save();g.translate(warn.x,warn.y);g.rotate(-view.rotation);const side=3*SV32_M;if(Math.floor(warn.t/.2)%2===0){g.strokeStyle='#ff2222';g.fillStyle='#ff33333b';g.shadowColor='#ff2222';g.shadowBlur=12;g.lineWidth=3;g.beginPath();g.moveTo(0,-side/2);g.lineTo(side/2,side/2);g.lineTo(-side/2,side/2);g.closePath();g.fill();g.stroke();g.fillStyle='#ff2828';g.fillRect(-2,-side*.19,4,side*.40);g.fillRect(-2,side*.28,4,4);}g.restore();
 g.save();g.translate(player.x,player.y);g.rotate(-view.rotation);g.textAlign='center';g.textBaseline='middle';g.font='900 '+(17/view.s)+'px system-ui';g.fillStyle='#ff3030';g.strokeStyle='#200405';g.lineWidth=2/view.s;const h=player.spec.length/2+27/view.s;g.strokeText('ОСТОРОЖНО!',0,-h-18/view.s);g.fillText('ОСТОРОЖНО!',0,-h-18/view.s);if(warn.t>=.4){g.strokeText('В СТОРОНУ!',0,-h);g.fillText('В СТОРОНУ!',0,-h);}g.restore();
}
