/* Impact Arena 33.1.1 — isolated Volvo 850 driving test.
 * Loaded only by volvo-drive.html; the normal game's renderer and physics are untouched.
 */
(function(){
'use strict';
const V=window.Volvo850;
if(!V)throw new Error('Модель Volvo не загрузилась');
const isVolvo=c=>c?.spec?.key==='wagon';
const cfg={transparent:true,game:true};
let source=document.createElement('canvas');
const span=61, worldW=span*2,worldH=74;
source.width=366;source.height=222;
let renderer;
try{renderer=V.createRenderer(source,cfg);}
catch(e){source=document.createElement('canvas');source.width=366;source.height=222;renderer=V.createSoftwareRenderer(source,cfg);}
const cached=new Map(), limit=renderer.software?90:80;
const quant=(n,step)=>Math.round(n/step)*step;
const rgba=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#65d28b';
function optsFor(c){
 const step=renderer.software?.075:.032;
 return {view:'game',span,roll:quant(clamp(c.roll||0,-1.4,1.4),step),pitch:quant(clamp(c.pitch||0,-1.4,1.4),step),
   steer:quant((c.steerAngle||0)*180/Math.PI,renderer.software?4:1.8),
   paint:c.alive?rgba(c.color):'#53585b',lights:!!(c.alive&&!c.lightsOff),brake:quant(clamp(c.brakeLights||0,0,1),.25),scuffs:scuffs(c)};
}
function scuffs(c,o){
 // A few material-only impact scuffs. They are clipped by the real body's
 // alpha mask, and restricted to painted hood/quarter zones, never glass.
 if(!c.marks?.length)return [];
 const B=c.spec.width/2,L=c.spec.length/2, arr=[];
 for(let m of c.marks.slice(-6)){
   const front=m.face==='front',rear=m.face==='rear';
   let x=front?L-5:rear?-L+5:clamp(m.x,-L+7,L-7),
       y=front||rear?clamp(m.y,-B*.84,B*.84):Math.sign(m.y)*(B-1.5);
   arr.push({x,y,r:5+5*m.severity,s:m.severity,seed:m.seed});
 }
 return arr;
}
function imageFor(c){
 const o=optsFor(c), key=[o.paint,o.roll,o.pitch,o.steer,o.lights,o.brake,c.damageVersion||0,c.marks?.length||0].join('|');
 // Damage keys also contain the impact positions, to avoid sharing dents between cars.
 const marks=o.scuffs,fullKey=key+marks.map(m=>[Math.round(m.x),Math.round(m.y),m.s.toFixed(2),m.seed].join(',')).join(';');
 let hit=cached.get(fullKey);
 if(hit){cached.delete(fullKey);cached.set(fullKey,hit);return hit;}
 renderer.render(o);
 const img=document.createElement('canvas');img.width=source.width;img.height=source.height;
 const g=img.getContext('2d');g.drawImage(source,0,0);
 cached.set(fullKey,img);if(cached.size>limit)cached.delete(cached.keys().next().value);
 return img;
}
const oldPaint=paintVehicle;
paintVehicle=function(g,spec,color,hp=100,alive=true,flash=false,boosting=false,shadow=true,marks=[],bodyOnly=false){
 if(spec?.key!=='wagon')return oldPaint.apply(this,arguments);
 const image=imageFor({spec,color,hp,alive,marks,lightsOff:true});
 g.save();g.drawImage(image,-worldW/2,-worldH/2,worldW,worldH);g.restore();
};
const oldDraw=drawCar;
drawCar=function(c){
 if(!isVolvo(c))return oldDraw(c);
 const L=c.spec.length/2,B=c.spec.width/2,img=imageFor(c);
 ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
 if(c.spawnShield>0||c===player&&c.alive){
  ctx.beginPath();ctx.ellipse(0,0,L+9,B+10,0,0,TAU);ctx.strokeStyle='#54e7ffb5';ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.stroke();ctx.setLineDash([]);
 }
 if(settings.gfxShadows!==false){
  ctx.save();ctx.shadowColor='#071017a0';ctx.shadowBlur=7;ctx.shadowOffsetX=3;ctx.shadowOffsetY=4;
  ctx.drawImage(img,-worldW/2,-worldH/2,worldW,worldH);ctx.restore();
 }else ctx.drawImage(img,-worldW/2,-worldH/2,worldW,worldH);
 if(c.boosting){ctx.fillStyle='#72eaff';ctx.beginPath();ctx.moveTo(-L,-5);ctx.lineTo(-L-17-Math.random()*12,0);ctx.lineTo(-L,5);ctx.fill();}
 ctx.restore();
 if(c.alive&&!c.traffic){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(-view.rotation);let y=-L*.96-8;rect(-25,y,50,5,2,'#121c24');rect(-25,y,50*c.hp/(c.maxHp||100),5,2,'#61e6fa');if(c===player){ctx.font='800 13px system-ui';ctx.textAlign='center';ctx.fillStyle='#b7f5ff';ctx.fillText('ТЫ',0,y-7);}ctx.restore();}
};
const oldLights=drawHeadlights;
drawHeadlights=function(g,c,now=performance.now()){
 if(!isVolvo(c))return oldLights.apply(this,arguments);
 const lamps=V.projectedGameLamps(optsFor(c)),brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0;
 g.save();g.translate(c.x,c.y);g.rotate(c.a);g.globalCompositeOperation='screen';
 if(c.alive){
  if(!c.lightsOff)for(let [x,y] of lamps.front){g.globalAlpha=.92;const reach=c.highBeam?315:190,w=c.highBeam?70:62;g.drawImage(groundLightBeam,x-8,y-w/2,reach+8,w);}
  if(!c.lightsOff||brake>.05)for(let [x,y] of lamps.rear){let len=67+brake*28,w=36+brake*16;g.globalAlpha=.44+brake*.46;g.drawImage(groundTailPool,x-len*.78,y-w/2,len,w);}
 }else if(hazard){
  g.globalAlpha=.67;for(let [x,y] of [...lamps.front,...lamps.rear])g.drawImage(groundAmberPool,x-22,y-22,44,44);
 }
 g.restore();
};
const oldPanelImpact=panelImpact;
panelImpact=function(c,n,point){
 // No detached legacy hood or door geometry on the prototype. HP, impacts,
 // paint scuffs and smoke still run through the stock 33.1.1 game.
 if(!isVolvo(c))return oldPanelImpact.apply(this,arguments);
};
// Align only the collision envelope with the approved geometric dimensions.
Object.assign(VEHICLES.wagon,{length:V.dimensions.length,width:V.dimensions.width});
// This test has its own temporary settings; the normal game's saved profile is never written.
persistSettings=function(){};
settings.vehicle='wagon';settings.color='#65d28b';settings.matchMode='annihilation';settings.cameraMode='follow';settings.cameraZoom=125;
settings.lastModel.wagon='wagon';settings.gameSpeed=1;
// No modal or cloud state required: start with the actual stock practice circuit.
const oldMenu=showMenuScreen;
showMenuScreen=function(screen){
 oldMenu(screen==='play'?'home':screen);
 if(state==='menu'&&menuScreen==='home'){
   $('heading').textContent='VOLVO 850';$('eyebrow').hidden=false;$('eyebrow').textContent='IMPACT ARENA · ТЕСТ';
   $('descr').hidden=false;$('descr').textContent='Полигон 33.1.1 — слалом, разгон и таран. Новая модель.';
   $('play').textContent='НА ПОЛИГОН';$('chooseCar').textContent='Цвет и подвеска';$('note').textContent='Основная игра не изменена · отдельный тест';
 }
 if(state==='menu'&&menuScreen==='garage'){
  $('classCards').hidden=true;for(let card of $('carCards').querySelectorAll('[data-vehicle]'))card.hidden=card.dataset.vehicle!=='wagon';
  $('note').textContent='Изменения только для этой тестовой сессии.';
 }
};
const originalSelect=selectVehicle;
selectVehicle=function(key){return originalSelect('wagon');};
const start=()=>{settings.vehicle='wagon';beginTest();};
$('play').onclick=()=>{if(state==='pause')begin(false);else start();};$('testDrive').onclick=start;$('testReset').onclick=start;
$('testInfo').querySelector('b').textContent='VOLVO 850 · ТЕСТ';
// The stock light/beam controls already work. Keep test telemetry beneath
// their row and add a hands-free demonstration to the genuine practice circuit.
$('testInfo').style.setProperty('margin-top','34px');
let autoDrive=false,autoStart=0;
const autoBtn=document.createElement('button');autoBtn.type='button';autoBtn.id='volvoAuto';
autoBtn.textContent='Автозаезд';autoBtn.style.cssText='background:#264854;color:#e9fcff;border:1px solid #638c9e;border-radius:5px;font-size:10px;padding:3px 5px';
const stopAuto=()=>{autoDrive=false;autoBtn.textContent='Автозаезд';};
autoBtn.onclick=()=>{
 if(autoDrive){stopAuto();clearInput();return;}
 start();autoDrive=true;autoStart=clock;autoBtn.textContent='Стоп автозаезд';
};
$('testInfo').append(autoBtn);
const oldMerged=mergedInput;
mergedInput=function(){
 const manual=oldMerged();
 if(!autoDrive||state!=='playing')return manual;
 if(manual.gas||manual.brake||manual.handbrake||manual.boost||Math.abs(manual.steer)>.05){stopAuto();return manual;}
 const t=clock-autoStart;
 if(t<2.5)return {gas:1,brake:0,steer:0};
 if(t<3.25)return {gas:.8,brake:0,steer:-.85};
 if(t<4.25)return {gas:.65,brake:0,steer:.45};
 if(t<5.5)return {gas:0,brake:1,steer:0};
 stopAuto();return manual;
};
const fps=document.createElement('span');fps.textContent='';$('testInfo').append(fps);
let frames=0,last=performance.now(),avg=0;
function measure(now){frames++;if(now-last>=1000){avg=Math.round(frames*1000/(now-last));fps.textContent=avg+' FPS · '+(renderer.software?'CPU':'GPU');frames=0;last=now;}requestAnimationFrame(measure);}
requestAnimationFrame(measure);
const oldNewRound=newRound;
newRound=function(practice=false){stopAuto();oldNewRound(practice);};
applySettings();newRound(true);openMenu('menu');
window.VOLVO_DRIVE_TEST={get renderer(){return renderer.software?'CPU':'GPU'},get fps(){return avg},get status(){return {state,mode:matchMode,car:player.spec.key,hp:player.hp,speed:Math.hypot(player.vx,player.vy),roll:player.roll,pitch:player.pitch,steer:player.steerAngle,marks:player.marks.length}},get mesh(){return renderer.mesh.dimensions}};
const qa=new URLSearchParams(location.search).get('qa');
if(qa==='turn'||qa==='impact'){
 start();
 input.gas=true;
 const advance=n=>{for(let i=0;i<n&&player.alive;i++)update(1/60);};
 if(qa==='turn'){
   advance(130);input.right=true;advance(35);
 }else{
   for(let i=0;i<900&&player.alive&&player.hp>99;i++)update(1/60);
 }
 const snapshot={speed:Math.round(Math.hypot(player.vx,player.vy)*SPEED_KMH),roll:player.roll,pitch:player.pitch,steer:player.steerAngle,hp:player.hp,marks:player.marks.length};
 clearInput();
 // Frozen QA pose uses the exact same drawCar and projection as the live test.
 state='qa';updateCamera(1,true);render(performance.now());
 const status=document.createElement('div');status.style.cssText='position:fixed;left:50%;top:65px;transform:translateX(-50%);z-index:30;background:#142631ee;padding:8px 12px;color:#b7f5ff;border-radius:6px;white-space:nowrap';
 status.textContent='QA '+qa+' · '+snapshot.speed+' км/ч · крен '+(snapshot.roll*.43*180/Math.PI).toFixed(1)+'° · '+snapshot.hp.toFixed(1)+' HP · '+snapshot.marks+' отметок';
 document.body.append(status);
}
})();
