'use strict';
// Endless road: only a rolling window of traffic and props is retained.
// Road geometry is deterministic for the seed, and extends on demand.
const ROAD_LANE=90,ROAD_HALF=ROAD_LANE*2.5,ROAD_START=300,ROAD_CHUNK=470,ROAD_KM=1000*3.6/SPEED_KMH;
let highway=null;
function roadRandom(n){return arenaRnd(n+(highway?.seed||0)*173.3);}
function roadCenter(x){
 // Long straight sections followed by one broad, smoothly eased bend.
 // Every 4600 units, a new offset is selected, with a 1600-unit transition.
 const length=4600,k=Math.floor(x/length),f=x-k*length;
 const height=i=>i<=0?600:600+(roadRandom(i*113+55)-.5)*280;
 const u=clamp((f-3000)/1600,0,1),smooth=u*u*(3-2*u);
 return lerp(height(k),height(k+1),smooth);
}
function roadSlope(x){return (roadCenter(x+2)-roadCenter(x-2))/4;}
function roadY(x,lane){return roadCenter(x)+(lane-2)*ROAD_LANE;}
function highwayInit(){
 highway=null;if(matchMode!=='highway')return;
 let best=0;try{best=Number(coopStorage.getItem('impact-highway-best')||0)||0;}catch{}
 highway={seed:iaGameRand()*300,traffic:[],cones:[],heals:[],nextHeal:1,stations:[],detours:[],nextStation:1,nextDetour:0,wrecks:[],chunk:-1,serial:20,start:ROAD_START,maxX:ROAD_START,distance:0,best,oldBest:best,seconds:0,ended:false,hitCones:0};
 rallyActive=false;pickups=[];obstacles=[];sportBall=null;trackNodes=[];
 player=makeCar(0,ROAD_START,roadY(ROAD_START,2),Math.atan(roadSlope(ROAD_START)),settings.vehicle);player.color=settings.color;cars=[player];
 initHighwayPolice(highway);highwayGenerate(ROAD_START+2700);notify('ШОССЕ · ВСТУПЛЕНИЕ');
}
function highwayGenerate(until){
 const h=highway;if(!h)return;const types=Object.values(VEHICLES).filter(s=>s.bodyClass!=='special');
 while((h.chunk+1)*ROAD_CHUNK<until){
  const i=++h.chunk,x=i*ROAD_CHUNK+160;if(x<ROAD_START+1250)continue;
  // Cones in one or two lanes; in every segment at least three lanes stay clear.
  const construction=roadRandom(i*19+1)<.39;
  const blocked=[];
  if(construction){let lane=Math.floor(roadRandom(i*19+2)*5);blocked.push(lane);if(roadRandom(i*19+4)>.63)blocked.push(clamp(lane+(lane===4?-1:1),0,4));
   for(const l of blocked)for(let j=0;j<3;j++){const cx=x+j*36;h.cones.push({x:cx,y:roadY(cx,l)+(j%2?16:-16),lane:l,hit:false,group:i});}
  }
  const available=[0,1,2,3,4].filter(l=>!blocked.includes(l));
  const count=construction?1:roadRandom(i*19+5)>.60?2:1;
  for(let j=0;j<count;j++){const ix=Math.floor(roadRandom(i*19+6+j)*available.length),lane=available.splice(ix,1)[0];if(lane==null)continue;
   const tx=x+65+j*115+roadRandom(i*19+9+j)*45,ty=roadY(tx,lane),spec=types[Math.floor(roadRandom(i*19+11+j)*types.length)];
   const color=['#b9c2c4','#555e69','#b07b46','#6e94a2','#b54d4c','#216a71'][Math.floor(roadRandom(i*19+13+j)*6)];
   const isTruck=(j===0&&i%3===1)||roadRandom(i*19+29+j)<.17;
   const t=isTruck?makeHighwayTruck(h.serial++,tx,lane,i%2?'hood':'cabover',Math.floor(i/2)%2?'tank':'box',color):makeCar(h.serial++,tx,ty,Math.atan(roadSlope(tx)),spec.key);
   if(!isTruck){t.color=color;t.traffic=true;t.lane=lane;t.cruise=145+roadRandom(i*19+15+j)*130;t.vx=t.cruise;t.vy=t.cruise*roadSlope(tx);}if(highwaySpawnClear(t,h.traffic,h.cones))h.traffic.push(t);
  }
 }
}
function highwayTick(dt){
 const h=highway;if(!h||h.ended)return;if(h.delivery){sv27DeliveryTick(dt);return;}
 if(highwayIntroTick(dt))return;
 if(highwayRescueTick(h,dt))return;
 h.seconds+=dt;player.spawnShield=Math.max(0,(player.spawnShield||0)-dt);if(player.trailer)player.trailer.spawnShield=player.spawnShield;drive(player,mergedInput(),dt);if(player.truckPlayer){const speed=Math.hypot(player.vx,player.vy),max=111/SPEED_KMH;if(speed>max){player.vx*=max/speed;player.vy*=max/speed;}updateHighwayTrailer(player,dt);}engineSmoke(player,dt);tickVehicleExtras(player,dt);
 const p=player;h.maxX=Math.max(h.maxX,p.x);h.distance=(h.maxX-h.start)*SPEED_KMH/3.6;
 if(h.distance>h.best){h.best=h.distance;if(Math.floor(h.best/10)>Math.floor(h.oldBest/10)){h.oldBest=h.best;try{coopStorage.setItem('impact-highway-best',String(Math.floor(h.best)));}catch{}}}
 highwayGenerate(h.maxX+2200);
 // Traffic uses the complete articulated footprint and reserves both lanes
 // throughout signalling and the crossing. No teleporting under a trailer.
 highwayGenerateHeals(h,h.maxX+3300);highwayWorldGenerate(h,h.maxX+3800);highwayEventsTick(h,dt);
 for(const t of h.traffic){
  t.cool=Math.max(0,t.cool-dt);t.flash=Math.max(0,t.flash-dt);
  if(!t.alive){t.hazard=true;t.vx*=Math.exp(-3.5*dt);t.vy*=Math.exp(-3.5*dt);t.x+=t.vx*dt;t.y+=t.vy*dt;updateHighwayTrailer(t,dt);highwayTrafficContact(p,t);continue;}
  if(t.truck)iaTruckWarnTick(t,p);
  if(!t.roadblock)highwayTrafficStep(t,h,dt);else {t.hazard=true;t.vx*=Math.exp(-dt*5);t.vy*=Math.exp(-dt*5);t.x+=t.vx*dt;t.y+=t.vy*dt;}updateHighwayTrailer(t,dt);highwayTrafficContact(p,t);
 }
 for(const heal of h.heals){if(heal.hit||p.hp>=(p.maxHp||100)-1||Math.hypot(p.x-heal.x,p.y-heal.y)>46)continue;
  const old=p.hp;p.hp=Math.min(p.maxHp||100,p.hp+32);repairMarks(p,p.hp-old,old);heal.hit=true;playPickup('repair');spark(heal.x,heal.y,14,'#55ed9c',85);notify('РЕМОНТ +32%');
 }
 // Cone contact tests use the actual oriented vehicle footprint.
 for(const o of h.cones){if(o.hit)continue;for(const part of p.trailer?[p,p.trailer]:[p]){
  if(Math.abs(o.x-part.x)>part.spec.length*.65+12)continue;
  const dx=o.x-part.x,dy=o.y-part.y,fx=Math.cos(part.a),fy=Math.sin(part.a);
  if(Math.abs(dx*fx+dy*fy)<part.spec.length*.5+9&&Math.abs(-dx*fy+dy*fx)<part.spec.width*.5+8){o.hit=true;h.hitCones++;const speed=Math.hypot(p.vx,p.vy);p.vx*=.95;p.vy*=.95;if(speed>30&&p.cool<=0){damage(p,Math.min(5,Math.max(.7,speed/115)),null,o);p.cool=.15;}spark(o.x,o.y,8,'#ffab50',75);break;}
 }}
 highwayWorldContact(p,dt);
 highwayPoliceTick(dt);
 if(p.truckPlayer){const speed=Math.hypot(p.vx,p.vy),max=111/SPEED_KMH;if(speed>max){p.vx*=max/speed;p.vy*=max/speed;}}
 if(p.x<ROAD_START-100){p.x=ROAD_START-100;p.vx=Math.max(0,p.vx);}
 h.traffic=h.traffic.filter(t=>t.x>h.maxX-1250&&t.x<h.maxX+3400);h.cones=h.cones.filter(o=>o.x>h.maxX-1250);h.heals=h.heals.filter(o=>!o.hit&&o.x>h.maxX-1800);h.stations=h.stations.filter(b=>b.x1>h.maxX-1600);h.detours=h.detours.filter(b=>b.x1>h.maxX-1600);h.wrecks=h.wrecks.filter(c=>c.x>h.maxX-1600);
 if(!p.alive){if(beginHighwayRescue(h))return;h.ended=true;try{coopStorage.setItem('impact-highway-best',String(Math.floor(h.best)));}catch{}openMenu('results');$('heading').textContent='ПОТРАЧЕНО';$('eyebrow').textContent='ШОССЕ НА ВЫЖИВАНИЕ';$('descr').textContent='Дистанция: '+formatRoadDistance(h.distance)+' · Рекорд: '+formatRoadDistance(h.best)+' · Время: '+formatMatchTime(h.seconds);$('note').textContent='Сбитые конусы: '+h.hitCones;$('play').textContent='РЕСТАРТ';}
}
function formatRoadDistance(m){return m>=1000?(m/1000).toFixed(2)+' км':Math.floor(m)+' м';}
function highwayHUD(){
 const h=highway;if(!h)return;if(h.delivery){sv27DeliveryHUD(h);return;}
 $('countLabel').textContent='Путь';$('left').textContent=formatRoadDistance(h.distance);$('killLabel').textContent='Рекорд';$('kills').textContent=formatRoadDistance(h.best);
 $('roundTimeStat').hidden=false;$('roundTime').textContent=formatMatchTime(h.seconds);$('roundTime').classList.toggle('urgent',false);$('damageStat').hidden=true;
 $('sportNotice').hidden=!['playing','wreck'].includes(state);$('sportNotice').textContent=h.rescue?'БЕГИ К ТЯГАЧУ':player.truckPlayer?'ПОЛИЦИЯ · ПРИЖМИСЬ К ОБОЧИНЕ':h.intro?.time<h.intro?.duration?'ПОЛИЦЕЙСКИЙ РАДАР':h.police?.phase==='chase'||h.police?.phase==='backoff'?'ПОЛИЦИЯ · УХОДИ ОТ ПОГОНИ':h.police?.stopped>0?'НЕ СТОЙ · '+Math.max(0,1-h.police.stopped).toFixed(1)+' с':'ШОССЕ · '+formatRoadDistance(h.distance);const exit=h.detours?.find(b=>b.x0>=player.x);if(exit){const d=Math.round((exit.x0-player.x)/ROAD_KM*1000);if(d<=500)$('sportNotice').textContent+=' · Съезд '+Math.max(0,d)+' м';}
}
function drawHighway(g){
 const h=highway;if(!h)return;
 const span=Math.hypot(view.w,view.h)/view.s*.65+160,x0=Math.floor((view.cx-span)/35)*35,x1=view.cx+span,y0=view.cy-span,y1=view.cy+span;
 g.fillStyle='#485b3d';g.fillRect(x0,y0,x1-x0,y1-y0);
 // Road shoulders, asphalt and five lanes all share the same continuous curve.
 const path=(offset=0)=>{g.beginPath();for(let x=x0;x<=x1+35;x+=35){const y=roadCenter(x)+offset;x===x0?g.moveTo(x,y):g.lineTo(x,y);}};
 g.lineJoin='round';g.lineCap='round';path();g.strokeStyle='#9b9278';g.lineWidth=ROAD_HALF*2+45;g.stroke();path();g.strokeStyle='#64686a';g.lineWidth=ROAD_HALF*2+20;g.stroke();path();g.strokeStyle=typeof iaExpAsphaltPattern==='function'?iaExpAsphaltPattern(g,'#343940'):'#343940';g.lineWidth=ROAD_HALF*2;g.stroke();
 // Fixed world-space dash geometry: independent of the moving viewport.
 g.strokeStyle='#e2e4d4bf';g.lineWidth=2.5;g.lineCap='butt';g.setLineDash([]);g.lineDashOffset=0;
 for(let l=1;l<5;l++){const offset=-ROAD_HALF+l*ROAD_LANE;g.beginPath();for(let x=Math.floor(x0/55)*55;x<x1+55;x+=55){g.moveTo(x,roadCenter(x)+offset);g.lineTo(x+14,roadCenter(x+14)+offset);g.lineTo(x+28,roadCenter(x+28)+offset);}g.stroke();}
 for(let s of [-1,1]){path(s*(ROAD_HALF-3));g.strokeStyle='#eee9d7';g.lineWidth=4;g.stroke();}
 drawHighwayBranches(g,x0,x1);
 // Stable, spatially seeded scenery. Only paint the nearby road segment.
 for(let i=Math.floor(x0/95);i*95<x1+100;i++){let x=i*95+roadRandom(i*31+4)*65;for(let s of [-1,1]){const y=roadCenter(x)+s*(ROAD_HALF+70+roadRandom(i*23+s)*160);if(nearHighwayFeature(x,y))continue;g.fillStyle='#283b27';g.beginPath();g.ellipse(x+6,y+4,19,12,0,0,TAU);g.fill();g.fillStyle=roadRandom(i*7+s)>.5?'#63764b':'#435b39';g.beginPath();g.arc(x,y,13+roadRandom(i*11+s)*10,0,TAU);g.fill();}}
 for(const o of h.cones){if(o.hit||o.x<x0-50||o.x>x1+50)continue;g.save();g.translate(o.x,o.y);g.rotate(Math.atan(roadSlope(o.x)));g.fillStyle='#24272c';g.fillRect(-8,-8,16,16);g.fillStyle='#f78d34';g.beginPath();g.arc(0,0,6.6,0,TAU);g.fill();g.strokeStyle='#ffe7bd';g.lineWidth=2.5;g.beginPath();g.arc(0,0,4.1,0,TAU);g.stroke();g.fillStyle='#ff9c42';g.beginPath();g.arc(0,0,2.2,0,TAU);g.fill();g.restore();}
 for(const t of h.traffic)if(t.x>x0-150&&t.x<x1+(t.truck?280:130)){drawHeadlights(g,t);if(t.truck)drawHighwayTruck(g,t);else drawCar(t);drawTrafficIndicator(g,t);drawHighwayEmergency(g,t);}
 for(const p of h.heals)if(!p.hit&&p.x>x0-40&&p.x<x1+40)drawPickup(p);
 if(h.delivery)sv27DrawDelivery(g,h);drawHighwayPolice(g,h);if(h.police2)drawHighwayPolice(g,h,performance.now(),h.police2);
}
function drawHighwayMap(){
 const h=highway,g=mapCtx,w=mapCanvas.width,height=mapCanvas.height,p=h?.rescue?.runner||player;if(!h)return;
 g.clearRect(0,0,w,height);g.fillStyle='#152129';g.fillRect(0,0,w,height);
 const scale=Math.min((w-16)/1050,(height-12)/510)*miniMapZoom,offsetX=w*.24,offsetY=height/2,origin=p.x,range=w/scale;
 const map=(x,y)=>[offsetX+(x-origin)*scale,offsetY+(y-p.y)*scale];
 const road=(lane)=>{g.beginPath();const start=origin-offsetX/scale-40,end=origin+(w-offsetX)/scale+40;for(let x=start;x<=end;x+=25){let [a,b]=map(x,roadCenter(x)+lane);x===start?g.moveTo(a,b):g.lineTo(a,b);}};
 road(0);g.strokeStyle='#525c61';g.lineWidth=ROAD_HALF*2*scale;g.stroke();
 for(let lane=1;lane<5;lane++){road(-ROAD_HALF+lane*ROAD_LANE);g.strokeStyle='#a0acaa';g.lineWidth=.85;g.setLineDash([3,4]);g.stroke();}g.setLineDash([]);
 for(const b of highwayBranches()){if(b.x1<p.x-range||b.x0>p.x+range)continue;g.beginPath();for(let x=b.x0;x<=b.x1;x+=25){const [a,y]=map(x,branchY(b,x));x===b.x0?g.moveTo(a,y):g.lineTo(a,y);}g.strokeStyle=b.kind==='station'?'#a2aaa8':'#bba06f';g.lineWidth=Math.max(2,b.width*2*scale);g.stroke();if(b.kind==='station'){const [x,y]=map(b.x,b.y);g.fillStyle=b.used?'#748285':'#66d8e6';g.fillRect(x-5,y-5,10,10);g.fillStyle='#13242b';g.font='bold 8px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('F',x,y);}}
 for(let t of h.traffic){if(Math.abs(t.x-origin)>range)continue;let [x,y]=map(t.x,t.y);g.fillStyle=t.roadblock?'#6caaff':t.emergency?'#5ae8f9':t.hazard?'#ffbc51':'#dd795f';g.fillRect(x-2,y-2,4,4);if(t.trailer){let [a,b]=map(t.trailer.x,t.trailer.y);g.strokeStyle='#b8bcc0';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();}}
 if(h.delivery)for(const q of h.delivery.chasers){const [x,y]=map(q.car.x,q.car.y);g.fillStyle=q.gun?'#f9ce6f':'#ef6b53';g.fillRect(x-3,y-3,6,6);}
 for(const q of [h.police,h.police2])if(q?.visible&&q.car.alive&&Math.abs(q.car.x-origin)<range){const [x,y]=map(q.car.x,q.car.y);g.fillStyle='#71aafd';g.beginPath();g.arc(x,y,3.5,0,TAU);g.fill();}
 for(let o of h.cones){if(o.hit||Math.abs(o.x-origin)>range)continue;let [x,y]=map(o.x,o.y);g.fillStyle='#ffcf63';g.fillRect(x-1.6,y-1.6,3,3);}
 const cross=(x,y)=>{g.fillStyle='#56eca1';g.fillRect(x-2,y-6,4,12);g.fillRect(x-6,y-2,12,4);};
 for(const heal of h.heals)if(!heal.hit){let [x,y]=map(heal.x,heal.y);if(x>6&&x<w-6&&y>6&&y<height-6)cross(x,y);}
 const next=h.heals.filter(o=>!o.hit&&o.x>=p.x-45).sort((a,b)=>a.x-b.x)[0]||{x:h.start+h.nextHeal*ROAD_KM,y:roadY(h.start+h.nextHeal*ROAD_KM,2)};
 if(next){const [hx,hy]=map(next.x,next.y);if(hx>w-12||hy>height-10||hy<10){const x=clamp(hx,8,w-12),y=clamp(hy,10,height-10);cross(x,y);g.font='bold 9px system-ui';g.textAlign='right';g.fillText(formatRoadDistance(Math.max(0,(next.x-p.x)*SPEED_KMH/3.6)),w-19,clamp(y-7,10,height-4));}}
 const st=h.stations.find(o=>!o.used&&o.x>=p.x-100)||{x:h.start+h.nextStation*500*ROAD_KM/1000,y:p.y};
 if(st&&!h.delivery){const [sx,sy]=map(st.x,st.y);if(sx>w-8||sy<8||sy>height-8){const x=clamp(sx,7,w-8),y=clamp(sy,8,height-8);g.fillStyle='#61dce8';g.fillRect(x-4,y-4,8,8);g.fillStyle='#10212a';g.font='bold 7px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('F',x,y);}}
 let [x,y]=map(p.x,p.y);g.fillStyle='#62e8ff';g.beginPath();g.arc(x,y,4,0,TAU);g.fill();
}
function highwayGenerateHeals(h,until){
 while(h.start+h.nextHeal*ROAD_KM<until){const n=h.nextHeal++,x=h.start+n*ROAD_KM;const lane=[2,1,3,0,4].find(l=>!h.cones.some(c=>!c.hit&&c.lane===l&&Math.abs(c.x-x)<100))??2;h.heals.push({x,y:roadY(x,lane),kind:'repair',hit:false});}
}
function trafficBounds(t){
 const body=v=>{const d=Math.abs(Math.cos(v.a))*v.spec.length/2+Math.abs(Math.sin(v.a))*v.spec.width/2;return [v.x-d,v.x+d];};
 const [a,b]=body(t);if(!t.trailer)return {rear:a,front:b};const [c,d]=body(t.trailer);return {rear:Math.min(a,c),front:Math.max(b,d)};
}
function trafficLanes(t){
 const lanes=new Set([t.lane]);if(t.change)lanes.add(t.change.to);
 for(const v of [t,t.trailer])if(v){const y=(v.y-roadCenter(v.x))/ROAD_LANE+2,half=v.spec.width/2/ROAD_LANE;for(let l=0;l<5;l++)if(Math.abs(l-y)<.5+half)lanes.add(l);}
 return lanes;
}
function highwaySpawnClear(t,traffic,cones){
 const box=trafficBounds(t),lanes=trafficLanes(t);
 if(traffic.some(o=>{const b=trafficBounds(o);return [...trafficLanes(o)].some(l=>lanes.has(l))&&box.rear<b.front+95&&box.front>b.rear-95;}))return false;
 return !cones.some(o=>!o.hit&&lanes.has(o.lane)&&o.x>box.rear-45&&o.x<box.front+45);
}
function trafficLaneFree(t,h,lane,margin=70){
 const a=trafficBounds(t);return !h.traffic.some(o=>{if(o===t||!trafficLanes(o).has(lane))return false;const b=trafficBounds(o),behind=Math.max(0,o.vx-t.vx)*1.5,ahead=Math.max(0,t.vx-o.vx)*1.5;return a.rear<b.front+margin+behind&&a.front>b.rear-margin-ahead-(t.truck?140:0);})&&!h.cones.some(o=>!o.hit&&o.lane===lane&&o.x>a.rear-40&&o.x<a.front+Math.max(t.truck?680:220,t.vx*(t.truck?3:1.35)));
}
function highwayTrafficStep(t,h,dt){
 const a=trafficBounds(t),lanes=trafficLanes(t);let target=t.cruise,clearance=Infinity,avoid=false;
 for(const o of h.traffic){if(o===t||!([...trafficLanes(o)].some(l=>lanes.has(l))))continue;const b=trafficBounds(o);if(b.front<a.rear||o.x<=t.x)continue;const gap=b.rear-a.front;clearance=Math.min(clearance,gap);const safe=45+t.vx*.36; if(gap<safe+175){target=Math.min(target,Math.max(0,(o.alive?o.vx:0)+(gap-safe)*1.35));if(target<t.cruise-20)avoid=true;}}
 const cone=h.cones.find(o=>!o.hit&&lanes.has(o.lane)&&!(t.change?.moving&&t.change.progress>.63&&o.lane===t.change.from)&&o.x>=a.front-8&&o.x-a.front<Math.max(t.truck?870:370,t.vx*(t.truck?4.5:2.3)));
 if(cone){avoid=true;clearance=Math.min(clearance,cone.x-a.front-12);target=Math.min(target,Math.max(0,(cone.x-a.front-32)*1.5));}
 if(t.change){const c=t.change;c.elapsed+=dt;
  if(!c.moving&&c.elapsed>=.85){if(trafficLaneFree(t,h,c.to,65)){c.moving=true;c.startX=t.x;c.progress=0;}else if(c.elapsed>2.5){t.change=null;t.laneAt=clock+1;}}
  if(c.moving&&Math.abs(t.y-roadY(t.x,c.to))<6&&(!t.trailer||Math.abs(t.trailer.y-roadY(t.trailer.x,c.to))<9)){t.lane=c.to;t.change=null;t.laneAt=clock+1.2;}
 }else if(avoid&&clock>(t.laneAt||0)){const adj=[t.lane-1,t.lane+1].filter(l=>l>=0&&l<5&&trafficLaneFree(t,h,l));if(adj.length)t.change={to:adj[0],from:t.lane,elapsed:0,moving:false};}
 const dest=t.change?.moving?t.change.to:t.lane;
 // Signal for at least 0.85 s before beginning a merge.
 t.vx=lerp(t.vx,target,1-Math.exp(-dt*(target<t.vx?4:1.8)));
 if(clearance<Math.max(6,t.vx*dt+4))t.vx=Math.min(t.vx,Math.max(0,(clearance-4)/dt));
 let desiredY=roadY(t.x+Math.max(10,t.vx*.16),dest);
 if(t.change?.moving&&t.truck){const c=t.change;c.progress=clamp((t.x-c.startX)/420,0,1);const f=smoothRoad(clamp((t.x+Math.max(12,t.vx*.27)-c.startX)/420,0,1));desiredY=lerp(roadY(t.x+20,c.from),roadY(t.x+20,c.to),f);}
 const maxLat=t.truck?Math.max(0,t.vx*.34):95;
 t.vy=lerp(t.vy,clamp((desiredY-t.y)*2.1,-maxLat,maxLat),1-Math.exp(-dt*4.6));if(t.truck&&t.vx<4)t.vy*=Math.exp(-dt*10);t.x+=t.vx*dt;t.y+=t.vy*dt;
 const desiredA=t.truck&&t.vx<8?Math.atan(roadSlope(t.x)):Math.atan2(t.vy,Math.max(12,t.vx));
 t.a+=angleDiff(desiredA,t.a)*(1-Math.exp(-dt*3.5));
 t.stopFor=Math.hypot(t.vx,t.vy)<10?(t.stopFor||0)+dt:0;t.hazard=t.stopFor>.35||!t.alive;
}
function drawTrafficIndicator(g,t){
 if(!t.hazard&&!t.change||Math.floor((t.hazard?clock:t.change.elapsed)/.27)%2!==0)return;
 const sides=t.hazard?[-1,1]:[Math.sign(t.change.to-t.change.from)],parts=t.trailer?[t,t.trailer]:[t];
 for(const side of sides)for(const v of parts){g.save();g.translate(v.x,v.y);g.rotate(v.a);const L=v.spec.length/2,B=v.spec.width/2;g.fillStyle='#ffba3b';g.shadowColor='#ffab25';g.shadowBlur=10;g.fillRect(-L-1,side*B-3,5,6);if(!v.truckTrailer)g.fillRect(L-5,side*B-3,5,6);g.restore();}
}
