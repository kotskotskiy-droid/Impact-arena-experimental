'use strict';
// Patrol navigation uses a cached paved-road graph; combat and escape use the full graph.
const iaRoadNavCache=new WeakMap();
function iaBotMayOffroad(c){return !!(c.alert||c.factionTarget||c.fleeing||c.sv32Scared||c.iaOffroadUntil>clock||c.faction==='highway'||c.tanker||c.sv32Bigfoot||c.sv32Chupa);}
function iaBotNavGrid(c,tx,ty){
 const g=v33NavGrid(),m=customRun.map;
 if(iaBotMayOffroad(c)||(m.builtin&&m.id!==SURV_RANGE)){c.iaReturnRoad=null;return g;}
 let road=iaRoadNavCache.get(g);
 if(!road){const blocked=g.blocked.slice();for(let i=0;i<blocked.length;i++){if(blocked[i])continue;const p=v33CellPoint(g,i),s=sv29Surface(m,p.x,p.y);if(!['asphalt','concrete','dirt','gravel'].includes(s))blocked[i]=1;}road={...g,blocked};iaRoadNavCache.set(g,road);}
 // A car which spawned off road must first return to the nearest usable road.
 if(road.blocked[v33Cell(road,c.x,c.y)]){const id=v33Nearest(road,c.x,c.y);if(id>=0){c.iaReturnRoad=v33CellPoint(road,id);}return g;}
 c.iaReturnRoad=null;return road;
}
function iaBotOnScreen(c){const a=view.rotation||0,dx=c.x-view.cx,dy=c.y-view.cy,co=Math.cos(a),si=Math.sin(a);return Math.abs((dx*co-dy*si)*view.s)<view.w/2+c.spec.length*view.s/2&&Math.abs((dx*si+dy*co)*view.s)<view.h/2+c.spec.length*view.s/2;}
function iaBotDirect(c,p){const dx=p.x-c.x,dy=p.y-c.y,d=Math.hypot(dx,dy);return p.alive&&!v33EntryProtected(p,c)&&d<sv29ScreenRay(c,Math.atan2(dy,dx),sv29WeatherVision())&&(d<70||Math.abs(angleDiff(Math.atan2(dy,dx),c.a))<1.9)&&!sv711DustBlocked(c.x,c.y,p.x,p.y)&&v34Clear(c.x,c.y,p.x,p.y,c,p)&&(!svNight()||sv32LightAt(p.x,p.y,c)||sv32SeesLight(c,p));}
function iaBotPursuit(c,dt){
 if(c.tanker||c.bossTank||c.sv32Bigfoot||c.sv32Chupa||c.faction==='highway'||c.storyParked||c.sv714Stock||c.iaDesertChase)return null;
 const p=player;if(c.iaFuelParked){if(!iaBotDirect(c,p)&&!(c.lastHit===p.id&&clock-c.lastHitAt<6))return {gas:0,brake:Math.hypot(c.vx,c.vy)>3?.8:0,steer:0};if(c.faction==='wander'&&c.lastHit!==p.id)return {gas:0,brake:0,steer:0};c.iaFuelParked=false;}
 const chasing=c.factionTarget===p||!c.faction&&c.alert||c.iaPursuit;
 if(!chasing)return null;
 const s=c.iaPursuit??(c.iaPursuit={last:clock,x:c.lastKnown?.x??p.x,y:c.lastKnown?.y??p.y,check:-1,seen:false});
 if(clock>=s.check){s.check=clock+.16;s.seen=iaBotDirect(c,p);}
 if(s.seen){s.last=clock;s.x=p.x;s.y=p.y;s.offSince=null;s.search=null;if(c.faction)c.factionTarget=p;c.alert=true;c.lastKnown={x:p.x,y:p.y};c.directSeenAt=clock;return null;}
 if(iaBotOnScreen(c))s.offSince=null;else s.offSince??=clock;
 c.lastKnown={x:s.x,y:s.y};
 if(clock-s.last<4||s.offSince==null||clock-s.offSince<4){c.iaOffroadUntil=clock+.5;return botSteer(c,s.x,s.y,dt,{speed:170,avoidCars:true,stop:true});}
 c.factionTarget=null;c.alert=false;c.v33Encounter=null;
 if(!s.search)s.search={at:clock,i:0,x:s.x,y:s.y,w:view.w/(view.baseScale*.6),h:view.h/(view.baseScale*.6)};
 const q=s.search;if(clock-q.at>18){delete c.iaPursuit;return null;}
 if(!q.goal||Math.hypot(c.x-q.goal.x,c.y-q.goal.y)<55){const a=q.i++*Math.PI*.5;q.goal=q.i===1?{x:q.x,y:q.y}:{x:q.x+Math.cos(a)*q.w*.37,y:q.y+Math.sin(a)*q.h*.37};q.goal.x=clamp(q.goal.x,M+50,W-M-50);q.goal.y=clamp(q.goal.y,M+50,H-M-50);}
 c.iaOffroadUntil=clock+.5;return botSteer(c,q.goal.x,q.goal.y,dt,{speed:120,avoidCars:true,stop:true});
}
function iaFuelBots(m){
 if(m.id===SURV_RANGE||m.highwayRoute||m.sv717Grave)return;
 let id=Math.max(0,...cars.map(c=>c.id))+1;
 for(const o of m.objects){if(o.role!=='fuel'||o.destroyed)continue;const roll=iaGameRand(),count=roll<.10?2:roll<.30?1:0,b=sv25Shape(o),a=(o.rot||0)*Math.PI/180;
  for(let i=0;i<count;i++){const lx=(i===0?-1:1)*b.w*.78,ly=0,x=o.x+lx*Math.cos(a)-ly*Math.sin(a),y=o.y+lx*Math.sin(a)+ly*Math.cos(a);
   if(cars.some(c=>Math.hypot(c.x-x,c.y-y)<85))continue;const f=svPick(['law','snp','scav','wander']),keys=Object.keys(VEHICLES).filter(k=>VEHICLES[k].bodyClass!=='special'),key=svFactionKey(f,keys),c=makeCar(id++,x,y,a+Math.PI/2,key),z={id:'fuel-'+o.id,faction:f,home:{x,y},count:1,strength:1};survEquip(c);svFactionEquip(c,f,z,0);c.zone=z;c.zoneId=z.id;c.iaFuelParked=true;c.alert=false;c.lightsOff=true;c.factionHome={x,y};cars.push(c);
  }
 }
}
function iaMapSpecial(m){return m.highwayRoute||m.v34Highway||m.sv717Grave||m.sv32Hunt||m.sv32Trail||m.bossSpawn||m.hostage||m.mystery||m.tankerEvent||m.storyPeople||m.plot||m.id.includes('-fort-')||m.zones?.some(z=>z.ambush);}
function iaOrdinaryMap(m,r){
 if(m.id===SURV_RANGE){if(!m.iaRange8122){const d=mapDims(m),old=m.cells.slice();m.sw+=12;m.sh=Math.max(m.sh,10);const e=mapDims(m);m.cells=Array(e.cols*e.rows).fill('asphalt');for(let y=0;y<d.rows;y++)for(let x=0;x<d.cols;x++)m.cells[y*e.cols+x]=old[y*d.cols+x];m.iaRange8122=true;delete m.sv29Terrain;
   iaAddLot(m,d.w+740,880);const types=Object.keys(MAP_SURFACES).concat('ice'),pw=15*SV32_M,ph=45*SV32_M; m.iaSurfacePlots=types.map((type,i)=>({type,x:d.w+160+i*(pw+70),y:2000,w:pw,h:ph}));m.iaSpeedBump={x:d.w+2200,y:880,w:6*SV32_M,h:.65*SV32_M};
  }return m;
 }
 if(m.iaOrdinaryIndex||iaMapSpecial(m)||(!m.procedural&&m.id!==SURV_CITY))return m;
 m.iaOrdinaryIndex=r.iaOrdinaryCount=(r.iaOrdinaryCount||0)+1;
 if(m.iaOrdinaryIndex%3===0&&!m.desert)iaPlaceLot(m);
 return m;
}
function iaAddLot(m,x,y){
 const fuel=sv25Shape({type:'building',role:'fuel'}),area=6*4*(fuel.w+98)*(fuel.h+104),w=Math.sqrt(area*1.2),h=area/w;
 m.iaLots??=[];m.iaLots.push({x,y,w,h});sv32Obj(m,'building',x,y-h/2-130,0,{iaBigBuilding:true,name:'Большое здание'});
 for(const ix of [0,1,2,3])for(const iy of [0,1,2,3])if((ix===0||ix===3)===(iy===0||iy===3))sv32Obj(m,'streetlamp',x+lerp(-w/2+22,w/2-22,ix/3),y+lerp(-h/2+22,h/2-22,iy/3),0);
 return m.iaLots.at(-1);
}
function iaPlaceLot(m){
 if(!m.v34Vector)return false;const d=mapDims(m),f=sv25Shape({type:'building',role:'fuel'}),area=6*4*(f.w+98)*(f.h+104),w=Math.sqrt(area*1.2),h=area/w;
 let best=null;for(let y=h/2+280;y<d.h-h/2-70;y+=160)for(let x=w/2+70;x<d.w-w/2-70;x+=160){
  if(m.objects.some(o=>(mapBuilding(o.type)||o.type==='tunnel')&&Math.abs(o.x-x)<w/2+sv711ObjectRadius(o)+20&&o.y>y-h/2-265-sv711ObjectRadius(o)&&o.y<y+h/2+sv711ObjectRadius(o)))continue;
  const distance=v34RoadDist(m,x,y+h/2);if(!best||distance<best.distance)best={x,y,distance};
 }
 if(!best){const old=m.cells.slice();m.sw+=5;const next=mapDims(m);m.cells=Array(next.cols*next.rows).fill('grass');for(let j=0;j<d.rows;j++)for(let i=0;i<d.cols;i++)m.cells[j*next.cols+i]=old[j*d.cols+i];delete m.sv29Terrain;best={x:d.w+740,y:Math.max(h/2+280,d.h*.5)};}const {x,y}=best;m.objects=m.objects.filter(o=>!(Math.abs(o.x-x)<w/2+40&&o.y>y-h/2-250&&o.y<y+h/2+40));const lot=iaAddLot(m,x,y);
 let near=null,dd=Infinity;for(const r of m.roads.filter(r=>r.type==='asphalt'))for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y+h/2-a.y)*dy)/(dx*dx+dy*dy||1),0,1),q={x:a.x+dx*t,y:a.y+dy*t},v=Math.hypot(q.x-x,q.y-y-h/2);if(v<dd){dd=v;near=q;}}
 if(near){v34Road(m,[{x,y:y+h/2-10},near],100,'asphalt');v34RoadInvalidate(m);}return true;
}
function iaPlotSurface(m,x,y){for(const q of m.iaSurfacePlots||[])if(Math.abs(x-q.x)<=q.w/2&&Math.abs(y-q.y)<=q.h/2)return q.type;for(const q of m.iaLots||[])if(Math.abs(x-q.x)<=q.w/2&&Math.abs(y-q.y)<=q.h/2)return 'asphalt';return null;}
function iaPaintLots(g,m){g.save();for(const q of m.iaLots||[]){const {x,y,w,h}=q;g.fillStyle='#454b51';g.fillRect(x-w/2,y-h/2,w,h);g.strokeStyle='#d7d4bd';g.lineWidth=2;g.strokeRect(x-w/2+8,y-h/2+8,w-16,h-16);g.beginPath();for(let yy=y-h/2+115;yy<y+h/2-110;yy+=250){for(let xx=x-w/2+42;xx<x+w/2-35;xx+=45){g.moveTo(xx,yy-58);g.lineTo(xx,yy);g.moveTo(xx,yy+8);g.lineTo(xx,yy+66);}g.moveTo(x-w/2+42,yy+4);g.lineTo(x+w/2-42,yy+4);}g.stroke();}
 for(const q of m.iaSurfacePlots||[]){g.fillStyle=MAP_SURFACES[q.type]?.[1]||'#b7deed';g.fillRect(q.x-q.w/2,q.y-q.h/2,q.w,q.h);g.fillStyle='#e1e6e2';g.font='12px system-ui';g.textAlign='center';g.fillText(MAP_SURFACES[q.type]?.[0]||'Лёд',q.x,q.y-q.h/2-7);}iaPaintSpeedBump(g,m);g.restore();}
function iaReverseHighway(to,reverse){
 const r=customRun;if(!reverse)return sv25Transition(to);if(r.map.id===SURV_RANGE||r.map.sv717Grave||r.map.hostage||r.map.mystery||to===SURV_RANGE||to===SV717_GRAVE||to.startsWith('sv-hunt-')||to.startsWith('ia-desert-')||to.startsWith('sv-highway-')||iaGameRand()>=.4)return to;
 const depth=Number(to.split('-').at(-1))||2,tank=iaGameRand()<.5,key='sv-highway-'+(tank?'tanker-':'')+depth+'-reverse-'+Math.floor(clock*100),m=svGenerateHighway('sv-highway-'+(tank?'tanker-':'')+depth,r.id);m.id=key;m.v34ExitTarget=to;if(tank){m.name='Шоссе · Цистерна';m.tankerEvent=true;m.zones=[];}else {const exit=m.objects.filter(o=>o.type==='tunnel'&&o.target!==r.id);for(const o of exit)o.target=to;}r.generated[key]=m;return key;
}
