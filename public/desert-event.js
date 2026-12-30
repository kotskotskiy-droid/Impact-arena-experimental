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
function iaDesertRoad(m){if(!m.desert||m.sv717Grave)return null;return m.roads?.find(r=>r.type==='asphalt'&&r.lanes===3&&r.p.length>=2&&r.p.every(p=>Math.abs(p.y-r.p[0].y)<1)&&Math.abs(r.p.at(-1).x-r.p[0].x)>200*SV32_M+750);}
function iaDesertEventTick(r,dt){
 const m=r.map,p=player,road=iaDesertRoad(m);if(!road||!p.alive)return;
 const lo=Math.min(road.p[0].x,road.p.at(-1).x),hi=Math.max(road.p[0].x,road.p.at(-1).x),y=road.p[0].y,hw=road.width/2,d=m.iaDesertEncounter??(m.iaDesertEncounter={phase:'count',distance:0,lastX:p.x});
 if(d.phase==='done')return;
 if(d.phase==='count'){
  const dx=p.x-d.lastX,dir=Math.sign(p.vx),on=p.x>lo&&p.x<hi&&Math.abs(p.y-y)<hw-p.spec.width/2&&Math.abs(p.vx)>3/SPEED_KMH&&Math.abs(p.vy)<Math.abs(p.vx)*.35;
  if(on&&dir&&(!d.dir||d.dir===dir)&&dx*dir>=0)d.distance+=Math.min(Math.abs(dx),Math.abs(p.vx)*dt*2+2);else d.distance=0;d.dir=dir;d.lastX=p.x;
  if(d.distance>=200*SV32_M&&on){const ahead=Math.max(400,Math.min(900,Math.abs(p.vx)*1.5+69/SPEED_KMH*1.5+120)),x=p.x+dir*ahead;if(x>lo+120&&x<hi-120){d.phase='warning';d.t=0;d.dir=dir;d.x=x;d.y=y+clamp(p.y-y,-hw+26,hw-26);d.end=dir>0?lo:hi;}}
  return;
 }
 if(d.phase==='warning'){
  d.t+=dt;if(d.t<1.5)return;
  const a=d.dir>0?Math.PI:0,speed=69/SPEED_KMH,co=Math.cos(a);
  const t=makeCar(9101,d.x,d.y,a,'pickup');t.spec={...t.spec,model:'Цистерна',length:100,width:52,mass:6,armor:2,engine:'truck',drive:'RWD',height:1.6,wheelbase:.66};t.hp=t.maxHp=100;t.color='#9babae';t.truck=true;t.iaDesertChase=true;t.cabType='cabover';t.trailerType='tank';t.lightsOff=false;t.vx=co*speed;t.vy=0;t.spawnShield=0;iaTankerAlign(t);
  const v=t.trailer,b=makeCar(9102,v.x-co*(v.spec.length/2+6*SV32_M+VEHICLES.coupe.length/2),v.y,a,'coupe');b.color='#743e35';b.iaDesertChase=true;b.lightsOff=false;b.spawnShield=0;b.vx=co*speed;b.vy=0;survEquip(b);b.equipment.left=survItem('rifle');b.equipment.roof=survItem('fogBar');b.svBarEnabled=true;b.alert=false;b.hp=b.maxHp=100;b.traffic=true;t.traffic=true;
  cars.push(t,b);d.phase='run';d.t=0;d.truck=t;d.bmw=b;d.nextShot=0;d.nextHorn=0;sv32LightCache.stamp=-1;return;
 }
 const t=d.truck,b=d.bmw;if(!t||!b){d.phase='done';return;}const speed=69/SPEED_KMH,dir=-d.dir,old=t.x;d.t+=dt;t.x+=dir*speed*dt;t.vx=dir*speed;t.vy=0;
 const remain=(d.end-t.x)*dir;t.y=lerp(d.y,y,clamp((500-remain)/320,0,1));const turn=clamp((380-remain)/220,0,1),ta=t.a+dir*Math.PI/12*Math.sin(turn*Math.PI/2),v=t.trailer,hx=t.x-Math.cos(t.a)*(t.spec.length/2+3),hy=t.y-Math.sin(t.a)*(t.spec.length/2+3);v.a=ta;v.x=hx-Math.cos(ta)*v.spec.length/2;v.y=hy-Math.sin(ta)*v.spec.length/2;v.vx=t.vx;v.vy=0;
 const rearX=v.x-Math.cos(ta)*v.spec.length/2,rearY=v.y-Math.sin(ta)*v.spec.length/2;b.x=rearX-Math.cos(ta)*(6*SV32_M+b.spec.length/2);b.y=rearY-Math.sin(ta)*(6*SV32_M+b.spec.length/2);b.a=ta;b.vx=t.vx;b.vy=0;
 if(d.t>=d.nextHorn&&Math.hypot(t.x-p.x,t.y-p.y)<1600){d.nextHorn=d.t+3.6;t.iaTruckWarnAt=clock;iaTruckHorn(t);}
 if(d.t>=d.nextShot){d.nextShot=d.t+.13;const {x,y:my}=svMuzzle(b,'left',survDef(b.equipment.left));survFx.push({type:'muzzle',x,y:my,a:b.a,life:.115,max:.115,owner:b});d.trace={x,y:my,tx:rearX,ty:rearY,until:clock+.08};if(Math.hypot(b.x-p.x,b.y-p.y)<1100){survSound('rifle',x,my);spark(rearX,rearY,2,'#ffcc65',55);}}
 if(!d.hit&&p.alive){const hit=part=>Math.abs(p.y-part.y)<(p.spec.width+part.spec.width)/2+2&&p.x>=Math.min(part.x,part.x-dir*speed*dt)-(part.spec.length+p.spec.length)/2&&p.x<=Math.max(part.x,part.x-dir*speed*dt)+(part.spec.length+p.spec.length)/2;
  if(hit(t)||hit(v)){d.hit=true;const side=Math.sign(p.y-y)||1;p.iaDesertStun={t:0,from:p.y,to:y+side*(hw+p.spec.width/2+25)};p.stunnedUntil=clock+.4;p.vx=p.vy=0;damage(p,(p.maxHp||100)*.27,t,{x:p.x,y:p.y,iaDesertHit:true});shake=9;}
 }
 if(remain<t.spec.length/2+180&&!d.tracks){d.tracks=true; m.iaDesertSkids={x:d.end,y,dir};}
 if(remain < -Math.abs(t.spec.length+v.spec.length+b.spec.length+6*SV32_M+150)){cars=cars.filter(c=>c!==t&&c!==b);r.seenCars?.delete(t.id);r.seenCars?.delete(b.id);d.truck=d.bmw=null;d.phase='done';}
}
function iaDesertDrawSkids(g,m){const q=m.iaDesertSkids;if(!q)return;g.save();g.strokeStyle='#211d17a8';g.lineWidth=5;g.lineCap='round';for(const side of [-1,1]){g.beginPath();g.moveTo(q.x-q.dir*300,q.y+side*18);g.quadraticCurveTo(q.x-q.dir*140,q.y+side*18+7,q.x-q.dir*25,q.y+side*18);g.stroke();}g.restore();}
function iaDesertDrawWarning(g){const d=customRun?.map?.iaDesertEncounter;if(!d)return;
 if(d.phase==='run'&&d.trace?.until>clock){const t=d.trace;g.save();g.strokeStyle='#ffe8a1';g.lineWidth=1.8;g.beginPath();g.moveTo(t.x,t.y);g.lineTo(t.tx,t.ty);g.stroke();g.restore();}
 if(d.phase!=='warning')return;
 g.save();g.translate(d.x,d.y);g.rotate(-view.rotation);const side=3*SV32_M;if(Math.floor(d.t/.2)%2===0){g.strokeStyle='#ff2222';g.fillStyle='#ff33333b';g.shadowColor='#ff2222';g.shadowBlur=12;g.lineWidth=3;g.beginPath();g.moveTo(0,-side/2);g.lineTo(side/2,side/2);g.lineTo(-side/2,side/2);g.closePath();g.fill();g.stroke();g.fillStyle='#ff2828';g.fillRect(-2,-side*.19,4,side*.40);g.fillRect(-2,side*.28,4,4);}g.restore();
 g.save();g.translate(player.x,player.y);g.rotate(-view.rotation);g.textAlign='center';g.textBaseline='middle';g.font='900 '+(17/view.s)+'px system-ui';g.fillStyle='#ff3030';g.strokeStyle='#200405';g.lineWidth=2/view.s;const h=player.spec.length/2+27/view.s;g.strokeText('ОСТОРОЖНО!',0,-h-18/view.s);g.fillText('ОСТОРОЖНО!',0,-h-18/view.s);if(d.t>=.4){g.strokeText('В СТОРОНУ!',0,-h);g.fillText('В СТОРОНУ!',0,-h);}g.restore();
}
