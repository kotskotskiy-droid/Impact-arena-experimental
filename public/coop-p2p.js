'use strict';
// Perf8.0: isolated two-player arena experiment. No survival state is sent or modified.
const COOP_VERSION=1,COOP_NS='impact-arena-perf80-',COOP_RATE=15,COOP_TIMEOUT=60000;
const coopIdle=()=>({gas:0,brake:0,steer:0,boost:false,handbrake:0});
let coop=null,coopLoader=null,coopHistory=[];
try{coopHistory=JSON.parse(localStorage.getItem('impact-coop-logs-v1')||'[]').slice(0,3);}catch{}
function coopActive(){return !!coop?.running;}
function coopNow(){return performance.now();}
function coopNumber(v,lo,hi,def=0){return typeof v==='number'&&Number.isFinite(v)?clamp(v,lo,hi):def;}
function coopControls(v){return {gas:coopNumber(v?.gas,0,1),brake:coopNumber(v?.brake,0,1),steer:coopNumber(v?.steer,-1.5,1.5),boost:v?.boost===true,handbrake:coopNumber(v?.handbrake,0,1)};}
function coopCode(){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',a=new Uint8Array(6);crypto.getRandomValues(a);return Array.from(a,n=>alphabet[n%alphabet.length]).join('');}
function coopStatus(t){$('onlineStatus').textContent=t;}
function coopPeerLib(){if(window.Peer)return Promise.resolve();if(coopLoader)return coopLoader;coopLoader=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';s.onload=()=>window.Peer?resolve():reject(Error('PeerJS не загрузился'));s.onerror=()=>reject(Error('Не удалось загрузить PeerJS'));document.head.appendChild(s);}).catch(e=>{coopLoader=null;throw e;});return coopLoader;}
async function coopBenchmark(){
 // Real vehicle physics, bounded chunks, median steps/ms (avoids UI freeze).
 const c=makeCar(0,500,500,0,settings.vehicle),s=[];for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,0));const start=coopNow();let n=0;do{vehicleStep(c,{gas:.8,steer:Math.sin(n*.02),brake:0},1/60,true);n++;}while(coopNow()-start<18&&n<12000);s.push(n/Math.max(1,coopNow()-start));}s.sort((a,b)=>a-b);return Math.max(.01,s[6]);}
function coopProfile(score){return {model:settings.vehicle,color:settings.color,score,nick:nickValue($('onlineNick').value)||'Игрок',suspension:suspensionSetting(settings.vehicle)/100};}
function coopValidProfile(p){return p&&Object.hasOwn(VEHICLES,p.model)&&typeof p.color==='string'&&/^#[0-9a-f]{6}$/i.test(p.color)&&Number.isFinite(p.score)&&p.score>0&&p.score<1e6;}
function coopRole(mode,a,b){if(mode==='host')return {authority:0,ai:0};if(mode==='guest')return {authority:1,ai:1};const authority=b.score>a.score?1:0;if(mode==='split')return {authority,ai:1-authority};return {authority,ai:Math.max(a.score,b.score)/Math.min(a.score,b.score)<1.5?1-authority:authority};}
function coopSend(s,m,essential=false){if(coop!==s||!s.conn?.open)return false;if(!essential&&(s.conn.bufferSize>4||s.conn.dataChannel?.bufferedAmount>64000)){s.skipped++;return false;}try{const str=JSON.stringify(m);s.conn.send(str);s.tx+=new TextEncoder().encode(str).length;return true;}catch{return false;}}
function coopLog(s,reason){if(!s?.started)return;const log={build:'Perf8.0',room:s.code,slot:s.slot,mode:s.mode,authority:s.authority,ai:s.ai,score:s.profiles?.map(p=>p.score),started:s.started,ended:new Date().toISOString(),reason,txBytes:s.tx,rxBytes:s.rx,skipped:s.skipped,staleAi:s.staleAi,windows:s.windows.slice(-600)};coopHistory.unshift(log);coopHistory=coopHistory.slice(0,3);try{localStorage.setItem('impact-coop-logs-v1',JSON.stringify(coopHistory));}catch{}}
function coopDownload(){const a=document.createElement('a'),log=coop?.started?[...coopHistory,{live:true,room:coop.code,tx:coop.tx,rx:coop.rx,windows:coop.windows}]:coopHistory;const u=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));a.href=u;a.download='impact-perf8-network.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);}
function coopCleanup(reason='exit'){const s=coop;if(!s)return;coop=null;coopLog(s,reason);clearInterval(s.timer);clearTimeout(s.deadline);try{s.conn?.close();s.peer?.destroy();}catch{}$('onlineHud').hidden=true;$('coopMetrics').hidden=true;$('coopReset').hidden=true;$('coopCopy').hidden=true;$('createRoom').disabled=$('joinRoom').disabled=false;clearInput();}
function coopFail(s,msg){if(coop!==s)return;coopCleanup(msg);if(state!=='menu')coopOldMain();$('onlineOverlay').hidden=false;$('overlay').hidden=true;coopStatus(msg);}
function coopAttach(s,c){
 if(coop!==s||s.conn){c.on('open',()=>c.close());return;}s.conn=c;clearTimeout(s.deadline);s.deadline=setTimeout(()=>coopFail(s,'Не удалось открыть канал WebRTC. Попробуй другую сеть.'),45000);
 c.on('open',()=>{if(coop!==s)return;clearTimeout(s.deadline);s.lastRx=coopNow();s.deadline=setTimeout(()=>coopFail(s,'Не завершилось согласование версии игры.'),15000);coopStatus('Соединение установлено. Согласование параметров…');coopSend(s,{t:'hello',v:COOP_VERSION,profile:s.profile},true);});
 c.on('data',raw=>{if(coop!==s||s.conn!==c)return;try{if(typeof raw!=='string'||raw.length>200000)return;const m=JSON.parse(raw);s.rx+=new TextEncoder().encode(raw).length;coopReceive(s,m);}catch(e){console.warn('coop packet',e);}});
 c.on('close',()=>{if(coop===s)coopFail(s,'Соединение закрыто. Создай новую комнату.');});
 c.on('error',()=>{if(coop===s)coopFail(s,'Ошибка WebRTC. Попробуй другую сеть или Wi-Fi.');});
}
async function coopJoin(create){
 if(coop)return;const code=create?coopCode():$('roomInput').value.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(code)){coopStatus('Введите код из 6 букв/цифр.');return;}
 const s=coop={code,slot:create?0:1,mode:$('coopMode').value||'auto',bots:Math.round(coopNumber(Number($('coopBots').value),0,10,4)),tx:0,rx:0,skipped:0,staleAi:0,seq:0,lastSeq:-1,aiCommands:new Map(),lastInput:coopIdle(),lastRx:coopNow(),windows:[],fps:0};$('createRoom').disabled=$('joinRoom').disabled=true;coopStatus('Тест производительности и подключение…');
 try{await coopPeerLib();if(coop!==s)return;s.profile=coopProfile(await coopBenchmark());if(coop!==s)return;
 const options={debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]}};
 s.peer=create?new Peer(COOP_NS+code,options):new Peer(options);
 s.deadline=setTimeout(()=>coopFail(s,'Не удалось установить соединение за 45 секунд. Проверь код и сеть.'),45000);
 s.peer.on('open',()=>{if(coop!==s)return;if(create){clearTimeout(s.deadline);$('roomInput').value=code;$('coopCopy').hidden=false;coopStatus('Комната '+code+' · ожидаем второго игрока.');}else coopAttach(s,s.peer.connect(COOP_NS+code,{serialization:'none',reliable:true}));});
 s.peer.on('connection',c=>{if(create&&!s.conn)coopAttach(s,c);else c.on('open',()=>c.close());});
 s.peer.on('error',e=>{if(coop!==s)return;if(s.running&&s.conn?.open)return;coopFail(s,'Не удалось подключиться: '+(e.type||'сеть')+'. Попробуй снова.');});
 s.peer.on('disconnected',()=>{if(coop===s&&!s.peer.destroyed)try{s.peer.reconnect();}catch{}});
 }catch(e){coopFail(s,e.message||'Ошибка подключения');}
}
function coopReceive(s,m){
 if(!m||typeof m.t!=='string')return;
 if(m.t==='hello'&&!s.running){if(m.v!==COOP_VERSION||!coopValidProfile(m.profile)){coopFail(s,'Несовместимая сборка или профиль.');return;}s.other=m.profile;s.lastRx=coopNow();if(s.slot===0){s.profiles=[s.profile,s.other];const roles=coopRole(s.mode,s.profile,s.other);const setup={t:'setup',v:COOP_VERSION,profiles:s.profiles,...roles,mode:s.mode,bots:s.bots,round:1};s.setup=setup;coopSend(s,setup,true);}return;}
 if(m.t==='setup'&&s.slot===1&&!s.running&&s.other&&m.v===COOP_VERSION&&Array.isArray(m.profiles)&&m.profiles.length===2&&m.profiles.every(coopValidProfile)&&[0,1].includes(m.authority)&&[0,1].includes(m.ai)){s.setup=m;coopSend(s,{t:'ready'},true);coopStart(s,m);return;}
 if(m.t==='ready'&&s.slot===0&&!s.running&&s.setup){coopStart(s,s.setup);return;}
 if(!s.running)return;s.lastRx=coopNow();
 if(m.t==='ping'&&typeof m.at==='number'){coopSend(s,{t:'pong',at:m.at},true);return;}
 if(m.t==='pong'&&typeof m.at==='number'){s.rtt=coopNumber(coopNow()-m.at,0,60000);return;}
 if(m.t==='input'&&s.slot===s.authority&&m.round===s.round){s.lastInput=coopControls(m.ctrl);s.inputAt=coopNow();return;}
 if(m.t==='ai'&&s.slot===s.authority&&s.ai!==s.slot&&m.round===s.round&&Array.isArray(m.commands)){s.aiCommands=new Map(m.commands.slice(0,10).filter(p=>Array.isArray(p)&&Number.isInteger(p[0])&&p[0]>=2&&p[0]<s.bots+2).map(p=>[p[0],coopControls(p[1])]));s.aiAt=coopNow();return;}
 if(m.t==='world'&&s.slot!==s.authority&&m.round===s.round&&Number.isInteger(m.seq)&&m.seq>s.lastSeq&&Array.isArray(m.cars)){coopApplyWorld(s,m);return;}
 if(m.t==='reset'&&s.slot===s.authority){coopResetWorld(s);return;}
 if(m.t==='round'&&s.slot!==s.authority&&m.round===s.round+1){s.round=m.round;coopBuildWorld(s);return;}
}
function coopBuildWorld(s){
 resetDeath();configureMatch(false,true);activateArena('impact');invalidateObstacleGrid();testMode=false;rallyActive=false;bombState=null;highway=null;sportBall=null;clock=0;killCount=0;particles=[];skids=[];looseParts=[];pickups=[];shake=0;hitBadges=[];gameAudioReset();
 cars=s.profiles.map((p,i)=>{const c=makeCar(i,W*(i?.80:.20),H*.5,i?Math.PI:0,p.model);c.color=p.color;c.suspension=coopNumber(p.suspension,0,1,.5);return c;});
 const models=['caprice','e30','hilux','focus','tahoe'].filter(k=>VEHICLES[k]);for(let i=0;i<s.bots;i++){const a=TAU*i/Math.max(1,s.bots),c=makeCar(i+2,W/2+Math.cos(a)*W*.30,H/2+Math.sin(a)*H*.32,a+Math.PI,models[i%models.length]||s.profiles[0].model);cars.push(c);}
 player=cars[s.slot];s.targets=new Map();s.lastSeq=-1;s.seq=0;s.lastInput=coopIdle();s.inputAt=0;s.aiCommands.clear();s.aiAt=0;s.worldAt=0;s.lastWorld=0;s.correction=0;clearInput();updateCamera(1,true);updateHUD();
}
function coopStart(s,setup){clearTimeout(s.deadline);Object.assign(s,{profiles:setup.profiles,authority:setup.authority,ai:setup.ai,mode:setup.mode,bots:Math.round(coopNumber(setup.bots,0,10,4)),round:1,running:true,started:new Date().toISOString(),lastRx:coopNow(),lastPing:0,lastLog:coopNow(),frames:0,frameAt:coopNow(),fps:0,physMS:0,aiMS:0,steps:0,winTx:0,winRx:0});coopBuildWorld(s);state='playing';$('overlay').hidden=true;$('onlineOverlay').hidden=true;document.body.classList.remove('in-front-menu');$('onlineHud').hidden=false;$('roomCode').textContent=s.code;$('roomPlayers').textContent='2/2';$('coopMetrics').hidden=false;$('coopReset').hidden=false;gameAudioStart();prev=coopNow();accum=0;s.timer=setInterval(()=>coopNetwork(s),1000/COOP_RATE);notify('СЕТЕВОЙ ПОЛИГОН · '+s.code);}
function coopResetWorld(s){s.round++;coopSend(s,{t:'round',round:s.round},true);coopBuildWorld(s);}
const COOP_FIELDS=['x','y','a','vx','vy','hp','boost','roll','pitch','steerAngle','rpm','redline','gear','throttle','brakeLights','yawRate','slip','frontSlip','rearSlip','wheelSpin','flash','damageVersion','lastHit','lastHitAt','armorUntil','spawnShield'];
function coopSnapshot(c){const p={id:c.id,alive:c.alive,boosting:!!c.boosting,panels:c.panels,marks:c.marks?.slice(-30).map(({texture,...mark})=>mark)||[],doorHits:c.doorHits,stats:c.stats};for(const k of COOP_FIELDS)p[k]=Number.isFinite(c[k])?c[k]:0;return p;}
function coopApplyWorld(s,m){if(m.cars.length!==cars.length||!Number.isFinite(m.clock)||m.cars.some((p,i)=>p?.id!==cars[i].id||!['x','y','a','hp','vx','vy'].every(k=>Number.isFinite(p[k]))))return;const first=!s.lastWorld;s.lastWorld=coopNow();s.lastSeq=m.seq;clock=m.clock;s.correction=0;
 for(const p of m.cars){const c=cars[p.id];s.correction=Math.max(s.correction,Math.hypot(c.x-p.x,c.y-p.y));if(first||Math.hypot(c.x-p.x,c.y-p.y)>350){c.x=p.x;c.y=p.y;c.a=p.a;}s.targets.set(c.id,p);const changed=first||c.damageVersion!==p.damageVersion;for(const k of COOP_FIELDS)if(!['x','y','a','vx','vy','roll','pitch','steerAngle','rpm','throttle','brakeLights'].includes(k)&&Number.isFinite(p[k]))c[k]=p[k];if(c.alive&&!p.alive)spark(p.x,p.y,24,'#ff8650',150);c.alive=!!p.alive;c.boosting=!!p.boosting;if(p.panels&&typeof p.panels==='object')c.panels=p.panels;if(changed&&Array.isArray(p.marks))c.marks=p.marks.slice(-30).map(({texture,...mark})=>mark);if(p.doorHits)c.doorHits=p.doorHits;if(p.stats)c.stats=p.stats;}
}
function coopNetwork(s){if(coop!==s||!s.running)return;const now=coopNow();if(now-s.lastRx>COOP_TIMEOUT){coopFail(s,'Связь потеряна более чем на 60 секунд.');return;}
 if(s.slot===s.authority){coopSend(s,{t:'world',round:s.round,seq:++s.seq,clock,cars:cars.map(coopSnapshot)});}else{coopSend(s,{t:'input',round:s.round,ctrl:state==='playing'&&!document.hidden?coopControls(mergedInput()):coopIdle()});if(s.ai===s.slot&&s.lastWorld&&now-s.lastWorld<500){const start=coopNow(),commands=[];for(const c of cars)if(c.id>=2&&c.alive)commands.push([c.id,coopControls(tacticalBattleAI(c,1/COOP_RATE))]);s.aiMS+=coopNow()-start;coopSend(s,{t:'ai',round:s.round,commands});}}
 if(now-s.lastPing>1000){s.lastPing=now;coopSend(s,{t:'ping',at:now},true);}
 if(now-s.lastLog>=1000){const sec=(now-s.lastLog)/1000;const row={sec:Math.round(clock),fps:Math.round(s.frames/sec),pingMs:Math.round(s.rtt||0),txKBs:+((s.tx-s.winTx)/sec/1024).toFixed(2),rxKBs:+((s.rx-s.winRx)/sec/1024).toFixed(2),physicsMsPerTick:+(s.physMS/Math.max(1,s.steps)).toFixed(2),aiMsPerSecond:+(s.aiMS/sec).toFixed(2),correctionPx:Math.round(s.correction||0),packetAgeMs:Math.round(now-s.lastRx),skipped:s.skipped,aiFallback:s.staleAi};s.windows.push(row);if(s.windows.length>600)s.windows.shift();s.lastLog=now;s.winTx=s.tx;s.winRx=s.rx;s.frames=s.physMS=s.aiMS=s.steps=0;$('coopMetrics').textContent='Perf8.0 · '+(s.slot===s.authority?'Физика здесь':'Физика удалённо')+' · ИИ '+(s.ai===s.slot?'здесь':'удалённо')+' | '+row.fps+' FPS · '+row.pingMs+' мс · ↑'+row.txKBs+' ↓'+row.rxKBs+' КБ/с';$('roomNetwork').textContent=row.packetAgeMs>1000?'!':'●';}
}
function coopTick(s,dt){
 if(s.slot!==s.authority){const f=1-Math.exp(-dt*18),age=Math.min(.12,Math.max(0,(coopNow()-s.lastWorld)/1000));for(const c of cars){const p=s.targets.get(c.id);if(!p)continue;c.x=lerp(c.x,p.x+p.vx*age,f);c.y=lerp(c.y,p.y+p.vy*age,f);c.a+=angleDiff(p.a,c.a)*f;for(const k of ['vx','vy','roll','pitch','steerAngle','rpm','throttle','brakeLights'])if(Number.isFinite(p[k]))c[k]=lerp(c[k]||0,p[k],f);if(c.alive)exhaustPuff(c,dt);}updateDebris(dt);updateHUD();return;}
 const start=coopNow();clock+=dt;shake*=Math.pow(.002,dt);syncObstacleGrid();tickHitBadges(dt);
 for(const c of cars){tickVehicleExtras(c,dt);engineSmoke(c,dt);if(c.alive){let ctrl;if(c.id===s.slot)ctrl=state==='playing'&&!document.hidden?mergedInput():coopIdle();else if(c.id<2)ctrl=coopNow()-s.inputAt<400?s.lastInput:coopIdle();else{const a=coopNow();if(s.ai!==s.slot&&coopNow()-s.aiAt<400&&s.aiCommands.has(c.id))ctrl=s.aiCommands.get(c.id);else{if(s.ai!==s.slot)s.staleAi++;ctrl=tacticalBattleAI(c,dt);}s.aiMS+=coopNow()-a;}drive(c,ctrl,dt);contactWall(c);resolveObstacleCollisions(c);}else{c.vx*=Math.exp(-8*dt);c.vy*=Math.exp(-8*dt);c.x=clamp(c.x+c.vx*dt,M+40,W-M-40);c.y=clamp(c.y+c.vy*dt,M+40,H-M-40);}}
 resolveCarCollisions();updateDebris(dt);updateHUD();s.physMS+=coopNow()-start;s.steps++;
}
const coopOldUpdate=update,coopOldRender=render,coopOldMain=goMainMenu,coopOldOpen=openMenu,coopOldBegin=begin;
update=function(dt){if(coopActive())coopTick(coop,dt);else coopOldUpdate(dt);};
render=function(now){if(coopActive())coop.frames++;return coopOldRender(now);};
goMainMenu=function(){coopCleanup();coopOldMain();};
openMenu=function(kind){coopOldOpen(kind);if(coopActive()&&kind==='pause'){$('descr').textContent='Локальная пауза. Напарник продолжает движение.';$('restart').hidden=true;}};
begin=function(restart=false,practice=null){if(coopActive()){if(state==='pause'){state='playing';$('overlay').hidden=true;clearInput();gameAudioStart();}return;}return coopOldBegin(restart,practice);};
$('mainMenu').onclick=goMainMenu;
$('onlinePlay').onclick=()=>{if(state!=='menu')return;$('onlineOverlay').hidden=false;$('overlay').hidden=true;$('onlineNick').value=settings.nick||'';coopStatus('Perf8.0 · прямое соединение, максимум 2 игрока.');};
$('createRoom').onclick=()=>coopJoin(true);$('joinRoom').onclick=()=>coopJoin(false);
$('onlineBack').onclick=()=>{coopCleanup();$('onlineOverlay').hidden=true;$('overlay').hidden=false;};
$('copyRoom').onclick=()=>{if(coop)navigator.clipboard?.writeText(coop.code).catch(()=>{});};
$('coopCopy').onclick=()=>{if(coop)navigator.clipboard?.writeText(coop.code).catch(()=>{});};
$('coopReset').onclick=()=>{if(coopActive())if(coop.slot===coop.authority)coopResetWorld(coop);else coopSend(coop,{t:'reset'},true);};
$('coopLogs').onclick=coopDownload;$('coopLiveLogs').onclick=coopDownload;
if(typeof window.addEventListener==='function')window.addEventListener('pagehide',()=>coopCleanup('page closed'));
