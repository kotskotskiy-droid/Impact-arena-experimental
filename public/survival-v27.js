'use strict';
// Story state belongs to the current survival run, not to the global settings.
const SV27_DELIVERY_METERS=20000;
function sv27StartDelivery(box){
 const r=customRun;if(!r?.survival||!box?.tanker||box.claimed)return;
 const next=r.map.v34ExitTarget?{target:r.map.v34ExitTarget}:r.map.objects.find(o=>o.type==='tunnel'&&o.target?.startsWith('sv-gen-'));
 if(!next){svMessage('Нет выхода на следующую территорию');return;}
 box.claimed=true;if(box.car)box.car.tankerDelivered=true;survLoot=survLoot.filter(q=>q!==box);r.svLootBox=null;customSaveRuntime();
 const oldPlayer=player,source=r.id,oldFuel=r.fuel;
 closeCustomService();clearInput();matchMode='highway';rallyActive=false;pickups=[];obstacles=[];sportBall=null;trackNodes=[];particles=[];skids=[];looseParts=[];hitBadges=[];
 highway={seed:iaGameRand()*300,traffic:[],cones:[],heals:[],nextHeal:1,stations:[],detours:[],nextStation:1,nextDetour:0,wrecks:[],chunk:-1,serial:20,start:ROAD_START,maxX:ROAD_START,distance:0,best:0,oldBest:0,seconds:0,ended:false,hitCones:0,intro:{time:1,duration:0}};
 const h=highway;
 player=makePlayerHighwayTruck({truckX:ROAD_START,truckY:roadY(ROAD_START,2),side:1,number:2});player.color='#b6a891';player.vx=170;player.trailer.vx=170;player.spawnShield=0;player.trailer.spawnShield=0;player.spec={...player.spec,speed:111/SPEED_KMH,boost:111/SPEED_KMH};player.stats={...oldPlayer.stats};
 const chasers=[['focus',1,210],['caprice',3,310],['e30',2,410]].map(([key,lane,gap],i)=>{
  const keys=Object.keys(VEHICLES);const v=makeCar(200+i,ROAD_START-gap,roadY(ROAD_START-gap,lane),0,VEHICLES[key]?key:keys.find(k=>VEHICLES[k].bodyClass==='sedan')||keys[0]);
  v.color=['#a64037','#625b51','#332e38'][i];v.vx=205;v.spawnShield=0;return {car:v,phase:'chase',gun:i===2,aim:0,ramAt:clock+3+i*2};
 });
 cars=[player,...chasers.map(q=>q.car)];h.delivery={source,next:next.target,oldPlayer,oldFuel,box,chasers,hits:0,phase:'drive',tracers:[],sceneTime:0};r.hour=(r.hour+.02)%24;
 highwayGenerate(ROAD_START+2500);updateCamera(1,true);notify('ПЕРЕГОН ЦИСТЕРНЫ · 20 КМ');updateHUD();
}
function sv27DeliveryHUD(h){
 const d=h.delivery;$('countLabel').textContent='Путь';$('left').textContent=formatRoadDistance(Math.min(h.distance,SV27_DELIVERY_METERS));$('killLabel').textContent='Попадания';$('kills').textContent=d.hits+'/4';$('roundTimeStat').hidden=false;$('roundTime').textContent=formatMatchTime(h.seconds);$('damageStat').hidden=true;$('sportNotice').hidden=state!=='playing';
 const gun=d.chasers.find(q=>q.gun);$('sportNotice').textContent=d.phase==='cutscene'?'БРОДЯГИ · ПОМОЩЬ':gun?.aim>.05?'ПРИЦЕЛИВАЮТСЯ · '+Math.max(0,2-gun.aim).toFixed(1)+' с · МАНЕВРИРУЙ':'ЦИСТЕРНА · ОСТАЛОСЬ '+formatRoadDistance(Math.max(0,SV27_DELIVERY_METERS-h.distance));
}
function sv27DeliveryTick(dt){
 const h=highway,d=h.delivery,p=player;if(h.ended)return;d.tracers=d.tracers.filter(t=>(t.life-=dt)>0);h.seconds+=dt;
 if(d.phase==='cutscene'){sv27DeliveryScene(dt);return;}
 customRun.hour=(customRun.hour+dt/120)%24;
 const ctrl={...mergedInput(),boost:false};drive(p,ctrl,dt);const n=Math.hypot(p.vx,p.vy),cap=111/SPEED_KMH;if(n>cap){p.vx*=cap/n;p.vy*=cap/n;}updateHighwayTrailer(p,dt);engineSmoke(p,dt);tickVehicleExtras(p,dt);
 h.maxX=Math.max(h.maxX,p.x);h.distance=(h.maxX-h.start)*SPEED_KMH/3.6;highwayGenerate(h.maxX+2300);highwayGenerateHeals(h,h.maxX+3000);
 for(const t of h.traffic){t.cool=Math.max(0,t.cool-dt);if(t.alive)highwayTrafficStep(t,h,dt);else{t.vx*=Math.exp(-3*dt);t.vy*=Math.exp(-3*dt);t.x+=t.vx*dt;t.y+=t.vy*dt;}updateHighwayTrailer(t,dt);highwayTrafficContact(p,t);}
 for(const o of h.cones){if(o.hit)continue;for(const v of [p,p.trailer])if(v&&Math.abs(o.x-v.x)<v.spec.length*.5+9&&Math.abs(o.y-v.y)<v.spec.width*.5+8){o.hit=true;p.vx*=.96;h.hitCones++;spark(o.x,o.y,5,'#ffac50',65);if(p.cool<=0){damage(p,1.5,null,o);p.cool=.25;}break;}}
 for(const a of h.heals)if(!a.hit&&p.hp<p.maxHp-1&&Math.hypot(a.x-p.x,a.y-p.y)<40){a.hit=true;p.hp=Math.min(p.maxHp,p.hp+32);playPickup('repair');}
 highwayWorldContact(p,dt);
 for(let i=0;i<d.chasers.length;i++){
  const q=d.chasers[i],c=q.car;if(!c.alive){q.aim=0;c.vx*=Math.exp(-4*dt);c.vy*=Math.exp(-4*dt);c.x+=c.vx*dt;c.y+=c.vy*dt;continue;}
  const side=i===1?1:-1,along=p.x-c.x,close=along<165&&along>-120;
  let tx=p.x+(q.gun?8:i===0?50:-105),ty=p.y+side*(q.gun?58:70);
  if(!q.gun&&close&&clock>=q.ramAt){ty=p.y+side*9;tx=p.x+(i===0?65:-95);if(clock>=q.ramAt+1.25)q.ramAt=clock+3+iaGameRand()*3;}
  ty=clamp(ty,roadCenter(tx)-ROAD_HALF+25,roadCenter(tx)+ROAD_HALF-25);
  policeMotion(q,tx+Math.max(0,p.vx)*.35,ty,dt,(q.gun?145:151)/SPEED_KMH);
  for(const t of h.traffic)for(const v of [t,t.trailer])if(v&&Math.hypot(c.x-v.x,c.y-v.y)<(c.spec.length+v.spec.length)*.7)collide(c,v);
  collideHighwayPlayer(p,c);
  if(q.gun){
   const dist=Math.hypot(c.x-p.x,c.y-p.y),relY=Math.abs(c.vy-p.vy),sideGap=Math.abs(c.y-p.y),blocked=h.traffic.some(t=>[t,t.trailer].some(v=>v&&Math.hypot(v.x-(c.x+p.x)/2,v.y-(c.y+p.y)/2)<v.spec.width*.65));
   const aim=dist<155&&dist>35&&sideGap>24&&Math.abs(c.x-p.x)<105&&relY<38&&Math.abs(ctrl.steer||0)<.14&&!ctrl.handbrake&&!blocked;
   q.aim=aim?Math.min(2,q.aim+dt):0;
   if(q.aim>=2){q.aim=0;d.hits++;d.tracers.push({x:c.x,y:c.y,tx:p.x,ty:p.y,life:.17});survSound('pistol',c.x,c.y);spark(p.x,p.y,5,'#f0d4a0',55);notify('ПОПАДАНИЕ · '+d.hits+'/4');if(d.hits>=4){p.hp=0;p.alive=false;}}
  }
 }
 for(let i=0;i<d.chasers.length;i++)for(let j=i+1;j<d.chasers.length;j++)if(Math.hypot(d.chasers[i].car.x-d.chasers[j].car.x,d.chasers[i].car.y-d.chasers[j].car.y)<100)collide(d.chasers[i].car,d.chasers[j].car);
 h.traffic=h.traffic.filter(t=>t.x>h.maxX-2200&&t.x<h.maxX+3400);h.cones=h.cones.filter(o=>o.x>h.maxX-1600);h.heals=h.heals.filter(o=>!o.hit&&o.x>h.maxX-1600);
 if(!p.alive){h.ended=true;openMenu('results');$('heading').textContent='ПОТРАЧЕНО';$('eyebrow').textContent='ПЕРЕГОН ЦИСТЕРНЫ';$('descr').textContent='Пройдено '+formatRoadDistance(h.distance)+' из 20 км';$('note').textContent='Попадания: '+d.hits+'/4';$('play').textContent='РЕСТАРТ';return;}
 if(h.distance>=SV27_DELIVERY_METERS){d.phase='cutscene';d.sceneTime=0;d.gateX=p.x+160;d.gateY=roadCenter(d.gateX);d.allies=[0,1,2].map(i=>({x:d.gateX+85+i*95,y:roadCenter(d.gateX+85+i*95)+(i%2?1:-1)*(ROAD_HALF+20),a:i%2?-.3:.3,color:['#a5a68b','#7f9182','#b99f78'][i]}));clearInput();notify('БЛОКПОСТ БРОДЯГ');}
}
function sv27DeliveryScene(dt){
 const h=highway,d=h.delivery,p=player;d.sceneTime+=dt;const speed=235;p.x+=speed*dt;p.y=lerp(p.y,roadCenter(p.x),1-Math.exp(-dt*3));p.a=Math.atan(roadSlope(p.x));p.vx=speed;p.vy=speed*roadSlope(p.x);updateHighwayTrailer(p,dt);
 if(p.x>=d.gateX&&!d.gateBroken){d.gateBroken=true;spark(d.gateX,d.gateY,20,'#e2cda9',190);}
 for(const q of d.chasers){const c=q.car;if(!c.alive)continue;if(d.sceneTime<1.5)policeMotion(q,p.x-230,p.y+(q.gun?65:-65),dt,390);else{c.vx*=Math.exp(-dt*2.6);c.vy*=Math.exp(-dt*2.6);c.x+=c.vx*dt;if(c.x>d.gateX-200||d.sceneTime>2.4){if(clock>(q.sceneShot||0)){q.sceneShot=clock+.23;const a=d.allies[d.chasers.indexOf(q)];d.tracers.push({x:a.x,y:a.y,tx:c.x,ty:c.y,life:.16});survSound('rifle',a.x,a.y);spark(c.x,c.y,8,'#f4b36a',60);}if(d.sceneTime>3.25){c.alive=false;c.hp=0;smoke(c.x,c.y);}}}}
 if(d.sceneTime>=4.8)sv27DeliveryFinish();
}
function sv27PaintCar(g,x,y,a,color,key){const spec=VEHICLES[key]||Object.values(VEHICLES).find(v=>v.bodyClass==='sedan');g.save();g.translate(x,y);g.rotate(a);paintVehicle(g,spec,color);g.restore();}
function sv27DrawDelivery(g,h){
 const d=h.delivery;if(d.phase==='cutscene'){
  g.save();g.translate(d.gateX,d.gateY);g.fillStyle='#454b44';for(const y of [-ROAD_HALF,ROAD_HALF]){g.fillRect(-9,y-12,18,24);g.fillStyle='#d9b34f';g.fillRect(-4,y-8,8,16);}g.lineWidth=8;g.lineCap='butt';for(const side of [-1,1]){g.save();g.translate(0,side*ROAD_HALF);g.rotate(d.gateBroken?side*1.27:0);for(let i=0;i<10;i++){g.strokeStyle=i%2?'#efe8dc':'#bd4c40';g.beginPath();g.moveTo(0,-side*i*22);g.lineTo(0,-side*(i+1)*22);g.stroke();}g.restore();}g.restore();
  for(const v of d.allies)sv27PaintCar(g,v.x,v.y,v.a,v.color,'pickup');
 }
 g.save();g.strokeStyle='#ffe5a9';g.lineWidth=2;for(const t of d.tracers){g.globalAlpha=Math.min(1,t.life*9);g.beginPath();g.moveTo(t.x,t.y);g.lineTo(t.tx,t.ty);g.stroke();}g.restore();
}
function sv27DeliveryFinish(){
 const r=customRun,d=highway.delivery,box=d.box;player=d.oldPlayer;r.fuel=d.oldFuel;r.forecaster=true;let fuel=box.fuel||0,n=Math.min(fuel,Math.max(0,survCapacity(player)-r.fuel));r.fuel+=n;fuel-=n;
 for(const item of player.cargo)if(item?.id==='can'){n=Math.min(fuel,Math.max(0,20-(item.fuel||0)));item.fuel=(item.fuel||0)+n;fuel-=n;}
 for(const item of box.items.filter(Boolean)){const i=player.cargo.indexOf(null);if(i>=0)player.cargo[i]=item;}
 r.money=(r.money||0)+10;r.svLootBox=null;
 let m=svWorldRecord(d.next,d.source);if(!r.zoneCache?.[d.next]){m=sv27ServicesNearEntry(m,d.source);r.generated[d.next]=m;}
 matchMode='custom';highway=null;r.id=null;customLoadMap(d.next,d.source,false);
 customServiceObject=null;customServiceOpen=true;customService.hidden=false;state='custom-service';clearInput();gameAudioQuiet();csClear('Бродяги · сделка завершена');csText('Ты забрал всё, что нужно, остальное продал Бродягам, которые помогли отбиться, и получил от них 10.');csText('Твой автомобиль возвращён. Рядом гараж, магазин и заправка.');notify('ПЕРЕГОН ЗАВЕРШЁН · $10');
}
function sv27ServicesNearEntry(m,source){
 const d=mapDims(m),entry=m.objects.find(o=>o.type==='tunnel'&&o.target===source)||m.spawn,x=clamp(entry.x,160,d.w-630),y=clamp(entry.y+220,240,d.h-350);
 const sites=[['bigGarage','garage','Гараж',x+45,y+135],['building','shop','Магазин',x+270,y+135],['building','fuel','АЗС',x+465,y+135]];
 m.objects=m.objects.filter(o=>o.type==='tunnel'||!sites.some(a=>Math.hypot(o.x-a[3],o.y-a[4])<140));
 for(const [type,role,name,xx,yy] of sites)m.objects.push({id:uid(),type,role,name,x:xx,y:yy,rot:180});
 for(let j=Math.max(0,Math.floor((y-110)/MAP_CELL));j<Math.min(d.rows,Math.ceil((y+130)/MAP_CELL));j++)for(let i=Math.max(0,Math.floor((x-90)/MAP_CELL));i<Math.min(d.cols,Math.ceil((x+560)/MAP_CELL));i++)m.cells[j*d.cols+i]='asphalt';
 return m;
}
// Repair kits can be used manually as before or consumed automatically.
const sv27Repair=document.createElement('section');sv27Repair.id='sv27Repair';sv27Repair.hidden=true;sv27Repair.innerHTML='<div><h2>Авторемонт</h2><label><input id="sv27Auto" type="checkbox"> Использовать ремкомплект автоматически</label><label>При здоровье <strong id="sv27Percent">50%</strong><input id="sv27Threshold" type="range" min="10" max="90" step="5" value="50"></label><p>Расходуется один ремкомплект, восстанавливается до 32 HP.</p><button id="sv27RepairOK">Готово</button></div>';document.body.append(sv27Repair);
function sv27RepairIcon(b){const icon=document.createElement('span');icon.className='sv27-repair-arrow';icon.textContent='↪';icon.title='Настроить авторемонт';icon.setAttribute('role','button');icon.setAttribute('tabindex','0');icon.setAttribute('aria-label','Авторемонт');const open=e=>{e.stopPropagation();svPointer=null;$('sv27Auto').checked=settings.autoRepairEnabled??true;$('sv27Threshold').value=settings.autoRepairThreshold??50;$('sv27Percent').textContent=$('sv27Threshold').value+'%';sv27Repair.hidden=false;};icon.onclick=open;icon.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(e);}};icon.onpointerdown=e=>e.stopPropagation();b.append(icon);}
$('sv27Threshold').oninput=()=>{$('sv27Percent').textContent=$('sv27Threshold').value+'%';};
$('sv27RepairOK').onclick=()=>{settings.autoRepairEnabled=$('sv27Auto').checked;settings.autoRepairThreshold=Number($('sv27Threshold').value);persistSettings();sv27Repair.hidden=true;};
function sv27AutoRepair(){const r=customRun,p=player;if(settings.autoRepairEnabled===false||!p.alive||p.hp>(p.maxHp||100)*(settings.autoRepairThreshold??50)/100||clock<(r.autoRepairAt||0))return;const idx=p.cargo?.findIndex(i=>i?.id==='repairkit')??-1;if(idx<0)return;p.cargo[idx]=null;customRepair(32);r.autoRepairAt=clock+2;notify('АВТОРЕМОНТ +32 HP');}
// Unique territory history (including revisit edges).
function sv27Enter(m,saved,source){
 const r=customRun,h=r.history??={nodes:{},edges:[],completed:[]};h.nodes[m.id]={id:m.id,name:m.name};if(source&&source!==m.id&&h.nodes[source]){if(!h.edges.some(e=>e[0]===source&&e[1]===m.id||e[1]===source&&e[0]===m.id))h.edges.push([source,m.id]);if(!h.completed.includes(source))h.completed.push(source);}
 if(m.hostage&&!saved){const e=m.hostage,c=cars.find(v=>v.zoneId==='hostage-law');if(c){e.carId=c.id;c.storyParked=true;c.lightsOff=true;c.equipment.left=survItem('shotgun');c.equipment.window=survItem('pistol');for(const k of ['front','rear','sideL','sideR','right','roof','trunkWeapon','trunkFrame'])c.equipment[k]=null;c.cargo.fill(null);c.cargo[0]=survItem('shell');c.cargo[1]=survItem('pistolAmmo');survApplySpec(c);}}
 if(m.mystery?.phase==='waiting')notify('ПОСЁЛОК · ДОСТАВЬ ЗАЛОЖНИЦУ');
}
function sv27ActiveEvents(id){
 const r=customRun,m=r.zoneCache?.[id]||r.generated[id];if(!m||m.mystery?.phase==='done')return [];
 const list=id===r.id?cars:r.maps[id]?.cars||[],out=[];
 if(m.bossSpawn&&list.some(c=>c.bossTank&&c.alive))out.push('Танк');
 if(m.tankerEvent&&list.some(c=>c.tanker&&c.alive&&!c.tankerDelivered))out.push('Цистерна');
 if(m.hostage&&!['rescued','declined','done'].includes(m.hostage.state))out.push('Заложница');
 if(m.storyPeople?.some(p=>!p.dead&&!p.inCar))out.push('Чужая добыча');
 if(m.zones?.some(z=>z.fort)&&list.some(c=>c.zone?.fort&&c.alive))out.push('Крепость');
 if(r.hostage?.target===id)out.push('Доставка заложницы');
 return out;
}
function sv27OpenTree(){
 const r=customRun,h=r.history;if(!h)return;customServiceObject=null;customServiceOpen=true;customService.hidden=false;state='custom-service';clearInput();gameAudioQuiet();csClear('Дерево карт');
 const pane=document.createElement('div');pane.className='sv27-tree';$('csBody').append(pane);
 const visited=new Set();function node(id,container){if(visited.has(id)||!h.nodes[id])return;visited.add(id);const card=document.createElement('div');card.className='sv27-node'+(id===r.id?' current':'');const t=document.createElement('strong');t.textContent=h.nodes[id].name+(id===r.id?' · ТЫ ЗДЕСЬ':'');card.append(t);for(const tag of sv27ActiveEvents(id)){const label=document.createElement('small');label.textContent=tag;card.append(label);}container.append(card);const kids=h.edges.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]).filter(x=>!visited.has(x));if(kids.length){const branch=document.createElement('div');branch.className='sv27-branch';container.append(branch);for(const child of kids)node(child,branch);}}
 node(r.root,pane);for(const id of Object.keys(h.nodes))node(id,pane);csText('Отображаются посещённые территории и ещё активные события.');
}
function sv27Billboard(o){const a=(o.rot||0)*Math.PI/180;return {x:o.x+Math.cos(a+Math.PI/2)*64,y:o.y+Math.sin(a+Math.PI/2)*64};}
// Hostage event: a fixed house, one unarmored LAW guard, escort objective.
function sv27HostagePrepare(m){
 const d=mapDims(m),houses=m.objects.filter(o=>/^house|^flat/.test(o.type)&&Math.hypot(o.x-m.spawn.x,o.y-m.spawn.y)>(m.id===SURV_CITY?50*SV32_M:250));if(!houses.length)return false;
 for(const house of houses.sort(()=>iaGameRand()-.5)){
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const dist=(MAP_OBJECTS[house.type]?.[1]||42)+55,x=house.x+Math.cos(a)*dist,y=house.y+Math.sin(a)*dist;
   if(x<100||y<100||x>d.w-100||y>d.h-100||m.id===SURV_CITY&&Math.hypot(x-m.spawn.x,y-m.spawn.y)<50*SV32_M||m.objects.some(o=>o!==house&&Math.hypot(o.x-x,o.y-y)<(MAP_OBJECTS[o.type]?.[1]||20)+38)||m.zones.some(z=>Math.hypot(x-z.x-z.w/2,y-z.y-z.h/2)<200))continue;
   m.hostage={houseId:house.id,x:house.x,y:house.y,carX:x,carY:y,state:'waiting'};m.plot='Заложница';m.zones.push({id:'hostage-law',faction:'law',x:x-15,y:y-15,w:30,h:30,count:1,strength:1,vision:500,home:{x,y}});return true;
  }
 }return false;
}
function sv27HelpVoice(){try{if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance('Помогите!');u.lang='ru-RU';u.pitch=1.3;u.rate=1.12;u.volume=.65;speechSynthesis.speak(u);}}catch{}}
function sv27Tick(dt){
 const r=customRun,m=r.map,p=player;sv27AutoRepair();const e=m.hostage;if(e){const c=cars.find(v=>v.id===e.carId),dist=Math.hypot(p.x-e.x,p.y-e.y);
  if(e.state==='waiting'&&dist<300){if(!e.cried){e.cried=true;notify('ИЗ ДОМА: «ПОМОГИТЕ!»');sv27HelpVoice();}if(dist<175){e.state='running';e.person={x:e.x,y:e.y};notify('ЛАВ · ОХРАННИК ВЫБЕГАЕТ');}}
  if(e.state==='running'&&c?.alive){const a=Math.atan2(c.y-e.person.y,c.x-e.person.x);e.person.x+=Math.cos(a)*75*dt;e.person.y+=Math.sin(a)*75*dt;if(Math.hypot(c.x-e.person.x,c.y-e.person.y)<12){e.state='battle';c.storyParked=false;c.alert=true;c.factionTarget=p;c.lightsOff=false;c.seenAt=clock;c.lastKnown={x:p.x,y:p.y};}}
  if(['waiting','running','battle'].includes(e.state)&&c&&!c.alive){e.state='choice';notify('ЗАЛОЖНИЦА · ПОДЪЕДЬ К ДОМУ');}
 }
 if(m.mystery?.phase==='waiting'&&Math.hypot(p.x-m.mystery.x,p.y-m.mystery.y)<180){m.mystery.phase='running';m.mystery.t=0;clearInput();p.vx=p.vy=0;notify('ПОСЁЛОК');}
}
function sv27HostageChoice(){
 const r=customRun,e=r.map.hostage;if(!e||e.state!=='choice')return;
 customServiceObject=null;customServiceOpen=true;customService.hidden=false;state='custom-service';player.vx=player.vy=0;clearInput();gameAudioQuiet();csClear('Заложница');csText('Девушка просит отвезти её в свой посёлок на следующей территории.');
 csButton('Спасти',()=>{const next=r.map.objects.find(o=>o.type==='tunnel'&&o.target?.startsWith('sv-gen-')&&!r.history.nodes[o.target]);if(!next){csText('Нет доступного тоннеля в посёлок.');return;}e.state='rescued';r.hostage={state:'escort',from:r.id,target:next.target};closeCustomService();notify('ДОВЕЗИ ЗАЛОЖНИЦУ · ТОННЕЛЬ МИГАЕТ НА КАРТЕ');});
 csButton('Нет нужды, продолжить путь',()=>{e.state='declined';closeCustomService();});
}
function sv27MysteryPrepare(m){
 m=meClone(m);m.zones=[];delete m.bossSpawn;delete m.storyPeople;delete m.hostage;delete m.tankerEvent;delete m.plot;
 const d=mapDims(m),x=clamp(m.spawn.x+210,250,d.w-250),y=clamp(m.spawn.y+420,240,d.h-240);
 m.objects=m.objects.filter(o=>o.type==='tunnel'||Math.hypot(o.x-x,o.y-y)>180);for(let j=Math.max(0,Math.floor((y-160)/MAP_CELL));j<Math.min(d.rows,Math.ceil((y+160)/MAP_CELL));j++)for(let i=Math.max(0,Math.floor((x-160)/MAP_CELL));i<Math.min(d.cols,Math.ceil((x+160)/MAP_CELL));i++)m.cells[j*d.cols+i]='asphalt';
 m.mystery={x,y,phase:'waiting',t:0};return m;
}
function sv27SceneTick(dt){
 const r=customRun,m=r.map,s=m.mystery;if(s?.phase!=='running')return false;s.t+=dt;player.vx=player.vy=0;clearInput();
 if(s.t>=1.5&&!s.landed){s.landed=true;survSound('rocket',s.x,s.y);}
 if(s.t>=2.35&&!s.lightning){s.lightning=true;r.thunder=.42;survSound('lightning',s.x,s.y);svThunder();shake=6;}
 if(s.t>=3.4&&!s.cleared){s.cleared=true;cars=[player];survShots=[];survFx=[];r.hostage=null;r.mysteryResolved=true;}
 if(s.t>=5.6){s.phase='done';r.cool=2;notify('…');}return true;
}
function sv27Person(g,x,y,color='#857c6d'){g.fillStyle=color;g.beginPath();g.ellipse(x,y,3.6,6,0,0,TAU);g.fill();g.fillStyle='#c7aa8c';g.beginPath();g.arc(x,y-5,2.8,0,TAU);g.fill();}
function sv27DrawWorld(g){
 const r=customRun,m=r.map,e=m.hostage;
 if(r.history?.completed.length>=3)for(const o of m.objects.filter(o=>o.type==='tunnel')){const b=sv27Billboard(o);g.save();g.translate(b.x,b.y);g.fillStyle='#272c29';g.fillRect(-22,-13,44,26);g.fillStyle='#98a9a2';g.fillRect(-19,-10,38,20);g.strokeStyle='#527b72';g.lineWidth=2;g.beginPath();g.moveTo(-14,6);g.lineTo(-7,-5);g.lineTo(2,2);g.lineTo(14,-6);g.stroke();g.restore();}
 if(e?.state==='running'&&e.person)sv27Person(g,e.person.x,e.person.y,'#4a607c');
 const s=m.mystery;if(!s)return;
 for(const dx of [-58,58]){const x=s.x+dx,y=s.y;const key=Object.keys(VEHICLES).find(k=>VEHICLES[k].bodyClass==='van');sv27PaintCar(g,x,y,-Math.PI/2,'#b6c3cf',key);
  if(s.cleared||s.phase==='done'){g.fillStyle='#222c31';g.fillRect(x-13,y+18,26,11);g.fillStyle='#b5c2c8';g.fillRect(x-24,y+20,11,18);g.fillRect(x+13,y+20,11,18);g.strokeStyle='#763d3f';g.lineWidth=3;g.beginPath();g.moveTo(x-7,y+22);g.lineTo(x+5,y+28);g.lineTo(x+9,y+17);g.stroke();}
  else for(let i=0;i<4;i++)sv27Person(g,x-9+(i%2)*18,y+35+Math.floor(i/2)*18,i===0?'#51677d':'#ad9c7e');
 }
 if(s.phase==='running'&&s.t>.5&&!s.cleared){const f=clamp((s.t-.5)/1,0,1),rx=s.x-650*(1-f),ry=s.y-420*(1-f);g.save();g.translate(rx,ry);g.rotate(.5);g.fillStyle='#909c9f';g.fillRect(-12,-3,24,6);g.fillStyle='#dfe6db';g.beginPath();g.moveTo(12,-3);g.lineTo(20,0);g.lineTo(12,3);g.fill();g.restore();if(s.t>=2.2){g.save();g.strokeStyle='#9ddcff';g.shadowColor='#c0e7ff';g.shadowBlur=14;g.lineWidth=3;for(let j=0;j<12;j++){const a=j*TAU/12+Math.sin(s.t*22+j)*.25;g.beginPath();g.moveTo(s.x,s.y);for(let q=1;q<=5;q++){const l=q*33;g.lineTo(s.x+Math.cos(a)*l+Math.sin(q*8+j+s.t*30)*12,s.y+Math.sin(a)*l+Math.cos(q*7-j+s.t*23)*10);}g.stroke();}g.restore();}}
}
const sv27Pins=document.createElement('div');sv27Pins.id='sv27Pins';sv27Pins.innerHTML='<button id="sv27MapPin" hidden title="Дерево карт" aria-label="Дерево карт">▤</button><button id="sv27HostagePin" hidden title="Заложница" aria-label="Заложница">!</button>';document.body.append(sv27Pins);
$('sv27MapPin').onclick=sv27OpenTree;$('sv27HostagePin').onclick=sv27HostageChoice;
const sv27Fade=document.createElement('div');sv27Fade.id='sv27Fade';document.body.append(sv27Fade);
function sv27Pin(id,pos){const b=$(id);if(!pos){b.hidden=true;return;}const dx=pos.x-view.cx,dy=pos.y-view.cy,c=Math.cos(view.rotation),s=Math.sin(view.rotation),x=view.w/2+(dx*c-dy*s)*view.s,y=view.h/2+(dx*s+dy*c)*view.s-21;b.hidden=x<14||x>view.w-14||y<14||y>view.h-14;b.style.left=x+'px';b.style.top=y+'px';}
function sv27HUD(){
 const r=customRun,active=state==='playing'&&matchMode==='custom'&&r?.survival,delivery=!!(highway?.delivery&&matchMode==='highway');document.body.classList.toggle('delivery-mode',delivery);if(!customServiceOpen)sv27Repair.hidden=true;
 let board=null,house=null;if(active){if(r.history?.completed.length>=3){const o=r.map.objects.filter(o=>o.type==='tunnel').sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];if(o&&Math.hypot(o.x-player.x,o.y-player.y)<190)board=sv27Billboard(o);}
  const e=r.map.hostage;if(e?.state==='choice'&&Math.hypot(e.x-player.x,e.y-player.y)<165)house=e;
 }sv27Pin('sv27MapPin',board);sv27Pin('sv27HostagePin',house);
 const scene=active?r.map.mystery:null;const t=scene?.phase==='running'?scene.t:0;sv27Fade.style.opacity=t>=2.5&&t<=5.1?String(Math.min(1,(t-2.5)/.65,(5.1-t)/.9)):'0';
}
function sv27Minimap(g,s,ox,oy){
 const r=customRun,m=r.map;if(r.hostage?.state==='escort'&&r.hostage.from===r.id){const o=m.objects.find(o=>o.type==='tunnel'&&o.target===r.hostage.target);if(o){g.fillStyle=Math.floor(clock*3)%2?'#ffffc3':'#e8a83e';g.beginPath();g.arc(ox+o.x*s,oy+o.y*s,5.5,0,TAU);g.fill();}}
 if(r.hostage?.target===r.id&&m.mystery?.phase==='waiting'){g.fillStyle='#f5d46c';g.beginPath();g.arc(ox+m.mystery.x*s,oy+m.mystery.y*s,5,0,TAU);g.fill();}
 if(m.hostage?.state==='choice'){g.fillStyle='#f5d46c';g.fillRect(ox+m.hostage.x*s-3,oy+m.hostage.y*s-3,6,6);}
 if(r.history?.completed.length>=3)for(const o of m.objects.filter(o=>o.type==='tunnel'&&svExplored(o.x,o.y))){const b=sv27Billboard(o);g.strokeStyle='#b1e8d3';g.strokeRect(ox+b.x*s-3,oy+b.y*s-3,6,6);}
}
