'use strict';
let svSelected=null,svSource='cargo',svFilter='all',svCar=0,svPointer=null,svPage='equipment',svTargetKind=null;
let survFirePad=false,svWeapon='left',svBaseline=new Map(),svScroll={car:0,source:0},svHudFrame=0,svHudMode=false;
const svBar=document.createElement('div');svBar.id='survivalBar';svBar.hidden=true;
svBar.innerHTML='<button id="svCargo" aria-label="Открыть багажник">Багаж</button><button id="svWeapon" aria-label="Следующее оружие"><span id="svWeaponName">Оружие</span><span id="svWeaponAmmo"></span></button><button id="svBots" hidden>Боты</button><button id="iaSpecHUD" hidden>Спек</button><span id="svAlert" hidden>НА МУШКЕ!</span>';document.body.appendChild(svBar);
const svLootLayer=document.createElement('div');svLootLayer.id='svLootLayer';svLootLayer.hidden=true;document.body.appendChild(svLootLayer);
const svFireButton=document.querySelector('[data-key="boost"]');
function survClearFire(){survFirePad=false;for(const k of Object.keys(survHeld)){survHeld[k]=false;survPad[k]=false;}}
function svIsWeapon(item){return ['weapon','super'].includes(survDef(item)?.cat);}
function survActiveSlot(){if(svIsWeapon(player?.equipment?.[svWeapon]))return svWeapon;const keys=['left','right','roof','window','trunkWeapon'];svWeapon=keys.find(k=>svIsWeapon(player?.equipment?.[k]))||'left';return svWeapon;}
function survCycleWeapon(dir=1){if(!customRun?.survival||!player?.equipment)return;const keys=['left','right','roof','window','trunkWeapon'].filter(k=>svIsWeapon(player.equipment[k]));if(!keys.length)return;const i=keys.indexOf(survActiveSlot());svWeapon=keys[(i+dir+keys.length)%keys.length];if(svWeapon!==keys[i])svWeaponFlash(player,svWeapon);}
function svWeaponFlash(c,slot){c.svWeaponFlashSlot=slot;c.svWeaponFlashAt=performance.now();}
function svAmmoReserve(c,type){let n=0;if(type)for(const item of c.cargo||[])if(item?.id===type)n+=Math.max(0,Number(item.n)||0);return Math.ceil(n)+(type==='gasCylinder'?Math.floor((svHeroCylinder(c)?.fuel||0)/10):0);}
function survAmmoGauge(c){const i=c.equipment?.[survActiveSlot()],d=survDef(i),bat=c.equipment?.battery;if(!svIsWeapon(i))return {ratio:0,text:'—'};if(d.mag!=null)return {ratio:i.ammo/d.mag,text:String(Math.ceil(i.ammo))};return {ratio:(bat?.charge||0)/(survDef(bat)?.charge||100),text:Math.round(bat?.charge||0)+'%'};}
$('svCargo').onclick=()=>svOpen('cargo');$('svWeapon').onclick=()=>survCycleWeapon();$('svBots').onclick=()=>svOpen('bots');$('iaSpecHUD').onclick=()=>{if(customRun?.id===SURV_RANGE)openCustomService(customRun.map.objects.find(o=>o.role==='specStation')||{role:'specStation',name:'Спек'});};
addEventListener('keydown',e=>{if(!customRun?.survival||state!=='playing'||e.repeat)return;if(e.code==='KeyI')svOpen('cargo');else if(e.code==='KeyQ')survCycleWeapon(-1);else if(e.code==='KeyE')survCycleWeapon(1);});
addEventListener('blur',survClearFire);
function survLootDistance(p){const c=p.car||p;const d=Math.hypot(c.x-player.x,c.y-player.y);return d<157.5&&svRayBlocked(player.x,player.y,c.x,c.y,false)?Infinity:d;}
function survNearestLoot(){return survLoot.filter(p=>(p.items?.some(Boolean)||p.cash>0||p.fuel>0||p.weather||p.tanker&&!p.claimed)&&survLootDistance(p)<157.5).sort((a,b)=>survLootDistance(a)-survLootDistance(b))[0];}
function svMakeLootButton(){const b=document.createElement('button');b.type='button';b.className='sv-loot-pin';b.setAttribute('aria-label','Открыть добычу разбитой машины');b.innerHTML='<span class="sv-backpack"><i></i><b></b></span>';b.onclick=()=>{if(b.loot&&survLootDistance(b.loot)<157.5&&state==='playing')svOpen('loot',b.loot);};svLootLayer.appendChild(b);return b;}
function survLootPins(active){svLootLayer.hidden=!active;if(!active)return;
 const list=survLoot.filter(p=>(p.items?.some(Boolean)||p.cash>0||p.fuel>0||p.weather||p.tanker&&!p.claimed)&&survLootDistance(p)<157.5);
 while(svLootLayer.children.length<list.length)svMakeLootButton();
 const co=Math.cos(view.rotation),si=Math.sin(view.rotation);
 for(let i=0;i<svLootLayer.children.length;i++){const b=svLootLayer.children[i],p=list[i];if(!p){b.hidden=true;continue;}const c=p.car||p,dx=c.x-view.cx,dy=c.y-view.cy,x=settings.cameraMode==='follow'?view.w/2+(dx*co-dy*si)*view.s:c.x*view.s+view.x,y=(settings.cameraMode==='follow'?view.h/2+(dx*si+dy*co)*view.s:c.y*view.s+view.y)-(c.spec?.length||55)*view.s*.52-16;b.hidden=x<16||x>view.w-16||y<16||y>view.h-16;b.style.left=x+'px';b.style.top=y+'px';b.loot=p;}
}
function survHud(){
 sv718TestHUD();svHeroInspectHUD();
 const mode=!!customRun?.survival&&!highway?.delivery,active=mode&&state==='playing';
 if(mode!==svHudMode){svHudMode=mode;document.body.classList.toggle('survival-mode',mode);svFireButton.innerHTML=mode?'◎<span>ОГОНЬ</span>':'⚡<span>НИТРО</span>';svFireButton.setAttribute('aria-label',mode?'Стрелять':'Нитро');}
 svBar.hidden=!active;survLootPins(active);if(!active){survClearFire();return;}
 if(performance.now()>=svHudFrame){svHudFrame=performance.now()+125;const t=$('tachometer').getBoundingClientRect(),score=$('scoreBar').getBoundingClientRect();let x=t.right+5,y=t.top+3;if(x+116>score.left&&x<score.right&&y+68>score.top)y=score.bottom+5;if(x+116>view.w){x=Math.max(2,t.left);y=t.bottom+42;}svBar.style.left=Math.max(2,Math.min(x,view.w-118))+'px';svBar.style.top=Math.max(4,y)+'px';}
 $('svBots').hidden=customRun.root!==SURV_RANGE;$('iaSpecHUD').hidden=customRun.id!==SURV_RANGE;$('svAlert').hidden=!(survGet(player,'locator')?.locator&&player.equipment.battery?.charge>0&&clock<(player.targetedUntil||0));
 iaHudText($('svCargo'),'Багаж '+player.cargo.filter(Boolean).length+'/'+player.cargo.length);
 const k=survActiveSlot(),i=player.equipment[k],d=survDef(i),st=player.weaponState[k],label=k==='left'?'Л':k==='right'?'П':k==='window'?'Окно':k==='trunkWeapon'?'Зад':'К';
 const weaponEl=$('svWeapon'),weaponKey=svIsWeapon(i)?k+':'+i.id:'';if(weaponEl.dataset.weapon!==weaponKey){weaponEl.dataset.weapon=weaponKey;weaponEl.classList.remove('sv-selected-flash');if(weaponKey){svWeaponFlash(player,k);void weaponEl.offsetWidth;weaponEl.classList.add('sv-selected-flash');}}
 const armed=svIsWeapon(i),ammoEl=$('svWeaponAmmo');iaHudText($('svWeaponName'),armed?label+' · '+d.name:'Нет оружия');ammoEl.hidden=!armed;
 iaHudText(ammoEl,armed?(d.mag!=null?Math.ceil(i.ammo||0)+' / '+svAmmoReserve(player,d.ammo)+(st?.reload>0?' · ↻':''):survAmmoGauge(player).text+(st?.reload>0?' · ↻':'')):'');
 $('svWeapon').title='Нажми для выбора следующего оружия';
}
function svCaptureBaseline(){v34Slot=null;svBaseline=new Map(cars.filter(c=>c.equipment).map(c=>[c.id,{...c.equipment}]));svScroll={car:0,source:0};for(const id of ['svCarScroll','svSourceScroll']){const el=$(id);if(el)el.scrollTop=0;}}
function svOpen(source,loot=null){if(!customRun?.survival||!player.alive||highway?.delivery||customRun?.map?.mystery?.phase==='running')return;customRun.svLootBox=source==='loot'?(loot||survNearestLoot()):null;if(source==='loot'&&!customRun.svLootBox)return;svCar=0;svSelected=null;svSource=source==='bots'?'catalog':source;svPage=source==='bots'?'bots':'equipment';svTargetKind=source;svFilter='all';customServiceObject=null;customServiceOpen=true;customService.hidden=false;state='custom-service';clearInput();survClearFire();gameAudioQuiet();svCaptureBaseline();svRender();}
function svCurrent(){return cars.find(c=>c.id===svCar)||player;}
const SV_CATS=[['all','Все'],['weapon','Оружие'],['armor','Броня'],['super','Супероружие'],['parts','Детали авто'],['other','Прочее']];
function svItemText(item){const d=survDef(item);if(!d)return 'Свободно';return d.name+(d.rackSlots&&item.rackCargo?' · '+item.rackCargo.filter(Boolean).length+'/'+d.rackSlots:item.id==='gordonCylinder'?' · '+Math.round(item.fuel||0)+'%':d.stack?' ×'+item.n:d.dur?' · '+Math.ceil(item.hp)+'/'+d.dur:d.mag!=null?' · '+Math.ceil(item.ammo)+'/'+d.mag:d.charge&&d.cat!=='super'?' · '+Math.round(item.charge)+'%':item.id==='can'?' · '+(item.fuel||0).toFixed(1)+' л':'');}
function svResolve(ref,c=svCurrent(),purchase=false){if(ref.kind==='catalog')return survItem(ref.id,purchase?iaGameRand:iaVfxRand);if(ref.kind==='cargo')return c.cargo[ref.index];if(ref.kind==='equip')return c.equipment[ref.slot];if(ref.kind==='warehouse')return customRun.warehouse[ref.index];if(ref.kind==='arsenal')return customRun.arsenal[ref.index];if(ref.kind==='loot')return customRun.svLootBox?.items[ref.index];return null;}
function svSet(ref,item,c=svCurrent()){if(ref.kind==='cargo')c.cargo[ref.index]=item;else if(ref.kind==='equip')c.equipment[ref.slot]=item;else if(ref.kind==='warehouse')customRun.warehouse[ref.index]=item;else if(ref.kind==='arsenal')customRun.arsenal[ref.index]=item;else if(ref.kind==='loot'){const p=customRun.svLootBox,old=p.items[ref.index];p.items[ref.index]=item;if(p.car&&old!==item){for(const k of Object.keys(p.car.equipment||{}))if(p.car.equipment[k]===old)p.car.equipment[k]=null;if(p.car.cargo)for(let i=0;i<p.car.cargo.length;i++)if(p.car.cargo[i]===old)p.car.cargo[i]=null;}}}
function svAccept(ref,item){if(ref.kind==='equip')return !!item&&survDef(item)?.slots.includes(ref.slot);if(item?.id==='roofRack')return ['warehouse','loot'].includes(ref.kind);if(ref.kind==='cargo'&&svRackLoaded(item))return false;return ['cargo','warehouse','arsenal','loot'].includes(ref.kind);}
function svRackMove(c,from,to,item,old){
 const ranges=svRackRanges(c),out=[];
 if(from.kind==='equip'&&svIsRack(item))out.push({slot:from.slot,...ranges[from.slot]});
 if(to.kind==='equip'&&svIsRack(old))out.push({slot:to.slot,...ranges[to.slot]});
 const inside=(ref)=>ref.kind==='cargo'&&out.some(r=>ref.index>=r.start&&ref.index<r.start+r.n);
 if(inside(from)||inside(to)){svMessage('Сначала перенеси выбранную вещь в другую ячейку');return false;}
 const loaded=(rack,ref)=>ref.kind==='cargo'&&svIsRack(rack)&&(svRackLoaded(rack)||out.some(r=>c.equipment[r.slot]===rack&&c.cargo.slice(r.start,r.start+r.n).some(Boolean)));
 if(loaded(item,to)||(old&&from.kind!=='catalog'&&loaded(old,from))){svMessage('Загруженный багажник нельзя положить внутрь машины');return false;}
 const keepBar=to.kind==='equip'&&to.slot==='roof'&&item.id==='roofRack'&&['lightbar','fogBar','owlBar'].includes(old?.id)&&!item.rackMounts?.rackBar;
 // A catalogue replacement cannot discard a removed rack or its fittings.
 let stash=null;
 if(from.kind==='catalog'&&old&&!keepBar&&old.id!=='stockTank'){
  if(old.id!=='roofRack'){
   const i=c.cargo.findIndex((v,index)=>!v&&!inside({kind:'cargo',index}));if(i>=0&&!loaded(old,{kind:'cargo',index:i}))stash={kind:'cargo',index:i};
  }
  if(!stash&&customServiceObject?.role==='garage'){const i=customRun.warehouse.indexOf(null);if(i>=0)stash={kind:'warehouse',index:i};}
  if(!stash&&svTargetKind!=='specStation'){svMessage(old.id==='roofRack'?'Сними Путишественник на склад гаража или выброси':'Нет свободного места для снятой детали');return false;}
 }
 const adjust=ref=>ref.kind==='cargo'?{...ref,index:ref.index-out.reduce((n,r)=>n+(ref.index>=r.start+r.n?r.n:0),0)}:ref;
 const a=adjust(from),b=adjust(to),dest=stash&&adjust(stash);
 for(const r of out.sort((a,b)=>b.start-a.start))svPackRack(c,r.slot);
 const put=(ref,v)=>{if(ref.kind==='equip'&&svIsRack(v))svInstallRack(c,ref.slot,v);else svSet(ref,v,c);};
 if(from.kind!=='catalog')put(a,keepBar?null:old||null);else if(dest)put(dest,old);
 put(b,item);if(keepBar)c.equipment.rackBar=old;
 if(from.kind==='equip')delete c.weaponState[from.slot];if(to.kind==='equip')delete c.weaponState[to.slot];
 sv32LightCache.stamp=-1;survApplySpec(c);svHeroFuelMode(c,hadFlame);if(c===player)customRun.fuel=Math.min(customRun.fuel,survCapacity(c));return true;
}
function svDropRack(c,slot){
 if(!svHasRack(c,slot))return false;const item=svPackRack(c,slot);delete c.weaponState[slot];
 survLoot.push({x:c.x,y:c.y,items:[item],cash:0});sv32LightCache.stamp=-1;survApplySpec(c);return true;
}
function svMove(from,to){
 if(!from||!to||JSON.stringify(from)===JSON.stringify(to)||to.kind==='catalog')return false;const c=svCurrent(),hadFlame=svHeroHasFlame(c),item=svResolve(from,c,true),old=svResolve(to,c);if(item?.id==='gordonCylinder'||old?.id==='gordonCylinder'){svMessage('Баллон Гордона несъёмный');return false;}if(svNight()&&((from.kind==='equip'&&item?.id==='darkEyes')||(to.kind==='equip'&&old?.id==='darkEyes'))){svMessage('Глаза в темноте снимаются только днём');return false;}if(!svNight()&&((from.kind==='equip'&&survDef(item)?.fang)||(to.kind==='equip'&&survDef(old)?.fang))){svMessage('Клыки можно снять только ночью');return false;}if(item?.id==='trunkReserved'||old?.id==='trunkReserved'&&from.slot!=='trunkFrame'){svMessage('Ячейка занята рамкой');return false;}
 if(item?.id==='trunkFrame'||from.slot==='trunkFrame'||to.slot==='trunkFrame')return svFrameMove(c,from,to,item,old);
 if(to.slot==='trunkWeapon'&&!svExteriorTrunk(c)&&!c.equipment.trunkFrame){svMessage('Сначала установи рамку для оружия');return false;}
 if(!item||!svAccept(to,item)||(to.kind==='equip'&&!svSlotAllowed(c,to.slot,item))){svMessage(item?.id==='roofRack'?'Путишественник можно установить, оставить на складе или выбросить':'Предмет не подходит к этому слоту');return false;}if(from.kind==='catalog'&&survDef(item)?.rare&&customRun.root!==SURV_RANGE){svMessage('Только добыча');return false;}
 if(from.kind==='equip'&&from.slot==='tank'){svMessage('Бензобак нельзя снять без замены');return false;}
 if(old&&survDef(old)?.stack&&old.id===item.id&&to.kind!=='equip'){const cap=survDef(old).stack,n=Math.min(cap-old.n,item.n);if(n<=0){svMessage('Ячейка заполнена');return false;}old.n+=n;if(from.kind!=='catalog'){item.n-=n;if(item.n<=0)svSet(from,null,c);}return true;}
 if(old&&from.kind!=='catalog'&&(!svAccept(from,old)||(from.kind==='equip'&&!svSlotAllowed(c,from.slot,old)))){svMessage('Освободи совместимую ячейку');return false;}
 if((from.kind==='equip'||to.kind==='equip')&&(svIsRack(item)||svIsRack(old)))return svRackMove(c,from,to,item,old);
 if(old&&from.kind==='catalog'&&to.kind==='cargo'){svMessage('Выбери свободную ячейку или объедини одинаковые патроны');return false;}if(old&&from.kind==='catalog'&&to.kind==='equip'&&old.id!=='stockTank'){const free=c.cargo.indexOf(null);if(free<0&&customRun.root!==SURV_RANGE){svMessage('Нет места для снятой детали');return false;}if(free>=0)c.cargo[free]=old;}
 if(from.kind==='equip'&&from.slot==='wheels'&&item.id==='bigfootWheels')item.wear=c.sv32TireWear??100;if(to.slot==='wheels'&&old?.id==='bigfootWheels')old.wear=c.sv32TireWear??100;if(from.kind!=='catalog')svSet(from,old||null,c);svSet(to,item,c);if(to.slot==='wheels'&&item.id==='bigfootWheels')c.sv32TireWear=item.wear??100;
 if(from.kind==='equip')delete c.weaponState[from.slot];if(to.kind==='equip')delete c.weaponState[to.slot];
 sv32LightCache.stamp=-1;survApplySpec(c);if(c===player)customRun.fuel=Math.min(customRun.fuel,survCapacity(c));return true;
}
function svMessage(t){const e=$('svMsg');if(e)e.textContent=t;}
function svSelect(ref){if(svTargetKind==='specStation'&&ref.kind==='catalog'&&v34Slot&&svSlotAllowed(svCurrent(),v34Slot,{id:ref.id})){svSelected=ref;if(iaSpecInstallSelected())return;}if(ref.kind==='equip'&&!svSelected){if(v34Slot===ref.slot&&svResolve(ref)){svSelected=ref;svRender();}else v34SelectSlot(ref.slot);return;}if(svSelected){const same=JSON.stringify(svSelected)===JSON.stringify(ref);if(same){svSelected=null;svRender();return;}if(svMove(svSelected,ref)){svSelected=null;v34Slot=null;svRender();return;}if(ref.kind==='equip')return;if(svResolve(ref)){svSelected=ref;svRender();}return;}if(svResolve(ref)){svSelected=ref;svRender();}}
function svCell(parent,ref,label,item){
 const b=document.createElement('button');b.type='button';b.className='sv-cell';b.dataset.svRef=JSON.stringify(ref);const d=survDef(item);
 if(!item)b.classList.add('sv-empty');else if(ref.kind==='equip')b.classList.add(svBaseline.get(svCar)?.[ref.slot]===item?'sv-installed':'sv-new');else b.classList.add('sv-filled');
 const icon=document.createElement('canvas');icon.width=112;icon.height=82;icon.className='sv-item-pic';if(d)icon.getContext('2d').drawImage(svIcon(item.id),0,0);else{const g=icon.getContext('2d');g.strokeStyle='#67757b60';g.lineWidth=2;g.strokeRect(29,17,54,48);g.moveTo(31,19);g.lineTo(81,63);g.moveTo(81,19);g.lineTo(31,63);g.stroke();}b.appendChild(icon);
 const words=document.createElement('span');words.className='sv-item-words';const top=document.createElement('small');top.textContent=label;const title=document.createElement('strong');title.textContent=!item&&ref.kind==='equip'?label:svItemText(item);words.append(top,title);b.appendChild(words);
 if(d){b.title=d.desc;b.setAttribute('aria-label',label+' '+svItemText(item));}if(svSelected&&JSON.stringify(svSelected)===b.dataset.svRef)b.classList.add('selected');
 b.onclick=()=>{if(performance.now()<(svPointer?.skip||0))return;svSelect(ref);};
 const start=e=>{if(item&&(e.pointerType==='mouse'||e.target===icon))svPointer={ref,x:e.clientX,y:e.clientY,id:e.pointerId};};b.addEventListener('pointerdown',start);if(item?.id==='repairkit'&&ref.kind==='cargo'&&svCurrent()===player)sv27RepairIcon(b);const wrap=document.createElement('div');wrap.className='v34-cell-wrap';wrap.appendChild(b);if(item&&d&&!d.internal){const info=document.createElement('button');info.type='button';info.className='v34-info';info.textContent='i';info.setAttribute('aria-label','Описание: '+d.name);info.onclick=e=>{e.stopPropagation();v34Info(item);};wrap.appendChild(info);}if(ref.kind!=='equip'&&v34Compatible(item))b.classList.add('v34-compatible');if(ref.kind==='equip'&&ref.slot===v34Slot)b.classList.add('v34-slot-active');parent.appendChild(wrap);return b;
}
addEventListener('pointercancel',()=>{svPointer=null;});
addEventListener('pointerup',e=>{if(!svPointer||svPointer.id!==e.pointerId)return;const p=svPointer;if(!customServiceOpen||Math.hypot(e.clientX-p.x,e.clientY-p.y)<9){svPointer=null;return;}const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-sv-ref]');if(el){svPointer={skip:performance.now()+400};if(svMove(p.ref,JSON.parse(el.dataset.svRef))){svSelected=null;svRender();}}else svPointer=null;});
function svNode(tag,cl,txt,parent){const e=document.createElement(tag);if(cl)e.className=cl;if(txt)e.textContent=txt;if(parent)parent.appendChild(e);return e;}
function svRender(){
 const r=customRun,c=svCurrent();if(!r||!c.equipment)return;
 const carOld=$('svCarScroll'),srcOld=$('svSourceScroll');if(carOld)svScroll.car=carOld.scrollTop;if(srcOld)svScroll.source=srcOld.scrollTop;
 customService.classList.add('sv-inventory');csClear(svPage==='bots'?'Полигон · настройка ботов':svTargetKind==='loot'?'Добыча':svTargetKind==='shop'?'Магазин':svTargetKind==='garage'?'Гараж':'Снаряжение');const body=$('csBody');customService.classList.add('sv-inventory');
 $('csStats').textContent=c.spec.model+' · Бак '+r.fuel.toFixed(1)+'/'+survCapacity(player)+' л · '+player.hp.toFixed(0)+' HP · Брут '+sv32Brut(c);
 if(svPage==='bots'){const row=svNode('div','sv-row sv-bot-tabs','',body);for(const v of cars){const b=csButton(v===player?'Игрок':v.zoneId==='scrab'?'Скраб':'Таранщик',()=>{svCar=v.id;svSelected=null;svScroll={car:0,source:0};svRender();},row);if(v.id===svCar)b.classList.add('sv-active');}
 csButton('Танк · вкл/выкл',()=>{sv25TestTank();svRender();},row);csButton('Навесы',()=>{const r=customRun,sites=r.map.objects.filter(o=>['fuel','garage'].includes(o.role));if(sites.length){const o=sites[(r.sv32ShelterTest=(r.sv32ShelterTest??-1)+1)%sites.length],b=sv25Shape(o),a=(o.rot||0)*Math.PI/180;player.x=o.x-Math.sin(a)*(b.h+130);player.y=o.y+Math.cos(a)*(b.h+130);player.a=a-Math.PI/2;player.vx=player.vy=0;updateCamera(1,true);}closeCustomService();},row);csButton('Прокол',()=>{player.sv32Puncture={side:1,front:true};closeCustomService();},row);csButton('ЧупаКаприс',()=>{customRun.hour=23;const old=cars.find(v=>v.sv32Chupa);if(old)cars=cars.filter(v=>v!==old);else sv32SpawnChupa(customRun.map);closeCustomService();},row);csButton('Охота',()=>{const id=sv32Jungle(customRun.id);closeCustomService();customRun.transition={to:id,time:.8};notify('ОХОТА · ТЕСТ ДЖУНГЛЕЙ');},row);csButton('Восстановить ботов',()=>{for(const v of cars.slice(1)){v.alive=true;v.hp=v.maxHp||94;v.marks=[];v.panels=freshPanels();v.damageVersion++;v.x=v.ai.homeX;v.y=v.ai.homeY;v.vx=v.vy=0;v.alert=false;v.lootDropped=false;}survLoot=survLoot.filter(p=>!p.car||p.car.alive===false);svRender();},row);}
 if(svTargetKind==='specStation'&&customRun.id===SURV_RANGE){const bar=svNode('div','sv-row','',body);const sel=svNode('select','sv-filter','',bar);sel.setAttribute('aria-label','Выбор машины');for(const [key,s] of Object.entries(VEHICLES)){const o=svNode('option','',s.model,sel);o.value=key;}sel.value=iaSpecModel({model:c.spec.model})||settings.vehicle;sel.onchange=()=>{iaSpecChangeModel(sel.value);svSelected=null;v34Slot=null;svRender();};csButton('Все запчасти',()=>{svSource='catalog';svFilter='all';v34Slot=null;svSelected=null;svRender();},bar);csButton('Сохранить спек',()=>{iaSaveRangeSpec(c);iaSpecLastRejected=[];iaSpecDirty=false;svMessage('Спек сохранён');},bar);if(iaReadRangeSpec())csButton('Применить спек',iaSpecApplySaved,bar);if(iaSpecLastRejected.length)csText('Не установлено: '+iaSpecLastRejected.map(x=>x.reason).join('; '),bar);$('csTitle').textContent='Сборка спека · полигон';$('csClose').hidden=false;}
 const layout=svNode('div','sv-layout','',body);
 const l=svNode('section','sv-col','',layout),rcol=svNode('section','sv-col','',layout);
 const lh=svNode('div','sv-pane-head','',l);svNode('h3','',c.spec.model,lh);svNode('small','','Багажник '+c.cargo.filter(Boolean).length+'/'+c.cargo.length,lh);
 const left=svNode('div','sv-scroll','',l);left.id='svCarScroll';
 const preview=svNode('canvas','sv-preview','',left);preview.width=240;preview.height=88;let g=preview.getContext('2d');g.save();g.translate(120,44);let scale=Math.min(1.3,165/c.spec.length);g.scale(scale,scale);paintVehicle(g,c.spec,c.color);drawSurvivalEquipment(g,{...c,roll:0,pitch:0});g.restore();
 if(svSource!=='cargo'){svNode('h4','','Багажник',left);const cg=svNode('div','sv-cargogrid','',left);c.cargo.forEach((i,index)=>svCell(cg,{kind:'cargo',index},svCargoLabel(c,index),i));}
 const groups=[['Оружие',['left','right','roof','window','trunkFrame','trunkWeapon']],['Защита',['front','rear','sideL','sideR']],['Механика',['engine','gearbox','wheels','drive','suspension','tank','exhaust','headlights']],['Электроника',['battery','sight','locator','radar1','radar2','radar3']],...(svHasRack(c,'roof')?[['Путишественник',SV_RACK_MOUNTS.roof]]:[]),...(svHasRack(c,'trunkWeapon')?[['Деревенщина',SV_RACK_MOUNTS.trunkWeapon]]:[])];
 for(const [name,slots] of groups){svNode('h4','',name,left);const grid=svNode('div','sv-slotgrid','',left);for(const slot of slots){if(slot==='trunkFrame'&&svExteriorTrunk(c)&&!c.equipment.trunkFrame)continue;svCell(grid,{kind:'equip',slot},slot==='trunkWeapon'&&svExteriorTrunk(c)?'На крышке багажника':SURV_SLOTS[slot],c.equipment[slot]);}}
 const rh=svNode('div','sv-pane-head','',rcol);svNode('h3','',svTargetKind==='loot'?'Рюкзак противника':svTargetKind==='garage'?'Гараж':svTargetKind==='shop'?'Магазин':customRun.root===SURV_RANGE?'Полигон · запчасти':'Предметы',rh);
 const service=customServiceObject?.role,available=svPage==='bots'||customRun.root===SURV_RANGE||service==='garage'||service==='shop';
 const tabs=[['cargo','Багажник'],...(available?[['catalog','Каталог']]:[]),...(service==='garage'?[['warehouse','Склад'],['arsenal','Арсенал']]:[]),...(svTargetKind==='loot'?[['loot','Добыча']]:[])];
 const sources=svNode('div','sv-row sv-source-tabs','',rcol);for(const [k,label] of tabs){const b=csButton(label,()=>{svSource=k;v34Slot=null;svFilter='all';svSelected=null;svScroll.source=0;const existing=$('svSourceScroll');if(existing)existing.scrollTop=0;svRender();},sources);b.classList.toggle('sv-active',svSource===k);}
 if(v34Slot){const bar=svNode('div','v34-filterbar','',rcol);svNode('span','','Подходит: '+SURV_SLOTS[v34Slot],bar);csButton('Все категории',()=>{v34Slot=null;svSelected=null;svFilter='all';svRender();},bar);}if(svSource==='catalog'&&available){const sel=svNode('select','sv-filter','',rcol);sel.setAttribute('aria-label','Категория предметов');for(const [v,n] of SV_CATS){const o=document.createElement('option');o.value=v;o.textContent=n;sel.appendChild(o);}sel.value=svFilter;sel.onchange=()=>{v34Slot=null;svFilter=sel.value;svSelected=null;const existing=$('svSourceScroll');if(existing)existing.scrollTop=0;svRender();};}
 const source=svNode('div','sv-scroll sv-list','',rcol);source.id='svSourceScroll';
 if(svSource==='catalog'&&available&&svFilter==='all'&&!v34Slot&&svTargetKind!=='specStation'){for(const [k,n] of SV_CATS.slice(1))csButton(n,()=>{svFilter=k;svScroll.source=0;svRender();},source);}else if(svSource==='catalog'&&available){for(const d of Object.values(SURV_ITEMS).filter(d=>!d.internal&&(!d.rare||customRun.root===SURV_RANGE)&&(v34Slot?svSlotAllowed(c,v34Slot,{id:d.id}):svFilter==='all'||d.cat===svFilter))){const b=svCell(source,{kind:'catalog',id:d.id},d.desc,survItem(d.id,iaVfxRand));b.classList.add('sv-catalog');}}
 else if(svSource==='warehouse'||svSource==='arsenal')customRun[svSource].forEach((i,index)=>svCell(source,{kind:svSource,index},'Ячейка '+(index+1),i));
 else if(svSource==='loot'){r.svLootBox?.items.forEach((i,index)=>{if(i)svCell(source,{kind:'loot',index},'Добыча',i);});if(!r.svLootBox?.items.some(Boolean))svNode('p','sv-empty-note',r.svLootBox?.cash>0?'Остались деньги':'Рюкзак пуст',source);}
 else {c.cargo.forEach((i,index)=>svCell(source,{kind:'cargo',index},svCargoLabel(c,index),i));}
 const details=svNode('div','sv-detail','',rcol);const item=svSelected&&svResolve(svSelected),def=survDef(item);
 if(def){svNode('strong','',def.name,details);svNode('small','',def.desc,details);}else svNode('small','','Выбери предмет и нажми на нужный слот. Можно перетаскивать за картинку.',details);
 const actions=svNode('div','sv-row sv-actions','',body);if(svTargetKind==='specStation'&&svSelected?.kind==='catalog'){if(def?.slots?.length)csButton('Установить',()=>iaSpecInstallSelected(false),actions);if(!def?.noCargo)csButton('В багажник',()=>iaSpecInstallSelected(true),actions);}if(svTargetKind==='loot'&&r.hero==='stephen'&&r.svLootBox?.car)csText(svHeroForensics(r.svLootBox),actions);if(svTargetKind==='loot'&&r.svLootBox?.cash>0)csButton('Забрать деньги · $'+r.svLootBox.cash,()=>{r.money=(r.money||0)+r.svLootBox.cash;r.svLootBox.cash=0;svRender();},actions);if(c===player){csButton('Ремонт',()=>{let i=c.cargo.findIndex(x=>x?.id==='repairkit');if(i>=0){customRepair(svHeroRepair());c.cargo[i]=null;svRender();}else svMessage('Нет ремкомплекта');},actions);csButton('Шины',()=>{let i=c.cargo.findIndex(x=>x?.id==='tirekit');if(i>=0){if(c.equipment?.wheels?.id==='bigfootWheels'){svMessage('Ноги Бигфута не заменяются');return;}r.tires=c.sv32TireWear=100;c.sv32Puncture=null;c.iaTirePatched=false;c.sv32SpareUsed=false;c.cargo[i]=null;svRender();}else svMessage('Нет комплекта шин');},actions);csButton('Канистра',()=>{const i=c.cargo.find(x=>x?.id==='can');if(!i){svMessage('Канистры нет');return;}let n=Math.min(i.fuel,survCapacity(c)-r.fuel);r.fuel+=n;i.fuel-=n;svRender();},actions);}
 if(svSelected?.kind==='loot'&&svResolve(svSelected)){if(item?.id==='roofRack')csButton('Установить на крышу',()=>{if(svMove(svSelected,{kind:'equip',slot:'roof'})){svSelected=null;v34Slot=null;svRender();}},actions);else csButton('Забрать в багажник',v34QuickLoot,actions);}
 if(svSelected?.kind==='equip'&&svIsRack(svResolve(svSelected))){
  if(customServiceObject?.role==='garage')csButton('Снять на склад',()=>{const i=customRun.warehouse.indexOf(null);if(i<0){svMessage('Склад заполнен');return;}if(svMove(svSelected,{kind:'warehouse',index:i})){svSelected=null;v34Slot=null;svRender();}},actions);
  if(c===player)csButton('Выбросить багажник',()=>{if(svDropRack(c,svSelected.slot)){svSelected=null;v34Slot=null;svRender();}},actions);
 }if(svSelected?.kind==='cargo'&&svResolve(svSelected)&&!['trunkReserved','gordonCylinder'].includes(svResolve(svSelected).id))csButton('Выбросить',()=>{svSet(svSelected,null);svSelected=null;svRender();},actions);
 if(customServiceObject&&svTargetKind!=='specStation')csButton('К зданию',showCustomService,actions);
 const note=svNode('p','sv-message','',body);note.id='svMsg';note.setAttribute('role','status');
 for(const [head,scroll] of [[lh,left],[rh,source]]){const step=svNode('div','sv-scroll-nav','',head);for(const [txt,dir] of [['▲',-1],['▼',1]])csButton(txt,()=>{scroll.scrollTop+=dir*Math.max(65,scroll.clientHeight*.72);},step);}
 left.scrollTop=svScroll.car||0;source.scrollTop=svScroll.source||0;
 if(def&&['catalog','arsenal','warehouse','loot'].includes(svSelected?.kind)){
  let first=null,free=null,replace=null;
  for(const el of left.querySelectorAll('[data-sv-ref]')){
   const ref=JSON.parse(el.dataset.svRef);if(ref.kind!=='equip'||!svSlotAllowed(c,ref.slot,item))continue;
   const old=c.equipment[ref.slot];el.classList.add(old?'sv-flash-red':'sv-flash-yellow');first??=el;
   if(ref.slot==='trunkWeapon'&&!svExteriorTrunk(c)&&!c.equipment.trunkFrame||old?.id==='trunkReserved'||!svNight()&&survDef(old)?.fang||svNight()&&old?.id==='darkEyes')continue;
   if(!old){if(ref.slot!=='trunkFrame'||c.cargo.filter(i=>!i).length>=2)free??=el;}
   else if(ref.slot!=='trunkFrame'&&(svSelected.kind!=='catalog'||old.id==='stockTank'||c.cargo.some(i=>!i)||r.root===SURV_RANGE))replace??=el;
  }
  const target=free||replace||first;
  if(target){const box=target.getBoundingClientRect(),pane=left.getBoundingClientRect();left.scrollTop=Math.max(0,left.scrollTop+box.top-pane.top-left.clientTop-Math.max(0,(left.clientHeight-box.height)*.22));svScroll.car=left.scrollTop;}
 }
 if(r.svLootBox?.tanker){sv25LootActions(actions,r.svLootBox);}
}
function survService(o){
 const r=customRun,role=o.role;csClear(o.name||MAP_ROLES[role]);if(role==='specStation'&&r.id===SURV_RANGE){iaSpecStationOpen();return;}
 if(role==='dealer'){sv714TradeMenu(o);return;}if(role==='events'&&r.root===SURV_RANGE){sv713EventMenu(r);return;}if(role==='meteo'&&r.root===SURV_RANGE){sv79WeatherMenu(r);return;}
 if(role==='fuel'){if(svHeroCylinder(player))csButton('Заправить баллон Гордона',()=>{svHeroRefuel(player);showCustomService();});csPercent('Заправить бак',v=>r.fuel=Math.min(survCapacity(player),r.fuel+survCapacity(player)*v/100));if(player.cargo.some(i=>i?.id==='can'))csPercent('Заправить канистру',v=>{const i=player.cargo.find(i=>i?.id==='can');i.fuel=Math.min(20,i.fuel+20*v/100);});else csText('Канистру можно взять в магазине.');csPercent('Ремонт',customRepair);csText('Шины: '+svTireName(r.tireType));for(const [k,n] of Object.entries(SV_TIRES))csButton(n,()=>{if(player.equipment?.wheels?.id==='bigfootWheels'){notify('НОГИ БИГФУТА НЕ ЗАМЕНЯЮТСЯ');return;}r.tireType=k;r.tires=player.sv32TireWear=100;player.sv32Puncture=null;player.sv32SpareUsed=false;showCustomService();});}
 else if(role==='shop'||role==='garage'){csButton(role==='shop'?'Открыть магазин':'Установка деталей',()=>{v34Slot=null;svSource='catalog';svFilter='all';svPage='equipment';svTargetKind=role;svCar=0;svSelected=null;svCaptureBaseline();svRender();});if(role==='garage'){if(r.hero==='mike')csButton('Ремонт оснащения · Майк',svHeroRepairParts);for(const k of ['warehouse','arsenal'])csButton(k==='warehouse'?'Склад':'Арсенал',()=>{v34Slot=null;svSource=k;svPage='equipment';svTargetKind=role;svCar=0;svSelected=null;svCaptureBaseline();svRender();});csPercent('Ремонт',customRepair);csButton('Лечь спать · 6 часов',()=>{r.hour=(r.hour+6)%24;showCustomService();});csButton('Заправить из канистры',()=>{const i=player.cargo.find(i=>i?.id==='can');if(i){let n=Math.min(i.fuel,survCapacity(player)-r.fuel);i.fuel-=n;r.fuel+=n;}showCustomService();});}}
 else if(role==='hospital')csPercent('Ремонт',customRepair);else csText('Здание · '+MAP_ROLES[role]);
}
function svBegin(id,editor=false){survivalEnsureMaps();svSelected=null;svTargetKind=null;svWeapon='left';startCustomTest(id,true,editor);}
// Populate available maps after all survival modules are initialized.
updateMatchHint();


function sv713EventMenu(r){if(r.id===SURV_RANGE)csButton('Ночь мертвых живцов',()=>sv717Range(r));if(r.id===SURV_RANGE)csButton('Проверить прокол колеса',()=>{r.sv714NailTest=true;closeCustomService();});
 csText('Запуск отдельного испытания. Назад — через входной тоннель, где он доступен.');
 const load=(kind)=>{const from=r.id,depth=9000+(++r.sv713EventSerial|| (r.sv713EventSerial=1));let id;
  if(kind==='hunt')id=sv32Jungle(from);
  else if(kind==='tank'){closeCustomService();sv25TestTank();return;}
  else if(kind==='tanker'||kind==='chase'){id='sv-highway-'+(kind==='tanker'?'tanker-':'')+depth;const m=svGenerateHighway(id,from);if(kind==='tanker'){m.tankerEvent=true;m.zones=[];}else{m.encounter.flee=true;}r.generated[id]=m;}
  else {id='sv-gen-'+depth;const m=v34Layout(id,from);if(kind==='hostage')sv27HostagePrepare(m);else sv27MysteryPrepare(m);r.generated[id]=m;r.zoneCache[id]=sv713FinalizeMap(m);}
  closeCustomService();sv711StartLoad(id);
 };
 for(const [k,n] of [['tank','Танк'],['tanker','Цистерна'],['chase','Погоня за двумя машинами'],['hunt','Бигфут'],['hostage','Заложница'],['mystery','Секретное оружие']])csButton(n,()=>load(k));
}
