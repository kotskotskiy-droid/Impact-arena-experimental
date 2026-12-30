'use strict';
// The light field is independent of the vehicle visibility list. World-space emitters
// are clipped against nearby physical geometry, not projected from the player's eyes.
const SV32_M=3.6/SPEED_KMH;
const sv32BeamTextures=new Map();
function sv32BeamTexture(angle,color='#ffffff',profile='spot'){
 const key=angle+'|'+color+'|'+profile;if(sv32BeamTextures.has(key))return sv32BeamTextures.get(key);
 const cv=document.createElement('canvas');cv.width=220;cv.height=160;const g=cv.getContext('2d'),im=g.createImageData(220,160),rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16));
 for(let x=0;x<220;x++){
  const t=x/219,head=profile==='low'||profile==='high',edge=.035+.965*t;
  const fade=head?Math.exp(-(profile==='low'?.88:.79)*t)*(1-v33Smooth(clamp((t-(profile==='low'?.50:.62))/(profile==='low'?.50:.38),0,1))):Math.exp(-1.35*t)*(1-v33Smooth(clamp((t-.57)/.43,0,1)));
  for(let y=0;y<160;y++){
   const d=Math.abs(y-79.5)/79.5/edge,shoulder=head?(profile==='low'?.83+.17*Math.exp(-3*d*d):.74*Math.exp(-1.05*d*d)+.26*Math.exp(-3.2*d*d)):(.52*Math.exp(-8*d*d)+.48*Math.exp(-2.7*d*d));
   const feather=profile==='low'?.30:head?.48:.55,round=head?1-v33Smooth(clamp((t-(.71-.20*clamp(d,0,1)**2))/.29,0,1)):1;
   const soft=(head?Math.pow(shoulder,1+.28*t):shoulder)*(1-v33Smooth(clamp((d-feather)/(1-feather),0,1)))*round,i=(y*220+x)*4;
   im.data[i]=rgb[0];im.data[i+1]=rgb[1];im.data[i+2]=rgb[2];im.data[i+3]=Math.round(255*soft*fade);
  }
 }
 g.putImageData(im,0,0);sv32BeamTextures.set(key,cv);return cv;
}
// Low beam covers the road shoulders, high beam keeps a substantial central field.
function iaHeadArc(c,high){const id=c.equipment?.headlights?.id;return id==='beamPoint'?(high?.22:.33):id==='beamWide'?(high?.54:.68):(high?.39:.53);}
function sv32Emitters(c){
 const out=[],reach=svLampReach(c)*(c.equipment?.headlights?.id==='beamPoint'?1.24:c.equipment?.headlights?.id==='beamWide'?.85:1),co=Math.cos(c.a),si=Math.sin(c.a);
 function lamp(x,y,dir,r,arc,color,alpha=1){out.push({x:c.x+x*co-y*si,y:c.y+x*si+y*co,a:c.a+dir,r,arc,color,alpha,owner:c});}
 if(c.tanker||c.truck){
  if(c.tankerEscaped)return out;
  const running=iaTruckRunning(c),high=iaTruckHighBeam(c),hazard=iaTruckHazardOn(c),v=c.trailer;
  for(const side of [-1,1]){
   if(running){lamp(c.spec.length*.494,side*c.spec.width*.30,0,(high?315:190)*sv29WeatherVision(),iaHeadArc(c,high),'#eaf5ff',high?1:.98);out.at(-1).kind='head';out.at(-1).profile=high?'high':'low';out.at(-1).truckPart=c;}
   else if(hazard){lamp(c.spec.length*.494,side*c.spec.width*.40,0,32,.65,'#ffb13b',.56);out.at(-1).truckPart=c;}
   const brake=c.brakeLights||0;if(running||hazard||c.alive&&!c.tankerStopped&&brake>.05){const p=v||c,co=Math.cos(p.a),si=Math.sin(p.a),x=-p.spec.length*.494,y=side*p.spec.width*.37;out.push({x:p.x+x*co-y*si,y:p.y+x*si+y*co,a:p.a+Math.PI,r:hazard?32:brake>.1?65:45,arc:.68,color:hazard?'#ffb13b':'#ff4341',alpha:hazard?.56:.55+brake*.35,owner:c,truckPart:p});}
  }return out;
 }
 const d=sprungGeometry(c);
 if(c.alive&&!c.lightsOff&&!(c.equipment?.headlights?.id==='darkEyes'&&!sv717Eyes(c))){
  for(const side of [-1,1]){const p=c.spec.shape==='180sx'?ia180sxLampOrigin(c,d,side):c.spec.shape==='stagea'?d.project(d.L*.93,side*d.B*.66,d.belt):d.project(d.L-1.6,side*d.B*.62,d.belt);lamp(p[0],p[1],0,reach,iaHeadArc(c,c.highBeam),c.sv32Chupa||c.sv717Wagon||sv717Eyes(c)?'#ff2724':'#eaf5ff',.98);out.at(-1).kind='head';out.at(-1).profile=c.highBeam?'high':'low';}
 }
 if(svBarOn(c)){
  const id=svBarItem(c)?.id,extra=!!id,yellow=id==='fogBar',owl=id==='owlBar',r=reach*(owl&&['fog','blizzard'].includes(svWeather())?3.0:yellow&&svWeather()==='fog'?2.7:extra?2.35:1.65);
  const mount=c.equipment?.rackBar===svBarItem(c)&&extra?svMount(c,'rackBar',d):null;
  if(!extra){const p=d.project(d.lo-4,0,d.roof+2);lamp(p[0],p[1],0,r,.48,'#e9f7ff',.88);out.at(-1).kind='bar';}
  else for(let i=0;i<3;i++){const f=i-1,p=d.project(mount?mount.x:extra&&c.spec.bodyClass!=='pickup'?d.rhi-4:d.lo-4,mount?f*20*mount.sy:f*d.B*.78,mount?mount.z:d.roof+2);lamp(p[0],p[1],f*.13,r*(1-Math.abs(f)*.14),.34,owl?'#ffbd62':yellow?'#ffd25a':'#e9f7ff',.54);out.at(-1).kind='bar';if(owl)out.at(-1).owl=true;}
 }
 if(svSearchOn(c))for(const slot of SV_SEEK_SLOTS){if(c.equipment[slot]?.id!=='searchlight'||!svHasRack(c,svRackParent(slot)))continue;const m=svSearchMount(c,slot,d),p=d.project(m.x+Math.cos(m.dir)*4,m.y+Math.sin(m.dir)*4,m.z);lamp(p[0],p[1],m.dir,460*sv29WeatherVision(),.24,'#eefaff',.94);out.at(-1).search=true;out.at(-1).kind='search';}
 const hazard=!c.alive&&Math.floor(clock*2.5)%2===0,brake=c.brakeLights||0;
 if(c.alive&&(!c.lightsOff||brake>.05)||hazard){for(const side of [-1,1]){const p=d.project(-d.L+1,side*d.B*.73,d.belt);lamp(p[0],p[1],Math.PI,brake>.1?65:45,.68,hazard?'#ffb13b':'#ff4341',hazard?.85:.55+brake*.35);if(hazard){const f=d.project(d.L-1,side*d.B*.75,d.belt);lamp(f[0],f[1],0,48,.72,'#ffb13b',.85);}}}
 if(c.alive&&c.vx*co+c.vy*si<-3)for(const side of [-1,1]){const p=d.project(-d.L,side*d.B*.52,d.belt);lamp(p[0],p[1],Math.PI,65,.4,'#edf7ff',.72);}
 return out;
}
let sv32LightCache={stamp:-1,map:undefined,emit:[]};
function sv32Lights(){
 const map=customRun?.id,p=player;
 if(sv32LightCache.stamp===clock&&sv32LightCache.map===map&&sv32LightCache.cars===cars&&sv32LightCache.count===cars.length&&sv32LightCache.player===p&&sv32LightCache.px===p?.x&&sv32LightCache.py===p?.y&&sv32LightCache.pa===p?.a&&sv32LightCache.off===p?.lightsOff&&sv32LightCache.high===p?.highBeam)return sv32LightCache.emit;
 const emit=sv32LightCache.emit;emit.length=0;
 for(let i=0;i<cars.length;i++){
  const c=cars[i];if(c.sv32Gone)continue;
  const list=sv32Emitters(c);
  for(let k=0;k<list.length;k++)emit.push(list[k]);
 }
 const scene=typeof sv717SceneLight==='function'?sv717SceneLight():null;if(scene?.emitter){const l={...scene.emitter};delete l.v34Clip;delete l.v34SurfaceClip;emit.push(l);}
 Object.assign(sv32LightCache,{stamp:clock,map,cars,count:cars.length,player:p,px:p?.x,py:p?.y,pa:p?.a,off:p?.lightsOff,high:p?.highBeam});
 return emit;
}
// Preserve the original quantised alpha at BOTH gradient stops. The original
// compositing mode/globalAlpha remain untouched (including destination-out).
const iaPoolLRU=new Map();let iaPoolBytes=0,iaPoolCreates=0;const iaPoolMaxBytes=8*1024*1024;
function iaPoolFrameBegin(){iaPoolCreates=0;}
function iaPoolGradient(g,x,y,r,color,a,b){
 const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color+a.toString(16).padStart(2,'0'));grad.addColorStop(.55,color+b.toString(16).padStart(2,'0'));grad.addColorStop(1,color+'00');return grad;
}
function iaPoolSprite(color,a,b,size){
 const key=color+'|'+a+'|'+b+'|'+size;let img=iaPoolLRU.get(key);
 if(img){iaPoolLRU.delete(key);iaPoolLRU.set(key,img);return img;}
 if(iaPoolCreates>=8)return null;iaPoolCreates++;const bytes=size*size*4;while(iaPoolBytes+bytes>iaPoolMaxBytes&&iaPoolLRU.size){const first=iaPoolLRU.keys().next().value,old=iaPoolLRU.get(first);iaPoolBytes-=old.width*old.height*4;iaPoolLRU.delete(first);}
 img=document.createElement('canvas');img.width=img.height=size;const q=img.getContext('2d'),r=size/2;
 q.fillStyle=iaPoolGradient(q,r,r,r,color,a,b);q.fillRect(0,0,size,size);iaPoolLRU.set(key,img);iaPoolBytes+=bytes;return img;
}
function sv32Pool(g,x,y,r,alpha,color='#000000'){
 if(r<=0)return;
 const a=Math.round(255*alpha),b=Math.round(255*alpha*.65);
 // Never upsample a tiny 128px sprite for a huge flare. For large/dynamic or
 // unsupported compositing operations use the exact original gradient.
 const pixels=2*r*view.s*Math.max(1,view.dpr),mode=g.globalCompositeOperation;
 if(iaOptLights&&pixels<=512&&a>=0&&a<=255&&b>=0&&b<=255&&/^#[0-9a-f]{6}$/i.test(color)&&['source-over','destination-out','screen'].includes(mode)){
  const size=Math.max(64,2**Math.ceil(Math.log2(Math.max(1,pixels))));const img=iaPoolSprite(color,a,b,size);if(img){g.drawImage(img,x-r,y-r,r*2,r*2);return;}
 }
 g.fillStyle=iaPoolGradient(g,x,y,r,color,a,b);g.fillRect(x-r,y-r,r*2,r*2);
}
function sv32FlareRad(f){if(f.iaRadius)return f.iaRadius;return f.age<4?0:f.age<19?Math.max(30,150-(f.age-4)*8)*SV32_M:f.age<24?15*SV32_M:0;}
function sv32LightAt(x,y,c,target=c){
 const darkness=v33Darkness();if(darkness<.03)return true;
 const wv=sv29WeatherVision();
 if(c){const ambient=(20+(1-darkness)**1.5*(c===player?Math.hypot(view.w,view.h)/view.s:490))*wv,dx=c.x-x,dy=c.y-y;if(dx*dx+dy*dy<ambient*ambient)return true;}
 const flares=customRun.sv32Flares;
 if(flares)for(let i=0;i<flares.length;i++){const f=flares[i],fr=sv32FlareRad(f);if(fr<=0)continue;const dx=x-f.x,dy=y-f.y;if(dx*dx+dy*dy<fr*fr&&iaFlareLitAt(f,x,y,target))return true;}
 if(iaFacilityLitAt(x,y,target))return true;
 const lights=sv32Lights();
 for(let i=0;i<lights.length;i++){const l=lights[i],dx=x-l.x,dy=y-l.y,maxR=l.r*.94;if(dx*dx+dy*dy>=maxR*maxR)continue;if(Math.abs(angleDiff(Math.atan2(dy,dx),l.a))<l.arc&&v34Clear(l.x,l.y,x,y,l.owner,target))return true;}
 return false;
}
function sv32Sight(c,x,y,lightRequired=true){
 const dx=x-c.x,dy=y-c.y,wv=sv29WeatherVision(),d2=dx*dx+dy*dy;
 if(c!==player){const maxR=svWeather()==='blizzard'?sv710BlizzardRadius():490*wv;if(d2>maxR*maxR)return false;if(c.spec.bodyClass==='van'&&Math.abs(angleDiff(Math.atan2(dy,dx),c.a))>.85&&d2>(maxR*.76)*(maxR*.76))return false;}
 else{const d=Math.sqrt(d2);if(d>sv29ScreenRay(c,Math.atan2(dy,dx),wv)&&!(['fog','blizzard'].includes(svWeather())&&svBarOn(c)&&svBarItem(c)?.id==='owlBar'&&sv32Lights().some(l=>l.owl&&l.owner===c&&Math.hypot(x-l.x,y-l.y)<l.r*.78&&Math.abs(angleDiff(Math.atan2(y-l.y,x-l.x),l.a))<l.arc*.78)))return false;}
 return !sv711DustBlocked(c.x,c.y,x,y)&&v34Clear(c.x,c.y,x,y,c)&&(!lightRequired||sv32LightAt(x,y,c));
}
function sv32GroundLights(g){v34GroundLights(g);}
function sv32NightMask(q,g,scale,night,flash){v34NightMask(q,g,scale,night,flash);}
function sv32SeesLight(c,v){if(v33Darkness()<.2||(v.lightsOff&&!svBarOn(v)&&!svSearchOn(v))||!v.alive||Math.hypot(v.x-c.x,v.y-c.y)>v33LightNotice(v))return false;for(const l of sv32Emitters(v)){for(const t of [.40,.72,.92]){const x=l.x+Math.cos(l.a)*l.r*t,y=l.y+Math.sin(l.a)*l.r*t;if(Math.hypot(c.x-x,c.y-y)<260*sv79Detection()&&v34Clear(l.x,l.y,x,y,v)&&v34Clear(c.x,c.y,x,y,c))return true;}}return false;}
function sv32SoundFactor(x,y,tx,ty){const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);if(d<1)return 1;
 if(!iaOptCombat)return obstacles.some(o=>o.object?.type==='tree'&&svRayHit(o,x,y,dx/d,dy/d,d,true)<d)? .34:1;
 const ux=dx/d,uy=dy/d,minX=Math.min(x,tx),maxX=Math.max(x,tx),minY=Math.min(y,ty),maxY=Math.max(y,ty);
 for(let i=0;i<obstacles.length;i++){const o=obstacles[i];if(o.object?.type==='tree'&&iaRayCandidate(o,minX,maxX,minY,maxY,true)&&svRayHit(o,x,y,ux,uy,d,true)<d)return .34;}return 1;
}
function sv32Noise(c){return (1+(survGet(c,'exhaust')?.noise||0)+(c.sv32RevUntil>clock?(c.sv32RevNoise||0):0))*(svHeroIs(c,'stephen')?.95:1);}
// Extra equipment uses the same catalog, slots, loot and installation flow.
Object.assign(SURV_SLOTS,{exhaust:'Выхлоп',headlights:'Оптика фар'});
for(const [id,name,power,torque,accel,noise,brut] of [['exGrom','Громм',.07,.05,.03,.35,5],['exSilence','Сайленс mk1',-.03,-.05,-.04,-.25,-15],['exHole','Дырявый П.',.03,-.06,.10,1,20],['exEx','Как у моей бывшей',0,0,0,.75,10]])si(id,name,'parts',['exhaust'],`Мощность ${Math.round(power*100)}% · момент ${Math.round(torque*100)}% · ускорение ${Math.round(accel*100)}% · слышимость ${Math.round(noise*100)}% · Брут ${brut>=0?'+':''}${brut}`+(id==='exHole'?' · первый удар −30%':''),{power,torque,accel,noise,brut});
for(const [id,name,desc] of [['beamPoint','Свет в точку','Узкий дальний пучок'],['beamStock','Обычный рассеиватель','Два мягких средних луча'],['beamWide','Широкая дуга света','Широкое освещение обочин']])si(id,name,'parts',['headlights'],desc);
si('flareGun','Сигнальная ракета','weapon',['window'],'1 заряд · 4 с подъём · 15 с освещение · огонь при попадании',{ammo:'flareAmmo',mag:1,delay:.8,reload:6,range:190,spread:.09,damage:1});
si('flareAmmo','Сигнальные патроны','other',[],'2 в ячейке',{stack:2});
si('bigfootWheels','Ноги Бигфута','parts',['wheels'],'Брут +30 · сцепление +5% · износ +20% · уникальные, не заменяются',{rare:true,brut:30,grip:1.05});
for(const [id,name,slot] of [['chupaFront','Клыки ЧупаКаприса · перед','front'],['chupaRear','Клыки ЧупаКаприса · зад','rear']])si(id,name,'armor',[slot],'15–40 урона · вампиризм 50% · не защищает · снимается только ночью',{rare:true,fang:true,brut:8});
function sv32Brut(c){const e=c.equipment||{},w={shotgun:5,sawn:20,pistol:1,rifle:6,sniper:10,smg:3},a={hardhead:2,rugbyhead:4,coffin:6,heaven:8,ironass:2,rugbyass:4,grave:6,hell:8,latch:2,private:4,hermit:6};let b=100+(survGet(c,'exhaust')?.brut||0)+(survGet(c,'wheels')?.brut||0);
 b+=e.left?.id&&e.left.id===e.right?.id?4:(w[e.left?.id]||0)+(w[e.right?.id]||0);for(const slot of ['front','rear','sideL','sideR'])b+=a[e[slot]?.id]||survGet(c,slot)?.brut||0;if(e.front?.id==='heaven'&&e.rear?.id==='hell')b+=4;
 b+=survGet(c,'roof')?.cat==='super'?7:svBarItem(c)?.id==='lightbar'?4:['fogBar','owlBar'].includes(svBarItem(c)?.id)?6:0;if(e.window)b+=2+(w[e.window.id]||0);if(e.trunkWeapon)b+=w[e.trunkWeapon.id]||0;if(c.sv32RevUntil>clock)b+=c.sv32RevBrut||0;return (b+(svHeroIs(c,'stephen')?10:0))*(sv717Eyes(c)?1.30:1)+(c===player&&customRun?.sv717?.reward?10:0);}
function svFearTunnelValid(o){return o?.type==='tunnel'&&o.target&&o.target!==customRun.id&&!o.v34Locked;}
// Escape is an occasional second stage of fear, not the default steering goal.
function svEscapeBlocker(c,tx,ty,wide=false){
 const dx=tx-c.x,dy=ty-c.y,d2=dx*dx+dy*dy;let blocker=null,best=Infinity;
 for(const v of cars){
  if(v===c||!v.alive||v.sv32Gone||v.tankerStopped||v33EntryProtected(v,c))continue;
  if(wide?v===player||!v.faction||v.faction==='wander':!svHostile(c,v))continue;
  const t=d2?clamp(((v.x-c.x)*dx+(v.y-c.y)*dy)/d2,0,1):0;
  const ex=v.x-c.x-dx*t,ey=v.y-c.y-dy*t,rr=wide?190:110;
  if(ex*ex+ey*ey>=rr*rr)continue;
  const d=(v.x-c.x)**2+(v.y-c.y)**2;if(d<best){best=d;blocker=v;}
 }
 return blocker;
}
function svFearChooseTunnel(c,wide=false){
 const m=customRun.map;if(m.highwayRoute||m.tankerEvent||m.mystery||c.storyParked||c.bossTank||c.sv32Chupa||c.sv32Bigfoot)return null;
 const g=v33NavGrid(),start=v33Nearest(g,c.x,c.y);if(start<0)return null;
 let best=null,score=Infinity;
 for(const o of m.objects){
  if(!svFearTunnelValid(o))continue;const d=Math.hypot(c.x-o.x,c.y-o.y);if(d>=score)continue;
  const goal=v33Nearest(g,o.x,o.y);if(goal<0)continue;const point=v33CellPoint(g,goal);if(Math.hypot(point.x-o.x,point.y-o.y)>44)continue;
  const path=start===goal?[goal]:v33Line(g,c.x,c.y,point.x,point.y)?[goal]:v33Path(g,start,goal);if(path.at(-1)!==goal)continue;
  // Check the actual initial route and the exit itself rather than driving at an enemy through a wall.
  const next=v33CellPoint(g,path[Math.min(path.length-1,3)]);
  if(svEscapeBlocker(c,next.x,next.y,wide)||cars.some(v=>v!==c&&v.alive&&!v.sv32Gone&&(wide?v!==player&&v.faction&&v.faction!=='wander':svHostile(c,v)&&!v33EntryProtected(v,c))&&Math.hypot(v.x-o.x,v.y-o.y)<(wide?200:130)))continue;
  best=o;score=d;
 }
 return best;
}
function svFearThreat(c,range=410){
 let best=null,d2=range*range;for(const v of cars){if(!svHostile(c,v)||v33EntryProtected(v,c))continue;const ds=(v.x-c.x)**2+(v.y-c.y)**2;if(ds<d2){d2=ds;best=v;}}return best;
}
function svFearFight(c,v,dt){
 c.sv32Scared=false;c.svFearTunnelId=null;c.svFearRage=v;c.alert=true;c.factionTarget=v;c.campPerson=0;c.lightsOff=false;
 c.directSeenAt=c.seenAt=clock;c.lastKnown={x:v.x,y:v.y};
 return botSteer(c,v.x+v.vx*.18,v.y+v.vy*.18,dt,{speed:270,avoidCars:false});
}
function svFearTunnelControl(c,dt){
 if(!c.sv32Scared)return null;let o=c.svFearTunnelId&&customRun.map.objects.find(o=>o.id===c.svFearTunnelId);
 if(!svFearTunnelValid(o)){c.svFearTunnelId=null;return null;}
 if(clock>=(c.svFearRouteCheck||0)){
  c.svFearRouteCheck=clock+.65;const n=c.v33Nav,g=v33NavGrid(),point=n?.path?.length?v33CellPoint(g,n.path[Math.min(n.path.length-1,2)]):o;
  const d=Math.hypot(c.x-o.x,c.y-o.y);if(d<(c.svFearBestDist??Infinity)-20){c.svFearBestDist=d;c.svFearProgress=clock;}
  const blocked=svEscapeBlocker(c,point.x,point.y);
  if(blocked||clock-(c.svFearProgress??clock)>5){
   const alt=svFearChooseTunnel(c);if(alt&&alt!==o){o=alt;c.svFearTunnelId=o.id;c.svFearBestDist=Infinity;c.svFearProgress=clock;delete c.v33Nav;}
   else{const enemy=blocked||svFearThreat(c,220);if(enemy)return svFearFight(c,enemy,dt);c.svFearTunnelId=null;c.svFearTunnelAt=clock+5;return null;}
  }
 }
 return botSteer(c,o.x,o.y,dt,{speed:220,avoidCars:true});
}
function svFearTunnelTick(){
 let escaped=false;for(const c of cars){
  if(c===player||!c.alive||c.svFearRage)continue;const id=c.sv32Scared?c.svFearTunnelId:c.faction==='wander'&&!c.provoked?c.svWander?.tunnel:null;if(!id)continue;
  const o=customRun.map.objects.find(o=>o.id===id);if(!svFearTunnelValid(o)||Math.hypot(c.x-o.x,c.y-o.y)>=38||svEscapeBlocker(c,o.x,o.y,c.faction==='wander'))continue;
  c.sv32Gone=true;c.lootDropped=true;c.alive=false;escaped=true;customRun.seenCars?.delete(c.id);
 }
 if(escaped){cars=cars.filter(c=>!c.sv32Gone);sv32LightCache.stamp=-1;}
}
function sv32Fear(c,dt){
 const p=player;if(c.sv714Former||c.sv714Law||c.sv714Stock||c.sv32Chupa||c.bossTank||c.sv32Bigfoot||c.tanker||c.storyParked||c.faction==='wander'||c.faction==='highway'||customRun.root===SURV_RANGE)return null;
 if(c.svFearRage){const v=c.svFearRage;if(v.alive&&!v.sv32Gone&&!v33EntryProtected(v,c))return svFearFight(c,v,dt);c.svFearRage=null;c.sv32FearRolled=false;}
 if(!c.sv32Scared){
  if(!c.alert)return null;let n=0;for(const v of cars)if(v!==p&&v.alive&&v.alert&&svHostile(v,p)&&Math.hypot(v.x-p.x,v.y-p.y)<430)n++;
  const b=sv32Brut(p),dist=Math.hypot(c.x-p.x,c.y-p.y);if(n>=3||dist>460){c.sv32FearRolled=false;return null;}if(b<120||n===2&&b<130)return null;
  if(!c.sv32FearRolled&&dist<315){c.sv32FearRolled=true;const weak=c.hp*c.spec.mass*(c.equipment?.roof?1.35:1)<p.hp*p.spec.mass*1.25;if(weak&&iaGameRand()<Math.min(1,(b-100)/100)*.5){c.sv32Scared=true;c.svFearSince=clock;c.svFearCheck=clock;c.svFearTunnelAt=clock+9;notify('БРУТ '+b+' · ПРОТИВНИК ОТСТУПАЕТ');}}
  if(!c.sv32Scared)return null;
 }
 c.svFearSince??=clock;c.svFearTunnelAt??=clock+9;
 if(c.svFearTunnelId){const route=svFearTunnelControl(c,dt);if(route)return route;}
 if(clock>=(c.svFearCheck||0)){
  c.svFearCheck=clock+.65;const threat=svFearThreat(c);c.svFearThreat=threat;
  if(clock>=c.svFearTunnelAt){
   c.svFearTunnelAt=clock+4;const o=svFearChooseTunnel(c);
   if(o&&threat&&clock>=(customRun.svFearNextExit||0)&&!cars.some(v=>v!==c&&v.alive&&v.svFearTunnelId)){
    customRun.svFearNextExit=clock+30;c.svFearTunnelId=o.id;c.svFearProgress=clock;c.svFearBestDist=Infinity;c.svFearRouteCheck=clock;delete c.v33Nav;return svFearTunnelControl(c,dt);
   }
   if(!o&&threat&&Math.hypot(threat.x-c.x,threat.y-c.y)<220)return svFearFight(c,threat,dt);
  }
  // Once out of danger, most cars hide instead of leaving the map.
  if(!threat&&clock-c.svFearSince>12){c.sv32Scared=false;c.svFearSince=null;c.svFearTunnelAt=null;c.alert=false;c.factionTarget=null;return null;}
 }
 const v=c.svFearThreat||p,a=Math.atan2(c.y-v.y,c.x-v.x),x=clamp(c.x+Math.cos(a)*350,M+50,W-M-50),y=clamp(c.y+Math.sin(a)*350,M+50,H-M-50);
 const q=sv713FleeRoad(c,v,x,y);return botSteer(c,q.x,q.y,dt,{speed:220,avoidCars:true});
}
function sv32FireFlare(c,target,angle,x,y){
 if(target){const q=survSegment(c,x,y,angle,190);if(q.hit){q.hit.burn=10;q.hit.burnSource=c;q.hit.flameUntil=clock+.2;spark(q.x,q.y,12,'#ff9b43',77);}survFx.push({type:'muzzle',x,y,a:angle,life:.15,max:.15,big:true,owner:c});return;}
 const f={x:Number.isFinite(x)?x:c.x,y:Number.isFinite(y)?y:c.y,vx0:c.vx||0,vy0:c.vy||0,age:0,called:false,color:svPick(['#ff4b3b','#ffd78b','#96e7ff','#8aff9e','#e9b3ff'])};(customRun.sv32Flares??=[]).push(f);notify('СИГНАЛЬНАЯ РАКЕТА · 4 С');
}
function iaAdvanceFlare(f,dt){
 const a=Math.max(0,f.age),b=Math.min(4,a+dt),k=Math.LN2/.3;
 if(b>a){const flat=Math.max(0,Math.min(b,.4)-Math.min(a,.4)),tail=b>.4?(Math.exp(-k*Math.max(0,a-.4))-Math.exp(-k*(b-.4)))/k:0;f.x+=(f.vx0||0)*(flat+tail);f.y+=(f.vy0||0)*(flat+tail);}
 f.age+=dt;
}
function sv32FlaresTick(r,dt){for(const f of r.sv32Flares||[]){iaAdvanceFlare(f,dt);if(!f.called&&f.age>=.3){f.called=true;for(const c of cars)if(c!==player&&c.alive&&c.faction&&c.faction!=='wander'&&iaGameRand()<.90)c.v33Flare=f;if(f.color==='#ff4b3b')r.v33RedFlare=true;}}if(!iaOptAllocs||!r.sv32Flares||r.sv32Flares.some(f=>!(f.age<24)))r.sv32Flares=(r.sv32Flares||[]).filter(f=>f.age<24);}
function sv32Rev(c,cc,dt){const speed=Math.hypot(c.vx,c.vy),gas=cc.gas>.75,hold=cc.handbrake>.5,brake=cc.brake>.7;
 if(speed<19&&gas&&hold){c.sv32Clutch=Math.min(1,(c.sv32Clutch||0)+dt*1.5);c.sv32Revving=true;}else if(c.sv32Revving){if(gas&&(c.sv32Clutch||0)>.22){c.launchPhase=.30;c.sv32Dump=1.1;c.sv32RevUntil=clock+4;c.sv32RevNoise=.20;c.sv32RevBrut=5;}c.sv32Revving=false;c.sv32Clutch=0;}
 if(speed<22&&gas&&brake){if(!c.sv32Burning){c.sv32RevUntil=clock+5;c.sv32RevNoise=.25;c.sv32RevBrut=10;c.sv32Burning=true;}c.sv32Burnout=true;}else{c.sv32Burning=false;c.sv32Burnout=false;}
 c.sv32Dump=Math.max(0,(c.sv32Dump||0)-dt);
}
function sv32TireTick(c,dt){const r=customRun,speed=Math.hypot(c.vx,c.vy),big=c.equipment?.wheels?.id==='bigfootWheels';c.sv32TireWear=Math.max(0,(c.sv32TireWear??100)-speed*SPEED_KMH/3600*dt/1300*100*(big?1.2:1));if(c!==player)return;r.tires=c.sv32TireWear;r.sv32RoadKm=(r.sv32RoadKm||0)+speed*SPEED_KMH*dt/3600;
 if(r.sv32RoadKm>=1){r.sv32RoadKm-=1;if(iaGameRand()<.17&&sv714NailSafe(r.map,c.x,c.y))sv32PlaceNail(c);}
 if(r.id===SURV_RANGE&&r.sv714NailTest){r.sv714NailTest=false;sv32PlaceNail(c,90);}
 if(!sv714NailSafe(r.map,c.x,c.y))return;for(const n of r.map.sv32Nails||[]){if(n.used||!sv714NailSafe(r.map,n.x,n.y))continue;const co=Math.cos(c.a),si=Math.sin(c.a),dx=n.x-c.x,dy=n.y-c.y,x=dx*co+dy*si,y=-dx*si+dy*co;if(Math.abs(Math.abs(x)-c.spec.length*.5*c.spec.wheelbase)<8&&Math.abs(Math.abs(y)-c.spec.width*.36)<6&&speed>5){n.used=true;if(!c.sv32Puncture){c.sv32Puncture={side:Math.sign(y)||1,front:x>0};notify('ПРОБИТО КОЛЕСО · ОСТАНОВИСЬ');}}}
}
function sv32PlaceNail(c,dist=180){const m=customRun.map;for(let i=0;i<14;i++){const d=dist+i*20,a=c.a+(i?svRand(-.24,.24):0),side=i%2?-1:1,x=c.x+Math.cos(a)*d-Math.sin(a)*c.spec.width*.36*side,y=c.y+Math.sin(a)*d+Math.cos(a)*c.spec.width*.36*side;if(x>M+20&&x<W-M-20&&y>M+20&&y<H-M-20&&sv714NailSafe(m,x,y)&&['asphalt','dirt','concrete','gravel'].includes(svSurfaceType(m,x,y))){(m.sv32Nails??=[]).push({x,y,used:false});break;}}}
function sv32Vehicle(c,cc,dt){sv32Rev(c,cc,dt);sv32TireTick(c,dt);if(c.sv32Puncture){cc.steer=clamp((cc.steer||0)+c.sv32Puncture.side*.16,-1,1);cc.gas*=.66;c.customGrip*=.79;const sp=Math.hypot(c.vx,c.vy),max=c.spec.speed*.58;if(sp>max){c.vx*=Math.exp(-dt*2);c.vy*=Math.exp(-dt*2);}}
 if(c.equipment?.wheels?.id==='bigfootWheels')c.customGrip*=1.05;if(c.sv32TireWear<=0)c.customGrip*=.53;
 if(c.sv32Changing){c.sv32Changing.time+=dt;c.vx=c.vy=0;const t=c.sv32Changing.time;if(t>=sv714TireRepairDuration(c)){const big=c.sv32Changing.patch;c.sv32Changing=null;c.sv32Puncture=null;if(big){c.iaTirePatched=true;sv714Say('Заклеил, но нужно будет заменить колесо',3500);}else{c.iaTirePatched=false;notify('КОЛЕСО ЗАМЕНЕНО');}}else if(t>=1&&c.sv32Changing.stage===0){c.sv32Changing.stage=1;sv32ToolSound(false);}else if(t>=2&&c.sv32Changing.stage===1){c.sv32Changing.stage=2;sv32ToolSound(true);}else if(t>=3&&c.sv32Changing.stage===2){c.sv32Changing.stage=3;sv32ToolSound(false);}return true;}return false;}
function sv32ToolSound(jack){if(!settings.soundEnabled||!audioCtx||!audioMaster)return;try{const t=audioCtx.currentTime;for(let i=0;i<(jack?2:8);i++){const o=audioCtx.createOscillator(),g=audioCtx.createGain(),s=t+i*(jack?.18:.055);o.type=jack?'triangle':'square';o.frequency.setValueAtTime(jack?150:920,s);o.frequency.exponentialRampToValueAtTime(jack?65:300,s+.045);g.gain.setValueAtTime(.025,s);g.gain.exponentialRampToValueAtTime(.0001,s+.06);o.connect(g).connect(audioMaster);o.start(s);o.stop(s+.065);}}catch{}}
const sv32TireButton=document.createElement('button');sv32TireButton.id='sv32TireButton';sv32TireButton.hidden=true;sv32TireButton.textContent='◉ ЗАМЕНА КОЛЕСА';document.body.append(sv32TireButton);
sv32TireButton.onclick=()=>{const c=player;if(!c.sv32Puncture||c.sv32Changing)return;if(Math.hypot(c.vx,c.vy)>7){notify('ОСТАНОВИСЬ');return;}if(c.equipment?.wheels?.id==='bigfootWheels'){c.sv32Changing={time:0,stage:0,duration:10,patch:true};clearInput();return;}if(c.sv32SpareUsed){const i=c.cargo.findIndex(v=>v?.id==='tirekit');if(i<0){c.sv32Changing={time:0,stage:0,duration:10,patch:true};clearInput();return;}c.cargo[i]=null;}c.sv32SpareUsed=true;c.sv32Changing={time:0,stage:0};clearInput();};
function sv32RegisterHUD(id,name){names25[id]=name;if(!hudLayoutIds.includes(id))hudLayoutIds.push(id);const el=sv25Field($('settings-controls'),'Прозрачность · '+name,'hudOpacity-'+id,'range');el.min=20;el.max=100;el.step=5;el.value=settings.hudOpacity?.[id]??100;el.oninput=()=>{settings.hudOpacity??={};settings.hudOpacity[id]=+el.value;persistSettings();sv25StyleHUD();};}
sv32RegisterHUD('sv32TireButton','Замена колеса');
function sv32HUD(){const on=state==='playing'&&matchMode==='custom'&&customRun?.survival;if(!on)sv32Release.hidden=true;sv32TireButton.hidden=!on||!player.sv32Puncture;if(on&&player.sv32Puncture)sv32TireButton.textContent=player.sv32Changing?(player.sv32Changing.patch?'РЕМОНТ ':'ЗАМЕНА ')+Math.max(0,Math.ceil(sv714TireRepairDuration(player)-player.sv32Changing.time))+' с':(player.equipment?.wheels?.id==='bigfootWheels'||player.sv32SpareUsed&&!player.cargo.some(i=>i?.id==='tirekit'))?'◉ ЗАКЛЕИТЬ КОЛЕСО':'◉ ЗАМЕНА КОЛЕСА';for(const id of ['sv32TireButton']){const el=$(id),p=settings.hudLayout?.[layoutOrientation()]?.[id];if(p){const styles={position:'fixed',left:p.x*innerWidth+'px',top:p.y*innerHeight+'px',right:'auto',bottom:'auto',transform:'scale('+p.sx+','+p.sy+')',transformOrigin:'top left'};if(!iaOptLights)Object.assign(el.style,styles);else for(const k of Object.keys(styles)){if(el.style[k]!==styles[k])el.style[k]=styles[k];}}const opacity=String((settings.hudOpacity?.[id]??100)/100);if(!iaOptLights||el.style.opacity!==opacity)el.style.opacity=opacity;}}
function sv32DrawWorld(g){const r=customRun;for(const n of r.map.sv32Nails||[]){if(n.used||!sv29PointVisible(n.x,n.y))continue;g.save();g.translate(n.x,n.y);g.rotate(.6);g.fillStyle='#17191a';g.fillRect(-3,0,7,1.4);g.fillRect(-3,-2,2,5);if(!svNight()||sv32LightAt(n.x,n.y,player)){g.fillStyle='#d8e5e5';g.fillRect(-2,-1,5,2.5);g.fillStyle='#ffffff';g.fillRect(-.5,-1.8,2,4);g.fillStyle='#b4d7e580';}g.restore();if(!svNight()||sv32LightAt(n.x,n.y,player))iaNailGlint(g,n);}
 for(const f of r.sv32Flares||[]){const h=f.age<4?f.age/4:f.age<19?1-(f.age-4)/15:0;g.save();g.strokeStyle=f.color||'#f09f5b';g.beginPath();g.moveTo(f.x,f.y);g.lineTo(f.x+20*h,f.y-65*h);g.stroke();sv32Pool(g,f.x+20*h,f.y-65*h,16,.9,f.color||'#ffb55a');g.fillStyle='#fff3c7';g.beginPath();g.arc(f.x+20*h,f.y-65*h,3,0,TAU);g.fill();g.restore();}
 if(player.sv32Changing){const c=player,p=c.sv32Puncture,t=c.sv32Changing.time;g.save();g.translate(c.x,c.y);g.rotate(c.a);const x=(p.front?1:-1)*c.spec.length*.5*c.spec.wheelbase,y=p.side*(c.spec.width*.5+8),k=Math.min(1,t*2,(sv714TireRepairDuration(c)-t)*2);g.translate(x*k,y*k);g.fillStyle='#788775';g.fillRect(-5,-4,10,7);g.fillStyle='#d4b49a';g.beginPath();g.arc(5,0,3.2,0,TAU);g.fill();g.restore();}

}
// Encounter progression persists across restarts, and resets when a special encounter resolves.
const SV32_EVENT_KEY='impact-survival-events-v32';
function sv32Progress(){try{return JSON.parse(coopStorage.getItem(SV32_EVENT_KEY))||{kills:0,released:false};}catch{return {kills:0,released:false};}}
function sv32ProgressSave(p){try{coopStorage.setItem(SV32_EVENT_KEY,JSON.stringify(p));}catch{}}
function sv32FinishEvent(){if(customRun?.root===SURV_RANGE)return;const p=sv32Progress();p.kills=0;sv32ProgressSave(p);}
function sv32Kill(c){if(c===player||c.sv32Bigfoot||c.sv32Chupa||customRun.root===SURV_RANGE)return;if(c.lastHit!==player.id&&c.burnSource!==player)return;const p=sv32Progress();p.kills=(p.kills||0)+1;sv32ProgressSave(p);}
function sv32Obj(m,type,x,y,rot=0,extra={}){const o={id:uid(),type,x,y,rot,role:'none',name:'',target:'',...extra};m.objects.push(o);return o;}
function sv32Trail(m){const d=mapDims(m);let a=null,b=null;for(let i=0;i<180&&!a;i++){const x=svRand(.18,.82)*d.w,y=svRand(.18,.82)*d.h,angle=svRand(0,TAU),tx=clamp(x+Math.cos(angle)*390,130,d.w-130),ty=clamp(y+Math.sin(angle)*390,130,d.h-130);if(!['asphalt','dirt'].includes(svSurfaceType(m,x,y))||m.objects.some(o=>Math.hypot(o.x-tx,o.y-ty)<100))continue;a={x,y};b={x:tx,y:ty};}
 if(!a)return false;const pts=[];for(let i=0;i<=14;i++){const t=i/14;pts.push({x:lerp(a.x,b.x,t)+Math.sin(t*TAU)*22,y:lerp(a.y,b.y,t)+Math.sin(t*Math.PI)*24});}m.sv32Trail={pts,end:b,state:'unseen',deadline:0};sv32Obj(m,'bush',b.x,b.y);sv32Obj(m,'bush',b.x+42,b.y+25);return true;}
function sv32Jungle(source){const id='sv-hunt-'+Date.now(),m=blankMap('Джунгли · Охота',9,9),d=mapDims(m);m.id=id;m.sv32Hunt=true;m.zones=[];m.cells.fill('grass');const raw=[[.13,.88],[.13,.67],[.38,.67],[.38,.40],[.64,.40],[.64,.19],[.84,.19],[.84,.43]],pts=raw.map(([x,y])=>({x:x*d.w,y:y*d.h}));m.sv32Path=pts;const paths=[pts,...[[[.13,.67],[.13,.40],[.38,.40]],[[.38,.67],[.64,.67],[.64,.40]],[[.64,.67],[.84,.67],[.84,.43]],[[.38,.40],[.38,.19],[.64,.19]]].map(raw=>raw.map(([x,y])=>({x:x*d.w,y:y*d.h})))];
 for(let y=0;y<d.rows;y++)for(let x=0;x<d.cols;x++){const xx=(x+.5)*MAP_CELL,yy=(y+.5)*MAP_CELL;for(const path of paths)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((xx-a.x)*dx+(yy-a.y)*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(xx-a.x-t*dx,yy-a.y-t*dy)<148)m.cells[y*d.cols+x]=iaGameRand()<.07?'mud':'dirt';}}
 for(let i=0;i<500;i++){const x=svRand(90,d.w-90),y=svRand(90,d.h-90);if(m.cells[Math.floor(y/MAP_CELL)*d.cols+Math.floor(x/MAP_CELL)]==='grass'&&paths.every(path=>path.slice(1).every((q,j)=>v34DistSeg(x,y,path[j],q)>164)))sv32Obj(m,iaGameRand()<.27?'bush':'tree',x,y);}
 const first=pts[0],last=pts.at(-1);m.spawn={x:first.x,y:first.y-100};sv32Obj(m,'tunnel',first.x,first.y,270,{target:source,name:'Назад'});for(let i=-1;i<=1;i++)sv32Obj(m,'tree',last.x+i*72,last.y+105);customRun.generated[id]=m;return id;}
function sv32Prepare(m){if(m.id===SURV_RANGE||m.sv32Hunt||m.highwayRoute)return m;const p=sv32Progress();if(m.bossSpawn||m.hostage||m.mystery||m.tankerEvent||m.plot==='Укреплённая территория'){sv32FinishEvent();return m;}if(iaGameRand()<Math.min(.42,.12+(p.kills||0)*.008)&&sv32Trail(m))return m;m.sv32ChupaEligible=true;return m;}
function sv32Canopies(m){
 if(m.id===SURV_RANGE){const g=m.objects.find(o=>o.role==='garage');if(g){g.type='bigGarage';g.name='Гараж · 3 места';}}
 if(m.id===SURV_CITY){const g=m.objects.find(o=>o.role==='garage');if(g){g.type='bigGarage';g.name='Гараж · 3 места';const d=mapDims(m);g.x=clamp(g.x,135,d.w-135);g.y=clamp(g.y,135,d.h-135);}}
}
function sv32Enter(r,m,saved,source,first){
 r.sv32Flares=saved?.flares||[];r.v33RedFlare=false;if(!saved&&!m.highwayRoute&&!m.sv32Hunt&&m.id!==SURV_RANGE){const p=sv32Progress();m.v34ChupaBlocked=(p.chupaCooldown||0)>0;if(m.v34ChupaBlocked){p.chupaCooldown--;sv32ProgressSave(p);}}sv32LightCache.stamp=-1;if(!saved&&(m.tankerEvent||m.mystery||m.bossSpawn||m.hostage))sv32FinishEvent();
 if(!saved&&m.sv32Hunt){const pts=m.sv32Path,q=pts[2],c=makeCar(95,q.x,q.y,Math.atan2(pts[3].y-q.y,pts[3].x-q.x),'suv');c.sv32Bigfoot=true;c.color='#877448';survEquip(c);c.spec={...c.spec,model:'БИГФУТ',width:c.spec.width*1.34,length:c.spec.length*1.18,mass:4.3,armor:1.2};c.baseSpec={...c.spec};c.hp=100;c.sv32PathIndex=3;c.lightsOff=true;cars.push(c);notify('ОХОТА · НАЙДИ МАШИНУ');}
 if(!saved&&!m.sv716Starter&&sv32Progress().released&&r.root!==SURV_RANGE&&m.id!==SURV_RANGE&&!m.sv32Hunt&&iaGameRand()<.14){const q=m.spawn||player,pos=v33FindSpawn(q.x+140,q.y-130,VEHICLES.sedan,50*SV32_M);if(!pos)return;const {x,y}=pos,c=makeCar(94,x,y,.4,'sedan');c.alive=false;c.hp=0;c.lootDropped=true;c.color='#776d5f';cars.push(c);const id=svPick(['rocket','minigun','rail','lightning']),d=SURV_ITEMS[id];survLoot.push({x,y,car:c,cash:0,items:[survItem(id),survItem(d.ammo||'zbsBat')]});notify('СЛЕДЫ БИГФУТА · РАЗДАВЛЕННАЯ МАШИНА');}
}
function sv32Leave(r,id){if(r.map.sv32Trail&&r.map.sv32Trail.state!=='entered'&&!id.startsWith('sv-hunt-')){r.map.sv32Trail.state='declined';sv32FinishEvent();}if(r.map.sv32Hunt&&!r.map.sv32Resolved){r.map.sv32Resolved=true;sv32FinishEvent();}if(r.map.sv32ChupaSpawned&&!r.map.sv32ChupaDone)sv32FinishEvent();}
function sv32SpawnChupa(m){const p=player;for(let i=0;i<90;i++){const a=svRand(0,TAU),distance=svRand(50,70)*SV32_M,x=p.x+Math.cos(a)*distance,y=p.y+Math.sin(a)*distance,radius=Math.hypot(VEHICLES.caprice.length,VEHICLES.caprice.width)*.5+4;if(!v33SpawnClear(x,y,radius)||Math.hypot(x-p.x,y-p.y)<50*SV32_M)continue;const c=makeCar(96,x,y,Math.atan2(p.y-y,p.x-x),'caprice');c.color='#140a10';c.sv32Chupa=true;survEquip(c);c.equipment.front=survItem('chupaFront');c.equipment.rear=survItem('chupaRear');c.spec={...c.spec,speed:c.spec.speed*1.12,accel:c.spec.accel*1.13};c.alert=true;c.lightsOff=false;cars.push(c);m.sv32ChupaSpawned=true;iaPerfEvent('chupa_spawn');if(customRun.root!==SURV_RANGE){const progress=sv32Progress();progress.chupaCooldown=2;sv32ProgressSave(progress);}notify('ЧТО-ТО ЕДЕТ В ТЕМНОТЕ…');return true;}return false;}
function sv32WorldTick(r,dt){
 sv32FlaresTick(r,dt);const m=r.map,t=m.sv32Trail,p=player;
 if(t&&t.state==='unseen'&&Math.hypot(p.x-t.pts[0].x,p.y-t.pts[0].y)<220){t.state='following';t.deadline=clock+65;notify('ОХОТА · СЛЕДУЙ ПО ШИРОКИМ СЛЕДАМ');}
 if(t?.state==='following'){if(Math.hypot(p.x-t.end.x,p.y-t.end.y)<115){t.state='entered';const target=sv32Jungle(r.id);sv32Obj(m,'tunnel',t.end.x,t.end.y,0,{target,name:'Тайный тоннель'});notify('ТАЙНЫЙ ТОННЕЛЬ · ДЖУНГЛИ');}else if(clock>t.deadline){t.state='declined';sv32FinishEvent();notify('ОХОТА · СЛЕД ПОТЕРЯН');}}
 if(m.sv32ChupaEligible&&!m.v34ChupaBlocked&&!m.sv32ChupaSpawned&&(!m.sv32ChupaRolled||r.v33RedFlare&&!m.v33RedRolled&&!m.sv32ChupaSpawned)&&svNight()&&r.cool<=0&&clock>=(r.v33GraceUntil||0)){m.sv32ChupaRolled=true;if(r.v33RedFlare)m.v33RedRolled=true;if(iaGameRand()<Math.min(.55,.30+sv32Progress().kills*.004+(r.v33RedFlare?.20:0)))sv32SpawnChupa(m);}
 for(const c of cars){if(c.sv32Escape&&clock>c.sv32Escape+7){c.sv32Gone=true;c.alive=false;c.lootDropped=true;}if(c.sv32Bigfoot&&!c.alive)m.sv32Resolved=true;}
 if(!iaOptAllocs||cars.some(c=>c.sv32Gone))cars=cars.filter(c=>!c.sv32Gone);
 const b=cars.find(c=>c.sv32Bigfoot&&c.alive&&c.sv32Corner);sv32Release.hidden=!(m.sv32Hunt&&b&&Math.hypot(b.x-p.x,b.y-p.y)<210);
}
function sv32SpecialAI(c,dt){
 if(c.sv32Bigfoot)return v34Bigfoot(c,dt);
 if(!c.sv32Chupa)return null;
 const p=player;let n;if(iaOptNav){
  // Do NOT exit after 3: later sight tests can be the first light snapshot of a tick.
  n=0;for(const v of cars)if(v!==c&&v.alive&&Math.hypot(c.x-v.x,c.y-v.y)<450&&sv32Sight(c,v.x,v.y))n++;
 }else n=cars.filter(v=>v!==c&&v.alive&&Math.hypot(c.x-v.x,c.y-v.y)<450&&sv32Sight(c,v.x,v.y)).length;
 if(n>2&&!c.sv32Escape){c.sv32Escape=clock;c.alert=false;customRun.map.sv32ChupaDone=true;sv32FinishEvent();notify('ЧУПАКАПРИС СКРЫВАЕТСЯ');}
 if(c.sv32Escape){const a=Math.atan2(c.y-p.y,c.x-p.x);c.spec.speed=Math.max(c.spec.speed,410);return botSteer(c,clamp(c.x+Math.cos(a)*550,M+45,W-M-45),clamp(c.y+Math.sin(a)*550,M+45,H-M-45),dt,{speed:410,avoidCars:true});}
 return botSteer(c,p.x+p.vx*.45,p.y+p.vy*.45,dt,{speed:290,avoidCars:false});
}
const sv32Release=document.createElement('button');sv32Release.id='sv32Release';sv32Release.textContent='ОТПУСТИТЬ БИГФУТА';sv32Release.hidden=true;document.body.append(sv32Release);
sv32Release.onclick=()=>{const c=cars.find(c=>c.sv32Bigfoot&&c.alive&&c.sv32Corner);if(!c)return;const p=sv32Progress();if(customRun.root!==SURV_RANGE){p.released=true;p.kills=0;sv32ProgressSave(p);}c.sv32Gone=true;customRun.map.sv32Resolved=true;sv32Release.hidden=true;notify('БИГФУТ УШЁЛ · ОХОТА ЗАВЕРШЕНА');};
function sv32EventDraw(g){const t=customRun.map.sv32Trail;if(t&&t.state!=='declined'){g.save();g.strokeStyle='#27281caf';g.lineWidth=18;g.setLineDash([13,7]);for(const s of [-1,1]){g.beginPath();for(let i=0;i<t.pts.length;i++){const p=t.pts[i],n=t.pts[Math.min(i+1,t.pts.length-1)],prev=t.pts[Math.max(0,i-1)],a=Math.atan2(n.y-prev.y,n.x-prev.x),x=p.x-Math.sin(a)*s*45,y=p.y+Math.cos(a)*s*45;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}g.restore();}}
function sv32Damage(c,n,attacker,impact){if(svHeroIs(attacker,'celeste')&&c.faction==='law')n*=1.15;if(impact?.fire)n*=svHeroBurnFactor(c);n=svHeroBargain(c,n,attacker);if(c.equipment?.exhaust?.id==='exHole'&&c.hp>=99.99&&!c.sv32FirstHit){c.sv32FirstHit=true;n*=.70;}
 if(c.sv32Chupa&&!c.sv32Escape&&c.hp-n<=1){n=Math.max(0,c.hp-1);c.sv32Escape=clock;c.alert=false;customRun.map.sv32ChupaDone=true;const id=iaGameRand()<.30?'darkEyes':iaGameRand()<.5?'chupaFront':'chupaRear';survLoot.push({x:c.x,y:c.y,items:[survItem(id)],cash:0});sv32FinishEvent();notify(id==='darkEyes'?'ЧУПАКАПРИС ПОБЕЖДЁН · ГЛАЗА В ТЕМНОТЕ':'ЧУПАКАПРИС ПОБЕЖДЁН · КЛЫКИ · СНЯТЬ ТОЛЬКО НОЧЬЮ');}else if(c.sv32Chupa&&c.sv32Escape)n=Math.min(n,Math.max(0,c.hp-1));return n;}
function sv32DamageAfter(c,lost,attacker,impact){sv717EyesDamage(c);if(impact?.sv32Fang&&attacker?.alive)attacker.hp=Math.min(100,attacker.hp+lost*.5);}
function sv32Contact(a,b,approach,point){const hit=new Set();for(const [c,t] of [[a,b],[b,a]]){if(!c.alive||!t.alive||c.sv32Escape||c.sv32FangAt>clock)continue;const zone=survArmorSlot(c,point);if(!survGet(c,zone)?.fang)continue;c.sv32FangAt=clock+.9;hit.add(t);damage(t,15+25*clamp(Math.max(0,approach)*SPEED_KMH/70,0,1),c,{...point,sv32Fang:true,weapon:true,tankBlast:true});}return hit;}
const sv712SearchTextures=new Map();
function sv712SearchTexture(color){
 let c=sv712SearchTextures.get(color);if(c)return c;c=document.createElement('canvas');c.width=220;c.height=160;const g=c.getContext('2d'),im=g.createImageData(220,160),rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16));
 for(let x=0;x<220;x++){const t=x/219,edge=.15+.85*t,fade=(.72+.28*Math.exp(-Math.pow((t-.32)/.32,2)))*(1-v33Smooth(clamp((t-.48)/.52,0,1)));for(let y=0;y<160;y++){const d=Math.abs(y-79.5)/79.5/edge,soft=Math.exp(-3.8*d*d)*(1-v33Smooth(clamp((d-.28)/.72,0,1))),i=(y*220+x)*4;im.data[i]=rgb[0];im.data[i+1]=rgb[1];im.data[i+2]=rgb[2];im.data[i+3]=Math.round(255*soft*fade);}}
 g.putImageData(im,0,0);sv712SearchTextures.set(color,c);return c;
}
function sv714NailSafe(m,x,y){
 const safe=30*SV32_M;if((x-player.spawn.x)**2+(y-player.spawn.y)**2<safe*safe)return false;
 return !(m.sv714NailPortals||(m.sv714NailPortals=m.objects.filter(o=>o.type==='tunnel'))).some(o=>(x-o.x)**2+(y-o.y)**2<safe*safe);
}
function sv714TireRepairDuration(c){return c.sv32Changing?.duration||(c.equipment?.wheels?.id==='bigfootWheels'?7:5);}

function iaNailGlint(g,n){
 if(n.glintDone)return;if(n.glintAt==null)n.glintAt=clock;
 const age=clock-n.glintAt;if(age>=.45){n.glintDone=true;return;}
 const alpha=.75*(age<.2?age/.2:1-(age-.2)/.25),r=20/Math.max(.1,view.s),width=r*.13;
 g.save();g.translate(n.x,n.y);g.globalAlpha*=clamp(alpha,0,.75);g.rotate(-view.rotation);
 for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2);const grad=g.createLinearGradient(0,0,r,0);grad.addColorStop(0,'#fff');grad.addColorStop(.35,'#e5f7ffb0');grad.addColorStop(1,'#e5f7ff00');g.fillStyle=grad;g.beginPath();g.moveTo(0,-width);g.lineTo(r,0);g.lineTo(0,width);g.closePath();g.fill();g.restore();}
 g.restore();
}
