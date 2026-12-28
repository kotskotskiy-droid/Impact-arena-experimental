'use strict';
// v24: world geometry, independent projected lamps, atmospheric weather, and perception.
function svObstacle(o){
 const r=MAP_OBJECTS[o.type][1],k=o.type,a=(o.rot||0)*Math.PI/180;
 let hx=0,hy=0,rad=r;
 if(mapBuilding(k)){hx=r*.79;hy=r*.62;}
 else if(/truck|cabover/i.test(k)){hx=r;hy=19;}
 else if(k==='wreck'){hx=r;hy=r*.4;}
 else if(k==='barrier'||k==='box'){hx=r;hy=r*.6;}else if(k==='dumpster'||k==='bench'){hx=r;hy=r*.48;}else if(k==='sign'){hx=r;hy=r*.45;}
 else if(k==='dozer'||k==='tow'){hx=r;hy=r*.7;}
 else if(k==='statue'){hx=hy=r*.8;}
 else if(k==='cone')rad=r+1;
 // A tree's trunk is solid; the canopy blocks vision, but is not a wall.
 else if(k==='tree')rad=r*.30;
 return {x:o.x,y:o.y,a,hx,hy,r:hx?Math.hypot(hx,hy):rad,visionR:k==='tree'?r:0,custom:true,object:o};
}
function svRayHit(o,x,y,dx,dy,max,vision=false){
 if(o.noCollision&&!vision)return Infinity;if(o.hx){const ca=Math.cos(o.a),sa=Math.sin(o.a),rx=x-o.x,ry=y-o.y,p=rx*ca+ry*sa,q=-rx*sa+ry*ca,u=dx*ca+dy*sa,v=-dx*sa+dy*ca;let lo=0,hi=max;
  if(iaOptNav){
   if(Math.abs(u)<1e-8){if(Math.abs(p)>o.hx)return Infinity;}else{let a=(-o.hx-p)/u,b=(o.hx-p)/u;if(a>b){const tmp=a;a=b;b=tmp;}lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return Infinity;}
   if(Math.abs(v)<1e-8){if(Math.abs(q)>o.hy)return Infinity;}else{let a=(-o.hy-q)/v,b=(o.hy-q)/v;if(a>b){const tmp=a;a=b;b=tmp;}lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return Infinity;}return lo;
  }
  for(const [s,t,h] of [[p,u,o.hx],[q,v,o.hy]]){if(Math.abs(t)<1e-8){if(Math.abs(s)>h)return Infinity;}else{let a=(-h-s)/t,b=(h-s)/t;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>hi)return Infinity;}}return lo;
 }
 const r=vision&&o.visionR||o.r,rx=o.x-x,ry=o.y-y,t=rx*dx+ry*dy,side=rx*dy-ry*dx;if(vision&&o.visionR&&Math.hypot(rx,ry)<r)return Infinity;if(t+r<0||Math.abs(side)>=r)return Infinity;const a=Math.max(0,t-Math.sqrt(r*r-side*side));return a<=max?a:Infinity;
}
function svObstacleContact(c,o){
 if(o.noCollision)return;const L=c.spec.length*.48,B=c.spec.width*.47,ca=Math.cos(c.a),sa=Math.sin(c.a),rx=c.x-o.x,ry=c.y-o.y;
 if(Math.hypot(rx,ry)>o.r+L+4)return;
 let best=null;
 if(o.hx){const cb=Math.cos(o.a),sb=Math.sin(o.a),axes=[[ca,sa],[-sa,ca],[cb,sb],[-sb,cb]];
  for(const [nx,ny] of axes){const sum=L*Math.abs(nx*ca+ny*sa)+B*Math.abs(-nx*sa+ny*ca)+o.hx*Math.abs(nx*cb+ny*sb)+o.hy*Math.abs(-nx*sb+ny*cb),p=rx*nx+ry*ny,over=sum-Math.abs(p);if(over<=0)return;if(!best||over<best.over)best={nx:nx*(p>=0?1:-1),ny:ny*(p>=0?1:-1),over};}
 }else{const x=clamp(-rx*ca-ry*sa,-L,L),y=clamp(rx*sa-ry*ca,-B,B),wx=c.x+x*ca-y*sa,wy=c.y+x*sa+y*ca,dx=wx-o.x,dy=wy-o.y,d=Math.hypot(dx,dy);if(d>=o.r)return;
  if(d>.001)best={nx:dx/d,ny:dy/d,over:o.r-d};else{const px=rx*ca+ry*sa,py=-rx*sa+ry*ca;if(L-Math.abs(px)<B-Math.abs(py))best={nx:ca*Math.sign(px||1),ny:sa*Math.sign(px||1),over:o.r+L-Math.abs(px)};else best={nx:-sa*Math.sign(py||1),ny:ca*Math.sign(py||1),over:o.r+B-Math.abs(py)};}
 }
 const {nx,ny,over}=best;if(c.id!==0){c.v33Contact=clock;c.v33Normal={x:nx,y:ny};}c.x+=nx*(over+.05);c.y+=ny*(over+.05);const dot=c.vx*nx+c.vy*ny;if(dot<0){c.vx-=dot*1.36*nx;c.vy-=dot*1.36*ny;if(dot<-30&&c.cool<=0){const p={x:c.x-nx*B,y:c.y-ny*B};damage(c,impactDamage(-dot)*.87,null,p);c.cool=.25;spark(p.x,p.y,8);}}
}
// Conservative AABB rejection for the legacy exact ray test. OBB extents
// use hx+hy (always >= the rotated bounding radius); the original distance
// prefilter and strict hit comparisons remain unchanged.
function iaRayCandidate(o,minX,maxX,minY,maxY,vision){
 const pad=(o.hx?Math.abs(o.hx)+Math.abs(o.hy):Math.abs(vision&&o.visionR||o.r))+1e-6;
 return !(o.x+pad<minX||o.x-pad>maxX||o.y+pad<minY||o.y-pad>maxY);
}
function svRayBlocked(x,y,tx,ty,vision=true){
 const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);if(d<2)return false;
 if(!iaOptCombat)return obstacles.some(o=>{if(Math.hypot(o.x-x,o.y-y)>d+o.r+(o.visionR||0))return false;return svRayHit(o,x,y,dx/d,dy/d,d-2,vision)<d-2;});
 const ux=dx/d,uy=dy/d,max=d-2,minX=Math.min(x,tx),maxX=Math.max(x,tx),minY=Math.min(y,ty),maxY=Math.max(y,ty);
 for(let i=0;i<obstacles.length;i++){const o=obstacles[i];if(!iaRayCandidate(o,minX,maxX,minY,maxY,vision)||Math.hypot(o.x-x,o.y-y)>d+o.r+(o.visionR||0))continue;if(svRayHit(o,x,y,ux,uy,max,vision)<max)return true;}return false;
}
function svLampReach(c){return (c.highBeam?315:190)*(1+clamp(c.pitch||0,-.8,.8)*.20)*(typeof sv29WeatherVision==='function'?sv29WeatherVision():1);}
function svLampOrigins(c){const d=sprungGeometry(c),arr=[-d.B*.66,d.B*.66].map(y=>{const p=d.project(d.L-1.6,y,d.belt);return {x:p[0],y:p[1],reach:svLampReach(c),width:c.highBeam?70:62};});
 if(c.spec.bodyClass==='pickup'&&!c.barDetached||['lightbar','fogBar'].includes(c.equipment?.roof?.id)){const extra=['lightbar','fogBar'].includes(c.equipment?.roof?.id),z=d.roof+2;for(const y of [-d.B*.60,0,d.B*.60]){const p=d.project(extra?d.rhi-3:d.lo-4,y,z);arr.push({x:p[0],y:p[1],reach:svLampReach(c)*(c.equipment?.roof?.id==='fogBar'&&svWeather()==='fog'?3.1:extra?1.65:1.25),width:extra?112:82,yellow:c.equipment?.roof?.id==='fogBar'});}}return arr;
}
const svLampMask=(()=>{const cv=document.createElement('canvas');cv.width=256;cv.height=128;const g=cv.getContext('2d'),im=g.createImageData(256,128),data=im.data;
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){const t=x/255,d=Math.abs(y-63.5),w=3+t*51,lat=Math.exp(-2.5*(d/w)**2),long=(1-t)**.66,core=Math.exp(-6*(d/(w+1))**2);data[(y*256+x)*4+3]=Math.round(Math.min(1,lat*long*.88+core*long*.3)*255);}g.putImageData(im,0,0);return cv;})();
function svWorldTransform(q){if(settings.cameraMode==='follow'||matchMode==='highway'){q.translate(view.w/2,view.h/2);q.rotate(view.rotation);q.scale(view.s,view.s);q.translate(-view.cx,-view.cy);}else{q.translate(view.x,view.y);q.scale(view.s,view.s);}}
function svVisionRange(c,a){
 const rel=Math.abs(angleDiff(a,c.a)),night=svNight(),factor=sv29WeatherVision(),van=c.spec.bodyClass==='van';
 const screen=c===player?sv29ScreenRay(c,a,factor):Infinity;
 if(!night)return c===player?screen:490*factor*(van?(rel>2.35?1.22:rel>.85?.73:1.04):1);
 let reach=(c.lightsOff?77*factor:rel<.68?svLampReach(c)+25*factor:rel<1.12?95*factor:67*factor)* (van&&rel>.85?.8:1);
 if(svBarOn(c)&&rel<.55)reach=Math.max(reach,svLampReach(c)*1.65);
 if(svWeather()==='fog'&&svBarItem(c)?.id==='fogBar'&&svBarOn(c)&&rel<.55)reach*=1.3;
 return Math.min(screen,reach);
}
function svVisibility(c,v){
 const dx=v.x-c.x,dy=v.y-c.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);if(d<1)return true;return sv32Sight(c,v.x,v.y);
 if(c===player&&d>sv29ScreenRay(c,a,sv29WeatherVision()))return false;
 if(d>svVisionRange(c,a)&&!(svNight()&&!v.lightsOff&&d<320*sv29WeatherVision()&&Math.abs(angleDiff(Math.atan2(-dy,-dx),v.a))<.52))return false;
 return !svRayBlocked(c.x,c.y,v.x,v.y);
}
function svCanSee(c,v){if(v33EntryProtected(v,c))return false;
 if(sv25Hidden(v)&&Math.hypot(v.x-c.x,v.y-c.y)>70)return false;if(c.zone?.fort&&!svNight()&&svWeather()!=='fog'&&customRun.map.objects.some(o=>o.type==='watchtower'&&Math.hypot(o.x-v.x,o.y-v.y)<620&&!svRayBlocked(o.x,o.y,v.x,v.y)))return true;const dx=v.x-c.x,dy=v.y-c.y,d=Math.hypot(dx,dy),speed=Math.hypot(v.vx,v.vy),unoccluded=(40+Math.min(145,speed*.28+(v.throttle||0)*65)+(v.sv32ShotUntil>clock?160:0))*sv32Noise(v),sound=iaOptCombat&&unoccluded>=0&&d>unoccluded?unoccluded:unoccluded*sv32SoundFactor(c.x,c.y,v.x,v.y);
 if(d<=sound&&!svRayBlocked(c.x,c.y,v.x,v.y,false))return true;
 if(d<=sound*.50)return true;
 if(d<=SV_LASER_NOTICE_RANGE&&svLaserNotice(c,v))return true;
 const angle=Math.atan2(dy,dx);if(!svNight()&&d>105&&Math.abs(angleDiff(angle,c.a))>1.9)return false;
 return svVisibility(c,v)||sv32SeesLight(c,v);
}
function svVisibleCars(nightTags=null){
 if(!customRun?.survival)return cars;
 const seen=customRun.seenCars??=new Map(),visible=[];
 for(const c of cars){
  let canSee;
  if(nightTags){
   // Same line and light checks as svVisibility; reuse the LOS result for HP.
   const close=c===player||Math.hypot(c.x-player.x,c.y-player.y)<1,los=close||sv32Sight(player,c.x,c.y,false);
   if(los)nightTags.push(c);
   canSee=close||los&&sv32LightAt(c.x,c.y,player);
  }else canSee=c===player||svVisibility(player,c);
  if(canSee){visible.push(c);if(c!==player)seen.set(c.id,{x:c.x,y:c.y,a:c.a,spec:c.spec,time:clock});}
 }
 return visible;
}
function svGhosts(g,visible){const seen=customRun?.seenCars;if(!seen)return;for(const [id,p] of seen){if(visible.some(c=>c.id===id)||clock-p.time>1){if(clock-p.time>1)seen.delete(id);continue;}g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=.5*(1-(clock-p.time));g.strokeStyle='#aac1c8';g.lineWidth=2;g.setLineDash([4,4]);g.strokeRect(-p.spec.length/2,-p.spec.width/2,p.spec.length,p.spec.width);g.restore();}}
function svReveal(){
 const r=customRun,m=r.map;if(m.builtin||!view.w||!view.h)return;
 const d=mapDims(m),p=player,span=Math.hypot(view.w,view.h)/view.s,rad=Math.ceil(span/MAP_CELL),cx=Math.floor(p.x/MAP_CELL),cy=Math.floor(p.y/MAP_CELL);
 r.discovered??={};const set=r.discovered[r.id]??(r.discovered[r.id]=new Set());
 const near=obstacles.filter(o=>Math.hypot(o.x-p.x,o.y-p.y)<span+o.r+(o.visionR||0));
 const basis=iaOptDiscovery?sv29ScreenRayBasis(p):null,vision=basis?sv29WeatherVision():null;
 v34BeginPass();try{
 for(let y=Math.max(0,cy-rad);y<=Math.min(d.rows-1,cy+rad);y++)for(let x=Math.max(0,cx-rad);x<=Math.min(d.cols-1,cx+rad);x++){
  const idx=y*d.cols+x;if(set.has(idx))continue;
  const tx=(x+.5)*MAP_CELL,ty=(y+.5)*MAP_CELL,dx=tx-p.x,dy=ty-p.y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  if(len<2||len<=(basis?sv29ScreenRayFrom(basis,a,vision):sv29ScreenRay(p,a,sv29WeatherVision()))&&sv32LightAt(tx,ty,p)&&v34Clear(p.x,p.y,tx,ty,p))set.add(idx);
 }
 // A building's visible facade is enough to put its footprint on the explored map, never the terrain behind it.
 for(const o of r.map.objects){const idx=Math.floor(o.y/MAP_CELL)*d.cols+Math.floor(o.x/MAP_CELL);
  // A known tile cannot be discovered twice. Preserve the lazy light snapshot
  // initialization during the world tick, which is observable by later AI.
  if(basis&&set.has(idx)&&(v33Darkness()<.03||sv32LightCache.stamp===clock&&sv32LightCache.map===r.id))continue;
  const dx=o.x-p.x,dy=o.y-p.y,len=Math.hypot(dx,dy),a=Math.atan2(dy,dx),front=Math.max(0,len-(MAP_OBJECTS[o.type]?.[1]||0)*.60);
  if(len>0&&len<=(basis?sv29ScreenRayFrom(basis,a,vision):sv29ScreenRay(p,a,sv29WeatherVision()))&&sv32LightAt(o.x-(dx/len)*(len-front),o.y-(dy/len)*(len-front),p)&&!near.some(b=>b.object!==o&&svRayHit(b,p.x,p.y,dx/len,dy/len,Math.max(0,front-3),true)<front-3))set.add(idx);
 }
 set.add(cy*d.cols+cx);
 }finally{v34EndPass();}
}
function svVisionPolygon(q,c,rangeFn){
 const now=performance.now(),key=[svNight(),svWeather(),customRun.id,Math.round(view.s*100),view.w,view.h,Math.round(view.rotation*25),Math.round(view.cx/12),Math.round(view.cy/12),Math.round(c.x/10),Math.round(c.y/10),Math.round(c.a*20)].join('|');let cached=c.sv29VisionCache;if(cached?.key===key&&now-cached.time<160){q.beginPath();cached.points.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();return;}
 const N=180,span=Math.hypot(view.w,view.h)/view.s,near=obstacles.filter(o=>Math.hypot(o.x-c.x,o.y-c.y)<Math.max(700,span)+o.r+(o.visionR||0)),points=[];
 for(let i=0;i<N;i++){const a=i*TAU/N,dx=Math.cos(a),dy=Math.sin(a);let r=rangeFn(a);for(const o of near)r=Math.min(r,svRayHit(o,c.x,c.y,dx,dy,r,true));points.push([c.x+dx*r,c.y+dy*r]);}
 c.sv29VisionCache={key,time:now,points};q.beginPath();points.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();
}
const svRainDrops=Array.from({length:950},()=>({x:iaVfxRand(),y:iaVfxRand(),v:.65+iaVfxRand()*.9,len:5+iaVfxRand()*12,a:.06+iaVfxRand()*.16,phase:iaVfxRand()}));
function svEnvironmentRender(g,now){v33Atmosphere(g,now);}

function svFrameMove(c,from,to,item,old){
 if(!item||!svAccept(to,item)){svMessage('Слот для рамки не подходит');return false;}
 if(to.slot==='trunkFrame'){
  if(svExteriorTrunk(c)){svMessage('В этом кузове оружие крепится на крышке багажника');return false;}
  if(old){svMessage('Рамка уже установлена');return false;}
  const free=c.cargo.map((v,i)=>i<svBaseCargo(c)&&(!v||from.kind==='cargo'&&from.index===i)?i:-1).filter(i=>i>=0);
  if(free.length<2){svMessage('Нужно две свободные ячейки багажника');return false;}
  if(from.kind!=='catalog')svSet(from,null,c);c.equipment.trunkFrame=item;for(const i of free.slice(0,2))c.cargo[i]=survItem('trunkReserved');return true;
 }
 if(from.slot==='trunkFrame'){
  if(c.equipment.trunkWeapon){svMessage('Сначала сними оружие из багажника');return false;}
  if(old&&old.id!=='trunkReserved'){svMessage('Выбери пустую ячейку');return false;}
  c.equipment.trunkFrame=null;for(let i=0;i<c.cargo.length;i++)if(c.cargo[i]?.id==='trunkReserved')c.cargo[i]=null;svSet(to,item,c);return true;
 }
 if(old){svMessage('Выбери пустую ячейку');return false;}if(from.kind!=='catalog')svSet(from,null,c);svSet(to,item,c);return true;
}
function svTrunkImpact(c){if(iaGameRand()>=.30)return;const items=[c.equipment.trunkFrame,c.equipment.trunkWeapon].filter(Boolean);c.equipment.trunkFrame=c.equipment.trunkWeapon=null;for(let i=0;i<c.cargo.length;i++)if(c.cargo[i]?.id==='trunkReserved')c.cargo[i]=null;delete c.weaponState.trunkWeapon;const recover=iaGameRand()>=.60,x=c.x-Math.cos(c.a)*(c.spec.length*.5+15),y=c.y-Math.sin(c.a)*(c.spec.length*.5+15);if(recover)survLoot.push({x,y,items,cash:0});looseParts.push({x,y,a:c.a,vx:c.vx*.2,vy:c.vy*.2,spin:2,w:19,h:15,color:'#59616a',kind:'armor'});if(c===player)notify(recover?'РАМКА ВЫПАЛА · МОЖНО ПОДОБРАТЬ':'РАМКА РАЗРУШЕНА');}
const svLightControls=document.createElement('div');svLightControls.id='svLightControls';svLightControls.hidden=true;
const svHeadlampIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5c5 0 9 3 9 7s-4 7-9 7h-2V5z"/><path d="M2 7h6M2 12h6M2 17h6"/></svg>';
svLightControls.innerHTML='<div class="sv-light-row"><button id="svLights" aria-label="Вкл/выкл фары" title="Фары (L)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v9M6 5a9 9 0 1 0 12 0"/></svg></button><button id="svBeam" aria-label="Ближний / дальний" title="Ближний / дальний (H)">'+svHeadlampIcon+'</button></div><button id="svLightMore" aria-label="Дополнительный свет" aria-expanded="false" title="Дополнительный свет">•••</button><div id="svLightMenu" hidden><button id="svBarLight" aria-label="Люстра" hidden>Люстра</button><button id="svSearchLight" aria-label="Фары-искатели" hidden>Искатели</button></div>';document.body.appendChild(svLightControls);
function svToggleLights(){if(player?.alive){if(customRun?.survival&&svHasBar(player)&&player.svBarEnabled==null)player.svBarEnabled=svBarOn(player);player.lightsOff=!player.lightsOff;sv32LightCache.stamp=-1;}}
function svToggleBeam(){if(player?.alive){player.highBeam=!player.highBeam;sv32LightCache.stamp=-1;}}
function svToggleBar(){if(customRun?.survival&&player?.alive&&svHasBar(player)){player.svBarEnabled=!svBarOn(player);sv32LightCache.stamp=-1;}}
function svToggleSearch(){if(customRun?.survival&&player?.alive&&svHasSearchlight(player)){player.svSearchEnabled=!svSearchOn(player);sv32LightCache.stamp=-1;}}
$('svLights').onclick=svToggleLights;$('svBeam').onclick=svToggleBeam;$('svBarLight').onclick=svToggleBar;$('svSearchLight').onclick=svToggleSearch;
$('svLightMore').onclick=()=>{const menu=$('svLightMenu');menu.hidden=!menu.hidden;$('svLightMore').setAttribute('aria-expanded',String(!menu.hidden));};
addEventListener('keydown',e=>{if(state!=='playing'||e.repeat)return;if(e.code==='KeyL')svToggleLights();if(e.code==='KeyH')svToggleBeam();else if(e.code==='KeyJ')svToggleBar();else if(e.code==='KeyK')svToggleSearch();});
let iaLightHudAt=0,iaLightHudW=0,iaLightHudH=0;
function svLightHUD(){
 const active=state==='playing';svLightControls.hidden=!active;const menu=$('svLightMenu'),more=$('svLightMore');
 if(!active){iaLightHudAt=0;menu.hidden=true;more.setAttribute('aria-expanded','false');return;}
 const lights=$('svLights'),beam=$('svBeam'),bar=$('svBarLight'),seek=$('svSearchLight'),hasBar=!!customRun?.survival&&svHasBar(player),hasSeek=!!customRun?.survival&&svHasSearchlight(player);
 lights.classList.toggle('on',!player.lightsOff);lights.title=player.lightsOff?'Фары выключены (L)':'Фары включены (L)';lights.setAttribute('aria-pressed',String(!player.lightsOff));
 beam.classList.toggle('on',!!player.highBeam);beam.classList.toggle('high',!!player.highBeam);beam.title=player.highBeam?'Дальний (H)':'Ближний (H)';beam.setAttribute('aria-pressed',String(!!player.highBeam));
 bar.hidden=!hasBar;seek.hidden=!hasSeek;more.disabled=!hasBar&&!hasSeek;if(more.disabled){menu.hidden=true;more.setAttribute('aria-expanded','false');}
 if(hasBar){iaHudText(bar,'Люстра '+(svBarOn(player)?'ON':'OFF'));bar.classList.toggle('on',svBarOn(player));}
 if(hasSeek){iaHudText(seek,'Искатели '+(svSearchOn(player)?'ON':'OFF'));seek.classList.toggle('on',svSearchOn(player));}
 more.classList.toggle('on',hasBar&&svBarOn(player)||hasSeek&&svSearchOn(player));
 const now=performance.now();if(settings.hudLayout?.[layoutOrientation()]?.svLightControls||now<iaLightHudAt&&view.w===iaLightHudW&&view.h===iaLightHudH)return;iaLightHudAt=now+160;iaLightHudW=view.w;iaLightHudH=view.h;
 const t=$('tachometer').getBoundingClientRect(),score=$('scoreBar').getBoundingClientRect(),b=svBar.getBoundingClientRect();let x=t.right+5,y=t.bottom+24;
 if(window.innerWidth<window.innerHeight||x+76>score.left&&y<score.bottom){x=t.left;y=t.bottom+25+(settings.showCassette===false?0:56);}
 else if(!svBar.hidden&&x<b.right&&x+76>b.left&&y<b.bottom)y=b.bottom+4;
 iaHudStyle(svLightControls,'left',Math.max(3,Math.min(x,view.w-76))+'px');iaHudStyle(svLightControls,'top',Math.max(3,y)+'px');
}
function svAddHighwayTunnel(m,depth){if(m.highwayRoute||m.id===SURV_RANGE||m.objects.some(o=>o.target?.startsWith('sv-highway-'))||iaGameRand()>=.30)return;const d=mapDims(m);
 const x=d.w*.38,y=d.h*.055;for(let yy=0;yy<Math.min(d.rows,Math.ceil(d.h*.24/MAP_CELL));yy++)for(let xx=0;xx<d.cols;xx++)if(Math.abs((xx+.5)*MAP_CELL-x)<68)m.cells[yy*d.cols+xx]='asphalt';
 m.objects=m.objects.filter(o=>!(Math.abs(o.x-x)<72&&o.y<d.h*.24&&['barrier','tree','wreck'].includes(o.type)));m.objects.push({id:m.id+'-highway',type:'tunnel',x,y,rot:90,name:'Шоссе',role:'none',target:'sv-highway-'+depth});
}
function svGenerateHighway(id,from){const depth=Number(id.split('-').at(-1))||2,m=blankMap('Битва на шоссе',7,17),d=mapDims(m);m.id=id;m.procedural=true;m.highwayRoute=true;m.zones=[];m.roads=[];const bend=svRand(-1,1)*155,phase=svRand(0,TAU),center=y=>d.w*.5+bend*Math.sin(y/d.h*TAU*.8+phase);m.highwayCenter={bend,phase};
 for(let yy=0;yy<d.rows;yy++)for(let xx=0;xx<d.cols;xx++){const y=(yy+.5)*MAP_CELL,x=(xx+.5)*MAP_CELL,diff=Math.abs(x-center(y));m.cells[yy*d.cols+xx]=diff<190?'asphalt':diff<245?'gravel':'grass';}
 function obj(type,x,y,rot=0,target='',name=''){m.objects.push({id:id+'-o'+m.objects.length,type,x,y,rot,target,name,role:'none'});}
 const sy=d.h-110,ey=110;m.spawn={x:center(sy),y:sy-100};obj('tunnel',center(sy),sy,270,from,'Назад');obj('tunnel',center(ey),ey,90,'sv-gen-'+(depth+1),'Следующая территория');
 for(let y=250;y<d.h-250;y+=68){for(const side of [-1,1]){if(iaGameRand()<.13)continue;const dy=center(y+10)-center(y-10),ang=(Math.PI/2-Math.atan2(dy,20))*180/Math.PI;obj('barrier',center(y)+side*247,y,ang);}}
 for(let y=350;y<d.h-300;y+=svInt(280,510)){const s=iaGameRand()<.5?-1:1;obj(svPick(['wreck','truckBox','caboverTank','cone']),center(y)+s*svRand(165,200),y,90);}
 const flee=iaGameRand()<.5,y=flee?sy-400:sy-30,home={x:center(y),y};m.encounter={flee,pair:svPick([['coupe','180sx'],['van','sedan'],['pickup','coupe'],['suv','206']])};
 m.zones.push({id:'highway-pair',faction:'highway',x:home.x-145,y:home.y-60,w:290,h:120,count:2,strength:1,vision:850,home});return id.includes('tanker')?v34TankerInit(m,id,from):v34HighwayInit(m,id,from);
}
function svHighwayCenter(m,y){if(m.v34Highway)return v34HighwayCenter(m,y);const d=mapDims(m),p=m.highwayCenter;return d.w*.5+p.bend*Math.sin(y/d.h*TAU*.8+p.phase);}
function svHighwayAI(c,dt){
 const p=player,m=customRun.map,dir=-1,dist=Math.hypot(c.x-p.x,c.y-p.y);c.alert=true;c.lightsOff=false;c.factionTarget=p;
 if(c.encounterFlee&&m.v34Highway){const y=Math.max(M+110,c.y-300),gap=player.y-c.y;return v33NavSteer(c,svHighwayCenter(m,y)+(c.id%2?65:-65),y,dt,{speed:gap>1050?100:gap>650?170:245,avoidCars:true,stop:c.y<M+180});}if(c.encounterFlee){const y=Math.max(M+95,c.y-350);if(c.y<M+165){return botSteer(c,svHighwayCenter(m,c.y)+((c.id%2)*2-1)*100,Math.min(H-M-60,c.y+240),dt,{speed:190,avoidCars:true});}return botSteer(c,svHighwayCenter(m,y)+(c.id%2?65:-65),y,dt,{speed:255,avoidCars:true});}
 const y=p.y+Math.min(150,dist*.3),x=p.x+(c.id%2?35:-35);return botSteer(c,clamp(x,M+55,W-M-55),clamp(y,M+65,H-M-65),dt,{speed:245,avoidCars:dist>180});
}
function svEquipHighway(c,z){const e=customRun.map.encounter;c.faction='highway';c.alert=true;c.encounterFlee=!!e.flee;c.encounterDamage=e.flee?1:.5;c.unit=10+c.id;c.a=-Math.PI/2;c.equipment.left=e.flee?null:survItem('rifle');c.equipment.window=survItem(svPick(['pistol','sawn']));c.equipment.right=null;c.cargo.fill(null);c.cargo[0]=survItem(survDef(c.equipment.window).ammo);if(c.cargo.length>1)c.cargo[1]=survItem(e.flee?svPick(['zbsBat','ponyEngine','heaven','goodBat','rail','sight3']):'rifleAmmo');if(e.flee&&c.cargo.length>2)c.cargo[2]=survItem(svPick(['strongBat','rocket','rpmEngine','bottomless']));c.cash=e.flee?svInt(40,85):svInt(8,20);survApplySpec(c);}
function svLogClear(r){if(!r?.id||r.id===SURV_RANGE||r.map?.highwayRoute||r.visitedClears?.has(r.id))return;r.visitedClears??=new Set();r.visitedClears.add(r.id);const defeated=['law','snp','scav'].filter(f=>cars.some(c=>c.faction===f)&&cars.filter(c=>c.faction===f).every(c=>!c.alive));r.lastClears??=[];r.lastClears.push(defeated);r.lastClears=r.lastClears.slice(-2);}
function svMaybeAmbush(m){const r=customRun;if(!r||m.highwayRoute||m.id===SURV_RANGE||r.lastClears?.length!==2)return m;const f=r.lastClears[0].find(v=>r.lastClears[1].includes(v));if(!f||iaGameRand()>=.55)return m;const d=mapDims(m),entry=m.objects.find(o=>o.type==='tunnel'&&o.target===r.id),p=entry||m.spawn||{x:d.w*.18,y:d.h*.5};let q=null;for(let i=0;i<120&&!q;i++){const a=iaGameRand()*TAU,dist=50*SV32_M+200+iaGameRand()*500,x=clamp(p.x+Math.cos(a)*dist,150,d.w-150),y=clamp(p.y+Math.sin(a)*dist,150,d.h-150);if(Math.hypot(x-p.x,y-p.y)<50*SV32_M+150||m.objects.some(o=>o.type==='tunnel'&&Math.hypot(x-o.x,y-o.y)<50*SV32_M+150)||m.objects.some(o=>Math.hypot(x-o.x,y-o.y)<(MAP_OBJECTS[o.type]?.[1]||20)+120))continue;q={x,y};}if(!q)return m;const existing=m.zones.find(z=>z.faction===f&&z.count>=1);if(existing){Object.assign(existing,{x:q.x-125,y:q.y-125,w:250,h:250,home:q,ambush:true});}else{const largest=m.zones.filter(z=>z.faction).sort((a,b)=>b.count-a.count)[0];if(largest&&largest.count>0){const n=Math.min(3,largest.count);largest.count-=n;m.zones.push({id:'ambush-'+f,faction:f,x:q.x-125,y:q.y-125,w:250,h:250,count:n,strength:1.15,vision:550,home:q,ambush:true});m.zones=m.zones.filter(z=>z.count>0);}}return m;}
