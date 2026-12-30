'use strict';
const $=id=>document.getElementById(id);
const colorOptions=[['#39dafa','Голубой'],['#ee5f54','Красный'],['#e7b84e','Жёлтый'],['#65d28b','Зелёный'],['#8d79f6','Фиолетовый'],['#f08ab5','Розовый'],['#fb913e','Оранжевый'],['#ebf0f7','Белый'],['#626d80','Графит'],['#3373d7','Синий']];
const defaults={steerAnglePct:100,steerResponsePct:100,steerEquipmentPct:100,steerReturnPct:100,qualityShadows:3,solarCycle:true,qualityReflections:3,qualityShaders:3,gfxShadows:true,gfxReflections:true,gfxShaders:true,survAutoFire:false,survNight:false,survWeather:"auto",renderPreset:"auto",hudTone:"#8fc9d5",hudDesign:"classic",renderScale:100,serviceScale:85,bombVariant:'last',bombSeconds:60,gameSpeed:1.2,cameraMode:'world',cameraSafeEdges:true,botIQ:65,botAggression:65,botLearning:true,botSpecial:false,arena:'impact',laps:3,players:6,damageScale:1,hudLayout:{},cameraZoom:100,cameraYOffset:0,matchMode:'annihilation',matchSeconds:120,nick:'',size:100,opacity:100,steering:'buttons',layout:'normal',sensitivity:100,hideTouch:true,showCassette:true,stick:0,deadzone:15,soundEnabled:true,soundVolume:75,effectsVolume:75,musicVolume:75,skidSound:'skidDry',suspension:{},lastModel:{},color:colorOptions[0][0],vehicle:'coupe',hud:{landscape:{},portrait:{}},binds:{gas:null,brake:null,boost:null,handbrake:null,interact:8,lights:10,beam:11,fire:5,cargo:12,weaponPrev:14,weaponNext:15}};
let settings=loadSettings(),settingsOpen=false,settingsFrom='menu',binding=null,joystickSteer=0,joystickPointer=null;
let padInput={steer:0,gas:0,brake:0,boost:false,handbrake:0},connectedPad=null,lastPadButtons=[],lastMenuAxis=0,lastPadIndex=-1;
const labelForButton=i=>({0:'A / ×',1:'B / ○',2:'X / □',3:'Y / △',4:'LB / L1',5:'RB / R1',6:'LT / L2',7:'RT / R2',8:'BACK',9:'START',10:'L3',11:'R3',12:'↑',13:'↓',14:'←',15:'→',16:'HOME'}[i]||'Кнопка '+(i+1));
function loadSettings(){
 let s={...defaults,suspension:{},lastModel:{},binds:{...defaults.binds}};
 try{let saved=JSON.parse(coopStorage.getItem('impact-arena-settings-v2')||'{}');s={...s,...saved,binds:{...s.binds,...saved.binds}};}catch{}
 for(let [k,min,max] of [['renderScale',40,150],['serviceScale',60,110],['cameraZoom',60,150],['cameraYOffset',0,30],['size',70,150],['opacity',30,100],['sensitivity',50,150],['deadzone',5,35],['botIQ',0,100],['botAggression',0,100]])s[k]=Math.max(min,Math.min(max,Number.isFinite(Number(s[k]))?Number(s[k]):defaults[k]));
 if(!colorOptions.some(c=>c[0]===s.color))s.color=defaults.color;
 if(!VEHICLES[s.vehicle])s.vehicle='coupe';s.matchMode=['deathmatch','football','race','drift','bomb','highway','survival'].includes(s.matchMode)?s.matchMode:'annihilation';s.matchSeconds=Math.max(15,Math.min(1800,Math.round(Number(s.matchSeconds)||120)));
 if(!s.suspension||typeof s.suspension!=='object')s.suspension={};if(!s.lastModel||typeof s.lastModel!=='object')s.lastModel={};s.lastModel[VEHICLES[s.vehicle].bodyClass]=s.vehicle;if(!['skidDry','skidScrub','skidSharp','tires'].includes(s.skidSound))s.skidSound='skidDry';
 if(!s.hudLayout||typeof s.hudLayout!=='object')s.hudLayout={};if(![.5,.8,1,1.3,2,4].includes(Number(s.damageScale)))s.damageScale=1;
 if(!s.hud||typeof s.hud!=='object')s.hud={landscape:{},portrait:{}};
 if(!['normal','mirror'].includes(s.layout))s.layout='normal';
 if(!['buttons','joystick'].includes(s.steering))s.steering='buttons';
 s.stick=Number(s.stick)===2?2:0;s.soundVolume=Number.isFinite(Number(s.soundVolume))?Math.max(0,Math.min(100,Number(s.soundVolume))):75;s.soundEnabled=s.soundEnabled!==false;for(const k of ['effectsVolume','musicVolume'])s[k]=Number.isFinite(Number(s[k]))?Math.max(0,Math.min(100,Number(s[k]))):75;
 if(!s.weatherV25){s.survWeather='auto';s.weatherV25=true;}s.bombVariant=s.bombVariant==='timer'?'timer':'last';s.bombSeconds=Math.max(10,Math.min(600,Math.round(Number(s.bombSeconds)||60)));s.gameSpeed=Math.round(Math.max(1,Math.min(4,Number(s.gameSpeed)||1.2))*5)/5;s.cameraMode=s.cameraMode==='follow'?'follow':'world';s.cameraSafeEdges=s.cameraSafeEdges!==false;for(const [key,min,max] of [["steerAnglePct",50,150],["steerResponsePct",50,200],["steerEquipmentPct",0,100],["steerReturnPct",25,200]])s[key]=Math.max(min,Math.min(max,Number(s[key])|| (key==="steerEquipmentPct"?0:100)));for(const n of ["Shadows","Reflections","Shaders"]){const key="quality"+n;s[key]=s["gfx"+n]===false?0:Math.max(0,Math.min(3,Number(s[key])||0));}s.solarCycle=s.solarCycle!==false;s.botLearning=s.botLearning!==false;s.botSpecial=s.botSpecial===true;return s;
}
function persistSettings(){try{coopStorage.setItem('impact-arena-settings-v2',JSON.stringify(settings));}catch{}}
function iaVolumeUI(){for(const [id,key,out] of [['soundVolume','soundVolume','volumeValue'],['effectsVolume','effectsVolume','effectsValue'],['musicVolume','musicVolume','musicValue'],['raceMusicVolume','musicVolume','raceVolumeValue']]){if($(id))$(id).value=settings[key];if($(out))$(out).textContent=settings[key]+'%';}if(typeof iaHomeAudioRefresh==='function')iaHomeAudioRefresh();}
function iaSetVolume(key,value){settings[key]=Math.max(0,Math.min(100,Number(value)||0));iaVolumeUI();persistSettings();if(typeof updateRaceMusic==='function')updateRaceMusic();if(typeof updateMenuMusic==='function')updateMenuMusic();}
for(const [id,key] of [['soundVolume','soundVolume'],['effectsVolume','effectsVolume'],['musicVolume','musicVolume'],['raceMusicVolume','musicVolume']])$(id)?.addEventListener('input',e=>iaSetVolume(key,e.target.value));
function applySettings(){
 for(const key of ['gfxShadows','gfxReflections','gfxShaders'])if($(key))$(key).checked=settings[key]!==false;
 $('renderScale').value=settings.renderScale;$('renderScaleValue').textContent=settings.renderScale+'%';$('serviceScale').value=settings.serviceScale;$('serviceScaleValue').textContent=settings.serviceScale+'%';
 document.documentElement.style.setProperty('--sv-ui',settings.serviceScale/100);
 $('survNight').checked=!!settings.survNight;$('survWeather').value=settings.survWeather;
 if(typeof resize==='function'&&typeof view!=='undefined')resize();
 $('survAutoFire').checked=settings.survAutoFire===true;if($('showCassette'))$('showCassette').checked=settings.showCassette!==false;
 $('gameSpeed').value=settings.gameSpeed;$('gameSpeedValue').textContent='×'+Number(settings.gameSpeed).toFixed(1);$('cameraMode').value=settings.cameraMode;$('cameraSafeEdges').checked=settings.cameraSafeEdges!==false;$('cameraZoom').value=settings.cameraZoom;$('cameraZoomValue').textContent=settings.cameraZoom+'%';$('cameraYOffset').value=settings.cameraYOffset;$('cameraYOffsetValue').textContent=settings.cameraYOffset+'%';$('nick').value=settings.nick||'';$('matchMode').value=settings.matchMode;$('matchSeconds').value=settings.matchSeconds;updateMatchHint();
 document.documentElement.style.setProperty('--control-scale',settings.size/100);
 document.documentElement.style.setProperty('--control-opacity',settings.opacity/100);
 $('controls').classList.toggle('mirrored',settings.layout==='mirror');
 $('joystick').hidden=settings.steering!=='joystick';
 for(let key of ['left','right'])document.querySelector('[data-key="'+key+'"]').hidden=settings.steering==='joystick';
 $('controls').classList.toggle('controller-mode',!!connectedPad&&settings.hideTouch);
 $('botIQ').value=settings.botIQ;$('botIQValue').textContent=settings.botIQ+'%';$('botAggression').value=settings.botAggression;$('botAggressionValue').textContent=settings.botAggression+'%';$('botLearning').checked=settings.botLearning;$('botSpecial').checked=settings.botSpecial;$('buttonSize').value=settings.size;$('sizeValue').textContent=settings.size+'%';
 $('buttonOpacity').value=settings.opacity;$('opacityValue').textContent=settings.opacity+'%';
 $('steeringMode').value=settings.steering;$('controlLayout').value=settings.layout;
 $('sensitivity').value=settings.sensitivity;$('sensitivityValue').textContent=settings.sensitivity+'%';
 $('hideTouch').checked=settings.hideTouch;$('padStick').value=settings.stick;
 $('deadzone').value=settings.deadzone;$('deadzoneValue').textContent=settings.deadzone+'%';
 $('skidSound').value=settings.skidSound;$('suspensionSettings').value=suspensionSetting();$('suspSettingValue').textContent=suspensionSetting()+'%';$('soundEnabled').checked=settings.soundEnabled;iaVolumeUI();
 const d={gas:'RT / A',brake:'LT / B',boost:'RB / X',handbrake:'LB / Y',interact:'BACK',lights:'L3',beam:'R3',fire:'RB / R1',cargo:'↑',weaponPrev:'←',weaponNext:'→'};
 document.querySelectorAll('[data-bind]').forEach(el=>{let key=el.dataset.bind;el.classList.toggle('listening',binding===key);el.querySelector('b').textContent=binding===key?'Нажми кнопку…':settings.binds[key]===null?d[key]:labelForButton(settings.binds[key]);});
 updateSwatches();updateVehicleCards();$('damageScale').value=settings.damageScale;if(typeof applyHUDLayout==='function')applyHUDLayout();if(typeof state!=='undefined'&&state==='menu'&&menuScreen==='home')$('note').textContent='Выбрано: '+VEHICLES[settings.vehicle].model+' · v33.1.1';if(typeof applyHUD==='function')applyHUD();if(typeof v33ApplySettings==='function')v33ApplySettings();
}
function updateMatchHint(){if(typeof syncModeOptions==="function")syncModeOptions();if(settings.matchMode==='survival'){$('matchHint').textContent='Свободное выживание · топливо, оборудование, рейдеры. Полигон — для проверки оружия и ботов. Офлайн.';return;}if(settings.matchMode==='bomb'){$('matchHint').textContent=settings.bombVariant==='timer'?'Передача через касание · общий таймер не сбрасывается. При взрыве матч заканчивается.':'При касании бомба переходит к сопернику, таймер снова 10 с. Побеждает последний на ходу.';return;}if(settings.matchMode==='highway'){$('matchHint').textContent='Бесконечная дорога · 5 полос · трафик и конусы. Рекорд по расстоянию.';return;}if(['football','race','drift'].includes(settings.matchMode)){$('matchHint').textContent=settings.matchMode==='football'?'2 команды по 3 · до 3 голов':settings.matchMode==='race'?'Скоростной овал · первый на финише':'ВНИМАНИЕ: специальная дрифт-физика. Очки за скорость, угол и длительность.';return;}$('matchHint').textContent=settings.matchMode==='deathmatch'?'Возрождение через 2 сек. Побеждает тот, кто нанесёт больше урона.':'Последний выживший. По времени — больше HP среди выживших.';}
$('matchMode').addEventListener('change',e=>{settings.matchMode=e.target.value;persistSettings();updateMatchHint();});
$('matchSeconds').addEventListener('change',e=>{settings.matchSeconds=Math.max(15,Math.min(1800,Math.round(Number(e.target.value)||120)));e.target.value=settings.matchSeconds;persistSettings();});
function updateSwatches(){
 document.querySelectorAll('.swatch').forEach(el=>{const active=el.dataset.color===settings.color;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));});
 $('colorName').textContent=(colorOptions.find(c=>c[0]===settings.color)||colorOptions[0])[1];
}
function chooseColor(color){settings.color=color;persistSettings();updateSwatches();updateVehicleCards();if(typeof player!=='undefined'&&player&&state!=='playing'&&state!=='pause'){player.color=color;}}
function cycleColor(dir){let i=colorOptions.findIndex(c=>c[0]===settings.color);chooseColor(colorOptions[(i+dir+colorOptions.length)%colorOptions.length][0]);}
colorOptions.forEach(([c,n])=>{let el=document.createElement('button');el.type='button';el.className='swatch';el.style.setProperty('--swatch',c);el.dataset.color=c;el.title=n;el.setAttribute('aria-label',n);el.onclick=()=>chooseColor(c);$('swatches').appendChild(el);});
buildVehicleCards();
function openSettings(){
 if(settingsOpen)return;
 settingsFrom=state;
 if(state==='playing')openMenu('pause');
 clearInput();settingsOpen=true;binding=null;$('overlay').hidden=true;$('settingsOverlay').hidden=false;applySettings();if(typeof selectSettingsTab==='function')selectSettingsTab('controls');
}
function closeSettings(){
 if(!settingsOpen)return;if(typeof hudEditing!=='undefined'&&hudEditing){finishHUD(false);return;}settingsOpen=false;binding=null;if(typeof stopSkidPreview==='function')stopSkidPreview();$('settingsOverlay').hidden=true;persistSettings();applySettings();clearInput();
 if(settingsFrom==='playing'){begin();}else{$('overlay').hidden=false;}
}
for(let [id,key] of [['renderScale','renderScale'],['serviceScale','serviceScale'],['gameSpeed','gameSpeed'],['cameraZoom','cameraZoom'],['cameraYOffset','cameraYOffset'],['buttonSize','size'],['buttonOpacity','opacity'],['sensitivity','sensitivity'],['deadzone','deadzone'],['botIQ','botIQ'],['botAggression','botAggression']])$(id).addEventListener('input',e=>{settings[key]=Number(e.target.value);persistSettings();applySettings();});
for(let [id,key] of [['cameraMode','cameraMode'],['steeringMode','steering'],['controlLayout','layout'],['padStick','stick']])$(id).addEventListener('change',e=>{settings[key]=key==='stick'?Number(e.target.value):e.target.value;clearInput();persistSettings();applySettings();});
function setSuspension(v){settings.suspension[settings.vehicle]=Number(v);persistSettings();updateVehicleCards();$('suspensionSettings').value=v;$('suspSettingValue').textContent=v+'%';if(typeof player!=='undefined'&&player&&player.spec.key===settings.vehicle)player.suspension=Number(v)/100;}
 $('suspension').addEventListener('input',e=>setSuspension(e.target.value));
 $('suspensionSettings').addEventListener('input',e=>setSuspension(e.target.value));
 $('skidSound').addEventListener('change',e=>{settings.skidSound=e.target.value;persistSettings();if(typeof stopSkidPreview==='function')stopSkidPreview();});
 $('previewSkid').onclick=()=>previewSkid();
 $('soundEnabled').addEventListener('change',e=>{settings.soundEnabled=e.target.checked;persistSettings();applySettings();if(settings.soundEnabled&&typeof gameAudioStart==='function')gameAudioStart();});
for(const id of ['botLearning','botSpecial'])$(id).addEventListener('change',e=>{settings[id]=e.target.checked;persistSettings();});
$('survNight').onchange=e=>{settings.survNight=e.target.checked;persistSettings();};$('survWeather').onchange=e=>{settings.survWeather=e.target.value;persistSettings();};
$('cameraSafeEdges').addEventListener('change',e=>{settings.cameraSafeEdges=e.target.checked;persistSettings();if(typeof iaInvalidateCameraControls==='function')iaInvalidateCameraControls();});
$('survAutoFire').addEventListener('change',e=>{settings.survAutoFire=e.target.checked;persistSettings();});
$('hideTouch').addEventListener('change',e=>{settings.hideTouch=e.target.checked;persistSettings();applySettings();});
$('menuSettings').onclick=openSettings;$('closeSettings').onclick=closeSettings;$('saveSettings').onclick=closeSettings;
$('resetSettings').onclick=()=>{settings={...defaults,nick:settings.nick,color:settings.color,vehicle:settings.vehicle,suspension:{...settings.suspension},lastModel:{...settings.lastModel},hud:{landscape:{},portrait:{}},binds:{...defaults.binds}};binding=null;persistSettings();applySettings();};
document.querySelectorAll('[data-bind]').forEach(el=>el.onclick=()=>{binding=binding===el.dataset.bind?null:el.dataset.bind;applySettings();});
const joy=$('joystick'),knob=$('joyKnob');
function moveJoy(e){const r=joy.getBoundingClientRect(),max=r.width*.31,dx=Math.max(-max,Math.min(max,e.clientX-r.left-r.width/2));joystickSteer=dx/max;knob.style.transform='translateX('+dx+'px)';joy.setAttribute('aria-valuenow',String(Math.round(joystickSteer*100)));}
function resetJoy(){joystickSteer=0;joystickPointer=null;knob.style.transform='';knob.classList.remove('active');joy.setAttribute('aria-valuenow','0');}
joy.addEventListener('pointerdown',e=>{if(joystickPointer!==null)return;e.preventDefault();joystickPointer=e.pointerId;joy.setPointerCapture(e.pointerId);knob.classList.add('active');moveJoy(e);});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer)moveJoy(e);});
for(let event of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(event,e=>{if(e.pointerId===joystickPointer)resetJoy();});
function refreshPad(p){
 let name=p?.id||'';
 if(name.length>90)name=name.slice(0,87)+'…';
 $('padStatus').textContent=p?'Подключён: '+name:'Подключи геймпад по Bluetooth или USB и нажми любую кнопку.';
 $('padStatus').classList.toggle('connected',!!p);
 if(typeof refreshMenuPad==='function')refreshMenuPad();else $('menuPadStatus').hidden=!p;
 applySettings();
}
function readPad(){
 let pads=[];
 try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected);}catch{}
 let p=pads.find(p=>p.index===lastPadIndex)||pads[0];
 if(!p){if(typeof survFirePad!=='undefined')survFirePad=false;if(typeof survPad!=='undefined')survPad={left:false,right:false,roof:false};if(connectedPad){connectedPad=null;lastPadIndex=-1;lastPadButtons=[];lastMenuAxis=0;refreshPad(null);}padInput={steer:0,gas:0,brake:0,boost:false,handbrake:0};return;}
 if(!connectedPad||p.index!==lastPadIndex){connectedPad=p;lastPadIndex=p.index;lastPadButtons=[];lastMenuAxis=0;refreshPad(p);}
 const values=Array.from(p.buttons||[],b=>typeof b==='number'?b:(b?.pressed?Math.max(.5,b.value||0):b?.value||0));
 const pressed=values.map(v=>v>.5),edge=i=>pressed[i]&&!lastPadButtons[i];
 if(state==='menu'&&typeof iaHomeActivity==='function'&&(pressed.some(Boolean)||Array.from(p.axes||[]).some(v=>Math.abs(v)>.3)))iaHomeActivity();
 let raw=Number(p.axes?.[settings.stick]||0),dz=settings.deadzone/100;
 let steer=Math.abs(raw)<=dz?0:Math.sign(raw)*Math.min(1,(Math.abs(raw)-dz)/(1-dz));
 const inSurvival=typeof customRun!=='undefined'&&customRun?.survival;
 if(!inSurvival){if(pressed[14]&&![settings.binds.lights,settings.binds.beam].includes(14))steer=-1;if(pressed[15]&&![settings.binds.lights,settings.binds.beam].includes(15))steer=1;}
 const action=(key,ids)=>Math.max(0,...(settings.binds[key]===null?ids:[settings.binds[key]]).map(i=>values[i]||0));
 padInput={steer,gas:action('gas',[7,0]),brake:action('brake',[6,1]),boost:action('boost',[5,2])>.4,handbrake:action('handbrake',[4,3])};
 if(typeof mapEditorActive!=='undefined'&&mapEditorActive){if(edge(1)||edge(9))closeMapEditor();}
 else if(typeof customServiceOpen!=='undefined'&&customServiceOpen){if(edge(1)||edge(9))closeCustomService();}
 else if(typeof hudEditing!=='undefined'&&hudEditing){if(edge(1)||edge(9))finishHUD(false);}
 else if(settingsOpen&&binding!==null){
  const i=pressed.findIndex((v,i)=>v&&!lastPadButtons[i]);
  if(i>=0&&i!==9&&i!==16){if(typeof v33Bind==="function")v33Bind(binding,i);else settings.binds[binding]=i;binding=null;persistSettings();applySettings();}
 }else if(settingsOpen){if(edge(1)||edge(9))closeSettings();}
 else if(state==='playing'){if(inSurvival&&typeof survFirePad!=='undefined'){survFirePad=!!pressed[settings.binds.fire];padInput.boost=false;if(edge(settings.binds.weaponPrev))survCycleWeapon(-1);if(edge(settings.binds.weaponNext))survCycleWeapon(1);if(edge(settings.binds.cargo))svOpen('cargo');if(edge(settings.binds.interact))v33Interact();if(edge(settings.binds.lights))svToggleLights();if(edge(settings.binds.beam))player.highBeam=!player.highBeam;}if(!inSurvival){if(edge(settings.binds.lights))svToggleLights();if(edge(settings.binds.beam))player.highBeam=!player.highBeam;}if(edge(9))openMenu('pause');}
 else if(state==='wreck'){if(deathElapsed>=8&&edge(9))openMenu('pause');}
 else if(state==='lost'||state==='results'){if(edge(8)||edge(1))goMainMenu();else if(edge(0)||edge(9))begin(true);}
 else if(state==='pause'){if(edge(8))goMainMenu();else if(edge(9)||edge(0)||edge(1))begin();else if(edge(3))openSettings();}
 else if(state==='menu'){
   if(!$('onlineOverlay').hidden){if(edge(1))$('onlineBack').click();}
   else if(menuScreen==='home'){
    if(edge(12)||edge(13)){menuFocus=(menuFocus+(edge(13)?1:2))%3;refreshMenuPad();}
    if(edge(0)||edge(9)){if(menuFocus===0)showMenuScreen('play');else if(menuFocus===1)showMenuScreen('garage');else openSettings();}
    else if(edge(2))showMenuScreen('garage');else if(edge(3))openSettings();
   }else if(menuScreen==='play'){
    if(edge(1)||edge(8))showMenuScreen('home');else if(edge(0)||edge(9))begin();else if(edge(2)&&settings.matchMode!=='survival')openOnline();
   }else if(menuScreen==='garage'){
    const axis=steer>.7?1:steer<-.7?-1:0;if(axis!==0&&lastMenuAxis!==axis)cycleColor(axis);
    if(edge(12))cycleClass(-1);if(edge(13))cycleClass(1);if(edge(4))cycleVehicle(-1);if(edge(5))cycleVehicle(1);
    if(edge(1)||edge(8)||edge(0)||edge(9))showMenuScreen('home');else if(edge(2))beginTest();
    lastMenuAxis=axis;
   }
 }
 lastPadButtons=pressed;
}
function mergedInput(){
 let digital=(input.right?1:0)-(input.left?1:0);
 let steer=Math.abs(digital)>0?digital:Math.abs(joystickSteer)>.02?joystickSteer:padInput.steer;
 return {steer:Math.max(-1.5,Math.min(1.5,steer*settings.sensitivity/100)),gas:Math.max(input.gas?1:0,padInput.gas),brake:Math.max(input.brake?1:0,padInput.brake),boost:input.boost||padInput.boost,handbrake:Math.max(input.handbrake?1:0,padInput.handbrake)};
}
applySettings();
