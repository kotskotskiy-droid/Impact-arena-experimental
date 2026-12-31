'use strict';
// Cemetery quest and unique headlights. The grave map is not part of normal progression.
const SV717_GRAVE='sv-grave-night',SV717_COOLDOWN='impact-night-grave-cooldown';
const SV718_Z_SCALE=1.2,SV718_TRACK_CAP=160,SV718_BURST_CAP=24,SV718_TRAIL_LIFE=12;
si('darkEyes','Глаза в темноте','parts',['headlights'],'Брут +30% · красные контуры скрытых врагов ночью · снять только днём · гаснут при 10% HP',{rare:true});
function sv717Start(r){r.sv717={rolled:[],reward:false,revive:false,phase:'idle'};if(r.root===SURV_RANGE)return;try{const n=Math.max(0,Number(coopStorage.getItem(SV717_COOLDOWN))||0);r.sv717.blocked=n>0;if(n)coopStorage.setItem(SV717_COOLDOWN,String(n-1));}catch{}}
function sv717Clone(v,seen=new Map()){if(!v||typeof v!=='object')return v;if(seen.has(v))return seen.get(v);if(v instanceof Set){const n=new Set();seen.set(v,n);for(const x of v)n.add(sv717Clone(x,seen));return n;}if(v instanceof Map){const n=new Map();seen.set(v,n);for(const [k,x] of v)n.set(sv717Clone(k,seen),sv717Clone(x,seen));return n;}const n=Array.isArray(v)?[]:{};seen.set(v,n);for(const k of Object.keys(v)){if(['_v34RoadIdx','v33Nav','sv29Terrain','sprite'].includes(k))continue;n[k]=sv717Clone(v[k],seen);}return n;}
const SV717_RES=['iaOrdinaryCount','fuel','money','tires','tireType','canister','inventory','warehouse','arsenal','parts','hour','weather','nextWeather','weatherTimer','wetness','svNightNumber','sv29Wind','sv32Flares','collected','discovered','seenCars','sv714Law','sv714Trades','hostage','forecaster','v33WeatherWeights','v33WeatherTarget','sv29StormClock','sv29Snow','thunder','nextThunder','svRangeWeather','heroOfferUsed','v33RedFlare','v33PerceptionAt','revealTick','svRangeWind','sv29Test','sv719PlayerFireCool'];
function sv717Checkpoint(r){if(!r.sv717||r.map?.sv717Grave||r.sv717.suppress||r.sv717.blocked||r.sv717.phase==='done'&&!r.sv717.revive)return;const res={};for(const k of SV717_RES)res[k]=r[k];r.sv717.checkpoint=sv717Clone({id:r.id,map:r.map,cars,pickups,loot:survLoot,res,clock});}
function sv717Wagon(x,y,a=0){const c=makeCar(917,x,y,a,'wagon');survEquip(c);c.color='#231e28';c.storyParked=true;c.sv717Wagon=true;c.lightsOff=false;c.highBeam=true;c.spawnShield=99999;cars.push(c);return c;}
function sv717WagonRemove(e){if(e.wagon)cars=cars.filter(c=>c!==e.wagon);e.wagon=null;}
function sv717ShopExit(o){const r=customRun,e=r?.sv717;if(!e||r.root===SURV_RANGE||e.blocked||e.phase!=='idle'||o?.role!=='shop'||r.hour<20+40/60||r.hour>21+55/60)return;const day=r.svNightNumber||0;if(e.rolled.includes(day))return;e.rolled.push(day);if(iaGameRand()>=.5)return;
 const pos=v33FindSpawn(player.x+110,player.y+70,VEHICLES.wagon,70);if(!pos)return;e.origin={id:r.id,shop:o.id,x:player.x,y:player.y,a:player.a};e.wagon=sv717Wagon(pos.x,pos.y,Math.atan2(player.y-pos.y,player.x-pos.x));e.phase='offer';e.t=0;}
function sv717Offer(r){const e=r.sv717;customServiceObject={role:'nightOffer'};customServiceOpen=true;customService.hidden=false;state='custom-service';clearInput();csClear('Незнакомец');csText('Добрый вечер, мне нужна ваша помощь… а вам пригодится моя. Согласны?');$('csBack').hidden=true;csButton('Согласиться',()=>sv717Choice(r,true));csButton('Отказаться',()=>sv717Choice(r,false));}
function sv717Choice(r,yes){const e=r.sv717;closeCustomService();$('csBack').hidden=false;e.phase=yes?'accepted':'decline';e.t=0;if(!yes){if(e.wagon)e.wagon.a+=Math.PI;return;}sv717WagonRemove(e);const m=r.map,d=mapDims(m),candidates=[];for(const road of m.roads||[])for(const p of road.p)if(p.x>100&&p.y>100&&p.x<d.w-100&&p.y<d.h-100&&Math.hypot(p.x-player.x,p.y-player.y)>350&&m.objects.every(o=>Math.hypot(p.x-o.x,p.y-o.y)>sv711ObjectRadius(o)+100))candidates.push(p);const p=candidates.sort((a,b)=>Math.hypot(b.x-player.x,b.y-player.y)-Math.hypot(a.x-player.x,a.y-player.y))[0]||v33FindSpawn(player.x+430,player.y+300,VEHICLES.wagon,250)||{x:clamp(player.x+450,120,d.w-120),y:clamp(player.y+350,120,d.h-120)};const o={id:'sv717-portal',type:'tunnel',target:SV717_GRAVE,name:'Странный тоннель',x:p.x,y:p.y,rot:0};m.objects.push(o);e.portal=o;sv717Build(r);notify('СОБЫТИЕ: НОЧЬ МЕРТВЫХ ЖИВЦОВ');iaMiniBase=null;}
function sv717Build(r){const m={id:SV717_GRAVE,name:'Ночь мертвых живцов',sw:6,sh:6,cells:Array(900).fill('grass'),objects:[],zones:[],roads:[],v34Vector:true,sv717Grave:true,physics:'normal',spawn:{x:220,y:960},graves:[],zombies:[]};
 v34Road(m,[{x:120,y:960},{x:1800,y:960}],118);v34Road(m,[{x:960,y:150},{x:960,y:1770}],105);for(const y of [440,1480])v34Road(m,[{x:260,y},{x:1660,y}],80,'dirt');for(const x of [300,1620])v34Road(m,[{x,y:440},{x,y:1480}],80,'dirt');v34Raster(m);
 m.objects.push({id:'sv717-exit',type:'tunnel',target:r.id,v34Locked:true,x:120,y:960,rot:0,name:'Выход'});m.objects.push({id:'sv717-house',type:'house1',role:'none',x:1090,y:820,rot:0,sv717Black:true});for(let y=220;y<1720;y+=100)for(let x=220;x<1720;x+=105)if(v34RoadDist(m,x,y)>40&&Math.hypot(x-1090,y-820)>100)m.graves.push({x,y,broken:false});r.generated[m.id]=m;r.zoneCache??={};r.zoneCache[m.id]=m;}
function sv717Enter(r){const e=r.sv717,m=r.map;if(!m.sv717Grave)return;r.hour=0;r.weather='clear';r.nextThunder=null;r.thunder=0;m.sv717Rain=false;sv718Clear(m);sv717WagonRemove(e);e.phase=e.reviveScene?'reviving':'arrival';e.t=0;e.travel=0;e.lastX=player.x;e.lastY=player.y;if(e.reviveScene){m.objects=[];m.zombies=[];m.graveReveal=true;obstacles=[];invalidateObstacleGrid();updateCamera(1,true);sv717Approach(e);return;}e.wagon=sv717Wagon(1055,960,Math.PI);}
function sv717Tear(e){const slots=Object.keys(player.equipment||{}).filter(k=>player.equipment[k]&&!['wheels','tank','engine','gearbox','drive','suspension'].includes(k));if(!slots.length)return;const k=svPick(slots);e.torn??={};e.torn[k]=player.equipment[k];player.equipment[k]=null;survApplySpec(player);notify('МЕРТВЕЦЫ СОРВАЛИ: '+survDef(e.torn[k]).name);}
function sv717Tick(r,dt,control){const e=r.sv717,m=r.map;if(!e||!m.sv717Grave||!player.alive)return;
 if(e.phase==='arrival'){e.travel+=Math.hypot(player.x-e.lastX,player.y-e.lastY);e.lastX=player.x;e.lastY=player.y;if(!m.sv717Rain&&e.travel>=5*SV32_M){m.sv717Rain=true;r.thunder=.7;svThunder();}if(Math.hypot(player.x-960,player.y-960)<140){e.phase='brief';e.t=0;notify('Мои подопечные совсем обнаглели, поразбегались и не слушаются. Поезжай и верни их на место.',6500);}return;}
 if(e.phase==='leaveHouse'){if(Math.hypot(player.x-960,player.y-960)>260){sv717WagonRemove(e);m.objects=[];obstacles=[];invalidateObstacleGrid();m.graveReveal=true;e.phase='fight';e.t=0;e.kills=0;e.spawnAt=0;sv718Clear(m);notify('ВЫХОДА НЕТ, ПОКА БЕСПОКОЙНЫЕ ДУШИ НЕ ОБРЕТУТ ПОКОЙ');}return;}
 if(e.phase!=='fight')return;e.t+=dt;
 // Count each killed zombie once, then release it immediately; effects are independent.
 sv718FeedbackTick(m,dt);
 let n=0;for(const z of m.zombies){if(z.dead){if(!z.counted){z.counted=true;if(e.kills<66){e.kills++;sv718DeathLightning(m,e.kills);}if(!z.sv718Burst)sv718Burst(z,false);}continue;}m.zombies[n++]=z;}m.zombies.length=n;
 const living=m.zombies;sv719ZombieStatus(r,living,dt);
 if(e.kills>=66&&!living.length){e.phase='thanks';e.t=0;sv717Approach(e);return;}
 if(e.kills+living.length<66&&living.length<10&&e.t>=e.spawnAt){const available=m.graves.filter(g=>Math.hypot(g.x-player.x,g.y-player.y)>95&&Math.abs(g.x-view.cx)<view.w/view.s*.55&&Math.abs(g.y-view.cy)<view.h/view.s*.55&&!living.some(z=>Math.hypot(z.x-g.x,z.y-g.y)<35));if(available.length){const g=svPick(available);living.push({x:g.x,y:g.y,a:0,hp:14,sv717Zombie:true,dead:false,rise:0,hits:0,nextHit:0});}e.spawnAt=e.t+.36;}
 let contact=0;
 for(const z of living){
  if(z.dead)continue;
  z.rise=Math.min(1,z.rise+dt*2);if(z.rise<1)continue;
  if(z.grab){
   if(sv718ShakeOff(z,player,dt,control))continue;
   if(z.sv719Stun>0){sv718GrabPose(z,player);contact++;z.nextHit=Math.max(z.nextHit,e.t+.1);continue;}
   z.grab.t=Math.min(1,z.grab.t+dt*1.5);sv718GrabPose(z,player);contact++;
   if(e.t>=z.nextHit){z.nextHit=e.t+.8;z.hits++;damage(player,2,null,{x:z.x,y:z.y,tankBlast:true,weapon:true,sv717Zombie:true});if(z.hits>=6){z.hits=0;sv717Tear(e);}}
   continue;
  }
  if(z.sv719Stun>0)continue;
  const dx=player.x-z.x,dy=player.y-z.y,a=Math.atan2(dy,dx);z.a=a;const co=Math.cos(player.a),si=Math.sin(player.a),lx=-dx*co-dy*si,ly=dx*si-dy*co,L=player.spec.length*.5,B=player.spec.width*.5;
  z.grabCooldown=Math.max(0,(z.grabCooldown||0)-dt);
  if(!z.grabCooldown&&Math.abs(lx)<L+11*SV718_Z_SCALE&&Math.abs(ly)<B+11*SV718_Z_SCALE&&Math.hypot(player.vx,player.vy)<95){
   sv718Grab(z,player,lx,ly);z.nextHit=e.t+.8;contact++;continue;
  }
  z.hits=0;let sx=0,sy=0;for(const q of living)if(q!==z&&!q.grab){const ax=z.x-q.x,ay=z.y-q.y,d=Math.hypot(ax,ay);if(d>0&&d<13*SV718_Z_SCALE){sx+=ax/d;sy+=ay/d;}}
  z.x+=dt*(Math.cos(a)*27+sx*12);z.y+=dt*(Math.sin(a)*27+sy*12);
 }
 if(contact>=5){player.vx*=Math.exp(-dt*16);player.vy*=Math.exp(-dt*16);}else if(contact){player.vx*=Math.exp(-dt*.45*contact);player.vy*=Math.exp(-dt*.45*contact);}
 for(const g of m.graves)if(!g.broken&&Math.hypot(g.x-player.x,g.y-player.y)<player.spec.length*.40)g.broken=true;
 if(e.t>=30&&!m.sv717Mud){m.sv717Mud=true;const d=mapDims(m);for(let i=0,count=0;i<500&&count<17;i++){const x=svInt(3,d.cols-4),y=svInt(3,d.rows-4),k=y*d.cols+x;if(m.cells[k]==='mud'||v34RoadSurfaceAt(m,(x+.5)*64,(y+.5)*64)==='asphalt')continue;m.cells[k]='mud';count++;}delete m.sv29Terrain;v34Repaint(m);}
}
// Choose the light that actually exists, without changing the player's saved light switches.
function sv717ArrivalLight(c){
 const lamps=sv32Emitters(c),head=lamps.find(l=>l.kind==='head');if(head)return {kind:'head',a:c.a,emitter:head};
 const bar=lamps.find(l=>l.kind==='bar'&&Math.abs(angleDiff(l.a,c.a))<.05)||lamps.find(l=>l.kind==='bar');
 if(svHasBar(c))return {kind:'bar',a:bar?.a??c.a,emitter:bar||{x:c.x,y:c.y,a:c.a,r:svLampReach(c)*2.35,arc:.4,color:'#e9f7ff',alpha:.94,owner:c,kind:'bar'}};
 const search=lamps.find(l=>l.kind==='search');
 if(svHasSearchlight(c)){if(search)return {kind:'search',a:search.a,emitter:search};const slot=SV_SEEK_SLOTS.find(k=>c.equipment[k]?.id==='searchlight'&&svHasRack(c,svRackParent(k))),d=sprungGeometry(c),m=svSearchMount(c,slot,d),a=c.a+m.dir;return {kind:'search',a,emitter:{x:c.x,y:c.y,a,r:460*sv29WeatherVision(),arc:.24,color:'#eefaff',alpha:.94,owner:c,search:true,kind:'search'}};}
 return {kind:'pool',a:c.a,emitter:null};
}
function sv717SceneLight(){
 const e=customRun?.sv717;if(!customRun?.map?.sv717Grave||!['thanks','reviving'].includes(e?.phase)||!e.wagon||!e.approach)return null;return e.approach.light;
}
function sv717WagonPool(g,mask=false){
 const light=sv717SceneLight(),w=customRun?.sv717?.wagon;if(!light||!w)return;
 const l=light.emitter,dist=l?Math.hypot(w.x-l.x,w.y-l.y):0,alpha=light.kind==='pool'?1:clamp((l.r-dist)/Math.max(25,l.r*.35),0,1);
 if(alpha<=0)return;const rad=Math.max(w.spec.length*.72,90);
 sv32Pool(g,w.x,w.y,rad,mask?alpha*.98:alpha*.17,mask?'#000000':(l?.color||'#eaf5ff'));
}
// The scripted car crosses the screen edge in exactly 1.5 simulation seconds.
function sv717Approach(e){
 const rot=view.rotation||0,hw=view.w/(2*view.s),hh=view.h/(2*view.s),margin=VEHICLES.wagon.length*.72,light=sv717ArrivalLight(player),dir=light.a,dx=Math.cos(dir),dy=Math.sin(dir),sx=dx*Math.cos(rot)-dy*Math.sin(rot),sy=dx*Math.sin(rot)+dy*Math.cos(rot);
 const px=(player.x-view.cx)*Math.cos(rot)-(player.y-view.cy)*Math.sin(rot),py=(player.x-view.cx)*Math.sin(rot)+(player.y-view.cy)*Math.cos(rot);
 const edgeX=Math.abs(sx)>.001?((sx>0?hw:-hw)-px)/sx:Infinity,edgeY=Math.abs(sy)>.001?((sy>0?hh:-hh)-py)/sy:Infinity;
 const dist=(player.spec.length+VEHICLES.wagon.length)*.5+18,travel=Math.max(dist+margin,Math.min(edgeX,edgeY)+margin);
 const start={x:player.x+dx*travel,y:player.y+dy*travel},end={x:player.x+dx*dist,y:player.y+dy*dist};
 // The lamp may be turned off while equipped; only the shot gets its temporary illumination.
 if(light.emitter){light.emitter={...light.emitter,a:Math.atan2(end.y-light.emitter.y,end.x-light.emitter.x),r:Math.max(light.emitter.r,Math.hypot(end.x-light.emitter.x,end.y-light.emitter.y)+100),sv717Scene:true};}
 e.approach={start,end,light};e.wagon=sv717Wagon(start.x,start.y,dir+Math.PI);
}
function sv717ApproachTick(e){if(!e.wagon||!e.approach)return;const {start,end}=e.approach,k=clamp(e.t/1.5,0,1);e.wagon.x=lerp(start.x,end.x,k);e.wagon.y=lerp(start.y,end.y,k);}
function sv717SceneTick(r,dt){const e=r.sv717;if(!e)return false;const phase=e.phase;if(!['offer','decline','brief','thanks','reviving'].includes(phase))return false;e.t+=dt;player.vx=player.vy=0;clearInput();survClearFire();
 if(phase==='offer'&&e.t>1){sv717Offer(r);return true;}if(phase==='decline'){if(e.wagon){e.wagon.x+=Math.cos(e.wagon.a)*dt*120;e.wagon.y+=Math.sin(e.wagon.a)*dt*120;}if(e.t>2){sv717WagonRemove(e);e.phase='idle';}return true;}
 if(phase==='brief'&&e.t>6){e.phase='leaveHouse';return true;}
 if(phase==='thanks'){r.thunder=Math.max(0,(r.thunder||0)-dt);sv718FeedbackTick(r.map,dt);sv717ApproachTick(e);if(e.t>=1.5&&!e.thanked){e.thanked=true;sv714Say('Спасибо за помощь',2400);}if(e.t>=4&&!e.restored){e.restored=true;for(const [k,v] of Object.entries(e.torn||{}))player.equipment[k]=v;survApplySpec(player);if(Object.keys(e.torn||{}).length)sv714Say('Вот вещи, что вы потеряли',2200);e.torn=null;}if(e.t>=6&&!e.promised){e.promised=true;sv714Say('Как и обещал, я вам помогу',2900);}if(e.t>=9.5&&!e.farewell){e.farewell=true;sv714Say('До встречи, мой друг, надеюсь она будет не скоро',3900);}if(e.t>=14)sv717Complete(r);return true;}
 if(phase==='reviving'){sv717ApproachTick(e);if(e.t>=1.5&&!e.reviveSaid){e.reviveSaid=true;sv714Say('Давай в следующий раз',2200);}if(e.t>=4.5)sv717Restore(r);return true;}return true;}
function sv717Complete(r){const e=r.sv717,o=e.origin;e.reward=e.revive=true;e.phase='done';if(r.root!==SURV_RANGE)try{coopStorage.setItem(SV717_COOLDOWN,'3');}catch{}e.suppress=true;sv718Clear(r.map);sv717WagonRemove(e);customLoadMap(o.id,SV717_GRAVE);e.suppress=false;r.map.objects=r.map.objects.filter(x=>x.id!=='sv717-portal');e.portal=null;const shop=r.map.objects.find(x=>x.id===o.shop);if(shop)shop.sv717Closed=true;Object.assign(player,{x:o.x,y:o.y,a:o.a,vx:0,vy:0});r.hour=6+59/60;r.cool=3;updateCamera(1,true);iaMiniBase=null;notify('И что это было? Сон? · БРУТ +10');}
function sv717Revive(r){
 const e=r.sv717;if(!e?.revive||!e.checkpoint?.cars?.[0]||!customMapRecord(SV717_GRAVE))return false;
 e.revive=false;e.reviveScene=true;e.suppress=true;r.transition=null;r.heroIntro=null;r.heroOffer=null;r.sv29Push=null;
 // Use a real, intact snapshot car during the cemetery scene, not the wreck.
 const old=player;player=sv717Clone(e.checkpoint.cars[0]);Object.assign(player,{alive:true,hp:Math.max(1,player.hp),vx:0,vy:0,yawRate:0,spawnShield:99999});cars=cars.map(c=>c===old?player:c);delete player.sprite;
 try{if(!customLoadMap(SV717_GRAVE,r.id))throw Error('grave map missing');}catch(error){return sv717Recover(r,error);}e.suppress=false;e.phase='reviving';e.t=0;e.reviveSaid=false;player.spawnShield=99999;resetDeath();state='playing';sv32LightCache.stamp=-1;return true;
}
// Checkpoint actors are new objects. Drop stale decision/path caches and
// reconnect persistent actor references to the restored map's live collection.
function sv717RestoreBots(r){
 r.v33Nav=null;r.v33PerceptionAt=0;r.revealTick=0;r.v33LastEntry={x:player.x,y:player.y};
 const byId=new Map(cars.map(c=>[c.id,c]));
 for(const c of cars){
  delete c.sprite;delete c.v33Nav;
  for(const k of ['factionTarget','targetedBy','burnSource']){
   if(c[k]&&typeof c[k]==='object')c[k]=byId.get(c[k].id)||null;
  }
  if(c===player)continue;
  if(c.zoneId)c.zone=r.map.zones?.find(z=>z.id===c.zoneId)||c.zone;
  c.ai??={};Object.assign(c.ai,{target:-1,retarget:0,reverse:0,stuck:0,homeX:Number.isFinite(c.ai.homeX)?c.ai.homeX:c.x,homeY:Number.isFinite(c.ai.homeY)?c.ai.homeY:c.y});
  delete c.ai.brain;c.v33DetectAt=0;c.v33Encounter=null;c.v33AmbushWaiting=false;c.v33PanicUntil=0;c.v33BlindUntil=0;c.scan=0;
  delete c.svWander;delete c.sv714SearchGoal;delete c.sv713AimSince;
  if(!c.alive||c.storyParked||c.sv714Stock||c.bossTank||c.tanker||c.sv32Bigfoot||c.sv32Chupa)continue;
  // Do not invent a target or revive a car that was already wrecked.
  c.stunnedUntil=0;c.factionTarget=null;c.alert=false;c.fleeing=false;c.v33Contact=-Infinity;
  if(r.root===SURV_RANGE&&!c.faction){c.v33GraceUntil=0;c.sv32Gone=false;}
 }
}
function sv717Restore(r){
 const e=r.sv717,cp=sv717Clone(e.checkpoint);
 if(!cp?.cars?.[0]||!cp.map)return sv717Recover(r,Error('invalid second-chance checkpoint'));
 // Retain the checkpoint until the target map has actually loaded. Do not save
 // the temporary cemetery on a restore, and do not re-enter its cutscene.
 e.reviveScene=false;e.suppress=true;sv718Clear(r.map);sv717WagonRemove(e);
 try{
  if(cp.id===e.origin?.id){cp.map.objects=cp.map.objects.filter(x=>x.id!=='sv717-portal');const shop=cp.map.objects.find(x=>x.id===e.origin.shop);if(shop)shop.sv717Closed=true;}
  r.zoneCache??={};r.zoneCache[cp.id]=cp.map;r.maps[cp.id]={cars:cp.cars.slice(1),pickups:cp.pickups,loot:cp.loot,collected:cp.res.collected,flares:cp.res.sv32Flares};
  if(/^sv-(gen|highway)-/.test(cp.id))r.generated[cp.id]=cp.map;
  iaResetCustomUI();state='playing';$('overlay').hidden=true;document.body.classList.add('survival-mode');
  if(!customLoadMap(cp.id,SV717_GRAVE,true,cp)||r.id!==cp.id||r.map.sv717Grave||!player.alive)throw Error('second-chance map load failed');
  e.phase='done';e.revive=false;e.checkpoint=null;e.suppress=false;r.cool=3;try{gameAudioReset();gameAudioStart();}catch(error){iaLoopError('revive audio',error);}iaMiniBase=null;updateHUD();iaEnsureLoop();notify('ВТОРОЙ ШАНС');return true;
 }catch(error){return sv717Recover(r,error);}
}
function sv717Recover(r,error){
 const e=r.sv717,cp=e?.checkpoint;iaLoopError('revival',error);
 if(e){e.revive=false;e.reviveScene=false;e.phase='done';e.suppress=true;sv717WagonRemove(e);}
 iaResetCustomUI();state='playing';$('overlay').hidden=true;
 // Retry from the intact checkpoint without the cinematic state.
 if(cp?.cars?.[0]&&cp.map&&cp.id!==SV717_GRAVE){
  try{const clean=sv717Clone(cp);clean.map.objects=clean.map.objects.filter(o=>o.id!=='sv717-portal');if(!customLoadMap(clean.id,SV717_GRAVE,true,clean))throw Error('checkpoint reload failed');e.checkpoint=null;e.suppress=false;r.cool=3;notify('ВТОРОЙ ШАНС · ВОССТАНОВЛЕНО');iaEnsureLoop();return true;}catch(err){iaLoopError('revival retry',err);}
 }
 // Last resort still leaves the player in a playable game instead of the grave.
 try{const hero=r.hero;startCustomTest(r.root,true,r.editor);customRun.hero=hero;notify('СБОЙ ВОЗРОЖДЕНИЯ · НОВЫЙ ЗАЕЗД');}catch(err){iaLoopError('revival fallback',err);exitCustomTest();}
 iaEnsureLoop();return true;
}
function sv717Map(g,s,ox,oy){const r=customRun,e=r?.sv717;if(!e)return;let p=e.phase==='accepted'&&r.id===e.origin?.id?e.portal:r.map.sv717Grave&&e.phase==='arrival'?{x:960,y:960}:null;if(!p)return;g.fillStyle='#f34b56';g.beginPath();g.arc(ox+p.x*s,oy+p.y*s,4,0,TAU);g.fill();}
function sv717Ground(g){const m=customRun.map,e=customRun.sv717;if(!m.sv717Grave)return;g.save();if(m.graveReveal)for(const p of m.graves){if(Math.abs(p.x-view.cx)>view.w/view.s*.75||Math.abs(p.y-view.cy)>view.h/view.s*.75)continue;g.fillStyle='#342c26';g.fillRect(p.x-9,p.y-17,18,32);g.strokeStyle='#77716c';g.lineWidth=3;g.beginPath();if(p.broken){g.moveTo(p.x-9,p.y+10);g.lineTo(p.x+4,p.y+3);g.moveTo(p.x-2,p.y+3);g.lineTo(p.x+7,p.y+12);}else{g.moveTo(p.x,p.y-13);g.lineTo(p.x,p.y+10);g.moveTo(p.x-8,p.y+3);g.lineTo(p.x+8,p.y+3);}g.stroke();}
 sv717Glyph(g);g.restore();}
function sv717GlyphTime(e){if(!customRun?.map?.sv717Grave||!e)return -1;if(e.phase==='thanks')return e.t-6;if(e.phase==='reviving')return (e.t-1.5)*1.9;return -1;}
function sv717Glyph(g,mask=false){
 const e=customRun?.sv717,t=sv717GlyphTime(e);if(t<0)return;
 const R=Math.max(85,player.spec.length*.75);
 g.save();g.translate(player.x,player.y);g.strokeStyle=mask?'#fff':'#ff454d';g.lineWidth=mask?14:5;g.lineJoin='round';g.lineCap='round';g.shadowColor=mask?'#fff':'#ff1827';g.shadowBlur=mask?18:27;g.globalAlpha=t>3.5?.8+.2*Math.sin(t*12):1;
 const points=Array.from({length:6},(_,i)=>[-Math.sin(i*TAU*2/5)*R*.78,-Math.cos(i*TAU*2/5)*R*.78]);
 const progress=clamp(t/1.15,0,1)*5;g.beginPath();g.moveTo(...points[0]);for(let i=0;i<5&&i<progress;i++){const k=Math.min(1,progress-i);g.lineTo(lerp(points[i][0],points[i+1][0],k),lerp(points[i][1],points[i+1][1],k));}g.stroke();
 if(t>1.15){g.beginPath();g.arc(0,0,R,-Math.PI/2,-Math.PI/2+TAU*clamp((t-1.15)/.95,0,1));g.stroke();}
 const runes=[[[0,-8],[0,8]], [[-6,-7],[6,0],[-6,7]], [[-5,7],[-5,-7],[5,-3],[-5,0],[5,5]], [[-6,0],[0,-8],[6,0],[0,8],[-6,0]], [[-6,-7],[6,7]], [[0,-8],[0,8],[-6,2],[6,-2]], [[-6,-7],[-6,7],[6,7]], [[-6,7],[0,-8],[6,7],[0,2],[-6,7]]];
 for(let i=0;i<12&&i<(t-2.1)*10;i++){const a=i*TAU/12;g.save();g.translate(Math.cos(a)*(R+19),Math.sin(a)*(R+19));g.rotate(a+Math.PI/2);g.beginPath();runes[i%runes.length].forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();}g.restore();
}
function sv717GlyphGlow(g){
 const e=customRun?.sv717;if(sv717GlyphTime(e)<0)return;
 g.save();g.translate(player.x,player.y);g.rotate(player.a);g.beginPath();g.rect(-250,-250,500,500);g.rect(-player.spec.length*.51,-player.spec.width*.55,player.spec.length*1.02,player.spec.width*1.10);g.clip('evenodd');g.rotate(-player.a);g.translate(-player.x,-player.y);g.globalCompositeOperation='screen';sv717Glyph(g);g.restore();
}
function sv717Flash(g){const e=customRun?.sv717;if(!e)return;let a=0,color='white';if(e.phase==='thanks'&&e.t>11.5){a=clamp((e.t-11.5)/1.7,0,1);color=e.t>13.4?'white':'black';}if(e.phase==='reviving'&&e.t>3.8)a=clamp((e.t-3.8)/.6,0,1);if(!a)return;g.save();g.globalAlpha=a;g.fillStyle=color;g.fillRect(0,0,view.w,view.h);g.restore();}
function sv717Eyes(c){return c?.equipment?.headlights?.id==='darkEyes'&&!c.equipment.headlights.burned;}
function sv717EyesDamage(c){if(sv717Eyes(c)&&c.hp<=10)c.equipment.headlights.burned=true;}
function sv717EyesRepair(c){if(c.equipment?.headlights?.id==='darkEyes'&&c.baseSpec?.model===VEHICLES.caprice.model&&c.hp>10)c.equipment.headlights.burned=false;}
function sv717EyeRange(c,v){if(c.lightsOff)return Math.hypot(v.x-c.x,v.y-c.y)<=10*SV32_M;const k=c.highBeam?.5:.4;return Math.abs(v.x-view.cx)<=view.w/view.s*k&&Math.abs(v.y-view.cy)<=view.h/view.s*k;}
function sv717EyeDraw(g,visible){if(!svNight()||!sv717Eyes(player))return;const shown=new Set(visible);for(const c of cars){if(c===player||!c.alive||shown.has(c)||!svHostile(player,c)||!sv717EyeRange(player,c))continue;g.save();g.translate(c.x,c.y);g.rotate(c.a);g.globalAlpha=.45+.35*Math.sin(clock*5);g.strokeStyle='#ff3245';g.shadowColor='#ff1e2f';g.shadowBlur=9;g.lineWidth=2;g.beginPath();const L=c.spec.length*.5,B=c.spec.width*.5;g.roundRect(-L,-B,2*L,2*B,Math.min(8,B*.5));g.stroke();g.restore();}}

function sv717Range(r){closeCustomService();sv717Start(r);const e=r.sv717;e.origin={id:r.id,shop:null,x:player.x,y:player.y,a:player.a};e.phase='accepted';sv717Checkpoint(r);sv717Build(r);sv711StartLoad(SV717_GRAVE);}

// Perf7.18: collision feedback and vehicle-local climbing. Never use the gameplay RNG for art.
function sv718Clear(m){if(!m?.sv717Grave)return;return m.sv718Fx={bursts:[],tracks:[],ink:0,inkTime:0,carry:0,last:null,lightningCooldown:0,lightningCount:0};}
function sv718Fx(m){return m.sv718Fx??sv718Clear(m);}
function sv718Burst(z,runover=false){
 const m=customRun?.map;if(!m?.sv717Grave||z.sv718Burst)return;z.sv718Burst=true;
 const f=sv718Fx(m),dots=[];
 for(let i=0;i<14;i++)dots.push({a:iaVfxRand()*TAU,r:10+iaVfxRand()*32,size:1.5+iaVfxRand()*3,color:i%3===0?'#92e65b':i%3===1?'#e84042':'#8d273b'});
 if(f.bursts.length>=SV718_BURST_CAP)f.bursts.shift();f.bursts.push({x:z.x,y:z.y,t:0,dots});
 if(runover){
  f.ink=Math.min(210,f.ink+150);f.inkTime=6;f.carry=0;f.last={x:player.x,y:player.y};
  // A short paired tyre imprint starts at the hit, even if the driver brakes immediately.
  sv718TrackPair(f,player.x,player.y,player.a,player,1);
 }
}
function sv718TrackPair(f,x,y,a,c,alpha){
 const co=Math.cos(a),si=Math.sin(a),rear=c.spec.length*.30,side=c.spec.width*.34;
 if(f.tracks.length+2>SV718_TRACK_CAP)f.tracks.splice(0,2);
 for(const k of [-1,1])f.tracks.push({x:x-co*rear-si*side*k,y:y-si*rear+co*side*k,a,t:0,alpha,w:Math.max(4,c.spec.width*.13)});
}
// A death either triggers a flash immediately or is suppressed by the cooldown.
 // Never accumulate deferred flashes; only the first 66 counted deaths qualify.
function sv718DeathLightning(m,kills){
 const f=sv718Fx(m);
 if(customRun?.map!==m||customRun.sv717?.phase!=='fight'||kills<1||kills>66||f.lightningCount>=66||f.lightningCooldown>1e-6)return false;
 f.lightningCount++;f.lightningCooldown=.6;customRun.thunder=.30;
 try{svThunder();}catch(error){iaLoopError('grave thunder',error);}return true;
}
function sv718LightningTick(m,dt){
 const f=m.sv718Fx;if(!f)return;
 f.lightningCooldown=Math.max(0,(f.lightningCooldown||0)-dt/Math.max(1,Number(settings.gameSpeed)||1));
}
function sv718FeedbackTick(m,dt){
 const f=m.sv718Fx;if(!f)return;sv718LightningTick(m,dt);
 let n=0;for(const b of f.bursts){b.t+=dt;if(b.t<.85)f.bursts[n++]=b;}f.bursts.length=n;
 n=0;for(const p of f.tracks){p.t+=dt;if(p.t<SV718_TRAIL_LIFE)f.tracks[n++]=p;}f.tracks.length=n;
 if(!f.ink||!f.last)return;f.inkTime-=dt;if(f.inkTime<=0){f.ink=0;f.last=null;f.carry=0;return;}const c=player,dx=c.x-f.last.x,dy=c.y-f.last.y,d=Math.hypot(dx,dy);
 if(d>110){f.ink=0;f.last=null;f.carry=0;return;} // never paint across teleports
 if(d<.01)return;
 const step=9,dist=Math.min(d,f.ink);
 for(let k=step-f.carry;k<=dist;k+=step)sv718TrackPair(f,f.last.x+dx*k/d,f.last.y+dy*k/d,c.a,c,clamp((f.ink-k)/100,.12,1));
 f.carry=(f.carry+dist)%step;f.ink=Math.max(0,f.ink-d);f.last=f.ink?{x:c.x,y:c.y}:null;
}
function sv718DrawTracks(g,m){
 const f=m.sv718Fx;if(!f?.tracks.length)return;g.save();g.fillStyle='#a32635';
 for(const p of f.tracks){
  if(Math.abs(p.x-view.cx)>view.w/view.s*.65+20||Math.abs(p.y-view.cy)>view.h/view.s*.65+20)continue;
  // No ambient player-radius shortcut and no unlit overlay: paint only on illuminated ground.
  if(v33Darkness()>.03&&!sv32LightAt(p.x,p.y,null)&&!(customRun.thunder>.2))continue;
  g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=p.alpha*.86*(1-p.t/SV718_TRAIL_LIFE);g.fillRect(-5,-p.w*.5,10,p.w);g.restore();
 }g.restore();
}
function sv718DrawBursts(g,m){
 const f=m.sv718Fx;if(!f?.bursts.length)return;g.save();
 for(const b of f.bursts){if(Math.abs(b.x-view.cx)>view.w/view.s*.65+50||Math.abs(b.y-view.cy)>view.h/view.s*.65+50)continue;
  const k=b.t/.85,fade=1-k,r=5+35*k;g.globalAlpha=fade*.75;g.strokeStyle='#ff675b';g.lineWidth=2.5*fade;g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();
  if(k<.25){g.globalAlpha=.7*(1-k*4);g.fillStyle='#c7f97d';g.beginPath();g.arc(b.x,b.y,8+20*k,0,TAU);g.fill();}
  for(const p of b.dots){const d=p.r*(1-Math.pow(1-k,2));g.globalAlpha=fade;g.fillStyle=p.color;g.beginPath();g.arc(b.x+Math.cos(p.a)*d,b.y+Math.sin(p.a)*d,Math.max(.5,p.size*fade),0,TAU);g.fill();}
 }g.restore();
}
function sv718Grab(z,c,x,y){
 const L=c.spec.length*.5,B=c.spec.width*.5,side=Math.sign(y||1),end=Math.sign(x||1),front=Math.abs(x)/L>Math.abs(y)/B;
 // Local anchors stay on the body while the car rotates and translates.
 const sx=front?end*(L+7):clamp(x,-L*.8,L*.8),sy=front?clamp(y,-B*.8,B*.8):side*(B+7);
 const occupied=customRun.map.zombies.filter(q=>q!==z&&q.grab).map(q=>q.grab.slot);
 let slot=-1,best=Infinity,tx=0,ty=0;
 for(let i=0;i<10;i++){if(occupied.includes(i))continue;const px=(i%5-2)*L*.34,py=(i<5?-1:1)*B*.48,d=Math.hypot(px-sx,py-sy);if(d<best){slot=i;best=d;tx=px;ty=py;}}
 z.grab={sx,sy,tx,ty,slot,t:0,shake:0};z.hits=0;sv718GrabPose(z,c);
}
function sv718GrabPose(z,c){
 const a=z.grab;if(!a)return;const k=a.t*a.t*(3-2*a.t),x=lerp(a.sx,a.tx,k),y=lerp(a.sy,a.ty,k),co=Math.cos(c.a),si=Math.sin(c.a);
 z.x=c.x+x*co-y*si;z.y=c.y+x*si+y*co;z.a=c.a+Math.atan2(-y,-x);
}
function sv718ShakeOff(z,c,dt,control){
 const a=z.grab,speed=Math.hypot(c.vx,c.vy),steer=control?.steer??((control?.right?1:0)-(control?.left?1:0)),dir=Math.abs(steer)>.28?Math.sign(steer):0;
 const weaving=speed*SPEED_KMH>12&&(dir!==0||Math.abs(c.yawRate||0)>.35),handbrake=!!control?.handbrake&&Math.abs(steer)>.5;
 a.switchCool=Math.max(0,(a.switchCool||0)-dt);
 if(weaving&&dir&&a.lastDir&&dir!==a.lastDir&&!a.switchCool){a.shake+=.28;a.switchCool=.15;}
 if(dir)a.lastDir=dir;
 a.shake=Math.max(0,a.shake+dt*(weaving?1.5:handbrake||speed>115?1:-.40));if(a.shake<.65)return false;
 const co=Math.cos(c.a),si=Math.sin(c.a),side=Math.sign(a.sy||1),x=clamp(a.tx,-c.spec.length*.5,c.spec.length*.5),y=side*(c.spec.width*.5+19);
 z.x=c.x+x*co-y*si;z.y=c.y+x*si+y*co;z.grab=null;z.grabCooldown=1.5;z.hits=0;return true;
}
// Segment-vs-expanded-body in car coordinates; catches fast crossings between ticks.
function sv718Runover(z,c,dt){
 if(z.dead||z.grab||z.rise<1||!c.alive)return;
 const co=Math.cos(c.a),si=Math.sin(c.a),rx=z.x-c.x,ry=z.y-c.y,x=rx*co+ry*si,y=-rx*si+ry*co,vx=c.vx*co+c.vy*si,vy=-c.vx*si+c.vy*co,L=c.spec.length*.5+5*SV718_Z_SCALE,B=c.spec.width*.5+5*SV718_Z_SCALE;
 let t0=0,t1=1,normal=0;
 for(const [p,v,half] of [[x+vx*dt,-vx*dt,L],[y+vy*dt,-vy*dt,B]]){
  if(Math.abs(v)<1e-7){if(Math.abs(p)>half)return;continue;}let lo=(-half-p)/v,hi=(half-p)/v;if(lo>hi)[lo,hi]=[hi,lo];if(lo>t0){t0=lo;normal=Math.abs(v)/Math.max(dt,1e-7);}t1=Math.min(t1,hi);if(t0>t1)return;
 }
 const speed=Math.max(normal,Math.hypot(vx,vy)*.65);if(speed<24)return;
 // On impact, stagger first; a sufficiently fast hit is lethal.
 if((z.hitAt??-10)>clock-.35)return;z.hitAt=clock;sv25HitPerson(z,speed*.56,true);
 c.vx*=.96;c.vy*=.96;
 if(!z.dead){const side=Math.sign(y||1),push=B+8;z.x=c.x+co*clamp(x,-L,L)-si*side*push;z.y=c.y+si*clamp(x,-L,L)+co*side*push;z.grabCooldown=.7;}
}
function sv718DrawZombie(g,z){
 const walk=z.grab?Math.sin(clock*10+z.x*.09):Math.sin(clock*8+z.x*.1),grip=!!z.grab;
 g.save();g.globalAlpha*=z.rise??1;g.scale(SV718_Z_SCALE,SV718_Z_SCALE);
 // Top-down torso, moving legs, outstretched arms; the same transform works on the roof.
 g.fillStyle='#414b39';g.fillRect(-7,-3+walk,3,2.8);g.fillRect(-7,1-walk,3,2.8);
 g.fillStyle='#737e60';g.fillRect(-5,-4,10,8);g.fillStyle='#9caa83';g.fillRect(0,-6-(grip?1:0),9+(grip?3:0),2.5);g.fillRect(0,4+(grip?1:0),9+(grip?3:0),2.5);g.beginPath();g.arc(4,0,3,0,TAU);g.fill();
 if(z.sv719Burn>0){g.fillStyle='#ff9d32';for(let i=0;i<3;i++){const f=clock*15+i*2;g.beginPath();g.arc(-3+i*4,Math.sin(f)*3,2.4+Math.sin(f)*.6,0,TAU);g.fill();}g.fillStyle='#fff0a1';g.fillRect(-1,-2,3,3);}
 if(z.sv719Stun>0){g.strokeStyle='#9ce9ff';g.lineWidth=1;g.beginPath();g.moveTo(-7,-6);g.lineTo(0,-1);g.lineTo(-2,2);g.lineTo(7,6);g.stroke();}
 if(grip){g.fillStyle='#c4d49c';g.fillRect(10,-7,2,2);g.fillRect(10,5,2,2);}
 g.restore();
}

// Perf7.19: zombie combat. All status timers are simulation time, not wall clock.
function sv719Ignite(z,scale=1,direct=false){
 if(z.dead||!z.sv717Zombie)return;
 if(direct||!(z.sv719Burn>0)&&!(z.sv719FireImmune>0)){
  z.sv719Burn=10;z.sv719BurnScale=scale;z.sv719BurnDebt??=0;
  if(direct)z.sv719Flame=.27;
 }
}
function sv719FlamePeople(c,x,y,a,d){
 if(!customRun?.map?.sv717Grave)return;
 for(const z of customRun.map.zombies){
  const dx=z.x-x,dy=z.y-y;
  if(!z.dead&&Math.hypot(dx,dy)<d.range&&Math.abs(angleDiff(Math.atan2(dy,dx),a))<d.spread+.16&&!survLineBlocked(x,y,z.x,z.y))sv719Ignite(z,svHeroFlameFactor(c),true);
 }
}
function sv719LightningPeople(c,radius,arc){
 if(!customRun?.map?.sv717Grave)return;
 const range=radius*sv79Detection();
 for(const z of customRun.map.zombies)if(!z.dead&&Math.hypot(z.x-c.x,z.y-c.y)<=range&&!survLineBlocked(c.x,c.y,z.x,z.y)){
  z.sv719Stun=.5;arc(c.x,c.y,z.x,z.y);
 }
}
function sv719ZombieStatus(r,living,dt){
 r.sv719PlayerFireCool=Math.max(0,(r.sv719PlayerFireCool||0)-dt);
 // Snapshot already-burning sources so a whole crowd cannot ignite in one iteration.
 const burning=living.filter(z=>!z.dead&&z.sv719Burn>0);
 for(const z of living){
  z.sv719Stun=Math.max(0,(z.sv719Stun||0)-dt);z.sv719FireImmune=Math.max(0,(z.sv719FireImmune||0)-dt);
  if(!(z.sv719Burn>0))continue;
  const elapsed=Math.min(dt,z.sv719Burn);z.sv719Burn-=elapsed;z.sv719BurnDebt=(z.sv719BurnDebt||0)+elapsed*(2+2*clamp((z.sv719Flame||0)/Math.max(elapsed,.0001),0,1))*(z.sv719BurnScale??1);z.sv719Flame=Math.max(0,(z.sv719Flame||0)-elapsed);
  if(z.sv719BurnDebt>=.5||z.sv719Burn<=0){const damage=z.sv719BurnDebt;z.sv719BurnDebt=0;sv25HitPerson(z,damage);}
  if(z.sv719Burn<=0)z.sv719FireImmune=2;
 }
 const c=player,co=Math.cos(c.a),si=Math.sin(c.a),L=c.spec.length*.5,B=c.spec.width*.5;
 for(const z of burning){
  if(z.dead||!(z.sv719Burn>0))continue;
  for(const q of living)if(q!==z&&!q.dead&&Math.hypot(q.x-z.x,q.y-z.y)<14*SV718_Z_SCALE)sv719Ignite(q,z.sv719BurnScale??1);
  const dx=z.x-c.x,dy=z.y-c.y;
  if(c.alive&&!(c.burn>0)&&!r.sv719PlayerFireCool&&(z.grab||Math.abs(dx*co+dy*si)<L+8&&Math.abs(-dx*si+dy*co)<B+8)){
   c.burn=10;c.burnSource=null;c.heroBurnScale=1;c.burnDebt=0;c.flameUntil=clock+.27;r.sv719PlayerFireCool=12;
  }
 }
}
function sv719BulletTick(p,dt){
 sv29WindBullet(p,dt);let step=Math.min(p.remaining,p.v*dt);p.life-=dt;
 // Continue with the unused part of this step after the first zombie. Ignore
 // that same actor on later frames even if it survived, and halve power once.
 for(let i=0;i<2&&step>1e-6;i++){
  const q=survSegment(p.c,p.x,p.y,p.a,step,p.sv719Through??null);
  p.x=q.x;p.y=q.y;p.travel+=q.distance;p.remaining-=q.distance;step-=q.distance;
  if(q.exposedDriver){sv29PushHit();p.life=0;break;}
  if(q.person){
   sv25HitPerson(q.person,p.damage);
   if(q.person.sv717Zombie&&!p.sv719Through){p.sv719Through=q.person;p.damage*=.5;continue;}
   p.life=0;break;
  }
  if(q.hit){if(!iaBulletCarHit(p,q.hit,q)){p.life=0;break;}if(q.hit.tanker)sv25TankerHit(q.hit,p,q);else survWeaponDamage(p.c,q.hit,p.damage,{...q,sourceWeapon:p.sourceWeapon});spark(q.x,q.y,p.pellet?1:3,'#e9b174',36);p.life=0;break;}
  if(q.wall){sv25PropHit(q.wallObject,p.damage);spark(q.x,q.y,2,'#d8bc8f',32);p.life=0;break;}
  break;
 }
 if(p.remaining<=1e-6)p.life=0;
}

// The test control uses the exact same damage path as bullets and vehicle impacts.
function sv718TestActive(){return state==='playing'&&customRun?.root===SURV_RANGE&&customRun.map?.sv717Grave&&customRun.sv717?.phase==='fight'&&player.alive;}
function sv718OnScreen(z){const dx=z.x-view.cx,dy=z.y-view.cy,a=view.rotation||0,co=Math.cos(a),si=Math.sin(a);return Math.abs(dx*co-dy*si)<=view.w/(2*view.s)+10&&Math.abs(dx*si+dy*co)<=view.h/(2*view.s)+10;}
function sv718KillVisible(){
 if(!sv718TestActive())return 0;
 let count=0;for(const z of customRun.map.zombies)if(!z.dead&&sv718OnScreen(z)){sv25HitPerson(z,Math.max(1,z.hp)+1);count++;}
 notify('ТЕСТ · УБИТО '+count+' ЗОМБИ');return count;
}
const sv718TestButton=document.createElement('button');
sv718TestButton.id='sv718KillVisible';sv718TestButton.type='button';sv718TestButton.className='secondary';sv718TestButton.textContent='УБИТЬ ЗОМБИ НА ЭКРАНЕ';sv718TestButton.hidden=true;
Object.assign(sv718TestButton.style,{position:'fixed',top:'max(86px, calc(env(safe-area-inset-top) + 86px))',right:'12px',zIndex:'9',fontSize:'12px',padding:'8px 10px',maxWidth:'175px',pointerEvents:'auto'});
sv718TestButton.onclick=sv718KillVisible;document.body.appendChild(sv718TestButton);
function sv718TestHUD(){sv718TestButton.hidden=!sv718TestActive();if(!sv718TestButton.hidden)sv718TestButton.textContent='УБИТЬ ЗОМБИ · '+customRun.sv717.kills+'/66';}
