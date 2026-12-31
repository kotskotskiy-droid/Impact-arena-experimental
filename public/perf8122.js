'use strict';
// Screen render coverage is not AI sight: keep perception at the 60% reference,
// but don't cut the illuminated world along the old centered viewport boundary.
function iaRenderSightRay(p,a,basis,vision){
 const b=basis||sv29ScreenRayBasis(p),f=vision??sv29WeatherVision(),base=sv29ScreenRayFrom(b,a,f);
 if(svWeather()==='blizzard'||f<.98)return base;
 const ca=Math.cos(a+view.rotation),sa=Math.sin(a+view.rotation),x=b.x,y=b.y,s=view.s;
 const rx=ca>1e-6?(view.w-x)/(ca*s):ca< -1e-6?-x/(ca*s):Infinity,ry=sa>1e-6?(view.h-y)/(sa*s):sa< -1e-6?-y/(sa*s):Infinity;
 return Math.max(base,Math.min(rx,ry)+40);
}
function iaHighwayWrecks(m,y0,y1){
 if(!m.v34Highway)return;
 const off=m.v34Offset||0,origin=(m.v34TankerStart??mapDims(m).h-190)+off,step=222*SV32_M;
 const first=Math.max(1,Math.ceil((origin-y1)/step)),last=Math.floor((origin-y0)/step);
 for(let k=first;k<=last;k++){
  const id=m.id+'-roadwreck-'+k;if(m.iaWreckRolls?.[k]!==undefined)continue;
  (m.iaWreckRolls??={})[k]=iaGameRand()<.22;if(!m.iaWreckRolls[k])continue;
  const y=origin-k*step,x=v34HighwayCenter(m,y)+[-72,0,72][Math.floor(iaGameRand()*3)];
  m.objects.push({id,type:'wreck',x,y,rot:90+(iaGameRand()-.5)*26,role:'none',iaRoadWreck:true});
 }
 // Remove old rolls to bound memory on the endless road; numbers behind the visible window never re-enter.
 if(first>5)for(const k in m.iaWreckRolls)if(+k<first-5)delete m.iaWreckRolls[k];
}
function iaTankerWreckContact(part,obs,nx,ny){
 const o=obs.object,m=customRun?.map;if(!(m?.tankerEvent||m?.iaTruckChase)||o?.type!=='wreck')return false;
 const c=part.tanker||part.truckPlayer&&m.iaTruckChase?part:part.truckTrailer?cars.find(v=>(v.tanker||v.truckPlayer&&m.iaTruckChase)&&v.trailer===part):null;
 if(!c||c.tankerStopped||o.iaFlight)return false;
 const sp=Math.hypot(c.vx,c.vy),km=sp*SPEED_KMH;if(km<6)return false;
 const dot=part.vx*nx+part.vy*ny;if(dot>=0)return false;
 const side=Math.sign(o.x-svHighwayCenter(m,o.y))||Math.sign(-nx)||1,thrown=iaGameRand()<.30,dist=(thrown?km+20:Math.max(4,km*.10))*SV32_M;
 let dx=thrown?side*.60:side*.60,dy=-Math.sqrt(1-dx*dx);
 if(!thrown){const edge=svHighwayCenter(m,o.y)+side*185;if((o.x+dx*dist-edge)*side>0)dx=clamp((edge-o.x)/dist,-.6,.6);dy=-Math.sqrt(1-dx*dx);}
 o.wreckVariant=iaWreckVariant(o);o.iaFlight={x:o.x,y:o.y,dx,dy,dist,travel:0,km,thrown,angle:o.rot||0,hit:[]};
 c.vx*=.8;c.vy*=.8;if(c.trailer){c.trailer.vx*=.8;c.trailer.vy*=.8;}obs.noCollision=true;
 if(typeof iaCollisionSound==='function')iaCollisionSound(c,obs,o.x,o.y,sp,0);spark(o.x,o.y,12,'#edcc90',100);return true;
}
function iaWreckFlightTick(m,dt){
 if(!m.tankerEvent&&!m.iaTruckChase)return;let changed=false;
 const moving=m.objects.filter(o=>o.type==='wreck'&&o.iaFlight);
 for(const o of moving){
  const q=o.iaFlight,oldX=o.x,oldY=o.y,ratio=q.travel/q.dist,loss=Math.max(0,Math.floor((q.travel-q.dist*.7)/(2*SV32_M))),km=q.km*.5**loss;
  const advance=Math.min(q.dist-q.travel,Math.max(55,km/SPEED_KMH)*(ratio<.7?2:1)*dt);q.travel+=advance;
  o.x=clamp(q.x+q.dx*q.travel,M+35,W-M-35);o.y=clamp(q.y+q.dy*q.travel,M+60,H-M-60);o.rot=q.angle+Math.sin(q.travel/q.dist*Math.PI)*65*Math.sign(q.dx);
  for(const other of m.objects){if(other===o||other.type!=='wreck'||other.iaFlight||q.hit.includes(other.id))continue;
   const vx=o.x-oldX,vy=o.y-oldY,t=clamp(((other.x-oldX)*vx+(other.y-oldY)*vy)/(vx*vx+vy*vy||1),0,1);
   if(Math.hypot(other.x-oldX-vx*t,other.y-oldY-vy*t)>iaWreckGeometry(other).hy+iaWreckGeometry(o).hy+4)continue;
   q.hit.push(other.id);const n=km*.1*SV32_M;if(n<.1)continue;other.wreckVariant=iaWreckVariant(other);other.iaFlight={x:other.x,y:other.y,dx:q.dx,dy:q.dy,dist:n,travel:0,km,thrown:false,angle:other.rot||0,hit:[o.id]};
  }
  if(q.travel>=q.dist-.001){delete o.iaFlight;o.rot=q.angle+Math.sign(q.dx)*25;}changed=true;
 }
 if(changed){for(const obs of obstacles){const o=obs.object;if(o?.type!=='wreck')continue;obs.x=o.x;obs.y=o.y;obs.a=(o.rot||0)*Math.PI/180;obs.noCollision=!!o.iaFlight;}invalidateObstacleGrid();v34InvalidateCache();}
}
function iaPaintSpeedBump(g,m){
 const b=m.iaSpeedBump;if(!b)return;g.fillStyle='#1b2024';g.fillRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h);for(let x=b.x-b.w/2;x<b.x+b.w/2;x+=12){g.fillStyle='#edc64b';g.fillRect(x,b.y-b.h/2,Math.min(6,b.x+b.w/2-x),b.h);}g.fillStyle='#afb9bc';g.font='14px system-ui';g.textAlign='center';g.fillText('ЛЕЖАЧИЙ ПОЛИЦЕЙСКИЙ',b.x,b.y-24);
}
function iaSpeedBumpTick(m,dt){
 const b=m.iaSpeedBump;if(!b)return;
 for(const c of cars){if(!c.alive)continue;
  const speed=Math.hypot(c.vx,c.vy)*SPEED_KMH,mass=Math.max(.7,c.spec.mass),axle=c.spec.length*.32,prev=c.iaBumpAxles||[],now=[];
  for(const side of [1,-1]){const x=c.x+Math.cos(c.a)*axle*side,y=c.y+Math.sin(c.a)*axle*side,i=side>0?0:1,old=prev[i],inside=Math.abs(x-b.x)<b.w/2&&Math.abs(y-b.y)<=b.h/2;
   const cross=old&&Math.abs(x-b.x)<b.w/2&&((old.y<b.y-b.h/2&&y>=b.y-b.h/2)||(old.y>b.y+b.h/2&&y<=b.y+b.h/2));
   if((inside&&!old?.inside||cross)&&speed>3){const amp=clamp(speed/42,.07,2.1)/Math.sqrt(mass);c.iaBumpVz=Math.max(c.iaBumpVz||0,amp*7);c.pitchVel=(c.pitchVel||0)+side*amp*.75;}now[i]={x,y,inside};
  }
  c.iaBumpAxles=now;c.iaBumpVz=(c.iaBumpVz||0)-dt*27;c.iaBumpZ=(c.iaBumpZ||0)+c.iaBumpVz*dt;
  if(c.iaBumpZ<=0){c.iaBumpZ=0;c.iaBumpVz=0;}
 }
}
