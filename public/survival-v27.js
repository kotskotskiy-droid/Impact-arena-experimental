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
 cars=[player,...chasers.map(q=>q.car)];h.delivery={source,next:next.target,oldPlayer,oldFuel,box,chasers,hits:0,phase:'drive',tracers:[],sceneTime:0};svAdvanceHour(r,.02);
 highwayGenerate(ROAD_START+2500);updateCamera(1,true);notify('ПЕРЕГОН ЦИСТЕРНЫ · 20 КМ');updateHUD();
}
function sv27DeliveryHUD(h){
 const d=h.delivery;$('countLabel').textContent='Путь';$('left').textContent=formatRoadDistance(Math.min(h.distance,SV27_DELIVERY_METERS));$('killLabel').textContent='Попадания';$('kills').textContent=d.hits+'/4';$('roundTimeStat').hidden=false;$('roundTime').textContent=formatMatchTime(h.seconds);$('damageStat').hidden=true;$('sportNotice').hidden=state!=='playing';
 const gun=d.chasers.find(q=>q.gun);$('sportNotice').textContent=d.phase==='cutscene'?'БРОДЯГИ · ПОМОЩЬ':gun?.aim>.05?'ПРИЦЕЛИВАЮТСЯ · '+Math.max(0,2-gun.aim).toFixed(1)+' с · МАНЕВРИРУЙ':'ЦИСТЕРНА · ОСТАЛОСЬ '+formatRoadDistance(Math.max(0,SV27_DELIVERY_METERS-h.distance));
}
function sv27DeliveryTick(dt){
 const h=highway,d=h.delivery,p=player;if(h.ended)return;d.tracers=d.tracers.filter(t=>(t.life-=dt)>0);h.seconds+=dt;
 if(d.phase==='cutscene'){sv27DeliveryScene(dt);return;}
 svAdvanceHour(customRun,dt/120);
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
function sv27AutoRepair(){const r=customRun,p=player;if(r.heroOffer||settings.autoRepairEnabled===false||!p.alive||p.hp>(p.maxHp||100)*(settings.autoRepairThreshold??50)/100||clock<(r.autoRepairAt||0))return;const idx=p.cargo?.findIndex(i=>i?.id==='repairkit')??-1;if(idx<0)return;p.cargo[idx]=null;customRepair(svHeroRepair());r.autoRepairAt=clock+2;notify('АВТОРЕМОНТ +'+svHeroRepair()+' HP');}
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
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const dist=(MAP_OBJECTS[house.type]?.[1]||42)*2+55,x=house.x+Math.cos(a)*dist,y=house.y+Math.sin(a)*dist;
   if(x<100||y<100||x>d.w-100||y>d.h-100||m.id===SURV_CITY&&Math.hypot(x-m.spawn.x,y-m.spawn.y)<50*SV32_M||m.objects.some(o=>o!==house&&Math.hypot(o.x-x,o.y-y)<(MAP_OBJECTS[o.type]?.[1]||20)+38)||m.zones.some(z=>Math.hypot(x-z.x-z.w/2,y-z.y-z.h/2)<200))continue;
   house.role='police';house.name='Полицейский участок';m.hostage={houseId:house.id,x:house.x,y:house.y,carX:x,carY:y,state:'waiting'};m.plot='Заложница';m.zones.push({id:'hostage-law',faction:'law',x:x-15,y:y-15,w:30,h:30,count:1,strength:1,vision:500,home:{x,y}});return true;
  }
 }return false;
}
function sv27HelpVoice(){try{if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance('Помогите!');u.lang='ru-RU';u.pitch=1.3;u.rate=1.12;u.volume=.65*settings.effectsVolume/100;speechSynthesis.speak(u);}}catch{}}
function sv27Tick(dt){
 const r=customRun,m=r.map,p=player;sv27AutoRepair();const e=m.hostage;if(e){const c=cars.find(v=>v.id===e.carId),dist=Math.hypot(p.x-e.x,p.y-e.y);
  if(e.state==='waiting'&&dist<300){if(!e.cried){e.cried=true;notify('ИЗ ДОМА: «ПОМОГИТЕ!»');sv27HelpVoice();}if(dist<175){e.state='running';e.person={x:e.x,y:e.y,car:e.carId,hp:14,dead:false,inCar:false};notify('ЛАВ · ОХРАННИК ВЫБЕГАЕТ');}}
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
 const d=mapDims(m),houses=m.objects.filter(o=>/^(house|flat)/.test(o.type)),portals=m.objects.filter(o=>o.type==='tunnel'),roads=m.roads||[];let best=null,score=-Infinity;
 // Select a real settlement street, not coordinates relative to the entrance.
 for(const road of roads){if(road.type!=='asphalt'||road.access||road.parking||road.width<90)continue;for(let i=1;i<road.p.length;i++){const a=road.p[i-1],b=road.p[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<130)continue;for(const t of [.22,.5,.78]){const x=a.x+dx*t,y=a.y+dy*t;if(x<270||x>d.w-270||y<270||y>d.h-270||portals.some(p=>Math.hypot(p.x-x,p.y-y)<650))continue;let near=0;for(const h of houses){const dd=Math.hypot(x-h.x,y-h.y);if(dd<650)near+=1-dd/850;}const s=near*100+Math.min(900,Math.hypot(x-m.spawn.x,y-m.spawn.y))*.015;if(s>score){score=s;best={x,y,a:Math.atan2(dy,dx)};}}}}
 if(!best){const h=houses.filter(h=>portals.every(p=>Math.hypot(p.x-h.x,p.y-h.y)>600))[0];best={x:clamp(h?.x??d.w*.5,280,d.w-280),y:clamp((h?.y??d.h*.5)+210,280,d.h-280),a:0};}
 const {x,y,a}=best,co=Math.cos(a),si=Math.sin(a),at=(f,l)=>({x:x+f*co-l*si,y:y+f*si+l*co});
 m.objects=m.objects.filter(o=>o.type==='tunnel'||Math.hypot(o.x-x,o.y-y)>sv711ObjectRadius(o)+145);
 if(m.v34Vector){v34Road(m,[at(-95,0),at(95,0)],220,'asphalt');m.roads.at(-1).parking=true;v34Raster(m);}
 else for(let j=Math.max(0,Math.floor((y-160)/MAP_CELL));j<Math.min(d.rows,Math.ceil((y+160)/MAP_CELL));j++)for(let i=Math.max(0,Math.floor((x-160)/MAP_CELL));i<Math.min(d.cols,Math.ceil((x+160)/MAP_CELL));i++)m.cells[j*d.cols+i]='asphalt';
 const vans=[-65,65].map(l=>({...at(-30,l),a:a+Math.PI})),people=[];for(const l of [-65,65])for(let i=0;i<4;i++)people.push({...at(55+Math.floor(i/2)*25,l+(i%2?13:-13)),color:i===0?'#385a82':'#c2a981'});
 m.mystery={x,y,a,vans,people,impact:at(117,0),phase:'waiting',t:0};return m;
}
function sv27SceneTick(dt){
 const r=customRun,m=r.map,s=m.mystery;if(s?.phase!=='running')return false;s.t+=dt;player.vx=player.vy=0;clearInput();r.thunder=Math.max(0,(r.thunder||0)-dt);if(s.t>=.18&&!s.spoke){s.spoke=true;sv714Say('Быстрее, включайте…',1700);}
 if(s.t>=1.5&&!s.landed){sv716LandRocket(r,m,s);s.landed=true;survSound('rocket',s.impact.x,s.impact.y);}
 if(s.t>=2.35&&!s.lightning){s.lightning=true;r.thunder=.42;survSound('lightning',s.x,s.y);svThunder();shake=6;}
 if(s.t>=2.48&&!s.flash){s.flash=true;s.flashUntil=s.t+.18;}if(s.t>=3.05&&!s.cleared){s.cleared=true;cars=[player,...cars.filter(c=>c.sv714Stock)];survShots=[];survFx=[];r.hostage=null;r.mysteryResolved=true;r.sv714Law={state:'pending',at:clock+7};}
 if(s.t>=5.6){s.phase='done';r.cool=2;r.thunder=0;notify('…');}return true;
}
function sv27Person(g,x,y,color='#857c6d'){g.save();g.translate(x,y);g.fillStyle='#1b2125a0';g.beginPath();g.ellipse(2,3,6,10,0,0,TAU);g.fill();g.fillStyle=color;g.strokeStyle='#222b30';g.lineWidth=1.2;g.beginPath();g.roundRect(-5,-5,10,12,3);g.fill();g.stroke();g.fillStyle='#dabda1';g.beginPath();g.arc(0,-7,4,0,TAU);g.fill();g.stroke();g.restore();}
function sv712RedTrace(g,p,i){g.save();g.translate(p.x,p.y);g.fillStyle='#751e25b8';g.beginPath();g.ellipse(0,0,10+(i%3)*3,8+(i%2)*4,i*.7,0,TAU);g.fill();for(let n=0;n<7;n++){const a=n*2.399+i*1.4,r=8+(n%4)*5;g.fillStyle=n%2?'#922b30b0':'#6b2026a0';g.beginPath();g.ellipse(Math.cos(a)*r,Math.sin(a)*r,2+(n%3),1+(n%2),a,0,TAU);g.fill();}g.restore();}
function sv27DrawWorld(g){
 const r=customRun,m=r.map,e=m.hostage;
 if(r.history?.completed.length>=3)for(const o of m.objects.filter(o=>o.type==='tunnel')){const b=sv27Billboard(o);g.save();g.translate(b.x,b.y);g.fillStyle='#272c29';g.fillRect(-22,-13,44,26);g.fillStyle='#98a9a2';g.fillRect(-19,-10,38,20);g.strokeStyle='#527b72';g.lineWidth=2;g.beginPath();g.moveTo(-14,6);g.lineTo(-7,-5);g.lineTo(2,2);g.lineTo(14,-6);g.stroke();g.restore();}
 if(e?.state==='running'&&e.person)sv27Person(g,e.person.x,e.person.y,'#4a607c');
 const s=m.mystery;if(!s||Math.hypot(s.x-view.cx,s.y-view.cy)>Math.hypot(view.w,view.h)/view.s+250)return;
 const key=Object.keys(VEHICLES).find(k=>VEHICLES[k].bodyClass==='van');for(const v of s.vans||[])sv27PaintCar(g,v.x,v.y,v.a,'#b6c3cf',key);
 const cleared=s.cleared||s.phase==='done';if(!cleared)for(const p of s.people||[])sv27Person(g,p.x,p.y,p.color);
 if(s.phase==='running'&&s.t>.5&&!s.landed){const f=clamp((s.t-.5),0,1),p=s.impact||s,rx=p.x-650*(1-f),ry=p.y-420*(1-f);g.save();g.translate(rx,ry);g.rotate(.574);g.fillStyle='#f5a452';g.beginPath();g.moveTo(-13,-4);g.lineTo(-28,0);g.lineTo(-13,4);g.closePath();g.fill();g.fillStyle='#a5afb2';g.fillRect(-13,-4,26,8);g.fillStyle='#dfe6db';g.beginPath();g.moveTo(13,-4);g.lineTo(21,0);g.lineTo(13,4);g.fill();g.restore();}
 if(s.phase==='running'||s.landed){
 if(s.t>=2.35&&s.t<3.05&&!cleared){const age=clamp((s.t-2.2)/.85,0,1);g.save();g.strokeStyle='#a5dfff';g.lineWidth=3;g.globalAlpha=1-age*.45;g.beginPath();for(let j=0;j<12;j++){const a=j*TAU/12+Math.sin(s.t*22+j)*.25;const p=s.impact||s;g.moveTo(p.x,p.y);for(let q=1;q<=5;q++){const l=q*38;g.lineTo(p.x+Math.cos(a)*l+Math.sin(q*8+j+s.t*30)*12,p.y+Math.sin(a)*l+Math.cos(q*7-j+s.t*23)*10);}}g.stroke();g.strokeStyle='#edfaff';g.lineWidth=1;g.stroke();g.restore();}}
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
 const scene=active?r.map.mystery:null;const t=scene?.phase==='running'?scene.t:0;sv27Fade.style.background='#e1f5ff';sv27Fade.style.opacity=t>=2.35&&t<=3.15?String(Math.max(0,.8*(1-(t-2.35)/.8))):'0';
}
function sv27Minimap(g,s,ox,oy){
 const r=customRun,m=r.map;if(r.hostage?.state==='escort'&&r.hostage.from===r.id){const o=m.objects.find(o=>o.type==='tunnel'&&o.target===r.hostage.target);if(o){g.fillStyle=Math.floor(clock*3)%2?'#ffffc3':'#e8a83e';g.beginPath();g.arc(ox+o.x*s,oy+o.y*s,5.5,0,TAU);g.fill();}}
 if(r.hostage?.target===r.id&&m.mystery?.phase==='waiting'){g.fillStyle='#f5d46c';g.beginPath();g.arc(ox+m.mystery.x*s,oy+m.mystery.y*s,5,0,TAU);g.fill();}
 if(m.hostage?.state==='choice'){g.fillStyle='#f5d46c';g.fillRect(ox+m.hostage.x*s-3,oy+m.hostage.y*s-3,6,6);}
 if(r.history?.completed.length>=3)for(const o of m.objects.filter(o=>o.type==='tunnel'&&svExplored(o.x,o.y))){const b=sv27Billboard(o);g.strokeStyle='#b1e8d3';g.strokeRect(ox+b.x*s-3,oy+b.y*s-3,6,6);}
}
function sv714Say(line,time=2500){notify(line,time);try{if(settings.soundEnabled&&'speechSynthesis'in window){const u=new SpeechSynthesisUtterance(line);u.lang='ru-RU';u.rate=.95;u.volume=settings.effectsVolume/100;speechSynthesis.speak(u);}}catch{}}
function sv714LawTick(r){
 const e=r.sv714Law;if(!e||e.state==='done')return;
 if(e.state==='pending'&&clock>=e.at&&!r.map.v34Highway&&!r.map.sv32Hunt){
  const a=svRand(0,TAU),p=v33FindSpawn(player.x+Math.cos(a)*650,player.y+Math.sin(a)*650,VEHICLES.sedan,330);if(!p){e.at=clock+3;return;}
  const c=makeCar(714,p.x,p.y,Math.atan2(player.y-p.y,player.x-p.x),'sedan');survEquip(c,true);svFactionEquip(c,'law',{home:p});c.sv714Law=true;c.ai.homeX=p.x;c.ai.homeY=p.y;c.alert=false;c.factionTarget=null;cars.push(c);e.state='hunting';e.car=c;e.map=r.id;notify('ЛАВ · ТЕБЯ ИЩУТ');
 }
 if(e.state==='hunting'&&e.car&&!e.car.alive){e.state='dialogue';e.step=0;e.at=clock+.7;}
 if(e.state==='dialogue'&&clock>=e.at){const lines=['Лав: Ты не понял…','Ты: Что не понял? Что случилось с теми людьми?','Лав: Она и была оружием, её нельзя было…'];sv714Say(lines[e.step],e.step===1?4000:3000);e.at=clock+(e.step===1?4.2:3.3);if(++e.step===lines.length)e.state='done';}
}
function sv714LawEnter(r){
 const e=r.sv714Law;if(e?.state!=='hunting'||!e.car?.alive||e.map===r.id||r.map.v34Highway||r.map.sv32Hunt)return;
 const p=v33FindSpawn(player.x+500,player.y+300,e.car.spec,330);if(!p)return;
 const old=r.maps[e.map];if(old)old.cars=old.cars.filter(c=>c!==e.car);Object.assign(e.car,{x:p.x,y:p.y,vx:0,vy:0,alert:false,factionTarget:null,seenAt:-999,sv32Gone:false,svFearTunnelId:null,sv32Scared:false});e.car.ai.homeX=p.x;e.car.ai.homeY=p.y;e.car.factionHome=p;delete e.car.v33Nav;cars.push(e.car);e.map=r.id;
}

// Used-car dealer: unique ordinary maps advance the trade timeline.
function sv714TradePrepare(r,m){
 if(m.id===SURV_RANGE||m.highwayRoute||m.v34Highway||m.sv32Hunt||!m.v34Vector)return;
 r.sv714Visits??={};if(r.sv714Visits[m.id])return;
 m.sv714Visit=r.sv714Visits[m.id]=r.sv714VisitNo=(r.sv714VisitNo||0)+1;
 if(m.sv714Visit%10!==0)return;
 const d=mapDims(m);let best=null;
 for(const clearance of [250,175,110]){if(best)break;for(const road of m.roads){if(road.type!=='asphalt'||road.driveway||road.owner)continue;for(let j=1;j<road.p.length;j++){
  const u=road.p[j-1],v=road.p[j],len=Math.hypot(v.x-u.x,v.y-u.y);if(len<200)continue;
  const dx=(v.x-u.x)/len,dy=(v.y-u.y)/len;
  for(let t=0.08;t<.96;t+=.06)for(const side of [-1,1]){
   const q={x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t},nx=dy*side,ny=-dx*side,x=q.x+nx*(road.width/2+380),y=q.y+ny*(road.width/2+380);
   if(x<380||y<380||x>d.w-380||y>d.h-380||v34RoadDist(m,x,y)<200)continue;
   const a=Math.atan2(-nx,ny)+Math.PI; // local +y faces the road
   const f={x:x-nx*210,y:y-ny*210};
   if(m.objects.some(o=>(mapBuilding(o.type)||o.type==='tunnel')&&(Math.hypot(o.x-x,o.y-y)<sv711ObjectRadius(o)+clearance||Math.hypot(o.x-f.x,o.y-f.y)<sv711ObjectRadius(o)+Math.max(135,clearance-75))))continue;
   const clutter=m.objects.filter(o=>Math.hypot(o.x-x,o.y-y)<310||Math.hypot(o.x-f.x,o.y-f.y)<230).length;
   if(!best||clutter<best.clutter)best={x,y,a,q,f,clutter};
  }
 }}}
 if(!best)return;const {x,y,a,q,f}=best,rot=(a*180/Math.PI+360)%360,local=(lx,ly)=>({x:x+Math.cos(a)*lx-Math.sin(a)*ly,y:y+Math.sin(a)*lx+Math.cos(a)*ly});
 const o={id:'sv714-dealer-'+m.id,type:'bigGarage',role:'dealer',name:'Торговец подержанными машинами',x,y,rot,sv714Slots:[-112,0,112].map(lx=>({...local(lx,220),a:a+Math.PI/2}))};
 m.objects=m.objects.filter(v=>mapBuilding(v.type)||v.type==='tunnel'||(Math.hypot(v.x-x,v.y-y)>245+sv711ObjectRadius(v)&&Math.hypot(v.x-f.x,v.y-f.y)>210+sv711ObjectRadius(v)));
 m.objects.push(o);m.sv714Dealer=o;v34Road(m,[q,local(0,125)],150,'asphalt');m.roads.at(-1).owner=o.id;
 v34Road(m,[local(-126,220),local(126,220)],176,'asphalt');m.roads.at(-1).owner=o.id;m.roads.at(-1).parking=true;
 v34Raster(m);
}
function sv714TradeEnter(r,m,saved){
 if(!saved&&m.sv714Dealer){const o=m.sv714Dealer,keys=Object.keys(VEHICLES).filter(k=>VEHICLES[k].bodyClass!=='special');o.sv714Slots.forEach((p,i)=>{
  const f=svPick([null,null,'law','scav','snp','wander']),key=f?svFactionKey(f,keys,{home:p},i):svPick(keys);
  const c=makeCar(760+i,p.x,p.y,p.a,key||svPick(keys));c.color=svPick(palette);survEquip(c,true);
  if(f)svFactionEquip(c,f,{home:p},i);c.sv714Livery=c.faction??'none';c.faction=null;c.sv714Stock=o.id;c.storyParked=true;c.lightsOff=true;c.hp=Math.min(c.hp,svInt(65,100));c.sv32TireWear=svInt(65,100);c.sv714Fuel=survCapacity(c)*svRand(.35,.85);cars.push(c);
 });}
 if(saved||!m.sv714Visit)return;
 for(const e of r.sv714Trades||[]){
  if(e.state==='pending'&&m.sv714Visit>=e.due){
   const c=e.car,p=v33FindSpawn(player.x+500,player.y+300,c.spec,330);
   if(!p)continue;Object.assign(c,{id:800+e.serial,x:p.x,y:p.y,a:Math.atan2(player.y-p.y,player.x-p.x),vx:0,vy:0,alive:true,alert:false,faction:'scav',factionTarget:null,factionHome:p,sv714Former:e.serial,storyParked:false,lightsOff:false,lootDropped:false,sv32Gone:false,spawnShield:0});c.ai.homeX=p.x;c.ai.homeY=p.y;delete c.v33Nav;cars.push(c);e.state='roaming';e.map=m.id;e.wreckDue=m.sv714Visit+3;
  }else if(e.state==='roaming'&&m.sv714Visit>=e.wreckDue){
   if(!e.car.alive){e.state='done';continue;}const fuel=m.objects.find(o=>o.role==='fuel');if(!fuel)continue;
   const c=e.car,b=sv25Shape(fuel),a=(fuel.rot||0)*Math.PI/180,p=v33FindSpawn(fuel.x+Math.cos(a)*(b.w+140),fuel.y+Math.sin(a)*(b.w+140),c.spec,100);
   if(!p)continue;const old=r.maps[e.map];if(old)old.cars=old.cars.filter(v=>v!==c);Object.assign(c,{x:p.x,y:p.y,a,vx:0,vy:0,alive:false,hp:0,faction:null,lootDropped:true,sv714NoLoot:true,sv714Former:null,sv713FireUntil:0,lightsOff:true});cars.push(c);e.state='wreck';
  }
 }
}
function sv714TradeTick(r){for(const e of r.sv714Trades||[])if(e.state==='roaming'&&!e.car.alive)e.state='done';}
function sv714TradeMenu(o){
 csClear(o.name);csText('Обмен — $5. Деньги остаются у тебя, за вычетом $5. Оснащение и всё содержимое багажника остаются на каждой машине: ты отдаёшь свою машину со всем, что в ней есть, и получаешь выбранную со всем её содержимым.');
 const stock=cars.filter(c=>c.sv714Stock===o.id);if(!stock.length)csText('Машины распроданы.');
 for(const c of stock){const name=c.spec.model||c.spec.name||'Автомобиль';const parts=Object.entries(c.equipment).filter(([k,v])=>v&&!['tank','suspension','battery'].includes(k)).map(([k,v])=>survDef(v)?.name||v.id).join(', ');
  csText(name+' · кузов '+Math.ceil(c.hp)+'% · багаж '+c.cargo.filter(Boolean).length+'/'+c.cargo.length+' · '+(parts||'стандартное оснащение'));
  csButton('Обменять · '+name,()=>{csClear('Подтвердить обмен');csText('Ты отдаёшь нынешнюю машину вместе с установленным оснащением и всем багажом. Получаешь '+name+' с её оснащением и багажом. Стоимость $5.');csButton('Подтвердить · $5',()=>sv714Exchange(o,c));csButton('Отмена',()=>sv714TradeMenu(o));});
 }
}
function sv714Exchange(o,c){
 const r=customRun;if(r.money<5){notify('НЕДОСТАТОЧНО ДЕНЕГ');return false;}if(!cars.includes(c)||c.sv714Stock!==o.id)return false;
 const old=player,serial=r.sv714TradeSerial=(r.sv714TradeSerial||0)+1,stats=old.stats,spawn=old.spawn;
 old.sv714Fuel=r.fuel;old.tireType=r.tireType;old.sv32TireWear=r.tires;old.stats=freshStats();old.sv714Livery=old.sv714Livery??old.faction??'none';
 (r.sv714Trades??=[]).push({serial,car:old,due:(r.sv714VisitNo||0)+3,state:'pending'});
 r.money-=5;svHeroTransfer(old,c);Object.assign(c,{id:0,stats,spawn,sv714Stock:null,storyParked:false,faction:null,lightsOff:old.lightsOff,vx:0,vy:0,alert:false,spawnShield:0,customGrip:1});player=c;cars=[c,...cars.filter(v=>v!==old&&v!==c)];r.fuel=c.sv714Fuel;r.tireType=c.tireType||'normal';r.tires=c.sv32TireWear||100;r.serviceLock=o.id;survClearFire();closeCustomService();updateCamera(1,true);updateHUD();notify('МАШИНА ОБМЕНЯНА');return true;
}

// The embedded missile is a permanent map object; cracks and stains are ground decals.
function sv716LandRocket(r,m,s){
 const p=s.impact||{x:s.x+Math.cos(s.a||0)*117,y:s.y+Math.sin(s.a||0)*117};
 let best=null;
 const free=(x,y)=>v33SpawnClear(x,y,20)&&!(s.vans||[]).some(v=>Math.hypot(x-v.x,y-v.y)<70);
 if(free(p.x,p.y))best=p;
 for(let radius=30;!best&&radius<=240;radius+=30)for(let j=0;j<12&&!best;j++){
  const a=j*TAU/12,x=p.x+Math.cos(a)*radius,y=p.y+Math.sin(a)*radius;if(free(x,y))best={x,y};
 }
 if(!best){const q=v33FindSpawn(p.x,p.y,{length:30,width:12},85);best=q||p;}
 s.impact=best;const o={id:'mystery-rocket-'+m.id,type:'column',x:best.x,y:best.y,rot:33,role:'none',target:'',name:'Ракета',sv716Rocket:true};
 m.objects.push(o);s.rocketId=o.id;obstacles.push(...sv25Obstacles(o));invalidateObstacleGrid();v34InvalidateCache();r.v33Nav=null;sv32LightCache.stamp=-1;
}
function sv716DrawRocket(g,o){
 const s=customRun?.map?.mystery;g.save();g.translate(o.x,o.y);g.rotate(o.rot*Math.PI/180);
 g.fillStyle='#1c2224a0';g.beginPath();g.ellipse(3,3,17,7,0,0,TAU);g.fill();
 g.fillStyle='#535e61';g.fillRect(-15,-6,5,12);g.fillStyle='#a5afb2';g.fillRect(-12,-5,22,10);g.fillStyle='#d7dcd3';g.fillRect(-11,-4,21,3);g.beginPath();g.moveTo(10,-5);g.lineTo(15,0);g.lineTo(10,5);g.fill();g.fillStyle='#313e42';g.fillRect(4,-5,3,10);
 if(s&&!s.cleared&&Math.floor(s.t*7)%2===0){g.fillStyle='#ff3838';g.beginPath();g.arc(-7,0,3,0,TAU);g.fill();}
 g.restore();
}
function sv716SceneGround(g){
 const s=customRun?.map?.mystery;if(!s)return;
 if(s.cleared||s.phase==='done')for(let i=0;i<(s.people||[]).length;i++)sv712RedTrace(g,s.people[i],i);
 if(!s.landed||!s.impact)return;
 const p=s.impact;g.save();g.translate(p.x,p.y);g.rotate(33*Math.PI/180);g.strokeStyle='#3d3832';g.lineWidth=2;g.beginPath();
 for(let j=0;j<7;j++){const a=j*TAU/7+.21;g.moveTo(12,0);for(let k=1;k<=4;k++){const d=k*(6+j%3*2);g.lineTo(12+Math.cos(a)*d+Math.sin(j*4+k)*4,Math.sin(a)*d+Math.cos(j*5+k)*4);}}g.stroke();g.restore();
}
