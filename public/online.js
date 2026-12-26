'use strict';
let onlineSession=null,onlineTargets=new Map(),onlineBusy=false,onlineTimer=null;
const nickValue=v=>String(v||'').trim().replace(/\s+/g,' ').slice(0,24);
function validNick(v){return /^[\p{L}\p{N}_ -]{1,24}$/u.test(v);}
async function api(path,data){const r=await fetch('/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(8000)});let j;try{j=await r.json();}catch{throw Error('Сервер онлайн недоступен');}if(!r.ok)throw Error(j.error||'Ошибка соединения');return j;}
function profileStatus(t){$('profileStatus').textContent=t;}
function readNick(){let n=nickValue($('nick').value);if(!validNick(n)){profileStatus('Введите ник: 1–24 символа, буквы, цифры, пробел, - или _.');return null;}settings.nick=n;persistSettings();return n;}
$('nick').addEventListener('change',()=>{settings.nick=nickValue($('nick').value);persistSettings();});
$('saveProfile').onclick=async()=>{const nick=readNick();if(!nick)return;let data={...settings,nick};try{localStorage.setItem('impact-profile:'+nick.toLowerCase(),JSON.stringify(data));}catch{}profileStatus('Сохраняю…');try{await api('profile/save',{nick,settings:data});profileStatus('Гараж и настройки сохранены по нику.');}catch{profileStatus('Сохранено на этом устройстве. Облако недоступно.');}};
$('loadProfile').onclick=async()=>{const nick=readNick();if(!nick)return;let data=null,cloud=false;profileStatus('Загружаю…');try{let r=await api('profile/load',{nick});data=r.settings;cloud=!!data;}catch{}if(!data){try{data=JSON.parse(localStorage.getItem('impact-profile:'+nick.toLowerCase())||'null');}catch{}}if(!data){profileStatus('Сохранение не найдено.');return;}const safe={};for(let k of Object.keys(defaults))if(Object.hasOwn(data,k))safe[k]=data[k];settings={...settings,...safe,nick};persistSettings();settings=loadSettings();applySettings();profileStatus(cloud?'Настройки загружены из облака.':'Настройки загружены с этого устройства.');};
function openOnline(){if(state!=='menu')return;$('onlineNick').value=settings.nick||'';$('roomInput').value='';$('onlineStatus').textContent='До 6 игроков. Поделитесь кодом комнаты.';$('onlineOverlay').hidden=false;$('overlay').hidden=true;}
$('onlinePlay').onclick=openOnline;$('onlineBack').onclick=()=>{$('onlineOverlay').hidden=true;$('overlay').hidden=false;};
$('createRoom').onclick=()=>joinOnline('');$('joinRoom').onclick=()=>{let code=$('roomInput').value.trim().toUpperCase();if(!code){$('onlineStatus').textContent='Введите код комнаты.';return;}joinOnline(code);};
async function joinOnline(code){
 if(onlineBusy)return;const nick=nickValue($('onlineNick').value);if(!validNick(nick)){$('onlineStatus').textContent='Введите ник: от 1 до 24 символов.';return;}
 if(code&&!/^[A-Z0-9]{6}$/.test(code)){$('onlineStatus').textContent='Код комнаты — 6 символов.';return;}

 onlineBusy=true;$('createRoom').disabled=$('joinRoom').disabled=true;$('onlineStatus').textContent='Подключение…';
 try{let session=await api('room/join',{room:code,nick});settings.nick=nick;persistSettings();onlineSession=session;onlineTargets.clear();$('onlineOverlay').hidden=true;resetOnlineCar();gameAudioStart();state='playing';document.body.classList.remove('in-front-menu');$('overlay').hidden=true;clearInput();$('onlineHud').hidden=false;$('roomCode').textContent=session.room;notify('КОМНАТА '+session.room);onlineTick(session);}
 catch(e){$('onlineStatus').textContent=e.message;}
 finally{onlineBusy=false;$('createRoom').disabled=$('joinRoom').disabled=false;}
}
function resetOnlineCar(){
 resetDeath();
 testMode=false;configureMatch(false,true);bombState=null;highway=null;rallyActive=false;activateArena('impact');sportBall=null;clock=0;killCount=0;particles=[];skids=[];looseParts=[];pickups=[];gameAudioReset();
 const positions=[[W-165,H*.51],[W*.51,135],[155,H*.21],[155,H*.79],[W*.52,H-135],[W-155,H*.19]], [x,y]=positions[onlineSession.slot];player=makeCar(0,x,y,Math.atan2(H/2-y,W/2-x),settings.vehicle);player.color=settings.color;cars=[player];updateCamera(1,true);updateHUD();
}
function leaveOnline(){const old=onlineSession;onlineSession=null;onlineTargets.clear();clearTimeout(onlineTimer);$('onlineHud').hidden=true;if(old)api('room/leave',{room:old.room,token:old.token}).catch(()=>{});}
$('copyRoom').onclick=async()=>{if(!onlineSession)return;try{await navigator.clipboard.writeText(onlineSession.room);notify('КОД СКОПИРОВАН');}catch{notify('Код: '+onlineSession.room);}};
function poseFor(c){return {model:c.spec.key,color:c.color,x:c.x,y:c.y,a:c.a,vx:c.vx,vy:c.vy,hp:c.hp,boost:c.boost,alive:c.alive,roll:c.roll,pitch:c.pitch,steerAngle:c.steerAngle,rpm:c.rpm||880,redline:c.redline||7000,gear:c.gear||1,throttle:c.throttle||0,brakeLights:c.brakeLights||0,panels:c.panels||freshPanels()};}
async function onlineTick(session){
 if(onlineSession!==session)return;
 try{let res=await api('room/tick',{room:session.room,token:session.token,pose:poseFor(player)});if(onlineSession!==session)return;onlineTargets=new Map(res.players.filter(p=>p.pose&&VEHICLES[p.pose.model]).map(p=>[p.slot,p.pose]));$('roomPlayers').textContent=(res.count||1)+'/6';$('roomNetwork').textContent='●';$('roomNetwork').style.color='#63e4a2';session.fail=0;}
 catch(e){if(onlineSession!==session)return;session.fail=(session.fail||0)+1;$('roomNetwork').textContent='!';$('roomNetwork').style.color='#efa95c';if(session.fail>=5){leaveOnline();goMainMenu();notify('СВЯЗЬ С КОМНАТОЙ ПОТЕРЯНА');return;}}
 onlineTimer=setTimeout(()=>onlineTick(session),230);
}
function syncRemoteCars(dt){
 if(!onlineSession)return;
 cars=cars.filter(c=>!c.remote||onlineTargets.has(c.slot));
 for(let [slot,p] of onlineTargets){
  let c=cars.find(c=>c.remote&&c.slot===slot);
  if(!c){c=makeCar(slot+1,p.x,p.y,p.a,p.model);c.remote=true;c.slot=slot;cars.push(c);}
  if(c.spec.key!==p.model)c.spec=VEHICLES[p.model];
  const f=1-Math.exp(-dt*13);c.x=lerp(c.x,clamp(p.x+p.vx*.08,M,W-M),f);c.y=lerp(c.y,clamp(p.y+p.vy*.08,M,H-M),f);c.a+=angleDiff(p.a,c.a)*f;
  for(let k of ['vx','vy','roll','pitch','steerAngle','rpm','throttle','brakeLights'])c[k]=lerp(c[k]||0,p[k]||0,f);
  let before=c.panels;c.hp=p.hp;c.boost=p.boost;c.alive=p.alive;c.color=p.color;c.redline=p.redline;c.gear=p.gear;c.panels=p.panels;
  if(before.hood<5&&p.panels.hood>=5)detachable(c,'hood');if(before.rear<3&&p.panels.rear>=3)detachable(c,'rear');
  c.cool=Math.max(0,c.cool-dt);
 }
}
