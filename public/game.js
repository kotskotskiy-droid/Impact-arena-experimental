'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W=2112,H=1109;const M=35, TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t,angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const palette=['#39dafa','#ee5f54','#e7b84e','#8d79f6','#65d28b','#f08ab5'];
let view={w:0,h:0,s:1,x:0,y:0,dpr:1,cx:W/2,cy:H/2,rotation:0}, cars=[],particles=[],skids=[],pickups=[],state='menu',clock=0,spawnTimer=0,toastUntil=0,shake=0,player,killCount=0,prev=performance.now(),accum=0,rallyActive=true,testMode=false,lastTestHit=0,lastTestSpeed=0,testBestSpeed=0,deathElapsed=0;
let menuScreen='home',menuFocus=0;
let input={left:false,right:false,gas:false,brake:false,boost:false,handbrake:false};
const battleObstacles=[{x:360,y:315,r:40},{x:W-360,y:315,r:40},{x:360,y:H-315,r:40},{x:W-360,y:H-315,r:40},{x:W/2-260,y:H/2-120,r:39},{x:W/2+260,y:H/2+120,r:39},{x:W/2-260,y:H/2+380,r:33},{x:W/2+260,y:H/2-380,r:33}];
const testObstacles=[{x:W*.23,y:H*.35,r:28},{x:W*.33,y:H*.45,r:25},{x:W*.43,y:H*.35,r:25},{x:W*.53,y:H*.45,r:25},{x:W*.63,y:H*.35,r:25},{x:W*.75,y:H*.76,r:45}];
 let obstacles=battleObstacles;
 const mapCanvas=$('minimap'),mapCtx=mapCanvas.getContext('2d');
// Keep the finite-map target centred in the optional safe camera mode.
function iaInvalidateCameraControls(){if(typeof iaLightHudAt==='number')iaLightHudAt=0;if(typeof iaClockHudAt==='number')iaClockHudAt=0;}
function iaHudText(el,value){value=String(value);if(!iaOptHud||el.textContent!==value)el.textContent=value;}
function iaHudStyle(el,key,value){if(!iaOptHud||el.style[key]!==value)el.style[key]=value;}
function iaRenderDpr(){return settings.renderPreset&&settings.renderPreset!=='auto'?Math.min(Number(settings.renderPreset)/Math.max(view.w,view.h),Number(settings.renderPreset)*.5625/Math.min(view.w,view.h)):Math.min(2.5,Math.min(2,devicePixelRatio||1)*clamp((Number(settings.renderScale)||100)/100,.4,1.5));}
function iaApplyRenderResolution(){view.dpr=iaRenderDpr()*iaGpuScale;canvas.width=Math.round(view.w*view.dpr);canvas.height=Math.round(view.h*view.dpr);}
function resize(){
  iaInvalidateCameraControls();
  view.w=innerWidth;view.h=innerHeight;iaApplyRenderResolution();
  view.baseScale=clamp(Math.max(view.w/1040,view.h/620),.51,1.75);
  updateCamera(1,true);
}
addEventListener('resize',resize);resize();
function updateCamera(dt,snap=false){
  const desiredScale=view.baseScale*clamp((Number(settings.cameraZoom)||100)/100,.60,1.50)*(typeof customRun!=='undefined'&&customRun?.heroIntro?1.25:1);view.s=snap?desiredScale:lerp(view.s,desiredScale,1-Math.exp(-dt*10));
  let p=(matchMode==="bomb"&&!player?.alive?cars.find(c=>c.alive):null)||(matchMode==="football"&&player?.cards>=2?cars.find(c=>c.alive&&c.team===player.team)||cars.find(c=>c.alive):null)||(state==="wreck"&&matchMode==="annihilation"&&deathElapsed>=8?cars.find(c=>c.alive):player)||player||{x:W/2,y:H/2,vx:0,vy:0};
  // The highway camera is independent of collision impulses and instantaneous
  // body yaw. In the rotating mode it follows the gentle road tangent.
  if(matchMode==='highway'&&highway){
    const h=highway,intro=h.intro&&h.intro.time<h.intro.duration,follow=settings.cameraMode==='follow'&&!intro;
    const t=snap?1:1-Math.exp(-dt*5.2),ahead=follow?0:Math.min(view.w/view.s*.23,300);
    if(h.rescue?.runner)p=h.rescue.runner;
    let tx=p.x+ahead,ty=lerp(p.y,roadCenter(p.x+ahead),follow?0:.25);
    if(intro&&h.police){const focus=clamp((h.intro.time-1.05)/.55,0,1)*clamp((h.intro.duration-h.intro.time)/.65,0,1);tx=lerp(tx,(p.x+h.police.car.x)*.5+45,focus*.82);ty=lerp(ty,(p.y+h.police.car.y)*.5,focus*.46);}
    const targetRotation=follow?-Math.atan(roadSlope(p.x+90))-Math.PI/2:0;
    view.rotation=snap?targetRotation:view.rotation+angleDiff(targetRotation,view.rotation)*(1-Math.exp(-dt*3.2));
    if(follow||(!intro&&(settings.cameraYOffset||0)>0)){const offset=view.h*((settings.cameraYOffset||0)/100||(view.h>view.w?.15:.10))/view.s;view.cx=p.x-Math.sin(view.rotation)*offset;view.cy=p.y-Math.cos(view.rotation)*offset;}else{view.cx=lerp(view.cx,tx,t);view.cy=lerp(view.cy,ty,t);}view.x=view.w/2-view.cx*view.s;view.y=view.h/2-view.cy*view.s;return;
  }
  if(settings.cameraSafeEdges!==false||(settings.cameraYOffset||0)>0){
    view.rotation=settings.cameraMode==='follow'?-(p.a||0)-Math.PI/2:0;
    const offset=view.h*(settings.cameraYOffset||0)/100/view.s;view.cx=p.x-Math.sin(view.rotation)*offset;view.cy=p.y-Math.cos(view.rotation)*offset;
    view.x=view.w/2-view.cx*view.s;view.y=view.h/2-view.cy*view.s;return;
  }
  if(settings.cameraMode==='follow'){
    view.rotation=-(p.a||0)-Math.PI/2;const offset=view.h*((settings.cameraYOffset||0)/100||(view.h>view.w?.15:.10))/view.s;view.cx=p.x-Math.sin(view.rotation)*offset;view.cy=p.y-Math.cos(view.rotation)*offset;view.x=view.w/2;view.y=view.h/2;return;
  }
  view.rotation=0;
  let hw=view.w/(2*view.s),hh=view.h/(2*view.s);
  let targetX=hw<W/2?clamp(p.x+p.vx*.22,hw,W-hw):W/2,targetY=hh<H/2?clamp(p.y+p.vy*.22,hh,H-hh):H/2;
  const t=snap?1:1-Math.exp(-dt*7);
  view.cx=lerp(view.cx,targetX,t);view.cy=lerp(view.cy,targetY,t);
  view.cx=hw<W/2?clamp(view.cx,hw,W-hw):W/2;view.cy=hh<H/2?clamp(view.cy,hh,H-hh):H/2;
  view.x=view.w/2-view.cx*view.s;view.y=view.h/2-view.cy*view.s;
}
function makeCar(i,x,y,a,type){
  return {id:i,x,y,a,stats:freshStats(),spawn:{x,y,a},respawnAt:0,spawnShield:0,spec:VEHICLES[type]||VEHICLES.sedan,suspension:i===0?suspensionSetting(type)/100:.50,marks:[],doorHits:{},panels:freshPanels(),gear:1,rpm:880,redline:7000,damageVersion:0,vx:0,vy:0,hp:100,boost:100,color:palette[i],alive:true,cool:0,lastHit:-1,lastHitAt:-99,yawRate:0,steerAngle:0,pitch:0,pitchVel:0,roll:0,rollVel:0,slip:0,traction:1,loadFront:.5,ai:{target:-1,retarget:0,reverse:0,stuck:0,arrived:false,rallyX:W/2,rallyY:H/2},flash:0,boosting:false};
}
function resetDeath(){deathElapsed=0;$('wasted').hidden=true;$('respawnBanner').hidden=true;$('spectateBanner').hidden=true;document.body.classList.remove('wreck-view','respawning','spectating');}
let iaTripMeters=0;
function iaTripTick(dt){if(state==='playing'&&player?.alive)iaTripMeters+=Math.hypot(player.vx||0,player.vy||0)*SPEED_KMH/3.6*dt;}
function newRound(practice=false){
  iaTripMeters=0;
  iaPerfStop("restart");
  resetDeath();
  testMode=practice;configureMatch(practice,false);activateArena(practice?"impact":matchMode==="football"?"stadium":matchMode==="race"?"oval":matchMode==="drift"?"eight":matchMode==="highway"?"highway":settings.arena||"impact",practice);lastTestHit=lastTestSpeed=testBestSpeed=0;gameAudioReset();
  clock=0;botSaveAt=0;spawnTimer=2;killCount=0;particles=[];looseParts=[];skids=[];shake=0;pickups=[];
  rallyActive=!practice;bombState=null;highway=null;$('sportNotice').classList.remove('bomb-alert');
  if(matchMode==='highway'){highwayInit();updateCamera(1,true);updateHUD();return;}
  if(practice){
    player=makeCar(0,W*.14,H*.67,0,settings.vehicle);player.color=settings.color;
    let dummy=makeCar(1,W*.78,H*.67,Math.PI,'caprice');dummy.color='#aaaeb6';dummy.testDummy=true;
    cars=[player,dummy];sportBall=null;updateCamera(1,true);updateHUD();return;
  }
  const rivalClasses=CLASS_KEYS.filter(c=>(c!==VEHICLES[settings.vehicle].bodyClass||c==='special'&&settings.botSpecial)&&(settings.botSpecial||c!=='special')).sort(()=>iaGameRand()-.5);
  const spawnPositions=[[W-165,H*.51],[W*.51,135],[155,H*.21],[155,H*.79],[W*.52,H-135],[W-155,H*.19]];
  if(matchMode!=='football'){let count=clamp(Number(settings.players)||6,2,12);spawnPositions.length=0;for(let i=0;i<count;i++){let t=TAU*i/count;spawnPositions.push([W/2+Math.cos(t)*(W/2-145),H/2+Math.sin(t)*(H/2-115)]);}}
  cars=spawnPositions.map(([x,y],i)=>{
    const a=Math.atan2(H/2-y,W/2-x),c=makeCar(i,x,y,a,i===0?settings.vehicle:(()=>{let choices=modelsOf(rivalClasses[(i-1)%rivalClasses.length]);return choices[Math.floor(iaGameRand()*choices.length)]})());
    const ang=TAU*(i-1)/5;c.ai.rallyX=W/2+Math.cos(ang)*85;c.ai.rallyY=H/2+Math.sin(ang)*85;return c;
  });
  player=cars[0];player.color=settings.color;let available=palette.filter(c=>c!==settings.color);cars.slice(1).forEach((c,i)=>c.color=available[i%available.length]);pickups.push({x:W*.5,y:H*.31,kind:'armor',life:40},{x:W/2,y:H/2,kind:'repair',life:40},{x:W*.22,y:H*.53,kind:'repair',life:40},{x:W*.78,y:H*.47,kind:'boost',life:40});initSport();initBomb();updateCamera(1,true);updateHUD();
}
function refreshMenuPad(){
 const pad=typeof connectedPad!=='undefined'&&connectedPad;
 const active=state==='menu'&&!!pad;
 $('menuPadStatus').hidden=!active;
 $('menuPadStatus').textContent=!active?'':menuScreen==='home'?'↑ ↓ — выбор · A — открыть':menuScreen==='play'?'A — бой · X — онлайн · B — назад':'← → цвет · ↑ ↓ класс · LB/RB модель · X — тест · B — назад';
 ['play','chooseCar','menuSettings'].forEach((id,i)=>$(id).classList.toggle('pad-selected',active&&menuScreen==='home'&&menuFocus===i));
}
function showMenuScreen(screen){$('sportNotice').hidden=true;
 if(state!=='menu')return;menuScreen=screen;
 const home=screen==='home',garage=screen==='garage',play=screen==='play';
 $('iaPerfBox').hidden=!home;
 $('overlay').dataset.screen=screen;$('carPicker').hidden=!garage;$('colorPicker').hidden=!garage;$('matchSetup').hidden=!play;$('survivalShortcuts').hidden=!play;if(play)updateMatchHint();$('resultTable').hidden=true;
 $('play').hidden=garage;$('chooseCar').hidden=!home;$('menuSettings').hidden=!home;$('onlinePlay').hidden=!play;$('testDrive').hidden=!garage;$('menuBack').hidden=home;
 $('mainMenu').hidden=true;$('restart').hidden=true;$('pauseFull').hidden=true;
 $('heading').innerHTML=home?'IMPACT <em>ARENA</em>':garage?'ГАРАЖ':'ВЫБОР РЕЖИМА';
 $('eyebrow').hidden=!home;$('eyebrow').textContent='';$('descr').hidden=home||garage;$('descr').textContent='Настрой заезд или подключись к онлайн-комнате.';
 $('play').textContent=home?'Играть':'НАЧАТЬ ЗАЕЗД';$('menuBack').textContent=garage?'ГОТОВ':'Назад';
 $('note').textContent=home?'Выбрано: '+VEHICLES[settings.vehicle].model+' · v'+iaPerfBuild:garage?'Машина, цвет и подвеска сохраняются автоматически.':'';
 $('overlay').querySelector('.panel').scrollTop=0;
 refreshMenuPad();updateHomePreview();
}
function openMenu(kind){$('homePreview').hidden=true;$('sportNotice').hidden=true;
  resetDeath();state=kind;
  if(kind==="pause")iaPerfPause();else iaPerfStop(kind);
  $('iaPerfBox').hidden=false;
  $('overlay').querySelector('.panel').scrollTop=0;
  document.body.classList.toggle('in-front-menu',kind==='menu');
  $('overlay').hidden=false;$('resultTable').hidden=true;
  $('testInfo').hidden=true;
  if(kind==='menu'){menuFocus=0;showMenuScreen('home');clearInput();gameAudioQuiet();return;}
  $('overlay').dataset.screen=kind;$('eyebrow').hidden=false;$('descr').hidden=false;$('matchSetup').hidden=true;$('survivalShortcuts').hidden=true;$('onlinePlay').hidden=true;$('testDrive').hidden=true;$('chooseCar').hidden=true;$('menuBack').hidden=true;
  $('pauseFull').hidden=kind!=='pause';$('restart').hidden=kind!=='pause';$('restart').textContent=testMode?'Сбросить тест':'Начать заново';$('mainMenu').hidden=false;$('mainMenu').textContent=matchMode==='custom'&&customRun?.editor?'В редактор':'В главное меню';$('colorPicker').hidden=true;$('carPicker').hidden=true;$('menuSettings').hidden=kind!=='pause';$('play').hidden=false;
  refreshMenuPad();
  $('eyebrow').textContent=kind==='pause'?'МАТЧ ПРИОСТАНОВЛЕН':'ИТОГ БОЯ';
  if(kind==='pause'){$('heading').textContent='ПАУЗА';$('descr').textContent=testMode?'Полигон · проверь настройки или начни заново.':'Бой ждёт тебя.';$('play').textContent='ПРОДОЛЖИТЬ';$('note').textContent='WASD / стрелки · пробел — нитро · H — ручник';}
  else if(testMode){$('heading').textContent='ТЕСТ ЗАВЕРШЁН';$('descr').textContent='Кузов разбит. Попробуй другую настройку или другой автомобиль.';$('play').textContent='ПОВТОРИТЬ ТЕСТ';$('note').textContent='Вернись в гараж, чтобы изменить машину.';}
  else{let won=kind==='won';$('heading').textContent=won?'ПОБЕДА':'РАЗБИТ';$('descr').textContent=(won?'Ты остался последним на ходу!':'Твоя машина больше не на ходу.')+' Выбито соперников: '+killCount+' · Время: '+Math.floor(clock)+' с.';$('play').textContent='ЕЩЁ БОЙ';$('note').textContent='Нажми, чтобы начать новую схватку';}
  if(onlineSession){$('descr').textContent=kind==='lost'?'Машина разбита. Остальные игроки остаются в комнате.':'Комната '+onlineSession.room+' · Другие игроки продолжают бой.';$('play').textContent=kind==='lost'?'ВОЗРОДИТЬСЯ':'ПРОДОЛЖИТЬ';$('restart').textContent='Возродиться';$('note').textContent='Онлайн · код '+onlineSession.room;}
  if(kind==='lost'){$('heading').textContent='ПОТРАЧЕНО';$('play').textContent='РЕСТАРТ';$('note').textContent='';$('restart').hidden=true;}
  clearInput();gameAudioQuiet();
}
function goMainMenu(){if(typeof customRun!=='undefined'&&customRun){exitCustomTest();return;}if(onlineSession)leaveOnline();clearInput();openMenu('menu');}
 function begin(restart=false,practice=null){if(state==='menu'&&!practice&&!onlineSession&&settings.matchMode==='survival'){launchSurvivalMap($('arenaSelect').value||settings.survivalMap||'survival-town-01');return;}if(typeof customRun!=='undefined'&&customRun){if(restart||state!=='pause'){restartCustomTest();return;}state='playing';$('overlay').hidden=true;clearInput();prev=performance.now();accum=0;gameAudioStart();return;}const wasSpectating=state==='pause'&&!restart&&!player.alive&&matchMode==='annihilation';resetDeath();gameAudioStart();stopSkidPreview();if(onlineSession){if(restart||state!=='pause'){iaPerfStop("restart");resetOnlineCar();}}else if(restart||state!=='pause')newRound(practice??(state==='menu'?false:testMode));state=wasSpectating?'wreck':'playing';if(matchMode==='bomb'&&!player.alive){document.body.classList.add('spectating');$('spectateBanner').hidden=false;}document.body.classList.remove('in-front-menu');if(wasSpectating){deathElapsed=8;document.body.classList.add('spectating');$('spectateBanner').hidden=false;}$('overlay').hidden=true;$('testInfo').hidden=!testMode;clearInput();prev=performance.now();accum=0;if(rallyActive)notify('СБОР В ЦЕНТРЕ');else if(testMode)notify('ПОЛИГОН · СВОБОДНЫЙ ЗАЕЗД');}
 function beginTest(){begin(true,true);}
 function launchSurvivalMap(id){
 if(state!=='menu'||menuScreen!=='play')return;
 if(typeof svBegin!=='function'||typeof survivalOptions!=='function'){$('matchHint').textContent='Не удалось загрузить выживание. Обнови страницу.';return;}
 const entries=survivalOptions();if(!entries.some(([key])=>key===id))id=SURV_CITY;
 settings.matchMode='survival';settings.survivalMap=id;persistSettings();$('matchMode').value='survival';updateMatchHint();if(id===SURV_RANGE)svBegin(id,false);else svHeroChoose(id);
}
$('launchSurvival').onclick=()=>launchSurvivalMap('survival-town-01');
$('launchSurvivalRange').onclick=()=>launchSurvivalMap('survival-range-01');
$('testDrive').onclick=beginTest;$('testReset').onclick=beginTest;
$('play').onclick=()=>{if(state==='menu'&&menuScreen==='home')showMenuScreen('play');else if(state==='pause')begin(false);else begin(true);};$('chooseCar').onclick=()=>showMenuScreen('garage');$('menuBack').onclick=()=>showMenuScreen('home');$('restart').onclick=()=>begin(true);$('mainMenu').onclick=goMainMenu;
$('pause').onclick=()=>{if(settingsOpen||typeof mapEditorActive!=='undefined'&&mapEditorActive||typeof customServiceOpen!=='undefined'&&customServiceOpen)return;if(state==='playing'||state==='wreck'&&deathElapsed>=8)openMenu('pause');else if(state==='pause')begin();};
$('pauseFull').onclick=()=> $('full').onclick();
function syncFullscreen(){const full=!!document.fullscreenElement;$('pauseFull').textContent=full?'⛶ Выйти из полноэкранного режима':'⛶ На весь экран';$('full').textContent=full?'⛶ Выйти из полноэкранного режима':'⛶ Полноэкранный режим';}
document.addEventListener('fullscreenchange',syncFullscreen);
$('full').onclick=async()=>{const status=$('fullStatus');status.textContent='';try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else status.textContent='Открой игру в отдельной вкладке браузера.';}catch{status.textContent='Полноэкранный режим недоступен в этом окне. Открой игру в браузере.';}syncFullscreen();};syncFullscreen();
const heldKeys=new Set(),heldPointers=new Map();
function syncHeldInput(){for(let key of Object.keys(input)){const active=[...heldKeys].some(code=>mapping[code]===key)||[...heldPointers.values()].includes(key);if(input[key]!==active){input[key]=active;document.querySelectorAll('[data-key="'+key+'"]').forEach(el=>el.classList.toggle('active',active));}}}
function clearInput(keepTouch=false){if(typeof survClearFire==='function')survClearFire();if(!keepTouch){heldKeys.clear();heldPointers.clear();resetJoy();}syncHeldInput();}
const mapping={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'gas',ArrowDown:'brake',KeyA:'left',KeyD:'right',KeyW:'gas',KeyS:'brake',Space:'boost',ShiftLeft:'boost',ShiftRight:'boost',KeyH:'handbrake'};
addEventListener('keydown',e=>{if(typeof mapEditorActive!=='undefined'&&mapEditorActive){if(e.code==='Escape'&&!e.repeat)closeMapEditor();return;}if(typeof customServiceOpen!=='undefined'&&customServiceOpen){if(e.code==='Escape'&&!e.repeat)closeCustomService();return;}if(settingsOpen&&e.code!=='Escape')return;if(mapping[e.code]&&state==='playing'){e.preventDefault();heldKeys.add(e.code);syncHeldInput();}if(e.code==='Escape'&&!e.repeat){if(settingsOpen){if(!hudLayoutOverlay.hidden){closeHUDLayout();return;}if(hudEditing)finishHUD(false);else closeSettings();return;}if(state==='playing'||state==='wreck'&&deathElapsed>=8)openMenu('pause');else if(state==='pause')begin();else if(state==='menu'){if(!$('onlineOverlay').hidden)$('onlineBack').click();else if(menuScreen!=='home')showMenuScreen('home');}}});
addEventListener('keyup',e=>{if(mapping[e.code]){e.preventDefault();heldKeys.delete(e.code);syncHeldInput();}});
document.querySelectorAll('[data-key]').forEach(el=>{el.addEventListener('pointerdown',e=>{if(state!=='playing'||settingsOpen||hudEditing)return;e.preventDefault();heldPointers.set(e.pointerId,el.dataset.key);try{el.setPointerCapture(e.pointerId);}catch{}syncHeldInput();});});
function releaseTouch(e){if(heldPointers.delete(e.pointerId))syncHeldInput();}
for(const event of ['pointerup','pointercancel'])addEventListener(event,releaseTouch,{capture:true});
document.querySelectorAll('[data-key]').forEach(el=>el.addEventListener('lostpointercapture',e=>{if(e.buttons===0&&e.pointerType==='mouse')releaseTouch(e);}));
addEventListener('touchend',e=>{if(e.touches.length===0&&heldPointers.size){heldPointers.clear();syncHeldInput();}},{passive:true});
addEventListener('contextmenu',e=>{if(e.target.closest?.('#controls'))e.preventDefault();});
addEventListener('blur',()=>{clearInput();if(state==='playing')openMenu('pause');});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')openMenu('pause');});
function notify(message,duration=1700){$('toast').textContent=message;$('toast').style.opacity=1;toastUntil=performance.now()+duration;}
function spark(x,y,n,color='#ffbd62',power=140){for(let i=0;i<n;i++){let a=iaVfxRand()*TAU,v=power*(.25+iaVfxRand());particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.22+iaVfxRand()*.5,max:.72,color,size:1+iaVfxRand()*3,smoke:false});}}
function smoke(x,y){particles.push({x,y,vx:(iaVfxRand()-.5)*30,vy:(iaVfxRand()-.5)*30,life:.7,max:.7,color:'#9bb1bc',size:5+iaVfxRand()*7,smoke:true});}
const tireCloud=document.createElement('canvas');tireCloud.width=tireCloud.height=64;
const tc=tireCloud.getContext('2d'),tg=tc.createRadialGradient(32,32,1,32,32,32);
tg.addColorStop(0,'rgba(215,224,228,.67)');tg.addColorStop(.42,'rgba(194,207,214,.42)');tg.addColorStop(1,'rgba(171,185,196,0)');tc.fillStyle=tg;tc.fillRect(0,0,64,64);
const blackCloud=document.createElement('canvas');blackCloud.width=blackCloud.height=64;
const bc=blackCloud.getContext('2d'),bgc=bc.createRadialGradient(32,32,1,32,32,32);bgc.addColorStop(0,'rgba(13,14,15,.84)');bgc.addColorStop(.44,'rgba(32,33,34,.52)');bgc.addColorStop(1,'rgba(39,39,39,0)');bc.fillStyle=bgc;bc.fillRect(0,0,64,64);
const iaDustCloud=document.createElement('canvas');iaDustCloud.width=iaDustCloud.height=32;{const g=iaDustCloud.getContext('2d'),grad=g.createRadialGradient(16,16,1,16,16,16);grad.addColorStop(0,'#baa17dc4');grad.addColorStop(.48,'#b99e7869');grad.addColorStop(1,'#b99e7800');g.fillStyle=grad;g.fillRect(0,0,32,32);}
function engineSmoke(c,dt){
 if(c.hp>=20)return;
 c.motorPuffs=(c.motorPuffs||0)+dt*(c.alive?4.5:5.5)*(1+(20-c.hp)/35);
 while(c.motorPuffs>=1){c.motorPuffs--;const x=c.spec.length*.29,f=Math.cos(c.a),s=Math.sin(c.a),z=(iaVfxRand()-.5)*c.spec.width*.22,life=1.05+iaVfxRand()*.65;
  particles.push({x:c.x+f*x-s*z,y:c.y+s*x+f*z,vx:c.vx*.16+(iaVfxRand()-.5)*20,vy:c.vy*.16+(iaVfxRand()-.5)*20-11,life,max:life,size:5+iaVfxRand()*5,tire:true,dark:true,engine:true,smoke:true});}
}
function tireSmoke(c,front,amount,dt){
 if(amount<.20||matchMode==='custom'&&customRun?.survival&&c.svGroundFx)return;
 const key=front?'frontPuffs':'rearPuffs';c[key]=(c[key]||0)+dt*(c.wheelSpin>.1?20:14)*amount;
 while(c[key]>=1){
  c[key]--;const fx=Math.cos(c.a),fy=Math.sin(c.a),ax=(front?1:-1)*(c.spec.length*.5*c.spec.wheelbase);
  for(let side of [-1,1]){
   const y=side*(c.spec.width*.36),life=.65+iaVfxRand()*.55;
   particles.push({x:c.x+fx*ax-fy*y,y:c.y+fy*ax+fx*y,vx:c.vx*.075-fy*side*-12+(iaVfxRand()-.5)*15,vy:c.vy*.075+fx*side*12+(iaVfxRand()-.5)*15,life,max:life,size:(c.wheelSpin>.1?5:8)+iaVfxRand()*5,tire:true,smoke:true});
  }
 }
}
function damage(c,n,attacker,impact){
  const bodyForce=n;
  if(c.sv714Stock||c.iaDesertChase)return;if(matchMode==='custom'&&customRun?.survival&&attacker===player&&c.heroTruceMap===customRun.id&&impact?.weapon)c.heroTruceUntil=0;
  if(impact?.weapon&&!impact?.sv32Fang)n*=v33WeaponFactor(c,attacker);if(matchMode==='bomb'||(onlineSession&&c.remote)||!c.alive||c.spawnShield>0&&!impact?.iaDesertHit||n<.15)return;n=n*(impact?.tankBlast?1:zoneDamageFactor(c,impact)/c.spec.armor)*(Number(settings.damageScale)||1)*(c.bossTank?.8:1);if(matchMode==='custom'&&attacker?.encounterDamage)n*=attacker.encounterDamage;if(matchMode==='highway'&&attacker?.police)n*=c.truckPlayer?.32:.56;if(matchMode==='custom'&&typeof customRun!=='undefined'&&customRun?.parts.includes('Усиленный бампер')&&c===player&&impactZone(c,impact)==='front')n*=.80;if(c.armorUntil>clock&&impactZone(c,impact)==='front')n*=.5;if(attacker?.armorUntil>clock)n*=1.2;if(matchMode==='custom'&&typeof survArmorDamage==='function'&&c.equipment)n=survArmorDamage(c,n,attacker,impact,!!impact?.weapon);if(matchMode==='custom'&&customRun?.survival)n=sv32Damage(c,n,attacker,impact);if(impact?.sv717Zombie)n=2;if(impact?.iaDesertHit)n=(c.maxHp||100)*.27;if(n<=0)return;if(matchMode==='custom'&&customRun?.survival)svHeroKillInfo(c,attacker,impact);const lost=Math.min(c.hp,n);if(c===player&&testMode)lastTestHit=lost;c.hp=Math.max(0,c.hp-n);if(matchMode==='custom'&&customRun?.survival)sv32DamageAfter(c,lost,attacker,impact);awardImpact(c,attacker,lost,impact);const panelForce=typeof iaPanelModel==='function'&&iaPanelModel(c.spec)?bodyForce:n;impactMarks(c,panelForce,impact,attacker);panelImpact(c,panelForce,impact);c.flash=.10;if(attacker&&attacker!==c){c.lastHit=attacker.id;c.lastHitAt=clock;}
  if(c===player)shake=Math.min(9,shake+n*.23);
  if(c.hp<=0){if(matchMode==='custom'&&customRun?.survival&&!impact?.weapon&&iaGameRand()<.35){c.sv713FireUntil=clock+svRand(12,24);c.sv713FireAt=clock;}c.alive=false;c.boosting=false;spark(c.x,c.y,42,'#ff8650',260);for(let i=0;i<13;i++)smoke(c.x+(iaVfxRand()-.5)*35,c.y+(iaVfxRand()-.5)*20);noteElimination(c);sportElimination(c);}
}
function aiControl(c,dt){return matchMode==='bomb'?bombAI(c,dt):sportsMode()?tacticalSportAI(c,dt):tacticalBattleAI(c,dt);}
function drive(c,controls,dt){
 c.iaBrakeDemand=Number(controls.brake)||0;
  if(!(matchMode==='custom'&&customRun?.survival)&&typeof sv32Rev==='function')sv32Rev(c,controls,dt);
  c.cool=Math.max(0,c.cool-dt);c.flash=Math.max(0,c.flash-dt);
  const steer=controls.steer??((controls.right?1:0)-(controls.left?1:0));
  c.boosting=!!controls.boost&&Number(controls.gas)>.1&&c.boost>1;
  c.boost=clamp(c.boost+(c.boosting?-33:10)*dt,0,100);
  const res=vehicleStep(c,{...controls,steer:c.truckPlayer?steer*.72:steer},dt,c===player||(typeof coopActive==="function"&&coopActive()&&c.id<2)),fx=Math.cos(c.a),fy=Math.sin(c.a);
  iaSpringPhysics(c,dt);
  if(c.sv32Burnout){c.vx*=Math.exp(-dt*25);c.vy*=Math.exp(-dt*25);c.frontSlip=Math.max(c.frontSlip,c.spec.drive==='RWD'?0:.8);c.rearSlip=Math.max(c.rearSlip,c.spec.drive==='FWD'?0:.8);}exhaustPuff(c,dt);tireSmoke(c,true,Math.max(c.frontSlip,c.sv32Burnout&&c.spec.drive!=='RWD'?.9:0),dt);tireSmoke(c,false,Math.max(c.rearSlip,c.sv32Burnout&&c.spec.drive!=='FWD'?.9:0),dt);
  if(res.speed>5&&(c.rearSlip>.36||c.frontSlip>.4||res.speed>100&&Math.abs(res.slip)>.095)&&iaVfxRand()<.74){
    const axle=c.frontSlip>c.rearSlip?1:-1;if(!(matchMode==='custom'&&customRun?.survival&&['water','grass','ice'].includes(c.sv710Surface)))skids.push({x:c.x+fx*(c.spec.length*.5*c.spec.wheelbase)*axle,y:c.y+fy*(c.spec.length*.5*c.spec.wheelbase)*axle,a:c.a,life:8,track:c.spec.width*.36,ground:matchMode==='custom'&&customRun?.survival&&['mud','dirt'].includes(c.sv710Surface)?'mud':null});
    if(skids.length>720)skids.shift();
  }

  if(c.boosting&&iaVfxRand()<.75)spark(c.x-fx*c.spec.length*.5,c.y-fy*c.spec.length*.5,2,'#61dfff',82);
}
function contactWall(c){
  const dx=Math.abs(Math.cos(c.a))*c.spec.length*.5+Math.abs(Math.sin(c.a))*c.spec.width*.5,dy=Math.abs(Math.sin(c.a))*c.spec.length*.5+Math.abs(Math.cos(c.a))*c.spec.width*.5;
  let v=0,impact=null;
  function note(speed,x,y){if(speed>v){v=speed;impact={x,y};}}
  if(c.x<M+dx){c.x=M+dx;if(c.vx<0){note(-c.vx,M,c.y);c.vx*=-.46;}}
  if(c.x>W-M-dx){c.x=W-M-dx;if(c.vx>0){note(c.vx,W-M,c.y);c.vx*=-.46;}}
  if(c.y<M+dy){c.y=M+dy;if(c.vy<0){note(-c.vy,c.x,M);c.vy*=-.46;}}
  if(c.y>H-M-dy){c.y=H-M-dy;if(c.vy>0){note(c.vy,c.x,H-M);c.vy*=-.46;}}
  if(c.x<=M+dx+.3||c.x>=W-M-dx-.3||c.y<=M+dy+.3||c.y>=H-M-dy-.3)c.wallAt=clock;
  if(v>30&&c.cool<=0){if(c===player&&testMode)lastTestSpeed=v*SPEED_KMH;damage(c,impactDamage(v)*.80,null,impact);c.cool=.22;spark(impact.x,impact.y,8);}
}
const OBS_GRID_SIZE=160,CAR_GRID_SIZE=128,OBS_GRID_THRESHOLD=16,CAR_GRID_THRESHOLD=8,OBS_GRID_PAD=24,CAR_GRID_PAD=24;
const _obsGrid=new Map(),_carGrid=new Map(),_obsBuckets=[],_carBuckets=[],_obsCandidates=[],_carCandidates=[],_capsuleCache=new Map();
let _obsGridRef=null,_obsGridLen=-1,_obsSnapX=new Float64Array(0),_obsSnapY=new Float64Array(0),_obsSnapR=new Float64Array(0),_obsSnapNC=new Uint8Array(0);
let _obsStamp=new Int32Array(0),_obsStampId=0,_carStamp=new Int32Array(0),_carStampId=0,_obsBucketUsed=0,_carBucketUsed=0;
let _carMinX=new Int32Array(0),_carMaxX=new Int32Array(0),_carMinY=new Int32Array(0),_carMaxY=new Int32Array(0),_carRad=new Float64Array(0);
function _gridKey(cx,cy){return ((cx+0x20000)&0x3ffff)*0x40000+((cy+0x20000)&0x3ffff);}
function _cmpNum(a,b){return a-b;}
function invalidateObstacleGrid(){_obsGridRef=null;_obsGridLen=-1;}
function _clearGrid(grid){grid.clear();return 0;}
function _insertGrid(grid,buckets,used,key,idx){
  let b=grid.get(key);
  if(!b){
    if(used<buckets.length){b=buckets[used];b.length=0;}
    else{b=[];buckets.push(b);}
    used++;
    grid.set(key,b);
  }
  b.push(idx);
  return used;
}
function _ensureObstacleSnapshots(len){
  if(_obsStamp.length<len){
    const cap=Math.max(len,_obsStamp.length*2||64);
    _obsStamp=new Int32Array(cap);
    _obsSnapX=new Float64Array(cap);
    _obsSnapY=new Float64Array(cap);
    _obsSnapR=new Float64Array(cap);
    _obsSnapNC=new Uint8Array(cap);
  }
}
function _rebuildObstacleGrid(){
  const len=obstacles.length;
  _obsGridRef=obstacles;_obsGridLen=len;
  _obsBucketUsed=_clearGrid(_obsGrid);
  _ensureObstacleSnapshots(len);
  for(let i=0;i<len;i++){
    const o=obstacles[i],nc=o&&o.noCollision?1:0,x=o?o.x:0,y=o?o.y:0,r=o&&o.r>0?o.r:0;
    _obsSnapX[i]=x;_obsSnapY[i]=y;_obsSnapR[i]=r;_obsSnapNC[i]=nc;
    if(!o||nc)continue;
    const minX=Math.floor((x-r)/OBS_GRID_SIZE),maxX=Math.floor((x+r)/OBS_GRID_SIZE);
    const minY=Math.floor((y-r)/OBS_GRID_SIZE),maxY=Math.floor((y+r)/OBS_GRID_SIZE);
    for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++)_obsBucketUsed=_insertGrid(_obsGrid,_obsBuckets,_obsBucketUsed,_gridKey(cx,cy),i);
  }
}
let iaObstacleReadPass=false;
function syncObstacleGrid(){
  const len=obstacles.length;
  if(iaObstacleReadPass&&_obsGridRef===obstacles&&_obsGridLen===len)return;
  if(len<OBS_GRID_THRESHOLD)return;
  if(_obsGridRef!==obstacles||_obsGridLen!==len){_rebuildObstacleGrid();return;}
  for(let i=0;i<len;i++){
    const o=obstacles[i],nc=o&&o.noCollision?1:0,x=o?o.x:0,y=o?o.y:0,r=o&&o.r>0?o.r:0;
    if(x!==_obsSnapX[i]||y!==_obsSnapY[i]||r!==_obsSnapR[i]||nc!==_obsSnapNC[i]){_rebuildObstacleGrid();return;}
  }
}
function resolveObstacleCollisions(c){
  const len=obstacles.length;
  if(len<OBS_GRID_THRESHOLD){for(let i=0;i<len;i++)collideObstacle(c,obstacles[i]);return;}
  if(_obsGridRef!==obstacles||_obsGridLen!==len)_rebuildObstacleGrid();
  const startX=c.x,startY=c.y,r=Math.max(c.spec.length*.48+4,c.spec.width*.5+9)+OBS_GRID_PAD;
  const minX=Math.floor((startX-r)/OBS_GRID_SIZE),maxX=Math.floor((startX+r)/OBS_GRID_SIZE);
  const minY=Math.floor((startY-r)/OBS_GRID_SIZE),maxY=Math.floor((startY+r)/OBS_GRID_SIZE);
  if(++_obsStampId===0x7fffffff){_obsStamp.fill(0);_obsStampId=1;}
  const stamp=_obsStampId;_obsCandidates.length=0;
  for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++){
    const b=_obsGrid.get(_gridKey(cx,cy));if(!b)continue;
    for(let k=0;k<b.length;k++){const idx=b[k];if(_obsStamp[idx]!==stamp){_obsStamp[idx]=stamp;_obsCandidates.push(idx);}}
  }
  if(_obsCandidates.length>1)_obsCandidates.sort(_cmpNum);
  for(let k=0;k<_obsCandidates.length;k++){
    const idx=_obsCandidates[k];
    collideObstacle(c,obstacles[idx]);
    if(Math.abs(c.x-startX)>OBS_GRID_PAD||Math.abs(c.y-startY)>OBS_GRID_PAD){
      for(let j=idx+1;j<len;j++)collideObstacle(c,obstacles[j]);
      return;
    }
  }
}
function _expandCarCell(i){
  const c=cars[i],r=_carRad[i];
  const minX=Math.floor((c.x-r)/CAR_GRID_SIZE),maxX=Math.floor((c.x+r)/CAR_GRID_SIZE);
  const minY=Math.floor((c.y-r)/CAR_GRID_SIZE),maxY=Math.floor((c.y+r)/CAR_GRID_SIZE);
  const oMinX=_carMinX[i],oMaxX=_carMaxX[i],oMinY=_carMinY[i],oMaxY=_carMaxY[i];
  if(minX>=oMinX&&maxX<=oMaxX&&minY>=oMinY&&maxY<=oMaxY)return;
  for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++){
    if(cx>=oMinX&&cx<=oMaxX&&cy>=oMinY&&cy<=oMaxY)continue;
    _carBucketUsed=_insertGrid(_carGrid,_carBuckets,_carBucketUsed,_gridKey(cx,cy),i);
  }
  if(minX<oMinX)_carMinX[i]=minX;if(maxX>oMaxX)_carMaxX[i]=maxX;
  if(minY<oMinY)_carMinY[i]=minY;if(maxY>oMaxY)_carMaxY[i]=maxY;
}
function resolveCarCollisions(){
  const len=cars.length;
  if(len<CAR_GRID_THRESHOLD){for(let i=0;i<len;i++)for(let j=i+1;j<len;j++)collide(cars[i],cars[j]);return;}
  _carBucketUsed=_clearGrid(_carGrid);
  if(_carStamp.length<len){
    const cap=Math.max(len,_carStamp.length*2||32);
    _carStamp=new Int32Array(cap);
    _carMinX=new Int32Array(cap);_carMaxX=new Int32Array(cap);
    _carMinY=new Int32Array(cap);_carMaxY=new Int32Array(cap);
    _carRad=new Float64Array(cap);
  }
  for(let i=0;i<len;i++){
    const c=cars[i],r=Math.max(c.spec.length,c.spec.width)*.5;
    const minX=Math.floor((c.x-r)/CAR_GRID_SIZE),maxX=Math.floor((c.x+r)/CAR_GRID_SIZE);
    const minY=Math.floor((c.y-r)/CAR_GRID_SIZE),maxY=Math.floor((c.y+r)/CAR_GRID_SIZE);
    _carRad[i]=r;_carMinX[i]=minX;_carMaxX[i]=maxX;_carMinY[i]=minY;_carMaxY[i]=maxY;
    for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++)_carBucketUsed=_insertGrid(_carGrid,_carBuckets,_carBucketUsed,_gridKey(cx,cy),i);
  }
  for(let i=0;i<len;i++){
    const a=cars[i];if(a.spawnShield>0)continue;
    const startX=a.x,startY=a.y,r=_carRad[i]+CAR_GRID_PAD;
    const minX=Math.floor((startX-r)/CAR_GRID_SIZE),maxX=Math.floor((startX+r)/CAR_GRID_SIZE);
    const minY=Math.floor((startY-r)/CAR_GRID_SIZE),maxY=Math.floor((startY+r)/CAR_GRID_SIZE);
    if(++_carStampId===0x7fffffff){_carStamp.fill(0);_carStampId=1;}
    const stamp=_carStampId;_carCandidates.length=0;
    for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++){
      const b=_carGrid.get(_gridKey(cx,cy));if(!b)continue;
      for(let k=0;k<b.length;k++){const j=b[k];if(j>i&&_carStamp[j]!==stamp){_carStamp[j]=stamp;_carCandidates.push(j);}}
    }
    if(_carCandidates.length>1)_carCandidates.sort(_cmpNum);
    for(let k=0;k<_carCandidates.length;k++){
      const j=_carCandidates[k],b=cars[j],bx0=b.x,by0=b.y;
      collide(a,b);
      if(b.x!==bx0||b.y!==by0)_expandCarCell(j);
      if(Math.abs(a.x-startX)>CAR_GRID_PAD||Math.abs(a.y-startY)>CAR_GRID_PAD){
        for(let m=j+1;m<len;m++){
          const c2=cars[m],mx0=c2.x,my0=c2.y;
          collide(a,c2);
          if(c2.x!==mx0||c2.y!==my0)_expandCarCell(m);
        }
        break;
      }
    }
  }
}
function collideObstacle(c,o){
  if(o.custom&&typeof svObstacleContact==='function')return svObstacleContact(c,o);
  let d=Math.hypot(c.x-o.x,c.y-o.y),sum=o.r+c.spec.width*.5+9;if(d>=sum)return;let nx=(c.x-o.x)/(d||1),ny=(c.y-o.y)/(d||1);if(d<.001){nx=1;ny=0;}c.x+=nx*(sum-d);c.y+=ny*(sum-d);let dot=c.vx*nx+c.vy*ny;if(typeof iaCollisionSound==='function')iaCollisionSound(c,o,c.x-nx*c.spec.width*.5,c.y-ny*c.spec.width*.5,-dot,Math.abs(c.vx*ny-c.vy*nx));if(dot<0){c.vx-=dot*1.5*nx;c.vy-=dot*1.5*ny;if(dot<-30&&c.cool<=0){if(c===player&&testMode)lastTestSpeed=-dot*SPEED_KMH;damage(c,impactDamage(-dot)*.87,null,{x:o.x+nx*o.r,y:o.y+ny*o.r});c.cool=.25;spark(c.x-nx*22,c.y-ny*22,10);}}}
function capsuleSamples(half,width){const key=half+':'+width;let arr=_capsuleCache.get(key);if(arr)return arr;if(_capsuleCache.size>64)_capsuleCache.clear();const n=Math.max(2,Math.min(8,Math.ceil(2*half/(width*.86))));arr=Array.from({length:n+1},(_,i)=>-half+2*half*i/n);_capsuleCache.set(key,arr);return arr;}
function collide(a,b){
 if(a.iaDesertChase||b.iaDesertChase)return;
  if(!a.alive&&!b.alive||a.spawnShield>0||b.spawnShield>0||onlineSession&&a.remote&&b.remote)return;
  if(matchMode==='custom'&&customRun?.survival&&!coopSurvActive()&&(a.bossTank||b.bossTank)&&sv820TankContact(a.bossTank?a:b,a.bossTank?b:a))return;
  const maxD=Math.max(a.spec.length,a.spec.width)*.5+Math.max(b.spec.length,b.spec.width)*.5+1e-4,dx0=b.x-a.x,dy0=b.y-a.y;if(dx0*dx0+dy0*dy0>maxD*maxD)return;
  let best=null;const la=(a.spec.length-a.spec.width)*.5,lb=(b.spec.length-b.spec.width)*.5,ca=Math.cos(a.a),sa=Math.sin(a.a),cb=Math.cos(b.a),sb=Math.sin(b.a),wSum=(a.spec.width+b.spec.width)*.5,saArr=capsuleSamples(la,a.spec.width),sbArr=capsuleSamples(lb,b.spec.width);
  for(let ka=0;ka<saArr.length;ka++){const ia=saArr[ka],ax=a.x+ca*ia,ay=a.y+sa*ia;for(let kb=0;kb<sbArr.length;kb++){const ib=sbArr[kb],bx=b.x+cb*ib,by=b.y+sb*ib,d=Math.hypot(bx-ax,by-ay),over=wSum-d;if(over>0&&(!best||over>best.over))best={nx:(bx-ax)/(d||1),ny:(by-ay)/(d||1),over,x:(ax+bx)*.5,y:(ay+by)*.5};}}
  if(!best)return;if(matchMode==='bomb')bombContact(a,b);let {nx,ny,over,x,y}=best;if(Math.abs(nx)+Math.abs(ny)<.01){nx=1;ny=0;}
  const movable=matchMode==='custom'&&customRun?.survival;let ma=a.alive?1/a.spec.mass:movable?.65/a.spec.mass:0,mb=b.alive?1/b.spec.mass:movable?.65/b.spec.mass:0,total=ma+mb;if(a.sv714Stock)ma=0;if(b.sv714Stock)mb=0;total=ma+mb;if(!total)return;
  a.x-=nx*over*ma/total;a.y-=ny*over*ma/total;b.x+=nx*over*mb/total;b.y+=ny*over*mb/total;
  let approach=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(typeof iaCollisionSound==='function')iaCollisionSound(a,b,x,y,approach,Math.abs((a.vx-b.vx)*ny-(a.vy-b.vy)*nx));const fanged=matchMode==='custom'&&customRun?.survival?sv32Contact(a,b,approach,{x,y}):null;if(approach<=0){if(matchMode==='custom'&&customRun?.survival&&(a.bossTank||b.bossTank))sv821TankPush(a.bossTank?a:b,a.bossTank?b:a,a.bossTank?nx:-nx,a.bossTank?ny:-ny);return;}
  const speedA=Math.hypot(a.vx,a.vy),speedB=Math.hypot(b.vx,b.vy),contact={x,y,nx,ny},speedFactors=sameZoneSpeedFactors(a,b,contact,speedA,speedB);
  let impulse=approach*1.28/total;
  a.vx-=impulse*nx*ma;a.vy-=impulse*ny*ma;b.vx+=impulse*nx*mb;b.vy+=impulse*ny*mb;
  if(matchMode==='custom'&&customRun?.survival&&(a.bossTank||b.bossTank))sv821TankPush(a.bossTank?a:b,a.bossTank?b:a,a.bossTank?nx:-nx,a.bossTank?ny:-ny);
  impactYaw(a,x,y,-impulse*nx*ma,-impulse*ny*ma);impactYaw(b,x,y,impulse*nx*mb,impulse*ny*mb);
  if(approach>30&&(onlineSession?(a.remote?b.cool<=0:a.cool<=0):a.cool<=0&&b.cool<=0)){
    if(testMode&&(a===player||b===player))lastTestSpeed=approach*SPEED_KMH;
    const base=impactDamage(approach);
    const aWasAlive=a.alive,bWasAlive=b.alive;
    // Relative closing speed, mass and armour set the base. Contact zone and the
    // same-zone 10% speed advantage are applied independently.
    if(!fanged?.has(a))damage(a,base*clamp(b.spec.mass/a.spec.mass,.65,1.65)*speedFactors.a,bWasAlive?b:null,contact);
    if(!fanged?.has(b))damage(b,base*clamp(a.spec.mass/b.spec.mass,.65,1.65)*speedFactors.b,aWasAlive?a:null,{x,y,nx:-nx,ny:-ny});
    a.cool=b.cool=.27;spark(x,y,Math.min(22,Math.ceil(approach/16)), '#ffc366',approach*.65);if(a===player||b===player)shake=Math.min(8,approach*.022);
  }
}
function update(dt){
  if(state!=='playing'&&state!=='wreck')return;iaTripTick(dt);if(onlineSession)syncRemoteCars(dt);clock+=dt;if(matchMode==='custom'&&typeof customRun!=='undefined'&&customRun){tickCustomMap(dt);return;}if(matchMode==='highway'){shake=0;if(highway&&!highway.ended){highwayTick(dt);tickHitBadges(dt);updateDebris(dt);updateHUD();}return;}if(!sportBefore(dt)){updateHUD();return;}tickHitBadges(dt);if(isTimedMatch()&&clock>=matchDuration){clock=matchDuration;if(player.alive||isDeathmatch()||deathElapsed>=8){updateHUD();finishMatch('timeout');return;}deathElapsed+=dt;if(deathElapsed>=5)$('wasted').hidden=false;updateHUD();return;}spawnTimer-=dt;shake*=Math.pow(.002,dt);
  if(rallyActive){
    for(let c of cars.slice(1))if(c.alive&&Math.hypot(c.x-W/2,c.y-H/2)<220)c.ai.arrived=true;
    if(cars.slice(1).every(c=>!c.alive||c.ai.arrived)||clock>9){rallyActive=false;for(let c of cars.slice(1)){c.ai.target=-1;c.ai.retarget=0;c.ai.stuck=0;}notify('БОЙ!');}
  }
  if(!testMode&&!onlineSession&&!sportsMode()&&matchMode!=='bomb'&&spawnTimer<=0){spawnTimer=8;if(pickups.length<6){let spots=[[W*.5,H*.5],[W*.5,H*.19],[W*.5,H*.81],[W*.14,H*.5],[W*.86,H*.5],[W*.28,H*.23],[W*.72,H*.77],[W*.28,H*.77],[W*.72,H*.23]].filter(([x,y])=>!pickups.some(p=>Math.hypot(x-p.x,y-p.y)<75)&&!cars.some(c=>Math.hypot(c.x-x,c.y-y)<75));if(spots.length){let [x,y]=spots[Math.floor(iaGameRand()*spots.length)];pickups.push({x,y,kind:(()=>{let r=iaGameRand();return r<.55?'repair':r<.78?'boost':'armor';})(),life:26});}}}
  syncObstacleGrid();
  for(let c of cars){tickVehicleExtras(c,dt);engineSmoke(c,dt);if(c.remote){if(c.alive)exhaustPuff(c,dt);continue;}if(c.alive){drive(c,c===player?mergedInput():c.testDummy?{gas:0,brake:0,steer:0}:aiControl(c,dt),dt);contactWall(c);resolveObstacleCollisions(c);}else{c.vx*=Math.pow(.0002,dt);c.vy*=Math.pow(.0002,dt);c.x+=c.vx*dt;c.y+=c.vy*dt;c.x=clamp(c.x,M+40,W-M-40);c.y=clamp(c.y,M+40,H-M-40);}}
  resolveCarCollisions();
  for(let p of pickups){p.life-=dt;for(let c of cars){if(!c.alive||Math.hypot(c.x-p.x,c.y-p.y)>40)continue;if(p.kind==='repair'&&c.hp>=99||p.kind==='boost'&&c.boost>=99)continue;if(p.kind==='repair'){let oldHp=c.hp;c.hp=Math.min(100,c.hp+32);repairMarks(c,c.hp-oldHp,oldHp);if(c===player)notify('РЕМОНТ +32%');}else if(p.kind==='armor'){c.armorUntil=clock+10;if(c===player)notify('ARMOR · 10 СЕКУНД');}else{c.boost=100;if(c===player)notify('НИТРО ЗАРЯЖЕНО');}if(c===player)playPickup(p.kind);spark(p.x,p.y,14,p.kind==='repair'?'#55ed9c':'#ffe071',85);p.life=0;break;}}
  pickups=pickups.filter(p=>p.life>0);
  updateDebris(dt);
  if(matchMode==='bomb'){bombTick();updateHUD();return;}
  respawnCars(dt);if(sportsMode()){sportAfter(dt);updateHUD();return;}updateHUD();
  if(isDeathmatch())return;
  if(!player.alive){
    if(state==='playing'){state='wreck';deathElapsed=0;clearInput();document.body.classList.add('wreck-view');$('testInfo').hidden=true;}
    else {deathElapsed+=dt;if(deathElapsed>=8){if(matchMode==='annihilation'){if(cars.filter(c=>c.alive).length<=1){finishMatch('survivor');return;}$('wasted').hidden=true;$('spectateBanner').hidden=false;document.body.classList.remove('wreck-view');document.body.classList.add('spectating');}else openMenu('lost');}else if(deathElapsed>=5)$('wasted').hidden=false;}
  }else if(matchMode==='annihilation'&&cars.filter(c=>c.alive).length===1)finishMatch('survivor');
}
function updateDebris(dt){
 moveParts(dt);
 if(!iaOptAllocs){for(let p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.2,dt);p.vy*=Math.pow(.2,dt);p.life-=dt;}particles=particles.filter(p=>p.life>0).slice(-450);for(let s of skids)s.life-=dt/2;skids=skids.filter(s=>s.life>0);return;}
 // These two arrays are owned by the active frame (not stored as map snapshots).
 const drag=Math.pow(.2,dt);let w=0;
 for(let i=0;i<particles.length;i++){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=drag;p.vy*=drag;p.life-=dt;if(p.life>0)particles[w++]=p;}
 // Keep the same newest 450 entries without a temporary filter/slice/splice array.
 const start=Math.max(0,w-450);if(start)for(let i=start;i<w;i++)particles[i-start]=particles[i];particles.length=w-start;
 w=0;for(let i=0;i<skids.length;i++){const s=skids[i];s.life-=dt/2;if(s.life>0)skids[w++]=s;}skids.length=w;
}
function updateHUD(){const speed=Math.round(Math.hypot(player.vx,player.vy)*SPEED_KMH);$('countLabel').textContent=testMode?'Режим':'В строю';$('killLabel').textContent=testMode?'Макс. км/ч':'Выбито';$('left').textContent=testMode?'ТЕСТ':cars.filter(c=>c.alive).length+'/'+cars.length;testBestSpeed=Math.max(testBestSpeed,speed);$('kills').textContent=testMode?testBestSpeed:killCount;iaHudText($('speed'),speed+' км/ч');iaHudText($('dialSpeed'),speed+' км/ч');updateMatchHUD();if(matchMode==='bomb')bombHUD();else if(matchMode==='highway')highwayHUD();else if(matchMode==='custom'&&typeof customRun!=='undefined'&&customRun)customHUD();else sportHUD();
  if(testMode)$('testTelemetry').textContent=player.spec.drive+' · Подвеска '+Math.round(player.suspension*100)+'% · Крен '+Math.round(Math.abs(player.roll||0)*12)+'° · Занос '+Math.round(Math.abs(player.slip||0)*180/Math.PI)+'° · Удар '+lastTestHit.toFixed(1)+' HP / '+Math.round(lastTestSpeed)+' км/ч';}
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function rect(x,y,w,h,r,fill,stroke,width=1){rr(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function line(x,y,x2,y2,color,width=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function circle(x,y,r,fill,stroke,width=1){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
let background=document.createElement('canvas');background.width=W;background.height=H;const old=ctx;
function generateGround(){
  let g=background.getContext('2d');g.fillStyle='#202831';g.fillRect(0,0,W,H);g.fillStyle='#2d343d';g.fillRect(M,M,W-M*2,H-M*2);
  for(let i=0;i<42000;i++){let v=iaVfxRand();g.fillStyle=v<.5?'#ffffff08':'#00000018';g.fillRect(M+iaVfxRand()*(W-M*2),M+iaVfxRand()*(H-M*2),iaVfxRand()*3+1,iaVfxRand()*2+1);}
  g.strokeStyle='#a7b4bc1a';g.lineWidth=1;for(let x=90;x<W-45;x+=104){g.beginPath();g.moveTo(x,M);g.lineTo(x,H-M);g.stroke();}for(let y=90;y<H-M;y+=104){g.beginPath();g.moveTo(M,y);g.lineTo(W-M,y);g.stroke();}
  g.strokeStyle='#d3d5ba43';g.lineWidth=3;g.setLineDash([28,16]);g.strokeRect(82,82,W-164,H-164);g.setLineDash([]);
  g.beginPath();g.arc(W/2,H/2,122,0,TAU);g.strokeStyle='#b0b7bb21';g.lineWidth=5;g.stroke();
  g.save();g.translate(W/2,H/2);g.rotate(-.12);g.font='900 51px system-ui';g.textAlign='center';g.fillStyle='#b6c1c61d';g.fillText('IMPACT ARENA',0,17);g.restore();
  g.fillStyle='#121a21';g.fillRect(0,0,W,12);g.fillRect(0,H-12,W,12);g.fillRect(0,0,12,H);g.fillRect(W-12,0,12,H);
  for(let i=M;i<W-M;i+=40){g.fillStyle='#46535e';g.fillRect(i,16,38,19);g.fillRect(i,H-35,38,19);g.fillStyle='#687782';g.fillRect(i,16,38,4);g.fillRect(i,H-34,38,4);g.fillStyle=i%80===35?'#d1a04f':'#27323d';g.fillRect(i+3,23,31,8);g.fillRect(i+3,H-27,31,8);}
  for(let i=M;i<H-M;i+=38){g.fillStyle='#45525e';g.fillRect(16,i,19,36);g.fillRect(W-35,i,19,36);g.fillStyle='#71808a';g.fillRect(16,i,4,36);g.fillRect(W-35,i,4,36);g.fillStyle=i%76===35?'#d1a04f':'#27323d';g.fillRect(23,i+3,8,29);g.fillRect(W-27,i+3,8,29);}
  g.strokeStyle='#bac5cc';g.globalAlpha=.2;g.lineWidth=2;g.strokeRect(M,M,W-M*2,H-M*2);g.globalAlpha=1;
}
generateGround();
function drawObstacle(o){if(o.kind){drawArenaObject(o);return;}
  if(settings.gfxShadows!==false&&!iaSolarMaskReady)circle(o.x+5,o.y+7,o.r+4,'#0a111988');circle(o.x,o.y,o.r+2,'#111820','#65717c',2);circle(o.x,o.y,o.r-3,'#2e373e','#0a1015',3);circle(o.x,o.y,o.r-13,'#16212a','#61727b',3);
  for(let i=0;i<8;i++){let a=i*TAU/8;line(o.x+Math.cos(a)*(o.r-9),o.y+Math.sin(a)*(o.r-9),o.x+Math.cos(a)*(o.r-3),o.y+Math.sin(a)*(o.r-3),'#66727c',3);}
  circle(o.x,o.y,7,'#b38a47','#d8bd77',2);
}
function drawPickup(p){let r=17+Math.sin(performance.now()/180)*2,col=p.kind==='repair'?'#51f4a2':p.kind==='armor'?'#a5b6d2':'#ffca62';ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=.24;circle(0,0,r+10,col);ctx.globalAlpha=1;rect(-16,-16,32,32,6,'#122923',col,2);if(p.kind==='repair'){rect(-3,-10,6,20,1,col);rect(-10,-3,20,6,1,col);}else if(p.kind==='armor'){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-10,-10);ctx.lineTo(10,-10);ctx.lineTo(8,5);ctx.lineTo(0,12);ctx.lineTo(-8,5);ctx.closePath();ctx.fill();}else{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(3,-12);ctx.lineTo(-7,1);ctx.lineTo(-1,1);ctx.lineTo(-4,12);ctx.lineTo(9,-3);ctx.lineTo(2,-3);ctx.closePath();ctx.fill();}ctx.restore();}
function getCarSprite(c){
 const key=[c.spec.shape,c.spec.length,c.spec.width,c.color,c.alive,c.damageVersion,c.barDetached].join('|');
 if(c.sprite?.key===key&&c.sprite.image?.width>0&&!c.sprite.lost){
  const sp=c.sprite,now=performance.now();
  if(sp.bitmap)return {...sp,image:sp.bitmap};
  if(now-(sp.checked||0)<1200||c!==player)return sp;
  sp.checked=now;try{const g=sp.image.getContext('2d');if(!g.isContextLost?.()&&g.getImageData(sp.image.width>>1,sp.image.height>>1,1,1).data[3]>0)return sp;}catch{}
 }
 c.sprite?.bitmap?.close?.();
 const padding=9,w=c.spec.length+padding*2,h=c.spec.width+padding*2,scale=2.6;
 const image=document.createElement('canvas');image.width=Math.ceil(w*scale);image.height=Math.ceil(h*scale);
 const g=image.getContext('2d',{willReadFrequently:true});g.translate(image.width/2,image.height/2);g.scale(scale,scale);
 paintVehicle(g,c.spec,c.color,c.hp,c.alive,false,false,false,c.marks,true);
 const sp=c.sprite={key,image,w:image.width/scale,h:image.height/scale,checked:performance.now(),lost:false};
 image.addEventListener?.('contextlost',()=>{sp.lost=true;});image.addEventListener?.('contextrestored',()=>{sp.lost=true;});
 if(c===player&&typeof createImageBitmap==='function')createImageBitmap(image).then(b=>{if(c.sprite===sp&&!sp.lost)sp.bitmap=b;else b.close();}).catch(()=>{});
 return sp;
}
function iaWheelGeometry(c){
 const B=c.spec.width/2,L=c.spec.length/2,suv=c.spec.bodyClass==='suv',truck=c.spec.bodyClass==='pickup'&&c.spec.shape!=='granada',van=c.spec.bodyClass==='van',focus=c.spec.shape==='focus';
 let len=suv?21:truck?19:van?18:focus?17:16,w=suv?9:truck||van?8:7;
 const big=!!(c.sv32Bigfoot||c.equipment?.wheels?.id==='bigfootWheels');
 if(big){len*=1.6;w*=1.8;}
 return {B,L,len,w,big,rear:-L*c.spec.wheelbase,front:L*c.spec.wheelbase,track:B-w*.52+(big?w*.6:0)};
}
// Visible unsprung suspension connects the exact wheel centres to the sprung
// chassis pivots. It is cosmetic: the tyre positions and simulation stay unchanged.
function iaDrawSuspension(g,c,wh){
 const {B,w,big,rear,front,track}=wh,steer=c.steerAngle||0;
 if(!big&&Math.abs(c.roll||0)+Math.abs(c.pitch||0)<.025&&Math.abs(steer)<.04&&!c.marks?.length)return;
 const d=sprungGeometry(c),heavy=['pickup','suv','van','special'].includes(c.spec.bodyClass),pivot=(x,y)=>d.project(x,y,d.rocker+1.8),hub=(x,side,a=0)=>[x+Math.sin(a)*side*w*.28,side*(track-Math.cos(a)*w*.28)];
 const axle=(x,a,solid)=>{const h0=hub(x,-1,a),h1=hub(x,1,a),center=pivot(x,0);
  g.beginPath();g.moveTo(...h0);if(!solid)g.lineTo(...center);g.lineTo(...h1);g.strokeStyle='#12191d';g.lineWidth=heavy?4.6:3.5;g.stroke();g.strokeStyle='#58626a';g.lineWidth=heavy?2.3:1.7;g.stroke();
  if(solid||c.spec.drive==='AWD'||(x===front?c.spec.drive==='FWD':c.spec.drive==='RWD')){
   const cx=solid?x:center[0],cy=solid?0:center[1];g.beginPath();g.ellipse(cx,cy,heavy?4.4:3.3,heavy?3.1:2.3,0,0,TAU);g.fillStyle='#363e44';g.fill();g.strokeStyle='#161e23';g.lineWidth=.8;g.stroke();
  }
 };
 g.save();g.lineCap='round';g.lineJoin='round';
 axle(rear,0,heavy);axle(front,steer,false);
 // Rear locating links and front double wishbones / steering tie rods.
 g.beginPath();
 for(const side of [-1,1]){
  const back=hub(rear,side),rearPivot=pivot(rear+wh.len*.55,side*B*.53);
  g.moveTo(...rearPivot);g.lineTo(...back);
  if(!heavy){g.moveTo(...pivot(rear-wh.len*.27,side*B*.43));g.lineTo(...back);}
  const f=hub(front,side,steer),p0=pivot(front-wh.len*.35,side*B*.43),p1=pivot(front+wh.len*.32,side*B*.43);
  g.moveTo(...p0);g.lineTo(...f);g.lineTo(...p1);
  g.moveTo(...pivot(front-wh.len*.26,side*B*.20));g.lineTo(f[0]-wh.len*.13*Math.cos(steer),f[1]-wh.len*.13*Math.sin(steer));
 }
 g.strokeStyle='#151d22';g.lineWidth=heavy?3.4:2.8;g.stroke();g.strokeStyle='#69747a';g.lineWidth=heavy?1.6:1.25;g.stroke();g.restore();
}
function drawWheels(c,g=ctx){
 const wh=iaWheelGeometry(c),{len,w,rear,front,track}=wh;
 iaDrawSuspension(g,c,wh);
 for(let x of [rear,front])for(let side of [-1,1]){
   g.save();const a=x===front?c.steerAngle||0:0;g.translate(x,side*track);g.rotate(a);
   g.beginPath();g.roundRect(-len/2,-w/2,len,w,2);g.fillStyle='#080d11';g.fill();g.strokeStyle='#3c4b54';g.lineWidth=.8;g.stroke();g.beginPath();g.roundRect(-len*.29,-w/2+2,len*.58,Math.max(2,w-4),1.6);g.fillStyle='#303c44';g.fill();
   for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*2.3,-w/2+1);g.lineTo(i*2.3,w/2-1);g.strokeStyle='#53616a88';g.lineWidth=.7;g.stroke();}
   g.restore();
 }
}
// A small transparent layer holds just the player's drawn vehicle (not its ground shadow).
// The same rendered pixels cut the night mask; no guessed ellipse, no second body render.
const iaPlayerLayer={canvas:document.createElement('canvas'),transform:null,w:0,h:0},iaMateLayer={canvas:document.createElement('canvas'),transform:null,w:0,h:0},iaStoryLayer={canvas:document.createElement('canvas'),transform:null,w:0,h:0};
function iaDrawCarBody(g,c){
  drawWheels(c,g);
  const sprite=getCarSprite(c);
  drawSprungCar(g,c,sprite,performance.now());if(!iaPanelModel(c.spec)&&c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3){const d=sprungGeometry(c);g.fillStyle='#fff8db';for(const y of [-d.B*.53,d.B*.53]){const p=d.project(-d.L+1,y,d.belt);g.fillRect(p[0]-1.5,p[1]-2,3,4);}}drawVehicleExtras(g,c);
  if(c.boosting){let L=c.spec.length/2;g.fillStyle='#72eaff';g.beginPath();g.moveTo(-L,-5);g.lineTo(-L-17-iaVfxRand()*12,0);g.lineTo(-L,5);g.fill();}
}
const iaSolarCarLayer={canvas:document.createElement('canvas'),transform:null,w:0,h:0};
function iaDrawPlayerNightBody(c,l=iaPlayerLayer,reveal=true){
 const img=l.canvas,s=clamp(Math.ceil(view.s*view.dpr*2)/2,1,4);
 const w=Math.ceil((c.spec.length+110)*s),h=Math.ceil((c.spec.width+110)*s);
 if(img.width!==w||img.height!==h){img.width=w;img.height=h;}
 const g=img.getContext('2d');if(!g||g.isContextLost?.()){l.canvas=document.createElement('canvas');l.transform=null;iaDrawCarBody(ctx,c);return;}g.globalAlpha=1;g.globalCompositeOperation='source-over';g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(s,0,0,s,w/2,h/2);
 iaDrawCarBody(g,c);iaSolarShadeLayer(g,c);
 l.w=w/s;l.h=h/s;l.transform=reveal?ctx.getTransform():null;
 ctx.drawImage(img,-l.w/2,-l.h/2,l.w,l.h);
}
function iaRevealPlayerBody(q,scale){
 for(const l of [iaPlayerLayer,iaMateLayer,iaStoryLayer]){const t=l.transform;if(!t)continue;
 // Use the precise transform, including camera shake, and preserve actual sprite alpha.
 const f=scale/view.dpr;q.save();q.setTransform(t.a*f,t.b*f,t.c*f,t.d*f,t.e*f,t.f*f);q.globalAlpha=.94;
 q.translate(-l.w/2,-l.h/2);q.drawImage(l.canvas,0,0,l.w,l.h);q.restore();}
}
function iaDrawCarTag(c){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(-view.rotation);let y=-c.spec.length*.48-8;rect(-25,y,50,5,2,'#121c24');rect(-25,y,50*c.hp/(c.maxHp||100),5,2,matchMode==='football'?(c.team?'#ef665b':'#62a8ff'):c===player?'#61e6fa':c.coopHuman?'#81f3a9':c.hp<35?'#ff6b61':'#dbd8bd');if(c.v33BlindUntil>clock||c.v33PanicUntil>clock||c.sv32Scared)v33StatusIcon(ctx,c,y-10);if(c===player||c.testDummy||c.coopHuman){ctx.font='800 13px system-ui';ctx.textAlign='center';ctx.fillStyle=c===player?'#b7f5ff':'#d8d6ca';ctx.fillText(c.testDummy?'МИШЕНЬ':c===player?'ТЫ':'НАПАРНИК',0,y-7);}ctx.restore();}
function iaDrawTruckTag(c){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(-view.rotation);const y=-c.spec.length*.48-9;rect(-25,y,50,5,2,'#121c24');rect(-25,y,50*c.hp/(c.maxHp||100),5,2,'#61e6fa');ctx.font='800 12px system-ui';ctx.fillStyle='#b7f5ff';ctx.textAlign='center';ctx.fillText('ТЫ',0,y-7);ctx.restore();}
const iaNightTags=[];
function iaDrawNightTags(list,jx,jy){
 if(!v34NightBars())return;
 ctx.save();iaWorldViewTransform(ctx,jx,jy);for(const c of list){if(!c.alive||c.traffic||c.tanker||c.sv32Gone)continue;if(c.bossTank)sv25DrawTankTag(ctx,c);else if(c.truck){if(c===player)iaDrawTruckTag(c);}else iaDrawCarTag(c);}ctx.restore();
}
function drawCar(c){
 if(c.bossTank){sv25DrawTank(ctx,c);return;}if(c.tanker){sv25DrawTanker(ctx,c);return;}
  if(c.truck){drawHighwayTruck(ctx,c);if(c===player&&c.alive&&!v34NightBars())iaDrawTruckTag(c);return;}
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
  if(c.spawnShield>0&&c!==player&&!c.sv717Wagon){ctx.beginPath();ctx.ellipse(0,0,c.spec.length/2+13,c.spec.width/2+13,0,0,TAU);ctx.strokeStyle='#89ecffb0';ctx.lineWidth=3;ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);}
  v33CarShadow(ctx,c);
  if(c.iaBumpZ>0){const z=c.iaBumpZ;ctx.scale(1+z*.012,1+z*.012);}
  if((c===player||c.sv717Wagon||typeof csvIsPartner==='function'&&csvIsPartner(c))&&matchMode==='custom'&&customRun?.survival&&v33Darkness()>.01)iaDrawPlayerNightBody(c,c===player?iaPlayerLayer:c.sv717Wagon?iaStoryLayer:iaMateLayer);else if(iaSolarMayShade(c))iaDrawPlayerNightBody(c,iaSolarCarLayer,false);else iaDrawCarBody(ctx,c);
  ctx.restore();
  if(!v34NightBars()&&c.alive&&!c.traffic)iaDrawCarTag(c);
}
// Cache the opaque minimap base and explored cells at the ORIGINAL pixel
// dimensions, only when the map fits without scrolling. Dynamic markers stay live.
let iaMiniBase=null;
function iaMiniMapBase(g,w,h,s,ox,oy){
 const r=customRun,m=r?.map,set=r?.discovered?.[r.id];
 if(!iaOptMinimap||matchMode!=='custom'||!r?.survival||m.builtin||m.v34Highway||!set||trackNodes.length||arenaKey==='stadium'||W*s>w||H*s>h)return false;
 let c=iaMiniBase;
 if(!c||c.map!==m||c.cells!==m.cells||c.set!==set||c.w!==w||c.h!==h||c.s!==s||c.ox!==ox||c.oy!==oy||c.count>set.size){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const q=cv.getContext('2d');
  q.fillStyle='#101923';q.fillRect(0,0,w,h);q.strokeStyle='#567182';q.lineWidth=2;q.strokeRect(ox,oy,W*s,H*s);
  c=iaMiniBase={cv,q,map:m,cells:m.cells,set,w,h,s,ox,oy,count:0};
 }
 if(c.count!==set.size){
  const cols=mapDims(m).cols,q=c.q,size=MAP_CELL*s+.3;let n=0;
  for(const i of set){if(n++<c.count)continue;const x=i%cols,y=Math.floor(i/cols);q.fillStyle=MAP_SURFACES[m.cells[i]]?.[1]||'#2d3f35';q.fillRect(ox+x*MAP_CELL*s,oy+y*MAP_CELL*s,size,size);}
  c.count=set.size;
 }
 g.drawImage(c.cv,0,0);g.strokeStyle='#567182';g.lineWidth=2;g.fillStyle=c.q.fillStyle;return true;
}
function renderMap(visibleCars=null){
  if(matchMode==='highway'){drawHighwayMap();return;}
  const g=mapCtx,w=mapCanvas.width,h=mapCanvas.height,s=Math.min((w-12)/W,(h-12)/H)*miniMapZoom,ox=W*s<=w?(w-W*s)/2:clamp(w/2-player.x*s,w-W*s,0),oy=H*s<=h?(h-H*s)/2:clamp(h/2-player.y*s,h-H*s,0);
  const cachedBase=iaMiniMapBase(g,w,h,s,ox,oy);if(!cachedBase){g.clearRect(0,0,w,h);g.fillStyle='#101923';g.fillRect(0,0,w,h);g.strokeStyle='#567182';g.lineWidth=2;g.strokeRect(ox,oy,W*s,H*s);}
  if(trackNodes.length){g.save();g.lineJoin=g.lineCap='round';g.beginPath();trackNodes.forEach((p,i)=>i?g.lineTo(ox+p.x*s,oy+p.y*s):g.moveTo(ox+p.x*s,oy+p.y*s));g.closePath();g.strokeStyle='#c0c6b8';g.lineWidth=Math.max(4,trackWidth*2*s+2);g.stroke();g.strokeStyle='#4f5964';g.lineWidth=Math.max(3,trackWidth*2*s);g.stroke();g.strokeStyle='#e6dfbd';g.setLineDash([3,4]);g.lineWidth=1;g.stroke();g.setLineDash([]);const p=trackNodes[0],q=trackNodes[1],a=Math.atan2(q.y-p.y,q.x-p.x),x=ox+p.x*s,y=oy+p.y*s;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(x-Math.sin(a)*trackWidth*s,y+Math.cos(a)*trackWidth*s);g.lineTo(x+Math.sin(a)*trackWidth*s,y-Math.cos(a)*trackWidth*s);g.stroke();g.restore();}
  if(arenaKey==='stadium'){const f=fieldInset();g.fillStyle='#315238';g.fillRect(ox+f*s,oy+f*s,(W-2*f)*s,(H-2*f)*s);g.strokeStyle='#bed9b3';g.lineWidth=1;g.strokeRect(ox+f*s,oy+f*s,(W-2*f)*s,(H-2*f)*s);g.beginPath();g.moveTo(ox+W/2*s,oy+f*s);g.lineTo(ox+W/2*s,oy+(H-f)*s);g.stroke();if(sportBall){g.fillStyle='#fff';g.beginPath();g.arc(ox+sportBall.x*s,oy+sportBall.y*s,3.5,0,TAU);g.fill();}}
  if(matchMode==='custom'&&typeof customRun!=='undefined'&&customRun)drawCustomMinimap(g,s,ox,oy,cachedBase);
  g.fillStyle='#52616d';for(let o of obstacles){if(typeof svExplored==='function'&&matchMode==='custom'&&customRun?.survival&&!svExplored(o.x,o.y))continue;g.beginPath();g.arc(ox+o.x*s,oy+o.y*s,Math.max(2,o.r*s),0,TAU);g.fill();}
  for(let p of pickups){if(typeof svExplored==='function'&&matchMode==='custom'&&customRun?.survival&&!svExplored(p.x,p.y))continue;if(matchMode==='custom'&&customRun?.survival&&!sv29PointVisible(p.x,p.y))continue;g.fillStyle=p.kind==='repair'?'#53f19f':'#ffcb55';g.fillRect(ox+p.x*s-3,oy+p.y*s-3,6,6);}
  g.strokeStyle='#93b6c85c';g.lineWidth=1;g.beginPath();for(let [i,x,y] of [[0,-view.w/2,-view.h/2],[1,view.w/2,-view.h/2],[2,view.w/2,view.h/2],[3,-view.w/2,view.h/2]]){const ca=Math.cos(-view.rotation),sa=Math.sin(-view.rotation),wx=view.cx+(x*ca-y*sa)/view.s,wy=view.cy+(x*sa+y*ca)/view.s;i?g.lineTo(ox+wx*s,oy+wy*s):g.moveTo(ox+wx*s,oy+wy*s);}g.closePath();g.stroke();
  for(let c of cars){if(!c.alive)continue;if(c!==player&&!(typeof csvIsPartner==='function'&&csvIsPartner(c))&&matchMode==='custom'&&customRun?.survival&&!(iaOptHud&&visibleCars?visibleCars.includes(c):svVisibility(player,c)))continue;g.beginPath();g.arc(ox+c.x*s,oy+c.y*s,c===player?5.5:3.8,0,TAU);g.fillStyle=c===player?'#62e8ff':c.coopHuman?'#81f3a9':c.faction&&typeof SV_FACTIONS!=='undefined'?SV_FACTIONS[c.faction]?.color||'#ff795c':'#ff795c';g.fill();if(c===player){g.strokeStyle='#edfbff';g.lineWidth=1.4;g.stroke();g.beginPath();g.moveTo(ox+c.x*s,oy+c.y*s);g.lineTo(ox+c.x*s+Math.cos(c.a)*12,oy+c.y*s+Math.sin(c.a)*12);g.stroke();}}
  if(matchMode==='bomb'&&bombState?.holder?.alive){const c=bombState.holder,x=ox+c.x*s,y=oy+c.y*s,pulse=.5+.5*Math.sin(performance.now()*.011);g.save();g.fillStyle='#ff592b';g.beginPath();g.arc(x,y,4.5,0,TAU);g.fill();g.strokeStyle='rgba(255,220,96,'+(.55+pulse*.45)+')';g.lineWidth=2+pulse;g.beginPath();g.arc(x,y,7+pulse*4,0,TAU);g.stroke();g.font='900 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#111820';g.fillText('!',x,y+.5);g.restore();}

}
function iaParticleInView(x,y,r,rView){const dx=x-view.cx,dy=y-view.cy,lim=rView+Math.abs(r)+2;return dx*dx+dy*dy<=lim*lim;}
// The physics wall is M, not the outer background bitmap. 10 metres in
// the same scale as speed/distance HUD. Keep the effect visual only.
const IA_EDGE_FADE=10*3.6/SPEED_KMH;
const iaEdgeView={l:0,r:0,t:0,b:0,visible:false};
let iaEdgeTextures=null;
function iaPrepareEdgeView(jx,jy){
 const e=iaEdgeView;e.visible=false;
 if(settings.cameraSafeEdges===false||matchMode==='highway')return;
 const co=view.rotation?Math.abs(Math.cos(view.rotation)):1,si=view.rotation?Math.abs(Math.sin(view.rotation)):0;
 const hw=(view.w*co+view.h*si)/(2*view.s)+Math.abs(jx)/view.s+2;
 const hh=(view.w*si+view.h*co)/(2*view.s)+Math.abs(jy)/view.s+2;
 e.l=view.cx-hw;e.r=view.cx+hw;e.t=view.cy-hh;e.b=view.cy+hh;
 e.visible=e.l<M||e.r>W-M||e.t<M||e.b>H-M;
}
function iaWorldViewTransform(g,jx,jy){
 if(settings.cameraMode==='follow'||matchMode==='highway'){
  g.translate(view.w/2,view.h/2);g.rotate(view.rotation);g.scale(view.s,view.s);g.translate(-view.cx,-view.cy);
 }else{g.translate(view.x+jx,view.y+jy);g.scale(view.s,view.s);}
}
// Extend only the visible edge pixels of the existing baked map into the
// narrow exterior band. No extra map-sized texture and no change to scenery.
function iaDrawEdgeApron(g){
 const e=iaEdgeView,d=IA_EDGE_FADE-M;if(!e.visible||d<=0)return;
 const bw=background.width,bh=background.height;
 const L=e.l<0,R=e.r>W,T=e.t<0,B=e.b>H;
 if(L)g.drawImage(background,0,0,1,bh,-d,0,d,H);
 if(R)g.drawImage(background,bw-1,0,1,bh,W,0,d,H);
 if(T)g.drawImage(background,0,0,bw,1,0,-d,W,d);
 if(B)g.drawImage(background,0,bh-1,bw,1,0,H,W,d);
 if(L&&T)g.drawImage(background,0,0,1,1,-d,-d,d,d);
 if(R&&T)g.drawImage(background,bw-1,0,1,1,W,-d,d,d);
 if(L&&B)g.drawImage(background,0,bh-1,1,1,-d,H,d,d);
 if(R&&B)g.drawImage(background,bw-1,bh-1,1,1,W,H,d,d);
}
function iaEdgeTexture(vertical,reverse){
 const c=document.createElement('canvas');c.width=vertical?1:256;c.height=vertical?256:1;
 const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,vertical?0:256,vertical?256:0);
 grad.addColorStop(0,reverse?'#0000':'#000');grad.addColorStop(1,reverse?'#000':'#0000');
 g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);return c;
}
function iaDrawEdgeFade(g,jx,jy){
 const e=iaEdgeView;if(!e.visible)return;
 const d=IA_EDGE_FADE,x0=M,x1=W-M,y0=M,y1=H-M,w=e.r-e.l,h=e.b-e.t;
 const tx=iaEdgeTextures??(iaEdgeTextures=[iaEdgeTexture(false,false),iaEdgeTexture(false,true),iaEdgeTexture(true,false),iaEdgeTexture(true,true)]);
 g.save();iaWorldViewTransform(g,jx,jy);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';
 if(e.l<x0){if(e.l<x0-d)g.fillRect(e.l,e.t,x0-d-e.l,h);if(e.r>x0-d)g.drawImage(tx[0],x0-d,e.t,d,h);}
 if(e.r>x1){if(e.r>x1+d)g.fillRect(x1+d,e.t,e.r-x1-d,h);if(e.l<x1+d)g.drawImage(tx[1],x1,e.t,d,h);}
 if(e.t<y0){if(e.t<y0-d)g.fillRect(e.l,e.t,w,y0-d-e.t);if(e.b>y0-d)g.drawImage(tx[2],e.l,y0-d,w,d);}
 if(e.b>y1){if(e.b>y1+d)g.fillRect(e.l,y1+d,w,e.b-y1-d);if(e.t<y1+d)g.drawImage(tx[3],e.l,y1,w,d);}
 g.restore();
}
function render(now){
  const sightPass=iaOptCombat&&matchMode==='custom'&&customRun?.survival;
  if(sightPass)v34BeginPass();try{
  iaPlayerLayer.transform=iaMateLayer.transform=iaStoryLayer.transform=null;iaShadowFrameBegin();iaPoolFrameBegin();
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);ctx.fillStyle='#0b1017';ctx.fillRect(0,0,view.w,view.h);
  let jx=state==='playing'&&matchMode!=='highway'?(iaVfxRand()-.5)*shake:0,jy=state==='playing'&&matchMode!=='highway'?(iaVfxRand()-.5)*shake:0;if(settings.cameraSafeEdges!==false||(settings.cameraYOffset||0)>0){jx=clamp(jx,-view.w*.02,view.w*.02);jy=clamp(jy,-view.h*.02,view.h*.02);}
  let iaDetail=iaPerfPhaseStart();iaPrepareEdgeView(jx,jy);ctx.save();iaWorldViewTransform(ctx,jx,jy);if(matchMode==='highway')drawHighway(ctx);else{iaDrawEdgeApron(ctx);ctx.drawImage(background,0,0,W,H);}if(matchMode==='custom'&&customRun?.survival){sv79DrawSnow(ctx);sv710DrawTracks(ctx);svHeroDrawTrail(ctx);if(customRun.map.sv717Grave)sv718DrawTracks(ctx,customRun.map);}iaPerfPhaseEnd(14,iaDetail);iaDetail=iaPerfPhaseStart();if(matchMode==='custom'&&customRun?.survival&&typeof sv29Reflections==='function')sv29Reflections(ctx,now);iaPerfPhaseEnd(10,iaDetail);let iaPhase=iaPerfPhaseStart();v33WorldEffects(ctx,now);iaPerfPhaseEnd(0,iaPhase);
  const skidViewR=Math.hypot(view.w,view.h)/(2*view.s)+Math.hypot(jx,jy)/view.s+2;
  for(let s of skids){const r=skidViewR+(s.track||17)+12,dx=s.x-view.cx,dy=s.y-view.cy;if(dx*dx+dy*dy>r*r)continue;ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);ctx.globalAlpha=Math.min(.36,s.life*.10);let tr=s.track||17;const ink=s.ground==='mud'?'#463621':'#05090d';rect(-5,-tr-2,13,4,1,ink);rect(-5,tr-2,13,4,1,ink);ctx.restore();}
  if(testMode){ctx.save();ctx.strokeStyle='#93c9d27c';ctx.lineWidth=2;ctx.setLineDash([16,10]);ctx.beginPath();ctx.moveTo(W*.12,H*.67);ctx.lineTo(W*.86,H*.67);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#a0c3cc80';ctx.font='800 26px system-ui';ctx.textAlign='center';ctx.fillText('СЛАЛОМ',W*.43,H*.23);ctx.fillText('РАЗГОН / ТАРАН',W*.50,H*.60);ctx.restore();}
  iaDetail=iaPerfPhaseStart();v34PrepareFxLights();iaNightTags.length=0;const visibleCars=matchMode==='custom'&&customRun?.survival?svVisibleCars(v34NightBars()?iaNightTags:null):cars,drawCars=v34RenderCars(visibleCars);iaPerfChupaVisible(drawCars);iaPerfPhaseEnd(13,iaDetail);ctx.save();ctx.beginPath();if(matchMode==='highway'){const span=Math.hypot(view.w,view.h)/view.s;ctx.rect(view.cx-span,view.cy-span,span*2,span*2);}else ctx.rect(M,M,W-M*2,H-M*2);ctx.clip();iaPhase=iaPerfPhaseStart();iaSolarPrepare(ctx,drawCars);if(matchMode==='custom'&&customRun?.survival){sv32EventDraw(ctx);sv32GroundLights(ctx);}else visibleCars.forEach(c=>drawHeadlights(ctx,c,now));iaPerfPhaseEnd(1,iaPhase);ctx.restore();iaDetail=iaPerfPhaseStart();if(matchMode==='custom'&&typeof customRun!=='undefined'&&customRun)drawCustomMap(ctx);if(matchMode==='custom'&&customRun?.survival){sv716SceneGround(ctx);sv717Ground(ctx);}if(iaOptAllocs){for(const o of obstacles)if(!o.custom)drawObstacle(o);for(const p of pickups)drawPickup(p);}else{obstacles.filter(o=>!o.custom).forEach(drawObstacle);pickups.forEach(drawPickup);}if(matchMode==='custom'&&customRun?.survival)iaDesertDrawSkids(ctx,customRun.map);drawParts(ctx);iaPerfPhaseEnd(11,iaDetail);iaPhase=iaPerfPhaseStart();if(iaOptAllocs){for(const c of drawCars)if(!c.alive)drawCar(c);for(const c of drawCars)if(c.alive)drawCar(c);}else{drawCars.filter(c=>!c.alive).forEach(drawCar);drawCars.filter(c=>c.alive).forEach(drawCar);}iaPerfPhaseEnd(2,iaPhase);if(matchMode==='custom'&&customRun?.survival){sv25Overlay(ctx);sv27DrawWorld(ctx);if(typeof sv29DrawWorld==='function')sv29DrawWorld(ctx);sv32DrawWorld(ctx);v34DrawPeople(ctx);v34DrawCanopies(ctx);iaDetail=iaPerfPhaseStart();v34SurfaceLights(ctx);iaPerfPhaseEnd(12,iaDetail);}if(matchMode==='custom'&&customRun?.survival)svGhosts(ctx,drawCars);if(matchMode==='custom'&&customRun?.survival)sv711DrawDust(ctx);drawSport();drawBomb(now);if(matchMode==='custom'&&typeof drawSurvivalWorld==='function')drawSurvivalWorld(ctx);
  for(let p of particles){
    if(p.ground==='splash'){const r=p.size*(1+(1-p.life/p.max)*1.3);if(!iaParticleInView(p.x,p.y,r,skidViewR))continue;ctx.globalAlpha=clamp(p.life/p.max,0,1)*.8;circle(p.x,p.y,r,p.color);}
    else if(p.ground==='dust'){const r=p.size*(1+(1-p.life/p.max)*2.2);if(!iaParticleInView(p.x,p.y,r,skidViewR))continue;ctx.globalAlpha=clamp(p.life/p.max,0,1)*.85;ctx.drawImage(iaDustCloud,p.x-r,p.y-r,2*r,2*r);}
    else if(p.tire){const r=p.size*(1+(1-p.life/p.max)*1.75);if(iaOptAllocs&&!iaParticleInView(p.x,p.y,r*Math.SQRT2,skidViewR))continue;ctx.globalAlpha=clamp(p.life/p.max,0,1)*(p.engine?.75:p.exhaust?(p.dark?.64:.23):.76);ctx.drawImage(p.dark?blackCloud:tireCloud,p.x-r,p.y-r,r*2,r*2);}
    else{const r=p.size*(p.smoke?1+(1-p.life)*1.3:1);if(iaOptAllocs&&!iaParticleInView(p.x,p.y,r,skidViewR))continue;ctx.globalAlpha=clamp(p.life/p.max,0,1)*(p.smoke?.35:1);circle(p.x,p.y,r,p.color);}
  }ctx.globalAlpha=1;ctx.restore();svLaserFrame=matchMode==='custom'&&customRun?.survival?svLaserTrace(player):null;iaPhase=iaPerfPhaseStart();if(typeof svEnvironmentRender==='function'&&matchMode==='custom'&&customRun?.survival&&customRun.map.mystery?.phase!=='running'&&!customRun.heroIntro)svEnvironmentRender(ctx,now);if(v34NightBars()&&v34FxLights.length){ctx.save();iaWorldViewTransform(ctx,jx,jy);v34SightClip(ctx,true);survDrawFx(ctx,v34FxLights);ctx.restore();}if(svLaserFrame){ctx.save();iaWorldViewTransform(ctx,jx,jy);svDrawLaser(ctx,svLaserFrame);ctx.restore();}if(matchMode==='custom'&&customRun?.survival){ctx.save();iaWorldViewTransform(ctx,jx,jy);sv710DrawSilhouettes(ctx,drawCars);sv717EyeDraw(ctx,visibleCars);if(customRun.map.sv717Grave){sv717GlyphGlow(ctx);sv718DrawBursts(ctx,customRun.map);}ctx.restore();}if(matchMode==='custom'&&customRun?.survival){ctx.save();iaWorldViewTransform(ctx,jx,jy);iaDesertDrawWarning(ctx);ctx.restore();}iaDrawNightTags(iaNightTags,jx,jy);iaDrawEdgeFade(ctx,jx,jy);if(matchMode==='custom'&&customRun?.survival)sv717Flash(ctx);iaPerfPhaseEnd(3,iaPhase);iaPhase=iaPerfPhaseStart();let hudPhase=iaPerfPhaseStart();renderMap(visibleCars);iaPerfPhaseEnd(5,hudPhase);hudPhase=iaPerfPhaseStart();drawTachometer(player);iaPerfPhaseEnd(6,hudPhase);hudPhase=iaPerfPhaseStart();updateHudExtras(now);if(typeof survHud==='function')survHud();if(typeof svLightHUD==='function')svLightHUD();if(typeof sv25HUD==='function')sv25HUD();if(typeof sv27HUD==='function')sv27HUD();if(typeof sv29HUD==='function')sv29HUD();if(typeof sv32HUD==='function')sv32HUD();renderHitBadges(ctx,view.w,view.h);iaPerfPhaseEnd(7,hudPhase);iaPerfPhaseEnd(4,iaPhase);
  if(now>toastUntil&&$('toast').style.opacity!=='0')$('toast').style.opacity=0;
  }finally{if(sightPass)v34EndPass();}
}
let iaRafId=null,iaLastLoopErrorAt=-Infinity;
function iaLoopError(where,error){const now=performance.now();if(now-iaLastLoopErrorAt>=3000){iaLastLoopErrorAt=now;console.error('Impact Arena '+where,error);try{coopStorage.setItem('impact-last-runtime-error',JSON.stringify({where,message:String(error?.message||error),stack:String(error?.stack||''),map:customRun?.id,phase:customRun?.sv717?.phase,at:Date.now()}));}catch{}}}
function iaEnsureLoop(){if(iaRafId===null)iaRafId=requestAnimationFrame(loop);}
function loop(now){
 iaRafId=null;
 try{
 if(typeof coopActive==="function"&&coopActive()){iaEnsureLoop();coopFrame(now);return;}
 readPad();if(typeof iaHomeFxTick==='function')iaHomeFxTick(now);if(typeof sv711LoadFrame==='function'&&sv711LoadFrame(now)){prev=performance.now();accum=0;iaEnsureLoop();return;}const measure=iaPerfBeginFrame(now);let dt=Math.min(.05,Math.max(0,(now-prev)/1000));prev=now;
 accum+=dt*((typeof coopActive==="function"&&coopActive())||onlineSession||matchMode==='highway'&&highway?.intro?.time<highway?.intro?.duration?1:Math.max(1,Math.min(4,Number(settings.gameSpeed)||1.2)));
 let ticks=0,t=measure?performance.now():0,maxTick=0;
 while(accum>=1/60){const tickStart=measure?performance.now():0;try{update(1/60);}catch(e){iaLoopError('update',e);if(customRun?.sv717?.phase==='reviving')sv717Recover(customRun,e);accum=0;break;}if(measure)maxTick=Math.max(maxTick,performance.now()-tickStart);accum-=1/60;ticks++;}
 const t1=measure?performance.now():0;
 try{updateCamera(dt);render(now);}catch(e){iaLoopError('render',e);}
 const t2=measure?performance.now():0;
 try{gameAudioUpdate();if(typeof sv29Ambience==='function')sv29Ambience();updateMenuMusic();updateRaceMusic();}catch(e){iaLoopError('audio',e);}
 if(measure)iaPerfEndFrame(now,t1-t,t2-t1,performance.now()-t2,ticks,maxTick);
 }catch(e){iaLoopError('frame',e);}finally{iaEnsureLoop();}
}
newRound();openMenu('menu');window.addEventListener('DOMContentLoaded',()=>{prev=performance.now();iaEnsureLoop();},{once:true});
