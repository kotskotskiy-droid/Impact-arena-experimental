'use strict';
// Survival world: persistent per-run territories, discovery, weather and factions.
const SV_TIRES={normal:'Обычные шины',stud:'Шипованные',rain:'Дождевые',mud:'Грязевые'};
const SV_FACTIONS={highway:{name:'Шоссейная банда',color:'#f3a760'},law:{name:'ЛАВ',color:'#d4e6f1'},snp:{name:'СНП',color:'#45f3e1'},scav:{name:'Падальщики',color:'#a96345'},wander:{name:'Бродяга',color:'#b5bd91'}};
const svPick=a=>a[Math.floor(iaGameRand()*a.length)],svRand=(a,b)=>a+iaGameRand()*(b-a),svInt=(a,b)=>Math.floor(svRand(a,b+1));
const svTireName=k=>SV_TIRES[k]||SV_TIRES.normal;
function svWeather(){const r=customRun;return settings.survWeather==='auto'?(r?.weather||'clear'):settings.survWeather||'clear';}
function svNight(){return !!settings.survNight||!!customRun&&v33Darkness()>.5;}
function svTireGrip(t,surface,w){
 const category=surface==='mud'||(surface==='dirt'||surface==='grass')&&['rain','storm'].includes(w)?'mud':surface==='snow'||w==='snow'?'snow':['rain','storm'].includes(w)||surface==='water'?'rain':'dry';
 const table={normal:{dry:1,rain:.70,snow:.48,mud:.48},stud:{dry:.40,rain:.40,snow:1,mud:.90},rain:{dry:.85,rain:1,snow:.60,mud:.60},mud:{dry:.70,rain:.40,snow:.85,mud:1}};
 const k=table[t]||table.normal;if(surface==='grass'&&(w==='rain'||w==='storm'))return k.dry*.75;return k[category]*(w==='storm'&&category==='rain'?.86:1);
}
function svSurfaceType(m,x,y){if(m.builtin)return 'asphalt';if(typeof sv29Surface==='function')return sv29Surface(m,x,y);const d=mapDims(m);return m.cells[clamp(Math.floor(y/MAP_CELL),0,d.rows-1)*d.cols+clamp(Math.floor(x/MAP_CELL),0,d.cols-1)]||'grass';}
function svAwdMudTrap(c,s,w,t){return c.spec.drive==='AWD'&&s==='mud'&&(w==='rain'||w==='storm')&&t==='normal'&&c.equipment?.wheels?.id!=='bigfootWheels';}
function svGrip(c,dt){
 const m=customRun.map,s=svSurfaceType(m,c.x,c.y),w=svWeather(),t=c===player?customRun.tireType||'normal':c.tireType||'normal',grip=v33WeatherGrip(t,s==='dirt'&&(customRun.wetness||0)>.65?'mud':s,w),base={asphalt:1,concrete:1,dirt:.90,grass:.88,sand:.75,gravel:.90,mud:1,snow:1,water:.75}[s]||.8;
 const muddy=s==='mud'||s==='dirt'&&(customRun.wetness||0)>.65,speed=Math.hypot(c.vx,c.vy);
 // Rolling resistance increases as a slow car sinks; fast entry retains momentum.
 const awd=c.spec.drive==='AWD',trap=svAwdMudTrap(c,s,w,t);
 const drag=muddy?(1-grip)*(.16+1.8/(1+speed/42))+(1-grip)*.36: s==='water'?.23:0;
 c.svAwdMudTrap=trap;
 c.svMonoMudTrap=!awd&&muddy&&(w==='rain'||w==='storm')&&speed*SPEED_KMH<50;
 if(awd){
  // A moving AWD can pull through mud; only a stopped vehicle on road tyres
  // in an actual rain-soaked mud patch may accumulate sink.
  c.mudSink=trap?clamp((c.mudSink||0)+dt*(speed<5?.20+(customRun.wetness||0)*.20:-1.6),0,1):0;
  c.surfaceDrag=muddy?Math.min(drag,.14)+(trap?c.mudSink*.85:0):drag;
 }else{c.surfaceDrag=drag;c.mudSink=c.svMonoMudTrap&&!c.sv29Escape?1:muddy?Math.max(0,(c.mudSink||0)-dt*.55):0;if(muddy&&c.mudSink>0)c.surfaceDrag+=c.mudSink*(1-grip)*(1.0+(customRun.wetness||0)*2.4);}
 svGroundSpray(c,dt,s,w,speed);
 return base*(awd&&muddy&&!trap?Math.max(grip,.75):grip)*(c===player?.65+.35*customRun.tires/100:1)*(c.equipment?.wheels?.id==='wheelUp'?1.12:1);
}
function svGroundSpray(c,dt,s,w,speed){
 const wet=s==='mud'||(s==='dirt'||s==='gravel')&&(['rain','storm'].includes(w)||(customRun.wetness||0)>.45);
 const dust=!wet&&(s==='dirt'||s==='gravel')&&(w==='clear'||w==='heat');
 c.svGroundFx=wet?'mud':dust?'dust':null;if(!c.svGroundFx){c.svGroundPuffs=0;return;}
 const motion=Math.max(speed,Math.abs(c.wheelSpin||0)*120,(c.sv32Burnout?80:0));if(motion<12||particles.length>=290){c.svGroundPuffs=0;return;}
 const dx=c.x-view.cx,dy=c.y-view.cy,span=Math.hypot(view.w,view.h)/(2*Math.max(.01,view.s))+150;if(c!==player&&dx*dx+dy*dy>span*span){c.svGroundPuffs=0;return;}
 c.svGroundPuffs=(c.svGroundPuffs||0)+dt*(c===player?9:5)*Math.min(1.5,motion/80);if(c.svGroundPuffs<1)return;c.svGroundPuffs-=1;
 const fx=Math.cos(c.a),fy=Math.sin(c.a),ax=c.spec.length*.5*c.spec.wheelbase,sign=c.vx*fx+c.vy*fy<0?-1:1;
 const axle=(c.spec.drive==='FWD'?1:-1)*ax,drive=sign*(18+Math.min(90,motion*.55));
 for(const side of [-1,1]){
  const lat=side*c.spec.width*.43,scatter=side*(8+iaVfxRand()*20),life=wet?.32+iaVfxRand()*.26:.62+iaVfxRand()*.48;
  particles.push({x:c.x+fx*axle-fy*lat,y:c.y+fy*axle+fx*lat,vx:c.vx*.17-fx*drive-fy*scatter,vy:c.vy*.17-fy*drive+fx*scatter,life,max:life,size:wet?1.5+iaVfxRand()*3.3:4+iaVfxRand()*4,color:wet?(iaVfxRand()<.5?'#513823':'#8a6344'):'#bba17b',ground:c.svGroundFx});
 }
}
function svGenerate(id,from){return v34Generate(id,from);}
function svWorldRecord(id,from){const r=customRun;if(!r?.survival||!/^sv-(gen|highway)-/.test(id))return null;r.generated??={};return r.generated[id]??(r.generated[id]=(id.startsWith('sv-highway-')?svGenerateHighway(id,from||r.id||SURV_CITY):svGenerate(id,from||r.id||SURV_CITY)));}
function svFactionZones(m){
 if(m.id===SURV_RANGE||m.zones.length)return m;
 const d=mapDims(m),types=['law','snp','scav'].sort(()=>iaGameRand()-.5).slice(0,svInt(1,3));m=meClone(m);
 const used=[],entry=m.spawn||{x:d.w*.18,y:d.h*.5},starter=m.id===SURV_CITY;
 const land=(x,y,spread=true)=>{let best=null,dist=Infinity;for(let yy=1;yy<d.rows-1;yy++)for(let xx=1;xx<d.cols-1;xx++){const s=m.cells[yy*d.cols+xx];if(!['asphalt','dirt','concrete','gravel'].includes(s))continue;const px=(xx+.5)*MAP_CELL,py=(yy+.5)*MAP_CELL,dd=Math.hypot(px-x,py-y);if(dd<dist&&(!starter||Math.hypot(px-entry.x,py-entry.y)>=50*SV32_M+150&&(!spread||used.every(v=>Math.hypot(v.x-px,v.y-py)>420)))&& !m.objects.some(o=>Math.hypot(o.x-px,o.y-py)<(MAP_OBJECTS[o.type]?.[1]||20)+35)){dist=dd;best={x:px,y:py};}}return best||(starter&&spread?land(x,y,false):starter?null:{x,y});};
 for(const f of [...types,...(iaGameRand()<.75?['wander']:[])]){
  let pool=m.objects.filter(o=>f==='law'?['police','hospital','admin'].includes(o.role):f==='snp'?/^(house|flat)/.test(o.type):f==='scav'?['wreck','tree','truckBox','camp'].includes(o.type)||o.role==='camp':mapBuilding(o.type));
  pool=pool.filter(o=>Math.hypot(o.x-(m.spawn?.x||d.w*.18),o.y-(m.spawn?.y||d.h*.5))>380&&used.every(v=>Math.hypot(v.x-o.x,v.y-o.y)>420));
  const anchor=pool.length?svPick(pool):{x:svRand(.2,.8)*d.w,y:svRand(.2,.8)*d.h};const home=land(anchor.x,anchor.y);if(!home)continue;used.push(home);
  const count=1;m.zones.push({id:'faction-'+f,faction:f,x:clamp(home.x-150,50,d.w-350),y:clamp(home.y-150,50,d.h-350),w:300,h:300,count,strength:1,vision:440,home});
 }v33AssignCounts(m);return m;
}
function svFactionKey(f,keys,z=null,i=0){if(f==='wander'&&z?.rackCarrier&&i===0){const wagons=keys.filter(k=>VEHICLES[k].bodyClass==='wagon');if(wagons.length)return svPick(wagons);}
const available=arr=>arr.filter(k=>VEHICLES[k]);if(f==='law')return svPick(available(['caprice','pickup','sedan','prado']));
 if(f==='snp'){const cls=iaGameRand()<.2?['van']:['coupe','hatch','sedan'];return svPick(keys.filter(k=>cls.includes(VEHICLES[k].bodyClass)));}
 return svPick(keys);
}
function svAssignLawSeekers(){
 let ordinal=0;for(const c of cars)if(c.faction==='law'&&!c.bossTank&&!c.sv32Bigfoot){ordinal++;if(c.svLawSeeker==null)c.svLawSeeker=ordinal%3===0;}
}
function svFactionEquip(c,f,z,i=0){
 c.faction=f;c.factionHome=z.home;c.unit=svInt(10,99);c.tireType=svPick(['normal','normal','normal','rain','mud']);c.patrol=svRand(0,TAU);c.factionTarget=null;c.seenAt=-999;c.provoked=false;c.campPerson=0;
 if(f==='law'){c.color='#e3e8e6';c.equipment.left=survItem(svPick(['shotgun','rifle']));c.cargo[0]=survItem(survDef(c.equipment.left).ammo);c.cash=svInt(20,50);}
 if(f==='snp'){c.color=svPick(['#197c91','#473879','#34343b','#d2d6da','#377855']);c.neon=svPick(['#38f3df','#bd5df8','#6be746','#529aff']);c.equipment.left=survItem(svPick(['rifle','sniper','shotgun']));c.cargo[0]=survItem(survDef(c.equipment.left).ammo);if(c.cargo.length>1)c.cargo[1]=survItem(svPick(['strongBat','goodBat','sight2','radar1','radar2','repairkit']));c.cash=svInt(10,30);}
 if(f==='scav'){c.color=svPick(['#796a4e','#71423c','#4c5250','#697344','#89644a']);c.symbol=svInt(0,3);if(iaGameRand()<.60){c.hp=svInt(40,96);c.damageVersion++;}const gun=svPick(['shotgun','sawn','rifle','sniper','flame']);c.equipment.left=survItem(gun);if(c.equipment.left.ammo>1)c.equipment.left.ammo=Math.max(1,Math.floor(c.equipment.left.ammo*svRand(.25,.65)));c.cargo.fill(null);c.cargo[0]=survItem(survDef(c.equipment.left).ammo);if(c.cargo[0]?.n>1)c.cargo[0].n=Math.ceil(c.cargo[0].n*.24);for(const k of ['front','rear','sideL','sideR'])c.equipment[k]=null;const k=svPick(['front','rear','sideL','sideR']);c.equipment[k]=survItem(svPick(Object.values(SURV_ITEMS).filter(d=>d.cat==='armor'&&d.slots.includes(k)&&!['heaven','hell','hermit'].includes(d.id))).id);c.cash=iaGameRand()<.4?svInt(1,10):0;}
 if(f==='wander'){c.color=svPick(palette);c.cash=0;c.equipment.left=survItem(svPick(['shotgun','rifle']));c.cargo[0]=survItem(survDef(c.equipment.left).ammo);if(z.rackCarrier&&i===0&&c.spec.bodyClass==='wagon')svInstallRack(c,'roof',survItem('roofRack'));}
 if(iaGameRand()<.45){c.equipment.window=survItem(svPick(['pistol','sawn']));const i=c.cargo.indexOf(null);if(i>=0)c.cargo[i]=survItem(survDef(c.equipment.window).ammo);}survApplySpec(c);
}
function svHostile(c,v){
 if(c===v||!v.alive||v.tankerStopped||v.tankerEscaped||v.sv32Gone)return false;if(c.bossTank||v.bossTank||c.tanker||v.tanker)return true;if(!c.faction&&!v.faction)return c===player||v===player;
 if(c===player)return v.faction!=='wander'||v.provoked;
 if(v===player)return c.faction!=='wander'||c.provoked;
 if(c.faction===v.faction)return false;
 if(c.faction==='wander'||v.faction==='wander')return c.lastHit===v.id&&clock-c.lastHitAt<9||v.lastHit===c.id&&clock-v.lastHitAt<9;
 return true;
}
function svCanSee(c,v){const dx=v.x-c.x,dy=v.y-c.y,d=Math.hypot(dx,dy),range=(svNight()?300:500)*(svWeather()==='storm'?.68:1);if(d>range)return false;if(d>90&&Math.abs(angleDiff(Math.atan2(dy,dx),c.a))>(svNight()?1.0:1.7))return false;return !survLineBlocked(c.x,c.y,v.x,v.y);}
function svWanderAI(c,dt){
 c.alert=false;c.factionTarget=null;c.campPerson=0;c.lightsOff=false;
 const g=v33NavGrid(),m=customRun.map,n=c.svWander||(c.svWander={goal:null,check:0,until:0,progress:0,dist:Infinity});
 if(clock>=n.check){
  n.check=clock+.75;let threat=null,threatD=380;
  for(const v of cars){if(v===c||!v.alive||!v.faction||v.faction==='wander')continue;const d=Math.hypot(v.x-c.x,v.y-c.y);if(d<threatD){threat=v;threatD=d;}}
  const goal=n.goal,dist=goal?Math.hypot(goal.x-c.x,goal.y-c.y):Infinity;
  if(!goal||dist<80||clock>n.until||dist<n.dist-20){n.progress=clock;n.dist=dist;}
  const stalled=goal&&clock-n.progress>5;
  const unsafe=threat&&goal&&(Math.hypot(goal.x-threat.x,goal.y-threat.y)<threatD+180||threatD<250&&((goal.x-c.x)*(threat.x-c.x)+(goal.y-c.y)*(threat.y-c.y))>0);
  if(n.tunnel&&(unsafe||!svFearTunnelValid(m.objects.find(o=>o.id===n.tunnel))||svEscapeBlocker(c,goal.x,goal.y,true))){n.tunnel=null;n.goal=null;}
  if(!n.goal||(!n.tunnel&&dist<80)||clock>n.until||stalled||unsafe){
   const portal=!threat?svFearChooseTunnel(c,true):null;
   if(portal){n.tunnel=portal.id;n.goal={x:portal.x,y:portal.y};n.until=clock+35;n.progress=clock;n.dist=Math.hypot(portal.x-c.x,portal.y-c.y);delete c.v33Nav;return botSteer(c,portal.x,portal.y,dt,{speed:88,avoidCars:true});}
   n.tunnel=null;
   let best=null;const zones=m.zones||[],start=v33Nearest(g,c.x,c.y),candidates=[];
   for(let i=0;i<24;i++){const a=iaGameRand()*TAU,dist=svRand(350,Math.min(1550,Math.max(W,H)*.62)),x=clamp(c.x+Math.cos(a)*dist,M+75,W-M-75),y=clamp(c.y+Math.sin(a)*dist,M+75,H-M-75),id=v33Cell(g,x,y);if(g.blocked[id])continue;const p=v33CellPoint(g,id),d=Math.hypot(p.x-c.x,p.y-c.y);if(d<260)continue;
    let sep=1100,routePenalty=0;const dx=p.x-c.x,dy=p.y-c.y,d2=dx*dx+dy*dy;
    for(const z of zones)if(z.faction&&z.faction!=='wander'){const zx=z.home?.x??z.x+z.w/2,zy=z.home?.y??z.y+z.h/2;sep=Math.min(sep,Math.hypot(p.x-zx,p.y-zy));const t=clamp(((zx-c.x)*dx+(zy-c.y)*dy)/d2,0,1),near=Math.hypot(c.x+dx*t-zx,c.y+dy*t-zy);if(t>.1&&near<240)routePenalty+=(240-near)*1.4;}
    for(const v of cars)if(v!==c&&v.alive&&v.faction&&v.faction!=='wander')sep=Math.min(sep,Math.hypot(p.x-v.x,p.y-v.y));
    const road=svSurfaceType(m,p.x,p.y),safe=sep>340?0:-(340-sep)*3;
    let away=0;if(threat){const fx=threat.x-c.x,fy=threat.y-c.y,along=(dx*fx+dy*fy)/d,near=Math.hypot(fx-dx*clamp(along/d,0,1),fy-dy*clamp(along/d,0,1));away=Math.min(700,Math.hypot(p.x-threat.x,p.y-threat.y)-threatD)*.8-along*7;if(along>0&&near<210)away-=(210-near)*7;}
    const value=safe+away-routePenalty+Math.min(sep,950)*.45+(['asphalt','concrete','dirt','gravel'].includes(road)?110:0)+d*.18+(v33Line(g,c.x,c.y,p.x,p.y)?100:0);
    candidates.push({p,id,value});
   }
   candidates.sort((a,b)=>b.value-a.value);
   for(const o of candidates.slice(0,4)){if(start<0)break;const path=v33Line(g,c.x,c.y,o.p.x,o.p.y)?[o.id]:v33Path(g,start,o.id);if(path.at(-1)===o.id){best=o.p;break;}if(!best&&path.length){const q=v33CellPoint(g,path.at(-1));if(Math.hypot(q.x-c.x,q.y-c.y)>180)best=q;}}
   if(best){n.goal=best;n.until=clock+24;n.progress=clock;n.dist=Math.hypot(best.x-c.x,best.y-c.y);delete c.v33Nav;}
   else if(!goal||stalled){const target=v33Nearest(g,c.x+Math.cos(c.a)*200,c.y+Math.sin(c.a)*200);n.goal=target>=0?v33CellPoint(g,target):{x:clamp(c.x+150,M+50,W-M-50),y:clamp(c.y+150,M+50,H-M-50)};n.until=clock+4;n.progress=clock;}
  }
 }
 const p=n.goal||{x:clamp(c.x+Math.cos(c.a)*180,M+50,W-M-50),y:clamp(c.y+Math.sin(c.a)*180,M+50,H-M-50)};
 return botSteer(c,p.x,p.y,dt,{speed:88,avoidCars:true});
}
function svFactionAI(c,dt){
 const extra=v33Tactics(c,dt);if(extra)return extra;const home=c.factionHome||{x:c.ai.homeX,y:c.ai.homeY},night=svNight(),f=c.faction;
 if(c.lastHit===player.id&&clock-c.lastHitAt<8)c.provoked=true;
 if(f==='wander'&&!c.provoked)return svWanderAI(c,dt);
 c.scan=(c.scan||0)-dt;
 if(c.scan<=0){
  c.scan=.18+iaGameRand()*.14;
  const visible=cars.filter(v=>svHostile(c,v)&&!v33EntryProtected(v,c)&&svCanSee(c,v));
  const ally=cars.find(v=>v!==c&&v.alive&&v.faction===f&&v.factionTarget?.alive&&clock-(v.directSeenAt??-999)<2.5&&Math.hypot(v.x-c.x,v.y-c.y)<420);
  const directlyVisible=new Set(visible);if(ally&&svHostile(c,ally.factionTarget)&&!visible.includes(ally.factionTarget))visible.push(ally.factionTarget);
  if(visible.length){const members=cars.filter(v=>v!==c&&v.faction===f&&v.factionTarget===player).length;
   visible.sort((a,b)=>{const score=v=>Math.hypot(v.x-c.x,v.y-c.y)+(v===player?(members<1?-120:75):0)-(v===c.factionTarget?65:0);return score(a)-score(b);});c.factionTarget=visible[0];if(directlyVisible.has(c.factionTarget)){c.seenAt=clock;c.directSeenAt=clock;c.lastKnown={x:c.factionTarget.x,y:c.factionTarget.y};}else if(ally){c.seenAt=ally.directSeenAt;c.lastKnown={...ally.lastKnown};}if(!c.alert&&c.factionTarget===player)notify(SV_FACTIONS[f].name+' · ОБНАРУЖИЛИ ТЕБЯ');}
 }
 if(c.factionTarget&&(!c.factionTarget.alive||clock-c.seenAt>5.5)){c.factionTarget=null;c.alert=false;}
 const target=c.factionTarget;c.alert=!!target;c.lightsOff=false;if(target&&v33EntryProtected(target,c)){c.factionTarget=null;c.alert=false;return {gas:0,brake:1,steer:0};}
 if(!target){if(f==='wander')return svWanderAI(c,dt);if(night&&f!=='wander'){const dx=home.x-c.x,dy=home.y-c.y,dist=Math.hypot(dx,dy);if(dist<100&&Math.hypot(c.vx,c.vy)<15){c.campPerson=f==='law'?0:Math.min(1,(c.campPerson||0)+dt*1.6);c.lightsOff=f!=='law';return {gas:0,brake:0,steer:0};}c.campPerson=0;return botSteer(c,home.x+Math.cos(c.unit)*50,home.y+Math.sin(c.unit)*50,dt,{speed:110,stop:true,avoidCars:true});}
  c.campPerson=0;const patrol=c.patrol||0,r=170+35*(c.id%3),tx=clamp(home.x+Math.cos(patrol)*r,M+50,W-M-50),ty=clamp(home.y+Math.sin(patrol)*r,M+50,H-M-50);if(Math.hypot(c.x-tx,c.y-ty)<65)c.patrol=patrol+1.6;return botSteer(c,tx,ty,dt,{speed:125,avoidCars:true});
 }
 if(c.v34Person&&!c.v34Person.dead){c.campPerson=1;return {gas:0,brake:1,steer:0};}
 const seeing=clock-(c.directSeenAt??-999)<.55,aim=seeing?target:c.lastKnown||target,dist=Math.hypot(aim.x-c.x,aim.y-c.y),heading=Math.atan2(aim.y-c.y,aim.x-c.x),gun=survGet(c,'left'),lead=clamp(dist/350,.1,.7);
 let tx=aim.x+(seeing?target.vx*lead:0),ty=aim.y+(seeing?target.vy*lead:0);
 if(f==='law'||f==='snp'){const range=gun?.range||190;if(dist<range*.8&&dist>range*.22&&Math.abs(angleDiff(heading,c.a))<.30){return {gas:dist<range*.43?0:.21,brake:Math.hypot(c.vx,c.vy)>45?.55:0,steer:clamp(angleDiff(heading,c.a)*2,-1,1)};}
  if(dist<range*.26){tx=c.x+Math.cos(heading+Math.PI+(c.id%2?.65:-.65))*150;ty=c.y+Math.sin(heading+Math.PI+(c.id%2?.65:-.65))*150;}}
 else if(f==='scav'&&dist>110){const side=c.id%2?1:-1;tx+=Math.cos(target.a+side*Math.PI/2)*75;ty+=Math.sin(target.a+side*Math.PI/2)*75;}
 return botSteer(c,clamp(tx,M+45,W-M-45),clamp(ty,M+45,H-M-45),dt,{speed:f==='scav'?235:190,avoidCars:dist>135});
}
function svReveal(){const r=customRun,m=r.map;if(r.root===SURV_RANGE||m.builtin)return;const d=mapDims(m);r.discovered??={};const set=r.discovered[r.id]??(r.discovered[r.id]=new Set());const cx=Math.floor(player.x/MAP_CELL),cy=Math.floor(player.y/MAP_CELL),radius=svNight()?(svBarOn(player)&&svBarItem(player)?.id==='lightbar'?6:4):7;
 for(let yy=Math.max(0,cy-radius);yy<=Math.min(d.rows-1,cy+radius);yy++)for(let xx=Math.max(0,cx-radius);xx<=Math.min(d.cols-1,cx+radius);xx++)if(Math.hypot(xx-cx,yy-cy)<=radius)set.add(yy*d.cols+xx);
}
function svExplored(x,y){const r=customRun;if(!r?.survival||r.map.builtin)return true;const d=mapDims(r.map);return !!r.discovered?.[r.id]?.has(Math.floor(y/MAP_CELL)*d.cols+Math.floor(x/MAP_CELL));}
function svDrawDiscovery(g,s,ox,oy){const r=customRun;if(!r?.survival||r.map.builtin)return;const d=mapDims(r.map),set=r.discovered?.[r.id];if(!set)return;for(const i of set){const x=i%d.cols,y=Math.floor(i/d.cols);g.fillStyle=MAP_SURFACES[r.map.cells[i]]?.[1]||'#2d3f35';g.fillRect(ox+x*MAP_CELL*s,oy+y*MAP_CELL*s,MAP_CELL*s+.3,MAP_CELL*s+.3);}}
function svWorldTick(dt){const r=customRun;if(!r?.survival)return;r.weatherTimer=(r.weatherTimer||0)-dt;if(r.weatherTimer<=0){r.weather=r.nextWeather||sv25NextWeather();r.nextWeather=sv25NextWeather();r.weatherTimer=svRand(100,190);}r.revealTick=(r.revealTick||0)-dt;if(r.revealTick<=0){r.revealTick=.15;svReveal();}
 sv25WeatherTick(r,dt);r.thunder=Math.max(0,(r.thunder||0)-dt);if(svWeather()==='storm'){r.nextThunder=(r.nextThunder??svRand(7,18))-dt;if(r.nextThunder<=0){r.thunder=.42;r.nextThunder=svRand(8,23);svThunder();}}else r.nextThunder=null;
}
function svThunder(){if(!settings.soundEnabled||!audioCtx||!audioMaster)return;try{const sec=1.9,n=Math.floor(audioCtx.sampleRate*sec),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),a=buf.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=v*.94+(iaAudioRand()*2-1)*.06;a[i]=v*Math.exp(-i/n*4)*Math.min(1,i/800);}const b=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();b.buffer=buf;filter.type='lowpass';filter.frequency.value=400;gain.gain.value=.75;b.connect(filter).connect(gain).connect(audioMaster);b.start(audioCtx.currentTime+.35);}catch{}}
function svDrawCamps(g){const camps=new Map();for(const c of cars){if(!c.alive||!c.faction||c.faction==='wander'||!c.factionHome)continue;camps.set(c.faction,c.factionHome);}
 for(const [f,h] of camps){if(f==='law')continue;const a=.65+.35*Math.sin(clock*15);const glow=g.createRadialGradient(h.x,h.y,3,h.x,h.y,65+a*8);glow.addColorStop(0,'#ffb34b72');glow.addColorStop(.35,'#f18b3035');glow.addColorStop(1,'#f18b3000');g.fillStyle=glow;g.fillRect(h.x-75,h.y-75,150,150);g.fillStyle='#452f24';g.fillRect(h.x-7,h.y-5,14,10);g.fillStyle='#f7a44c';g.beginPath();g.arc(h.x,h.y,5+a*3,0,TAU);g.fill();g.fillStyle='#ffe19b';g.beginPath();g.arc(h.x,h.y,2.6,0,TAU);g.fill();}
}
function svFactionBody(g,c,d){if(!c.faction)return;const {L,B,roof,belt,rhi,rlo}=d,plane=(x,y,z,fn)=>{const p=d.project(x,y,z);g.save();g.transform(d.cp,-d.sp*d.sr,0,d.cr,p[0],p[1]);fn();g.restore();};
 if(c.faction==='law'){plane(0,0,belt,()=>{g.fillStyle='#254361';g.fillRect(-L*.69,-B*.94,L*1.38,3);g.fillRect(-L*.69,B*.94-3,L*1.38,3);});plane((rhi+rlo)/2,0,roof,()=>{g.fillStyle='#1a2a3d';g.fillRect(-8,-B*.72,16,B*1.44);g.fillStyle='#fff';g.font='900 9px system-ui';g.textAlign='center';g.fillText(c.unit,0,3);});plane(L*.62,0,belt,()=>{g.fillStyle='#d4b35c';g.beginPath();for(let j=0;j<12;j++){const a=j*TAU/12,r=j%2?3:7;j?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.strokeStyle='#423c28';g.stroke();});plane(rlo+2,0,roof+1,()=>{g.fillStyle='#212a32';g.fillRect(-3,-B*.7,6,B*1.4);const pulse=c.alert?Math.floor(clock*5)%2:0;g.fillStyle=pulse?'#ff394c':'#783039';g.fillRect(-2,-B*.67,4,B*.62);g.fillStyle=pulse?'#284a80':'#3da8ff';g.fillRect(-2,1,4,B*.62);});}
 if(c.faction==='snp'&&(!svNight()||c.alert||c.campPerson>0)){g.save();g.strokeStyle=c.neon;g.shadowColor=c.neon;g.shadowBlur=8;g.lineWidth=2;g.beginPath();g.moveTo(-L*.75,-B);g.lineTo(L*.65,-B);g.moveTo(-L*.75,B);g.lineTo(L*.65,B);g.stroke();g.restore();}
 if(c.faction==='scav'){plane(L*.54,0,belt,()=>{g.fillStyle='#532f27';g.font='900 9px system-ui';g.textAlign='center';if(c.symbol===2){g.beginPath();g.moveTo(-6,-2);g.lineTo(-8,-8);g.lineTo(-3,-4);g.lineTo(3,-4);g.lineTo(8,-8);g.lineTo(6,-2);g.lineTo(0,7);g.closePath();g.fill();}else{g.fillText(['666','AVE','', '⛧'][c.symbol||0],0,3);if(c.symbol===1){g.font='700 5px system-ui';g.fillText('SATAN',0,8);}}});plane((rhi+rlo)/2,0,roof,()=>{g.fillStyle='#5b462c66';for(let i=0;i<10;i++){g.beginPath();g.ellipse(Math.sin(i*5)*L*.18,Math.cos(i*3)*B*.63,3+(i%3),1.7,0,0,TAU);g.fill();}});}
}
const svDarkCanvas=document.createElement('canvas'),svDarkG=svDarkCanvas.getContext('2d');
function svEnvironmentRender(g,now){const r=customRun,w=svWeather(),night=svNight(),flash=clamp((r.thunder||0)*2.6,0,1);if(night){
 const scale=Math.min(1,800/view.w,600/view.h);let ww=Math.ceil(view.w*scale),hh=Math.ceil(view.h*scale);if(svDarkCanvas.width!==ww||svDarkCanvas.height!==hh){svDarkCanvas.width=ww;svDarkCanvas.height=hh;}const q=svDarkG;q.setTransform(scale,0,0,scale,0,0);q.clearRect(0,0,view.w,view.h);q.fillStyle='rgba(4,7,15,'+(.96-flash*.58)+')';q.fillRect(0,0,view.w,view.h);
 q.save();q.translate(view.w/2,view.h/2);q.rotate(view.rotation);q.scale(view.s,view.s);q.translate(-view.cx,-view.cy);q.globalCompositeOperation='destination-out';
 function pool(x,y,rad,alpha=1){if(rad<1)return;const grad=q.createRadialGradient(x,y,0,x,y,rad);grad.addColorStop(0,'rgba(0,0,0,'+alpha+')');grad.addColorStop(.45,'rgba(0,0,0,'+alpha*.86+')');grad.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=grad;q.fillRect(x-rad,y-rad,rad*2,rad*2);}
 for(const c of cars){if(!c.alive)continue;if(Math.hypot(c.x-view.cx,c.y-view.cy)>Math.hypot(view.w,view.h)/view.s+420)continue;q.save();q.translate(c.x,c.y);q.rotate(c.a);const bar=c.equipment?.roof?.id==='lightbar',pickup=c.spec.bodyClass==='pickup'&&!c.barDetached,reach=(bar?510:pickup?340:245)*(w==='storm'?.78:w==='snow'?.85:1),spread=bar?.61:.35,L=c.spec.length/2;pool(0,0,L*1.6,.40);q.save();q.beginPath();q.moveTo(L-6,0);q.arc(L-6,0,reach,-spread,spread);q.closePath();q.clip();pool(L-6,0,reach,1);q.restore();pool(-L-12,0,48,.33);if(c.faction==='law')pool(0,0,70,.50);if(c.faction==='snp'&&(c.alert||c.campPerson>0))pool(0,0,65,.37);q.restore();}
 for(const z of r.map.zones)if(z.faction&&z.faction!=='law'&&z.faction!=='wander'&&z.home)pool(z.home.x,z.home.y,96,.88);
 q.restore();g.save();g.drawImage(svDarkCanvas,0,0,view.w,view.h);g.restore();}
 if(w!=='clear'){g.save();const snow=w==='snow',storm=w==='storm',count=Math.floor(Math.min(340,view.w*view.h/(snow?4300:storm?2300:4300))),time=now*.001;g.fillStyle=snow?'#fff':'#cbe1f0';g.strokeStyle='rgba(194,221,243,'+(storm?.38:.27)+')';g.lineWidth=storm?1.4:.8;g.beginPath();for(let i=0;i<count;i++){const x=((i*173.39+time*(snow?18:120))%view.w+view.w)%view.w,y=((i*97.19+time*(snow?31:storm?810:540))%view.h+view.h)%view.h;if(snow){g.globalAlpha=.58;g.fillRect(x,y,1+i%3,1+i%3);}else{g.moveTo(x,y);g.lineTo(x-7,y+(storm?24:16));}}if(!snow)g.stroke();g.restore();}
 if(flash>0){g.fillStyle='rgba(215,232,255,'+flash*.22+')';g.fillRect(0,0,view.w,view.h);}
}

function svEnsureRackCarrier(m){
 const match=/^sv-gen-(\d+)$/.exec(m.id);if(!match||Number(match[1])%2!==0||m.mystery)return m;
 const existing=m.zones.find(z=>z.faction==='wander'&&z.count>0);if(existing){existing.rackCarrier=true;return m;}
 const d=mapDims(m),entry=m.spawn||{x:d.w/2,y:d.h/2};let best=null,score=-Infinity;
 for(let yy=2;yy<d.rows-2;yy++)for(let xx=2;xx<d.cols-2;xx++){
  if(!['asphalt','concrete','dirt','gravel'].includes(m.cells[yy*d.cols+xx]))continue;
  const x=(xx+.5)*MAP_CELL,y=(yy+.5)*MAP_CELL,dist=Math.hypot(x-entry.x,y-entry.y);if(dist<400||m.objects.some(o=>Math.hypot(o.x-x,o.y-y)<(MAP_OBJECTS[o.type]?.[1]||20)+85))continue;
  const sep=m.zones.reduce((n,z)=>Math.min(n,Math.hypot(x-(z.home?.x??z.x+z.w/2),y-(z.home?.y??z.y+z.h/2))),1500),v=Math.min(dist,1500)+sep;
  if(v>score){score=v;best={x,y};}
 }
 if(!best)best={x:clamp(entry.x+400,100,d.w-100),y:clamp(entry.y+400,100,d.h-100)};
 m.zones.push({id:'wander-rack-'+match[1],faction:'wander',x:best.x-45,y:best.y-45,w:90,h:90,count:1,strength:1,vision:440,home:best,rackCarrier:true});return m;
}
function svPrepareMap(m){
 if(m.sv32Hunt||m.highwayRoute)return m;if(m.id===SURV_RANGE){sv32Canopies(m);return m;}
 // Preserve hand-made encounter zones; first settlement exits into generated territory.
 if(m.id===SURV_CITY){m=meClone(m);const tunnel=m.objects.find(o=>o.type==='tunnel');if(tunnel&&!tunnel.target)tunnel.target='sv-gen-2';}
 if(customRun.hostage?.state==='escort'&&customRun.hostage.target===m.id)return sv27MysteryPrepare(m);
 sv32Canopies(m);return svEnsureRackCarrier(sv32Prepare(sv25Prepare(svMaybeAmbush(svFactionZones(m)))));
}

function svDrawRoadDetails(g,m){
 if(!m.procedural)return;if(m.v34Vector&&!m.highwayRoute){v34RoadDetails(g,m);return;}const d=mapDims(m),y=m.highwayY;
 if(m.highwayRoute){g.save();for(const off of [-180,-108,-36,36,108,180]){g.strokeStyle=Math.abs(off)===180?'#d9d7c3':'#c6c3a9';g.lineWidth=Math.abs(off)===180?3:2;g.setLineDash(Math.abs(off)===180?[]:[25,30]);g.beginPath();for(let yy=100;yy<d.h-80;yy+=20){const xx=svHighwayCenter(m,yy)+off;if(m.tankerEvent&&off===-180&&v34TankerExitNear(m,yy)){g.moveTo(xx,yy);continue;}yy===100||(m.tankerEvent&&off===-180&&v34TankerExitNear(m,yy-20))?g.moveTo(xx,yy):g.lineTo(xx,yy);}g.stroke();}g.restore();return;}
 g.save();g.strokeStyle='#c8c5ac99';g.lineWidth=2;g.setLineDash([15,23]);for(const road of m.roads||[]){if(road.type!=='asphalt'||road.width>=190)continue;g.beginPath();road.p.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();}g.restore();
 g.save();g.strokeStyle='#c4c1a5';g.lineWidth=2;g.setLineDash([24,28]);for(const yy of [y-35,y+35]){g.beginPath();g.moveTo(d.w*.02,yy);g.lineTo(d.w*.98,yy);g.stroke();}g.setLineDash([]);g.strokeStyle='#d7d5c0';g.lineWidth=3;
 for(const yy of [y-91,y+91]){g.beginPath();let a=d.w*.02;for(const j of m.junctions||[]){g.moveTo(a,yy);g.lineTo(j-85,yy);a=j+85;}g.moveTo(a,yy);g.lineTo(d.w*.98,yy);g.stroke();}
 g.restore();
}
