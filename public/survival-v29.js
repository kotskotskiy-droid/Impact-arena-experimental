'use strict';
// Survival v29: viewport-limited perception, terrain relief and environmental systems.
function sv29WeatherVision(){return v33WeatherVision();}
function sv710BlizzardRadius(){return Math.min(490,Math.min(view.w,view.h)/(2*Math.max(.001,view.s)))*.4;}
// Precompute invariant camera transform once for a whole visibility pass.
function sv29ScreenRayBasis(c){
 const rotation=settings.cameraMode==='follow'?view.rotation:0,co=Math.cos(rotation),si=Math.sin(rotation),s=Math.max(.001,view.s),dx=c.x-view.cx,dy=c.y-view.cy;
 return {rotation,s,x:view.w/2+(dx*co-dy*si)*s,y:view.h/2+(dx*si+dy*co)*s,w:view.w,h:view.h};
}
function sv29ScreenRayFrom(b,a,factor=1){
 if(svWeather()==='blizzard')return sv710BlizzardRadius();
 const {rotation,s,x,y,w,h}=b,ux=Math.cos(a+rotation)*s,uy=Math.sin(a+rotation)*s;
 const tx=ux>1e-6?(w-x)/ux:ux< -1e-6?-x/ux:Infinity,ty=uy>1e-6?(h-y)/uy:uy< -1e-6?-y/uy:Infinity;
 return Math.max(0,Math.min(tx,ty))*factor;
}
function sv29ScreenRay(c,a,factor=1){
 if(svWeather()==='blizzard')return sv710BlizzardRadius();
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
 const {cols,rows}=mapDims(m),cells=new Map(),water=[],mud=[],sand=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=m.cells[j*cols+i];if(k!=='water'&&k!=='mud'&&k!=='fineSand')continue;
  const p={i,j,k,x:(i+.5)*MAP_CELL+(sv29Hash(i,j,3)-.5)*7,y:(j+.5)*MAP_CELL+(sv29Hash(i,j,4)-.5)*7,rx:MAP_CELL*(.58+sv29Hash(i,j,5)*.09),ry:MAP_CELL*(.53+sv29Hash(i,j,6)*.13),phase:sv29Hash(i,j,7)*TAU};
  if(k==='water'&&m.v34Vector){const road=v34RoadSurfaceAt(m,p.x,p.y);p.road=road||null;p.dirty=road==='dirt';if(road){p.rx*=.52;p.ry*=.43;}else{p.rx*=1.24;p.ry*=1.12;}}
  p.rads=Array.from({length:24},(_,n)=>1+.10*Math.sin(n*TAU/24*3+p.phase)+.045*Math.sin(n*TAU/24*7+p.phase*2));cells.set(j*cols+i,p);(k==='water'?water:k==='fineSand'?sand:mud).push(p);
 }
 // Connectivity uses the same cells as the overlapping water silhouettes.
 let group=0;for(const p of water){if(p.group)continue;p.group=++group;const stack=[p];while(stack.length){const a=stack.pop();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const i=a.i+dx,j=a.j+dy;if(i<0||i>=cols||j<0||j>=rows)continue;const b=cells.get(j*cols+i);if(b?.k==='water'&&!b.group){b.group=group;stack.push(b);}}}}
 // Non-enumerable cache keeps saves/maps small.
 Object.defineProperty(m,'sv29Terrain',{value:{cells,water,mud,sand},configurable:true});return m.sv29Terrain;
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
 if(sv712FuelSurface(m,x,y))return 'asphalt';
 const d=mapDims(m),cx=clamp(Math.floor(x/MAP_CELL),0,d.cols-1),cy=clamp(Math.floor(y/MAP_CELL),0,d.rows-1),k=m.cells[cy*d.cols+cx]||'grass';
 const p=sv29PatchAt(m,x,y,'water')||sv29PatchAt(m,x,y,'mud')||sv29PatchAt(m,x,y,'fineSand');
 if(m.v34Vector&&!p){
  if(typeof v34RoadSurfaceAt==='function')return v34RoadSurfaceAt(m,x,y)||(m.desert?'sand':'grass');
  for(const type of ['asphalt','dirt'])for(let rI=0;rI<m.roads.length;rI++){const r=m.roads[rI];if(r.type!==type)continue;const hw=r.width*.5;for(let i=1;i<r.p.length;i++)if(v34DistSeg(x,y,r.p[i-1],r.p[i])<hw)return type;}
  return 'grass';
 }
 return p?.k||(k==='water'||k==='mud'?sv29Ground(m,Math.floor(x/MAP_CELL),Math.floor(y/MAP_CELL)):k);
}
function sv29Path(g,patches,scale=1){
 g.beginPath();for(const p of patches){for(let n=0;n<24;n++){const a=n*TAU/24,r=p.rads[n]*scale,x=p.x+Math.cos(a)*p.rx*r,y=p.y+Math.sin(a)*p.ry*r;n?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();}
}
function sv29PaintTerrain(g,m){
 const t=sv29Terrain(m);if(t.sand.length){g.save();sv29Path(g,t.sand,1.05);g.fillStyle='#d0b785';g.fill();sv29Path(g,t.sand);g.fillStyle='#ddc698';g.fill();g.restore();}for(const [list,kind] of [[t.mud,'mud'],[t.water,'water']]){
  if(!list.length)continue;g.save();sv29Path(g,list,1.09);g.fillStyle=kind==='water'?'#5b5544':'#665840';g.fill();g.strokeStyle=kind==='water'?'#706b5248':'#927d5940';g.lineWidth=1.4;g.stroke();
  sv29Path(g,list);g.fillStyle=kind==='water'?'#46514b':'#594938';g.fill();g.clip();
  for(const p of list){const {x,y,rx,ry,i,j}=p,grad=g.createRadialGradient(x-rx*.22,y-ry*.28,3,x,y,Math.max(rx,ry)*1.12);
   if(kind==='water'){grad.addColorStop(0,'rgba(126,151,141,.35)');grad.addColorStop(.55,'rgba(83,103,99,.25)');grad.addColorStop(1,'rgba(76,91,84,0)');}
   else{grad.addColorStop(0,'rgba(36,26,20,.40)');grad.addColorStop(.65,'rgba(72,52,37,.20)');grad.addColorStop(1,'rgba(72,52,37,0)');}
   g.fillStyle=grad;g.fillRect(x-rx*1.2,y-ry*1.2,rx*2.4,ry*2.4);if(p.dirty){g.fillStyle='#76563a80';sv29Path(g,[p]);g.fill();}
   for(let n=0;n<22;n++){const px=x+(sv29Hash(i,j,n*3+10)-.5)*rx*2,py=y+(sv29Hash(i,j,n*3+11)-.5)*ry*2;
    if(!sv29InsidePatch(p,px,py,.91))continue;g.fillStyle=kind==='water'?'#aab6a310':n%3?'#28221942':'#b49a7040';g.beginPath();g.ellipse(px,py,kind==='water'?2+sv29Hash(i,j,n)*6:2+sv29Hash(i,j,n)*3,kind==='water'?1:1.7,.2,0,TAU);g.fill();}
   if(kind==='mud'&&sv29Hash(i,j,77)>.60){const a=p.phase*.6;g.save();g.translate(x,y);g.rotate(a);g.lineCap='round';
    for(const off of [-9,9]){g.strokeStyle='#30271e52';g.lineWidth=4;g.beginPath();g.moveTo(-rx*.84,off-3);g.bezierCurveTo(-rx*.3,off+4,rx*.3,off-4,rx*.85,off+2);g.stroke();g.strokeStyle='#ab896d48';g.lineWidth=1.3;g.beginPath();g.moveTo(-rx*.7,off-3);g.quadraticCurveTo(0,off-1,rx*.7,off-1);g.stroke();}g.restore();}
  }g.restore();
 }
}
function sv29Reflections(g,now){
 if(!customRun?.map||customRun.map.builtin)return;const ice=svWeather()==='blizzard';if(!ice&&settings.gfxReflections===false)return;
 const t=sv29Terrain(customRun.map),quality=v33Quality("Reflections"),radius=Math.hypot(view.w,view.h)/view.s,wet=['rain','storm'].includes(svWeather()),night=svNight();
 g.save();for(const p of t.water){if(Math.hypot(p.x-view.cx,p.y-view.cy)>radius+80||!v34DiskMayTouchView(p.x,p.y,1.2*Math.max(p.rx,p.ry)))continue;g.save();sv29Path(g,[p],.94);g.clip();
  if(ice){g.fillStyle='#a8cad9';g.fillRect(p.x-p.rx*1.3,p.y-p.ry*1.3,p.rx*2.6,p.ry*2.6);g.strokeStyle='#e1f3f6b0';g.lineWidth=1;g.beginPath();g.moveTo(p.x-p.rx,p.y-p.ry*.4);g.lineTo(p.x,p.y);g.lineTo(p.x+p.rx*.7,p.y-p.ry*.5);g.moveTo(p.x,p.y);g.lineTo(p.x+p.rx*.25,p.y+p.ry);g.stroke();g.restore();continue;}g.globalAlpha=night?.35:.65;g.drawImage(sv710GlintTexture(),p.x-p.rx,p.y-p.ry,p.rx*2,p.ry*2);g.globalAlpha=1;
  g.strokeStyle=wet?'#c1d4d230':'#becfc21e';g.lineWidth=.75;for(let i=0;i<(quality===1?0:wet?quality*2:quality);i++){const px=p.x+(sv29Hash(p.i,p.j,i+41)-.5)*p.rx,py=p.y+(sv29Hash(p.i,p.j,i+50)-.5)*p.ry,phase=(now*.0015+i*.24+p.phase)%1;g.globalAlpha=1-phase;g.beginPath();g.ellipse(px,py,3+phase*14,1.3+phase*6,0,0,TAU);g.stroke();}g.restore();}
 g.restore();
}
function sv29InShade(c){return customRun.map.objects.some(o=>!o.destroyed&&sv25Shape(o)?.kind!=='shop'&&sv25Inside(o,c));}
function sv29Enter(r){
 if(r.map.desert)r.wetness=0;r.wetness??=0;r.sv29Wind??={a:iaGameRand()*TAU,strength:.25+iaGameRand()*.75,target:iaGameRand()*TAU,timer:35};r.sv29StormClock??=0;r.sv29Push=null;r.sv29Raw=null;player.sv29Stuck=false;player.mudSink=0;
 if(r.map.id===SURV_RANGE)r.sv29Test=true;
}
function sv29WorldTick(r,dt){
 const w=svWeather(),wet=['rain','storm'].includes(w);r.wetness=clamp((r.wetness||0)+dt*(wet?.014:w==='heat'?-.008:-.0025),0,1);
 const wind=r.sv29Wind??(r.sv29Wind={a:iaGameRand()*TAU,strength:.6,target:0,timer:20});if(r.root===SURV_RANGE&&r.svRangeWind!=null){wind.a=wind.target=r.svRangeWind;wind.strength=wind.nextStrength=1;}else{wind.timer-=dt;if(wind.timer<=0){wind.target=iaGameRand()*TAU;wind.timer=svRand(20,50);wind.nextStrength=svRand(.15,1);}
 wind.a=(wind.a+angleDiff(wind.target,wind.a)*dt*.13+TAU)%TAU;wind.strength=lerp(wind.strength,wind.nextStrength??.6,Math.min(1,dt*.14));}
 if(w==='storm'){r.sv29StormClock=(r.sv29StormClock||0)+dt;if(r.sv29StormClock>=60){r.sv29StormClock-=60;for(const c of cars){if(!c.alive||!Object.values(c.equipment||{}).some(i=>['rail','lightning'].includes(i?.id))||iaGameRand()>=.4)continue;for(const item of [c.equipment?.battery,...(c.cargo||[])]){const d=survDef(item);if(d?.charge)item.charge=item.id==='badBat'?clamp(item.sv29Capacity??d.charge,40,70):d.charge;}c.sv29Charged=true;r.thunder=.45;survFx.push({type:'bolt',x:c.x-22,y:c.y-95,tx:c.x,ty:c.y,life:.45,max:.45,owner:c});spark(c.x,c.y,12,'#b8dfff',80);if(c===player)notify('УДАР МОЛНИИ · АКБ ЗАРЯЖЕНЫ · +60% К СЛЕДУЮЩЕМУ УДАРУ');svThunder();}}}else r.sv29StormClock=0;
}
function sv29WindBullet(p,dt){const wind=customRun?.sv29Wind;if(!wind||p.travel<12)return;p.a+=Math.sin(wind.a-p.a)*wind.strength*(['rain','storm'].includes(svWeather())?.19:.09)*dt*clamp(p.travel/180,0,2);}
function sv29Lightning(c,d,bd,bat){
 const radius=d.range*(['rain','storm'].includes(svWeather())?1.35:1),damageValue=d.damage*(1+(bd?.power||0))*(1+(c.sv29CriticalFire||0)),n=3+Math.floor(iaGameRand()*2)+(bat?.id==='zbsBat'?1:0),hit=new Set(),wetGroups=new Set(),m=customRun.map;
 const targets=cars.filter(v=>v!==c&&v.alive&&Math.hypot(v.x-c.x,v.y-c.y)<radius*sv79Detection()&&!survLineBlocked(c.x,c.y,v.x,v.y)).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));
 const arc=(x,y,tx,ty)=>survFx.push({type:'bolt',x,y,tx,ty,life:.26,max:.26,owner:c});
 sv719LightningPeople(c,radius,arc);
 for(let i=0;i<n;i++){const a=iaGameRand()*TAU,r=svRand(30,radius),v=targets.length&&i<2&&(svWeather()!=='blizzard'||iaGameRand()<.4)?targets[i%targets.length]:null,tx=v?.x??c.x+Math.cos(a)*r,ty=v?.y??c.y+Math.sin(a)*r;
  arc(c.x,c.y,tx,ty);if(v){if(v.tanker){const x=v.x+Math.cos(v.a)*v.spec.length*.39,y=v.y+Math.sin(v.a)*v.spec.length*.39;if(!survLineBlocked(c.x,c.y,x,y))sv25StopTanker(v);}else{survWeaponDamage(c,v,damageValue,{x:tx,y:ty});hit.add(v);}}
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
 if(c.sv29Stuck&&p.steps>=6){c.mudSink=Math.max(0,c.mudSink-.8);c.sv29Stuck=false;c.sv29Escape=7;notify(c.sv710Surface==='fineSand'?'МАШИНА ВЫБРАЛАСЬ ИЗ ПЕСКА':'МАШИНА ВЫБРАЛАСЬ ИЗ ГРЯЗИ');r.sv29Push=null;clearInput();}
 if(r.fuel>.01&&!c.sv29Stuck&&p.reason==='fuel'){r.sv29Push=null;clearInput();}
}
function sv29VehicleTick(c,ctrl,dt){
 const r=customRun,w=svWeather(),isPlayer=c===player;
 if(c.bossTank||c.tanker||c.storyParked)return false;
 if(c.sv29Breakdown>0){c.sv29Breakdown=Math.max(0,c.sv29Breakdown-dt);c.sv29Temp=Math.max(0,c.sv29Temp-dt*9);sv29Stop(c,dt);if(isPlayer&&c.sv29Breakdown===0)notify('ДВИГАТЕЛЬ ОСТЫЛ');return true;}
 if(w==='heat'){
  const shade=sv29InShade(c),speed=Math.hypot(c.vx,c.vy),temp=c.sv29Temp||0;
  if(!isPlayer&&temp>67){const shelters=r.map.objects.filter(o=>!o.destroyed&&['fuel','garage'].includes(sv25Shape(o)?.kind)).sort((a,b)=>Math.hypot(c.x-a.x,c.y-a.y)-Math.hypot(c.x-b.x,c.y-b.y));if(shade||temp>82||!shelters.length||Math.hypot(shelters[0].x-c.x,shelters[0].y-c.y)>350){ctrl.gas=0;ctrl.brake=speed>5?.75:0;}else Object.assign(ctrl,botSteer(c,shelters[0].x,shelters[0].y,dt,{speed:70,boost:false,avoidCars:true}));}
  c.sv29Temp=clamp(temp+dt*(shade?-11:(ctrl.gas||0)>.84?4.8*(svHeroIs(c,'gordon')?.8:1):(ctrl.gas||0)>.55?1.25*(svHeroIs(c,'gordon')?.8:1):speed<9?-8:-3.2),0,100);
  if(c.sv29Temp>=70){if(temp<70&&isPlayer)notify('ПЕРЕГРЕВ · СБРОСЬ ГАЗ ИЛИ ПОД НАВЕС');if(iaVfxRand()<dt*13){const x=c.x+Math.cos(c.a)*c.spec.length*.39,y=c.y+Math.sin(c.a)*c.spec.length*.39;particles.push({x,y,vx:(iaVfxRand()-.5)*18,vy:(iaVfxRand()-.5)*18,life:1.3,max:1.3,size:5+iaVfxRand()*4,tire:true,engine:true,smoke:true,dark:false});}}
  if(c.sv29Temp>=100){c.sv29Breakdown=12;c.hp=Math.max(0,c.hp-10);if(c.hp<=0){c.alive=false;noteElimination(c);}if(isPlayer){r.sv29Push=null;notify('МОТОР ЗАКИПЕЛ · 12 СЕК · −10% HP');}sv29Stop(c,dt);return true;}
 }else c.sv29Temp=Math.max(0,(c.sv29Temp||0)-dt*12);
 c.sv29Escape=Math.max(0,(c.sv29Escape||0)-dt);
 if((w==='blizzard'||c.spec.drive==='AWD'&&!c.svAwdMudTrap)&&c.sv29Stuck){c.sv29Stuck=false;c.mudSink=0;if(isPlayer&&r.sv29Push?.reason==='mud'){r.sv29Push=null;clearInput();}}
 if((c.mudSink||0)>.96&&(c.spec.drive==='AWD'?c.svAwdMudTrap&&Math.hypot(c.vx,c.vy)<5:c.svMonoMudTrap)&&!c.sv29Escape&&!c.sv29Stuck){c.sv29Stuck=true;c.sv29StuckTime=isPlayer?Infinity:svRand(14,24);if(isPlayer)notify(c.sv710Surface==='fineSand'?'ЗАСТРЯЛ В ПЕСКЕ · НУЖНО ТОЛКНУТЬ':'ЗАСТРЯЛ В ГРЯЗИ · НУЖНО ТОЛКНУТЬ');}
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
  iaHudText($('svTempValue'),c.sv29Breakdown>0?Math.ceil(c.sv29Breakdown)+'с':Math.round(hot)+'%');iaHudText($('svWindValue'),wind?['→','↘','↓','↙','←','↖','↑','↗'][((Math.round((wind.a||0)/(TAU/8))%8)+8)%8]+' '+Math.round(wind.strength*20)+' км/ч':'—');iaHudText($('svBrutValue'),sv32Brut(c));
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
function iaSnowDirection(r){return (Math.round((r.sv29Wind?.a||0)/(Math.PI/4))+8)%8;}
function sv79SnowRebuild(r,s){
 const m=r.map;s.offset=m.v34Offset||0;s.patches=[];s.grid=new Map();
 const dir=iaSnowDirection(r);s.layers??=[];
 if(s.active!==dir){
  s.active=dir;let l=s.layers.find(l=>l.dir===dir);
  if(l){s.layers=s.layers.filter(v=>v!==l);l.retire=null;l.alpha=1;}else l={dir,age:0,alpha:1,retire:null};
  s.layers.push(l);
  const live=s.layers.filter(v=>v.retire==null);if(live.length>2)live[0].retire=0;
 }
 const candidates=m.objects.filter(o=>!o.destroyed&&!['tunnel','repair','boost','armor','ball','goal','spawn','streetlamp'].includes(o.type)).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,SV79_SNOW_LIMIT);
 for(const l of s.layers)for(const o of candidates){
  const wa=l.dir*Math.PI/4,wx=-Math.cos(wa),wy=-Math.sin(wa),b=sv25Shape(o),base=clamp(MAP_OBJECTS[o.type]?.[1]||25,12,70),rot=(o.rot||0)*Math.PI/180,co=Math.cos(rot),si=Math.sin(rot),lx=wx*co+wy*si,ly=-wx*si+wy*co;
  let nx=wx,ny=wy,edge=base,side=base*.65;
  if(b){if(Math.abs(lx)>=Math.abs(ly)){nx=Math.sign(lx)*co;ny=Math.sign(lx)*si;edge=b.w;side=b.h;}else{nx=-Math.sign(ly)*si;ny=Math.sign(ly)*co;edge=b.h;side=b.w;}}
  const growth=clamp((l.age-5)/10,0,1),rx=lerp(SV32_M/2,base*.65+24+SV79_SNOW_MAX_STAGE*12,growth),ry=lerp(side,Math.max(side,base*.42+12+SV79_SNOW_MAX_STAGE*6),growth),x=o.x+nx*(edge+rx*.78),y=o.y+ny*(edge+rx*.78),a=Math.atan2(ny,nx);
  const p={x,y,rx,ry,a,co:nx,si:ny,alpha:l.alpha};s.patches.push(p);
  const ex=Math.hypot(rx*nx,ry*ny),ey=Math.hypot(rx*ny,ry*nx);
  for(let cy=Math.floor((y-ey)/SV79_SNOW_CELL);cy<=Math.floor((y+ey)/SV79_SNOW_CELL);cy++)for(let cx=Math.floor((x-ex)/SV79_SNOW_CELL);cx<=Math.floor((x+ex)/SV79_SNOW_CELL);cx++){const k=cx+cy*65536;let bucket=s.grid.get(k);if(!bucket)s.grid.set(k,bucket=[]);bucket.push(p);}
 }
}
function sv79SnowTick(r,dt){
 if(!r?.map)return;const m=r.map,w=svWeather();
 if(w!=='blizzard'&&w!=='snow'){r.sv79Snow=null;return;}
 let s=r.sv79Snow;if(!s||s.map!==m){s=r.sv79Snow={map:m,layers:[],active:-1,elapsed:0};sv79SnowRebuild(r,s);}
 for(const l of s.layers){if(l.retire!=null){l.retire+=dt;l.alpha=clamp(1-l.retire/5,0,1);}else if(l.dir===s.active)l.age+=dt;}
 s.layers=s.layers.filter(l=>l.alpha>0);s.elapsed+=dt;
 if(s.active!==iaSnowDirection(r)||s.elapsed>=.25||s.offset!==(m.v34Offset||0)){s.elapsed=0;sv79SnowRebuild(r,s);}
}
function sv79SnowAt(m,x,y){
 const s=customRun?.sv79Snow;if(!s||s.map!==m)return false;
 const b=s.grid.get(Math.floor(x/SV79_SNOW_CELL)+Math.floor(y/SV79_SNOW_CELL)*65536);if(!b)return false;
 for(const p of b){if(p.alpha<.2)continue;const dx=x-p.x,dy=y-p.y,u=(dx*p.co+dy*p.si)/p.rx,v=(-dx*p.si+dy*p.co)/p.ry;if(u*u+v*v<=1)return true;}return false;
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
 for(const p of s.patches){const dx=p.x-view.cx,dy=p.y-view.cy;if(dx*dx+dy*dy>span*span)continue;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=p.alpha;g.drawImage(sprite,-p.rx,-p.ry,p.rx*2,p.ry*2);g.restore();}g.restore();
}
// Integrate wind displacement instead of reusing absolute time with a new direction.
let iaSnowFlow={map:null,now:0,x:0,y:0};
function iaSnowScreenWind(now,storm=false){
 const r=customRun,f=iaSnowFlow,wind=r.sv29Wind,a=(wind?.a||0)+(view.rotation||0),speed=(storm?85:22)+(wind?.strength??.6)*(storm?160:65);
 if(f.map!==r.map){f.map=r.map;f.now=now;f.x=f.y=0;}
 const dt=clamp((now-f.now)/1000,0,.1);f.now=now;f.x+=Math.cos(a)*speed*dt/view.w;f.y+=Math.sin(a)*speed*dt/view.h;return f;
}
function sv79BlizzardAir(g,now,dark){
 const w=view.w,h=view.h,flow=iaSnowScreenWind(now,true);
 g.save();iaOwlFog(g,q=>{const b=sv29ScreenRayBasis(player),r=Math.max(1,sv710BlizzardRadius()*view.s),fog=q.createRadialGradient(b.x,b.y,r*.50,b.x,b.y,r*1.30),alpha=1-dark*.45;fog.addColorStop(0,'rgba(158,165,169,'+(.16*alpha)+')');fog.addColorStop(.47,'rgba(158,165,169,'+(.30*alpha)+')');fog.addColorStop(.76,'rgba(158,165,169,'+(.77*alpha)+')');fog.addColorStop(1,'rgba(158,165,169,'+(.97*alpha)+')');q.fillStyle=fog;q.fillRect(0,0,w,h);});g.fillStyle='#f0f6fa';
 const count=Math.min(svRainDrops.length,Math.ceil(w*h/1000),850);
 for(let bucket=0;bucket<3;bucket++){g.globalAlpha=(.24+bucket*.16)*(1-dark*.4);g.beginPath();for(let i=bucket;i<count;i+=3){const p=svRainDrops[i],x=((p.x+p.v*flow.x)%1+1)%1*w,y=((p.y+p.v*flow.y)%1+1)%1*h,rad=1+p.phase*1.7;g.moveTo(x+rad,y);g.arc(x,y,rad,0,TAU);}g.fill();}g.restore();
}
const SV79_WEATHER_NAMES={clear:'Ясно',rain:'Дождь',storm:'Гроза',snow:'Снег',fog:'Туман',heat:'Жара',blizzard:'Метель'};
const SV79_WIND_NAMES=['Восток →','Юго-восток ↘','Юг ↓','Юго-запад ↙','Запад ←','Северо-запад ↖','Север ↑','Северо-восток ↗'];
function sv79WeatherMenu(r){
 csText('Время на полигоне');for(const [label,h] of [['−1 час',r.hour-1],['+1 час',r.hour+1],['Предрассвет 05:00',5],['Рассвет 06:00',6],['Утро 09:00',9],['Полдень 12:00',12],['День 16:00',16],['Закат 19:15',19.25],['Сумерки 20:30',20.5],['Ночь 00:00',0]])csButton(label,()=>{sv820SetTime(r,h);showCustomService();});
 csButton('Цикл теней дня: '+(settings.solarCycle!==false?'ВКЛ':'ВЫКЛ'),()=>{settings.solarCycle=settings.solarCycle===false;persistSettings();showCustomService();});

 csText('Погода: '+SV79_WEATHER_NAMES[svWeather()]);for(const [w,label] of Object.entries(SV79_WEATHER_NAMES))csButton((r.svRangeWeather===w?'✓ ':'')+label,()=>{r.svRangeWeather=w;r.v33WeatherWeights={[w]:1};sv79SnowTick(r,0);showCustomService();});
 csButton('Автоматическая погода',()=>{r.svRangeWeather=null;r.v33WeatherWeights={[svWeather()]:1};sv79SnowTick(r,0);showCustomService();});
 csText('Направление, куда дует ветер');for(let i=0;i<8;i++){const a=i*Math.PI/4;csButton((r.svRangeWind===a?'✓ ':'')+SV79_WIND_NAMES[i],()=>{r.svRangeWind=a;const wind=r.sv29Wind??(r.sv29Wind={timer:20});wind.a=wind.target=a;wind.strength=wind.nextStrength=1;if(r.sv79Snow)sv79SnowRebuild(r,r.sv79Snow);showCustomService();});}
 csButton('Автоматический ветер',()=>{r.svRangeWind=null;showCustomService();});
}

// Perf7.10: visual terrain effects, bounded and kept out of collision/AI RNG.
let sv710Glint=null,sv710GrassTile=null;
const sv710GrassPatterns=new WeakMap(),sv710Silhouettes=[];
function sv710GlintTexture(){
 if(sv710Glint)return sv710Glint;
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),z=g.createRadialGradient(32,32,1,32,32,32);z.addColorStop(0,'#f3ffffd0');z.addColorStop(.34,'#d8ebed70');z.addColorStop(1,'#c1d8df00');g.fillStyle=z;g.fillRect(0,0,64,64);return sv710Glint=c;
}
function sv710Grass(g,x,y,w,h){
 if(!sv710GrassTile){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d');q.clearRect(0,0,128,128);for(let k=0;k<240;k++){const a=sv29Hash(k,12,1)*128,b=sv29Hash(k,12,2)*128;q.strokeStyle=k%3?'#70905b32':'#263b2350';q.lineWidth=k%3?1:2;q.beginPath();q.moveTo(a,b);q.lineTo(a-1+sv29Hash(k,12,3)*4,b-2-sv29Hash(k,12,4)*5);q.stroke();}sv710GrassTile=c;}
 let pat=sv710GrassPatterns.get(g);if(!pat){pat=g.createPattern(sv710GrassTile,'repeat');if(!pat)return;sv710GrassPatterns.set(g,pat);}g.fillStyle=pat;g.fillRect(x,y,w,h);
}
function sv710PlaceWater(m){
 const d=mapDims(m),chosen=[];let on=0,off=0,near=0;
 // Individual puddles only; road type controls size and colour.
 for(let n=0;n<d.cols*d.rows*2&&(on<9||off<14);n++){
  const i=2+Math.floor(sv29Hash(n,d.cols,201)*(d.cols-4)),j=2+Math.floor(sv29Hash(n,d.rows,202)*(d.rows-4)),x=(i+.5)*MAP_CELL,y=(j+.5)*MAP_CELL,k=j*d.cols+i,road=v34RoadSurfaceAt(m,x,y);
  if(m.cells[k]==='mud'||chosen.some(p=>Math.hypot(x-p.x,y-p.y)<(road?145:225))||m.objects.some(o=>Math.hypot(x-o.x,y-o.y)<(MAP_OBJECTS[o.type]?.[1]||20)+35))continue;
  if(road){if(on>=9)continue;on++;}else{if(off>=14)continue;const roadside=v34RoadDist(m,x,y)<160;if(roadside?near>=7:off-near>=7)continue;if(roadside)near++;off++;}
  chosen.push({x,y});m.cells[k]='water';
 }
 delete m.sv29Terrain;
}
function sv710WaterLights(g){
 if(settings.gfxReflections===false||!customRun?.map||customRun.map.builtin)return;
 const t=sv29Terrain(customRun.map);if(!t.water.length)return;
 const lamps=sv32Lights(),sprite=sv710GlintTexture(),span=Math.hypot(view.w,view.h)/(2*view.s)+100;
 g.save();g.globalCompositeOperation='screen';
 for(const p of t.water){if(Math.hypot(p.x-view.cx,p.y-view.cy)>span||!v34DiskMayTouchView(p.x,p.y,Math.max(p.rx,p.ry)*1.3))continue;let visible=false;
  for(const l of lamps){if(l.owner!==player)continue;const dx=p.x-l.x,dy=p.y-l.y,d=Math.hypot(dx,dy),margin=Math.max(p.rx,p.ry);if(d>l.r+margin||Math.abs(angleDiff(Math.atan2(dy,dx),l.a))>l.arc+Math.asin(Math.min(1,margin/Math.max(1,d)))||!v34Clear(l.x,l.y,p.x,p.y,l.owner))continue;
   if(!visible){g.save();sv29Path(g,[p]);g.clip();visible=true;}
   g.globalAlpha=l.alpha*.58*(1-Math.min(.9,d/l.r));g.drawImage(sprite,p.x-p.rx,p.y-p.ry,p.rx*2,p.ry*2);
  }if(visible)g.restore();
 }g.restore();
}
function sv710OccludedCar(c){
 if(sv711DustBlocked(player.x,player.y,c.x,c.y))return false;
 const dx=c.x-player.x,dy=c.y-player.y,d=Math.hypot(dx,dy);if(d>sv29ScreenRay(player,Math.atan2(dy,dx),sv29WeatherVision())||!v34Clear(player.x,player.y,c.x,c.y,player,c,true)||v34Clear(player.x,player.y,c.x,c.y,player,c))return false;
 if(v33Darkness()<.15)return true;
 // Only show in the player's own headlight cone, never through a wall.
 for(const l of sv32Lights())if(l.owner===player&&Math.hypot(c.x-l.x,c.y-l.y)<l.r&&Math.abs(angleDiff(Math.atan2(c.y-l.y,c.x-l.x),l.a))<l.arc&&v34Clear(l.x,l.y,c.x,c.y,player,c,true))return true;
 return false;
}
function sv710DrawSilhouettes(g,visible){
 if(!sv710Silhouettes.length)return;g.save();g.strokeStyle='#9bb5bcaa';g.fillStyle='#798e9430';g.lineWidth=1.4;g.setLineDash([5,4]);
 for(const c of sv710Silhouettes){if(visible.includes(c)||svNight()&&sv717Eyes(player)&&sv717EyeRange(player,c)&&svHostile(player,c))continue;const p=svHeroSilhouettePos(c);g.save();g.translate(p.x,p.y);g.rotate(p.a);g.beginPath();g.roundRect(-c.spec.length*.5,-c.spec.width*.5,c.spec.length,c.spec.width,5);g.fill();g.stroke();g.restore();}g.restore();
}
function sv710GroundEffects(c,dt,s,w,speed){
 const r=customRun;if(!r)return;
 const spin=Math.max(Math.abs(c.wheelSpin||0),Math.abs(c.slip||0)*1.4),water=s==='water',grass=s==='grass'&&spin>.22&&w!=='blizzard',dirty=(s==='mud'||s==='dirt')&&w!=='blizzard';
 if(dirty||grass)c.sv710Mud=1;else c.sv710Mud=Math.max(0,(c.sv710Mud||0)-dt*(speed>5?.5:0));
 if(w==='blizzard')c.sv710Mud=0;
 if(!water&&!grass&&!(s==='asphalt'&&c.sv710Mud>.04))return;
 if(speed<8&&!grass)return;const span=Math.hypot(view.w,view.h)/(2*view.s)+120;if(c!==player&&Math.hypot(c.x-view.cx,c.y-view.cy)>span)return;
 c.sv710FxAt=(c.sv710FxAt||0)+dt;if(c.sv710FxAt<.075)return;c.sv710FxAt=0;
 const fx=Math.cos(c.a),fy=Math.sin(c.a),ax=(c.spec.drive==='FWD'?1:-1)*c.spec.length*.30,track=c.spec.width*.40;
 const tracks=r.sv710Tracks??(r.sv710Tracks=[]);if(r.sv710TracksMap!==r.map){tracks.length=0;r.sv710TracksMap=r.map;}
 if(tracks.length>=260)tracks.splice(0,2);
 for(const side of [-1,1]){
  const x=c.x+fx*ax-fy*track*side,y=c.y+fy*ax+fx*track*side,life=water?3:grass?42:12;
  tracks.push({x,y,a:c.a,until:clock+life,life,w:water?7:grass?8:6,l:Math.max(5,Math.min(24,speed*.10+5)),kind:water?'water':'mud',alpha:water?.43:grass?.65:(c.sv710Mud||0)*.62});
  if((water||grass)&&particles.length<300){const life=water?.32:.48,scatter=side*(water?45:30),dirtyWater=water&&sv29PatchAt(r.map,c.x,c.y,'water')?.dirty;particles.push({x,y,vx:c.vx*.2-fx*22-fy*scatter,vy:c.vy*.2-fy*22+fx*scatter,life,max:life,size:water?2.2:2.5,color:water?(dirtyWater?'#9a8061':'#c1d9de'):'#577447',ground:'splash'});}
 }
}
const sv710TrackSprites=new Map();
function sv710TrackSprite(kind){let c=sv710TrackSprites.get(kind);if(c)return c;c=document.createElement('canvas');c.width=64;c.height=24;const g=c.getContext('2d'),z=g.createLinearGradient(0,0,64,0),color=kind==='water'?'165,197,206':'70,54,33';z.addColorStop(0,'rgba('+color+',0)');z.addColorStop(.25,'rgba('+color+',.9)');z.addColorStop(.75,'rgba('+color+',.9)');z.addColorStop(1,'rgba('+color+',0)');g.fillStyle=z;g.beginPath();g.roundRect(0,2,64,20,8);g.fill();sv710TrackSprites.set(kind,c);return c;}
function sv710DrawTracks(g){
 const r=customRun,a=r.sv710Tracks;if(!a||r.sv710TracksMap!==r.map)return;let n=0;const span=Math.hypot(view.w,view.h)/(2*view.s)+60;
 g.save();for(const p of a){if(p.until<=clock)continue;a[n++]=p;if(Math.hypot(p.x-view.cx,p.y-view.cy)>span)continue;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=p.alpha*Math.min(1,(p.until-clock)/p.life);g.drawImage(sv710TrackSprite(p.kind),-p.l/2,-p.w/2,p.l,p.w);g.restore();}a.length=n;g.restore();
}
function sv710Junctions(g,m){
 if(m.v34Highway)return;const nodes=new Map(),add=(p,q,r)=>{const l=Math.hypot(q.x-p.x,q.y-p.y);if(l<10)return;const k=p.x+','+p.y;let v=nodes.get(k);if(!v)nodes.set(k,v={p,rays:[]});v.rays.push({x:(q.x-p.x)/l,y:(q.y-p.y)/l,l,w:r.width,type:r.type});};
 for(const r of m.roads)for(let i=1;i<r.p.length;i++){add(r.p[i-1],r.p[i],r);add(r.p[i],r.p[i-1],r);}
 g.save();g.strokeStyle='#d8d5c4b0';g.lineWidth=3;g.beginPath();
 for(const {p,rays} of nodes.values()){const asphalt=rays.filter(r=>r.type==='asphalt');if(asphalt.length<3)continue;for(const a of asphalt){if(asphalt.length===3&&asphalt.some(b=>b!==a&&a.x*b.x+a.y*b.y<-.90))continue;const off=Math.max(...asphalt.map(q=>q.w))*.56+10;if(a.l<off+20)continue;const x=p.x+a.x*off,y=p.y+a.y*off;g.moveTo(x,y);g.lineTo(x-a.y*a.w*.40,y+a.x*a.w*.40);}}
 g.stroke();
 // Static paint at dirt/asphalt crossings: feathered shoulder and twin muddy tyre traces.
 for(const r of m.roads){if(r.type!=='dirt')continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],len=Math.hypot(b.x-a.x,b.y-a.y);if(len<1)continue;const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;let was=v34RoadSurfaceAt(m,a.x,a.y)==='asphalt';for(let t=10;t<len;t+=10){const x=a.x+ux*t,y=a.y+uy*t,is=v34RoadSurfaceAt(m,x,y)==='asphalt';if(is!==was){const dir=is?1:-1;g.save();g.translate(x,y);g.rotate(Math.atan2(uy*dir,ux*dir));const grad=g.createLinearGradient(-12,0,47,0);grad.addColorStop(0,m.desert?'#b49b7190':'#90734c90');grad.addColorStop(1,'#90734c00');g.fillStyle=grad;g.fillRect(-12,-r.width*.42,45,r.width*.84);for(const side of [-1,1])g.fillRect(0,side*12-3,62,6);g.restore();}was=is;}}}
 // Mark bays near shop access where asphalt parking area exists.
 sv711ParkingMarks(g,m);
 g.restore();
}
function sv711ParkingMarks(g,m){
 for(const o of m.objects){if(o.role!=='dealer')continue;g.save();g.translate(o.x,o.y);g.rotate((o.rot||0)*Math.PI/180);g.strokeStyle='#e6e1cdcc';g.lineWidth=2;g.beginPath();for(let i=0;i<4;i++){const x=-168+i*112;g.moveTo(x,154);g.lineTo(x,286);}g.moveTo(-168,154);g.lineTo(168,154);g.stroke();g.restore();}

 for(const o of m.objects){if(o.role!=='shop'&&o.role!=='hospital')continue;const a=(o.rot||0)*Math.PI/180,q=mapMarker(o);g.save();g.translate(q.x,q.y);g.rotate(a);g.strokeStyle='#e6e1cd9c';g.lineWidth=2;g.beginPath();for(let i=-2;i<=2;i++){const x=i*64,y=12;g.moveTo(x,y);g.lineTo(x,y+140);}g.moveTo(-128,12);g.lineTo(128,12);g.stroke();g.restore();}
}
