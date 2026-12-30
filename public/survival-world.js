'use strict';
// Survival world: persistent per-run territories, discovery, weather and factions.
const SV_TIRES={normal:'Обычные шины',stud:'Шипованные',rain:'Дождевые',mud:'Грязевые'};
const SV_FACTIONS={highway:{name:'Шоссейная банда',color:'#f3a760'},law:{name:'ЛАВ',color:'#d4e6f1'},snp:{name:'СНП',color:'#45f3e1'},scav:{name:'Падальщики',color:'#a96345'},wander:{name:'Бродяга',color:'#b5bd91'}};
const svPick=a=>a[Math.floor(iaGameRand()*a.length)],svRand=(a,b)=>a+iaGameRand()*(b-a),svInt=(a,b)=>Math.floor(svRand(a,b+1));
const svTireName=k=>SV_TIRES[k]||SV_TIRES.normal;
function svWeather(){const r=customRun;if(r?.map?.sv717Grave)return r.map.sv717Rain?'storm':'clear';if(r?.map?.desert){const w=settings.survWeather==='auto'?r.weather:settings.survWeather;return w==='heat'&&sv25WeatherAllowed(r,'heat')?'heat':'clear';}return r?.root===SURV_RANGE&&r.svRangeWeather?r.svRangeWeather:settings.survWeather==='auto'?(r?.weather||'clear'):settings.survWeather||'clear';}
function svNight(){return !!settings.survNight||!!customRun&&v33Darkness()>.5;}
function svTireGrip(t,surface,w){
 if(surface==='ice')return .01;if(w==='blizzard'&&surface==='mud')return .72;if(w==='blizzard'&&surface==='snow')return ({normal:.35,stud:.85,mud:.70,rain:.35})[t]??.35;
 if(w==='blizzard')w='snow';
 const category=surface==='mud'||surface==='fineSand'||surface==='grass'&&['rain','storm'].includes(w)?'mud':surface==='snow'||w==='snow'?'snow':['rain','storm'].includes(w)||surface==='water'?'rain':'dry';
 const table={normal:{dry:1,rain:.70,snow:.48,mud:.48},stud:{dry:.40,rain:.40,snow:1,mud:.90},rain:{dry:.85,rain:1,snow:.60,mud:.60},mud:{dry:.70,rain:.40,snow:.85,mud:1}};
 const k=table[t]||table.normal;if(surface==='grass'&&(w==='rain'||w==='storm'))return k.dry*.75;return k[category]*(w==='storm'&&category==='rain'?.86:1);
}
function svSurfaceType(m,x,y){if(m.builtin)return 'asphalt';if(svWeather()==='blizzard'){const surface=sv29Surface(m,x,y);if(surface==='water')return 'ice';return sv79SnowAt(m,x,y)?'snow':surface;}if(sv79SnowAt(m,x,y))return 'snow';if(typeof sv29Surface==='function')return sv29Surface(m,x,y);const d=mapDims(m);return m.cells[clamp(Math.floor(y/MAP_CELL),0,d.rows-1)*d.cols+clamp(Math.floor(x/MAP_CELL),0,d.cols-1)]||'grass';}
function svAwdMudTrap(c,s,w,t){return c.spec.drive==='AWD'&&s==='mud'&&(w==='rain'||w==='storm')&&t==='normal'&&c.equipment?.wheels?.id!=='bigfootWheels';}
function svGrip(c,dt){
 const m=customRun.map,s=svSurfaceType(m,c.x,c.y),w=svWeather(),t=c===player?customRun.tireType||'normal':c.tireType||'normal',grip=v33WeatherGrip(t,s,w),base={asphalt:1,concrete:1,dirt:.90,grass:c.sv32Bigfoot||c.equipment?.wheels?.id==='bigfootWheels'?.88:t==='rain'?.92:['mud','stud'].includes(t)?.95:.87,sand:.75,fineSand:.65,gravel:.90,mud:1,snow:1,water:.75}[s]||.8;
 c.sv710Surface=s;
 const speed=Math.hypot(c.vx,c.vy),wet=w==='rain'||w==='storm',soft=s==='fineSand',risk=s==='dirt'&&wet&&(customRun.wetness||0)>.65&&sv29Hash(Math.floor(c.x/MAP_CELL),Math.floor(c.y/MAP_CELL),c.id+17)<.20;
 c.sv711DirtSink=risk?clamp((c.sv711DirtSink||0)+dt*(speed*SPEED_KMH<15?.32:-1.2),0,1):0;
 const muddy=w!=='blizzard'&&(s==='mud'||soft||risk&&c.sv711DirtSink>.95);
 // Rolling resistance increases as a slow car sinks; fast entry retains momentum.
 const awd=c.spec.drive==='AWD',trap=svAwdMudTrap(c,s,w,t)||awd&&soft,graveMud=m.sv717Grave&&s==='mud',viscosity=graveMud?.70:1;
 const drag=muddy?(1-grip)*(.16+1.8/(1+speed/42))+(1-grip)*.36: s==='water'?.23:0;
 c.svAwdMudTrap=trap;
 if(w==='blizzard'){c.mudSink=0;c.surfaceDrag=0;c.svAwdMudTrap=false;c.svMonoMudTrap=false;sv710GroundEffects(c,dt,s,w,speed);return s==='ice'?.01:base*grip*(c===player?.65+.35*customRun.tires/100:1)*(c.equipment?.wheels?.id==='wheelUp'?1.12:1);}
 c.svMonoMudTrap=!awd&&muddy&&(wet||soft)&&speed*SPEED_KMH<(soft?22:50);
 if(awd){
  // A moving AWD can pull through mud; only a stopped vehicle on road tyres
  // in an actual rain-soaked mud patch may accumulate sink.
  c.mudSink=trap?clamp((c.mudSink||0)+dt*(speed<5?(.20+(customRun.wetness||0)*.20)*viscosity:-1.6),0,1):0;
  c.surfaceDrag=muddy?Math.min(drag,.14)+(trap?c.mudSink*.85:0):drag;
 }else{c.surfaceDrag=drag;c.mudSink=c.svMonoMudTrap&&!c.sv29Escape?(graveMud?clamp((c.mudSink||0)+dt*(.55+(customRun.wetness||0)*.25)*viscosity*(t==='mud'?.25:t==='stud'?.55:t==='rain'?.75:1),0,1):soft?clamp((c.mudSink||0)+dt*.65,0,1):1):muddy?Math.max(0,(c.mudSink||0)-dt*.55):0;if(muddy&&c.mudSink>0)c.surfaceDrag+=c.mudSink*(1-grip)*(1.0+(customRun.wetness||0)*2.4);}
 if(graveMud)c.surfaceDrag*=viscosity;
 if(!m.desert)svGroundSpray(c,dt,s,w,speed);if(!m.desert)sv710GroundEffects(c,dt,s,w,speed);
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
 const land=(x,y,spread=true)=>{let best=null,dist=Infinity;for(let yy=1;yy<d.rows-1;yy++)for(let xx=1;xx<d.cols-1;xx++){const s=m.cells[yy*d.cols+xx];if(!['asphalt','dirt','concrete','gravel'].includes(s))continue;const px=(xx+.5)*MAP_CELL,py=(yy+.5)*MAP_CELL,dd=Math.hypot(px-x,py-y);if(dd<dist&&(!starter||Math.hypot(px-entry.x,py-entry.y)>=50*SV32_M+150&&(!spread||used.every(v=>Math.hypot(v.x-px,v.y-py)>420)))&& !m.objects.some(o=>Math.hypot(o.x-px,o.y-py)<sv711ObjectRadius(o)+35)){dist=dd;best={x:px,y:py};}}return best||(starter&&spread?land(x,y,false):starter?null:{x,y});};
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
 if(typeof coopSurvActive==='function'&&coopSurvActive()&&(c.coopHuman||v.coopHuman)){if(c===v||!v.alive||c.sv714Stock||v.sv714Stock||c.coopHuman&&v.coopHuman)return false;const other=c.coopHuman?v:c;return other.faction!=='wander'||!!other.provoked;}
 if(svHeroTruce(c,v)||c===v||c.sv714Stock||v.sv714Stock||!v.alive||v.tankerStopped||v.tankerEscaped||v.sv32Gone)return false;if(c.bossTank||v.bossTank||c.tanker||v.tanker)return true;if(!c.faction&&!v.faction)return c===player||v===player;
 if(c===player)return v.faction!=='wander'||v.provoked;
 if(v===player)return c.faction!=='wander'||c.provoked;
 if(c.faction===v.faction)return false;
 if(c.faction==='wander'||v.faction==='wander')return c.lastHit===v.id&&clock-c.lastHitAt<9||v.lastHit===c.id&&clock-v.lastHitAt<9;
 return true;
}
function svWanderAI(c,dt){
 c.alert=false;c.factionTarget=null;c.campPerson=0;c.lightsOff=false;
 const g=v33NavGrid(),m=customRun.map,n=c.svWander||(c.svWander={goal:null,check:0,until:0,progress:0,dist:Infinity});
 if(clock>=n.check){
  n.check=clock+.75;let threat=null,threatD=380;
  for(const v of cars){if(v===c||!v.alive||!v.faction||v.faction==='wander')continue;const d=Math.hypot(v.x-c.x,v.y-c.y);if(d<threatD){threat=v;threatD=d;}}
  if(threat)c.iaOffroadUntil=clock+1;const goal=n.goal,dist=goal?Math.hypot(goal.x-c.x,goal.y-c.y):Infinity;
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
  const directlyVisible=new Set(visible.filter(v=>v!==player||iaBotDirect(c,v)));if(ally&&svHostile(c,ally.factionTarget)&&(ally.factionTarget!==player||sv714PlayerSeesBot(c))&&!visible.includes(ally.factionTarget))visible.push(ally.factionTarget);
  if(visible.length){const members=cars.filter(v=>v!==c&&v.faction===f&&v.factionTarget===player).length;
   visible.sort((a,b)=>{const score=v=>Math.hypot(v.x-c.x,v.y-c.y)+(v===player?(members<1?-120:75):0)-(v===c.factionTarget?65:0);return score(a)-score(b);});c.factionTarget=visible[0];if(directlyVisible.has(c.factionTarget)){c.seenAt=clock;c.directSeenAt=clock;c.lastKnown={x:c.factionTarget.x,y:c.factionTarget.y};}else if(ally){c.seenAt=ally.directSeenAt;c.lastKnown={...ally.lastKnown};}if(!c.alert&&c.factionTarget===player)notify(SV_FACTIONS[f].name+' · ОБНАРУЖИЛИ ТЕБЯ');}
 }
 if(c.factionTarget&&(!c.factionTarget.alive||(c.factionTarget===player?false:clock-c.seenAt>5.5))){c.factionTarget=null;c.alert=false;}
 const target=c.factionTarget;c.alert=!!target;c.lightsOff=false;if(target&&v33EntryProtected(target,c)){c.factionTarget=null;c.alert=false;return {gas:0,brake:1,steer:0};}
 if(!target){if(c.sv714Law){const q=c.sv714SearchGoal;if(!q||clock>q.until||Math.hypot(c.x-q.x,c.y-q.y)<100){const a=svRand(0,TAU);c.sv714SearchGoal={x:clamp(player.x+Math.cos(a)*260,M+60,W-M-60),y:clamp(player.y+Math.sin(a)*260,M+60,H-M-60),until:clock+8};}return botSteer(c,c.sv714SearchGoal.x,c.sv714SearchGoal.y,dt,{speed:145,avoidCars:true});}if(f==='wander')return svWanderAI(c,dt);if(night&&f!=='wander'){const dx=home.x-c.x,dy=home.y-c.y,dist=Math.hypot(dx,dy);if(dist<100&&Math.hypot(c.vx,c.vy)<15){c.campPerson=f==='law'?0:Math.min(1,(c.campPerson||0)+dt*1.6);c.lightsOff=f!=='law';return {gas:0,brake:0,steer:0};}c.campPerson=0;return botSteer(c,home.x+Math.cos(c.unit)*50,home.y+Math.sin(c.unit)*50,dt,{speed:110,stop:true,avoidCars:true});}
  c.campPerson=0;const patrol=c.patrol||0,r=170+35*(c.id%3),tx=clamp(home.x+Math.cos(patrol)*r,M+50,W-M-50),ty=clamp(home.y+Math.sin(patrol)*r,M+50,H-M-50);if(Math.hypot(c.x-tx,c.y-ty)<65)c.patrol=patrol+1.6;return botSteer(c,tx,ty,dt,{speed:125,avoidCars:true});
 }
 if(c.v34Person&&!c.v34Person.dead){c.campPerson=1;return {gas:0,brake:1,steer:0};}
 const seeing=clock-(c.directSeenAt??-999)<.55,aim=seeing?target:c.lastKnown||target,dist=Math.hypot(aim.x-c.x,aim.y-c.y),heading=Math.atan2(aim.y-c.y,aim.x-c.x),gun=survGet(c,'left'),lead=clamp(dist/350,.1,.7);
 if(c.hp<24&&customRun.root!==SURV_RANGE&&!c.svFearRage){c.iaOffroadUntil=clock+1;const a=heading+Math.PI,q=sv713FleeRoad(c,target,clamp(c.x+Math.cos(a)*380,M+55,W-M-55),clamp(c.y+Math.sin(a)*380,M+55,H-M-55));return botSteer(c,q.x,q.y,dt,{speed:215,avoidCars:true});}
 const weapons=['left','right','roof','window','trunkWeapon'].map(s=>({s,d:survGet(c,s),i:c.equipment?.[s]})).filter(x=>x.d?.range&&(x.d.mag==null||x.i.ammo>0||c.cargo?.some(i=>i?.id===x.d.ammo)));
 if(seeing&&weapons.length){const fire=weapons.find(x=>survTarget(c,x.d,x.s));if(fire){c.sv713AimSince=clock;const err=angleDiff(heading,c.a);return {gas:0,brake:Math.hypot(c.vx,c.vy)>35?.65:0,steer:clamp(err*1.8,-1,1)};}c.sv713AimSince??=clock;if(clock-c.sv713AimSince<4){const d=weapons[0].d,offset=dist<d.range*.32?Math.PI:0;return botSteer(c,clamp(aim.x+Math.cos(heading+Math.PI+offset)*d.range*.45,M+50,W-M-50),clamp(aim.y+Math.sin(heading+Math.PI+offset)*d.range*.45,M+50,H-M-50),dt,{speed:145,avoidCars:true});}}

 let tx=aim.x+(seeing?target.vx*lead:0),ty=aim.y+(seeing?target.vy*lead:0);
 if(f==='law'||f==='snp'){const range=gun?.range||190;if(dist<range*.8&&dist>range*.22&&Math.abs(angleDiff(heading,c.a))<.30){return {gas:dist<range*.43?0:.21,brake:Math.hypot(c.vx,c.vy)>45?.55:0,steer:clamp(angleDiff(heading,c.a)*2,-1,1)};}
  if(dist<range*.26){tx=c.x+Math.cos(heading+Math.PI+(c.id%2?.65:-.65))*150;ty=c.y+Math.sin(heading+Math.PI+(c.id%2?.65:-.65))*150;}}
 else if(f==='scav'&&dist>110){const side=c.id%2?1:-1;tx+=Math.cos(target.a+side*Math.PI/2)*75;ty+=Math.sin(target.a+side*Math.PI/2)*75;}
 return botSteer(c,clamp(tx,M+45,W-M-45),clamp(ty,M+45,H-M-45),dt,{speed:f==='scav'?235:190,avoidCars:dist>135});
}
function svExplored(x,y){const r=customRun;if(!r?.survival||r.map.builtin)return true;const d=mapDims(r.map);return !!r.discovered?.[r.id]?.has(Math.floor(y/MAP_CELL)*d.cols+Math.floor(x/MAP_CELL));}
function svDrawDiscovery(g,s,ox,oy){const r=customRun;if(!r?.survival||r.map.builtin)return;const d=mapDims(r.map),set=r.discovered?.[r.id];if(!set)return;for(const i of set){const x=i%d.cols,y=Math.floor(i/d.cols);g.fillStyle=MAP_SURFACES[r.map.cells[i]]?.[1]||'#2d3f35';g.fillRect(ox+x*MAP_CELL*s,oy+y*MAP_CELL*s,MAP_CELL*s+.3,MAP_CELL*s+.3);}}
function svWorldTick(dt){const r=customRun;if(!r?.survival)return;sv711DustTick(r,dt);sv713FireTick();sv713GateTick(r);r.weatherTimer=(r.weatherTimer||0)-dt;if(!r.map.sv717Grave&&r.weatherTimer<=0&&!(r.root===SURV_RANGE&&r.svRangeWeather)){sv25WeatherRoll(r);}r.revealTick=(r.revealTick||0)-dt;if(r.revealTick<=0){r.revealTick=.15;svReveal();}
 if(!r.map.sv717Grave&&!(r.root===SURV_RANGE&&r.svRangeWeather))sv25WeatherTick(r);sv79SnowTick(r,dt);r.thunder=Math.max(0,(r.thunder||0)-dt);if(svWeather()==='storm'&&!(r.map.sv717Grave&&['fight','thanks','reviving'].includes(r.sv717?.phase))){r.nextThunder=(r.nextThunder??svRand(7,18)*(r.map.sv717Grave?.5:1))-dt;if(r.nextThunder<=0){r.thunder=.42;r.nextThunder=svRand(8,23)*(r.map.sv717Grave?.5:1);svThunder();}}else r.nextThunder=null;
}
function svThunder(){if(!settings.soundEnabled||!audioCtx||!audioMaster)return;try{const sec=1.9,n=Math.floor(audioCtx.sampleRate*sec),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),a=buf.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=v*.94+(iaAudioRand()*2-1)*.06;a[i]=v*Math.exp(-i/n*4)*Math.min(1,i/800);}const b=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();b.buffer=buf;filter.type='lowpass';filter.frequency.value=400;gain.gain.value=.75;b.connect(filter).connect(gain).connect(audioMaster);b.start(audioCtx.currentTime+.35);}catch{}}
function svDrawCamps(g){const camps=new Map();for(const c of cars){if(!c.alive||!c.faction||c.faction==='wander'||!c.factionHome)continue;camps.set(c.faction,c.factionHome);}
 for(const [f,h] of camps){if(f==='law')continue;const a=.65+.35*Math.sin(clock*15);const glow=g.createRadialGradient(h.x,h.y,3,h.x,h.y,65+a*8);glow.addColorStop(0,'#ffb34b72');glow.addColorStop(.35,'#f18b3035');glow.addColorStop(1,'#f18b3000');g.fillStyle=glow;g.fillRect(h.x-75,h.y-75,150,150);g.fillStyle='#452f24';g.fillRect(h.x-7,h.y-5,14,10);g.fillStyle='#f7a44c';g.beginPath();g.arc(h.x,h.y,5+a*3,0,TAU);g.fill();g.fillStyle='#ffe19b';g.beginPath();g.arc(h.x,h.y,2.6,0,TAU);g.fill();}
}
function svFactionBody(g,c,d){if(!c.faction)return;const {L,B,roof,belt,rhi,rlo}=d,plane=(x,y,z,fn)=>{const p=d.project(x,y,z);g.save();g.transform(d.cp,-d.sp*d.sr,0,d.cr,p[0],p[1]);fn();g.restore();};
 if((c.sv714Livery??c.faction)==='law'){plane(0,0,belt,()=>{g.fillStyle='#254361';g.fillRect(-L*.69,-B*.94,L*1.38,3);g.fillRect(-L*.69,B*.94-3,L*1.38,3);});plane((rhi+rlo)/2,0,roof,()=>{g.fillStyle='#1a2a3d';g.fillRect(-8,-B*.72,16,B*1.44);g.fillStyle='#fff';g.font='900 9px system-ui';g.textAlign='center';g.fillText(c.unit,0,3);});plane(L*.62,0,belt,()=>{g.fillStyle='#d4b35c';g.beginPath();for(let j=0;j<12;j++){const a=j*TAU/12,r=j%2?3:7;j?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.strokeStyle='#423c28';g.stroke();});plane(rlo+2,0,roof+1,()=>{g.fillStyle='#212a32';g.fillRect(-3,-B*.7,6,B*1.4);const pulse=c.alert?Math.floor(clock*5)%2:0;g.fillStyle=pulse?'#ff394c':'#783039';g.fillRect(-2,-B*.67,4,B*.62);g.fillStyle=pulse?'#284a80':'#3da8ff';g.fillRect(-2,1,4,B*.62);});}
 if((c.sv714Livery??c.faction)==='snp'&&(!svNight()||c.alert||c.campPerson>0)){g.save();g.strokeStyle=c.neon;g.shadowColor=c.neon;g.shadowBlur=8;g.lineWidth=2;g.beginPath();g.moveTo(-L*.75,-B);g.lineTo(L*.65,-B);g.moveTo(-L*.75,B);g.lineTo(L*.65,B);g.stroke();g.restore();}
 if((c.sv714Livery??c.faction)==='scav'){plane(L*.54,0,belt,()=>{g.fillStyle='#532f27';g.font='900 9px system-ui';g.textAlign='center';if(c.symbol===2){g.beginPath();g.moveTo(-6,-2);g.lineTo(-8,-8);g.lineTo(-3,-4);g.lineTo(3,-4);g.lineTo(8,-8);g.lineTo(6,-2);g.lineTo(0,7);g.closePath();g.fill();}else{g.fillText(['666','AVE','', '⛧'][c.symbol||0],0,3);if(c.symbol===1){g.font='700 5px system-ui';g.fillText('SATAN',0,8);}}});plane((rhi+rlo)/2,0,roof,()=>{g.fillStyle='#5b462c66';for(let i=0;i<10;i++){g.beginPath();g.ellipse(Math.sin(i*5)*L*.18,Math.cos(i*3)*B*.63,3+(i%3),1.7,0,0,TAU);g.fill();}});}
}
const svDarkCanvas=document.createElement('canvas'),svDarkG=svDarkCanvas.getContext('2d');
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
 if(typeof coopSurvActive==='function'&&coopSurvActive()&&m.id!==SURV_CITY&&m.id!==SURV_RANGE)return svFactionZones(m);
 if(m.sv32Hunt||m.highwayRoute)return m;if(m.desert)return svEnsureRackCarrier(svFactionZones(m));if(m.id===SURV_RANGE){sv32Canopies(m);return m;}
 // Preserve hand-made encounter zones; first settlement exits into generated territory.
 if(m.id===SURV_CITY){m=meClone(m.sv716Starter?m:survivalCreateMap(false));return m;}
 if(customRun.hostage?.state==='escort'&&customRun.hostage.target===m.id)return sv27MysteryPrepare(m);
 sv32Canopies(m);return svEnsureRackCarrier(sv32Prepare(sv25Prepare(svMaybeAmbush(svFactionZones(m)))));
}

function svDrawRoadDetails(g,m){
 if(!m.procedural){if(m.v34Vector)v34RoadDetails(g,m);else if(m.id===SURV_RANGE)sv711ParkingMarks(g,m);return;}if(m.v34Vector&&!m.highwayRoute){v34RoadDetails(g,m);return;}const d=mapDims(m),y=m.highwayY;
 if(m.highwayRoute){g.save();for(const off of [-180,-108,-36,36,108,180]){g.strokeStyle=Math.abs(off)===180?'#d9d7c3':'#c6c3a9';g.lineWidth=Math.abs(off)===180?3:2;g.setLineDash(Math.abs(off)===180?[]:[25,30]);g.beginPath();for(let yy=100;yy<d.h-80;yy+=20){const xx=svHighwayCenter(m,yy)+off;if(m.v34TankerStart!=null&&off===-180&&v34TankerExitNear(m,yy)){g.moveTo(xx,yy);continue;}yy===100||(m.v34TankerStart!=null&&off===-180&&v34TankerExitNear(m,yy-20))?g.moveTo(xx,yy):g.lineTo(xx,yy);}g.stroke();}g.restore();return;}
 g.save();g.strokeStyle='#c8c5ac99';g.lineWidth=2;g.setLineDash([15,23]);for(const road of m.roads||[]){if(road.type!=='asphalt'||road.width>=190)continue;g.beginPath();road.p.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();}g.restore();
 g.save();g.strokeStyle='#c4c1a5';g.lineWidth=2;g.setLineDash([24,28]);for(const yy of [y-35,y+35]){g.beginPath();g.moveTo(d.w*.02,yy);g.lineTo(d.w*.98,yy);g.stroke();}g.setLineDash([]);g.strokeStyle='#d7d5c0';g.lineWidth=3;
 for(const yy of [y-91,y+91]){g.beginPath();let a=d.w*.02;for(const j of m.junctions||[]){g.moveTo(a,yy);g.lineTo(j-85,yy);a=j+85;}g.moveTo(a,yy);g.lineTo(d.w*.98,yy);g.stroke();}
 g.restore();
}
// Bounded, world-space dust shared by rendering and both sides' perception.
const SV711_DUST_MAX=150;
let sv711DustCanvas=null;
function sv711DustTick(r,dt){
 if(!r.map.desert)return;const a=r.sv711Dust??(r.sv711Dust=[]),wind=r.sv29Wind,wx=Math.cos(wind?.a||0)*(wind?.strength||0)*9,wy=Math.sin(wind?.a||0)*(wind?.strength||0)*9;
 let n=0;for(const p of a){p.life-=dt;if(p.life<=0)continue;p.x+=wx*dt;p.y+=wy*dt;p.r+=dt*p.grow;a[n++]=p;}a.length=n;
 for(const c of cars){if(!c.alive||c.sv32Gone)continue;const speed=Math.hypot(c.vx,c.vy);if(speed<12||['asphalt','concrete'].includes(sv29Surface(r.map,c.x,c.y))){c.sv711DustAt=0;continue;}c.sv711DustAt=(c.sv711DustAt||0)+dt;if(c.sv711DustAt<.15)continue;c.sv711DustAt=0;
  const k=clamp(speed/220,.08,1),life=1.6+k*2.3,dx=c.vx/speed,dy=c.vy/speed,off=c.spec.length*.55+8;
  if(a.length>=SV711_DUST_MAX)a.shift();a.push({x:c.x-dx*off,y:c.y-dy*off,r:12+k*36,grow:5+k*17,life,max:life,alpha:.20+k*.64});
 }
}
function sv711DustBlocked(x,y,tx,ty){
 const a=customRun?.map?.desert&&customRun.sv711Dust;if(!a?.length)return false;
 const dx=tx-x,dy=ty-y,d2=dx*dx+dy*dy;if(d2<25*25)return false;
 let depth=0;for(const p of a){const rx=p.x-x,ry=p.y-y,t=clamp((rx*dx+ry*dy)/d2,0,1),ex=rx-t*dx,ey=ry-t*dy,k=(ex*ex+ey*ey)/(p.r*p.r);if(k>=1)continue;depth+=p.alpha*Math.min(1,p.life/p.max*2)*(1-k);if(depth>.85)return true;}return false;
}
function sv711DrawDust(g){
 const a=customRun?.map?.desert&&customRun.sv711Dust;if(!a?.length)return;
 if(!sv711DustCanvas){const c=sv711DustCanvas=document.createElement('canvas');c.width=c.height=96;const q=c.getContext('2d'),gr=q.createRadialGradient(48,48,4,48,48,48);gr.addColorStop(0,'#d8c39bdb');gr.addColorStop(.36,'#c8ad82b0');gr.addColorStop(.66,'#90744f75');gr.addColorStop(.86,'#b49a6e30');gr.addColorStop(1,'#b49a6e00');q.fillStyle=gr;q.fillRect(0,0,96,96);}
 const span=Math.hypot(view.w,view.h)/(2*Math.max(.01,view.s));g.save();for(const p of a){if(Math.abs(p.x-view.cx)>span+p.r||Math.abs(p.y-view.cy)>span+p.r)continue;g.globalAlpha=p.alpha*Math.min(1,p.life/p.max*2);g.drawImage(sv711DustCanvas,p.x-p.r*1.15,p.y-p.r*.88,p.r*2.3,p.r*1.76);}g.restore();
}


function sv713FleeRoad(c,threat,x,y){
 const old=c.sv713FleeChoice;if(old&&old.until>clock)return old;
 let best={x,y,until:clock+1},score=-Infinity,roads=customRun.map.roads||[];
 for(const road of roads)for(let i=1;i<road.p.length;i++){const a=road.p[i-1],b=road.p[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),p={x:a.x+dx*t,y:a.y+dy*t},dd=Math.hypot(p.x-x,p.y-y);if(dd>170||Math.hypot(p.x-threat.x,p.y-threat.y)<Math.hypot(c.x-threat.x,c.y-threat.y)+45)continue;const n=-dd+Math.hypot(p.x-threat.x,p.y-threat.y)*.12;if(n>score){score=n;best={...p,until:clock+1};}}
 return c.sv713FleeChoice=best;
}



function sv713FireTick(){
 for(const c of cars){if(!(c.sv713FireUntil>clock)||c.sv713FireAt>clock)continue;c.sv713FireAt=clock+.25;survFx.push({type:'flash',x:c.x,y:c.y,r:105,life:.30,max:.30});spark(c.x,c.y,3,'#ff9d39',25);smoke(c.x,c.y);
  for(const v of cars){if(v.alive&&v!==c&&Math.hypot(v.x-c.x,v.y-c.y)<65)damage(v,.8,null,{x:c.x,y:c.y,weapon:true,fire:true});}
 }
}
