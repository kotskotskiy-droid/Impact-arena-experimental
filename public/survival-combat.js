'use strict';
let survShots=[],survFx=[],survLoot=[],survHeld={left:false,right:false,roof:false},survPad={left:false,right:false,roof:false},survNoise=null;
function survEquip(c,raider=false){
 c.equipment=Object.fromEntries(Object.keys(SURV_SLOTS).map(k=>[k,null]));c.cargo=Array(SURV_CARGO[c.spec.bodyClass]||4).fill(null);c.equipment.tank=survItem('stockTank');c.equipment.suspension=survItem('stockSuspension');c.equipment.battery=survItem(raider?(iaGameRand()<.8?'badBat':'normalBat'):'normalBat');c.weaponState={};c.baseSpec={...c.spec};
 if(raider){const s=['shotgun','sawn','rifle','sniper','flame'][Math.floor(iaGameRand()*5)];c.equipment.left=survItem(s);if(iaGameRand()<.3)c.equipment.front=survItem(['hardhead','rugbyhead','coffin'][Math.floor(iaGameRand()*3)]);if(iaGameRand()<.35)c.equipment.sideL=survItem('latch');c.cargo[0]=survItem(survDef(c.equipment.left).ammo);if(c.cargo.length>1)c.cargo[1]=survItem(['rocketAmmo','miniAmmo','sniperAmmo','shell','rifleAmmo'][Math.floor(iaGameRand()*5)]);if(c.cargo.length>2)c.cargo[2]=survItem(iaGameRand()<.8?'badBat':'normalBat');}
 survApplySpec(c);
}
function survGet(c,slot){return survDef(c.equipment?.[slot]);}
function survApplySpec(c){if(!c.baseSpec)return;const s={...c.baseSpec},e=c.equipment;
 const en=survGet(c,'engine'),f=1-(survGet(c,'front')?.slow||0)-(survGet(c,'rear')?.slow||0),loss=(survGet(c,'tank')?.loss||0)/(SPEED_KMH*1.86);
 const ex=survGet(c,'exhaust');s.rpmFactor=en?.rpm||1;s.torqueFactor=(en?.torque||1)*(1+(ex?.torque||0));s.powerFactor=(en?.hp||1)*(1+(ex?.power||0));s.steerFactor=survGet(c,'suspension')?.steer||1;const top=Math.pow(s.powerFactor,1/3)*Math.min(1.12,s.rpmFactor);s.speed=Math.max(70,s.speed*f*top*(e.gearbox?1.05:1)-loss);s.boost=Math.max(s.speed,s.boost*f*top*(e.gearbox?1.05:1)-loss);s.accel*=(1+(ex?.accel||0))*f*(e.engine?.id==='engineUp'?1.12:1)*(e.gearbox?1.07:1)*(e.drive?1.06:1);
 c.spec=s;
}
function survCapacity(c){return survFuel(c)[0]+(survGet(c,'tank')?.liters||0)+svHeroAuxCapacity(c);}
function survConsume(c,dt,ctrl){const r=customRun,speed=Math.hypot(c.vx,c.vy)*SPEED_KMH/3.6,base=survFuel(c)[1]*(survGet(c,'engine')?.fuel||1);r.fuel=Math.max(0,r.fuel-(speed*base/100000*(.75+.65*(ctrl.gas||0)+(ctrl.boost?.5:0))+.00035)*dt*2);}
function survArmorSlot(c,impact){
 const z=impactZone(c,impact);if(z==='front'||z==='rear')return z;
 const x=(impact?.x??c.x)-c.x,y=(impact?.y??c.y)-c.y;return (-Math.sin(c.a)*x+Math.cos(c.a)*y)<0?'sideL':'sideR';
}
function survArmorDamage(c,n,attacker,impact,isWeapon=false){
 if(!c.equipment)return n;
 if(!isWeapon&&attacker?.equipment&&impact){const z=survArmorSlot(attacker,impact),item=attacker.equipment[z],d=survDef(item);if(d?.ram&&item.hp>0)n+=d.ram;}
 const z=survArmorSlot(c,impact),item=c.equipment[z],d=survDef(item);if(!d?.absorb||item.hp<=0)return n;
 const absorbed=Math.min(item.hp,n*d.absorb);item.hp-=absorbed;n-=absorbed;
 if(item.hp<=.001&&!d.stay){c.equipment[z]=null;survApplySpec(c);const dx=Math.cos(c.a),dy=Math.sin(c.a),l=c.spec.length*.5;looseParts.push({x:c.x+dx*(z==='rear'?-l:l),y:c.y+dy*(z==='rear'?-l:l),a:c.a,vx:c.vx*.3,vy:c.vy*.3,spin:2,w:10,h:c.spec.width,color:'#53575a',kind:'armor'});if(c===player)notify(d.name+' · РАЗРУШЕН');}
 return Math.max(0,n);
}
function survLineBlocked(x,y,tx,ty){return svRayBlocked(x,y,tx,ty,true);}
function survAmmo(c,type,need){let got=0;for(let i=0;i<c.cargo.length&&got<need;i++){const a=c.cargo[i];if(a?.id!==type)continue;const n=Math.min(a.n,need-got);got+=n;a.n-=n;if(a.n<=0)c.cargo[i]=null;}return got;}
function survReload(c,slot,manual=false){
 const item=c.equipment[slot],d=survDef(item),st=c.weaponState[slot]??={cool:0,reload:0,spin:0,charge:0};if(!d?.ammo||item.ammo>=d.mag||st.reload>0||!c.cargo.some(v=>v?.id===d.ammo)&&!(d.flame&&svHeroCylinder(c)?.fuel>=10))return;
 st.reload=d.id==='flareGun'?5+Math.min(2,Math.hypot(c.vx,c.vy)/65+Math.abs(c.slip||0)*2):d.reload;st.manual=manual;
}
function survTarget(c,d,slot='roof'){
 const sight=survGet(c,'sight'),bat=survGet(c,'battery'),powered=(c.equipment.battery?.charge||0)>0,aim=powered?(sight?.aim||0)*(1+(bat?.signal||0)):0,range=Math.min(d.range,powered&&sight?sight.range:d.range),m=svMuzzle(c,slot,d);
 // Defer expensive visibility until range/cone checks, but only when the
 // old visibility call cannot initialise the tick's shared light snapshot.
 const defer=iaOptCombat&&(v33Darkness()<.03||sv32LightCache.stamp===clock&&sv32LightCache.map===customRun?.id);
 let best=null;for(const v of cars){
  if(v===c||!v.alive||!svHostile(c,v)||!defer&&c!==player&&!v33BotCanFireAt(c,v))continue;
  const origin=slot==='window'?svMuzzle(c,slot,d,Math.atan2(v.y-c.y,v.x-c.x)):m,dx=v.x-origin.x,dy=v.y-origin.y,dist=Math.hypot(dx,dy),bearing=Math.atan2(dy,dx),base=d.id==='tankTurret'?(c.turretA??c.a):slot==='trunkWeapon'?c.a+Math.PI:slot==='window'?c.a+Math.round(angleDiff(bearing,c.a)/(Math.PI/2))*Math.PI/2:c.a,err=angleDiff(bearing,base);
  const cone=d.id==='tankTurret'?Math.PI:slot==='window'?Math.PI/4+.10:slot==='trunkWeapon'?.70:d.id==='rocket'?1.15:d.area?Math.PI:d.id==='rail'?.055:Math.max(.13,d.spread||0)+.10+aim*1.3;
  if(dist>range*sv79Detection()||Math.abs(err)>cone||defer&&c!==player&&!v33BotCanFireAt(c,v)||sv711DustBlocked(origin.x,origin.y,v.x,v.y)||survLineBlocked(origin.x,origin.y,v.x,v.y))continue;
  const score=dist+Math.abs(err)*200;if(!best||score<best.score)best={v,err,dist,score,base,bearing};
 }return best;
}
function survSound(id,x,y){
 if(!settings.soundEnabled||!audioCtx||!audioMaster)return;
 const att=Math.max(0,1-Math.hypot(x-player.x,y-player.y)/780)*(customRun?.survival?sv32SoundFactor(x,y,player.x,player.y):1);if(att<=0)return;
 try{
  const t=audioCtx.currentTime,energy=['rail','lightning'].includes(id),dur=id==='rail'?.25:id==='flame'?.23:id==='lightning'?.18:id==='rocket'?.38:id==='sniper'?.21:id==='shotgun'||id==='sawn'?.21:.09;
  if(!survNoise){survNoise=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.5),audioCtx.sampleRate);const a=survNoise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=iaAudioRand()*2-1;}
  const noise=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),ng=audioCtx.createGain();noise.buffer=survNoise;filter.type='lowpass';filter.frequency.value=id==='flame'?680:id==='minigun'?2600:id==='rocket'?1200:energy?1900:3800;ng.gain.setValueAtTime((energy?.12:id==='flame'?.15:id==='minigun'?.07:.25)*att,t);ng.gain.exponentialRampToValueAtTime(.001,t+dur);noise.connect(filter).connect(ng).connect(audioMaster);noise.start(t,iaAudioRand()*.10);noise.stop(t+dur);
  const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=energy?'sawtooth':'triangle';osc.frequency.setValueAtTime(id==='rail'?980:id==='lightning'?220:id==='flame'?85:id==='rocket'?340:id==='sawn'?90:130+iaAudioRand()*90,t);osc.frequency.exponentialRampToValueAtTime(id==='rail'?140:45,t+dur);gain.gain.setValueAtTime((energy?.12:.07)*att,t);gain.gain.exponentialRampToValueAtTime(.001,t+dur);osc.connect(gain).connect(audioMaster);osc.start(t);osc.stop(t+dur);
 }catch{}
}
function survWeaponDamage(c,t,n,point){if(typeof coopSurvActive==='function'&&coopSurvActive()&&c.coopHuman&&t.coopHuman)return;if(!t.alive||t===c)return;if(t.tanker){sv25TankerHit(t,{damage:n},point);return;}damage(t,n,c,{x:point.x,y:point.y,weapon:true,sourceWeapon:point.sourceWeapon||c.heroFiredWeapon});}
// Collision is swept along the actual travelled segment so fast pellets cannot tunnel.
function survSegment(c,x,y,a,len,ignorePerson=null){
 const dx=Math.cos(a),dy=Math.sin(a);let hit=null,far=len,wall=false,wallObject=null,person=null;
 const tx=x+dx*len,ty=y+dy*len,minX=Math.min(x,tx),maxX=Math.max(x,tx),minY=Math.min(y,ty),maxY=Math.max(y,ty);
 for(const o of obstacles){if(iaOptCombat&&!iaRayCandidate(o,minX,maxX,minY,maxY,false))continue;const t=svRayHit(o,x,y,dx,dy,far,false);if(t<far){far=t;wall=true;wallObject=o.object;}}
 for(const parent of cars){if(parent===c||!parent.alive)continue;for(const v of (parent.tanker||parent.truck&&customRun?.map?.iaTruckChase)&&parent.trailer?[parent,parent.trailer]:[parent]){const co=Math.cos(v.a),si=Math.sin(v.a),rx=x-v.x,ry=y-v.y,px=rx*co+ry*si,py=-rx*si+ry*co,ux=dx*co+dy*si,uy=-dx*si+dy*co,L=v.spec.length*.47,B=v.spec.width*.48;let t0=0,t1=far;
  for(const [q,u,r] of [[px,ux,L],[py,uy,B]]){if(Math.abs(u)<1e-7){if(Math.abs(q)>r)t1=-1;}else{let lo=(-r-q)/u,hi=(r-q)/u;if(lo>hi)[lo,hi]=[hi,lo];t0=Math.max(t0,lo);t1=Math.min(t1,hi);}}
  if(t0<=t1&&t0<far){far=t0;hit=parent;wall=false;}
 }}
 for(const p of v34People()){if(p===ignorePerson||p.dead||p.inCar)continue;const rx=p.x-x,ry=p.y-y,t=rx*dx+ry*dy;if(t>=0&&t<far&&Math.abs(rx*dy-ry*dx)<7*(p.sv717Zombie?SV718_Z_SCALE:1)){far=t;hit=null;wall=false;person=p;}}
 let exposedDriver=false;if(c!==player&&customRun?.sv29Push){const gap=player.spec.length*.5+12,rx=player.x-Math.cos(player.a)*gap-x,ry=player.y-Math.sin(player.a)*gap-y,t=rx*dx+ry*dy;if(t>=0&&t<far&&Math.abs(rx*dy-ry*dx)<7){far=t;hit=null;wall=false;person=null;exposedDriver=true;}}
 return {hit,wall,wallObject,person,exposedDriver,x:x+dx*far,y:y+dy*far,distance:far};
}
function survTrace(c,x,y,a,d,slot){
 const damageValue=(1+(c.sv29CriticalFire||0))*d.damage/(d.pellets?Math.sqrt(d.pellets):1)*(d.energy?1+(survGet(c,'battery')?.power||0):1);
 if(d.id==='rail'){const q=survSegment(c,x,y,a,d.range);survFx.push({type:'rail',x,y,tx:q.x,ty:q.y,life:.15,max:.15,owner:c});if(q.hit)survWeaponDamage(c,q.hit,damageValue,q);if(q.person)sv25HitPerson(q.person,damageValue);if(q.wall)sv25PropHit(q.wallObject,damageValue);if(q.hit||q.wall)spark(q.x,q.y,8,'#a0ecff',65);return;}
 const speed=d.pellets?650+iaGameRand()*150:d.id==='sniper'?1500:1050+iaGameRand()*160;
 survShots.push({type:'bullet',c,x,y,a,v:speed,remaining:d.range,life:d.range/speed+.03,damage:damageValue,sourceSlot:slot,weaponId:d.id,hitChance:iaBulletChanceAtFire(c,d),iaShotToken:c.id+':'+c.iaShotToken,sourceWeapon:d.name,pellet:!!d.pellets,travel:0});
}
function survFire(c,slot,dt,held){
 if(c.v33BlindUntil>clock){held=false;}const item=c.equipment?.[slot],d=survDef(item);if(!d?.range||!['weapon','super'].includes(d.cat))return;
 const st=c.weaponState[slot]??={cool:0,reload:0,spin:0,charge:0};st.cool=Math.max(0,st.cool-dt);
 if(st.reload>0){st.reload-=dt;if(held&&d.single&&item.ammo>0){st.reload=0;}else if(st.reload<=0){if(d.flame){if(svHeroFlameReload(c)||survAmmo(c,d.ammo,1))item.ammo=d.mag;}else item.ammo+=survAmmo(c,d.ammo,d.single?1:d.mag-item.ammo);if(d.single&&item.ammo<d.mag&&c.cargo.some(v=>v?.id===d.ammo)&&!held)st.reload=d.reload;}if(st.reload>0)return;}
 if(d.mag!=null&&item.ammo<=.001){survReload(c,slot);return;}
 const bat=c.equipment.battery,bd=survDef(bat);
 if(d.energy&&(!bat||bat.charge<d.energy))return;
 if(!held){st.spin=Math.max(0,st.spin-dt*2);st.charge=0;st.idle=(st.idle||0)+dt;if(st.idle>.65&&st.cool<=0&&d.mag!=null&&item.ammo<d.mag&&!d.flame)survReload(c,slot);return;}st.idle=0;
 if(d.spin){st.spin=Math.min(1,st.spin+dt/d.spin);if(st.spin<.08)return;}
 if(d.charge){st.charge+=dt*(bat?.id==='zbsBat'?1.3:1);if(st.charge<d.charge)return;}
 if(st.cool>0)return;if(d.id==='tankTurret'&&survTarget(c,d,slot)&&Math.abs(survTarget(c,d,slot).err)>.35)return;
 const target=c.v33Accidental?null:d.id==='flareGun'&&!cars.some(v=>v!==c&&v.alive&&v.alert&&svHostile(v,c)&&Math.hypot(v.x-c.x,v.y-c.y)<340)?null:survTarget(c,d,slot),sight=survGet(c,'sight'),powered=bat?.charge>0,assisted=c===player&&settings.survAutoFire,angle=(target?.base??(slot==='trunkWeapon'?c.a+Math.PI:slot==='window'?c.a-Math.PI/2:c.a))+(target&&d.id!=='rail'?(slot==='window'?target.err*.75:d.id==='rocket'||slot==='trunkWeapon'||assisted||c!==player?target.err:clamp(target.err,-(powered?sight?.aim||0:0)*2-.04,(powered?sight?.aim||0:0)*2+.04)):0);
 if(target){target.v.targetedUntil=clock+.35;target.v.targetedBy=c;}
 let spread=d.spread*(slot==='window'?1/.60:slot==='trunkWeapon'?1/(Math.abs(c.lastSteer||0)>.1||Math.abs(c.slip||0)>.18?.25:.41):1)*(1-(powered?(sight?.accuracy||0)*(1+(bd?.signal||0)):0));if(d.hitAccuracy!=null)spread=d.spread;else if(target&&survGet(target.v,'locator')?.jam&&Math.abs(angleDiff(Math.atan2(c.y-target.v.y,c.x-target.v.x),target.v.a))>Math.PI*.66)spread*=1.25;
 spread*=sv79AccuracySpread();if(svWeather()==='blizzard'&&d.id==='rail')spread=Math.max(spread,.025);if(c.v33Accidental)spread=Math.PI;const {x,y}=svMuzzle(c,slot,d,target?.bearing);c.heroFiredWeapon=d.name;
 if(d.id==='flareGun'&&!target&&cars.some(v=>v!==c&&v.alive&&v.alert&&svHostile(v,c)&&Math.hypot(v.x-c.x,v.y-c.y)<340))return;
 if(d.mag!=null)item.ammo=Math.max(0,item.ammo-(d.flame?d.delay:1));if(d.energy)bat.charge=Math.max(0,bat.charge-d.energy);
 st.cool=d.delay*(d.id==='rail'&&bat?.id==='zbsBat'?.78:d.spin?1/Math.max(.09,st.spin*st.spin):1);st.charge=0;
 c.iaShotToken=(c.iaShotToken||0)+1;c.sv29CriticalFire=['rail','lightning'].includes(d.id)&&c.sv29Charged?.6:0;if(c.sv29CriticalFire)c.sv29Charged=false;
 if(d.id==='flareGun'){sv32FireFlare(c,target,angle+(target&&svWeather()==='blizzard'?svRand(-.12,.12)*sv79AccuracySpread():0),x,y);}else if(d.id==='tankTurret'){sv25Shell(c,c.turretA??c.a,target?.v);}else if(d.id==='rocket'){survFx.push({type:'flash',x,y,r:105,life:.10,max:.10,owner:c});survShots.push({type:'rocket',c,x,y,a:angle+(svWeather()==='blizzard'?svRand(-.12,.12)*sv79AccuracySpread():0),v:280,life:2.3,d,target:target?.v});}
 else if(d.flame){const flameAngle=angle+(svWeather()==='blizzard'?svRand(-.12,.12)*sv79AccuracySpread():0);survFx.push({type:'flame',x,y,a:flameAngle,range:d.range,life:.24,max:.24,owner:c});for(const v of cars){if(v===c||!v.alive)continue;const hx=v.tanker?v.x+Math.cos(v.a)*v.spec.length*.39:v.x,hy=v.tanker?v.y+Math.sin(v.a)*v.spec.length*.39:v.y;let dx=hx-x,dy=hy-y;if(Math.hypot(dx,dy)<d.range&&Math.abs(angleDiff(Math.atan2(dy,dx),flameAngle))<d.spread+.16&&!survLineBlocked(x,y,hx,hy)){if(v.tanker)sv25TankerHit(v,{damage:d.damage*svHeroFlameFactor(c)},{x:hx,y:hy});else{v.burn=10;v.burnSource=c;v.heroBurnScale=svHeroFlameFactor(c);v.flameUntil=clock+.27;}}}sv719FlamePeople(c,x,y,flameAngle,d);}
 else if(d.area){sv29Lightning(c,d,bd,bat);}
 else {survFx.push({type:'muzzle',x,y,a:angle,life:.115,max:.115,big:!!d.pellets||d.id==='sniper',owner:c});for(let i=0;i<(d.pellets||1);i++)survTrace(c,x,y,angle+(iaGameRand()-.5)*2*spread,d,slot);}
 c.sv29CriticalFire=0;c.sv32ShotUntil=clock+.8;survSound(d.id,x,y);
}
function survCombatTick(dt,control={}){
 for(const c of cars){if(c.iaDesertChase||!c.equipment)continue;if(c.alive&&c.burn>0&&c.spawnShield<=0){c.burn=Math.max(0,c.burn-dt);c.burnDebt=(c.burnDebt||0)+dt*(clock<(c.flameUntil||0)?4:2);if(c.burnDebt>=.5){const n=sv32Damage(c,c.burnDebt*v33WeaponFactor(c,c.burnSource)*(c.heroBurnScale??1),c.burnSource,{weapon:true,fire:true});c.burnDebt=0;const old=c.hp;if(n>0)svHeroKillInfo(c,c.burnSource,{fire:true,sourceWeapon:c.burnSource?.heroFiredWeapon});c.hp=Math.max(0,c.hp-n);if(c.hp<=0){c.alive=false;noteElimination(c);spark(c.x,c.y,25,'#ff7e32',170);}if(old!==c.hp&&iaVfxRand()<.4)smoke(c.x,c.y);}}
  if(!c.alive||c.bossTank||c.tanker||c.storyParked||c.sv29Breakdown>0||c===player&&(customRun.sv29Push||c.sv32Changing))continue;
  for(const slot of ['left','right','roof','window','trunkWeapon']){const d=survGet(c,slot);if(!d||!['weapon','super'].includes(d.cat))continue;const target=survTarget(c,d,slot);if(target&&(c===player||c.alert)){target.v.targetedUntil=clock+.3;target.v.targetedBy=c;}const ai=c!==player&&c.alert&&!c.campPerson&&!c.sv32Scared&&!!target&&v33FireClear(c,target.v),pressed=!!(input.boost||survFirePad),steering=Math.abs(control.steer||0)>.08,selected=slot===survActiveSlot()||c===player&&(c.equipment.roof?.id==='syncFire'||svHeroIs(c,'gordon')&&c.equipment.left?.id==='flame')&&c.equipment.left?.id===c.equipment.right?.id&&['left','right'].includes(slot)&&['left','right'].includes(survActiveSlot()),held=c===player?(slot==='window'?!!target&&(!steering&&!pressed||selected&&(pressed||settings.survAutoFire)):selected&&(pressed||settings.survAutoFire&&!!target)):ai;survFire(c,slot,dt,(typeof coopSurvActive==='function'&&coopSurvActive()&&c.coopHuman?coopSurvFireHeld(c,slot,target):(d.id==='flareGun'?c===player?selected&&pressed:ai:held))&&!(c.stunnedUntil>clock));}
 }
 for(const p of survShots){
  if(p.type==='tankShell'){sv25ShellTick(p,dt);continue;}
  if(p.type==='bullet'){sv719BulletTick(p,dt);continue;}
  if(p.target?.alive)p.a+=clamp(angleDiff(Math.atan2(p.target.y-p.y,p.target.x-p.x),p.a),-dt*.75*sv79Detection(),dt*.75*sv79Detection());
  const q=survSegment(p.c,p.x,p.y,p.a,p.v*dt);p.x=q.x;p.y=q.y;p.life-=dt;
  if(q.hit||q.wall||q.person||p.life<=0){if(q.hit?.tanker)sv25TankerHit(q.hit,{damage:p.d.damage},q);for(const person of v34People())if(!person.dead&&!person.inCar&&Math.hypot(person.x-p.x,person.y-p.y)<65)sv25HitPerson(person,p.d.damage);if(q.wall)sv25PropHit(q.wallObject,p.d.damage);for(const v of cars)if(v!==p.c&&v.alive&&Math.hypot(v.x-p.x,v.y-p.y)<65)survWeaponDamage(p.c,v,p.d.damage*(1-Math.hypot(v.x-p.x,v.y-p.y)/100),p);spark(p.x,p.y,24,'#ff9c42',170);survFx.push({type:'flash',x:p.x,y:p.y,r:150,life:.22,max:.22});p.life=0;}else if(iaVfxRand()<.25)smoke(p.x-Math.cos(p.a)*4,p.y-Math.sin(p.a)*4);
 }
 survShots=survShots.filter(p=>p.life>0);
 survFx=survFx.filter(f=>(f.life-=dt)>0).slice(-250);
 for(const c of cars)if(c!==player&&!c.coopHuman&&!c.alive&&!c.lootDropped&&!c.sv714NoLoot&&c.equipment){c.lootDropped=true;const racks=[];for(const slot of ['trunkWeapon','roof'])if(svHasRack(c,slot))racks.push(svPackRack(c,slot));const items=[...c.cargo,...Object.values(c.equipment),...racks].filter(i=>i&&!['stockTank','stockSuspension','trunkReserved','gordonCylinder'].includes(i.id));if(c.sv32Bigfoot){items.length=0;items.push(survItem('bigfootWheels'));sv32FinishEvent();}else if(c.bossTank){items.length=0;items.push(survItem('tankTurret'));}else if(c.faction&&iaGameRand()<.05){const ammo=survItem('tankShellAmmo');ammo.n=svInt(1,5);items.push(ammo);}if(c.faction==='law'&&c.svLawSeeker===true&&!c.bossTank&&!c.sv32Bigfoot)items.push(survItem('searchlight'));if(svHeroIs(player,'celeste')&&svHostileForLoot(c)&&!c.sv32Bigfoot&&!c.bossTank){items.push(survItem(svPick(['shell','rifleAmmo','repairkit','pistolAmmo'])));}if(items.length||c.cash>0)survLoot.push({x:c.x,y:c.y,items,car:c,cash:c.cash||0});}
}
// Laser is a visual sight, never a headlight cone or a second weapon.
const SV_LASER_RANGE=40*3.6/SPEED_KMH,SV_LASER_NOTICE_RANGE=20*3.6/SPEED_KMH,SV_LASER_FADE=8*3.6/SPEED_KMH;
let svLaserFrame=null;
function svLaserActive(c){const d=survGet(c,'sight');return c.alive&&d?.laser&&c.equipment?.battery?.charge>0?d:null;}
function svLaserTrace(c){
 const sight=svLaserActive(c);if(!sight)return null;
 const dx=Math.cos(c.a),dy=Math.sin(c.a),origin=c.spec.length*.49,x=c.x+dx*origin,y=c.y+dy*origin;
 let distance=SV_LASER_RANGE,hit=false;
 for(const o of v34Blockers(x,y,distance,c)){const d=v34Ray(o,x,y,dx,dy,distance);if(Number.isFinite(d)&&d<distance){distance=d;hit=true;}}
 const boundary=Math.min(dx>0?(W-M-x)/dx:dx<0?(M-x)/dx:Infinity,dy>0?(H-M-y)/dy:dy<0?(M-y)/dy:Infinity);
 if(boundary>=0&&boundary<distance){distance=boundary;hit=false;}
 return {x,y,dx,dy,a:c.a,distance,hit,tx:x+dx*distance,ty:y+dy*distance,color:sight.color};
}
function svDrawLaser(g,l){
 if(!l)return;g.save();g.globalCompositeOperation='screen';
 const len=Math.min(l.distance,SV_LASER_FADE);if(len>.1){g.save();g.translate(l.x,l.y);g.rotate(l.a);const grad=g.createLinearGradient(0,0,Math.max(1,SV_LASER_FADE),0);grad.addColorStop(0,l.color+'db');grad.addColorStop(1,l.color+'00');g.strokeStyle=grad;g.lineWidth=Math.max(.9,1.25/view.s);g.beginPath();g.moveTo(0,0);g.lineTo(len,0);g.stroke();g.restore();}
 if(l.hit){sv32Pool(g,l.tx,l.ty,5,.82,l.color);g.fillStyle=l.color;g.beginPath();g.arc(l.tx,l.ty,Math.max(1.3,1.7/view.s),0,TAU);g.fill();}
 g.restore();
}
function svLaserNotice(observer,target){
 if(!svLaserActive(target))return false;const dx=target.x-observer.x,dy=target.y-observer.y;if(dx*dx+dy*dy>SV_LASER_NOTICE_RANGE*SV_LASER_NOTICE_RANGE)return false;
 const x=target.x+Math.cos(target.a)*target.spec.length*.49,y=target.y+Math.sin(target.a)*target.spec.length*.49;return v34Clear(observer.x,observer.y,x,y,observer,target);
}
function drawSurvivalWorld(g){
 if(!customRun?.survival&&!customRun?.map?.iaTruckChase)return;const c=player,slot=survActiveSlot(),weapon=survGet(c,slot),s=survGet(c,'sight');
 if(!s?.laser&&c.alive&&weapon&&['weapon','super'].includes(weapon.cat)&&(settings.survAutoFire||s&&c.equipment.battery?.charge>0)){
  const target=survTarget(c,weapon,slot),r=Math.min(weapon.range,s?.range||weapon.range),theta=weapon.area?Math.PI:weapon.id==='rocket'?1.15:weapon.id==='rail'?.055:Math.max(.13,weapon.spread||0)+.10,origin=svMuzzle(c,slot,weapon),color=s?.color||'#9cdda8';
  g.save();g.translate(origin.x,origin.y);g.rotate(target?.base??(slot==='trunkWeapon'?c.a+Math.PI:slot==='window'?c.a-Math.PI/2:c.a));const grad=g.createRadialGradient(0,0,5,0,0,r);grad.addColorStop(0,color+'0b');grad.addColorStop(.50,color+'18');grad.addColorStop(1,color+'00');g.fillStyle=grad;g.beginPath();g.moveTo(0,0);g.arc(0,0,r,-theta,theta);g.closePath();g.fill();g.restore();
  if(target&&settings.survAutoFire){const v=target.v,rr=v.spec.width*.45;g.save();g.strokeStyle='#f5d78f';g.lineWidth=1.5;for(let i=0;i<4;i++){g.beginPath();g.arc(v.x,v.y,rr,i*Math.PI*.5+.22,i*Math.PI*.5+.84);g.stroke();}g.restore();}
 }
 for(const p of survShots){g.save();g.translate(p.x,p.y);g.rotate(p.a);
  if(p.type==='bullet'){const len=Math.min(p.pellet?5:11,p.travel);g.strokeStyle=p.pellet?'#e9b47665':'#ffbd6f80';g.lineWidth=p.pellet?1.1:1.4;g.beginPath();g.moveTo(-len,0);g.lineTo(0,0);g.stroke();g.fillStyle='#fff1bc';g.beginPath();g.ellipse(0,0,p.pellet?1.35:2.5,p.pellet?1.05:1.3,0,0,TAU);g.fill();}
  else{g.fillStyle='#d8dfda';g.fillRect(-7,-2,12,4);g.fillStyle='#ff954c';g.beginPath();g.moveTo(-6,-2);g.lineTo(-14-iaVfxRand()*4,0);g.lineTo(-6,2);g.fill();g.fillStyle='#ddd0a4';g.beginPath();g.moveTo(5,-2);g.lineTo(9,0);g.lineTo(5,2);g.fill();}
  g.restore();
 }
 if(!v34NightBars())survDrawFx(g);
}
function survDrawFx(g,lights=null){
 const list=lights||survFx;
 for(const item of list){const f=lights?item.fx:item;if(f.life<=0)continue;g.save();const alpha=clamp(f.life/f.max,0,1);g.globalAlpha=alpha;
  if(f.type==='muzzle'){g.translate(f.x,f.y);g.rotate(f.a);const len=(f.big?27:17)*alpha;g.fillStyle='#ffb445';g.beginPath();g.moveTo(-2,-2);g.lineTo(len*.3,-5);g.lineTo(len,0);g.lineTo(len*.35,5);g.lineTo(-2,2);g.fill();g.fillStyle='#fff4b1';g.beginPath();g.ellipse(2,0,len*.28+1,2.6,0,0,TAU);g.fill();}
  else if(f.type==='flash'){const radius=(f.r||100)*.12*(.5+alpha*.5);g.drawImage(v34FxTexture('#ffb75f',false),f.x-radius,f.y-radius,radius*2,radius*2);g.fillStyle='#fff4d0';g.beginPath();g.arc(f.x,f.y,radius*.3,0,TAU);g.fill();}
  else if(f.type==='flame'){g.translate(f.x,f.y);g.rotate(f.a);const progress=1-alpha;for(let i=0;i<9;i++){let x=(i+.5)*f.range/10*(.6+progress*.5),y=Math.sin(i*2.4+progress*5)*x*.27,rr=3+x*.20;const grad=g.createRadialGradient(x,y,0,x,y,rr);grad.addColorStop(0,'#fff2a6');grad.addColorStop(.3,'#ffbd45');grad.addColorStop(.65,'#ff6c22b0');grad.addColorStop(1,'#e24d1700');g.fillStyle=grad;g.fillRect(x-rr,y-rr,rr*2,rr*2);}}
  else if(f.type==='bolt'||f.type==='rail'){const pts=[[f.x,f.y]];if(f.type==='bolt')for(let i=1;i<6;i++)pts.push([lerp(f.x,f.tx,i/6)+(Math.sin(i*9+f.x)*23),lerp(f.y,f.ty,i/6)+(Math.cos(i*11+f.y)*23)]);pts.push([f.tx,f.ty]);for(const [color,w] of [[f.type==='rail'?'#67caff45':'#a6b7ff60',f.type==='rail'?13:9],['#e8fbff',f.type==='rail'?3.5:2.2]]){g.strokeStyle=color;g.lineWidth=w;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();}}
  g.restore();
 }
}

function iaBulletChanceAtFire(c,d){
 if(d.hitAccuracy==null)return null;
 const bat=survGet(c,'battery'),sight=survGet(c,'sight');
 return clamp(d.hitAccuracy+(c.equipment?.battery?.charge>0?(sight?.accuracy||0)*(1+(bat?.signal||0)):0),0,1);
}
function iaBulletCarChance(p,target,q){
 if(p.hitChance==null)return 1;
 const rear=impactZone(target,q)==='rear',jam=rear?survGet(target,'locator')?.jam||0:0;
 return clamp(p.hitChance*(1-jam),0,1);
}
function iaBulletCarHit(p,target,q){const chance=iaBulletCarChance(p,target,q);return chance>=1||chance>0&&iaGameRand()<chance;}
