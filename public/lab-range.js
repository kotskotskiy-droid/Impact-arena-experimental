'use strict';
// Local-only driving laboratory. It is not registered in ARENAS, userMaps,
// survival progression, matchmaking or saved equipment.
const IA_LAB_IDS=['ia-lab-asphalt','ia-lab-ice'];
const IA_LAB_VEHICLES={car:'Выбранная машина',box:'Фура · полуприцеп',tank:'Фура · цистерна'};
const IA_LAB_HOURS=[['auto','Автоматически'],['5','05:00 · Предрассвет'],['6','06:00 · Рассвет'],['9','09:00 · Утро'],['12','12:00 · Полдень'],['16','16:00 · День'],['19.25','19:15 · Закат'],['20.5','20:30 · Сумерки'],['0','00:00 · Ночь']];
function iaLabIsId(id){return IA_LAB_IDS.includes(id);}
function iaLabMapRecord(id){
 if(!iaLabIsId(id))return null;
 const ice=id===IA_LAB_IDS[1],m={id,name:ice?'Ледовый полигон':'Полигон свободной езды',sw:9,sh:7,cells:Array(9*7*25).fill(ice?'ice':'grass'),mode:'free',physics:'normal',objects:[],zones:[],iaLab:true};
 const {cols,rows,w,h}=mapDims(m);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  // Continuous asphalt loop, broad manoeuvre court and a long acceleration strip.
  const loop=(x>=4&&x<=40&&((y>=4&&y<=7)||(y>=27&&y<=30)))||(y>=4&&y<=30&&((x>=4&&x<=7)||(x>=37&&x<=40)));
  const court=x>=10&&x<=23&&y>=12&&y<=22,strip=x>=7&&x<=37&&y>=16&&y<=18;
  if(loop||court||strip)m.cells[y*cols+x]='asphalt';
 }
 m.spawn={x:Math.round(w*.22),y:Math.round(5.5*MAP_CELL)};
 const obj=(type,x,y)=>m.objects.push({id:id+'-'+m.objects.length,type,x,y,rot:0,role:'none',name:'',target:''});
 for(const [x,y] of [[13,14],[17,20],[21,14],[29,10],[34,24]])obj('column',(x+.5)*MAP_CELL,(y+.5)*MAP_CELL);
 for(const [x,y] of [[10,11],[23,11],[23,23],[10,23],[3,16],[41,16]])obj('streetlamp',(x+.5)*MAP_CELL,(y+.5)*MAP_CELL);
 obj('repair',w*.50,h*.82);obj('repair',w*.85,h*.16);
 return m;
}
MAP_SURFACES.ice=['Лёд','#96b9c8'];
function iaLabPaintIce(g,x,y){
 const a=(Math.sin(x*.031+y*.057)+Math.cos(x*.019-y*.041))*.5;
 g.fillStyle='rgb('+Math.round(145+a*8)+','+Math.round(181+a*7)+','+Math.round(196+a*7)+')';g.fillRect(x,y,MAP_CELL+.2,MAP_CELL+.2);
 // Frost lines and shallow cracks, deliberately subtle and not a checkerboard.
 const n=((x/64*29+y/64*13)%17+17)%17;
 g.strokeStyle=n<5?'#dceff345':'#709caa25';g.lineWidth=n<5?1.1:.65;
 g.beginPath();g.moveTo(x+3,y+12+n*2);g.lineTo(x+28,y+7+n*2);g.lineTo(x+63,y+11+n*2);g.stroke();
 if(n<3){g.strokeStyle='#e8f4f450';g.beginPath();g.moveTo(x+36,y);g.lineTo(x+27,y+27);g.lineTo(x+40,y+54);g.stroke();}
}
function iaLabPaintMarks(g,m){
 g.save();g.strokeStyle='#e2e4d39c';g.lineWidth=2;g.setLineDash([22,20]);
 g.beginPath();g.rect(6*64,6*64,33*64,23*64);g.stroke();
 g.beginPath();g.moveTo(8*64,17.5*64);g.lineTo(37*64,17.5*64);g.stroke();g.setLineDash([]);
 g.strokeStyle='#e0e7df80';g.strokeRect(10*64+7,12*64+7,14*64-14,11*64-14);
 for(let i=0;i<5;i++){g.beginPath();g.moveTo((11+i*2.4)*64,21*64);g.lineTo((11+i*2.4)*64,22.5*64);g.stroke();}
 g.fillStyle='#e3e9e0aa';g.font='bold 25px system-ui';g.textAlign='center';g.fillText('МАНЁВРЫ / ПАРКОВКА',17*64,13*64);g.fillText('РАЗГОН / ТОРМОЖЕНИЕ',30*64,16.7*64);
 g.restore();
}
function iaLabSurface(c){
 const m=customRun.map,{cols,rows}=mapDims(m),x=clamp(Math.floor(c.x/MAP_CELL),0,cols-1),y=clamp(Math.floor(c.y/MAP_CELL),0,rows-1),s=m.cells[y*cols+x];
 c.sv710Surface=s;
 // Playable ice: both axes have a small force budget, not merely a slippery texture.
 if(s==='ice')return .13;
 const w=svWeather();return (s==='grass'?.72:1)*(['rain','storm'].includes(w)?.72:['snow','blizzard'].includes(w)?.53:1);
}
function iaLabTruck(base,kind){
 const box=kind==='box',cabType=box?'hood':'cabover',length=box?132:106,trailLen=box?265:245;
 const p=makeCar(0,base.x,base.y,base.a,'f250');p.color=settings.color;
 p.spec={...p.spec,model:box?'Фура · полуприцеп':'Фура · цистерна',length,width:50,mass:3.5,armor:VEHICLES.f250.armor,engine:'truck',drive:'RWD',speed:300,boost:300,accel:550,turn:VEHICLES.f250.turn*.65};
 Object.assign(p,{truck:true,truckPlayer:true,traffic:false,cabType,trailerType:box?'box':'tank',maxHp:105,hp:105,spawnShield:0,stats:base.stats,boost:0,redline:4800,rpm:770});
 const d=length*.5+3+trailLen*.5,v=makeCar(-1,p.x-Math.cos(p.a)*d,p.y-Math.sin(p.a)*d,p.a,'f250');
 v.spec={...v.spec,length:trailLen,width:51,mass:15,armor:1.6};Object.assign(v,{truckTrailer:true,traffic:true,color:box?'#d7d4c9':'#b5bec4',hp:105,maxHp:105,spawnShield:0});
 p.trailer=v;return p;
}
function iaLabTrailerStep(p,dt,oldPose){
 if(!p.trailer)return;
 const v=p.trailer,limit=111/SPEED_KMH,speed=Math.hypot(p.vx,p.vy);
 if(speed>limit){p.vx*=limit/speed;p.vy*=limit/speed;}
 updateHighwayTrailer(p,dt);
 const x=v.x,y=v.y,hp=v.hp,vx=v.vx,vy=v.vy;contactWall(v);resolveObstacleCollisions(v);
 // Corrections from the trailer act on its tractor, without stretching the pin.
 if(Math.hypot(v.x-x,v.y-y)>.001){
  p.x+=v.x-x;p.y+=v.y-y;contactWall(p);resolveObstacleCollisions(p);
  const hx=p.x-Math.cos(p.a)*(p.spec.length*.5+3),hy=p.y-Math.sin(p.a)*(p.spec.length*.5+3);
  v.x=hx-Math.cos(v.a)*v.spec.length*.5;v.y=hy-Math.sin(v.a)*v.spec.length*.5;v.hitchX=hx;v.hitchY=hy;
  // If the correction would push the tractor or trailer outside the course,
  // cancel this step, preserving the last legal coupled pose.
  const dx=Math.abs(Math.cos(v.a))*v.spec.length*.5+Math.abs(Math.sin(v.a))*v.spec.width*.5,dy=Math.abs(Math.sin(v.a))*v.spec.length*.5+Math.abs(Math.cos(v.a))*v.spec.width*.5;
  if(v.x<M+dx-.01||v.x>W-M-dx+.01||v.y<M+dy-.01||v.y>H-M-dy+.01){Object.assign(p,{x:oldPose.x,y:oldPose.y,a:oldPose.a});Object.assign(v,{x:oldPose.tx,y:oldPose.ty,a:oldPose.ta,hitchX:oldPose.hx,hitchY:oldPose.hy});}
  p.vx=(p.vx+(v.vx-vx)*.35)*.35;p.vy=(p.vy+(v.vy-vy)*.35)*.35;p.yawRate*=.45;
 }
 if(v.hp<hp){damage(p,(hp-v.hp)*.65,null,{x:v.x,y:v.y});v.hp=105;v.alive=true;}
}
function iaLabOldPose(p){const v=p.trailer;return v?{x:p.x,y:p.y,a:p.a,tx:v.x,ty:v.y,ta:v.a,hx:v.hitchX,hy:v.hitchY}:null;}
function iaLabTimeApply(r){const val=settings.iaStartHour;if(val!=null&&val!=='auto'&&Number.isFinite(Number(val))){r.hour=clamp(Number(val),0,23.99);r.svNightNumber=svNightNumberInitial(r.hour);} }
function iaLabInit(r){r.weather='clear';r.weatherTimer=115;r.nextWeather='clear';r.svNightNumber=svNightNumberInitial(r.hour);r.sv29Wind={a:Math.PI*.25,strength:.5,timer:20};r.v33WeatherWeights={[svWeather()]:1};}
function iaLabWeatherTick(r,dt){
 r.weatherTimer-=dt;if(settings.survWeather==='auto'&&r.weatherTimer<=0){r.weather=sv25NextWeather(r);r.weatherTimer=120;}
 const w=svWeather();r.v33WeatherWeights={[w]:1};r.thunder=Math.max(0,(r.thunder||0)-dt);if(w==='storm'&&iaVfxRand()<dt*.045)r.thunder=.23;sv79SnowTick(r,dt);
}
function iaLabNightMask(q,g,scale,dark,flash){
 if(dark<=.01)return;
 q.clearRect(0,0,view.w,view.h);q.fillStyle='rgba(5,12,22,'+Math.max(0,dark*.85-flash*.7)+')';q.fillRect(0,0,view.w,view.h);
 q.save();svWorldTransform(q);q.globalCompositeOperation='destination-out';
 for(const l of sv32Emitters(player)){
  q.save();q.translate(l.x,l.y);q.rotate(l.a);const w=Math.tan(l.arc)*l.r*2;q.globalAlpha=l.alpha;q.drawImage(sv32BeamTexture(l.arc,'#000000',l.profile),0,-w/2,l.r,w);q.restore();
 }
 // A low ambient pool reveals both linked units, including while backing up.
 for(const p of [player,player.trailer].filter(Boolean)){q.save();q.translate(p.x,p.y);q.rotate(p.a);q.scale(1,Math.max(.19,p.spec.width/p.spec.length));sv32Pool(q,0,0,p.spec.length*.67,.88);q.restore();}
 q.restore();g.drawImage(svDarkCanvas,0,0,view.w,view.h);
}
// Start via an explicit local-only launcher; selections do not replace the garage car.
function iaLabLaunch(){
 if(state!=='menu'||!['play','garage'].includes(menuScreen)||onlineSession||coopActive())return;
 settings.iaLabVehicle=$('iaLabVehicle').value;settings.iaLabSurface=$('iaLabSurface').value;persistSettings();
 startCustomTest(IA_LAB_IDS[settings.iaLabSurface==='ice'?1:0],false,false);
}
$('iaLabVehicle').value=IA_LAB_VEHICLES[settings.iaLabVehicle]?settings.iaLabVehicle:'car';
$('iaLabSurface').value=settings.iaLabSurface==='ice'?'ice':'asphalt';
$('iaLabStart').onclick=iaLabLaunch;
const iaTime=$('iaStartHour');
for(const [v,n] of IA_LAB_HOURS){const o=document.createElement('option');o.value=v;o.textContent=n;iaTime.append(o);}
iaTime.value=IA_LAB_HOURS.some(([v])=>v===String(settings.iaStartHour))?String(settings.iaStartHour):'auto';
iaTime.onchange=()=>{settings.iaStartHour=iaTime.value;if(iaTime.value!=='auto'){settings.survNight=false;$('survNight').checked=false;}persistSettings();const r=customRun;if(r&&(r.iaLab||r.survival)&&!coopActive()&&!r.map?.sv717Grave){iaLabTimeApply(r);sv32LightCache.stamp=-1;updateHUD();}};
const iaWeatherChange=$('survWeather').onchange;
$('survWeather').onchange=e=>{iaWeatherChange?.call($('survWeather'),e);const r=customRun;if(r&&(r.iaLab||r.survival)&&!coopActive()&&!r.map?.sv717Grave){r.svRangeWeather=null;r.v33WeatherWeights={[svWeather()]:1};sv79SnowTick(r,0);sv32LightCache.stamp=-1;}};

function iaLabCamera(p,desired,snap,dt){
 const v=p.trailer,rot=settings.cameraMode==='follow'?-p.a-Math.PI/2:0,co=Math.cos(rot),si=Math.sin(rot);
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const b of [p,v])for(const x of [-b.spec.length/2,b.spec.length/2])for(const y of [-b.spec.width/2,b.spec.width/2]){
  const wx=b.x+Math.cos(b.a)*x-Math.sin(b.a)*y,wy=b.y+Math.sin(b.a)*x+Math.cos(b.a)*y,rx=wx*co-wy*si,ry=wx*si+wy*co;
  minX=Math.min(minX,rx);maxX=Math.max(maxX,rx);minY=Math.min(minY,ry);maxY=Math.max(maxY,ry);
 }
 const fit=Math.min(view.w*.81/Math.max(1,maxX-minX),view.h*.76/Math.max(1,maxY-minY)),s=Math.min(desired,fit);
 view.s=snap?s:Math.min(fit,lerp(view.s,s,1-Math.exp(-dt*9)));view.rotation=rot;
 const mx=(minX+maxX)/2,my=(minY+maxY)/2,offset=view.h*(settings.cameraYOffset||0)/100/view.s;
 view.cx=mx*co+my*si-Math.sin(rot)*offset;view.cy=-mx*si+my*co-Math.cos(rot)*offset;
 view.x=view.w/2-view.cx*view.s;view.y=view.h/2-view.cy*view.s;
}
