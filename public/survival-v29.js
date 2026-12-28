'use strict';
// Survival v29: viewport-limited perception, terrain relief and environmental systems.
function sv29WeatherVision(){return v33WeatherVision();}
// Precompute invariant camera transform once for a whole visibility pass.
function sv29ScreenRayBasis(c){
 const rotation=settings.cameraMode==='follow'?view.rotation:0,co=Math.cos(rotation),si=Math.sin(rotation),s=Math.max(.001,view.s),dx=c.x-view.cx,dy=c.y-view.cy;
 return {rotation,s,x:view.w/2+(dx*co-dy*si)*s,y:view.h/2+(dx*si+dy*co)*s,w:view.w,h:view.h};
}
function sv29ScreenRayFrom(b,a,factor=1){
 const {rotation,s,x,y,w,h}=b,ux=Math.cos(a+rotation)*s,uy=Math.sin(a+rotation)*s;
 const tx=ux>1e-6?(w-x)/ux:ux< -1e-6?-x/ux:Infinity,ty=uy>1e-6?(h-y)/uy:uy< -1e-6?-y/uy:Infinity;
 return Math.max(0,Math.min(tx,ty))*factor;
}
function sv29ScreenRay(c,a,factor=1){
 const rotation=settings.cameraMode==='follow'?view.rotation:0,co=Math.cos(rotation),si=Math.sin(rotation),s=Math.max(.001,view.s),dx=c.x-view.cx,dy=c.y-view.cy,
  x=view.w/2+(dx*co-dy*si)*s,y=view.h/2+(dx*si+dy*co)*s,ux=Math.cos(a+rotation)*s,uy=Math.sin(a+rotation)*s;
 const tx=ux>1e-6?(view.w-x)/ux:ux< -1e-6?-x/ux:Infinity,ty=uy>1e-6?(view.h-y)/uy:uy< -1e-6?-y/uy:Infinity;
 return Math.max(0,Math.min(tx,ty))*factor;
}
function sv29PointVisible(x,y){if(!player)return false;const dx=x-player.x,dy=y-player.y,len=Math.hypot(dx,dy);return sv32Sight(player,x,y);}
const sv29Hash=(x,y,n=0)=>{const v=Math.sin(x*127.1+y*311.7+n*74.7)*43758.5453123;return v-Math.floor(v);};
// A union of irregular overlapping organic patches, shared by rendering and collision.
function sv29Terrain(m){
 if(m.sv29Terrain)return m.sv29Terrain;
 const {cols,rows}=mapDims(m),cells=new Map(),water=[],mud=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=m.cells[j*cols+i];if(k!=='water'&&k!=='mud')continue;
  const p={i,j,k,x:(i+.5)*MAP_CELL+(sv29Hash(i,j,3)-.5)*7,y:(j+.5)*MAP_CELL+(sv29Hash(i,j,4)-.5)*7,rx:MAP_CELL*(.58+sv29Hash(i,j,5)*.09),ry:MAP_CELL*(.53+sv29Hash(i,j,6)*.13),phase:sv29Hash(i,j,7)*TAU};
  p.rads=Array.from({length:24},(_,n)=>1+.10*Math.sin(n*TAU/24*3+p.phase)+.045*Math.sin(n*TAU/24*7+p.phase*2));cells.set(j*cols+i,p);(k==='water'?water:mud).push(p);
 }
 // Connectivity uses the same cells as the overlapping water silhouettes.
 let group=0;for(const p of water){if(p.group)continue;p.group=++group;const stack=[p];while(stack.length){const a=stack.pop();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const i=a.i+dx,j=a.j+dy;if(i<0||i>=cols||j<0||j>=rows)continue;const b=cells.get(j*cols+i);if(b?.k==='water'&&!b.group){b.group=group;stack.push(b);}}}}
 // Non-enumerable cache keeps saves/maps small.
 Object.defineProperty(m,'sv29Terrain',{value:{cells,water,mud},configurable:true});return m.sv29Terrain;
}
function sv29InsidePatch(p,x,y,k=1){
 const dx=(x-p.x)/p.rx,dy=(y-p.y)/p.ry,a=(Math.atan2(dy,dx)+TAU)%TAU,t=a/TAU*24,i=Math.floor(t)%24,r=lerp(p.rads[i],p.rads[(i+1)%24],t-Math.floor(t));return Math.hypot(dx,dy)<=r*k;
}
function sv29PatchAt(m,x,y,kind){
 const {cols,rows}=mapDims(m),i=Math.floor(x/MAP_CELL),j=Math.floor(y/MAP_CELL),p=sv29Terrain(m);
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=i+dx,b=j+dy;if(a<0||a>=cols||b<0||b>=rows)continue;const q=p.cells.get(b*cols+a);if(q&&(!kind||q.k===kind)&&sv29InsidePatch(q,x,y))return q;}return null;
}
function sv29Ground(m,i,j){
 const {cols,rows}=mapDims(m),votes={};for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=i+dx,y=j+dy;if(x<0||x>=cols||y<0||y>=rows)continue;const k=m.cells[y*cols+x];if(!k||['water','mud'].includes(k))continue;votes[k]=(votes[k]||0)+1/(1+Math.hypot(dx,dy));}
 return Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0]||'grass';
}
function sv29Surface(m,x,y){
 const d=mapDims(m),cx=clamp(Math.floor(x/MAP_CELL),0,d.cols-1),cy=clamp(Math.floor(y/MAP_CELL),0,d.rows-1),k=m.cells[cy*d.cols+cx]||'grass';
 const p=sv29PatchAt(m,x,y,'water')||sv29PatchAt(m,x,y,'mud');
 if(m.v34Vector&&!p){
  if(typeof v34RoadSurfaceAt==='function')return v34RoadSurfaceAt(m,x,y)||'grass';
  for(const type of ['asphalt','dirt'])for(let rI=0;rI<m.roads.length;rI++){const r=m.roads[rI];if(r.type!==type)continue;const hw=r.width*.5;for(let i=1;i<r.p.length;i++)if(v34DistSeg(x,y,r.p[i-1],r.p[i])<hw)return type;}
  return 'grass';
 }
 return p?.k||(k==='water'||k==='mud'?sv29Ground(m,Math.floor(x/MAP_CELL),Math.floor(y/MAP_CELL)):k);
}
function sv29Path(g,patches,scale=1){
 g.beginPath();for(const p of patches){for(let n=0;n<24;n++){const a=n*TAU/24,r=p.rads[n]*scale,x=p.x+Math.cos(a)*p.rx*r,y=p.y+Math.sin(a)*p.ry*r;n?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();}
}
function sv29PaintTerrain(g,m){
 const t=sv29Terrain(m);for(const [list,kind] of [[t.mud,'mud'],[t.water,'water']]){
  if(!list.length)continue;g.save();sv29Path(g,list,1.09);g.fillStyle=kind==='water'?'#5b5544':'#665840';g.fill();g.strokeStyle=kind==='water'?'#706b5248':'#927d5940';g.lineWidth=1.4;g.stroke();
  sv29Path(g,list);g.fillStyle=kind==='water'?'#46514b':'#594938';g.fill();g.clip();
  for(const p of list){const {x,y,rx,ry,i,j}=p,grad=g.createRadialGradient(x-rx*.22,y-ry*.28,3,x,y,Math.max(rx,ry)*1.12);
   if(kind==='water'){grad.addColorStop(0,'rgba(126,151,141,.35)');grad.addColorStop(.55,'rgba(83,103,99,.25)');grad.addColorStop(1,'rgba(76,91,84,0)');}
   else{grad.addColorStop(0,'rgba(36,26,20,.40)');grad.addColorStop(.65,'rgba(72,52,37,.20)');grad.addColorStop(1,'rgba(72,52,37,0)');}
   g.fillStyle=grad;g.fillRect(x-rx*1.2,y-ry*1.2,rx*2.4,ry*2.4);
   for(let n=0;n<22;n++){const px=x+(sv29Hash(i,j,n*3+10)-.5)*rx*2,py=y+(sv29Hash(i,j,n*3+11)-.5)*ry*2;
    if(!sv29InsidePatch(p,px,py,.91))continue;g.fillStyle=kind==='water'?'#aab6a310':n%3?'#28221942':'#b49a7040';g.beginPath();g.ellipse(px,py,kind==='water'?2+sv29Hash(i,j,n)*6:2+sv29Hash(i,j,n)*3,kind==='water'?1:1.7,.2,0,TAU);g.fill();}
   if(kind==='mud'&&sv29Hash(i,j,77)>.60){const a=p.phase*.6;g.save();g.translate(x,y);g.rotate(a);g.lineCap='round';
    for(const off of [-9,9]){g.strokeStyle='#30271e52';g.lineWidth=4;g.beginPath();g.moveTo(-rx*.84,off-3);g.bezierCurveTo(-rx*.3,off+4,rx*.3,off-4,rx*.85,off+2);g.stroke();g.strokeStyle='#ab896d48';g.lineWidth=1.3;g.beginPath();g.moveTo(-rx*.7,off-3);g.quadraticCurveTo(0,off-1,rx*.7,off-1);g.stroke();}g.restore();}
  }g.restore();
 }
}
function sv29Reflections(g,now){
 if(settings.gfxReflections===false||!customRun?.map||customRun.map.builtin)return;
 const t=sv29Terrain(customRun.map),quality=v33Quality("Reflections"),radius=Math.hypot(view.w,view.h)/view.s,wet=['rain','storm'].includes(svWeather()),night=svNight();
 g.save();for(const p of t.water){if(Math.hypot(p.x-view.cx,p.y-view.cy)>radius+80||!v34DiskMayTouchView(p.x,p.y,1.2*Math.max(p.rx,p.ry)))continue;g.save();sv29Path(g,[p],.94);g.clip();
  const grad=g.createRadialGradient(p.x-p.rx*.2,p.y-p.ry*.22,0,p.x,p.y,Math.max(p.rx,p.ry));grad.addColorStop(0,night?'#b7cfdf18':'#d7e7dc36');grad.addColorStop(.3,'#eaf6ec19');grad.addColorStop(1,'#a9c4be00');g.fillStyle=grad;g.fillRect(p.x-p.rx,p.y-p.ry,p.rx*2,p.ry*2);
  g.strokeStyle=wet?'#c1d4d230':'#becfc21e';g.lineWidth=.75;for(let i=0;i<(quality===1?0:wet?quality*2:quality);i++){const px=p.x+(sv29Hash(p.i,p.j,i+41)-.5)*p.rx,py=p.y+(sv29Hash(p.i,p.j,i+50)-.5)*p.ry,phase=(now*.0015+i*.24+p.phase)%1;g.globalAlpha=1-phase;g.beginPath();g.ellipse(px,py,3+phase*14,1.3+phase*6,0,0,TAU);g.stroke();}g.restore();}
 g.restore();
}
function sv29InShade(c){return customRun.map.objects.some(o=>!o.destroyed&&sv25Shape(o)?.kind!=='shop'&&sv25Inside(o,c));}
function sv29Enter(r){
 r.wetness??=0;r.sv29Wind??={a:iaGameRand()*TAU,strength:.25+iaGameRand()*.75,target:iaGameRand()*TAU,timer:35};r.sv29StormClock??=0;r.sv29Push=null;r.sv29Raw=null;player.sv29Stuck=false;player.mudSink=0;
 if(r.map.id===SURV_RANGE)r.sv29Test=true;
}
function sv29WorldTick(r,dt){
 const w=svWeather(),wet=['rain','storm'].includes(w);r.wetness=clamp((r.wetness||0)+dt*(wet?.014:w==='heat'?-.008:-.0025),0,1);
 const wind=r.sv29Wind??(r.sv29Wind={a:iaGameRand()*TAU,strength:.6,target:0,timer:20});if(r.root===SURV_RANGE&&r.svRangeWind!=null){wind.a=wind.target=r.svRangeWind;wind.strength=wind.nextStrength=1;}else{wind.timer-=dt;if(wind.timer<=0){wind.target=iaGameRand()*TAU;wind.timer=svRand(20,50);wind.nextStrength=svRand(.15,1);}
 wind.a+=angleDiff(wind.target,wind.a)*dt*.13;wind.strength=lerp(wind.strength,wind.nextStrength??.6,Math.min(1,dt*.14));}
 if(w==='storm'){r.sv29StormClock=(r.sv29StormClock||0)+dt;if(r.sv29StormClock>=60){r.sv29StormClock-=60;for(const c of cars){if(!c.alive||!Object.values(c.equipment||{}).some(i=>['rail','lightning'].includes(i?.id))||iaGameRand()>=.4)continue;for(const item of [c.equipment?.battery,...(c.cargo||[])]){const d=survDef(item);if(d?.charge)item.charge=item.id==='badBat'?clamp(item.sv29Capacity??d.charge,40,70):d.charge;}c.sv29Charged=true;r.thunder=.45;survFx.push({type:'bolt',x:c.x-22,y:c.y-95,tx:c.x,ty:c.y,life:.45,max:.45,owner:c});spark(c.x,c.y,12,'#b8dfff',80);if(c===player)notify('УДАР МОЛНИИ · АКБ ЗАРЯЖЕНЫ · +60% К СЛЕДУЮЩЕМУ УДАРУ');svThunder();}}}else r.sv29StormClock=0;
}
function sv29WindBullet(p,dt){const wind=customRun?.sv29Wind;if(!wind||p.travel<12)return;p.a+=Math.sin(wind.a-p.a)*wind.strength*(['rain','storm'].includes(svWeather())?.19:.09)*dt*clamp(p.travel/180,0,2);}
function sv29Lightning(c,d,bd,bat){
 const radius=d.range*(['rain','storm'].includes(svWeather())?1.35:1),damageValue=d.damage*(1+(bd?.power||0))*(1+(c.sv29CriticalFire||0)),n=3+Math.floor(iaGameRand()*2)+(bat?.id==='zbsBat'?1:0),hit=new Set(),wetGroups=new Set(),m=customRun.map;
 const targets=cars.filter(v=>v!==c&&v.alive&&Math.hypot(v.x-c.x,v.y-c.y)<radius*sv79Detection()&&!survLineBlocked(c.x,c.y,v.x,v.y)).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));
 const arc=(x,y,tx,ty)=>survFx.push({type:'bolt',x,y,tx,ty,life:.26,max:.26,owner:c});
 for(let i=0;i<n;i++){const a=iaGameRand()*TAU,r=svRand(30,radius),v=targets.length&&i<2&&(svWeather()!=='blizzard'||iaGameRand()<.4)?targets[i%targets.length]:null,tx=v?.x??c.x+Math.cos(a)*r,ty=v?.y??c.y+Math.sin(a)*r;
  arc(c.x,c.y,tx,ty);if(v){if(v.tanker){const x=v.x+Math.cos(v.a)*70,y=v.y+Math.sin(v.a)*70;if(!survLineBlocked(c.x,c.y,x,y))sv25StopTanker(v);}else{survWeaponDamage(c,v,damageValue,{x:tx,y:ty});hit.add(v);}}
  if(!m.builtin){const p=sv29PatchAt(m,tx,ty,'water');if(p)wetGroups.add(p.group);}
 }
 if(!m.builtin){for(const p of sv29Terrain(m).water){if(Math.hypot(p.x-c.x,p.y-c.y)<=radius+Math.min(p.rx,p.ry)&&!survLineBlocked(c.x,c.y,p.x,p.y))wetGroups.add(p.group);}
  for(const v of cars){if(v===c||!v.alive||hit.has(v))continue;const patch=sv29PatchAt(m,v.x,v.y,'water');if(patch&&wetGroups.has(patch.group)){arc(patch.x,patch.y,v.x,v.y);if(v.tanker)sv25StopTanker(v);else survWeaponDamage(c,v,damageValue*.75,{x:v.x,y:v.y});hit.add(v);}}
 }
}
function sv29PrepareControl(r,ctrl,dt){
 r.sv29Raw={...ctrl};if(r.fuel<=.01){const can=player.cargo?.find(i=>i?.id==='can'&&i.fuel>.01);if(can){const amount=Math.min(can.fuel,survCapacity(player));r.fuel=amount;can.fuel-=amount;notify('ТОПЛИВО ИЗ КАНИСТРЫ');}}
 if(r.fuel<=.01){ctrl.gas=0;ctrl.boost=false;}
 if(r.sv29Push){ctrl.gas=ctrl.brake=ctrl.handbrake=0;ctrl.boost=false;}
}
function sv29Stop(c,dt){c.vx*=Math.exp(-9*dt);c.vy*=Math.exp(-9*dt);c.yawRate=0;c.throttle=0;c.rpm=880;c.brakeLights=0;c.x+=c.vx*dt;c.y+=c.vy*dt;}
function sv29PushTick(c,dt){
 const r=customRun,p=r.sv29Push,ctrl=r.sv29Raw||{};p.time+=dt;p.cool=Math.max(0,p.cool-dt);
 const gas=(ctrl.gas||0)>.25,brake=(ctrl.brake||0)>.25,pressed=gas&&!p.gas? 'gas':brake&&!p.brake?'brake':null;p.gas=gas;p.brake=brake;
 if(pressed){if(pressed===p.next&&p.cool<=0){p.next=p.next==='gas'?'brake':'gas';p.cool=.30;p.speed=Math.min(25,p.speed+11);p.steps++;p.feedback='✓';}else {p.speed*=.55;p.feedback='РИТМ';}}
 c.a+=clamp(ctrl.steer||0,-1,1)*dt*.65;c.vx=Math.cos(c.a)*p.speed;c.vy=Math.sin(c.a)*p.speed;c.x+=c.vx*dt;c.y+=c.vy*dt;p.speed*=Math.exp(-1.6*dt);c.throttle=0;c.rpm=0;c.yawRate=0;
 if(c.sv29Stuck&&p.steps>=6){c.mudSink=Math.max(0,c.mudSink-.8);c.sv29Stuck=false;c.sv29Escape=7;notify('МАШИНА ВЫБРАЛАСЬ ИЗ ГРЯЗИ');r.sv29Push=null;clearInput();}
 if(r.fuel>.01&&!c.sv29Stuck&&p.reason==='fuel'){r.sv29Push=null;clearInput();}
}
function sv29VehicleTick(c,ctrl,dt){
 const r=customRun,w=svWeather(),isPlayer=c===player;
 if(c.bossTank||c.tanker||c.storyParked)return false;
 if(c.sv29Breakdown>0){c.sv29Breakdown=Math.max(0,c.sv29Breakdown-dt);c.sv29Temp=Math.max(0,c.sv29Temp-dt*9);sv29Stop(c,dt);if(isPlayer&&c.sv29Breakdown===0)notify('ДВИГАТЕЛЬ ОСТЫЛ');return true;}
 if(w==='heat'){
  const shade=sv29InShade(c),speed=Math.hypot(c.vx,c.vy),temp=c.sv29Temp||0;
  if(!isPlayer&&temp>67){const shelters=r.map.objects.filter(o=>!o.destroyed&&['fuel','garage'].includes(sv25Shape(o)?.kind)).sort((a,b)=>Math.hypot(c.x-a.x,c.y-a.y)-Math.hypot(c.x-b.x,c.y-b.y));if(shade||temp>82||!shelters.length||Math.hypot(shelters[0].x-c.x,shelters[0].y-c.y)>350){ctrl.gas=0;ctrl.brake=speed>5?.75:0;}else Object.assign(ctrl,botSteer(c,shelters[0].x,shelters[0].y,dt,{speed:70,boost:false,avoidCars:true}));}
  c.sv29Temp=clamp(temp+dt*(shade?-11:(ctrl.gas||0)>.84?4.8:(ctrl.gas||0)>.55?1.25:speed<9?-8:-3.2),0,100);
  if(c.sv29Temp>=70){if(temp<70&&isPlayer)notify('ПЕРЕГРЕВ · СБРОСЬ ГАЗ ИЛИ ПОД НАВЕС');if(iaVfxRand()<dt*13){const x=c.x+Math.cos(c.a)*c.spec.length*.39,y=c.y+Math.sin(c.a)*c.spec.length*.39;particles.push({x,y,vx:(iaVfxRand()-.5)*18,vy:(iaVfxRand()-.5)*18,life:1.3,max:1.3,size:5+iaVfxRand()*4,tire:true,engine:true,smoke:true,dark:false});}}
  if(c.sv29Temp>=100){c.sv29Breakdown=12;c.hp=Math.max(0,c.hp-10);if(c.hp<=0){c.alive=false;noteElimination(c);}if(isPlayer){r.sv29Push=null;notify('МОТОР ЗАКИПЕЛ · 12 СЕК · −10% HP');}sv29Stop(c,dt);return true;}
 }else c.sv29Temp=Math.max(0,(c.sv29Temp||0)-dt*12);
 c.sv29Escape=Math.max(0,(c.sv29Escape||0)-dt);
 if(c.spec.drive==='AWD'&&!c.svAwdMudTrap&&c.sv29Stuck){c.sv29Stuck=false;c.mudSink=0;if(isPlayer&&r.sv29Push?.reason==='mud'){r.sv29Push=null;clearInput();}}
 if((c.mudSink||0)>.96&&(c.spec.drive==='AWD'?c.svAwdMudTrap&&Math.hypot(c.vx,c.vy)<5:c.svMonoMudTrap)&&!c.sv29Escape&&!c.sv29Stuck){c.sv29Stuck=true;c.sv29StuckTime=isPlayer?Infinity:svRand(14,24);if(isPlayer)notify('ЗАСТРЯЛ В ГРЯЗИ · НУЖНО ТОЛКНУТЬ');}
 if(isPlayer&&r.sv29Push){sv29PushTick(c,dt);return true;}
 if(c.sv29Stuck){if(!isPlayer){c.sv29StuckTime-=dt;if(c.sv29StuckTime<=0){c.sv29Stuck=false;c.mudSink=0;c.sv29Escape=8;c.vx=Math.cos(c.a)*22;c.vy=Math.sin(c.a)*22;return false;}}sv29Stop(c,dt);return true;}
 if(isPlayer&&r.fuel<=.01){sv29Stop(c,dt);return true;}
 return false;
}
function sv29PushHit(){const r=customRun,p=r?.sv29Push;if(!p)return;p.lastHit=clock;p.hits++;if(p.hits>=3){player.hp=0;player.alive=false;r.sv29Push=null;noteElimination(player);notify('ВОДИТЕЛЬ ПОД ОБСТРЕЛОМ · ПОТРАЧЕНО');}else notify('ПОПАДАНИЕ В ВОДИТЕЛЯ · '+p.hits+'/3');}
const sv29Panel=document.createElement('div');sv29Panel.id='sv29Status';sv29Panel.hidden=true;sv29Panel.innerHTML='<div id="sv29Telemetry"><span title="Температура двигателя" aria-label="Температура двигателя"><i class="sv-icon-engine"></i><b id="svTempValue">0%</b></span><span title="Ветер"><i class="sv-icon-wind"></i><b id="svWindValue">—</b></span><span title="Брутальность">😈 <b id="svBrutValue">100</b></span><span id="svWeatherIcon" title="Погода"></span><span title="Деньги">$<b id="svMoneyValue">0</b></span><span id="svChargeIcon" hidden>⚡+60%</span></div><button id="sv29PushButton" hidden>ТОЛКНУТЬ</button><small id="sv29PushPrompt" hidden></small>';document.body.append(sv29Panel);
$('sv29PushButton').onclick=()=>{const r=customRun;if(!r?.survival||!player.alive||player.sv29Breakdown>0)return;if(r.sv29Push){r.sv29Push=null;clearInput();return;}if(r.fuel<=.01||player.sv29Stuck){r.sv29Push={reason:player.sv29Stuck?'mud':'fuel',next:'gas',cool:0,time:0,speed:0,steps:0,hits:0,gas:false,brake:false,feedback:''};clearInput();}};
let svMiniHudAt=0,svMiniHudW=0,svMiniHudH=0;
function sv29HUD(){
 const active=state==='playing'&&matchMode==='custom'&&customRun?.survival&&player.alive&&!customServiceOpen;sv29Panel.hidden=!active;if(!active){svMiniHudAt=0;return;}
 const r=customRun,c=player,p=r.sv29Push,w=svWeather(),wind=r.sv29Wind,hot=c.sv29Temp||0;
 const text=$('sv29Telemetry'),now=performance.now();if(now>=svMiniHudAt||view.w!==svMiniHudW||view.h!==svMiniHudH){svMiniHudAt=now+160;svMiniHudW=view.w;svMiniHudH=view.h;
  const map=$('minimap').getBoundingClientRect();iaHudStyle(sv29Panel,'left',map.left+'px');iaHudStyle(sv29Panel,'top',map.bottom+3+'px');iaHudStyle(sv29Panel,'width',map.width+'px');iaHudStyle(sv29Panel,'opacity',String(settings.hudOpacity?.minimap==null?1:settings.hudOpacity.minimap/100));
  iaHudText($('svTempValue'),c.sv29Breakdown>0?Math.ceil(c.sv29Breakdown)+'с':Math.round(hot)+'%');iaHudText($('svWindValue'),wind?['→','↘','↓','↙','←','↖','↑','↗'][Math.round((wind.a+TAU)%TAU/(TAU/8))%8]+' '+Math.round(wind.strength*20)+' км/ч':'—');iaHudText($('svBrutValue'),sv32Brut(c));
  const weather=$('svWeatherIcon');iaHudText(weather,({clear:'☀',rain:'☔',storm:'⛈',snow:'❄',blizzard:'❄≋',fog:'≋',heat:'🌡'})[w]||'☀');weather.title=({clear:'Ясно',rain:'Дождь',storm:'Гроза',snow:'Снег',blizzard:'Метель',fog:'Туман',heat:'Жара'})[w]||'Погода';iaHudText($('svMoneyValue'),r.money||0);$('svChargeIcon').hidden=!c.sv29Charged;text.classList.toggle('hot',hot>=70||c.sv29Breakdown>0);
 }
 const btn=$('sv29PushButton'),prompt=$('sv29PushPrompt');btn.hidden=!(p||c.sv29Stuck||r.fuel<=.01)||c.sv29Breakdown>0;btn.textContent=p?'СЕСТЬ В МАШИНУ':'ТОЛКНУТЬ';prompt.hidden=!p;if(p)prompt.textContent=(p.cool>0?'ЖДИ…':p.next==='gas'?'НАЖМИ ГАЗ':'НАЖМИ ТОРМОЗ')+' · '+(p.reason==='mud'?Math.min(6,p.steps)+'/6':'РУЛИ К АЗС')+' · '+p.hits+'/3';
}
function sv29DrawWorld(g){if(!customRun.sv29Push)return;const c=player,gap=c.spec.length*.5+12;g.save();g.translate(c.x-Math.cos(c.a)*gap,c.y-Math.sin(c.a)*gap);g.rotate(c.a);g.strokeStyle='#313b42';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(-5,-4);g.lineTo(2,-4+Math.sin(clock*10)*2);g.moveTo(-5,4);g.lineTo(2,4-Math.sin(clock*10)*2);g.stroke();g.fillStyle='#727f6b';g.fillRect(-3,-5,7,10);g.fillStyle='#d7b191';g.beginPath();g.arc(4,0,3,0,TAU);g.fill();g.restore();}
function sv29Ambience(){
 if(!settings.soundEnabled||!audioCtx||audioCtx.state!=='running'||!audioMaster||state!=='playing'||matchMode!=='custom'||!customRun?.survival)return;
 const now=audioCtx.currentTime,r=customRun;if((r.sv29AmbientAt||0)>now)return;
 r.sv29AmbientAt=now+(1.5+iaAudioRand()*(3.3-1.5));const grass=['grass','dirt','mud'].includes(svSurfaceType(r.map,player.x,player.y)),nearBush=r.map.objects.some(o=>['bush','tree'].includes(o.type)&&Math.hypot(o.x-player.x,o.y-player.y)<170);
 try{if(nearBush&&svNight()&&!['storm','snow'].includes(svWeather())){for(let i=0;i<3;i++){const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=now+i*.09;o.type='sine';o.frequency.setValueAtTime(3900,t);o.frequency.linearRampToValueAtTime(4700,t+.055);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.011,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(g).connect(audioMaster);o.start(t);o.stop(t+.075);}}
 if(grass||nearBush){const sec=1.4,n=Math.floor(audioCtx.sampleRate*sec),b=audioCtx.createBuffer(1,n,audioCtx.sampleRate),samples=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=.93*v+.07*(iaAudioRand()*2-1);samples[i]=v*Math.sin(i/n*Math.PI)**2;}const s=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=550;g.gain.value=.055*(r.sv29Wind?.strength||.5);s.connect(f).connect(g).connect(audioMaster);s.start();}}
 catch{}
}
// Independent graphical quality toggles: visibility and collision remain identical.
const sv29Graphics=document.createElement('div');sv29Graphics.className='setting-section';sv29Graphics.textContent='ЭФФЕКТЫ';$('settings-camera').append(sv29Graphics);
for(const [key,label] of [['gfxShadows','Тени'],['gfxReflections','Отражения'],['gfxShaders','Шейдеры / эффекты']]){
 const row=document.createElement('label');row.className='toggle';const cb=document.createElement('input');cb.type='checkbox';cb.id=key;cb.checked=settings[key]!==false;row.append(cb,' '+label);$('settings-camera').append(row);cb.onchange=()=>{settings[key]=cb.checked;persistSettings();};
}

// Perf7.9: bounded, deterministic snow deposits. World geometry and the
// coverage query use the same ellipses; no gameplay RNG or per-frame texture generation.
const SV79_SNOW_CELL=240,SV79_SNOW_LIMIT=64,SV79_SNOW_MAX_STAGE=8;
function sv79Detection(){return customRun?.survival&&svWeather()==='blizzard'?.4:1;}
function sv79AccuracySpread(){return 1/sv79Detection();}
function sv79SnowRebuild(r,s){
 const m=r.map,a=Math.round((r.sv29Wind?.a||0)/(Math.PI/8))*Math.PI/8,co=Math.cos(a),si=Math.sin(a),d=mapDims(m);
 s.angle=a;s.offset=m.v34Offset||0;s.patches=[];s.grid=new Map();
 const objects=m.objects;let candidates=[];
 for(let i=0;i<objects.length;i++){
  const o=objects[i];if(o.destroyed||['tunnel','repair','boost','armor','ball','goal','spawn'].includes(o.type))continue;
  const hash=sv29Hash(o.x,o.y,79);if(hash>.72&&m.id!==SURV_RANGE)continue;
  candidates.push({o,hash,order:sv29Hash(o.x,o.y,80)});
 }
 // Keep coverage bounded even in dense forests; deterministic ordering.
 candidates.sort((a,b)=>a.order-b.order);
 let first=true;for(const {o,hash} of candidates.slice(0,SV79_SNOW_LIMIT)){
  const delay=first||hash<.30?0:1+Math.floor(hash*3);first=false;const age=s.stage-delay;if(age<0)continue;
  const base=clamp(MAP_OBJECTS[o.type]?.[1]||25,12,70),rx=base*.65+24+age*12,ry=base*.42+12+age*6,off=base*.7+rx*.50;
  const x=clamp(o.x+co*off,M+8,d.w-M-8),y=clamp(o.y+si*off,M+8,d.h-M-8);
  const p={x,y,rx,ry,a,co,si};s.patches.push(p);
  const ex=Math.hypot(rx*co,ry*si),ey=Math.hypot(rx*si,ry*co);
  for(let cy=Math.floor((y-ey)/SV79_SNOW_CELL);cy<=Math.floor((y+ey)/SV79_SNOW_CELL);cy++)for(let cx=Math.floor((x-ex)/SV79_SNOW_CELL);cx<=Math.floor((x+ex)/SV79_SNOW_CELL);cx++){
   const k=cx+cy*65536;let b=s.grid.get(k);if(!b)s.grid.set(k,b=[]);b.push(p);
  }
 }
}
function sv79SnowTick(r,dt){
 if(!r?.map)return;const m=r.map,w=svWeather();
 if(w!=='blizzard'&&w!=='snow'){r.sv79Snow=null;return;}
 let s=r.sv79Snow;
 if(!s||s.map!==m){r.sv79Snow=null;if(w!=='blizzard'||m.builtin)return;s=r.sv79Snow={map:m,stage:0,elapsed:0,hour:r.hour};sv79SnowRebuild(r,s);}
 const dh=((r.hour-s.hour)%24+24)%24;s.hour=r.hour;
 if(w==='blizzard'&&s.stage<SV79_SNOW_MAX_STAGE){s.elapsed+=Math.max(dt,dh*120);const n=Math.min(SV79_SNOW_MAX_STAGE-s.stage,Math.floor((s.elapsed+1e-7)/30));if(n){s.elapsed=Math.max(0,s.elapsed-n*30);s.stage+=n;sv79SnowRebuild(r,s);}}
 if(s.offset!==(m.v34Offset||0))sv79SnowRebuild(r,s);
}
function sv79SnowAt(m,x,y){
 const s=customRun?.sv79Snow;if(!s||s.map!==m)return false;
 const b=s.grid.get(Math.floor(x/SV79_SNOW_CELL)+Math.floor(y/SV79_SNOW_CELL)*65536);if(!b)return false;
 for(const p of b){const dx=x-p.x,dy=y-p.y,u=(dx*p.co+dy*p.si)/p.rx,v=(-dx*p.si+dy*p.co)/p.ry;if(u*u+v*v<=1)return true;}return false;
}
let sv79SnowSprite=null;
function sv79SnowTexture(){
 if(sv79SnowSprite)return sv79SnowSprite;
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,5,64,64,64);
 grad.addColorStop(0,'#f0f6fb');grad.addColorStop(.62,'#d3e1e9');grad.addColorStop(.86,'#bfcfdbe0');grad.addColorStop(1,'#cedde500');g.fillStyle=grad;g.fillRect(0,0,128,128);
 return sv79SnowSprite=c;
}
function sv79DrawSnow(g){
 const s=customRun?.sv79Snow;if(!s?.patches.length)return;const sprite=sv79SnowTexture(),span=Math.hypot(view.w,view.h)/(2*view.s)+200;
 g.save();g.beginPath();g.rect(M,M,W-2*M,H-2*M);g.clip();
 for(const p of s.patches){const dx=p.x-view.cx,dy=p.y-view.cy;if(dx*dx+dy*dy>span*span)continue;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.drawImage(sprite,-p.rx,-p.ry,p.rx*2,p.ry*2);g.restore();}g.restore();
}
let sv79FogSprite=null;
function sv79FogTexture(){if(sv79FogSprite)return sv79FogSprite;const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),h=q.createRadialGradient(64,64,15,64,64,64);h.addColorStop(0,'rgba(191,211,222,0)');h.addColorStop(.40,'rgba(191,211,222,0)');h.addColorStop(.66,'rgba(191,211,222,.65)');h.addColorStop(1,'rgba(191,211,222,.95)');q.fillStyle=h;q.fillRect(0,0,128,128);return sv79FogSprite=c;}
function sv79BlizzardAir(g,now,dark){
 const w=view.w,h=view.h,t=now/1000,wind=customRun.sv29Wind,a=wind?.a||0,strength=wind?.strength??.6,vx=Math.cos(a)*(.08+strength*.16),vy=Math.sin(a)*(.08+strength*.16)+.075;
 g.save();g.fillStyle='rgba(191,211,222,'+(.38-.16*dark)+')';g.fillRect(0,0,w,h);g.globalAlpha=1-dark*.48;g.drawImage(sv79FogTexture(),0,0,w,h);g.fillStyle='#f0f6fa';
 const count=Math.min(svRainDrops.length,Math.ceil(w*h/1000),850);
 for(let bucket=0;bucket<3;bucket++){g.globalAlpha=(.24+bucket*.16)*(1-dark*.4);g.beginPath();for(let i=bucket;i<count;i+=3){const p=svRainDrops[i],x=((p.x+t*p.v*vx)%1+1)%1*w,y=((p.y+t*p.v*vy)%1+1)%1*h,rad=1+p.phase*1.7;g.moveTo(x+rad,y);g.arc(x,y,rad,0,TAU);}g.fill();}g.restore();
}
const SV79_WEATHER_NAMES={clear:'Ясно',rain:'Дождь',storm:'Гроза',snow:'Снег',fog:'Туман',heat:'Жара',blizzard:'Метель'};
const SV79_WIND_NAMES=['Восток →','Юго-восток ↘','Юг ↓','Юго-запад ↙','Запад ←','Северо-запад ↖','Север ↑','Северо-восток ↗'];
function sv79WeatherMenu(r){
 csText('Погода: '+SV79_WEATHER_NAMES[svWeather()]);for(const [w,label] of Object.entries(SV79_WEATHER_NAMES))csButton((r.svRangeWeather===w?'✓ ':'')+label,()=>{r.svRangeWeather=w;r.v33WeatherWeights={[w]:1};sv79SnowTick(r,0);showCustomService();});
 csButton('Автоматическая погода',()=>{r.svRangeWeather=null;r.v33WeatherWeights={[svWeather()]:1};sv79SnowTick(r,0);showCustomService();});
 csText('Направление, куда дует ветер');for(let i=0;i<8;i++){const a=i*Math.PI/4;csButton((r.svRangeWind===a?'✓ ':'')+SV79_WIND_NAMES[i],()=>{r.svRangeWind=a;const wind=r.sv29Wind??(r.sv29Wind={timer:20});wind.a=wind.target=a;wind.strength=wind.nextStrength=1;if(r.sv79Snow)sv79SnowRebuild(r,r.sv79Snow);showCustomService();});}
 csButton('Автоматический ветер',()=>{r.svRangeWind=null;showCustomService();});
}
