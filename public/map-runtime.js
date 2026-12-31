'use strict';
// A local test sandbox for the future survival mode. Its state never changes a
// normal arena match, and map transitions retain the test car and inventory.
let customRun=null,customServiceOpen=false,customServiceObject=null;
const CUSTOM_FUEL={coupe:55,sedan:60,wagon:65,suv:85,pickup:75,van:80,hatch:45,budget:45,special:100};
const customService=document.createElement('section');customService.id='customService';customService.hidden=true;customService.innerHTML='<div class="cs-panel"><button id="csClose" type="button" aria-label="Закрыть заправку" hidden>×</button><h2 id="csTitle"></h2><p id="csStats"></p><div id="csBody"></div><button id="csBack" class="me-good">Продолжить движение</button></div>';document.body.appendChild(customService);
$('csBack').onclick=closeCustomService;$('csClose').onclick=closeCustomService;
function customCapacity(){if(customRun?.survival&&player?.equipment)return survCapacity(player);return CUSTOM_FUEL[player.spec.bodyClass]||60;}
function customStats(){const r=customRun;return 'Бак '+r.fuel.toFixed(1)+' / '+customCapacity()+' л · Канистра '+(r.canister==null?'нет':r.canister.toFixed(1)+' / 20 л')+' · Кузов '+Math.ceil(player.hp)+'% · Шины '+Math.round(r.tires)+'%';}
function iaResetCustomUI(){
 customServiceOpen=false;customServiceObject=null;customService.hidden=true;customService.classList.remove('sv-inventory');$('csBack').hidden=false;$('csClose').hidden=true;
 $('v34ItemInfo')?.remove();sv711Loading.hidden=true;document.body.classList.remove('hero-intro','wreck-view','respawning','spectating','in-front-menu');
 if(typeof sv718TestButton!=='undefined')sv718TestButton.hidden=true;
 resetDeath();clearInput();if(typeof survClearFire==='function')survClearFire();
}
function startCustomTest(id,survival=false,editor=true,labOptions=null){
 iaResetCustomUI();
 iaTripMeters=0;
 const m=iaLabMapRecord(id)||userMaps.find(m=>m.id===id);if(!m){meMessage('Сначала сохрани карту');return;}
 iaPerfStop('restart');
 $('testInfo').hidden=true;mapEditorActive=false;mapEditor.hidden=true;settingsOpen=false;$('settingsOverlay').hidden=true;$('overlay').hidden=true;clearInput();resetDeath();document.body.classList.remove('in-front-menu');
 customRun={root:id,survival,editor,iaLab:iaLabIsId(id),id:null,map:null,fuel:0,canister:null,tires:100,hour:8,tireType:'normal',money:0,discovered:{},generated:{},inventory:Array(8).fill(null),warehouse:Array(12).fill(null),arsenal:Array(8).fill(null),parts:Array(4).fill(null),maps:{},cool:1.7,serviceLock:null,initial:true,loading:0,transition:null};
 if(labOptions)Object.assign(customRun,labOptions);if(survival){sv717Start(customRun);customRun.hero=id!==SURV_RANGE?svHeroPending:null;svHeroPending=null;document.body.classList.remove('hero-intro');customRun.hour=svRand(0,24);customRun.svNightNumber=svNightNumberInitial(customRun.hour);customRun.weather=sv25NextWeather(customRun);customRun.nextWeather=sv25NextWeather(customRun);customRun.weatherTimer=svRand(100,190);customRun.inventory=[];customRun.warehouse=Array(24).fill(null);customRun.arsenal=Array(20).fill(null);survShots=[];survFx=[];survLoot=[];survClearFire();}else{customRun.arsenal[0]='Армор';customRun.warehouse[0]='Комплект шин';customRun.warehouse[1]='Канистра';customRun.warehouse[2]='Ремкомплект';customRun.inventory[0]='Ремкомплект';}
 if(customRun.iaLab||survival&&!coopActive())iaLabTimeApply(customRun);if(customRun.iaLab)iaLabInit(customRun);matchMode='custom';testMode=false;state='playing';clock=0;try{gameAudioReset();gameAudioStart();}catch(e){iaLoopError('new game audio',e);}customLoadMap(id,null,true);customRun.fuel=customCapacity();if(survival)sv717Checkpoint(customRun);if(customRun.hero)svHeroBeginIntro(customRun);customRun.initial=false;prev=performance.now();accum=0;notify((survival?'ВЫЖИВАНИЕ · ':'ТЕСТ КАРТЫ · ')+m.name);updateHUD();iaEnsureLoop();
}
function restartCustomTest(){const id=customRun?.root;if(id){svHeroPending=customRun.hero;}if(id)startCustomTest(id,customRun.survival,customRun.editor,customRun.iaLab?{iaLabOrigin:customRun.iaLabOrigin,iaLabKind:customRun.iaLabKind,iaChaseBots:customRun.iaChaseBots}:null);}
function exitCustomTest(){
 if(customRun?.iaLab){survShots=[];survFx=[];}iaResetCustomUI();
 document.body.classList.remove('hero-intro');$('csBack').hidden=false;const editor=customRun?.editor;if(customServiceOpen){customServiceOpen=false;customService.hidden=true;}customRun=null;highway=null;matchMode='annihilation';state='menu';resetDeath();clearInput();gameAudioQuiet();openMenu('menu');settingsOpen=false;if(editor){meReturn='menu';openMapEditor('menu');}
}
function customMapRecord(id){if(customRun?.iaLab&&id===customRun.root)return iaLabMapRecord(id);if(id.startsWith("ia-desert-"))return iaDesertTestMap(id);if(id===SV717_GRAVE||id.startsWith('sv-hunt-'))return customRun?.generated?.[id]||null;if(customRun?.survival&&/^sv-(gen|highway)-/.test(id))return svWorldRecord(id);if(id.startsWith('builtin:')){const key=id.slice(8);return ARENAS[key]&&key!=='highway'?{id,name:ARENAS[key].name,builtin:key,objects:[],zones:[],physics:key==='eight'?'drift':'normal',mode:'free'}:null;}return userMaps.find(m=>m.id===id);}
function customSaveRuntime(){
 const r=customRun;if(r?.id)r.maps[r.id]={cars:cars.slice(1),pickups:pickups.map(p=>({...p})),collected:new Set(r.collected||[]),loot:r.survival?survLoot:[],flares:r.sv32Flares||[]};
}
function customLoadMap(id,source,first=false,restore=null){
 iaMiniBase=null;
 const r=customRun;let m=restore?.map||customMapRecord(id);if(!m)return false;if(!first&&r.survival&&!r.zoneCache?.[id])svLogClear(r);if(r.survival){r.zoneCache??={};m=restore?(r.zoneCache[id]=m):r.zoneCache[id]??(r.zoneCache[id]=iaOrdinaryMap(sv713FinalizeMap(svPrepareMap(m)),r));if(!restore&&!m.sv717Grave){sv714TradePrepare(r,m);sv716Welcome(m,source);iaMailboxPrepare(m);}}
 if(id===SURV_RANGE&&r.survival&&!coopActive()){m={...m,objects:m.objects.slice()};r.zoneCache[id]=m;iaRangePortals(m);}
 if(!first){if(r.survival)sv32Leave(r,id);customSaveRuntime();}r.seenCars=new Map();r.sv711Dust=[];r.heroTrail=[];r.id=id;r.map=m;if(r.survival&&!m.sv717Grave&&!restore)sv25ClimateEnter(r);r.cool=2;r.serviceLock=null;const saved=r.maps[id];r.collected=saved?.collected||new Set();if(r.survival){survLoot=saved?.loot||[];survShots=[];survFx=[];}
 if(restore){for(const k of SV717_RES)if(Object.prototype.hasOwnProperty.call(restore.res,k))r[k]=restore.res[k];clock=restore.clock;r.v33GraceUntil=clock+3;r.sv29Push=null;r.sv29Raw=null;r.transition=null;r.heroIntro=null;r.heroOffer=null;r.serviceLock=null;sv32LightCache.stamp=-1;v34InvalidateCache();}
 rallyActive=false;sportBall=null;bombState=null;highway=null;particles=[];skids=[];looseParts=[];shake=0;trackNodes=[];hitBadges=[];pickups=[];obstacles=[];arenaKey='custom';
 if(m.builtin){activateArena(m.builtin,!!m.iaLabGarage);trackNodes=[];}else{
  const d=mapDims(m);W=d.w;H=d.h;const bgScale=Math.min(1,3072/Math.max(W,H));background.width=Math.round(W*bgScale);background.height=Math.round(H*bgScale);const g=background.getContext('2d');g.setTransform(bgScale,0,0,bgScale,0,0);if(r.survival&&m.v34Vector)v34DrawRoads(g,m);else {if(m.id===SURV_RANGE){g.fillStyle=MAP_SURFACES.asphalt[1];g.fillRect(0,0,W,H);}for(let y=0;y<d.rows;y++)for(let x=0;x<d.cols;x++)if(m.id!==SURV_RANGE||m.cells[y*d.cols+x]!=='asphalt')m.iaLab&&m.cells[y*d.cols+x]==='ice'?iaLabPaintIce(g,x*MAP_CELL,y*MAP_CELL):paintMapCell(g,r.survival&&['water','mud'].includes(m.cells[y*d.cols+x])?sv29Ground(m,x,y):m.cells[y*d.cols+x],x*MAP_CELL,y*MAP_CELL);}
  if(m.iaLab)iaLabPaintMarks(g,m);if(r.survival){sv29PaintTerrain(g,m);svDrawRoadDetails(g,m);sv712PaintFuelCourts(g,m);iaPaintLots(g,m);}g.strokeStyle='#a6a497';g.lineWidth=6;g.strokeRect(M,M,W-2*M,H-2*M);g.strokeStyle='#333b3d';g.lineWidth=2;g.strokeRect(M,M,W-2*M,H-2*M);
  obstacles=m.objects.filter(o=>!['tunnel','repair','boost','armor','ball','goal','spawn'].includes(o.type)).flatMap(sv25Obstacles);
 }
 if(typeof invalidateObstacleGrid==='function')invalidateObstacleGrid();
 if(restore){player=restore.cars[0];cars=restore.cars;pickups=restore.pickups;survLoot=restore.loot;sv717RestoreBots(r);Object.assign(player,{alive:true,hp:Math.max(1,player.hp),spawnShield:3,vx:0,vy:0,yawRate:0,throttle:0,rawThrottle:0,brakeLights:0,sv29Stuck:false,mudSink:0,sv29Breakdown:0,stunnedUntil:0,storyParked:false});sv32LightCache.stamp=-1;v34InvalidateCache();updateCamera(1,true);svReveal();updateHUD();return true;}
 let entry=m.objects.find(o=>o.type==='tunnel'&&o.target===source),a=entry?(entry.rot||0)*Math.PI/180:0;
 const heroPos=first&&r.survival?svHeroSpawn(r,m):null;if(heroPos)a=heroPos.a;const pos=heroPos|| (entry?{x:entry.x+Math.cos(a)*80,y:entry.y+Math.sin(a)*80}:m.spawn||{x:W*.18,y:H*.5});const x=clamp(pos.x,M+40,W-M-40),y=clamp(pos.y,M+40,H-M-40);
 if(first){player=makeCar(0,x,y,a,settings.vehicle);player.color=settings.color;if(r.iaLab){const kind=r.iaLabKind||'car';if(kind&&kind!=='car'&&IA_LAB_VEHICLES[kind])player=iaLabTruck(player,kind);if(m.iaTruckChase){player.a=-Math.PI/2;iaTruckLink(player,true);}}if(r.survival){survEquip(player);if(id===SURV_RANGE){player.equipment.left=survItem('shotgun');player.cargo[0]=survItem('shell');const p=iaReadRangeSpec();if(p){const key=iaSpecModel(p);if(key){player.baseSpec={...VEHICLES[key]};player.spec={...player.baseSpec};}iaSpecLastRejected=iaApplyRangeSpec(player,p);}}else if(r.hero)svHeroInit(r,player);else player.cargo[0]=survItem('repairkit');}}else{player.x=x;player.y=y;player.a=a;player.vx=player.vy=player.yawRate=0;player.driftCarry=0;player.powerSlide=0;player.cool=0;}
 player.driftMode=m.physics==='drift';player.raceMode=false;player.customGrip=1;player.spawn={x,y,a:player.a};if(r.survival){m.sv714NailPortals=m.objects.filter(o=>o.type==='tunnel');if(!saved)m.sv32Nails=(m.sv32Nails||[]).filter(n=>sv714NailSafe(m,n.x,n.y));}
 cars=[player];if(m.iaLabGarage){const dummy=makeCar(1,W*.78,H*.67,Math.PI,'caprice');dummy.color='#aaaeb6';dummy.testDummy=true;cars.push(dummy);}if(saved){cars.push(...saved.cars);pickups=saved.pickups;}else{
  for(const o of m.objects)if(['repair','boost','armor'].includes(o.type))pickups.push({x:o.x,y:o.y,kind:o.type,life:Infinity,mapId:o.id});
  let seq=1;
  for(const z of m.zones){for(let i=0;i<z.count&&seq<=60;i++){const col=(i%Math.ceil(Math.sqrt(z.count))+1)/(Math.ceil(Math.sqrt(z.count))+1),row=(Math.floor(i/Math.ceil(Math.sqrt(z.count)))+1)/(Math.ceil(z.count/Math.ceil(Math.sqrt(z.count)))+1);let bx=clamp(z.x+z.w*col,M+30,W-M-30),by=clamp(z.y+z.h*row,M+30,H-M-30);
   for(let attempt=0;!m.sv716Starter&&attempt<35&&obstacles.some(o=>Math.hypot(o.x-bx,o.y-by)<o.r+65);attempt++){bx=clamp(z.x+z.w*(.12+iaGameRand()*.76),M+35,W-M-35);by=clamp(z.y+z.h*(.12+iaGameRand()*.76),M+35,H-M-35);}
   const keys=Object.keys(VEHICLES).filter(k=>VEHICLES[k].bodyClass!=='special'||settings.botSpecial),key=z.faction==='highway'?m.encounter.pair[i]:z.faction?svFactionKey(z.faction,keys,z,i):keys[(seq*7)%keys.length],c=makeCar(seq,bx,by,Math.atan2(player.y-by,player.x-bx),key);c.color=palette[seq%palette.length];c.zoneId=z.id;c.zone=z;c.enemyStrength=z.strength;c.spec={...c.spec,armor:c.spec.armor*z.strength};c.driftMode=m.physics==='drift';c.alert=false;c.customGrip=1;c.ai.homeX=bx;c.ai.homeY=by;if(r.survival){survEquip(c,z.id!=='rammer');if(z.id==='scrab'){c.equipment.left=survItem('rifle');c.cargo[0]=survItem('rifleAmmo');c.color='#b96753';}if(z.id==='rammer')c.color='#e4b14e';if(z.faction==='highway')svEquipHighway(c,z);else if(z.faction){svFactionEquip(c,z.faction,z,i);if(z.ambush)c.v33Ambush=true;}}cars.push(c);seq++;
  }}
 }
 if(m.iaTruckChase)iaChaseSpawn(r);if(r.survival&&!m.sv717Grave){if(!saved)iaFuelBots(m);svAssignLawSeekers();sv25Enter(m,saved);sv27Enter(m,saved,source);if(typeof sv29Enter==='function')sv29Enter(r);sv32Enter(r,m,saved,source,first);v33Enter(r,m,saved);sv714LawEnter(r);sv714TradeEnter(r,m,saved);if(m.highwayRoute&&!m.tankerEvent)notify(m.encounter.flee?'БИТВА НА ШОССЕ · ДОГОНИ БАНДУ':'БИТВА НА ШОССЕ · ТЕБЯ ПРЕСЛЕДУЮТ');else if(m.zones.some(z=>z.ambush))notify('ЗАСАДА!');}if(r.survival&&m.sv717Grave)sv717Enter(r);updateCamera(1,true);if(r.survival){sv79SnowTick(r,0);svReveal();if(!first)sv717Checkpoint(r);}updateHUD();return true;
}
function customSurface(c){
 const m=customRun.map;if(m.builtin)return 1;if(m.iaLab)return iaLabSurface(c);const {cols,rows}=mapDims(m),x=clamp(Math.floor(c.x/MAP_CELL),0,cols-1),y=clamp(Math.floor(c.y/MAP_CELL),0,rows-1);
 return ({asphalt:1,concrete:1.04,dirt:.78,grass:.72,sand:.64,gravel:.87,mud:.48,snow:.49,water:.36,'':.70})[m.cells[y*cols+x]]??1;
}
function customVision(c,p){
 const z=c.zone;if(!z||p.x<z.x||p.x>z.x+z.w||p.y<z.y||p.y>z.y+z.h)return false;
 const dx=p.x-c.x,dy=p.y-c.y,d=Math.hypot(dx,dy);if(d>z.vision||d<1)return false;
 if(d>55&&Math.abs(angleDiff(Math.atan2(dy,dx),c.a))>1.35)return false;
 return !svRayBlocked(c.x,c.y,p.x,p.y,true);
}
function customEnemyControl(c,dt){
 if(c.testDummy)return {gas:0,brake:0,steer:0};if(c.iaChaseBot)return iaChaseControl(c,dt);if(customRun?.survival){const q=iaBotPursuit(c,dt);if(q)return q;}
 if(customRun?.survival&&c.heroTruceMap===customRun.id&&c.heroTruceUntil>clock){const a=Math.atan2(c.y-player.y,c.x-player.x);return botSteer(c,clamp(c.x+Math.cos(a)*400,M+50,W-M-50),clamp(c.y+Math.sin(a)*400,M+50,H-M-50),dt,{speed:160,avoidCars:true});}const special=customRun?.survival&&sv32SpecialAI(c,dt);if(special)return special;const fear=customRun?.survival&&sv32Fear(c,dt);if(fear)return fear;if(c.bossTank||c.storyParked||c.tankerStopped)return {gas:0,brake:0,steer:0};if(sv25BossHide(c,dt))return c.hideControl;if(c.tanker)return sv25TankerControl(c,dt);if(c.faction==='highway')return svHighwayAI(c,dt);if(c.faction)return svFactionAI(c,dt);
 const p=player,z=c.zone;if(!p.alive)return {gas:0,brake:0,steer:0};
 if(c.alert&&customRun?.survival&&!sv714PlayerSeesBot(c))c.alert=false;if(!c.alert&&sv714PlayerSeesBot(c)&&customVision(c,p)){c.alert=true;notify('ПРОТИВНИК ОБНАРУЖИЛ ТЕБЯ');}
 if(!c.alert){
  // Stay inside the assigned region and periodically scan toward different approaches.
  c.a+=dt*.32*(c.id%2?1:-1);return {gas:0,brake:0,steer:0};
 }
 const allied=cars.filter(v=>v!==p&&v!==c&&v.alive&&v.alert&&v.zoneId===c.zoneId&&Math.hypot(v.x-c.x,v.y-c.y)<330).length;
 const myPower=c.spec.mass*c.hp/100*c.enemyStrength*(1+allied*.24),playerPower=p.spec.mass*p.hp/100*(p.armorUntil>clock?1.35:1)*(customRun.parts.includes('Усиленный бампер')?1.18:1);
 const fleeing=customRun.root!==SURV_RANGE&&myPower*(c.equipment?.left?1.30:1)<playerPower*.83,d=Math.hypot(p.x-c.x,p.y-c.y);c.fleeing=fleeing;
 let tx,ty;
 if(fleeing){const a=Math.atan2(c.y-p.y,c.x-p.x);tx=c.x+Math.cos(a)*350;ty=c.y+Math.sin(a)*350;if(tx<M+65||tx>W-M-65||ty<M+65||ty>H-M-65){tx=c.x+Math.cos(a+(c.id%2?1:-1)*1.35)*280;ty=c.y+Math.sin(a+(c.id%2?1:-1)*1.35)*280;}}
 else{const lead=clamp(d/300,.16,.85)*botIQ();tx=p.x+p.vx*lead;ty=p.y+p.vy*lead;if(d>130&&d<380&&c.id%2){tx+=Math.cos(p.a+Math.PI/2)*65;ty+=Math.sin(p.a+Math.PI/2)*65;}}
 const ctrl=botSteer(c,clamp(tx,M+45,W-M-45),clamp(ty,M+45,H-M-45),dt,{speed:fleeing?215:260,boost:!fleeing,avoidCars:true});if(!fleeing&&d<125&&Math.abs(angleDiff(Math.atan2(p.y-c.y,p.x-c.x),c.a))<.45){ctrl.gas=1;ctrl.brake=0;}return ctrl;
}
function customPickup(p){
 if(customRun?.survival&&p.kind==='boost')return false;
 if(p.kind==='repair'){if(player.hp>=99)return false;const old=player.hp;player.hp=Math.min(100,player.hp+32);repairMarks(player,player.hp-old,old);}else if(p.kind==='armor')player.armorUntil=clock+10;else player.boost=100;
 playPickup(p.kind);notify(p.kind==='repair'?'РЕМОНТ +32%':p.kind==='armor'?'АРМОР · 10 С':'НИТРО');return true;
}
function tickCustomMap(dt){
 const r=customRun,p=player;if(!r)return;
 iaPerfUpdateTick();let iaUp=iaPerfPhaseStart();
 if(r.transition){if(r.transition.staged)return;r.transition.time-=dt;if(r.transition.time<=0){const to=r.transition.to,from=r.id;r.transition=null;if(customLoadMap(to,from)){if(r.survival&&from&&from!==to)svAdvanceHour(r,1);if(!r.map.bossSpawn&&!r.map.tankerEvent)notify('КАРТА: '+r.map.name);}else notify('КАРТА НЕ НАЙДЕНА');}updateHUD();iaPerfUpdateEnd(12,iaUp);return;}
 if(r.survival&&(svHeroIntroTick(r,dt)||sv717SceneTick(r,dt)||sv27SceneTick(dt))){updateHUD();iaPerfUpdateEnd(12,iaUp);return;}iaPerfUpdateEnd(9,iaUp);iaUp=iaPerfPhaseStart();
 r.cool=Math.max(0,r.cool-dt);svAdvanceHour(r,dt/120);if(r.iaLab)iaLabWeatherTick(r,dt);if(r.survival){let sub=iaPerfPhaseStart();svWorldTick(dt);iaPerfUpdateEnd(13,sub);sub=iaPerfPhaseStart();sv29WorldTick(r,dt);iaPerfUpdateEnd(14,sub);sub=iaPerfPhaseStart();sv32WorldTick(r,dt);iaPerfUpdateEnd(15,sub);sub=iaPerfPhaseStart();v33WorldTick(r,dt);iaPerfUpdateEnd(16,sub);}iaPerfUpdateEnd(0,iaUp);iaUp=iaPerfPhaseStart();shake*=Math.pow(.002,dt);
 const control=mergedInput(),speed=Math.hypot(p.vx,p.vy);if(r.survival){control.boost=false;if(!iaOptAllocs||pickups.some(q=>q.kind==='boost'))pickups=pickups.filter(q=>q.kind!=='boost');}
 if(p.truckPlayer)control.boost=false;if(r.survival)sv29PrepareControl(r,control,dt);else if(r.fuel<=0){control.gas=0;control.boost=false;}
 if(r.serviceLock){const o=r.map.objects.find(o=>o.id===r.serviceLock);if(!o||Math.hypot(p.x-mapMarker(o).x,p.y-mapMarker(o).y)>60)r.serviceLock=null;}
 if(p.alive){if(r.survival)survConsume(p,dt,control);else r.fuel=Math.max(0,r.fuel-dt*(.00028+speed*SPEED_KMH/3.6*(.000075+control.gas*.000055+(control.boost?.00005:0))));if(!r.survival)r.tires=Math.max(5,r.tires-dt*(Math.abs(p.slip||0)*speed*.0009+(control.handbrake||0)*.035));}
 syncObstacleGrid();iaPerfUpdateEnd(9,iaUp);
 // Static obstacle geometry is unchanged in this vehicle loop. The exact
 // grid sync above is still run every tick; live car poses are not cached.
 const oldPose=r.iaLab?iaLabOldPose(p):null;const obsPass=iaOptCombat&&r.survival;if(obsPass){iaObstacleReadPass=true;v34BeginPass();}try{
 for(const c of cars){if(c.iaDesertChase)continue;if(c.iaCoast){iaTankerCoastTick(c,dt);contactWall(c);resolveObstacleCollisions(c);continue;}if(c===p&&iaDesertStunTick(c,dt))continue;if(c.sv714Stock)continue;iaUp=iaPerfPhaseStart();tickVehicleExtras(c,dt);engineSmoke(c,dt);if(c.alive){c.customGrip=r.survival?svGrip(c,dt):customSurface(c)*(c===p?.65+.35*r.tires/100:1);iaPerfUpdateEnd(10,iaUp);iaUp=iaPerfPhaseStart();let cc=c===p?control:customEnemyControl(c,dt);iaPerfUpdateEnd(1,iaUp);iaUp=iaPerfPhaseStart();if(c.v34Person&&!c.v34Person.dead){cc={gas:0,brake:1,steer:0};}if(r.survival&&c!==p&&!c.bossTank)v33SafeControl(c,cc,dt);iaPerfUpdateEnd(2,iaUp);iaUp=iaPerfPhaseStart();if(r.survival)cc.boost=false;if(c.stunnedUntil>clock){Object.assign(cc,{gas:0,brake:0,steer:0,boost:false,handbrake:0});}if(r.survival&&(sv32Vehicle(c,cc,dt)||sv29VehicleTick(c,cc,dt))){}else if(c.bossTank)sv25TankDrive(c,dt);else drive(c,cc,dt);contactWall(c);iaPerfUpdateEnd(3,iaUp);iaUp=iaPerfPhaseStart();resolveObstacleCollisions(c);iaPerfUpdateEnd(4,iaUp);}else{c.vx*=Math.exp(-5*dt);c.vy*=Math.exp(-5*dt);c.x+=c.vx*dt;c.y+=c.vy*dt;if(r.survival&&Math.abs(c.vx)+Math.abs(c.vy)>.5){contactWall(c);resolveObstacleCollisions(c);}iaPerfUpdateEnd(10,iaUp);}}
 }finally{if(obsPass){iaObstacleReadPass=false;v34EndPass();}}
 if(r.iaLab&&p.trailer&&oldPose&&p.alive)iaLabTrailerStep(p,dt,oldPose);iaUp=iaPerfPhaseStart();resolveCarCollisions();if(r.iaLab&&p.trailer)iaTruckLink(p);if(r.map.iaTruckChase){iaWreckFlightTick(r.map,dt);iaChaseTick(r,dt);}if(r.survival&&r.map.tankerEvent)iaTankerPhysics(dt);if(r.survival){iaWreckFlightTick(r.map,dt);iaSpeedBumpTick(r.map,dt);}if(r.survival)iaMailboxTick(r.map,dt);iaPerfUpdateEnd(5,iaUp);
 iaUp=iaPerfPhaseStart();if(r.survival){
  let sub=iaPerfPhaseStart();svFearTunnelTick();sv25Tick(dt);iaPerfUpdateEnd(17,sub);
  sub=iaPerfPhaseStart();v34DriverTick(dt);iaPerfUpdateEnd(18,sub);
  sub=iaPerfPhaseStart();if(iaOptCombat){v34BeginPass();try{survCombatTick(dt,control);}finally{v34EndPass();}}else survCombatTick(dt,control);iaPerfUpdateEnd(19,sub);
  sub=iaPerfPhaseStart();if(!r.map.sv717Grave){iaDesertEventTick(r,dt);sv27Tick(dt);sv714LawTick(r);sv714TradeTick(r);v34Cash();v34HighwayTick(r,dt);}svHeroTick(r,dt);sv717Tick(r,dt,control);iaPerfUpdateEnd(20,sub);
 }iaPerfUpdateEnd(6,iaUp);iaUp=iaPerfPhaseStart();
 for(const q of pickups)if(Math.hypot(p.x-q.x,p.y-q.y)<42&&customPickup(q))q.life=0;if(!iaOptAllocs||pickups.some(q=>!(q.life>0)))pickups=pickups.filter(q=>q.life>0);iaPerfUpdateEnd(11,iaUp);iaUp=iaPerfPhaseStart();updateDebris(dt);iaPerfUpdateEnd(7,iaUp);iaUp=iaPerfPhaseStart();
 if(r.parts.includes('Армор'))p.armorUntil=clock+.2;
 if(!p.alive){if(r.survival&&sv717Revive(r))return;openMenu('results');$('heading').textContent=r.survival?'ПОТРАЧЕНО':'ТЕСТ ЗАВЕРШЁН';$('descr').textContent='Машина разбита. Можно начать заново.';$('play').textContent='РЕСТАРТ';$('mainMenu').textContent=r.editor?'В РЕДАКТОР':'В ГЛАВНОЕ МЕНЮ';iaPerfUpdateEnd(11,iaUp);return;}
 if(iaLabPortalTick(r,p)){iaPerfUpdateEnd(11,iaUp);return;}
 if(r.cool<=0){for(const o of r.map.objects){
  if(o.iaLabPortal)continue;
  if(o.type==='tunnel'&&!o.v34Locked&&o.target&&Math.hypot(p.x-o.x,p.y-o.y)<38){if(r.survival){sv711StartLoad(o.target, p.vx*Math.cos(p.a)+p.vy*Math.sin(p.a)<-2);break;}if(customMapRecord(o.target)){clearInput();r.transition={to:r.survival&&!r.map.v34Highway?sv25Transition(o.target):o.target,time:1.0};notify('ЗАГРУЗКА КАРТЫ…');break;}else if(r.cool<=0){notify('КАРТА ТОННЕЛЯ НЕ НАЙДЕНА');r.cool=2;}}
  if(!o.destroyed&&!o.sv717Closed&&mapBuilding(o.type)&&o.role!=='none'&&r.serviceLock!==o.id&&r.heroLeaving!==o.id&&!r.heroOffer){const marker=mapMarker(o);if(Math.hypot(p.x-marker.x,p.y-marker.y)<33&&speed<115){r.serviceLock=o.id;openCustomService(o);break;}}
 }}
 iaPerfUpdateEnd(11,iaUp);iaUp=iaPerfPhaseStart();updateHUD();iaPerfUpdateEnd(8,iaUp);
}
function customHUD(){
 const r=customRun;if(!r)return;$('countLabel').textContent='Бак';$('left').textContent=Math.round(r.fuel/customCapacity()*100)+'%';$('killLabel').textContent='Шины';$('kills').textContent=Math.round(r.tires)+'%';$('roundTimeStat').hidden=true;$('damageStat').hidden=false;let notice=r.survival?(r.transition?'ЗАГРУЗКА…':r.map.sv717Grave&&r.sv717?.phase==='fight'?'ДУШИ · '+Math.min(66,r.sv717.kills)+' / 66':r.map.tankerEvent&&r.map.v34TankerWon?'ПОБЕДА · Выход ищи слева по знаку':r.map.tankerEvent&&r.map.v34TankerEscaped?'СБЕЖАЛ · Выход ищи слева по знаку':r.fuel<=0?'НЕТ ТОПЛИВА':''):(r.transition?'ЗАГРУЗКА…':r.map.name+(r.iaLab&&player.truck?' · '+player.spec.model:'')+(r.map.physics==='drift'?' · ДРИФТ-ФИЗИКА':'')+(r.fuel<=0?' · НЕТ ТОПЛИВА':''));if(r.map.iaTruckChase)notice='ПРЕСЛЕДОВАТЕЛИ: '+cars.filter(c=>c.iaChaseBot&&c.alive).length+' / '+r.iaChaseBots+(r.iaChaseWon?' · ВЫЕЗД ОТКРЫТ':' · УНИЧТОЖЬ БОТОВ');if(r.survival&&r.map.v34Highway&&r.map.v34TankerStart!=null&&!r.transition){const d=iaHighwayExitMeters(r.map);if(notice||r.map.v34Won||d<=500)notice=(notice?notice+' · ':r.map.v34Won?'ПОБЕДА · ':'')+'Съезд налево: '+d+' м';}$('sportNotice').hidden=!['playing','wreck'].includes(state)||!notice;iaHudText($('sportNotice'),notice);
}
function drawCustomMap(g){const r=customRun;if(!r)return;for(const o of r.map.objects){if(r.survival&&['tree','bush'].includes(o.type)||['repair','boost','armor'].includes(o.type)||Math.abs(o.x-view.cx)>Math.hypot(view.w,view.h)/view.s*.65+Math.max(o.type==='tunnel'?135:0,sv711ObjectRadius(o))||Math.abs(o.y-view.cy)>Math.hypot(view.w,view.h)/view.s*.65+Math.max(o.type==='tunnel'?135:0,sv711ObjectRadius(o)))continue;paintMapObject(g,o,false);if(o.iaLabPortal)iaPortalSign(g,o);}
 if(r.survival){svDrawCamps(g);iaMailboxDraw(g,r.map);}if(r.transition){g.save();g.fillStyle='#0a111dc9';g.fillRect(view.cx-1300,view.cy-1300,2600,2600);g.restore();}
}
function drawCustomMinimap(g,s,ox,oy,cachedBase=false){
 const r=customRun;if(!r)return;if(r.survival&&!cachedBase)svDrawDiscovery(g,s,ox,oy);for(const o of r.map.objects){if(r.survival&&o.role!=='meteo'&&!svExplored(o.x,o.y)&&!(o.type==='tunnel'&&player.equipment?.radar3&&player.equipment.battery?.charge>0&&Math.hypot(player.x-o.x,player.y-o.y)<700))continue;if(r.survival&&r.root!==SURV_RANGE){const slot=o.type==='tunnel'||o.role==='garage'?'radar3':o.role==='fuel'?'radar1':o.role==='shop'?'radar2':null;if(slot&&!svExplored(o.x,o.y)&&(!player.equipment?.[slot]||!(player.equipment.battery?.charge>0)||Math.hypot(player.x-o.x,player.y-o.y)>700*(1+(survGet(player,'battery')?.signal||0))))continue;}if(o.type==='tunnel'||mapBuilding(o.type)&&o.role!=='none'){const m=o.type==='tunnel'?o:mapMarker(o);g.fillStyle=o.type==='tunnel'?'#69aaff':'#f5d768';g.fillRect(ox+m.x*s-2.5,oy+m.y*s-2.5,5,5);}}
 if(r.survival){sv27Minimap(g,s,ox,oy);svHeroMap(g,s,ox,oy);sv717Map(g,s,ox,oy);}
 if(!r.survival||r.root===SURV_RANGE||player.equipment?.radar1)for(const z of r.map.zones){if(r.survival&&!svExplored(z.x+z.w/2,z.y+z.h/2))continue;g.strokeStyle='#ff885b88';g.lineWidth=1;g.strokeRect(ox+z.x*s,oy+z.y*s,z.w*s,z.h*s);}
}
function csButton(label,action,parent=$('csBody')){const b=document.createElement('button');b.textContent=label;b.onclick=action;parent.appendChild(b);return b;}
function csText(text,parent=$('csBody')){const p=document.createElement('p');p.textContent=text;parent.appendChild(p);}
function csClear(title){$('csClose').hidden=!['fuel','meteo','events','dealer','specStation'].includes(customServiceObject?.role);customService.classList.remove('sv-inventory');$('csTitle').textContent=title;$('csStats').textContent=customStats();$('csBody').replaceChildren();}
function closeCustomService(){if(!customServiceOpen)return;const closed=customServiceObject;$('v34ItemInfo')?.remove();customServiceOpen=false;customService.hidden=true;customService.classList.remove('sv-inventory');customServiceObject=null;state='playing';$('testInfo').hidden=!testMode;clearInput();prev=performance.now();accum=0;gameAudioStart();if(customRun?.survival)sv717ShopExit(closed);}
function openCustomService(o){customServiceObject=o;customServiceOpen=true;customService.hidden=false;state='custom-service';player.vx=player.vy=0;clearInput();gameAudioQuiet();showCustomService();}
function csPercent(label,fn){
 const row=document.createElement('div');row.className='cs-action';const select=document.createElement('select');for(const p of [10,20,25,50,75,100]){const o=document.createElement('option');o.value=p;o.textContent=p+'%';select.appendChild(o);}select.value='100';row.appendChild(select);csButton(label,()=>{fn(Number(select.value));showCustomService();},row);$('csBody').appendChild(row);
}
function customRepair(percent){const old=player.hp;player.hp=Math.min(100,player.hp+percent);repairMarks(player,player.hp-old,old);sv717EyesRepair(player);if(player.hp>=99.8){player.barDetached=false;player.doorHits={};player.damageVersion++;}notify('РЕМОНТ');}
function csReceive(item){const idx=customRun.inventory.indexOf(null);if(idx>=0){customRun.inventory[idx]=item;return true;}return false;}
function csSlots(title,key,other='inventory'){
 csClear(title);const r=customRun;csText('Нажми занятую ячейку, чтобы переместить предмет. Пустые ячейки можно заполнить из инвентаря.');
 const grid=(arr,source,target,label)=>{csText(label);const g=document.createElement('div');g.className='cs-grid';arr.forEach((item,i)=>csButton(item||'—',()=>{if(!item)return;const index=r[target].indexOf(null);if(index<0){csText('Нет свободной ячейки');return;}r[target][index]=item;r[source][i]=null;csSlots(title,key,other);},g));$('csBody').appendChild(g);};
 grid(r[key],key,other,title);grid(r[other],other,key,'Инвентарь');csButton('Назад',showCustomService);
}
function csInstall(){
 csClear('Установка деталей');const r=customRun;csText('Выбери деталь в инвентаре для установки. Нажми установленную, чтобы снять.');
 const grid=document.createElement('div');grid.className='cs-grid';r.parts.forEach((p,i)=>csButton(p||'Свободно',()=>{if(p&&csReceive(p)){r.parts[i]=null;csInstall();}},grid));$('csBody').appendChild(grid);
 const inv=document.createElement('div');inv.className='cs-grid';r.inventory.forEach((p,i)=>csButton(p||'—',()=>{if(!p)return;if(p==='Комплект шин'){r.tires=100;r.inventory[i]=null;}else if(p==='Ремкомплект'){customRepair(32);r.inventory[i]=null;}else if(p==='Канистра'){if(r.canister==null){r.canister=0;r.inventory[i]=null;}}else if(['Армор','Усиленный бампер'].includes(p)){const slot=r.parts.indexOf(null);if(slot>=0){r.parts[slot]=p;r.inventory[i]=null;}}csInstall();},inv));$('csBody').appendChild(inv);csButton('Назад',showCustomService);
}
function showCustomService(){
 if(customServiceObject?.iaLabPortal==='chase'){iaChaseBillboard(customRun);return;}
 const r=customRun,o=customServiceObject;if(!r||!o)return;if(r.survival){survService(o);return;}const role=o.role;csClear(o.name||MAP_ROLES[role]);
 if(role==='fuel'){
  csPercent('Заправить бак',v=>{r.fuel=Math.min(customCapacity(),r.fuel+customCapacity()*v/100);});
  if(r.canister!=null)csPercent('Заправить канистру',v=>{r.canister=Math.min(20,r.canister+20*v/100);});else csText('Канистры нет. Её можно взять в магазине или на складе гаража.');
  csPercent('Ремонт',customRepair);csButton('Заменить колёса',()=>{r.tires=100;showCustomService();});
 }else if(role==='garage'){
  csButton('Арсенал',()=>csSlots('Арсенал','arsenal'));csButton('Склад',()=>csSlots('Склад','warehouse'));csPercent('Ремонт',customRepair);
  csButton('Заправить с канистры',()=>{const n=Math.min(r.canister||0,customCapacity()-r.fuel);r.fuel+=n;if(r.canister!=null)r.canister-=n;showCustomService();});
  csButton('Установка деталей',csInstall);csButton('Лечь спать · +6 часов',()=>{svAdvanceHour(r,6);showCustomService();notify('ПРОШЛО 6 ЧАСОВ');});
 }else if(role==='shop'){
  csText('Тестовый магазин: предметы пока бесплатны.');for(const item of ['Канистра','Комплект шин','Ремкомплект','Усиленный бампер','Армор'])csButton('Взять: '+item,()=>{if(item==='Канистра'&&r.canister==null){r.canister=0;}else if(!csReceive(item)){csText('Инвентарь заполнен');return;}showCustomService();});
 }else if(role==='hospital'){csPercent('Ремонт для теста',customRepair);}
 else if(role==='camp'||role==='base'){csButton('Лечь спать · +6 часов',()=>{svAdvanceHour(r,6);showCustomService();});csButton('Склад',()=>csSlots('Склад','warehouse'));}
 else csText('Роль здания сохранена. Действия будут добавлены в режиме выживания.');
}

// Hold simulation under a painted loading screen, then warm the new canvas.
const sv711Loading=document.createElement('section');sv711Loading.hidden=true;
Object.assign(sv711Loading.style,{position:'fixed',inset:'0',zIndex:'10000',background:'#111b21',color:'#d8f0f3',textAlign:'center',paddingTop:'30vh',font:'600 20px system-ui',letterSpacing:'1px'});
sv711Loading.setAttribute('aria-live','polite');document.body.appendChild(sv711Loading);
function sv711StartLoad(to,reversing=false){clearInput();customRun.transition={staged:true,to,from:customRun.id,phase:0,reversing};sv711Loading.textContent='ЗАГРУЗКА ТЕРРИТОРИИ…';sv711Loading.hidden=false;}
function sv711LoadFrame(now){
 const r=customRun,t=r?.transition;if(!t?.staged)return false;
 try{if(t.phase===0){t.phase=1;iaPerfLast=null;iaPerfSampleRender=false;if(iaGpuEnabled)iaGpuPause('map_loading');}
 else if(t.phase===1){sv711Loading.textContent='ПОДГОТОВКА ДОРОГ И ОБЪЕКТОВ…';if(!customMapRecord(t.to))throw Error('map');t.to=r.map.v34Highway?t.to:iaReverseHighway(t.to,t.reversing);t.phase=2;}
 else if(t.phase===2){if(!customLoadMap(t.to,t.from))throw Error('map');if(t.from!==t.to)svAdvanceHour(r,1);if(!r.map.sv717Grave)sv717Checkpoint(r);sv711Loading.textContent='ПОДГОТОВКА ГРАФИКИ…';t.phase=3;}
 else if(t.phase<=4){render(now);t.phase++;}
 else{r.transition=null;sv711Loading.hidden=true;clearInput();if(!r.map.bossSpawn&&!r.map.tankerEvent)notify('КАРТА: '+r.map.name);updateHUD();}
 }catch(e){r.transition=null;sv711Loading.hidden=true;r.cool=2;notify('ОШИБКА ЗАГРУЗКИ КАРТЫ');console.error(e);}
 iaPerfLast=null;return true;
}
