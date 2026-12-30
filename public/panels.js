'use strict';
let looseParts=[];
function freshPanels(){return {hood:0,rear:0,left:0,right:0};}
function detachable(c,kind){
 const L=c.spec.length/2,B=c.spec.width/2,front=kind==='hood',x=(front?1:-1)*L*.83,fx=Math.cos(c.a),fy=Math.sin(c.a);
 looseParts.push({x:c.x+fx*x,y:c.y+fy*x,a:c.a,vx:c.vx*.32+fx*(front?28:-32),vy:c.vy*.32+fy*(front?28:-32),spin:(iaVfxRand()-.5)*5,w:front?L*.55:c.spec.bodyClass==='pickup'?5:L*.36,h:B*1.48,color:c.color});
 if(looseParts.length>48)looseParts.shift();
}
function panelImpact(c,n,point){
 if(n<2.1)return;
 const face=impactFace(c,point),p=c.panels||(c.panels=freshPanels()),key=face==='front'?'hood':face==='rear'?'rear':face;
 let old=p[key]||0;p[key]=Math.min(6,old+1);if(typeof iaPanelImpact!=='function'||!iaPanelImpact(c,n,point,face,p))registerDoorImpact(c,point,face);
 if(key==='hood'){if(typeof iaPanelModel==='function'&&iaPanelModel(c.spec)){if(!p.hoodDetached&&p.hood>=5&&c.hp<=15){p.hoodDetached=true;detachable(c,key);}}else if(old<5&&p[key]>=5)detachable(c,key);}
 if(key==='rear'&&old<2&&p[key]>=2&&c.equipment?.trunkFrame&&typeof svTrunkImpact==='function')svTrunkImpact(c);if(key==='rear'&&old<3&&p[key]>=3)detachable(c,key);if(key==='rear'&&old<2&&p[key]>=2&&c.spec.shape==='econoline')dropCrate(c);
}
function moveParts(dt){for(let p of looseParts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.spin*dt;p.vx*=Math.exp(-4*dt);p.vy*=Math.exp(-4*dt);p.spin*=Math.exp(-3*dt);p.x=clamp(p.x,M+7,W-M-7);p.y=clamp(p.y,M+7,H-M-7);}}
function panelPoly(g,points,fill,stroke='#111b21',width=.8){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
function bentPanel(g,w,h,color){let grad=g.createLinearGradient(0,-h/2,0,h/2);grad.addColorStop(0,tint(color,'white',.25));grad.addColorStop(.44,color);grad.addColorStop(1,tint(color,'black',.45));panelPoly(g,[[-w/2,-h/2+1],[-w*.1,-h/2-1],[w/2,-h/2+3],[w/2-1,h/2],[-w*.16,h/2-2],[-w/2,h/2+1]],grad);g.strokeStyle='#111b2180';g.lineWidth=.9;g.beginPath();g.moveTo(-w*.25,-h/2);g.lineTo(w*.03,0);g.lineTo(-w*.2,h/2);g.stroke();}
function drawParts(g){for(let p of looseParts){g.save();g.translate(p.x,p.y);g.rotate(p.a);g.translate(1.2,1.5);g.fillStyle='#0007';g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.translate(-1.2,-1.5);if(p.kind==='crate'){g.fillStyle='#9b7044';g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.strokeStyle='#4a3525';g.strokeRect(-p.w/2,-p.h/2,p.w,p.h);g.fillStyle='#dbc391';g.fillRect(-2,-p.h/2,4,p.h);}else if(p.kind==='bar'){g.strokeStyle='#14191e';g.lineWidth=4;g.strokeRect(-p.w/2,-p.h/2,p.w,p.h);}else bentPanel(g,p.w,p.h,p.color);g.restore();}}
function drawArticulatedPanels(g,c,now){
 const p=c.panels;if(!p)return;
 const L=c.spec.length/2,B=c.spec.width/2,m=modelShapes[c.spec.shape],body=c.spec.bodyClass,[lo,hi]=m.cabin.map(v=>v*L),v=Math.hypot(c.vx,c.vy),flutter=Math.sin(now*.009+c.id*1.9)*(.12+Math.min(.22,v/500));
 const col=c.alive?c.color:tint(c.color,'black',.55);
 const revised=typeof iaPanelModel==='function'&&iaPanelModel(c.spec);
 if(revised?p.hoodDetached:p.hood>=3){
   const x=Math.min(hi+2,L-7),end=L-3.8,hw=B*.77,span=end-x;
   drawEngineBay(g,c,x,end,hw);
   if(!revised&&p.hood<5){let frac=.34+flutter*.5;g.save();g.translate(x+span*frac*.5,0);bentPanel(g,span*frac,hw*2,col);g.restore();}
 }
 if(p.rear>=2&&!(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))){
   const truck=body==='pickup',van=body==='van',end=-L+2,x=truck||van?end+5:Math.min(end+L*.53,lo-1),hw=B*.77;
   panelPoly(g,[[end,-hw],[x,-hw],[x,hw],[end,hw]],'#0d1519','#05090d',1.1);
   if(truck){g.fillStyle='#63727a';g.fillRect(end+2,-hw,2,hw*2);}
   else {g.fillStyle='#29373e';g.fillRect(end+2,-hw*.78,Math.max(1,x-end-3),hw*1.56);}
   if(c.spec.shape==='caprice'){g.fillStyle='#75695b';g.beginPath();g.ellipse((x+end)/2,0,Math.max(2,(x-end)*.34),4,0,0,Math.PI*2);g.fill();g.fillStyle='#c0a17e';g.beginPath();g.arc(x-4,0,3,0,Math.PI*2);g.fill();}if(p.rear<3){
    if(body==='hatch'){g.save();g.translate(x,0);g.scale(.48+flutter*.15,1);bentPanel(g,Math.max(7,x-end),hw*2,col);g.restore();}else if(van){for(let side of [-1,1]){g.save();g.translate(end,side*hw);g.rotate(-side*(.80+flutter));panelPoly(g,[[0,0],[-4,0],[-4,-side*hw],[0,-side*hw]],col,'#10191e',.75);g.restore();}}
    else if(truck){g.save();g.translate(end-4-flutter*4,0);bentPanel(g,6,hw*2,col);g.restore();}
    else {let span=Math.max(3,x-end);g.save();g.translate(x-span*(.20+flutter*.2),0);bentPanel(g,span*(.42+flutter*.3),hw*2,col);g.restore();}
   }
 }
 drawModelDoors(g,c,now);
}
// Pre-render soft light textures once; each frame merely composites these on
// asphalt, below the wheels, bodies and track obstacles.
function makeGroundBeam(){
 const cv=document.createElement('canvas');cv.width=184;cv.height=100;const g=cv.getContext('2d');
 const center=50,origin=11,end=175;
 function cone(length,startWidth,endWidth,alpha,blur){
  const z=origin+length;g.save();g.filter='blur('+blur+'px)';
  const grad=g.createLinearGradient(origin,center,z,center);
  grad.addColorStop(0,'rgba(245,252,255,'+alpha+')');grad.addColorStop(.20,'rgba(239,249,255,'+(alpha*.90)+')');grad.addColorStop(.62,'rgba(223,239,255,'+(alpha*.45)+')');grad.addColorStop(1,'rgba(219,237,255,0)');
  g.fillStyle=grad;g.beginPath();g.moveTo(origin,center-startWidth);g.quadraticCurveTo(origin+length*.40,center-startWidth-length*.10,z,center-endWidth);
  g.lineTo(z,center+endWidth);g.quadraticCurveTo(origin+length*.40,center+startWidth+length*.10,origin,center+startWidth);g.closePath();g.fill();g.restore();
 }
 cone(end-origin,4,42,.30,7);cone(146,3,31,.33,3.5);cone(118,2,12,.40,2.5);
 const halo=g.createRadialGradient(16,center,0,16,center,19);halo.addColorStop(0,'rgba(244,251,255,.59)');halo.addColorStop(.34,'rgba(245,250,255,.29)');halo.addColorStop(1,'rgba(230,244,255,0)');g.fillStyle=halo;g.fillRect(0,center-19,36,38);
 return cv;
}
function makeGroundPool(rgb){
 const cv=document.createElement('canvas');cv.width=cv.height=96;const g=cv.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,47);
 for(const [pos,alpha] of [[0,.92],[.19,.73],[.43,.39],[.72,.12],[1,0]])r.addColorStop(pos,'rgba('+rgb+','+alpha+')');
 g.fillStyle=r;g.fillRect(0,0,96,96);return cv;
}
const groundLightBeam=makeGroundBeam(),groundTailPool=makeGroundPool('255,25,31'),groundAmberPool=makeGroundPool('255,152,25');
function drawHeadlights(g,c,now=performance.now()){
 const L=c.spec.length/2,B=c.spec.width/2,brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0;
 g.save();g.translate(c.x,c.y);g.rotate(c.a);g.globalCompositeOperation='screen';
 if(c.truck){
  const running=iaTruckRunning(c),hazard=iaTruckHazardOn(c),reach=iaTruckHighBeam(c)?315:190;
  if(running){g.globalAlpha=.92;for(const y of [-B*.62,B*.62])g.drawImage(groundLightBeam,L-8,y-39,reach+8,78);}
  if(hazard){g.globalAlpha=.67;for(const y of [-B*.76,B*.76])g.drawImage(groundAmberPool,L-13,y-23,58,46);}
  g.restore();const p=c.trailer||c;if(running||hazard){g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalCompositeOperation='screen';g.globalAlpha=.62;const l=p.spec.length/2,b=p.spec.width/2;for(const y of [-b*.76,b*.76])g.drawImage(hazard?groundAmberPool:groundTailPool,-l-42,y-18,50,36);g.restore();}return;
 }
 if(c.alive){
  const lamps=typeof svLampOrigins==='function'?svLampOrigins(c):[-B*.62,B*.62].map(y=>({x:L-2,y,reach:155,width:78}));
  if(!c.lightsOff){for(const lamp of lamps){g.globalAlpha=.92;g.drawImage(lamp.yellow?sv25YellowBeam:groundLightBeam,lamp.x-8,lamp.y-lamp.width*.5,lamp.reach+8,lamp.width);}}
  if(c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3){g.globalAlpha=.7;for(const sy of [-B*.52,B*.52]){g.save();g.translate(-L,sy);g.rotate(Math.PI);g.drawImage(groundLightBeam,0,-15,65,30);g.restore();}}for(const sy of [-B*.62,B*.62]){if(c.lightsOff&&brake<.05)continue;const length=67+brake*28,width=36+brake*16;g.globalAlpha=.44+brake*.46;g.drawImage(groundTailPool,-L-length*.78,sy-width*.5,length,width);g.globalAlpha=.52+brake*.35;g.drawImage(groundTailPool,-L-20,sy-13,33,26);}
 }else if(hazard){
  g.globalAlpha=.77;
  for(const sy of [-B*.76,B*.76]){
   g.drawImage(groundAmberPool,L-13,sy-23,58,46);
   g.drawImage(groundAmberPool,-L-45,sy-23,58,46);
  }
 }
 if(c.alive&&c.faction==='law'&&c.alert){const blink=Math.floor(now/145)%2;g.globalAlpha=.42;g.drawImage(blink?groundAmberPool:groundTailPool,-50,-45,100,90);g.globalCompositeOperation='lighter';g.fillStyle=blink?'#305aff35':'#ff263935';g.beginPath();g.ellipse(0,0,52,40,0,0,Math.PI*2);g.fill();}
 if(settings.gfxShaders!==false&&c.alive&&c.faction==='snp'&&(!svNight()||c.alert||c.campPerson>0)){const neon=g.createRadialGradient(0,0,4,0,0,55);neon.addColorStop(0,c.neon+'60');neon.addColorStop(1,c.neon+'00');g.fillStyle=neon;g.globalAlpha=.75;g.fillRect(-55,-55,110,110);}
 g.restore();
}
function exhaustPuff(c,dt){
 const dark=c.hp<=40;c.exPuff=(c.exPuff||0)+dt*(1.4+(c.throttle||0)*(dark?8:5));if(c.exPuff<1)return;c.exPuff-=1;
 const f=Math.cos(c.a),s=Math.sin(c.a),L=c.spec.length/2,B=c.spec.width/2,life=(dark?.75:.44)+iaVfxRand()*.35;
 particles.push({x:c.x-f*(L+2)-s*B*.45,y:c.y-s*(L+2)+f*B*.45,vx:c.vx*.12-f*23,vy:c.vy*.12-s*23,life,max:life,size:(dark?4:2.8)+iaVfxRand()*2,tire:true,exhaust:true,dark,smoke:true});
}
function drawTachometer(c){
 const cv=$('tachometer'),g=cv.getContext('2d'),w=cv.width,h=cv.height,cx=w/2,cy=h/2,R=100,red=c.redline||7000,rpm=c.rpm||880,max=red<5500?5:red>8000?10:8,now=performance.now();
 const surv=typeof customRun!=='undefined'&&customRun?.survival&&typeof survAmmoGauge==='function',ammo=surv?survAmmoGauge(c):null;const hp=Math.max(0,Math.min(1,c.hp/(c.maxHp||100))),nitro=ammo?clamp(ammo.ratio,0,1):Math.max(0,Math.min(1,c.boost/100));
 const pulse=.5+.5*Math.sin(now*.014),critical=hp<=.25,limit=c.alive&&(rpm>=red*.965||c.redlineFlash>0);
 g.clearRect(0,0,w,h);g.save();g.translate(cx,cy);
 let bg=g.createRadialGradient(0,0,R*.2,0,0,R*1.25);bg.addColorStop(0,'#101923fa');bg.addColorStop(.7,'#0c151df8');bg.addColorStop(1,'#203644ee');g.fillStyle=bg;g.beginPath();g.arc(0,0,R*1.19,0,Math.PI*2);g.fill();g.strokeStyle='#3a566b';g.lineWidth=2;g.stroke();
 // Rev-limit indication is separate from the health warning, and flashes only around the outer rim.
 if(limit){g.save();g.strokeStyle='rgba(255,42,45,'+(.18+.72*pulse)+')';g.lineWidth=5;g.shadowBlur=8+12*pulse;g.shadowColor='#ff2529';g.beginPath();g.arc(0,0,R*1.23,0,Math.PI*2);g.stroke();g.restore();}
 // Left HP and right nitro: empty tracks stay visible even at zero.
 function arcGauge(fraction,from,to,ccw,color,warning){
   g.save();g.lineCap='round';g.lineWidth=10;g.strokeStyle='#35444e';g.beginPath();g.arc(0,0,R*1.065,from,to,ccw);g.stroke();
   if(warning){g.shadowBlur=10+10*pulse;g.shadowColor='#ff2428';g.strokeStyle='rgba(255,50,54,'+(.25+.5*pulse)+')';g.lineWidth=12;g.beginPath();g.arc(0,0,R*1.065,from,to,ccw);g.stroke();}
   if(fraction>.001){g.lineWidth=10;g.strokeStyle=color;if(warning){g.globalAlpha=.65+.35*pulse;g.shadowBlur=12+9*pulse;}g.beginPath();g.arc(0,0,R*1.065,from,from+(to-from)*fraction,ccw);g.stroke();}
   g.restore();
 }
 arcGauge(hp,Math.PI*.79,Math.PI*1.27,false,critical?'#ff3033':'#83d84c',critical);
 arcGauge(nitro,Math.PI*.21,-Math.PI*.27,true,'#ffe15a',false);
 const start=Math.PI*.77,end=Math.PI*2.23,angle=n=>start+(end-start)*n/max;
 g.lineWidth=4;g.strokeStyle='#4bb4c7';g.beginPath();g.arc(0,0,R*.85,start,angle(red/1000));g.stroke();g.strokeStyle='#f48145';g.beginPath();g.arc(0,0,R*.85,angle(red/1000),end);g.stroke();
 g.textAlign='center';g.textBaseline='middle';for(let i=0;i<=max*4;i++){let a=angle(i/4),big=i%4===0,rr=R*(big?.69:.77);g.strokeStyle=i/4>=red/1000?'#ffb36b':'#e4f1f4';g.lineWidth=big?2.5:1.3;g.beginPath();g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);g.lineTo(Math.cos(a)*R*.82,Math.sin(a)*R*.82);g.stroke();if(big){g.font='750 18px system-ui';g.fillStyle='#e9f4f6';g.fillText(i/4,Math.cos(a)*R*.55,Math.sin(a)*R*.55);}}
 let a=angle(Math.min(max,rpm/1000));g.strokeStyle=limit?'#ff573f':'#ffac52';g.lineWidth=3.5;g.beginPath();g.moveTo(-Math.cos(a)*9,-Math.sin(a)*9);g.lineTo(Math.cos(a)*R*.78,Math.sin(a)*R*.78);g.stroke();g.fillStyle='#ffb964';g.beginPath();g.arc(0,0,5,0,Math.PI*2);g.fill();
 g.fillStyle='#90adbc';g.font='bold 9px system-ui';g.fillText('RPM ×1000',0,R*.23);g.fillStyle='#d5f5ff';g.font='900 28px system-ui';g.fillText(c.displayGear||c.gear||1,0,R*.43);
 g.font='700 11px monospace';g.fillStyle='#b9deeb';g.fillText((iaTripMeters/1000).toFixed(2)+' км',0,R*.66);
 // Numeric values remain legible and the two arcs cannot be confused.
 g.font='800 14px system-ui';g.fillStyle=critical?'#ff6d6d':'#a5ed79';g.fillText(Math.ceil(hp*100)+'%',-R*.49,R*.80);g.fillStyle='#ffe77c';g.fillText(ammo?ammo.text:Math.floor(nitro*100)+'%',R*.49,R*.80);
 g.font='bold 8px system-ui';g.fillStyle='#b1c5bc';g.fillText('HP',-R*.49,R*.96);g.fillStyle='#cdbc87';g.fillText(surv?'БОЕЗ.':'NITRO',R*.49,R*.96);if(surv&&customRun.forecaster){const next=customRun.nextWeather;g.font='bold 11px system-ui';g.fillStyle='#d5f5ff';g.fillText('▶ '+(SV79_WEATHER_NAMES[next]||'—'),0,R*.82);}g.restore();
}
