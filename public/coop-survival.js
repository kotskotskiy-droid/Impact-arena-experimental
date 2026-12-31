'use strict';
// First multiplayer survival milestone. Host owns simulation and transactions.
// Story scripts and standard shop UI remain solo-only until their RPCs are ported.
const CSV_GUEST=1000,CSV_CHUNK=10000,CSV_MAX_MAP=1000000,CSV_STATE_RATE=10,CSV_MOTION_RATE=30;
const csvLoad=sv711Loading;
function coopSurvActive(){return coopActive()&&coop.kind==='survival';}
function csvIsPartner(c){return coopSurvActive()&&c!==player&&c?.coopHuman&&c.alive;}
function csvPartnerVisible(c){return csvIsPartner(c)&&sv32Sight(player,c.x,c.y,false);}
function csvHumans(){return [cars.find(c=>c.coopSlot===0),cars.find(c=>c.coopSlot===1)];}
function csvJson(v){return JSON.parse(JSON.stringify(v,(k,x)=>k==='texture'||k==='factionTarget'||k==='targetedBy'||k==='burnSource'||k==='v33Nav'||k==='owner'&&x&&typeof x==='object'?undefined:x instanceof Set?Array.from(x):x instanceof Map?undefined:x));}
function csvHash(str){let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return (h>>>0).toString(16);}
function csvMsg(s,t,data={}){return coopSend(s,{t:'sv.'+t,epoch:s.epoch,...data},true);}
function csvLoading(s,msg){s.loading=true;s.loadingAt=coopNow();csvLoad.textContent=msg;csvLoad.hidden=false;clearInput();}
function csvRelease(s){s.loading=false;csvLoad.hidden=true;clearInput();prev=coopNow();accum=0;s.frameAt=coopNow();coopRecord(s,'survival.map.ready',{map:customRun.id,epoch:s.epoch});notify('ТЕРРИТОРИЯ · '+customRun.map.name);}
function csvAccount(c){return {fuel:survCapacity(c),money:0,tires:100,revives:0,deadEpoch:0,waiting:null,push:null};}
function csvStarter(c,slot){c.coopHuman=true;c.coopSlot=slot;c.faction=null;c.equipment.left=survItem('shotgun');c.cargo.fill(null);c.cargo[0]=survItem('repairkit');if(c.cargo.length>1)c.cargo[1]=survItem('shell');c.sv32TireWear=100;survApplySpec(c);}
function csvFindSpot(c,x,y,min=90){
 const r=Math.hypot(c.spec.length,c.spec.width)/2;
 for(let d=min;d<=420;d+=35)for(let j=0;j<24;j++){const a=j*TAU/24,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(px<M+r||px>W-M-r||py<M+r||py>H-M-r)continue;if(obstacles.some(o=>Math.hypot(o.x-px,o.y-py)<(o.r||0)+r+8)||cars.some(o=>o!==c&&o.alive&&Math.hypot(o.x-px,o.y-py)<Math.hypot(o.spec.length,o.spec.width)/2+r+12))continue;if(svSurfaceType(customRun.map,px,py)==='asphalt')return {x:px,y:py};}
 for(let d=min;d<=700;d+=35)for(let j=0;j<24;j++){const a=j*TAU/24,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(px>M+r&&px<W-M-r&&py>M+r&&py<H-M-r&&!obstacles.some(o=>Math.hypot(o.x-px,o.y-py)<(o.r||0)+r+8)&&!cars.some(o=>o!==c&&o.alive&&Math.hypot(o.x-px,o.y-py)<Math.hypot(o.spec.length,o.spec.width)/2+r+12))return {x:px,y:py};}
 throw Error('Нет свободного места для напарника');
}
function csvPlace(c,p){const q=csvFindSpot(c,p.x,p.y);Object.assign(c,{x:q.x,y:q.y,a:p.a,vx:0,vy:0,yawRate:0,mudSink:0,sv29Stuck:false,spawn:{...q,a:p.a},spawnShield:3});}
function coopSurvStart(s){
 s.epoch=1;s.accounts=[];s.targets=new Map();s.lastSeq=-1;s.seq=0;s.svLastInput={ctrl:coopIdle(),fire:false,slot:'left'};s.svInputAt=0;s.lastStateSend=0;s.mapTx=null;s.mapRx=null;s.lastWorld=0;s.actionSeq=0;s.lastAction=0;s.svLastMaps=0;csvResetMotion(s);s.weatherSaved=settings.survWeather;
 csvLoading(s,'СИНХРОНИЗАЦИЯ ТЕРРИТОРИИ…');if(s.slot!==0)return;
 survivalEnsureMaps();svHeroPending=null;startCustomTest(SURV_CITY,true,false);customRun.sv717.blocked=true;customRun.sv717.checkpoint=null;customRun.sv717.revive=false;csvLoading(s,'ПЕРЕДАЧА КАРТЫ НАПАРНИКУ…');
 csvStarter(player,0);const p=s.profiles[1],c=makeCar(CSV_GUEST,player.x,player.y,player.a,p.model);c.color=p.color;c.suspension=coopNumber(p.suspension,0,1,.5);survEquip(c);csvStarter(c,1);csvPlace(c,player);cars.push(c);s.accounts=[csvAccount(player),csvAccount(c)];csvApplyLocal(s);csvSendMap(s);
}
function csvRuntime(s){const r=customRun;return {hour:r.hour,weather:svWeather(),nextWeather:r.nextWeather,wetness:r.wetness,sv29Wind:r.sv29Wind,v33WeatherWeights:r.v33WeatherWeights,thunder:r.thunder||0,svNightNumber:r.svNightNumber||0,root:r.root,sv711Dust:r.sv711Dust||[],snow:r.sv79Snow?{layers:r.sv79Snow.layers,active:r.sv79Snow.active,elapsed:r.sv79Snow.elapsed}:null};}
function csvCar(c,full=false){const p=coopSnapshot(c);Object.assign(p,{spec:c.spec,color:c.color,coopSlot:c.coopSlot,highBeam:!!c.highBeam,coopHuman:!!c.coopHuman,faction:c.faction,unit:c.unit,symbol:c.symbol,neon:c.neon,lightsOff:!!c.lightsOff,alert:!!c.alert,equipment:c.equipment,cargo:c.coopHuman?c.cargo:[],weaponState:c.coopHuman?c.weaponState:{},maxHp:c.maxHp||100,sv32TireWear:c.sv32TireWear,sv32Puncture:c.sv32Puncture||null,sv32Changing:c.sv32Changing||null,sv29Temp:c.sv29Temp,sv29Stuck:!!c.sv29Stuck,sv714Stock:!!c.sv714Stock,coopReviveFor:c.coopReviveFor,bossTank:!!c.bossTank,tanker:!!c.tanker,sv32Chupa:!!c.sv32Chupa,burn:c.burn||0});return p;}
function csvLootData(){return survLoot.map((p,i)=>({id:p.csvId??(p.csvId=++coop.lootSeq),x:p.car?.x??p.x,y:p.car?.y??p.y,carId:p.car?.id,items:p.items||[],cash:0}));}
function csvMapState(s){s.lootSeq??=0;return {map:customRun.map,env:csvRuntime(s),accounts:s.accounts,cars:cars.map(c=>csvCar(c,true)),loot:csvLootData(),clock,pickups:pickups.map(p=>({...p,life:Number.isFinite(p.life)?p.life:1e9}))};}
function csvSendMap(s){
 const payload=JSON.stringify(csvJson(csvMapState(s)));if(payload.length>CSV_MAX_MAP)throw Error('Карта превышает лимит передачи');
 const parts=[];for(let i=0;i<payload.length;i+=CSV_CHUNK)parts.push(payload.slice(i,i+CSV_CHUNK));
 s.mapTx={parts,hash:csvHash(payload),next:0,started:false,ended:false};s.loadingAt=coopNow();coopRecord(s,'survival.map.send',{map:customRun.id,bytes:payload.length,parts:parts.length,epoch:s.epoch});
}
function csvSendParts(s){const t=s.mapTx;if(!t||t.ended)return;if(s.conn?.dataChannel?.bufferedAmount>64000||s.conn?.bufferSize>4)return;
 if(!t.started){if(!csvMsg(s,'map.begin',{n:t.parts.length,hash:t.hash}))return;t.started=true;}
 for(let i=0;i<3&&t.next<t.parts.length;i++){if(!csvMsg(s,'map.part',{i:t.next,data:t.parts[t.next]}))return;t.next++;}
 if(t.next===t.parts.length&&csvMsg(s,'map.end',{hash:t.hash}))t.ended=true;
}
function csvPaintMap(m){
 iaMiniBase=null;arenaKey='custom';trackNodes=[];const d=mapDims(m);W=d.w;H=d.h;
 const bgScale=Math.min(1,3072/Math.max(W,H));background.width=Math.round(W*bgScale);background.height=Math.round(H*bgScale);const g=background.getContext('2d');g.setTransform(bgScale,0,0,bgScale,0,0);
 if(m.v34Vector)v34DrawRoads(g,m);else for(let y=0;y<d.rows;y++)for(let x=0;x<d.cols;x++)paintMapCell(g,['water','mud'].includes(m.cells[y*d.cols+x])?sv29Ground(m,x,y):m.cells[y*d.cols+x],x*MAP_CELL,y*MAP_CELL,MAP_CELL);
 sv29PaintTerrain(g,m);svDrawRoadDetails(g,m);sv712PaintFuelCourts(g,m);g.strokeStyle='#a6a497';g.lineWidth=6;g.strokeRect(M,M,W-2*M,H-2*M);g.strokeStyle='#333b3d';g.lineWidth=2;g.strokeRect(M,M,W-2*M,H-2*M);
 obstacles=m.objects.filter(o=>!['tunnel','repair','boost','armor','ball','goal','spawn'].includes(o.type)).flatMap(sv25Obstacles);invalidateObstacleGrid();
}
function csvMakeRemote(p){p=iaAdaptCarSnapshot(p);const c=makeCar(p.id,p.x,p.y,p.a,p.spec?.key);Object.assign(c,p);c.marks=p.marks||[];c.equipment=p.equipment||{};c.cargo=p.cargo||[];c.weaponState=p.weaponState||{};return c;}
function csvInstall(s,data){
 if(!data?.map||!Array.isArray(data.map.cells)||!Array.isArray(data.map.objects)||!Array.isArray(data.cars)||data.cars.length>64||!Array.isArray(data.accounts)||data.accounts.length!==2)throw Error('Неверная карта');
 const m=data.map;customRun={root:data.env.root||SURV_CITY,survival:true,editor:false,id:m.id,map:m,generated:{},zoneCache:{[m.id]:m},maps:{},collected:new Set(),seenCars:new Map(),discovered:{[m.id]:new Set()},history:{nodes:{},edges:[],completed:[]},inventory:[],parts:[],warehouse:[],arsenal:[],cool:2,sv717:{phase:'idle',blocked:true},sv711Dust:[],sv32Flares:[],heroTrail:[],tireType:'normal',...data.env};
 s.netWeather=data.env.weather;matchMode='custom';testMode=false;rallyActive=false;highway=null;sportBall=null;bombState=null;particles=[];skids=[];looseParts=[];survShots=[];survFx=[];shake=0;hitBadges=[];clock=data.clock;pickups=data.pickups||[];cars=data.cars.map(csvMakeRemote);player=cars.find(c=>c.coopSlot===s.slot);if(!player)throw Error('Нет машины гостя');s.accounts=data.accounts;s.targets=new Map();s.lastSeq=-1;s.lastWorld=0;csvResetMotion(s);csvApplyLocal(s);csvApplyLoot(data.loot);csvPaintMap(m);sv32LightCache.stamp=-1;csvSnow(data.env.snow);svReveal();updateCamera(1,true);updateHUD();
}
function csvSnow(d){const r=customRun;if(!d){r.sv79Snow=null;return;}const old=r.sv79Snow,changed=!old||old.map!==r.map||old.active!==d.active||JSON.stringify(old.layers)!==JSON.stringify(d.layers);if(changed){r.sv79Snow={map:r.map,active:d.active??-1,layers:Array.isArray(d.layers)?d.layers.slice(-4):[],elapsed:d.elapsed||0};sv79SnowRebuild(r,r.sv79Snow);}else old.elapsed=d.elapsed;}
function csvApplyLoot(rows){survLoot=(rows||[]).map(p=>({csvId:p.id,x:p.x,y:p.y,car:cars.find(c=>c.id===p.carId),items:p.items||[],cash:0}));}
function csvApplyLocal(s){const a=s.accounts[s.slot];if(!a||!customRun)return;customRun.fuel=a.fuel;customRun.money=a.money;customRun.tires=a.tires;customRun.sv29Push=a.push||null;}
// Fast, small movement samples; inventory and body data change much less often.
const CSV_MOTION_FIELDS=['x','y','a','vx','vy','yawRate','roll','pitch','steerAngle','rpm','throttle','brakeLights','gear','hp','flash','slip','wheelSpin','spawnShield','redline','frontSlip','rearSlip','boost','sv32TireWear','sv29Temp'];
const CSV_MOTION_PREC=[10,10,1000,10,10,1000,1000,1000,1000,1,100,100,1,10,100,100,100,100,1,100,100,10,100,10];
function csvResetMotion(s){s.motionSeq=0;s.motionLast=-1;s.motionHistory=[];s.motionCursor=null;s.motionFrameAt=null;s.motionAt=0;s.motionJitter=0;s.motionPackets=0;s.motionGaps=0;s.motionDelay=.055;s.metaHashes=new Map();s.metaFullAt=-Infinity;s.lastStateSend=-Infinity;s.lastMotionSend=-Infinity;s.inputHash=null;s.lastInputSend=-Infinity;s.motionExtrapolated=0;s.lastRenderGap=0;s.lastRevealAt=-Infinity;s.lastHudAt=-Infinity;}
function csvMotionRows(){return cars.map(c=>[c.id,...CSV_MOTION_FIELDS.map((k,i)=>Number.isFinite(c[k])?Math.round(c[k]*CSV_MOTION_PREC[i])/CSV_MOTION_PREC[i]:typeof c[k]==='boolean'?+c[k]:k==='sv32TireWear'?100:0),c.alive?1:0]);}
function csvMotionSend(s){
 const m={t:'sv.motion',epoch:s.epoch,n:++s.motionSeq,time:Math.round(clock*1000)/1000,rows:csvMotionRows()};
 coopSend(s,m);
}
function csvReceiveMotion(s,m){
 if(s.loading||!Number.isInteger(m.n)||m.n<=s.motionLast||!Number.isFinite(m.time)||!Array.isArray(m.rows)||m.rows.length>64)return;
 const rows=new Map();for(const r of m.rows){if(!Array.isArray(r)||r.length!==CSV_MOTION_FIELDS.length+2||!r.every(Number.isFinite))return;rows.set(r[0],r);}
 const h=s.motionHistory,now=coopNow(),last=h.at(-1);if(last&&m.time<last.time)return;
 if(last&&m.time===last.time){s.motionLast=m.n;return;} // Host may send twice between physics ticks.
 if(last){const jitter=Math.abs((now-last.at)/1000-(m.time-last.time));s.motionJitter=lerp(s.motionJitter,Math.min(.25,jitter),.12);s.motionGaps+=Math.max(0,m.n-s.motionLast-1);}
 s.motionLast=m.n;s.motionAt=now;s.lastWorld=now;s.motionPackets++;h.push({time:m.time,at:now,rows});while(h.length>12)h.shift();
}
function csvRenderMotion(s){
 const h=s.motionHistory;if(s.loading||!h?.length)return;const now=coopNow(),last=h.at(-1),first=h[0];
 const dt=s.motionFrameAt==null?0:clamp((now-s.motionFrameAt)/1000,0,.1);if(s.motionFrameAt===now)return;s.motionFrameAt=now;
 s.lastRenderGap=Math.max(s.lastRenderGap||0,dt*1000);
 // Keep a short adaptive buffer and move the rendering clock continuously.
 // Never reset extrapolation time at every packet: that caused the sawtooth.
 s.motionDelay=clamp(.05+s.motionJitter*2,.05,.115);
 const desired=last.time+Math.min(.1,Math.max(0,(now-last.at)/1000))-s.motionDelay;
 if(s.motionCursor==null||desired-s.motionCursor>.3)s.motionCursor=Math.max(first.time,desired);
 else s.motionCursor=Math.max(s.motionCursor,Math.min(last.time+.06,s.motionCursor+dt*clamp(1+(desired-s.motionCursor)*5,.65,1.3)));
 const t=s.motionCursor;clock=t;let left=first,right=first;
 for(let i=1;i<h.length;i++){right=h[i];if(right.time>=t)break;left=right;}
 if(t>=last.time){left=right=last;}else if(t<=first.time){left=right=first;}
 const span=right.time-left.time,f=span>0?clamp((t-left.time)/span,0,1):0,extra=right===last&&t>last.time?clamp(t-last.time,0,.06):0;
 if(extra>0)s.motionExtrapolated++;
 for(const c of cars){let p=left.rows.get(c.id)||right.rows.get(c.id),q=right.rows.get(c.id)||p;if(!p||!q)continue;const discontinuity=Math.hypot(q[1]-p[1],q[2]-p[2])>250||(!p.at(-1)&&q.at(-1));if(discontinuity){p=q=t>=right.time?q:p;}
  for(let i=0;i<CSV_MOTION_FIELDS.length;i++){const k=CSV_MOTION_FIELDS[i],a=p[i+1],b=q[i+1];if(k==='a')c.a=a+angleDiff(b,a)*f+(extra?q[6]*extra:0);else if(k==='gear'||k==='hp'||k==='flash'||k==='spawnShield')c[k]=q[i+1];else c[k]=lerp(a,b,f);}
  if(extra){c.x+=q[4]*extra;c.y+=q[5]*extra;}c.alive=!!q.at(-1);
 }
}
function csvCarMeta(c){const p=csvCar(c);for(const k of [...CSV_MOTION_FIELDS,'redline','frontSlip','rearSlip','boost','boosting','sv32TireWear','sv29Temp'])delete p[k];return p;}
function csvApplyState(s,m){
 if(s.loading||m.epoch!==s.epoch||!Number.isInteger(m.seq)||m.seq<=s.lastSeq||!Array.isArray(m.cars)||!Array.isArray(m.ids)||!Array.isArray(m.accounts))return;
 s.lastSeq=m.seq;s.lastWorld=coopNow();if(s.motionCursor==null)clock=m.clock;const prevBy=new Map(cars.map(c=>[c.id,c]));
 for(const raw of m.cars){const p=iaAdaptCarSnapshot(raw);const c=prevBy.get(p.id);if(!c||c.spec?.key!==p.spec?.key||!c.alive&&p.alive){prevBy.set(p.id,csvMakeRemote(p));for(const sample of s.motionHistory)sample.rows.delete(p.id);continue;}const old={};for(const k of CSV_MOTION_FIELDS)if(k in c)old[k]=c[k];Object.assign(c,p,old);}
 cars=m.ids.map(id=>prevBy.get(id)).filter(Boolean);player=cars.find(c=>c.coopSlot===s.slot);s.accounts=m.accounts;Object.assign(customRun,m.env);s.netWeather=m.env.weather;csvSnow(m.env.snow);csvApplyLocal(s);csvApplyLoot(m.loot);survShots=(m.shots||[]).map(p=>({...p,c:cars.find(c=>c.id===p.car)}));survFx=m.fx||[];pickups=m.pickups||[];csvStatus(s);
}
function csvState(s){
 const now=coopNow(),full=now-s.metaFullAt>=2000,next=new Map(),changes=[];
 for(const c of cars){const p=csvCarMeta(c),hash=JSON.stringify(csvJson(p));next.set(c.id,hash);if(full||s.metaHashes.get(c.id)!==hash)changes.push({...p,x:c.x,y:c.y,a:c.a,vx:c.vx,vy:c.vy,hp:c.hp});}
 const m={t:'sv.state',epoch:s.epoch,seq:++s.seq,clock,env:csvRuntime(s),accounts:s.accounts,ids:cars.map(c=>c.id),cars:changes,loot:csvLootData(),pickups:pickups.map(p=>({...p,life:1e9})),shots:survShots.slice(-90).map(p=>({type:p.type,x:p.x,y:p.y,a:p.a,v:p.v,life:p.life,travel:p.travel||0,pellet:p.pellet,car:p.c?.id})),fx:survFx.slice(-40).map(({owner,...p})=>p)};
 const data=JSON.stringify(csvJson(m));if(data.length>180000){coopRecord(s,'survival.state.oversize',{bytes:data.length});return;}
 let sent=true;if(data.length<=CSV_CHUNK)sent=coopSend(s,JSON.parse(data));else{const n=Math.ceil(data.length/CSV_CHUNK);for(let i=0;i<n;i++)if(!coopSend(s,{t:'sv.state.part',epoch:s.epoch,seq:m.seq,n,i,data:data.slice(i*CSV_CHUNK,(i+1)*CSV_CHUNK)})){sent=false;break;}}
 if(sent){s.metaHashes=next;if(full)s.metaFullAt=now;}
}
function csvLocalInput(){const active=state==='playing'&&!document.hidden&&player?.alive;return {ctrl:active?coopControls(mergedInput()):coopIdle(),fire:!!(active&&(input.boost||survFirePad)),slot:player?.equipment?survActiveSlot():'left',auto:!!settings.survAutoFire,lightsOff:!!player?.lightsOff,highBeam:!!player?.highBeam};}
function coopSurvFireHeld(c,slot,target){const f=c.coopSlot===0?csvLocalInput():coopNow()-coop.svInputAt<400?coop.svLastInput:null;return !!(f&&slot===f.slot&&(f.fire||f.auto&&target));}
function csvControl(s,c){return c.coopSlot===0?csvLocalInput().ctrl:coopNow()-s.svInputAt<400?{...s.svLastInput.ctrl}:coopIdle();}
function csvFindHostileFocus(c){return csvHumans().filter(p=>p?.alive).sort((a,b)=>Math.hypot(c.x-a.x,c.y-a.y)-Math.hypot(c.x-b.x,c.y-b.y))[0]||player;}
function csvWithPlayer(c,fn){const old=player;player=c;try{return fn();}finally{player=old;}}
// AI visibility must not use the host's screen coordinates for a distant guest.
function csvWithPerception(c,fn){if(c===player)return fn();const saved={cx:view.cx,cy:view.cy,x:view.x,y:view.y,rotation:view.rotation};view.cx=c.x;view.cy=c.y;view.x=view.w/2-c.x*view.s;view.y=view.h/2-c.y*view.s;view.rotation=settings.cameraMode==='follow'?-c.a-Math.PI/2:0;try{return csvWithPlayer(c,fn);}finally{Object.assign(view,saved);}}
function csvDriveHuman(s,c,dt){const a=s.accounts[c.coopSlot],ctrl=csvControl(s,c);ctrl.boost=false;const r=customRun;csvWithPlayer(c,()=>{const saved={fuel:r.fuel,tires:r.tires,sv29Push:r.sv29Push,sv29Raw:r.sv29Raw};r.fuel=a.fuel;r.tires=a.tires;r.sv29Push=a.push||null;r.sv29Raw=ctrl;sv29PrepareControl(r,ctrl,dt);survConsume(c,dt,ctrl);c.customGrip=svGrip(c,dt);if(!sv32Vehicle(c,ctrl,dt)&&!sv29VehicleTick(c,ctrl,dt))drive(c,ctrl,dt);a.fuel=r.fuel;a.tires=c.sv32TireWear??r.tires;a.push=r.sv29Push;Object.assign(r,saved);});}
function csvTickHost(s,dt){
 const r=customRun;clock+=dt;r.cool=Math.max(0,r.cool-dt);svAdvanceHour(r,dt/120);svWorldTick(dt);sv29WorldTick(r,dt);v33WorldTick(r,dt);for(const c of csvHumans())if(c&&c!==player)c.spawnShield=Math.max(0,(c.spawnShield||0)-dt);shake*=Math.pow(.002,dt);syncObstacleGrid();
 for(const c of cars){if(c.sv714Stock)continue;tickVehicleExtras(c,dt);engineSmoke(c,dt);if(c.alive){if(c.coopHuman)csvDriveHuman(s,c,dt);else{c.customGrip=svGrip(c,dt);const cc=csvWithPerception(csvFindHostileFocus(c),()=>customEnemyControl(c,dt));cc.boost=false;if(!sv32Vehicle(c,cc,dt)&&!sv29VehicleTick(c,cc,dt))drive(c,cc,dt);}contactWall(c);resolveObstacleCollisions(c);}else{c.vx*=Math.exp(-5*dt);c.vy*=Math.exp(-5*dt);c.x+=c.vx*dt;c.y+=c.vy*dt;}}
 resolveCarCollisions();survCombatTick(dt,csvLocalInput().ctrl);updateDebris(dt);csvRewards(s);csvTunnelTick(s);csvApplyLocal(s);csvStatus(s);updateHUD();
}
function csvRewards(s){for(const c of cars){if(c.coopHuman&&!c.alive){const a=s.accounts[c.coopSlot];if(!a.deadEpoch){a.deadEpoch=s.epoch;coopRecord(s,'survival.death',{slot:c.coopSlot,epoch:s.epoch});}}if(c.coopHuman||c.sv714Stock||c.alive||c.csvPaid)continue;c.csvPaid=true;const killer=cars.find(v=>v.id===c.lastHit&&v.coopHuman);if(killer){s.accounts[killer.coopSlot].money+=(c.cash||0);}for(const p of survLoot)if(p.car===c)p.cash=0;}}
function csvTunnelTick(s){
 if(customRun.cool>0||s.loading)return;const humans=csvHumans();for(const c of humans){const a=s.accounts[c.coopSlot];const tunnel=c.alive&&customRun.map.objects.find(o=>o.type==='tunnel'&&!o.v34Locked&&o.target&&Math.hypot(c.x-o.x,c.y-o.y)<60);a.waiting=tunnel?.id||null;}
 const live=humans.filter(c=>c.alive);if(!live.length)return;const id=s.accounts[live[0].coopSlot].waiting;if(id&&live.every(c=>s.accounts[c.coopSlot].waiting===id)){const o=customRun.map.objects.find(o=>o.id===id);if(o){s.transit=o.target;csvLoading(s,'ЗАГРУЗКА СЛЕДУЮЩЕЙ ТЕРРИТОРИИ…');}}
}
function csvTransit(s,to){
 const old=customRun.id,g=csvHumans()[1];s.epoch++;s.seq=0;s.lastSeq=-1;s.stateRx=null;csvResetMotion(s);for(const a of s.accounts){a.waiting=null;a.push=null;}
 if(!customLoadMap(to,old))throw Error('Карта перехода не найдена');svAdvanceHour(customRun,1);customRun.sv717.checkpoint=null;
 cars=cars.filter(c=>c.id!==CSV_GUEST);csvPlace(g,player);cars.push(g);for(const o of customRun.map.objects)if(o.type==='tunnel'&&o.target===old)o.v34Locked=true;
 delete customRun.maps[old];delete customRun.generated[old];delete customRun.zoneCache[old];delete customRun.discovered[old];customRun.cool=3;csvParkRevives(s);csvApplyLocal(s);csvSendMap(s);coopRecord(s,'survival.transition',{from:old,to,epoch:s.epoch});
}
function csvStatus(s){
 if(!player?.coopHuman)return;const a=s.accounts[s.slot],other=s.accounts[1-s.slot],mate=csvHumans()[1-s.slot];if(!a||!other)return;
 const can=csvCanRevive(s,s.slot);const text=!player.alive?(mate?.alive?(can?'НАПАРНИК У ГАРАЖА · МОЖНО ВЕРНУТЬСЯ':a.revives?'ЖИЗНЬ ИЗРАСХОДОВАНА · НАБЛЮДЕНИЕ':'ПОГИБ · ЖДИ ГАРАЖ НА СЛЕДУЮЩЕЙ КАРТЕ'):'ОБА ИГРОКА ПОГИБЛИ'):a.waiting?'В ТОННЕЛЕ · ОЖИДАНИЕ НАПАРНИКА':other.waiting?'НАПАРНИК У ТОННЕЛЯ':mate?.alive?'':'НАПАРНИК ПОГИБ';
 $('csvStatus').hidden=!text;$('csvStatus').textContent=text;$('csvRevive').hidden=!can;$('csvExit').hidden=!!player.alive;$('csvFuel').hidden=!player.alive||Math.hypot(player.vx,player.vy)>25||!customRun.map.objects.some(o=>o.role==='fuel'&&!o.destroyed&&Math.hypot(o.x-player.x,o.y-player.y)<85);
}
function csvParkRevives(s){for(const [slot,c] of csvHumans().entries()){const a=s.accounts[slot];a.reviveCarId=null;if(c.alive||a.revives||!a.deadEpoch||s.epoch<=a.deadEpoch)continue;const garage=customRun.map.objects.find(o=>o.role==='garage'&&!o.destroyed);if(!garage)continue;const pos=mapMarker(garage),keys=Object.keys(VEHICLES).filter(k=>VEHICLES[k].bodyClass!=='special'),n=makeCar(1001+slot,pos.x,pos.y,0,svPick(keys));n.color=svPick(palette);n.sv714Stock=true;n.coopReviveFor=slot;survEquip(n);n.cargo[0]=survItem('repairkit');let p;try{p=csvFindSpot(n,pos.x,pos.y,38);}catch{continue;}n.x=p.x;n.y=p.y;n.a=(garage.rot||0)*Math.PI/180;cars.push(n);a.reviveCarId=n.id;}}
function csvCanRevive(s,slot){const a=s.accounts[slot],pair=csvHumans(),c=pair[slot],mate=pair[1-slot];return !!(a&&c&&!c.alive&&mate?.alive&&!a.revives&&a.deadEpoch&&s.epoch>a.deadEpoch&&cars.some(v=>v.id===a.reviveCarId&&v.coopReviveFor===slot&&Math.hypot(v.x-mate.x,v.y-mate.y)<120));}
function csvAct(s,slot,action){const c=csvHumans()[slot],a=s.accounts[slot];if(!c||!a||s.loading)return false;
 if(action.kind==='revive'){if(!csvCanRevive(s,slot))return false;const n=cars.find(v=>v.id===a.reviveCarId);if(!n)return false;cars=cars.filter(v=>v!==c);n.id=c.id;n.coopHuman=true;n.coopSlot=slot;n.sv714Stock=false;delete n.coopReviveFor;csvPlace(n,csvHumans()[1-slot]);if(slot===0)player=n;a.revives++;a.deadEpoch=0;a.reviveCarId=null;a.push=null;a.fuel=survCapacity(n);a.tires=100;return true;}
 if(!c.alive)return false;
 if(action.kind==='push'){if(a.push){a.push=null;return true;}if(!c.sv29Stuck&&a.fuel>.01)return false;a.push={reason:c.sv29Stuck?'mud':'fuel',next:'gas',cool:0,time:0,speed:0,steps:0,hits:0,gas:false,brake:false,feedback:''};return true;}
 if(action.kind==='tire'){if(!c.sv32Puncture||c.sv32Changing||Math.hypot(c.vx,c.vy)>7)return false;if(c.equipment?.wheels?.id==='bigfootWheels'){c.sv32Changing={time:0,stage:0,duration:7,patch:true};return true;}if(c.sv32SpareUsed){const i=c.cargo.findIndex(v=>v?.id==='tirekit');if(i<0)return false;c.cargo[i]=null;}c.sv32SpareUsed=true;c.sv32Changing={time:0,stage:0};return true;}
 if(action.kind==='fuel'){if(Math.hypot(c.vx,c.vy)>25||!customRun.map.objects.some(o=>o.role==='fuel'&&!o.destroyed&&Math.hypot(o.x-c.x,o.y-c.y)<85))return false;a.fuel=survCapacity(c);return true;}
 if(action.kind==='loot'){const p=survLoot.find(x=>x.csvId===action.id),i=action.index,free=c.cargo.indexOf(null);if(!p||!Number.isInteger(i)||!p.items?.[i]||free<0||Math.hypot(c.x-(p.car?.x??p.x),c.y-(p.car?.y??p.y))>=157.5||survLineBlocked(c.x,c.y,p.car?.x??p.x,p.car?.y??p.y))return false;c.cargo[free]=p.items[i];p.items[i]=null;return true;}
 if(action.kind==='drop'||action.kind==='repair'){const i=action.index;if(!Number.isInteger(i)||!c.cargo[i])return false;const item=c.cargo[i];if(action.kind==='repair'){if(item.id!=='repairkit'||c.hp>=100)return false;const old=c.hp;c.hp=Math.min(100,c.hp+32);repairMarks(c,c.hp-old,old);}else survLoot.push({csvId:++s.lootSeq,x:c.x,y:c.y,items:[item],cash:0});c.cargo[i]=null;return true;}
 if(action.kind==='equip'){const i=action.index,item=c.cargo[i];if(!Number.isInteger(i)||!svIsWeapon(item)||c.equipment.left)return false;c.equipment.left=item;c.cargo[i]=null;survApplySpec(c);return true;}
 return false;
}
function csvRequest(action){const s=coop;if(!coopSurvActive())return;if(s.slot===0){notify(csvAct(s,0,action)?'ГОТОВО':'ДЕЙСТВИЕ НЕДОСТУПНО');}else csvMsg(s,'action',{n:++s.actionSeq,action});if(customServiceOpen){customServiceOpen=false;customService.hidden=true;state='playing';clearInput();}}
function csvOpen(source,loot){if(!player?.alive)return;if(source==='loot'&&!loot)loot=survNearestLoot();if(source==='loot'&&!loot)return;customServiceObject=null;customServiceOpen=true;customService.hidden=false;state='custom-service';clearInput();survClearFire();csClear(source==='loot'?'ОБЩАЯ ДОБЫЧА':'БАГАЖ · КООП');const items=source==='loot'?loot.items:player.cargo;items.forEach((item,i)=>{if(!item)return;if(source==='loot')csButton('Взять · '+svItemText(item),()=>csvRequest({kind:'loot',id:loot.csvId,index:i}));else{csButton('Выбросить · '+svItemText(item),()=>csvRequest({kind:'drop',index:i}));if(item.id==='repairkit')csButton('Использовать ремкомплект',()=>csvRequest({kind:'repair',index:i}));if(svIsWeapon(item)&&!player.equipment.left)csButton('Установить на левое крыло',()=>csvRequest({kind:'equip',index:i}));}});}
function coopSurvNetwork(s,now){
 if(s.loading){if(now-s.loadingAt>45000){coopFail(s,'Карта не синхронизировалась за 45 секунд. Скачай журнал.');return;}if(s.slot===0){if(s.transit){const to=s.transit;s.transit=null;try{csvTransit(s,to);}catch(e){coopFrameError(s,'map.transition',e);coopFail(s,'Ошибка перехода: '+e.message);return;}}csvSendParts(s);}return;}
 if(s.slot===0){if(now-s.lastStateSend>=1000/CSV_STATE_RATE-8){s.lastStateSend=now;csvState(s);}if(now-s.lastMotionSend>=1000/CSV_MOTION_RATE-5){s.lastMotionSend=now;csvMotionSend(s);}}else{const f=csvLocalInput(),hash=JSON.stringify(f);if(hash!==s.inputHash||now-s.lastInputSend>=95){if(coopSend(s,{t:'sv.input',epoch:s.epoch,input:f})){s.inputHash=hash;s.lastInputSend=now;}}}
}
function coopSurvReceive(s,m){
 if(!m.t.startsWith('sv.'))return false;try{
 if(m.t==='sv.map.begin'&&s.slot===1&&Number.isInteger(m.epoch)&&m.epoch>=s.epoch&&m.epoch<=s.epoch+1&&Number.isInteger(m.n)&&m.n>0&&m.n<=Math.ceil(CSV_MAX_MAP/CSV_CHUNK)&&typeof m.hash==='string'){s.epoch=m.epoch;s.mapRx={parts:Array(m.n).fill(null),hash:m.hash};csvLoading(s,'ПОЛУЧЕНИЕ КАРТЫ…');return true;}
 if(m.epoch!==s.epoch)return true;
 if(m.t==='sv.map.part'&&s.slot===1&&s.mapRx&&Number.isInteger(m.i)&&m.i>=0&&m.i<s.mapRx.parts.length&&typeof m.data==='string'&&m.data.length<=CSV_CHUNK){s.mapRx.parts[m.i]=m.data;return true;}
 if(m.t==='sv.map.end'&&s.slot===1&&s.mapRx){const rx=s.mapRx;if(rx.parts.includes(null))throw Error('Не все части карты получены');const raw=rx.parts.join('');if(csvHash(raw)!==rx.hash||rx.hash!==m.hash)throw Error('Контрольная сумма карты не совпала');csvInstall(s,JSON.parse(raw));s.mapRx=null;csvMsg(s,'map.ready',{hash:rx.hash});return true;}
 if(m.t==='sv.map.ready'&&s.slot===0&&s.mapTx?.ended&&m.hash===s.mapTx.hash){s.mapTx=null;csvMsg(s,'go');csvRelease(s);return true;}
 if(m.t==='sv.go'&&s.slot===1&&customRun?.map&&!s.mapRx){csvRelease(s);return true;}
 if(m.t==='sv.motion'&&s.slot===1){csvReceiveMotion(s,m);return true;}
 if(m.t==='sv.state'&&s.slot===1){csvApplyState(s,m);return true;}
 if(m.t==='sv.state.part'&&s.slot===1&&!s.loading&&Number.isInteger(m.seq)&&m.seq>s.lastSeq&&Number.isInteger(m.n)&&m.n>0&&m.n<=18&&Number.isInteger(m.i)&&m.i>=0&&m.i<m.n&&typeof m.data==='string'&&m.data.length<=CSV_CHUNK){if(!s.stateRx||s.stateRx.seq<m.seq)s.stateRx={seq:m.seq,parts:Array(m.n).fill(null)};const q=s.stateRx;if(q.seq!==m.seq||q.parts.length!==m.n)return true;q.parts[m.i]=m.data;if(!q.parts.includes(null)){csvApplyState(s,JSON.parse(q.parts.join('')));s.stateRx=null;}return true;}
 if(m.t==='sv.input'&&s.slot===0&&!s.loading){const f=m.input;s.svLastInput={ctrl:coopControls(f?.ctrl),fire:f?.fire===true,auto:f?.auto===true,slot:['left','right','roof','window','trunkWeapon'].includes(f?.slot)?f.slot:'left'};const guest=csvHumans()[1];if(guest){guest.lightsOff=f?.lightsOff===true;guest.highBeam=f?.highBeam===true;}s.svInputAt=coopNow();return true;}
 if(m.t==='sv.action'&&s.slot===0&&Number.isInteger(m.n)&&m.n>s.lastAction&&m.action){s.lastAction=m.n;const ok=csvAct(s,1,m.action);csvMsg(s,'action.result',{ok});return true;}
 if(m.t==='sv.action.result'&&s.slot===1){notify(m.ok?'ГОТОВО':'ДЕЙСТВИЕ НЕДОСТУПНО');return true;}
 }catch(e){coopFrameError(s,'survival.packet',e);coopFail(s,'Ошибка синхронизации выживания: '+e.message);}return true;
}
function coopSurvTick(s,dt){if(s.loading)return;if(s.slot===0){const start=coopNow();csvTickHost(s,dt);s.physMS+=coopNow()-start;s.steps++;return;}
 csvRenderMotion(s);if(clock-(s.lastRevealAt??-Infinity)>.12){s.lastRevealAt=clock;svReveal();}updateDebris(dt);if(clock-(s.lastHudAt??-Infinity)>.10){s.lastHudAt=clock;updateHUD();}}
function coopSurvCleanup(s){csvLoad.hidden=true;$('csvStatus').hidden=$('csvRevive').hidden=$('csvExit').hidden=$('csvFuel').hidden=true;customServiceOpen=false;customService.hidden=true;customRun=null;survLoot=[];survShots=[];survFx=[];matchMode='annihilation';document.body.classList.remove('survival-mode');}
const csvOldOpen=svOpen;svOpen=function(source,loot=null){if(coopSurvActive())return csvOpen(source,loot);return csvOldOpen(source,loot);};
const csvOldEntryProtected=v33EntryProtected;v33EntryProtected=function(v,c){if(coopSurvActive()&&v.coopHuman)return v.spawnShield>0||customRun.root!==SURV_RANGE&&!!c?.v33Ambush&&Math.hypot(c.x-v.spawn.x,c.y-v.spawn.y)<50*SV32_M;return csvOldEntryProtected(v,c);};
const csvOldCanSee=svCanSee;svCanSee=function(c,v){if(coopSurvActive()&&v.coopHuman&&v!==player&&!c.coopHuman)return csvWithPerception(v,()=>csvOldCanSee(c,v));return csvOldCanSee(c,v);};
const csvOldBotFire=v33BotCanFireAt;v33BotCanFireAt=function(c,v){if(coopSurvActive()&&v.coopHuman&&v!==player&&!c.coopHuman)return csvWithPerception(v,()=>csvOldBotFire(c,v));return csvOldBotFire(c,v);};
const csvOldWeather=svWeather;svWeather=function(){return coopSurvActive()&&coop.slot===1&&coop.netWeather?coop.netWeather:csvOldWeather();};
const csvOldCamera=updateCamera;updateCamera=function(dt,snap=false){if(coopSurvActive()&&player?.coopHuman&&!player.alive){const mate=csvHumans()[1-coop.slot];if(mate?.alive)return csvWithPlayer(mate,()=>csvOldCamera(dt,snap));}return csvOldCamera(dt,snap);};
const csvOldShopExit=sv717ShopExit;sv717ShopExit=function(o){if(!coopSurvActive())return csvOldShopExit(o);};
const csvStatusEl=document.createElement('div');csvStatusEl.id='csvStatus';csvStatusEl.hidden=true;Object.assign(csvStatusEl.style,{position:'fixed',top:'24%',left:'50%',transform:'translateX(-50%)',background:'#102633e8',color:'#d7f6fc',zIndex:'90',padding:'10px',borderRadius:'8px',fontSize:'12px',pointerEvents:'none',textAlign:'center'});document.body.appendChild(csvStatusEl);
for(const [id,label,fn,top] of [['csvRevive','ПРОДОЛЖИТЬ?',()=>csvRequest({kind:'revive'}),'32%'],['csvExit','ВЫЙТИ В МЕНЮ',()=>goMainMenu(),'42%'],['csvFuel','ЗАПРАВИТЬСЯ',()=>csvRequest({kind:'fuel'}),'32%']]){const b=document.createElement('button');b.id=id;b.textContent=label;b.hidden=true;b.className='secondary';Object.assign(b.style,{position:'fixed',top,left:'50%',transform:'translateX(-50%)',zIndex:'100',padding:'10px'});b.onclick=fn;document.body.appendChild(b);}
function csvModeUi(){const is=$('coopKind').value==='survival';$('coopMode').disabled=is;$('coopBots').disabled=is;}
$('coopKind').onchange=csvModeUi;csvModeUi();

const csvOldPush=$('sv29PushButton').onclick;$('sv29PushButton').onclick=()=>coopSurvActive()?csvRequest({kind:'push'}):csvOldPush();

const csvOldTire=sv32TireButton.onclick;sv32TireButton.onclick=()=>coopSurvActive()?csvRequest({kind:'tire'}):csvOldTire();
