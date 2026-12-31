'use strict';
// Per-model data. "approx" identifies representative estimates rather than verified factory figures;
// the version and reference are visible in the garage. Litres / L per 100 km.
const SURV_FUEL={
 coupe:[62,9.4,'325i E30, поздняя версия','BMW Betriebsanleitung E30 (архив); расход ориентировочный',true],
 '180sx':[60,10,'180SX SR20DET 1991 5MT','Nissan: каталог 1991, японский цикл 10-mode 10 км/л',false],
 neon:[47.3,8.1,'Neon Coupe 1998 2.0 MT','каталог Chrysler 1997 (12,5 gal); EPA 1998 29 mpg',false],
 sedan:[55,6.7,'Focus II 1.6 бензин','Ford Focus 2005 Owner’s Manual (55 л), UK brochure 1.6 Duratec (6,7)',false],
 laurel:[65,10,'C35 25 Club S 2.5','каталог Drom; не заводской первоисточник',true],
 caprice:[92.7,13.8,'Caprice 1987 5.0 V8','Chevrolet 1987 brochure (24,5 US gal V8); EPA 17 mpg',false],
 wagon:[73,10.5,'850 2.5 20V MT','Volvo 850 1996 international brochure, 2.5 20V MT, TOTAL',false],
 stagea:[68,10.6,'WC34 25G 2.5 AT','каталог Drom 1996; не заводской первоисточник',true],
 squire:[70,13.8,'Country Squire 1989 5.0','EPA 1989; бак по каталогу запчастей, расход ориентировочный',true],
 suv:[113,19.6,'Tahoe 1995 5.7 4WD','Chevrolet Tahoe Owner’s Manual 1995, 30 gal (113 л); EPA 12 mpg',false],
 prado:[90,10.4,'Prado J90 3.0 TD','каталоги J90 и NTTD; не заводской первоисточник',true],
 discovery:[89,10.5,'Discovery I 300Tdi','Land Rover Discovery Owner’s Handbook 1997 (89 л); расход ориентировочный',true],
 pickup:[65,10.5,'Hilux LN107 2.8 D','каталог японского KB-LN107; расход ориентировочный',true],
 f250:[71.9,19.6,'F-250 1985 4WD, один 19 gal бак','Ford service manual archive; расход зависит от мотора',true],
 granada:[65,11,'Granada Pickup, конверсия 2.0','ориентир по базовой Granada; заводские данные конверсии не подтверждены',true],
 van:[83.7,16.5,'Econoline E100 1981, длинная база','Ford 1981 brochure 22,1 gal; расход ориентировочный',true],
 vanette:[60,7.8,'Vanette 2.0 D','каталог S20/C22; бак ориентировочный',true],
 sprinter:[100,10.5,'T1N 2004 2.7 CDI','Sprinter Owner’s Manual 2004 (100 л); расход ориентировочный',true],
 '206':[50,7,'206 1.4 MT','Peugeot 206 руководство 2002 (7 л/100 км); бак 50 л',false],
 yaris:[45,5.7,'Yaris XP10 1.0','Toyota Yaris 1999 brochure: 45 л, 5,7 л/100 км',false],
 pacer:[83.3,14.5,'AMC Pacer 1976 232','AMC 1976 brochure (22 gal); расход ориентировочный',true],
 vaz:[39,8.5,'ВАЗ-2105 двигатель 21067','Руководство LADA 2105, 2007: 39 л, смешанный цикл 8,5',false],
 gaz:[55,12.5,'ГАЗ-24 2.4','ориентировочные паспортные значения',true],
 moskvich:[46,9.5,'Москвич-412ИЭ 1.5','Руководство 412ИЭ: контрольный расход, смешанный ориентировочный',true],
 firetruck:[150,28,'Условная пожарная машина','игровой параметр: модель шасси не задана',true],
 ambulance:[80,12,'Условная скорая помощь','игровой параметр: модель шасси не задана',true],
 schoolbus:[150,25,'Условный школьный автобус','игровой параметр: модель шасси не задана',true]
};
const SURV_CARGO={hatch:3,coupe:2,sedan:4,wagon:6,suv:5,pickup:7,van:10,budget:4,special:8};
const SURV_SLOTS={left:'Левое крыло',right:'Правое крыло',roof:'Крыша',front:'Передняя броня',rear:'Задняя броня',sideL:'Левый борт',sideR:'Правый борт',engine:'Двигатель',gearbox:'КПП',wheels:'Колёса',drive:'Приводы',radar1:'Радар врагов / АЗС',radar2:'Радар бонусов / магазинов',radar3:'Радар гаражей / тоннелей',sight:'Прицел · капот',locator:'Локатор · зад',battery:'Аккумулятор',tank:'Бензобак'};
const SURV_ITEMS={};
function si(id,name,cat,slots,desc,extra={}){SURV_ITEMS[id]={id,name,cat,slots,desc,...extra};}
si('roofRack','Путишественник','parts',['roof'],'+3 ячейки · отдельная люстра и 3 фары-искателя · добыча с универсала Бродяг на чётных картах · хранение только на складе',{rackSlots:3,rare:true,noCargo:true});
si('deckRack','Деревенщина','parts',['trunkWeapon'],'Багажник на крышке багажника · +2 ячейки · 3 фары-искателя',{rackSlots:2});
const SV_RACK_MOUNTS={roof:['rackBar','roofSeekRear','roofSeekLeft','roofSeekRight'],trunkWeapon:['deckSeekRear','deckSeekLeft','deckSeekRight']};
const SV_SEEK_SLOTS=[...SV_RACK_MOUNTS.roof.slice(1),...SV_RACK_MOUNTS.trunkWeapon];
Object.assign(SURV_SLOTS,{rackBar:'Люстра · крыша',roofSeekRear:'Искатель · крыша · назад',roofSeekLeft:'Искатель · крыша · влево',roofSeekRight:'Искатель · крыша · вправо',deckSeekRear:'Искатель · багажник · назад',deckSeekLeft:'Искатель · багажник · влево',deckSeekRight:'Искатель · багажник · вправо'});
si('searchlight','Фара-искатель','parts',SV_SEEK_SLOTS,'Один направленный луч · добыча с каждой третьей машины ЛАВ на карте · общая отдельная кнопка',{rare:true});
function svRackParent(slot){if(SV_RACK_MOUNTS.roof.includes(slot))return 'roof';if(SV_RACK_MOUNTS.trunkWeapon.includes(slot))return 'trunkWeapon';return null;}
function svIsRack(item){return !!SURV_ITEMS[item?.id]?.rackSlots;}
function svHasRack(c,slot){return svIsRack(c.equipment?.[slot]);}
function svBarItem(c){const e=c.equipment;return ['lightbar','fogBar','owlBar'].includes(e?.roof?.id)?e.roof:svHasRack(c,'roof')&&['lightbar','fogBar','owlBar'].includes(e?.rackBar?.id)?e.rackBar:null;}
function svHasBar(c){return !!svBarItem(c)||c.spec.bodyClass==='pickup'&&c.spec.shape!=='d21'&&!c.barDetached;}
function svBarOn(c){return c.alive&&svHasBar(c)&&(c.svBarEnabled??(!!svBarItem(c)&&!c.lightsOff));}
function svHasSearchlight(c){const e=c.equipment;if(!e)return false;for(const slot of SV_SEEK_SLOTS)if(e[slot]?.id==='searchlight'&&svHasRack(c,svRackParent(slot)))return true;return false;}
function svSearchOn(c){return c.alive&&c.svSearchEnabled===true&&svHasSearchlight(c);}
function svPackRack(c,slot){
 const item=c.equipment[slot],range=svRackRanges(c)[slot];if(!range)return null;
 item.rackCargo=c.cargo.splice(range.start,range.n);item.rackMounts={};
 for(const key of SV_RACK_MOUNTS[slot]){if(c.equipment[key])item.rackMounts[key]=c.equipment[key];c.equipment[key]=null;}
 c.equipment[slot]=null;return item;
}
function svInstallRack(c,slot,item){
 c.equipment[slot]=item;const r=svRackRanges(c)[slot],stored=item.rackCargo||[];
 c.cargo.splice(r.start,0,...Array.from({length:r.n},(_,i)=>stored[i]||null));
 for(const key of SV_RACK_MOUNTS[slot])c.equipment[key]=item.rackMounts?.[key]||null;
 delete item.rackCargo;delete item.rackMounts;
}
function svRackLoaded(item){return !!item?.rackCargo?.some(Boolean);}

function svExteriorTrunk(c){return ['coupe','sedan'].includes(c.spec.bodyClass);}
function svBaseCargo(c){return SURV_CARGO[c.spec.bodyClass]||4;}
function svRackRanges(c){let start=svBaseCargo(c);const result={};for(const slot of ['roof','trunkWeapon']){const n=SURV_ITEMS[c.equipment?.[slot]?.id]?.rackSlots||0;if(n){result[slot]={start,n};start+=n;}}return result;}
function svCargoLabel(c,index){const ranges=svRackRanges(c);for(const slot of ['roof','trunkWeapon']){const r=ranges[slot];if(r&&index>=r.start&&index<r.start+r.n)return (slot==='roof'?'Крыша ':'Деревенщина ')+(index-r.start+1);}return 'Ячейка '+(index+1);}
function svSlotAllowed(c,slot,item){const d=survDef(item);if(!d?.slots.includes(slot))return false;const parent=svRackParent(slot);if(parent&&!svHasRack(c,parent))return false;if(slot==='trunkFrame')return !svExteriorTrunk(c);if(slot==='trunkWeapon'&&item.id==='deckRack')return svExteriorTrunk(c);return true;}
const wing=['left','right'];
si('lightbar','Люстра LED','parts',['roof','rackBar'],'Дальность и ширина света ночью · отдельная кнопка · на крыше или багажнике');
si('shotgun','Дробовик','weapon',wing,'6 патронов · перезарядка по 1 / 0,5 с',{ammo:'shell',mag:6,delay:.65,reload:.5,range:185,spread:.25,damage:13,pellets:7,single:true});
si('sawn','Обрез’анн','weapon',wing,'2 патрона · широкий близкий залп',{ammo:'shell',mag:2,delay:.55,reload:2.3,range:125,spread:.39,damage:22,pellets:9});
si('rifle','Автомат','weapon',wing,'35 патронов · высокий темп',{ammo:'rifleAmmo',mag:35,delay:.11,reload:1.3,range:340,spread:.15,damage:4.5});
si('sniper','Снайперская винтовка','weapon',wing,'5 патронов · большая дистанция',{ammo:'sniperAmmo',mag:5,delay:1.25,reload:3.1,range:680,spread:.022,damage:26});
si('flame','Зажигалка','weapon',wing,'10 секунд на баллон · горение 10 секунд, 2 HP/с',{ammo:'gasCylinder',mag:10,delay:.2,reload:4.4,range:110,spread:.42,damage:2,flame:true});
si('rocket','Ракетница','super',['roof'],'4 самонаводящиеся ракеты · 12 в слоте',{ammo:'rocketAmmo',mag:4,delay:.75,reload:3.8,range:580,damage:59.8,spread:.04});
si('rail','Рельсотрон','super',['roof'],'Разгон 1 с · перезарядка 4 с · 20 выстрелов/АКБ',{energy:5,charge:1,delay:4,range:760,spread:0,damage:75});
si('minigun','Миниган','super',['roof'],'300 патронов · раскрутка стволов',{ammo:'miniAmmo',mag:300,delay:.045,reload:3.8,range:395,spread:.14,damage:3.4,spin:1.35});
si('lightning','Молния','super',['roof'],'3–4 разряда / 0,5 с · 20 с на АКБ',{energy:2.5,delay:.5,range:220,damage:24,area:true});
for(const [id,name,slot,absorb,dur,ram,slow,stay] of [
 ['hardhead','Твердолоб','front',.3,60,10,0],['rugbyhead','Регби Хэд','front',.5,50,10,0],['coffin','Гроб','front',.7,60,10,0],['heaven','Врата рая','front',1,100,20,.15],
 ['ironass','Железная жопа','rear',.3,60,5,0],['rugbyass','Регби Эсс','rear',.5,60,7,0],['grave','Могила','rear',.7,60,8,0],['hell','Врата ада','rear',1,90,10,.10],
 ['latch','Щеколда','side',.1,50,0,0],['private','Частная территория','side',.3,55,0,0],['hermit','Затворник','side',.6,110,0,0,true]
])si(id,name,'armor',slot==='side'?['sideL','sideR']:[slot],Math.round(absorb*100)+'% защиты · '+dur+' прочности'+(ram?' · таран +'+ram:'')+(slow?' · скорость −'+slow*100+'%':''),{absorb,dur,ram,slow,stay});
for(const [id,name,cap] of [['shell','Патроны дробовика',30],['rifleAmmo','Патроны автомата',90],['sniperAmmo','Патроны винтовки',25],['gasCylinder','Баллон',1],['rocketAmmo','Ракеты',12],['miniAmmo','Патроны минигана',300]])si(id,name,'other',[],'До '+cap+' в ячейке',{stack:cap});
for(const [id,name,charge,power,signal] of [['badBat','Плохой аккумулятор',55,0,0],['normalBat','Простой аккумулятор',100,0,0],['goodBat','Хороший аккумулятор',140,0,0],['strongBat','Усиленный аккумулятор',100,.10,.05],['zbsBat','АКБ ЗБС',150,.07,.08]])si(id,name,'parts',['battery'],(id==='badBat'?'40–70%':charge+'%')+' заряда'+(power?' · энергия +'+Math.round(power*100)+'%':'')+(signal?' · радары / прицел +' + Math.round(signal*100)+'%':''),{charge,power,signal});
for(const [id,name,liters,loss] of [['stockTank','Штатный бензобак',0,0],['wideTank','Широкий бензобак',10,2],['cistern','Цистерна',25,4],['bottomless','Бездонная горловина',50,8]])si(id,name,'parts',['tank'],liters?'+'+liters+' л · −'+loss+' км/ч':'Заводская ёмкость',{liters,loss});
for(const [id,name,range,accuracy,aim,color] of [['sight1','Воттудашка',340,.05,.05,'#ff4747'],['sight2','Попался',340,.07,.10,'#55ef74'],['sight3','Неуходи!',680,.10,.15,'#589bff']])si(id,name,'parts',['sight'],'Точность +'+accuracy*100+'% · автоаим '+aim*100+'%',{range,accuracy,aim,color});
for(const [id,name,color] of [['laserRed','Лазерный прицел · красный','#ff4242'],['laserGreen','Лазерный прицел · зелёный','#4dff65'],['laserBlue','Лазерный прицел · синий','#4a91ff']])si(id,name,'parts',['sight'],'Как «Попался»: точность +7% · автоаим +10% · точка до 40 м · луч затухает за 8 м · заметен противнику до 20 м',{range:340,accuracy:.07,aim:.10,laser:true,color});
si('locator1','Кто здесь?','parts',['locator'],'Предупреждение о наведении',{locator:true});si('locator2','Нетакуся 2.0','parts',['locator'],'Предупреждение · точность атак сзади −20%',{locator:true,jam:.2});
for(const [id,name,slot] of [['radar1','Радар врагов и АЗС','radar1'],['radar2','Радар бонусов и магазинов','radar2'],['radar3','Радар гаражей и тоннелей','radar3']])si(id,name,'parts',[slot],'Дальность обнаружения 700',{range:700});
for(const [id,name,slot,desc] of [['engineUp','Усиленный двигатель','engine','Ускорение +12%'],['gearUp','Усиленная КПП','gearbox','Ускорение +7%, скорость +5%'],['wheelUp','Усиленные колёса','wheels','Сцепление +12%'],['driveUp','Усиленные приводы','drive','Ускорение +6%']])si(id,name,'parts',[slot],desc);
for(const [id,name] of [['can','Канистра 20 л'],['repairkit','Ремкомплект'],['tirekit','Комплект шин']])si(id,name,'other',[],name);
function survItem(id,rand=iaGameRand){const d=SURV_ITEMS[id];if(!d)return null;const capacity=d.charge?(id==='badBat'?40+rand()*30:d.charge):0;return {id,n:d.stack||1,...(d.mag!=null?{ammo:d.mag}:{}),...(d.dur?{hp:d.dur}:{}),...(d.charge?{charge:capacity,sv29Capacity:capacity}:{}),...(id==='can'?{fuel:0}:{})};}
function survDef(item){return item?SURV_ITEMS[item.id]:null;}
function survFuel(c){return SURV_FUEL[c.spec.key]||[60,10,'Не уточнено','игровая оценка',true];}

const SURV_FUEL_LINKS={
 coupe:'https://e30-talk.com/Betriebsanleitung-E30.pdf', '180sx':'https://www.nengun.com/oem/nissan/180sx-rs13/180sx-january-1991-brochure',neon:'https://www.fueleconomy.gov/feg/noframes/14209.shtml',sedan:'https://autocatalogarchive.com/wp-content/uploads/2018/02/Ford-Focus-2005-UK.pdf',laurel:'https://www.drom.ru/catalog/nissan/laurel/specs/tank/',caprice:'https://dgv4.xr793.org/wp-content/uploads/2017/07/1987-Chevrolet-Caprice.pdf',wagon:'https://autocatalogarchive.com/wp-content/uploads/2019/07/Volvo-850-1996-INT.pdf',stagea:'https://www.drom.ru/catalog/nissan/stagea/15679/',squire:'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=5907',suv:'https://www.dezosmanuals.com/wp-content/uploads/2021/07/1995-Chevrolet-Tahoe-Suburban.pdf',prado:'https://www.drom.ru/catalog/toyota/land_cruiser_prado/specs/tank/',discovery:'https://topix.landrover.jlrext.com/topix/service/archive/71104/general%20data.pdf',pickup:'https://ontecojp.com/catalog/toyota/hilux-pick-up/1006915',f250:'https://charm.li/Ford/1985/F%20250%204WD%20Pickup%20V8-460%207.5L/Repair%20and%20Diagnosis/Specifications/Capacity%20Specifications/Fuel%20Tank/',granada:'https://autocatalogarchive.com/wp-content/uploads/2016/09/Ford-Granada-1981-NL-.pdf',van:'https://xr793.com/wp-content/uploads/2016/10/1981-Ford-Econoline.pdf',vanette:'https://comparedrives.com/en/cars/45788/',sprinter:'https://www.carmanual.org/OwnersManual/dodge/2004_dodge_sprinter.pdf','206':'https://peugeot-citroen.net/images/upload/206.pdf',yaris:'https://fcds.cs.put.poznan.pl/MyWeb/Zainteresowania/Samochody/Toyota/yaris99.pdf',pacer:'https://xr793.com/wp-content/uploads/2018/01/1976-AMC-Full-Line.pdf',vaz:'https://expertvaz.ru/wp-content/uploads/lib/VAZ_2105.pdf',gaz:'https://gaz24.info/wp/tehnycheskye-harakterystyky/',moskvich:'https://djvu.online/file/0uyEvKvCQkgWX'
};
// v24 additional equipment and dedicated mounting positions.
Object.assign(SURV_SLOTS,{window:'Оружие из окна',trunkFrame:'Рамка в багажнике (2 ячейки)',trunkWeapon:'Оружие в багажнике',suspension:'Подвеска'});
SURV_SLOTS.front='Передняя защита';SURV_SLOTS.rear='Задняя защита';SURV_SLOTS.sideL='Боковая защита · слева';SURV_SLOTS.sideR='Боковая защита · справа';
SURV_ITEMS.shotgun.slots=[...wing,'trunkWeapon'];SURV_ITEMS.sawn.slots=[...wing,'window'];
si('pistol','Пистолет','weapon',['window'],'Огонь из окна · точность −40%',{ammo:'pistolAmmo',mag:12,delay:.42,reload:1.5,range:120,spread:.16,damage:5});
si('smg','Пистолет-пулемёт','weapon',['trunkWeapon'],'Только задняя рамка · 2 секции багажника',{ammo:'pistolAmmo',mag:24,delay:.12,reload:1.65,range:185,spread:.22,damage:3.2});
si('pistolAmmo','Патроны пистолета / ПП','other',[],'60 в ячейке',{stack:60});
si('trunkFrame','Рамка для оружия','parts',['trunkFrame'],'Резервирует 2 ячейки · устанавливается до оружия');
si('trunkReserved','Занято рамкой','other',[],'Освободи рамку для возвращения ячейки',{internal:true});
for(const [id,name,torque,rpm,hp,fuel] of [['spitEngine','Вертел',1.25,1,1,1.11],['rpmEngine','Молния',1,1.20,1,1.07],['ponyEngine','Гордый пони',1,1,1.30,1.15],['ecoEngine','Экономист',.95,.94,.95,.75]])si(id,name,'parts',['engine'],'Момент '+Math.round((torque-1)*100)+'% · обороты '+Math.round((rpm-1)*100)+'% · мощность '+Math.round((hp-1)*100)+'% · расход '+Math.round((fuel-1)*100)+'%',{torque,rpm,hp,fuel});
si('stockSuspension','Стандарт','parts',['suspension'],'Штатный выворот колёс');
si('angleSuspension','Выворот','parts',['suspension'],'Выворот +30% на малой скорости · меньше радиус разворота',{steer:1.30});

si('fogBar','Люстра жёлтого света','parts',['roof','rackBar'],'Жёлтые противотуманные фары · отдельная кнопка · повышенная видимость в тумане');
si('owlBar','Сова','parts',['roof','rackBar'],'Янтарная люстра · немного повышает видимость сквозь метель и туман');
si('syncFire','Синхронизатор «Дуплет»','parts',['roof'],'Одинаковые пушки на обоих крыльях стреляют одновременно');
si('tankTurret','Оторванная башня танка','super',['roof'],'Добыча с босса · 50% автоприцел · 5 секунд',{ammo:'tankShellAmmo',mag:1,delay:5,reload:5,range:850,spread:.11,damage:60,rare:true});
si('tankShellAmmo','Танковые снаряды','other',[],'До 50 в ячейке · редкая добыча',{stack:50,rare:true});

// Test hit probability conditional on an actual swept car intersection.
const IA_HIT_ACCURACY={sniper:.70,rifle:.25,shotgun:.65,sawn:.80,smg:.35,minigun:.60};
for(const [id,accuracy] of Object.entries(IA_HIT_ACCURACY)){SURV_ITEMS[id].hitAccuracy=accuracy;SURV_ITEMS[id].desc+=' · Точность '+Math.round(accuracy*100)+'%';}
