'use strict';
// Survival expansion: persistent encounters, traversable structures, weather and customization.
// Automatic climate: the first extreme observed in a territory fixes its
// climate for this run. Opposite extremes require at least one intervening
// territory, even if the weather has already returned to clear.
const SV25_WEATHER_POOL=['clear','rain','storm','snow','heat','fog','blizzard'];
function sv25Extreme(w){return w==='snow'||w==='blizzard'||w==='heat';}
function sv25WeatherAllowed(r,w){
 if(r?.map?.desert&&w!=='clear'&&w!=='heat')return false;if(w==='fog')return !!r&&r.hour>=5&&r.hour<9;if(w==='blizzard'){if(!r?.sv25SnowPreviousVisit)return false;w='snow';}if(!SV25_WEATHER_POOL.includes(w))return false;if(!sv25Extreme(w)||!r?.id)return true;
 const history=r.sv25ClimateMaps,opposite=w==='snow'?'heat':'snow';
 if(history?.[r.id]===opposite||history?.[r.sv25ClimatePrevious]===opposite)return false;
 if(r.sv25ClimateLast===opposite&&(r.sv25ClimateVisit||0)-(r.sv25ClimateLastVisit||0)<2)return false;
 // A known connected territory cannot acquire the opposite climate.
 return !r.map?.objects?.some(o=>o.type==='tunnel'&&history?.[o.target]===opposite);
}
function sv25NextWeather(r=customRun){const rest=SV25_WEATHER_POOL.filter(w=>w!=='clear'&&sv25WeatherAllowed(r,w));return !rest.length||iaGameRand()<.40?'clear':svPick(rest);}
function sv25RecordExtreme(r,w){
 if(!r.id||!sv25Extreme(w))return;if(w==='blizzard')w='snow';if(w==='snow')r.sv25SnowThisVisit=true;
 (r.sv25ClimateMaps??=Object.create(null))[r.id]=w;r.sv25ClimateLast=w;r.sv25ClimateLastVisit=r.sv25ClimateVisit||1;
}
function sv25ClimateEnter(r){
 if(r.sv25ClimateMap===r.id)return;
 const previous=r.sv25ClimateMap;r.sv25SnowPreviousVisit=!!(previous&&r.sv25SnowThisVisit);r.sv25SnowThisVisit=false;r.sv25ClimatePrevious=previous;r.sv25ClimateMap=r.id;r.sv25ClimateVisit=(r.sv25ClimateVisit||0)+1;
 // Leave extreme precipitation/heat behind when travelling. A compatible
 // weather event can still start later in the new territory.
 if(r.map?.desert&&r.weather!=='clear'&&r.weather!=='heat')r.weather='clear';
 if((previous&&sv25Extreme(r.weather))||(r.weather!=='fog'&&!sv25WeatherAllowed(r,r.weather)))r.weather='clear';
 if(previous)r.v33WeatherWeights={[svWeather()]:1};
 sv25RecordExtreme(r,r.weather);
 if(!sv25WeatherAllowed(r,r.nextWeather))r.nextWeather=sv25NextWeather(r);
}
function sv25WeatherRoll(r){
 const w=sv25WeatherAllowed(r,r.nextWeather)?r.nextWeather:sv25NextWeather(r);
 r.weather=w;sv25RecordExtreme(r,r.weather);r.nextWeather=sv25NextWeather(r);r.weatherTimer=svRand(100,190);
}
function sv25WeatherTick(r){
 if(r.map?.desert){r.lastHour=r.hour;return;}
 if(r.hour<(r.lastHour??r.hour)){r.wetYesterday=!!r.wetDay;r.wetDay=false;r.morningRolled=false;}
 if(r.weather==='rain'||r.weather==='storm')r.wetDay=true;
 const morning=r.hour>=5&&r.hour<9;
 // Fog is a dawn event only; time jumps must not leave it active into noon.
 if(r.weather==='fog'){
  if(!morning){r.weather='clear';r.nextWeather=sv25NextWeather(r);r.weatherTimer=svRand(100,190);}
  else r.weatherTimer=Math.min(r.weatherTimer,(9-r.hour)*120);
 }
 if(morning&&!r.morningRolled)r.morningRolled=true;
 r.lastHour=r.hour;
}
function sv25Shape(o){if(o.iaBigBuilding)return {w:336,h:105,kind:'shop'};if(o.iaPrivateGarage)return {w:40,h:66,kind:'garage',private:true};const r=MAP_OBJECTS[o.type]?.[1]||48;return o.role==='fuel'?{w:r*2.90,h:r*2.12,kind:'fuel'}:o.role==='garage'||o.type==='bigGarage'?{w:o.type==='bigGarage'?168:r*1.185,h:o.type==='bigGarage'?105:r*.975,kind:'garage',big:o.type==='bigGarage'}:o.role==='shop'?{w:r*2.37,h:r*1.86,kind:'shop'}:null;}
function sv711ObjectRadius(o){if(o.iaBigBuilding)return Math.hypot(336,105);if(o.iaRail)return o.iaRail/2+8;if(o.iaPrivateGarage)return Math.hypot(40,66);if(o.type==='wreck'){const {hx,hy}=iaWreckGeometry(o);return Math.hypot(hx,hy);}const r=MAP_OBJECTS[o.type]?.[1]||20;return o.role==='fuel'?Math.hypot(r*2.90+98,r*2.12+104):o.role==='hospital'?r*4:o.role==='police'?r*2:o.type==='bigGarage'?199:o.role==='garage'?r*1.535:o.role==='shop'?r*3.013:r;}
function sv711MarkerDistance(o){const b=sv25Shape(o);return (b?b.h+(o.role==='fuel'?65:0):(MAP_OBJECTS[o.type]?.[1]||20)*.62*sv713BuildingScale(o))+42;}
function sv25Local(o,x,y){const a=(o.rot||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a),dx=x-o.x,dy=y-o.y;return {x:dx*co+dy*si,y:-dx*si+dy*co};}
function sv25Inside(o,c){const b=sv25Shape(o);if(!b)return false;const p=sv25Local(o,c.x,c.y);return Math.abs(p.x)<b.w&&p.y>-b.h&&p.y<b.h+(b.kind==='garage'&&!b.private?37:0);}
function sv25Obstacles(o){
 if(o.iaRail){const hx=o.iaRail/2,hy=4;return [{x:o.x,y:o.y,a:o.rot*Math.PI/180,hx,hy,r:Math.hypot(hx,hy),height:7,custom:true,object:o}];}
 if(o.sv716Welcome)return o.sv716Mounted?[]:[{x:o.x,y:o.y,a:0,hx:83,hy:13,r:85,custom:true,object:o}];
 if(o.sv716Rocket)return [{x:o.x,y:o.y,a:o.rot*Math.PI/180,hx:15,hy:6,r:Math.hypot(15,6),custom:true,object:o}];

 if(o.v34ExitSign||o.type==='dryBush')return [];
 if(/^(truck|cabover)(Box|Tank)$/.test(o.type)){const t=iaParkedTruckParts(o);return [t,t.trailer].map(v=>({x:v.x,y:v.y,a:v.a,hx:v.spec.length/2,hy:v.spec.width/2,r:Math.hypot(v.spec.length/2,v.spec.width/2),custom:true,object:o}));}
 if(o.type==='bush')return [{x:o.x,y:o.y,r:MAP_OBJECTS.bush[1],visionR:MAP_OBJECTS.bush[1],noCollision:true,custom:true,object:o}];
 const b=sv25Shape(o);if(!b||b.kind==='shop')return [svObstacle(o)];
 const a=(o.rot||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
 const part=(x,y,hx,hy)=>({x:o.x+x*co-y*si,y:o.y+x*si+y*co,a,hx,hy,r:Math.hypot(hx,hy),custom:true,object:o});
 if(b.kind==='fuel')return [-.52,.52].map(s=>part(b.w*s,0,11,b.h-4));
 if(b.private)return [part(-b.w+2,0,3,b.h),part(b.w-2,0,3,b.h),part(0,-b.h+3,b.w,3)];
 if(b.big)return [part(-b.w+3,0,3,b.h),part(b.w-3,0,3,b.h),part(0,-b.h+3,b.w,3),part(-b.w+6,b.h-3,6,3),part(-b.w/3,b.h-3,4,3),part(b.w*2/3,b.h-3,b.w/3,4)];
 return [part(-b.w+3,0,3,b.h),part(b.w-3,0,3,b.h),part(0,-b.h+3,b.w,3),part(-b.w*.84,b.h-3,b.w*.16,3),part(b.w*.84,b.h-3,b.w*.16,3)];
}
function sv25Hidden(c){if(iaOptCombat&&(!c.lightsOff||!(Math.hypot(c.vx,c.vy)<32)))return false;return !!customRun?.map?.objects.some(o=>(o.iaPrivateGarage&&!o.destroyed&&sv25Inside(o,c)||o.type==='bush'&&Math.hypot(c.x-o.x,c.y-o.y)<MAP_OBJECTS.bush[1]*43/51))&&!!c.lightsOff&&Math.hypot(c.vx,c.vy)<32;}
function sv25PaintBuilding(g,o,label=false){
 const b=sv25Shape(o),bush=o.type==='bush',tower=o.type==='watchtower';if(!b&&!bush&&!tower)return false;
 g.save();g.translate(o.x,o.y);g.rotate((o.rot||0)*Math.PI/180);
 const box=(x,y,w,h,fill,stroke='#273133')=>{g.fillStyle=fill;g.fillRect(x,y,w,h);if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.strokeRect(x,y,w,h);}};
 const sign=(s,x,y,size=10,color='#ece9d8')=>{g.font='bold '+size+'px system-ui';g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);};
 if(bush){const r=MAP_OBJECTS.bush[1];g.drawImage(sv712BushSprite(),-r,-r,r*2,r*2);}
 else if(tower){box(-19,-19,38,38,'#8d8062');box(-14,-14,28,28,'#423e35');for(const x of [-13,13])for(const y of [-13,13])box(x-3,y-3,6,6,'#b4aa87');sign('▲',0,0,14);}
 else {const {w,h,kind}=b;box(-w-4,-h-4,w*2+8,h*2+8,'#6e7471');if(kind==='fuel'){box(-w-5,-h-5,w*2+10,h*2+10,'#444b50',null);sv712FuelMarks(g,w,h);for(const x of [-w*.52,w*.52]){box(x-11,-h+4,22,h*2-8,'#b4b2a2');box(x-7,-7,14,14,o.destroyed?'#2b2522':'#ddd7bc');box(x-6,-5,12,4,'#345764');box(x-2,2,4,3,'#c74d3e');g.strokeStyle='#252c2c';g.beginPath();g.arc(x+7,0,5,0,Math.PI);g.stroke();}for(const x of [-w*.52,w*.52])for(const y of [-h+5,h-5])box(x-4,y-4,8,8,'#b5b7ad');}
 else if(kind==='garage'){box(-w-5,h,w*2+10,b.private?5:39,'#84847b');if(!b.private)for(const x of [-w+4,w-4])box(x-4,h+30,8,8,'#d5c3a1');box(-w,-h,w*2,h*2,'#5a5b55');for(let x=-w+8;x<w-8;x+=18){box(x,-h+10,10,3,'#b69e5e',null);}box(-w,-h,w*2,6,'#8d8980');box(-w,-h,6,h*2,'#8d8980');box(w-6,-h,6,h*2,'#8d8980');if(b.big){box(-w,h-6,12,6,'#96988e');box(-w/3-4,h-6,8,6,'#96988e');box(w/3,h-8,w*2/3,8,'#696f72');for(let x=w/3+3;x<w;x+=9)box(x,h-7,2,6,'#a2aaa8',null);for(const x of [-w*2/3,0]){box(x-25,h-2,50,2,'#d4b84f',null);for(const y of [-h+16,h-18])box(x-31,y,2,14,'#b6ac85',null);}}else{box(-w,h-6,w*.32,6,'#96988e');box(w*.68,h-6,w*.32,6,'#96988e');for(let x=-w*.65;x<w*.65;x+=12)box(x,h-2,7,2,'#e1bf50',null);}}
 else{box(-w,-h,w*2,h*2,'#9c9b90');box(-w+5,-h+5,w*2-10,h*2-10,'#596b70');box(-w+8,h-13,w*2-16,10,'#214b59');for(let x=-w+11;x<w-8;x+=13)box(x,h-12,9,7,'#9cc9ce',null);box(-10,h-14,20,13,'#27404b');box(-w*.5,-h*.6,20,13,'#9caeab');sign(o.iaBigBuilding?'БОЛЬШОЕ ЗДАНИЕ':'МАГАЗИН',0,3,o.iaBigBuilding?18:10);}
 }
 g.restore();
 if(b&&b.kind!=='shop'&&(label||!customRun?.survival))sv25Roof(g,o,false);
 if(b&&!o.destroyed&&o.role!=='none'){const p=mapMarker(o);g.fillStyle='#edc652';g.beginPath();g.arc(p.x,p.y,10,0,TAU);g.fill();g.font='bold 11px system-ui';g.fillStyle='#18232b';g.textAlign='center';g.textBaseline='middle';g.fillText({fuel:'F',garage:'G',shop:'$'}[o.role]||'•',p.x,p.y);}
 return true;
}
function sv25Roof(g,o,fade){
 const b=sv25Shape(o);if(!b||b.kind==='shop'||o.destroyed)return;g.save();g.translate(o.x,o.y);g.rotate((o.rot||0)*Math.PI/180);const {w,h,kind}=b,ext=kind==='garage'?(b.private?5:37):8;
 g.globalAlpha=kind==='garage'&&fade&&v33Darkness()>.1?.05:svHeroRoof(o,fade);const grad=g.createLinearGradient(0,-h,0,h+ext);grad.addColorStop(0,kind==='fuel'?'#f2eee0':'#b9bdba');grad.addColorStop(.50,kind==='fuel'?'#d8e2dc':'#969b98');grad.addColorStop(1,kind==='fuel'?'#a7b2ac':'#6d7b79');
 if(settings.gfxShadows!==false&&!(typeof iaSolarEnabled==='function'&&iaSolarEnabled())){g.fillStyle='#26323365';g.fillRect(-w-1,-h+5,w*2+12,h*2+ext+7);}g.fillStyle=grad;g.fillRect(-w-6,-h-5,w*2+12,h*2+ext+5);g.strokeStyle=kind==='fuel'?'#c23b29':'#3f595b';g.lineWidth=6;g.strokeRect(-w-6,-h-5,w*2+12,h*2+ext+5);
 g.strokeStyle='#46565075';g.lineWidth=1.6;for(let x=-w+9;x<w;x+=16){g.beginPath();g.moveTo(x,-h);g.lineTo(x,h+ext);g.stroke();}
 if(kind==='garage'){g.fillStyle='#466b70';g.fillRect(-w+1,h-3,2*w-2,ext+1);g.strokeStyle='#b4ccca';g.lineWidth=2;for(let x=-w+8;x<w;x+=12){g.beginPath();g.moveTo(x,h+1);g.lineTo(x,h+ext-3);g.stroke();}if(b.big){g.strokeStyle='#e5be69';g.lineWidth=4;for(const x of [-w*2/3,0]){g.beginPath();g.moveTo(x-25,h+ext);g.lineTo(x+25,h+ext);g.stroke();}g.strokeStyle='#c04b3b';g.beginPath();g.moveTo(w/3,h+ext);g.lineTo(w-3,h+ext);g.stroke();}}
 else {g.fillStyle='#b93b32';g.fillRect(-w-4,h-2,w*2+8,8);g.fillStyle='#f9e5cb';for(let x=-w+7;x<w;x+=14)g.fillRect(x,h-1,7,5);}
 g.fillStyle=kind==='fuel'?'#892a27':'#273e42';g.font='900 '+(b.big?16:13)+'px system-ui';g.textAlign='center';g.fillText(kind==='fuel'?'АЗС':o.role==='dealer'?'АВТООБМЕН':b.big?'ГАРАЖ · 3 БОКСА':'ГАРАЖ',0,4);
 if(!fade&&kind==='garage'&&!b.private){g.font='bold 8px system-ui';g.fillStyle='#e9e9cb';g.fillText(b.big?'ВЪЕЗД   ВЪЕЗД   ЗАКРЫТО':'ВЪЕЗД',0,h+24);}g.restore();
}
function sv25Overlay(g){const m=customRun.map;svHeroDrawIntro(g);for(const o of m.objects){if(Math.hypot(o.x-view.cx,o.y-view.cy)>Math.hypot(view.w,view.h)/view.s+110)continue;if(sv25Shape(o))sv25Roof(g,o,sv25Inside(o,player));if(o.explodeAt){g.fillStyle='#ff934d';g.beginPath();g.arc(o.x,o.y,6+Math.sin(clock*10)*3,0,TAU);g.fill();}}

}
function sv25Prepare(m){if(!m.procedural){if(m.id===SURV_CITY&&iaGameRand()<.10)sv27HostagePrepare(m);return m;}if(!m.id.includes('-fort-')&&iaGameRand()<.55)return m;const d=mapDims(m),safe=(x,y)=>!m.objects.some(o=>Math.hypot(o.x-x,o.y-y)<(MAP_OBJECTS[o.type]?.[1]||20)+70)&&Math.hypot(x-m.spawn.x,y-m.spawn.y)>500;let anchor=null;for(let k=0;k<250;k++){const x=svRand(.15,.85)*d.w,y=svRand(.30,.85)*d.h;if(safe(x,y)&&['asphalt','dirt'].includes(svSurfaceType(m,x,y))){anchor={x,y};break;}}if(!anchor)return m;
 const roll=m.id.includes('-fort-')?.20:iaGameRand();if(roll>=.15&&roll<.30){const fortSafe=(x,y)=>x>220&&y>220&&x<d.w-220&&y<d.h-220&&Math.hypot(x-m.spawn.x,y-m.spawn.y)>500&&m.objects.every(o=>['tree','bush','cactus','dryBush'].includes(o.type)||Math.hypot(o.x-x,o.y-y)>sv711ObjectRadius(o)+220);if(!fortSafe(anchor.x,anchor.y)){anchor=null;for(let tries=0;tries<500;tries++){const x=svRand(.12,.88)*d.w,y=svRand(.12,.88)*d.h;if(fortSafe(x,y)&&['asphalt','dirt'].includes(svSurfaceType(m,x,y))){anchor={x,y};break;}}if(!anchor)return m;}}if(roll<.05){m.bossSpawn=anchor;m.plot='Тяжёлый гул';}
 else if(roll<.15&&sv27HostagePrepare(m)){}
 else if(roll<.30){m.objects=m.objects.filter(o=>!['tree','bush','cactus','dryBush'].includes(o.type)||Math.hypot(o.x-anchor.x,o.y-anchor.y)>205+sv711ObjectRadius(o));m.plot='Укреплённая территория';const f=m.id.includes('-fort-')?m.id.split('-').at(-2):svPick(['law','snp','scav']);for(const s of [-1,1])for(const t of [-1,1])m.objects.push({id:uid(),type:'watchtower',x:anchor.x+s*145,y:anchor.y+t*145,rot:0,role:'none'});for(const s of [-1,1])for(let k=-2;k<=2;k++){m.objects.push({id:uid(),type:'barrier',x:anchor.x+s*145,y:anchor.y+k*45,rot:90,role:'none'});}m.zones.push({id:'fort',faction:f,x:anchor.x-110,y:anchor.y-110,w:220,h:220,count:3,strength:1.15,vision:750,home:anchor,fort:true});}
 else if(roll<.65){m.plot='Чужая добыча';m.objects.push({id:uid(),type:'wreck',...anchor,rot:25,role:'none'});m.zones.push({id:'story-scav',faction:'scav',x:anchor.x-170,y:anchor.y-170,w:340,h:340,count:4,strength:1,vision:440,home:anchor,story:true});m.storyPeople=[];}
 else{m.plot='Брошенный груз';m.objects.push({id:uid(),type:'truckBox',...anchor,rot:40,role:'none'});m.objects.push({id:uid(),type:'repair',x:anchor.x-90,y:anchor.y+70,rot:0,role:'none'});}
 return m;
}
function sv25Transition(id){const r=customRun;if(r.hostage?.state==='escort'||r.map.hostage&&!['declined','rescued'].includes(r.map.hostage.state)||r.map.mystery)return id;if(id.includes('-fort-')||!id.startsWith('sv-gen-')||r.zoneCache?.[id]||r.map.bossSpawn||r.map.tankerEvent||r.map.storyPeople?.some(p=>!p.dead&&!p.inCar)||r.map.plot==='Укреплённая территория'||iaGameRand()>=.15)return id;const depth=Number(id.split('-').at(-1)),key='sv-highway-tanker-'+depth;const m=svGenerateHighway(key,r.id);m.name='Шоссе · Цистерна';m.tankerEvent=true;m.zones=[];m.v34ExitTarget=id;r.generated[key]=m;const exit=r.map.objects.find(o=>o.type==='tunnel'&&o.target===id);if(exit)exit.target=key;const destination=r.generated[id];const back=destination?.objects.find(o=>o.type==='tunnel'&&o.target===r.id);if(back)back.target=key;return key;}
function sv25TestTank(){const r=customRun;if(r.root!==SURV_RANGE)return;const old=cars.find(v=>v.bossTank);if(old){cars=cars.filter(v=>v!==old);survLoot=survLoot.filter(v=>v.car!==old);return;}const m=r.map;m.bossSpawn={x:Math.min(W-120,player.x+300),y:Math.min(H-120,player.y+210)};sv25Enter(m,false);delete m.bossSpawn;}
function sv25Enter(m,saved){if(saved)return;
 if(m.bossSpawn){const p=m.bossSpawn,c=makeCar(90,p.x,p.y,0,'pickup');c.bossTank=true;c.spec={...c.spec,model:'Танк',length:136,width:68,mass:22000,armor:1};c.hp=c.maxHp=99;c.color='#626d47';c.turretA=0;c.nextTankShot=clock+5;c.lightsOff=true;survEquip(c);c.spec={...c.spec,length:136,width:68,mass:22000,armor:1};cars.push(c);shake=16;notify('ЗЕМЛЯ ДРОЖИТ · ТАНК');}
 if(m.storyPeople){const group=cars.filter(c=>c.zoneId==='story-scav');group.forEach((c,i)=>{c.storyParked=true;c.lightsOff=true;const h=c.zone.home,a=i*TAU/4; m.storyPeople.push({x:h.x+Math.cos(a)*50,y:h.y+Math.sin(a)*35,car:c.id,hp:14,a,dead:false,inCar:false});});}
 if(m.tankerEvent){const y=player.y-50*SV32_M,x=svHighwayCenter(m,y),a=Math.atan2(-100,svHighwayCenter(m,y-100)-x),c=makeCar(91,x,y,a,'pickup');c.tanker=true;
  // Mass throughout vehicleStep is in tonnes. Use a loaded truck drivetrain, not a 12,000-tonne pickup.
  c.spec={...c.spec,model:'Цистерна',length:100,width:52,mass:8,armor:2,engine:'truck',drive:'RWD',accel:500,speed:350,boost:350,torqueFactor:1.45,height:1.6,wheelbase:.66};c.cabType='cabover';c.trailerType='tank';c.color='#9babae';iaTankerTrailer(c);c.hp=100;c.driverHP=30;c.lightsOff=false;c.maxHp=100;c.barDetached=true;
  const speed=55/SPEED_KMH;c.vx=Math.cos(a)*speed;c.vy=Math.sin(a)*speed;iaTankerAlign(c);cars.push(c);notify('ЦИСТЕРНА · ОСТАНОВИ ВОДИТЕЛЯ');}
}
function sv25BossHide(c,dt){const boss=cars.find(v=>v.bossTank&&v.alive);if(!boss||c===boss||!c.faction)return false;const a=Math.atan2(c.y-boss.y,c.x-boss.x),d=Math.hypot(c.x-boss.x,c.y-boss.y);c.alert=false;c.lightsOff=true;c.hideControl=d>500&&svRayBlocked(boss.x,boss.y,c.x,c.y)?{gas:0,brake:.4,steer:0}:botSteer(c,clamp(c.x+Math.cos(a)*300,M+45,W-M-45),clamp(c.y+Math.sin(a)*300,M+45,H-M-45),dt,{speed:165,avoidCars:true});return true;}
function sv25TankDrive(c,dt){const target=player,angle=Math.atan2(target.y-c.y,target.x-c.x),d=Math.hypot(target.x-c.x,target.y-c.y);c.a+=clamp(angleDiff(angle,c.a),-dt*.75,dt*.75);const speed=d<(coopSurvActive()?120:25)?0:35/SPEED_KMH;const targetV=Math.abs(angleDiff(angle,c.a))<.6?speed:0;c.sv821Drive=targetV;const n=lerp(Math.hypot(c.vx,c.vy),targetV,1-Math.exp(-dt*7));c.vx=Math.cos(c.a)*n;c.vy=Math.sin(c.a)*n;c.x+=c.vx*dt;c.y+=c.vy*dt;}
function sv25Shell(c,a,target){const aim=target?Math.atan2(target.y-c.y,target.x-c.x):a,heading=a+clamp(angleDiff(aim,a)*.5,-.4,.4)+svRand(-.10,.10)*sv79AccuracySpread(),x=c.x+Math.cos(heading)*32,y=c.y+Math.sin(heading)*32;survFx.push({type:'flash',x,y,r:135,life:.12,max:.12,owner:c});survShots.push({type:'tankShell',c,x,y,a:heading,v:552.5,life:1.33/.85});survSound('rocket',x,y);}
function sv25ShellTick(p,dt){const q=survSegment(p.c,p.x,p.y,p.a,p.v*dt);p.x=q.x;p.y=q.y;p.life-=dt;if(q.hit||q.wall||q.person||p.life<=0){p.life=0;sv25Blast(p.x,p.y,p.c);if(q.wall)sv25PropHit(q.wallObject,60);}}
function sv25Blast(x,y,owner){survFx.push({type:'flash',x,y,r:200,life:.26,max:.26});spark(x,y,55,'#ff9345',260);for(let i=0;i<10;i++)smoke(x+(-25+iaVfxRand()*50),y+(-25+iaVfxRand()*50));for(const c of cars){if(c===owner||!c.alive)continue;const d=Math.hypot(c.x-x,c.y-y)/12;if(d<=10)damage(c,60*(d<=5?1:1-(d-5)/5),owner,{x,y,weapon:true,tankBlast:true});if(d>=10&&d<=20)c.stunnedUntil=clock+1;}if(Math.hypot(player.x-x,player.y-y)<240)shake=9;}
function sv25PropHit(o,n){if(!o||o.role!=='fuel'||o.destroyed)return;o.integrity=(o.integrity??100)-n;if(o.integrity<=0&&!o.explodeAt)o.explodeAt=clock+1.6;}
function sv25HitPerson(p,n,runover=false){if(p.dead)return;p.hp-=n;if(p.hp<=0){p.dead=true;if(p.sv717Zombie){sv718Burst(p,runover);p.grab=null;return;}const c=cars.find(v=>v.id===p.car);if(c){c.alive=false;c.hp=0;}spark(p.x,p.y,3,'#c8946b',15);}}
function iaTankerSpeedLimit(c){return (c.iaTankerAI?.aggression>0||c.iaTankerAI?.braked||c.iaTankerAI?.danger?92:c.iaTankerAI?.passed?65:55)/SPEED_KMH;}
function sv25TankerControl(c,dt){
 if(c.tankerStopped)return {gas:0,brake:0,steer:0};
 iaTruckWarnTick(c,player);
 const m=customRun.map,p=player,v=iaTankerTrailer(c),q=c.iaTankerAI??(c.iaTankerAI={offset:0,away:0}),lane=380/4;
 const co=Math.cos(c.a),si=Math.sin(c.a),dx=p.x-c.x,dy=p.y-c.y,rel=angleDiff(p.a,c.a),u=dx*co+dy*si,lateral=-dx*si+dy*co;
 const halfLong=(Math.abs(Math.cos(rel))*p.spec.length+Math.abs(Math.sin(rel))*p.spec.width)/2,halfSide=(Math.abs(Math.sin(rel))*p.spec.length+Math.abs(Math.cos(rel))*p.spec.width)/2;
 const front=u+Math.cos(rel)*p.spec.length/2, gap=u-halfLong-c.spec.length/2, same=Math.cos(rel)>.5;
 const danger=same&&gap>=-3&&gap<=3*SV32_M&&Math.abs(lateral)<halfSide+c.spec.width/2;
 if(danger&&(p.brakeLights>.12||(p.rawThrottle??0)<.08)&&!q.danger){
  const left=clamp(halfSide-lateral,0,halfSide*2),right=2*halfSide-left;
  q.aggression=(q.aggression||0)+1;q.away=left<=right?-1:1;q.avoidUntil=clock+1.15;
  if(!q.braked){q.braked=true;q.brakeUntil=clock+.1;}
  q.danger=true;
 }else if(!danger)q.danger=false;
 const tx=(v.x-c.x)*co+(v.y-c.y)*si,angle=angleDiff(v.a,c.a),extent=Math.abs(Math.cos(angle))*v.spec.length/2;
 const alongside=same&&front>=tx-extent&&front<=tx+extent&&Math.abs(lateral)<lane*2;
 if(alongside&&!q.alongside){q.enterAt=clock;q.wagSide=lateral<0?-1:1;}
 q.alongside=alongside;
 const wag=alongside&&clock-(q.enterAt??clock)>.12;
 q.wag=wag?Math.sin((clock-q.enterAt)*3.1):0;
 if(same&&q.prevFront<c.spec.length/2&&front>=c.spec.length/2&&Math.abs(lateral)<lane*2)q.passed=true;
 q.prevFront=front;
 const wanted=clock<(q.avoidUntil||0)?q.away*lane*.75:wag? q.wagSide*lane*clamp(.70+(q.aggression||0)*.05,.70,.95)*q.wag:0;
 q.offset=lerp(q.offset,wanted,1-Math.exp(-dt*4));
 const speed=Math.hypot(c.vx,c.vy),look=clamp(110+speed*.55,110,245),y=Math.max(100,c.y-look),x=svHighwayCenter(m,y)+(-si)*q.offset;
 const a=Math.atan2(y-c.y,x-c.x),err=angleDiff(a,c.a),forward=c.vx*co+c.vy*si,target=iaTankerSpeedLimit(c);
 return {gas:clock<(q.brakeUntil||0)?0:clamp((target+16-forward)/35,0,1),brake:clock<(q.brakeUntil||0)?.65:0,steer:clamp(err*2.1-(c.yawRate||0)*.32,-.85,.85)};
}
function sv25TankerHit(c,p,q){if(c.tankerStopped||c.tankerEscaped)return;if(p.sourceSlot==='window'){const token=p.iaShotToken??p,ai=c.iaTankerAI??(c.iaTankerAI={offset:0,away:0});if(ai.lastWindowShot===token)return;ai.lastWindowShot=token;ai.aggression=(ai.aggression||0)+1;if(iaGameRand()<.18)sv25StopTanker(c);return;}const local=sv25Local({x:c.x,y:c.y,rot:c.a*180/Math.PI},q.x,q.y);if(local.x>c.spec.length*.12&&local.x<c.spec.length*.53&&Math.abs(local.y)<c.spec.width*.54){c.driverHP-=p.damage;if(c.driverHP<=0)sv25StopTanker(c);}}
function sv25StopTanker(c){
 if(c.tankerStopped)return;
 const speed=Math.hypot(c.vx,c.vy);c.tankerStopped=true;c.driverHP=0;c.lightsOff=true;c.alert=false;c.targetedUntil=0;c.targetedBy=null;c.iaCoast={speed,initial:speed,distance:0,total:150*SV32_M,base:c.x-svHighwayCenter(customRun.map,c.y),sign:c.vy<0?-1:1};sv32LightCache.stamp=-1;
 if(speed<2)iaFinishTankerCoast(c);
}
function iaFinishTankerCoast(c){if(c.iaCoastDone)return;c.iaCoastDone=true;c.iaCoast=null;c.vx=c.vy=c.yawRate=0;if(c.trailer)c.trailer.vx=c.trailer.vy=0;
 const m=customRun.map;m.v34TankerWon=true;customRun.forecaster=true;
 if(!survLoot.some(q=>q.car===c&&q.tanker))survLoot.push({x:c.x,y:c.y,car:c,items:[survItem('zbsBat'),survItem('repairkit')],cash:svInt(5,10),fuel:280,weather:true,tanker:true});
 notify('ПОБЕДА · ЦИСТЕРНА ОСТАНОВЛЕНА\nВыход ищи слева по знаку',6500);
}
function iaTankerCoastTick(c,dt){
 const q=c.iaCoast;if(!q)return;
 const decel=q.initial*q.initial/(2*q.total),v=Math.max(0,q.speed-decel*dt),ds=Math.min(q.total-q.distance,(q.speed+v)*.5*Math.min(dt,q.speed/Math.max(.001,decel))),nx=c.x,ny=c.y;
 q.distance+=ds;q.speed=v;c.y+=q.sign*ds;const phase=q.distance/q.total,amp=380/4*.65*Math.sin(Math.PI*phase);
 c.x=svHighwayCenter(customRun.map,c.y)+q.base+amp*Math.sin(phase*TAU*2.5);
 c.vx=(c.x-nx)/Math.max(dt,.001);c.vy=(c.y-ny)/Math.max(dt,.001);if(ds>.05)c.a=Math.atan2(c.vy,c.vx);
 if(q.distance>=q.total-.05||v<.1)iaFinishTankerCoast(c);
}
function sv25LootActions(actions,p){if(p.tanker&&!p.claimed)csButton('Сесть в грузовик · 20 км',()=>sv27StartDelivery(p),actions);if(p.weather)csButton('Погодный сигнализатор',()=>{customRun.forecaster=true;p.weather=false;svRender();},actions);if(p.fuel>0)csButton('Забрать топливо',()=>{let n=Math.min(p.fuel,survCapacity(player)-customRun.fuel);customRun.fuel+=n;p.fuel-=n;for(const i of player.cargo){if(i?.id==='can'){n=Math.min(20-i.fuel,p.fuel);i.fuel+=n;p.fuel-=n;}}svRender();},actions);}
function sv25Tick(dt){const m=customRun.map;for(const o of m.objects)if(o.explodeAt&&clock>=o.explodeAt){o.explodeAt=0;o.destroyed=true;sv25Blast(o.x,o.y,null);notify('ВЗРЫВ АЗС');}
 for(const p of m.storyPeople||[]){if(p.dead||p.inCar)continue;const c=cars.find(v=>v.id===p.car);if(!c?.alive)continue;if(Math.hypot(player.x-p.x,player.y-p.y)<230&&!svRayBlocked(p.x,p.y,player.x,player.y))p.flee=true;if(p.flee){if(iaBoardCar(p,c,dt)){p.inCar=true;c.storyParked=false;c.alert=true;c.factionTarget=player;c.seenAt=clock;c.lastKnown={x:player.x,y:player.y};}}}
 for(const c of cars){if(!c.alive)continue;if(c.bossTank||c.equipment?.roof?.id==='tankTurret'){const t=c.bossTank?player:cars.filter(v=>svHostile(c,v)&&!survLineBlocked(c.x,c.y,v.x,v.y)).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];if(!t||c.bossTank&&t.spawnShield>0)continue;const a=Math.atan2(t.y-c.y,t.x-c.x);c.turretA=(c.turretA??c.a)+clamp(angleDiff(a,c.turretA??c.a),-dt*TAU/5.9,dt*TAU/5.9);if(c.bossTank&&clock>=c.nextTankShot&&Math.hypot(t.x-c.x,t.y-c.y)<850&&Math.abs(angleDiff(a,c.turretA))<.3&&!survLineBlocked(c.x,c.y,t.x,t.y)){c.nextTankShot=clock+5;sv25Shell(c,c.turretA,t);}}}
}
function sv25DrawTank(g,c){g.save();g.translate(c.x,c.y);g.rotate(c.a);g.scale(c.spec.length/108,c.spec.width/62);g.fillStyle='#1a221d';for(const y of [-29,19]){g.fillRect(-54,y,108,10);for(let x=-50;x<50;x+=7){g.fillStyle='#566057';g.fillRect(x,y+1,4,8);}}g.fillStyle='#66714c';g.fillRect(-48,-22,96,44);g.strokeStyle='#252e24';g.lineWidth=3;g.strokeRect(-48,-22,96,44);g.fillStyle='#344037';for(let x=-41;x<-12;x+=6)g.fillRect(x,-17,3,34);g.rotate((c.turretA??c.a)-c.a);g.fillStyle='#7c855c';g.beginPath();g.roundRect(-24,-20,50,40,7);g.fill();g.stroke();g.fillStyle='#575f42';g.fillRect(12,-4,56,8);g.fillStyle='#252c25';g.fillRect(59,-5,9,10);g.restore();if(!v34NightBars())sv25DrawTankTag(g,c);}
function sv25DrawTankTag(g,c){g.save();g.translate(c.x,c.y);g.rotate(-view.rotation);g.fillStyle='#212b2d';g.fillRect(-31,-48,62,5);g.fillStyle='#ee6853';g.fillRect(-31,-48,62*c.hp/99,5);g.restore();}
function iaTankerTrailer(c){
 if(c.trailer)return c.trailer;const len=250,dist=c.spec.length/2+3+len/2,v=makeCar(-c.id,c.x-Math.cos(c.a)*dist,c.y-Math.sin(c.a)*dist,c.a,'f250');v.spec={...v.spec,length:len,width:51,mass:15,armor:2};v.hp=v.maxHp=1000;v.truckTrailer=true;v.traffic=true;v.color='#b5bec4';v.vx=c.vx;v.vy=c.vy;c.trailer=v;return v;
}
function iaTankerAlign(c){const v=iaTankerTrailer(c),dist=c.spec.length/2+3+v.spec.length/2;v.a=c.a;v.x=c.x-Math.cos(c.a)*dist;v.y=c.y-Math.sin(c.a)*dist;v.hitchX=undefined;v.hitchY=undefined;v.vx=c.vx;v.vy=c.vy;}
function iaTankerPhysics(dt){
 for(const c of cars){if(!c.tanker||c.tankerEscaped)continue;const v=iaTankerTrailer(c);if(!c.tankerStopped){const sp=Math.hypot(c.vx,c.vy),cap=iaTankerSpeedLimit(c);if(sp>cap){c.vx*=cap/sp;c.vy*=cap/sp;}}updateHighwayTrailer(c,dt);const px=v.x,py=v.y;
  for(const o of cars){if(o===c||o.tanker||o.spawnShield>0)continue;const ox=v.vx,oy=v.vy;collide(v,o);c.vx+=(v.vx-ox)*.22;c.vy+=(v.vy-oy)*.22;v.hp=1000;v.alive=true;}
  // Obstacles contact the trailer independently; force is transferred to the tractor.
  const ax=v.x,ay=v.y;resolveObstacleCollisions(v);c.x+=(v.x-ax)*.35;c.y+=(v.y-ay)*.35;c.vx+=(v.x-px)*.3;c.vy+=(v.y-py)*.3;v.hp=1000;v.alive=true;
  if(c.tankerStopped&&!c.iaCoast){c.vx=c.vy=0;v.vx=v.vy=0;}else if(!c.tankerStopped){const sp=Math.hypot(c.vx,c.vy),cap=iaTankerSpeedLimit(c);if(sp>cap){c.vx*=cap/sp;c.vy*=cap/sp;}}const hitch=c.spec.length*.5+3;v.hitchX=c.x-Math.cos(c.a)*hitch;v.hitchY=c.y-Math.sin(c.a)*hitch;v.x=v.hitchX-Math.cos(v.a)*v.spec.length*.5;v.y=v.hitchY-Math.sin(v.a)*v.spec.length*.5;
 }
}
function sv25DrawTanker(g,c){if(c.tankerEscaped)return;iaTankerTrailer(c);drawHighwayTruck(g,c);}

const sv25Clock=document.createElement('div');sv25Clock.id='svClock';sv25Clock.hidden=true;document.body.append(sv25Clock);
const sv25Full=document.createElement('button');sv25Full.id='homeFull';sv25Full.textContent='⛶';sv25Full.title='Полноэкранный режим';sv25Full.setAttribute('aria-label',sv25Full.title);sv25Full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{alert('Открой игру в отдельном браузере для полноэкранного режима.');}};document.body.append(sv25Full);
let iaClockHudAt=0,iaClockHudW=0,iaClockHudH=0;
function sv25HUD(){sv25Full.hidden=state!=='menu'||menuScreen!=='home'||settingsOpen;const active=state==='playing'&&(customRun?.survival||customRun?.iaLab);sv25Clock.hidden=!active;if(!active)iaClockHudAt=0;if(active){const h=customRun.hour;iaHudText(sv25Clock,customRun.map.sv717Grave?'6:66':String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0')+(customRun.forecaster?' '+({clear:'☀',rain:'☂',storm:'ϟ',snow:'❄',fog:'≋',heat:'☀'}[customRun.nextWeather]||''):''));const now=performance.now();if(!settings.hudLayout?.[layoutOrientation()]?.svClock&&(!iaOptHud||now>=iaClockHudAt||view.w!==iaClockHudW||view.h!==iaClockHudH)){iaClockHudAt=now+100;iaClockHudW=view.w;iaClockHudH=view.h;const t=$('tachometer').getBoundingClientRect();iaHudStyle(sv25Clock,'left',t.left+4+'px');iaHudStyle(sv25Clock,'top',Math.max(4,t.top-19)+'px');}}
 if(state==='playing'){for(const id of ['svCargo','svWeapon','svBots','svLightControls','svClock','sportNotice','cassettePlayer']){const p=settings.hudLayout?.[layoutOrientation()]?.[id],el=$(id);if(p&&el){el.style.position='fixed';el.style.left=p.x*innerWidth+'px';el.style.top=p.y*innerHeight+'px';el.style.right='auto';el.style.bottom='auto';el.style.transform='scale('+p.sx+','+p.sy+')';el.style.transformOrigin='top left';}}}
}
function sv25Field(parent,label,id,type,opts){const f=document.createElement('div');f.className='field';const l=document.createElement('label');l.htmlFor=id;l.textContent=label;const el=document.createElement(type==='select'?'select':'input');el.id=id;if(type==='select'){for(const [v,n] of opts){const o=document.createElement('option');o.value=v;o.textContent=n;el.append(o);}}else el.type=type;f.append(l,el);parent.append(f);return el;}
const sv25Res=sv25Field($('settings-camera'),'Разрешение рендера (пропорции экрана сохранены)','renderPreset','select',[['auto','Авто / масштаб'],['854','480p'],['1280','720p'],['1600','900p'],['1920','1080p'],['2560','2K · 1440p']]);sv25Res.value=settings.renderPreset||'auto';sv25Res.onchange=()=>{settings.renderPreset=sv25Res.value;persistSettings();resize();};
const hudSection=document.createElement('div');hudSection.className='setting-section';hudSection.textContent='КАСТОМИЗАЦИЯ HUD';$('settings-controls').append(hudSection);
const tone=sv25Field($('settings-controls'),'Цвет HUD','hudTone','color');tone.value=settings.hudTone||'#8fc9d5';tone.oninput=()=>{settings.hudTone=tone.value;persistSettings();sv25StyleHUD();};
const design=sv25Field($('settings-controls'),'Дизайн HUD','hudDesign','select',[['classic','Классика'],['industrial','Индустриальный'],['minimal','Минимализм']]);design.value=settings.hudDesign||'classic';design.onchange=()=>{settings.hudDesign=design.value;persistSettings();sv25StyleHUD();};
function sv25StyleHUD(){document.body.dataset.hudDesign=settings.hudDesign||'classic';document.body.style.setProperty('--hud-tone',settings.hudTone||'#8fc9d5');for(const id of hudLayoutIds){const el=$(id);if(el)el.style.opacity=String((settings.hudOpacity?.[id]??100)/100);}}
const showCassette=sv25Field($('settings-sound'),'Показывать плеер в HUD','showCassette','checkbox');showCassette.checked=settings.showCassette!==false;showCassette.onchange=()=>{settings.showCassette=showCassette.checked;persistSettings();};
const names25={scoreBar:'Показатели',tachometer:'Тахометр',minimap:'Миникарта',pause:'Пауза',svCargo:'Багажник',svWeapon:'Оружие',svBots:'Боты',svLightControls:'Управление светом',svClock:'Часы',sportNotice:'Объявления',cassettePlayer:'Кассета'};
for(const [id,n] of Object.entries(names25)){if(!hudLayoutIds.includes(id))hudLayoutIds.push(id);const el=sv25Field($('settings-controls'),'Прозрачность · '+n,'hudOpacity-'+id,'range');el.min=20;el.max=100;el.step=5;el.value=settings.hudOpacity?.[id]??100;el.oninput=()=>{settings.hudOpacity??={};settings.hudOpacity[id]=Number(el.value);persistSettings();sv25StyleHUD();};}
sv25StyleHUD();
if(!settings.iaRadioPreset8124){if(!settings.radioURL)settings.radioURL='https://stream.zeno.fm/skbas6cdawctv';settings.iaRadioPreset8124=true;persistSettings();}
const radio=sv25Field($('settings-sound'),'Интернет-радио · прямая HTTPS-ссылка на аудиопоток','radioURL','url');radio.placeholder='https://…/stream';radio.value=settings.radioURL||'';const rb=document.createElement('button');rb.className='small-btn';rb.textContent='Сохранить и включить радио';$('settings-sound').append(rb);const radioStatus=document.createElement('small');$('settings-sound').append(radioStatus);
function sv25Radio(){const found=raceTracks.findIndex(t=>t.radio);if(found>=0)raceTracks.splice(found,1);if(settings.radioURL)raceTracks.push({name:'RADIO',radio:true,url:settings.radioURL});raceTrackIndex=Math.min(raceTrackIndex,raceTracks.length-1);}
rb.onclick=()=>{const s=radio.value.trim();try{if(s&&new URL(s).protocol!=='https:')throw Error();settings.radioURL=s;persistSettings();sv25Radio();if(s){raceMusicPaused=false;raceMusicUnlocked=true;selectRaceTrack(raceTracks.length-1-raceTrackIndex);radioStatus.textContent='Радио выбрано. Поток включится во время заезда.';}else{selectRaceTrack(-raceTrackIndex);radioStatus.textContent='Радио отключено.';}}catch{radioStatus.textContent='Нужна действительная HTTPS-ссылка именно на поток.';}};
sv25Radio();
const radioActions=document.createElement('div');radioActions.className='settings-buttons';
for(const [label,action] of [['Музыка игры',()=>{raceMusicPaused=false;raceMusicUnlocked=true;selectRaceTrack(-raceTrackIndex);radioStatus.textContent='Выбрана музыка игры.';}],['Выключить музыку в заезде',()=>{raceMusicPaused=true;raceSave();updateRaceMusic();radioStatus.textContent='Музыка выключена.';}],['Удалить станцию',()=>{radio.value='';rb.onclick();}]]){
 const b=document.createElement('button');b.type='button';b.className='small-btn';b.textContent=label;b.onclick=action;radioActions.append(b);
}
radioStatus.after(radioActions);
const sv25YellowBeam=(()=>{const cv=document.createElement('canvas');cv.width=groundLightBeam.width;cv.height=groundLightBeam.height;const g=cv.getContext('2d');g.drawImage(groundLightBeam,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#ffe188';g.fillRect(0,0,cv.width,cv.height);return cv;})();
// A real asphalt forecourt, independent of the roof and the pumps.
const sv712FuelCache=new WeakMap();
function sv712FuelCourts(m){
 let c=sv712FuelCache.get(m);if(c)return c;c=[];
 for(const o of m.objects||[]){if(o.role!=='fuel')continue;const b=sv25Shape(o),a=(o.rot||0)*Math.PI/180;c.push({o,b,a,co:Math.cos(a),si:Math.sin(a),w:b.w+98,h:b.h+104});}
 sv712FuelCache.set(m,c);return c;
}
function sv712FuelSurface(m,x,y){for(const c of sv712FuelCourts(m)){const dx=x-c.o.x,dy=y-c.o.y;if(Math.abs(dx*c.co+dy*c.si)<=c.w&&Math.abs(-dx*c.si+dy*c.co)<=c.h)return true;}return false;}
function sv712FuelArrow(g,x,y,dir=1){g.save();g.translate(x,y);g.scale(1,dir);g.fillStyle='#d6d8ce';g.beginPath();g.moveTo(-3,15);g.lineTo(3,15);g.lineTo(3,-2);g.lineTo(11,-2);g.lineTo(0,-17);g.lineTo(-11,-2);g.lineTo(-3,-2);g.closePath();g.fill();g.restore();}
function sv712FuelMarks(g,w,h){
 g.save();g.strokeStyle='#dcdbc3b0';g.lineWidth=2;g.setLineDash([11,10]);g.beginPath();for(const x of [-w*.78,0,w*.78]){g.moveTo(x,-h+6);g.lineTo(x,h-6);}g.stroke();g.setLineDash([]);for(const x of [-w*.78,0,w*.78])sv712FuelArrow(g,x,h*.65,-1);
 // Warning envelope two metres from each island's collision surface.
 const gap=2*SV32_M;g.strokeStyle='#f3cf65';g.lineWidth=2.5;g.setLineDash([8,5]);
 for(const x of [-w*.52,w*.52])g.strokeRect(x-11-gap,-h+4-gap,22+2*gap,2*(h-4+gap));
 g.setLineDash([]);g.restore();
}
function sv712PaintFuelCourts(g,m){
 for(const c of sv712FuelCourts(m)){const {o,w,h,a,b}=c;g.save();g.translate(o.x,o.y);g.rotate(a);g.fillStyle='#85857a';g.fillRect(-w-3,-h-3,2*w+6,2*h+6);g.fillStyle='#414851';g.fillRect(-w,-h,2*w,2*h);
 g.strokeStyle='#d7d8ccaa';g.lineWidth=2;g.beginPath();g.moveTo(-w+6,h-6);g.lineTo(-w+6,-h+6);g.lineTo(w-6,-h+6);g.lineTo(w-6,h-6);if(m.sv716Starter){for(const [l,r] of [[-w+6,-197],[-103,103],[197,w-6]]){g.moveTo(l,h-6);g.lineTo(r,h-6);}}else{g.moveTo(-w+6,h-6);g.lineTo(-w+40,h-6);g.moveTo(w-40,h-6);g.lineTo(w-6,h-6);}g.stroke();
 for(const x of [-w+50,w-50]){sv712FuelArrow(g,x,0,x<0?1:-1);sv712FuelArrow(g,m.sv716Starter?Math.sign(x)*150:x,h-30,x<0?1:-1);}
 if(!m.sv716Starter){g.fillStyle='#e0d6b7';for(let x=-34;x<34;x+=12)g.fillRect(x,h-14,6,11);}
 g.fillStyle='#d8d7c9';g.font='bold 11px system-ui';g.textAlign='center';g.fillText('ВЪЕЗД',m.sv716Starter?-150:-70,h-(m.sv716Starter?55:25));g.fillText('ВЫЕЗД',m.sv716Starter?150:70,h-(m.sv716Starter?55:25));g.restore();}
}
let sv712BushCanvas=null;
function sv712BushSprite(){
 if(sv712BushCanvas)return sv712BushCanvas;const c=sv712BushCanvas=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);g.scale(2.5,2.5);
 for(let i=0;i<24;i++){const a=i*2.399,r=8+(i%7)*5;g.fillStyle=['#25482e','#385f38','#47743f','#2b5636'][i%4];g.beginPath();g.ellipse(Math.cos(a)*r,Math.sin(a)*r,13+i%4*2,10+i%5,0,0,TAU);g.fill();}return c;
}
function sv712TunnelArt(g,o){
 // +X is the inward direction, matching the existing trigger and spawn.
 g.fillStyle='#414851';g.fillRect(-42,-67,127,134);
 const grad=g.createLinearGradient(-45,0,80,0);grad.addColorStop(0,'#070c12');grad.addColorStop(.38,'#121921');grad.addColorStop(1,'#414851');g.fillStyle=grad;g.fillRect(-45,-48,125,96);
 for(const s of [-1,1]){g.fillStyle='#565b58';g.beginPath();g.moveTo(-64,s*48);g.lineTo(-64,s*82);g.lineTo(80,s*62);g.lineTo(80,s*50);g.closePath();g.fill();g.strokeStyle='#a8aaa0';g.lineWidth=4;g.stroke();g.fillStyle='#c2b8a0';for(let x=-25;x<72;x+=24)g.fillRect(x,s*54-2,9,4);}
 g.fillStyle='#93968d';g.fillRect(-60,-76,37,152);g.fillStyle='#4b514f';g.fillRect(-22,-76,9,152);
 g.fillStyle='#20262b';g.fillRect(-19,-49,8,98);g.fillStyle='#ded4b8';for(let y=-43;y<=43;y+=21)g.fillRect(-15,y,4,8);
 g.strokeStyle='#d3d2be80';g.lineWidth=2;g.setLineDash([12,14]);g.beginPath();g.moveTo(15,0);g.lineTo(84,0);g.stroke();g.setLineDash([]);
}

// Separating axes for rectangular tread, hull and body regions.
function sv820Rect(c,x,y,hx,hy){const co=Math.cos(c.a),si=Math.sin(c.a);return {x:c.x+x*co-y*si,y:c.y+x*si+y*co,co,si,hx,hy};}
function sv820Overlap(a,b){for(const [x,y] of [[a.co,a.si],[-a.si,a.co],[b.co,b.si],[-b.si,b.co]]){const r=q=>q.hx*Math.abs(x*q.co+y*q.si)+q.hy*Math.abs(-x*q.si+y*q.co);if(Math.abs((a.x-b.x)*x+(a.y-b.y)*y)>=r(a)+r(b))return false;}return true;}
function sv820TankContact(t,c){
 if(!t.alive||c.bossTank||Math.hypot(t.x-c.x,t.y-c.y)>t.spec.length+c.spec.length)return false;
 const L=t.spec.length/2,B=t.spec.width/2,l=c.spec.length/2,b=c.spec.width/2,m=modelShapes[c.spec.shape];if(!m)return false;
 const tracks=[-1,1].map(s=>sv820Rect(t,0,s*B*.77,L,B*.18)),hull=sv820Rect(t,0,0,L*.89,B*.65),body=sv820Rect(c,0,0,l,b),hits=tracks.filter(q=>sv820Overlap(q,body));
 if(!hits.length)return false;
 if(c.alive&&Math.hypot(t.vx-c.vx,t.vy-c.vy)>5&&(c.sv820CrushAt??-99)<=clock){c.sv820CrushAt=clock+.32;damage(c,13+Math.min(10,Math.hypot(t.vx,t.vy)*.08),t,{x:hits[0].x,y:hits[0].y,tankBlast:true});}
 if(hits.length!==1||sv820Overlap(hull,body)||!['coupe','sedan','budget','wagon','hatch'].includes(c.spec.bodyClass))return false;
 const rearAllowed=['coupe','sedan','budget'].includes(c.spec.bodyClass),lo=rearAllowed?m.cabin[0]*l:-l,hi=m.cabin[1]*l;
 return !sv820Overlap(hits[0],sv820Rect(c,(lo+hi)/2,0,(hi-lo)/2,b));
}
// The track drivetrain sustains a pushing velocity even against locked wheels.
function sv821TankPush(t,c,nx,ny){
 if(!t.alive||c.bossTank||c.sv714Stock||!t.sv821Drive)return;
 const fx=Math.cos(t.a),fy=Math.sin(t.a),dot=fx*nx+fy*ny;if(dot<.42)return;
 const current=t.vx*fx+t.vy*fy,thrust=Math.min(t.sv821Drive,Math.max(current,t.sv821Drive*.76)),push=thrust*dot*.88;
 const v=c.vx*nx+c.vy*ny;if(v<push){c.vx+=nx*(push-v);c.vy+=ny*(push-v);}
 if(current<thrust){t.vx+=fx*(thrust-current);t.vy+=fy*(thrust-current);}
}
function sv820SetTime(r,h){if(r.root!==SURV_RANGE||r.map.sv717Grave)return;r.hour=(h%24+24)%24;r.svNightNumber=svNightNumberInitial(r.hour);updateHUD();}
