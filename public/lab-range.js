'use strict';
// Local-only driving laboratory. It is not registered in ARENAS, userMaps,
// survival progression, matchmaking or saved equipment.
const IA_LAB_IDS=['ia-lab-asphalt','ia-lab-ice','ia-lab-chase','ia-lab-garage'];
const IA_LAB_VEHICLES={car:'Выбранная машина',box:'Фура · полуприцеп',tank:'Фура · цистерна',ken:'Капотная фура · полуприцеп'};
const IA_LAB_HOURS=[['auto','Автоматически'],['5','05:00 · Предрассвет'],['6','06:00 · Рассвет'],['9','09:00 · Утро'],['12','12:00 · Полдень'],['16','16:00 · День'],['19.25','19:15 · Закат'],['20.5','20:30 · Сумерки'],['0','00:00 · Ночь']];
function iaLabIsId(id){return IA_LAB_IDS.includes(id);}
function iaLabMapRecord(id){
 if(!iaLabIsId(id))return null;
 if(id==='ia-lab-ice')return iaIceDesert();if(id==='ia-lab-chase')return iaChaseMap();
 if(id==='ia-lab-garage'){const a=ARENAS.impact;return {id,name:'Полигон · свободная езда',builtin:'impact',iaLabGarage:true,iaLab:true,mode:'free',physics:'normal',zones:[],objects:iaGaragePortalObjects(a.w,a.h),spawn:{x:a.w*.30,y:a.h*.67}};}
 // The truck uses the same physical survival range, not the old dedicated loop.
 const m=survivalCreateMap(true);iaOrdinaryMap(m,{});m.id=id;m.name='Полигон выживания · свободная езда';m.iaLab=true;m.mode='free';m.zones=[];
 m.objects=m.objects.filter(o=>o.type!=='tunnel');m.objects.forEach(o=>{if(o.role!=='none')o.role='none';});
 m.spawn={x:650,y:1800};iaRangePortals(m);return m;
}
MAP_SURFACES.ice=['Лёд','#96b9c8'];
function iaLabPaintIce(g,x,y){
 const a=(Math.sin(x*.031+y*.057)+Math.cos(x*.019-y*.041))*.5;
 g.fillStyle='rgb('+Math.round(145+a*8)+','+Math.round(181+a*7)+','+Math.round(196+a*7)+')';g.fillRect(x,y,MAP_CELL+.2,MAP_CELL+.2);
 // Frost lines and shallow cracks, deliberately subtle and not a checkerboard.
 const n=((x/64*29+y/64*13)%17+17)%17;
 g.strokeStyle=n<5?'#dceff345':'#709caa25';g.lineWidth=n<5?1.1:.65;
 g.beginPath();g.moveTo(x+3,y+12+n*2);g.lineTo(x+28,y+7+n*2);g.lineTo(x+63,y+11+n*2);g.stroke();
 if(n<3){g.strokeStyle='#e8f4f450';g.beginPath();g.moveTo(x+36,y);g.lineTo(x+27,y+27);g.lineTo(x+40,y+54);g.stroke();}
}
function iaLabPaintMarks(g,m){
 if(m.id===IA_LAB_IDS[0]){sv711ParkingMarks(g,m);iaPaintLots(g,m);return;}
 if(m.iaIceDesert||m.iaTruckChase){g.save();g.strokeStyle='#e2e4d39c';g.lineWidth=2;g.setLineDash([22,20]);for(const road of m.roads||[]){if(road.type!=='asphalt')continue;const p=road.p;g.beginPath();p.forEach((v,i)=>i?g.lineTo(v.x,v.y):g.moveTo(v.x,v.y));g.stroke();if(m.iaTruckChase){for(const dx of [-95,95]){g.beginPath();p.forEach((v,i)=>i?g.lineTo(v.x+dx,v.y):g.moveTo(v.x+dx,v.y));g.stroke();}}}g.restore();return;} 
 g.save();g.strokeStyle='#e2e4d39c';g.lineWidth=2;g.setLineDash([22,20]);
 g.beginPath();g.rect(6*64,6*64,33*64,23*64);g.stroke();
 g.beginPath();g.moveTo(8*64,17.5*64);g.lineTo(37*64,17.5*64);g.stroke();g.setLineDash([]);
 g.strokeStyle='#e0e7df80';g.strokeRect(10*64+7,12*64+7,14*64-14,11*64-14);
 for(let i=0;i<5;i++){g.beginPath();g.moveTo((11+i*2.4)*64,21*64);g.lineTo((11+i*2.4)*64,22.5*64);g.stroke();}
 g.fillStyle='#e3e9e0aa';g.font='bold 25px system-ui';g.textAlign='center';g.fillText('МАНЁВРЫ / ПАРКОВКА',17*64,13*64);g.fillText('РАЗГОН / ТОРМОЖЕНИЕ',30*64,16.7*64);
 g.restore();
}
function iaLabSurface(c){
 const m=customRun.map,{cols,rows}=mapDims(m),x=clamp(Math.floor(c.x/MAP_CELL),0,cols-1),y=clamp(Math.floor(c.y/MAP_CELL),0,rows-1),s=m.cells[y*cols+x];
 c.sv710Surface=s;
 // Playable ice: both axes have a small force budget, not merely a slippery texture.
 if(s==='ice')return .13;
 const w=svWeather();return ({grass:.72,mud:.48,water:.36,dirt:.78,sand:.64,gravel:.87,snow:.49,concrete:1.04}[s]??1)*(['rain','storm'].includes(w)?.72:['snow','blizzard'].includes(w)?.53:1);
}
function iaLabTruck(base,kind){
 const box=kind!=='tank',cabType=box?'hood':'cabover',length=box?166:138,trailLen=box?265:245;
 const p=makeCar(0,base.x,base.y,base.a,'f250');p.color=settings.color;
 p.spec={...p.spec,model:IA_LAB_VEHICLES[kind],length,width:50,mass:6,armor:VEHICLES.f250.armor,engine:'truck',drive:'RWD',speed:300,boost:300,accel:680,turn:VEHICLES.f250.turn*.86,wheelbase:.58,height:1.45};
 Object.assign(p,{truck:true,truckPlayer:true,iaFifthWheel:true,traffic:false,cabType,iaTruckStyle:kind==='ken'?'kenworth':'peterbilt',trailerType:box?'box':'tank',maxHp:105,hp:105,spawnShield:0,stats:base.stats,boost:0,redline:4800,rpm:770});
 const v=makeCar(-1,p.x,p.y,p.a,'f250');v.spec={...v.spec,length:trailLen,width:51,mass:15,armor:1.6,height:1.5};Object.assign(v,{truckTrailer:true,traffic:true,color:box?'#d7d4c9':'#b5bec4',hp:105,maxHp:105,spawnShield:0});
 p.trailer=v;iaTruckLink(p,true);return p;
}
function iaLabTrailerStep(p,dt,oldPose){
 if(!p.trailer)return;
 const v=p.trailer,limit=111/SPEED_KMH,speed=Math.hypot(p.vx,p.vy);
 if(speed>limit){p.vx*=limit/speed;p.vy*=limit/speed;}
 updateHighwayTrailer(p,dt);
 const x=v.x,y=v.y,hp=v.hp,vx=v.vx,vy=v.vy;contactWall(v);resolveObstacleCollisions(v);
 for(const o of cars)if(o!==p&&o!==v)collide(v,o);
 // Transfer real contact impulses; never brake the rig just because the joint is angled.
 const dx=v.x-x,dy=v.y-y;if(Math.hypot(dx,dy)>.001){p.x+=dx*.75;p.y+=dy*.75;contactWall(p);resolveObstacleCollisions(p);p.vx+=(v.vx-vx)*.28;p.vy+=(v.vy-vy)*.28;}
 if(v.hp<hp){damage(p,(hp-v.hp)*.65,null,{x:v.x,y:v.y});v.hp=105;v.alive=true;}
 iaTruckLink(p);const ex=Math.abs(Math.cos(v.a))*v.spec.length*.5+Math.abs(Math.sin(v.a))*v.spec.width*.5,ey=Math.abs(Math.sin(v.a))*v.spec.length*.5+Math.abs(Math.cos(v.a))*v.spec.width*.5;
 const ox=clamp(v.x,M+ex,W-M-ex)-v.x,oy=clamp(v.y,M+ey,H-M-ey)-v.y;if(Math.hypot(ox,oy)>.001){p.x+=ox;p.y+=oy;contactWall(p);iaTruckLink(p);}
}
function iaLabOldPose(p){const v=p.trailer;return v?{x:p.x,y:p.y,a:p.a,tx:v.x,ty:v.y,ta:v.a,hx:v.hitchX,hy:v.hitchY}:null;}
function iaLabTimeApply(r){const val=settings.iaStartHour;if(val!=null&&val!=='auto'&&Number.isFinite(Number(val))){r.hour=clamp(Number(val),0,23.99);r.svNightNumber=svNightNumberInitial(r.hour);} }
function iaLabInit(r){r.weather='clear';r.weatherTimer=115;r.nextWeather='clear';r.svNightNumber=svNightNumberInitial(r.hour);r.sv29Wind={a:Math.PI*.25,strength:.5,timer:20};r.v33WeatherWeights={[svWeather()]:1};}
function iaLabWeatherTick(r,dt){
 r.weatherTimer-=dt;if(settings.survWeather==='auto'&&r.weatherTimer<=0){r.weather=sv25NextWeather(r);r.weatherTimer=120;}
 const w=svWeather();r.v33WeatherWeights={[w]:1};r.thunder=Math.max(0,(r.thunder||0)-dt);if(w==='storm'&&iaVfxRand()<dt*.045)r.thunder=.23;sv79SnowTick(r,dt);
}
function iaLabNightMask(q,g,scale,dark,flash){
 if(dark<=.01)return;
 q.clearRect(0,0,view.w,view.h);q.fillStyle='rgba(5,12,22,'+Math.max(0,dark*.85-flash*.7)+')';q.fillRect(0,0,view.w,view.h);
 q.save();svWorldTransform(q);q.globalCompositeOperation='destination-out';
 for(const l of cars.flatMap(c=>sv32Emitters(c))){
  q.save();q.translate(l.x,l.y);q.rotate(l.a);const w=Math.tan(l.arc)*l.r*2;q.globalAlpha=l.alpha;q.drawImage(sv32BeamTexture(l.arc,'#000000',l.profile),0,-w/2,l.r,w);q.restore();
 }
 // A low ambient pool reveals both linked units, including while backing up.
 for(const p of [player,player.trailer].filter(Boolean)){q.save();q.translate(p.x,p.y);q.rotate(p.a);q.scale(1,Math.max(.19,p.spec.width/p.spec.length));sv32Pool(q,0,0,p.spec.length*.67,.88);q.restore();}
 q.restore();g.drawImage(svDarkCanvas,0,0,view.w,view.h);
}
// Truck selection exists only in a local test range, never in the garage/main menu.
function iaRangeCanSelect(){
 if(onlineSession||coopActive()||!player?.alive)return false;
 return customRun? [SURV_RANGE,'ia-lab-asphalt','ia-lab-garage'].includes(customRun.id):testMode;
}
function iaRangeVehicleOpen(){
 if(!['playing','pause'].includes(state)||!iaRangeCanSelect())return;
 const garage=!customRun||customRun.id==='ia-lab-garage';
 if(state==='pause')$('overlay').hidden=true;
 customServiceObject={role:'iaRangeVehicle'};customServiceOpen=true;customService.hidden=false;state='custom-service';
 player.vx=player.vy=0;clearInput();gameAudioQuiet();
 $('csTitle').textContent='Транспорт полигона';$('csStats').textContent='Выбор транспорта начинает новый тест. Гаражная машина не изменяется.';
 $('csBody').replaceChildren();$('csClose').hidden=false;$('csBack').hidden=false;
 for(const [kind,name] of Object.entries(IA_LAB_VEHICLES)){
  csButton(((player.truckPlayer?customRun?.iaLabKind:'car')===kind?'✓ ':'')+name,()=>{
   if(!customServiceOpen||customServiceObject?.role!=='iaRangeVehicle'||!iaRangeCanSelect())return;
   if(kind==='car'&&garage){iaResetCustomUI();customRun=null;state='menu';begin(true,true);}
   else if(kind==='car')startCustomTest(SURV_RANGE,true,false);
   else startCustomTest(garage?'ia-lab-garage':'ia-lab-asphalt',false,false,{iaLabKind:kind});
  });
 }
}
$('iaRangeVehicle').onclick=iaRangeVehicleOpen;
$('iaRangePause').onclick=iaRangeVehicleOpen;
const iaTime=$('iaStartHour');
for(const [v,n] of IA_LAB_HOURS){const o=document.createElement('option');o.value=v;o.textContent=n;iaTime.append(o);}
iaTime.value=IA_LAB_HOURS.some(([v])=>v===String(settings.iaStartHour))?String(settings.iaStartHour):'auto';
iaTime.onchange=()=>{settings.iaStartHour=iaTime.value;if(iaTime.value!=='auto'){settings.survNight=false;$('survNight').checked=false;}persistSettings();const r=customRun;if(r&&(r.iaLab||r.survival)&&!coopActive()&&!r.map?.sv717Grave){iaLabTimeApply(r);sv32LightCache.stamp=-1;updateHUD();}};
const iaWeatherChange=$('survWeather').onchange;
$('survWeather').onchange=e=>{iaWeatherChange?.call($('survWeather'),e);const r=customRun;if(r&&(r.iaLab||r.survival)&&!coopActive()&&!r.map?.sv717Grave){r.svRangeWeather=null;r.v33WeatherWeights={[svWeather()]:1};sv79SnowTick(r,0);sv32LightCache.stamp=-1;}};

function iaLabCamera(p,desired,snap,dt){
 const v=p.trailer,rot=settings.cameraMode==='follow'?-p.a-Math.PI/2:0,co=Math.cos(rot),si=Math.sin(rot);
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const b of [p,v])for(const x of [-b.spec.length/2,b.spec.length/2])for(const y of [-b.spec.width/2,b.spec.width/2]){
  const wx=b.x+Math.cos(b.a)*x-Math.sin(b.a)*y,wy=b.y+Math.sin(b.a)*x+Math.cos(b.a)*y,rx=wx*co-wy*si,ry=wx*si+wy*co;
  minX=Math.min(minX,rx);maxX=Math.max(maxX,rx);minY=Math.min(minY,ry);maxY=Math.max(maxY,ry);
 }
 const fit=Math.min(view.w*.81/Math.max(1,maxX-minX),view.h*.76/Math.max(1,maxY-minY)),s=Math.min(desired,fit);
 view.s=snap?s:Math.min(fit,lerp(view.s,s,1-Math.exp(-dt*9)));view.rotation=rot;
 const mx=(minX+maxX)/2,my=(minY+maxY)/2,offset=view.h*(settings.cameraYOffset||0)/100/view.s;
 view.cx=mx*co+my*si-Math.sin(rot)*offset;view.cy=-mx*si+my*co-Math.cos(rot)*offset;
 view.x=view.w/2-view.cx*view.s;view.y=view.h/2-view.cy*view.s;
}

// Portals are deliberately local and transient: not part of map editor exports or coop.
function iaRangePortals(m){
 if(m.objects.some(o=>o.iaLabPortal))return;
 const d=mapDims(m),surv=m.id===SURV_RANGE||m.id===IA_LAB_IDS[0];
 const make=(kind,x,y,name)=>m.objects.push({id:'ia-local-'+kind,type:'tunnel',x,y,rot:180,role:'none',name,target:'ia-lab-'+kind,iaLabPortal:kind});
 make('ice',surv?d.w-180:d.w*.83,surv?420:d.h*.48,'ЛЕДОВАЯ ПУСТЫНЯ');
 make('chase',surv?d.w-180:d.w*.83,surv?900:d.h*.69,'ШОССЕ · ПОГОНЯ');
}
function iaIceDesert(){
 // Build from the actual straight desert template, not the truck practice circuit.
 const m=sv711DesertLayout('ia-lab-ice',SURV_RANGE);m.iaLab=true;m.iaIceDesert=true;m.name='Ледовая пустыня';m.desert=false;m.mode='free';m.zones=[];
 m.cells=m.cells.map(t=>['sand','fineSand','grass','snow','mud','water','dirt'].includes(t)?'ice':t);
 m.objects=m.objects.filter(o=>!['dryBush','cactus'].includes(o.type)).map(o=>o.type==='tunnel'?{...o,name:'В полигон',target:'ia-lab-asphalt',iaLabPortal:'return'}:{...o,role:'none'});
 const d=mapDims(m);m.spawn={x:410,y:d.h*.5};return m;
}
function iaChaseMap(){
 const m=blankMap('Шоссе · побег на фуре',7,25),d=mapDims(m),x=d.w*.5;
 Object.assign(m,{id:'ia-lab-chase',iaLab:true,iaTruckChase:true,mode:'free',roads:[],highwayCenter:{bend:0,phase:0},spawn:{x:x-45,y:d.h-650}});
 m.cells.fill('grass');v34Road(m,[{x,y:100},{x,y:d.h-100}],380,'asphalt');m.roads[0].lanes=4;v34Raster(m);
 for(let y=650,i=0;y<d.h-1150;y+=535,i++){const lane=[-137,-45,45,137][(i*3+1)%4];sv32Obj(m,'wreck',x+lane,y,90+(i%3-1)*12,{iaRoadWreck:true});}
 for(let y=250;y<d.h-180;y+=190){for(const side of [-1,1])sv32Obj(m,'column',x+side*223,y,90,{iaRail:186});}
 sv32Obj(m,'tunnel',x,150,90,{target:'ia-lab-asphalt',iaLabPortal:'return',name:'ВЫЕЗД'});
 return m;
}
function iaPortalSign(g,o){
 g.save();g.translate(o.x,o.y);g.rotate(-view.rotation);g.fillStyle='#122530';g.fillRect(-84,-70,168,26);g.strokeStyle='#75c4d6';g.lineWidth=1;g.strokeRect(-84,-70,168,26);g.fillStyle='#e4f8ff';g.font='bold 13px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(o.iaLabPortal==='return'&&customRun?.map?.iaTruckChase&&!customRun.iaChaseWon?'ВЫЕЗД ЗАКРЫТ':o.name,0,-57,160);g.restore();
}
function iaChaseBillboard(r){
 if(customRun)csClear('Шоссе · побег на фуре');else{$('csTitle').textContent='Шоссе · побег на фуре';$('csBody').replaceChildren();$('csClose').hidden=false;}$('csStats').textContent='Выбери тягач и количество преследователей.';
 const sel=document.createElement('select');sel.setAttribute('aria-label','Фура');for(const [k,name] of Object.entries(IA_LAB_VEHICLES)){if(k==='car')continue;const o=document.createElement('option');o.value=k;o.textContent=name;sel.appendChild(o);}sel.value=r.iaChaseKind||'box';
 const count=document.createElement('select');count.setAttribute('aria-label','Преследователи');for(let i=1;i<=3;i++){const o=document.createElement('option');o.value=String(i);o.textContent=i+' '+(i===1?'бот':'бота');count.appendChild(o);}count.value=String(r.iaChaseBots||1);
 $('csBody').append(sel,count);
 csButton('Подтвердить · въехать в тоннель',()=>{r.iaChaseKind=sel.value;r.iaChaseBots=clamp(Number(count.value)||1,1,3);r.iaChaseReady=true;closeCustomService();notify('ВЪЕЗД НА ШОССЕ ОТКРЫТ');});
}
function iaLabPortalTick(r,p){
 if(coopActive()||!p.alive||(!r.iaLab&&r.id!==SURV_RANGE&&r.id!=='ia-garage-test'))return false;
 const portals=r.map.objects.filter(o=>o.iaLabPortal);
 const near=portals.find(o=>Math.hypot(p.x-o.x,p.y-o.y)<155);
 if(!near){r.iaBillboardLatch=false;return false;}
 if(r.cool>0)return false;
 const dist=Math.hypot(p.x-near.x,p.y-near.y),kind=near.iaLabPortal;
 if(kind==='chase'&&!r.iaChaseReady&&!r.iaBillboardLatch){r.iaBillboardLatch=true;if(r.id==='ia-garage-test'){customServiceObject=near;customServiceOpen=true;customService.hidden=false;state='custom-service';p.vx=p.vy=0;clearInput();gameAudioQuiet();iaChaseBillboard(r);}else openCustomService(near);return true;}
 if(dist>=48)return false;
 if(kind==='return'){
  if(r.map.iaTruckChase&&!r.iaChaseWon){if(!r.iaExitNotice){notify('ВЫЕЗД ЗАКРЫТ · УНИЧТОЖЬ ПРЕСЛЕДОВАТЕЛЕЙ');r.iaExitNotice=true;}return false;}
  const origin=r.iaLabOrigin||{id:SURV_RANGE,survival:true,kind:'car'};survShots=[];survFx=[];
  if(origin.id==='ia-garage-test'){iaResetCustomUI();customRun=null;state='menu';begin(true,true);}else startCustomTest(origin.id,origin.survival,false,origin.survival?null:{iaLabKind:origin.kind});return true;
 }
 if(kind==='chase'&&!r.iaChaseReady)return false;
 const origin={id:r.id,survival:r.survival,kind:p.truckPlayer?(r.iaLabKind||'box'):'car'};
 const opt={iaLabOrigin:origin,iaLabKind:kind==='chase'?r.iaChaseKind:origin.kind,iaChaseBots:r.iaChaseBots||1};
 startCustomTest(kind==='ice'?'ia-lab-ice':'ia-lab-chase',false,false,opt);return true;
}
function iaChaseSpawn(r){
 const n=clamp(Number(r.iaChaseBots)||1,1,3);r.iaChaseBots=n;r.iaChaseWon=false;survShots=[];survFx=[];
 for(let i=0;i<n;i++){const b=makeCar(71+i,player.x+(i-1)*75,player.y+390+i*70,-Math.PI/2,['coupe','sedan','suv'][i]);b.color=['#b6473e','#515d75','#b78343'][i];Object.assign(b,{iaChaseBot:true,alert:true,spawnShield:0});survEquip(b);b.equipment.left=survItem('rifle');b.cargo[0]=survItem('rifleAmmo');b.iaChaseShotAt=2+i*.2;cars.push(b);}
}
function iaChaseControl(c,dt){
 const p=player,dx=p.x-c.x,dy=p.y-c.y,dist=Math.hypot(dx,dy),side=c.id%2?1:-1,flank=dist<210?side*(p.spec.width*.6+c.spec.width*.55):0;
 const v=p.trailer,tx=clamp(p.x+p.vx*.35+Math.cos(p.a+Math.PI/2)*flank,M+55,W-M-55),ty=clamp(p.y+p.vy*.35,M+55,H-M-55);
 const ctrl=botSteer(c,tx,ty,dt,{speed:Math.max(195,Math.min(345,Math.hypot(p.vx,p.vy)+85)),avoidCars:false});
 if(dist<180&&Math.abs(angleDiff(Math.atan2(dy,dx),c.a))<.7){ctrl.gas=1;ctrl.brake=0;}
 if(c.iaChaseShotAt<=clock&&dist<330&&dist>35&&Math.abs(angleDiff(Math.atan2(dy,dx),c.a))<.35&&!survLineBlocked(c.x,c.y,p.x,p.y)){
  const d=SURV_ITEMS.rifle,a=Math.atan2(dy,dx)+(iaGameRand()-.5)*d.spread,pt=svMuzzle(c,'left',d);c.iaShotToken=(c.iaShotToken||0)+1;survTrace(c,pt.x,pt.y,a,d,'left');survFx.push({type:'muzzle',x:pt.x,y:pt.y,a,life:.115,max:.115,owner:c});survSound(d.id,pt.x,pt.y);c.iaChaseShotAt=clock+.24+iaGameRand()*.16;
 }
 return ctrl;
}
function iaChaseTick(r,dt=1/60){
 for(const p of survShots)if(p.life>0)sv719BulletTick(p,dt);survShots=survShots.filter(p=>p.life>0);for(const f of survFx)f.life-=dt;survFx=survFx.filter(f=>f.life>0);
 if(!r.iaChaseWon&&!cars.some(c=>c.iaChaseBot&&c.alive)){r.iaChaseWon=true;notify('ПОБЕДА · ТОННЕЛЬ В КОНЦЕ ШОССЕ ОТКРЫТ',6500);}
}

function iaGaragePortalObjects(w,h){
 const objects=[];
 const add=(kind,y,name)=>objects.push({id:'garage-'+kind,type:'tunnel',x:w-M-130,y,rot:180,role:'none',name,target:'ia-lab-'+kind,iaLabPortal:kind});
 add('ice',h*.24,'ЛЕДОВАЯ ПУСТЫНЯ');add('chase',h*.76,'ШОССЕ · ПОГОНЯ');
 return objects;
}
let iaGaragePortalState=null;
function iaGaragePortals(){
 if(!iaGaragePortalState||iaGaragePortalState.player!==player){
  const m={id:'ia-garage-test',objects:iaGaragePortalObjects(W,H)};
  iaGaragePortalState={id:m.id,player,map:m,survival:false,cool:0};
 }return iaGaragePortalState;
}
function iaGaragePortalTick(){return testMode&&!onlineSession&&iaLabPortalTick(iaGaragePortals(),player);}
function iaGaragePortalDraw(g){for(const o of iaGaragePortals().map.objects){paintMapObject(g,o,false);iaPortalSign(g,o);}}
