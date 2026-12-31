'use strict';
// Perf8.1.22: isolated two-player arena experiment. No survival state is sent or modified.
const COOP_VERSION=8,COOP_BUILD='Perf8.1.23',COOP_NS='impact-arena-perf815-',COOP_RATE=15,COOP_TIMEOUT=60000;
const COOP_ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}],iceTransportPolicy:'all'};
const coopIdle=()=>({gas:0,brake:0,steer:0,boost:false,handbrake:0});
let coop=null,coopLoader=null,coopHistory=[];
try{coopHistory=JSON.parse(localStorage.getItem('impact-coop-logs-v1')||'[]').slice(0,3);}catch{}
function coopActive(){return !!coop?.running;}
function coopNow(){return performance.now();}
function coopNumber(v,lo,hi,def=0){return typeof v==='number'&&Number.isFinite(v)?clamp(v,lo,hi):def;}
function coopControls(v){return {gas:coopNumber(v?.gas,0,1),brake:coopNumber(v?.brake,0,1),steer:coopNumber(v?.steer,-1.5,1.5),boost:v?.boost===true,handbrake:coopNumber(v?.handbrake,0,1)};}
function coopCode(){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',a=new Uint8Array(6);crypto.getRandomValues(a);return Array.from(a,n=>alphabet[n%alphabet.length]).join('');}
function coopStatus(t){$('onlineStatus').textContent=t;}
function coopRecord(s,event,details={}){
 if(!s)return;s.events??=[];s.events.push({ms:Math.round(coopNow()-(s.attemptAt??coopNow())),event,...details});if(s.events.length>250)s.events.shift();
}
function coopPhase(s,phase,msg){s.phase=phase;coopRecord(s,'phase',{phase});coopStatus(msg);}
function coopErrorInfo(e){return {type:String(e?.type||e?.name||'error').slice(0,80),message:String(e?.message||'').replace(/(?:\d{1,3}\.){3}\d{1,3}/g,'[ip]').replace(/(?:[0-9a-f]{0,4}:){2,}[0-9a-f:]*/gi,'[ip]').slice(0,240)};}
function coopDeadline(s,ms,fn){clearTimeout(s.deadline);s.deadline=setTimeout(()=>{if(coop===s)fn();},ms);}
function coopCandidateSummary(sdp){const counts={};for(const line of String(sdp||'').split(/\r?\n/)){if(!line.startsWith('a=candidate:'))continue;const m=line.match(/\btyp (host|srflx|prflx|relay)\b/);if(m)counts[m[1]]=(counts[m[1]]||0)+1;}return counts;}
function coopRtcWatch(s){
 const pc=s.conn?.peerConnection||s.nativePc;if(!pc)return;
 if(s.pc!==pc){s.pc=pc;coopRecord(s,'rtc.created');for(const event of ['connectionstatechange','iceconnectionstatechange','icegatheringstatechange','signalingstatechange'])pc.addEventListener(event,()=>{if(coop===s)coopRtcWatch(s);});
 pc.addEventListener('icecandidate',e=>{if(coop!==s)return;const c=e.candidate;coopRecord(s,c?'ice.candidate':'ice.gathering.complete',c?{type:c.type||'unknown',protocol:c.protocol||'unknown'}:{});});
 pc.addEventListener('icecandidateerror',e=>{if(coop===s)coopRecord(s,'ice.candidate.error',{code:e.errorCode,url:String(e.url||'').split('?')[0]});});
 }
 const rtc={connection:pc.connectionState,ice:pc.iceConnectionState,gathering:pc.iceGatheringState,signaling:pc.signalingState,channel:s.conn?.dataChannel?.readyState,local:coopCandidateSummary(pc.localDescription?.sdp),remote:coopCandidateSummary(pc.remoteDescription?.sdp)};
 if(JSON.stringify(rtc)!==JSON.stringify(s.rtc)){s.rtc=rtc;coopRecord(s,'rtc.state',rtc);if(!s.running&&s.phase==='ice')coopStatus('WebRTC: '+(rtc.ice||'new')+' · кандидаты '+Object.values(rtc.local).reduce((a,b)=>a+b,0)+' / '+Object.values(rtc.remote).reduce((a,b)=>a+b,0));}
 if(['connected','completed'].includes(rtc.ice)&&!s.statsRead){s.statsRead=true;pc.getStats?.().then(stats=>{if(coop!==s)return;let pair;stats.forEach(r=>{if(r.type==='candidate-pair'&&(r.nominated||r.selected)&&r.state==='succeeded')pair=r;});if(pair)coopRecord(s,'ice.selected',{local:stats.get(pair.localCandidateId)?.candidateType,remote:stats.get(pair.remoteCandidateId)?.candidateType,protocol:stats.get(pair.localCandidateId)?.protocol,rtt:pair.currentRoundTripTime});}).catch(()=>{});}
}
function coopIceFailure(s){coopRtcWatch(s);const r=s.rtc||{},local=Object.keys(r.local||{}),remote=Object.keys(r.remote||{});if(!s.incoming&&!remote.length&&r.signaling==='have-local-offer')return 'Комната не ответила на предложение WebRTC. Проверь, что создатель ещё в меню и обновил игру.';if(r.ice==='failed'||r.ice==='checking'||r.ice==='disconnected')return 'Не найден прямой маршрут ICE ('+r.ice+'). Возможна изоляция клиентов точки доступа. Скачай журнал.';if(!local.length)return 'WebRTC не обнаружил локальных кандидатов. Скачай журнал.';return 'Канал WebRTC не открылся ('+(r.ice||'нет ICE')+'). Скачай журнал.';}

function coopPeerLib(){if(window.Peer)return Promise.resolve();if(coopLoader)return coopLoader;coopLoader=new Promise((resolve,reject)=>{const el=document.createElement('script');let done=false;const finish=(e)=>{if(done)return;done=true;clearTimeout(timer);if(e){el.remove();reject(e);}else resolve();};const timer=setTimeout(()=>finish(Error('PeerJS CDN не ответил за 15 секунд')),15000);el.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';el.onload=()=>finish(window.Peer?null:Error('PeerJS не загрузился'));el.onerror=()=>finish(Error('Не удалось загрузить PeerJS CDN'));document.head.appendChild(el);}).catch(e=>{coopLoader=null;throw e;});return coopLoader;}
async function coopBenchmark(){
 // Real vehicle physics, bounded chunks, median steps/ms (avoids UI freeze).
 const c=makeCar(0,500,500,0,settings.vehicle),s=[];for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,0));const start=coopNow();let n=0;do{vehicleStep(c,{gas:.8,steer:Math.sin(n*.02),brake:0},1/60,true);n++;}while(coopNow()-start<18&&n<12000);s.push(n/Math.max(1,coopNow()-start));}s.sort((a,b)=>a-b);return Math.max(.01,s[6]);}
function coopProfile(score){return {model:settings.vehicle,color:settings.color,score,nick:nickValue($('onlineNick').value)||'Игрок',suspension:suspensionSetting(settings.vehicle)/100};}
function coopValidProfile(p){return p&&Object.hasOwn(VEHICLES,p.model)&&typeof p.color==='string'&&/^#[0-9a-f]{6}$/i.test(p.color)&&Number.isFinite(p.score)&&p.score>0&&p.score<1e6;}
function coopRole(mode,a,b){if(mode==='host')return {authority:0,ai:0};if(mode==='guest')return {authority:1,ai:1};const authority=b.score>a.score?1:0;if(mode==='split')return {authority,ai:1-authority};return {authority,ai:Math.max(a.score,b.score)/Math.min(a.score,b.score)<1.5?1-authority:authority};}
function coopSend(s,m,essential=false){if(coop!==s||!s.conn?.open){if(essential)coopRecord(s,'send.not-open',{packet:m.t});return false;}if(!essential&&(s.conn.bufferSize>4||s.conn.dataChannel?.bufferedAmount>64000)){s.skipped++;return false;}try{const str=JSON.stringify(m);s.conn.send(m);s.tx+=new TextEncoder().encode(str).length;if(['hello','setup','ready','start'].includes(m.t))coopRecord(s,'send',{packet:m.t});return true;}catch(e){coopRecord(s,'send.error',{packet:m.t,...coopErrorInfo(e)});return false;}}
function coopLogEntry(s,reason){return {build:COOP_BUILD,room:s.code,slot:s.slot,mode:s.mode,transport:s.transport||'peerjs',phase:s.phase,attempted:s.attempted||null,authority:s.authority,ai:s.ai,score:s.profiles?.map(p=>p.score),started:s.started||null,ended:new Date().toISOString(),reason,txBytes:s.tx,rxBytes:s.rx,skipped:s.skipped,staleAi:s.staleAi,frameErrors:s.frameErrors||0,simulationTicks:s.totalTicks||0,renderedFrames:s.totalFrames||0,rtc:s.rtc,events:(s.events||[]).slice(),windows:(s.windows||[]).slice(-600),browser:navigator.userAgent||null};}
function coopLog(s,reason){if(!s)return;coopHistory.unshift(coopLogEntry(s,reason));coopHistory=coopHistory.slice(0,3);try{localStorage.setItem('impact-coop-logs-v1',JSON.stringify(coopHistory));}catch{}}
function coopDownload(){const a=document.createElement('a'),log=coop?[coopLogEntry(coop,'live'),...coopHistory]:coopHistory;const u=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));a.href=u;a.download='impact-perf813-network.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);}
function coopCleanup(reason='exit'){const s=coop;if(!s)return;coopRtcWatch(s);coopRecord(s,'attempt.end',{reason});if(s.kind==='survival')coopSurvCleanup(s);coop=null;coopLog(s,reason);clearInterval(s.timer);clearInterval(s.watch);clearInterval(s.handshakeTimer);clearTimeout(s.deadline);clearTimeout(s.roomRetry);clearTimeout(s.signalRetry);coopReleaseWake(s);try{s.conn?.close();s.nativePc?.close();s.peer?.destroy();}catch{}$('onlineHud').hidden=true;$('coopMetrics').hidden=true;$('coopReset').hidden=true;$('coopCopy').hidden=true;$('createRoom').disabled=$('joinRoom').disabled=false;$('coopManualOut').value='';$('coopManualCopy').hidden=true;clearInput();}
function coopFail(s,msg){if(coop!==s)return;coopRecord(s,'failure',{message:msg});coopCleanup(msg);if(state!=='menu')coopOldMain();$('onlineOverlay').hidden=false;$('overlay').hidden=true;coopStatus(msg);}
function coopHandshake(s){if(coop!==s||s.running)return;coopSend(s,{t:'hello',v:COOP_VERSION,profile:s.profile},true);if(s.slot===0&&s.setup)coopSend(s,s.setup,true);if(s.slot===1&&s.setup)coopSend(s,{t:'ready'},true);}
function coopAttach(s,c){
 if(!c){coopFail(s,'PeerJS не вернул канал соединения.');return;}
 if(coop!==s||s.conn){if(c.open)c.close();else c.on('open',()=>c.close());return;}s.conn=c;coopPhase(s,'ice','Устанавливаем прямой канал WebRTC…');coopRtcWatch(s);coopDeadline(s,45000,()=>coopFail(s,coopIceFailure(s)));
 const opened=()=>{if(coop!==s||s.conn!==c||s.channelOpened)return;s.channelOpened=true;clearTimeout(s.roomRetry);s.roomRetry=null;coopReleaseWake(s);coopRtcWatch(s);s.lastRx=coopNow();coopPhase(s,'handshake','Канал открыт. Согласуем игру…');coopDeadline(s,15000,()=>coopFail(s,'Канал открыт, но согласование игры не завершилось. Скачай журнал.'));coopHandshake(s);s.handshakeTimer=setInterval(()=>coopHandshake(s),1000);};
 c.on('open',opened);
 c.on('data',raw=>{if(coop!==s||s.conn!==c)return;try{const str=typeof raw==='string'?raw:JSON.stringify(raw);if(!str||str.length>200000){coopRecord(s,'packet.invalid');return;}const m=typeof raw==='string'?JSON.parse(raw):raw;s.rx+=new TextEncoder().encode(str).length;if(['hello','setup','ready','start'].includes(m?.t))coopRecord(s,'receive',{packet:m.t});coopReceive(s,m);}catch(e){coopRecord(s,'packet.error',coopErrorInfo(e));if(!s.running)coopFail(s,'Ошибка обмена параметрами: '+(e.name||'JSON'));}});
 c.on('close',()=>{if(coop!==s||s.conn!==c)return;if(s.transport==='peerjs'&&s.slot===1&&!s.channelOpened){coopRetryRoom(s,'channel closed before opening');return;}coopFail(s,'Канал закрыт ('+(s.rtc?.ice||'WebRTC')+'). Скачай журнал.');});
 c.on('error',e=>{if(coop===s&&s.conn===c){coopRecord(s,'channel.error',coopErrorInfo(e));coopFail(s,'Ошибка канала WebRTC: '+(e?.type||e?.name||'неизвестно')+'. Скачай журнал.');}});
 if(c.open)opened();
}
function coopNewAttempt(code,create,transport='peerjs'){
 const s=coop={code,slot:create?0:1,transport,kind:$('coopKind').value==='survival'?'survival':'arena',mode:$('coopMode').value||'auto',bots:Math.round(coopNumber(Number($('coopBots').value),0,10,4)),tx:0,rx:0,skipped:0,staleAi:0,seq:0,lastSeq:-1,aiCommands:new Map(),lastInput:coopIdle(),lastRx:coopNow(),windows:[],fps:0,attemptAt:coopNow(),attempted:new Date().toISOString(),events:[]};$('createRoom').disabled=$('joinRoom').disabled=true;coopRecord(s,'attempt.begin',{role:create?'host':'guest',transport,secure:window.isSecureContext,online:navigator.onLine,hidden:!!document.hidden,namespace:COOP_NS,connection:navigator.connection?.effectiveType||null});s.watch=setInterval(()=>coopRtcWatch(s),300);return s;
}
// Keep the room registered when mobile browsers suspend their signaling socket.
function coopReleaseWake(s){const lock=s.wakeLock;s.wakeLock=null;if(lock)Promise.resolve(lock.release()).catch(()=>{});}
async function coopKeepAwake(s){if(coop!==s||s.running||s.channelOpened||document.hidden||s.wakeLock||s.wakePending||!navigator.wakeLock?.request)return;s.wakePending=true;
 try{const lock=await navigator.wakeLock.request('screen');if(coop!==s||s.running||s.channelOpened||document.hidden){await lock.release();return;}s.wakeLock=lock;coopRecord(s,'screen.wake.lock');lock.addEventListener?.('release',()=>{if(s.wakeLock===lock)s.wakeLock=null;});}catch(e){coopRecord(s,'screen.wake.unavailable',coopErrorInfo(e));}finally{s.wakePending=false;}}
function coopDiscardRoomChannel(s){const c=s.conn;s.conn=null;s.channelOpened=false;s.pc=null;s.rtc=null;s.statsRead=false;clearTimeout(s.deadline);try{c?.close();}catch{}}
function coopGuestConnect(s){
 if(coop!==s||s.running||s.conn||s.slot!==1)return;
 if(!s.peer?.open||s.peer.disconnected){coopSignalRecover(s,'guest socket unavailable');return;}
 s.roomSearchAt??=coopNow();s.roomTries=(s.roomTries||0)+1;
 coopPhase(s,'room','Ищем комнату '+s.code+' · попытка '+s.roomTries+' ('+COOP_BUILD+')…');coopRecord(s,'room.connect',{attempt:s.roomTries});
 try{coopAttach(s,s.peer.connect(COOP_NS+s.code,{serialization:'json',reliable:true,metadata:{version:COOP_VERSION,build:COOP_BUILD}}));}catch(e){coopRecord(s,'room.connect.error',coopErrorInfo(e));coopRetryRoom(s,'connect exception');}
}
function coopRetryRoom(s,reason){
 if(coop!==s||s.running||s.channelOpened||s.slot!==1)return;
 if(s.roomRetry!=null)return;
 coopDiscardRoomChannel(s);const elapsed=coopNow()-(s.roomSearchAt??coopNow());
 if(elapsed>=35000||(s.roomTries||0)>=12){coopFail(s,'Комната '+s.code+' не найдена сервером после '+(s.roomTries||0)+' попыток. На обоих открой '+COOP_BUILD+' и оставь меню создателя на экране. Если не помогло, скачай журналы с обоих устройств.');return;}
 coopPhase(s,'room-retry','Комната '+s.code+' пока не найдена. Повторяем поиск… ('+(s.roomTries||0)+'/12).');coopRecord(s,'room.retry',{reason,attempt:s.roomTries||0});
 s.roomRetry=setTimeout(()=>{s.roomRetry=null;coopGuestConnect(s);},2500);
}
function coopSignalRecover(s,reason){
 if(coop!==s||s.running||s.conn?.open||s.signalRetry!=null)return;
 s.signalRecoveryAt??=coopNow();if(coopNow()-s.signalRecoveryAt>35000){coopFail(s,'Не удалось восстановить регистрацию PeerJS. Скачай сетевой журнал.');return;}
 coopRecord(s,'signaling.retry',{reason});coopPhase(s,'signaling-retry','Восстанавливаем регистрацию '+(s.slot===0?'комнаты '+s.code:'гостя')+'…');
 clearTimeout(s.deadline);
 s.signalRetry=setTimeout(()=>{s.signalRetry=null;if(coop!==s||s.running||s.conn?.open)return;try{
  if(s.peer&&!s.peer.destroyed&&s.peer.disconnected)s.peer.reconnect();
  else if(!s.peer||s.peer.destroyed)coopOpenSignal(s);
  else if(s.peer.open){if(reason==='guest socket unavailable'){coopGuestConnect(s);return;}s.peer.disconnect();clearTimeout(s.signalRetry);s.signalRetry=null;s.peer.reconnect();}
  else {const old=s.peer;s.peer=null;old.destroy();coopOpenSignal(s);}
  if(!s.peer?.open)coopDeadline(s,12000,()=>coopSignalRecover(s,'registration timeout'));
 }catch(e){coopRecord(s,'signaling.reconnect.error',coopErrorInfo(e));coopSignalRecover(s,'reconnect exception');}},1000);
}
function coopHostWaiting(s){clearTimeout(s.deadline);$('roomInput').value=s.code;$('coopCopy').hidden=false;coopPhase(s,'waiting','Комната '+s.code+' · '+COOP_BUILD+' · ожидаем второго игрока. Оставь эту страницу открытой.');coopKeepAwake(s);}
function coopOpenSignal(s){
 if(coop!==s)return;const create=s.slot===0,options={debug:0,secure:true,config:COOP_ICE};
 coopPhase(s,'signaling','Регистрация на бесплатном сервере PeerJS…');const peer=s.peer=create?new window.Peer(COOP_NS+s.code,options):new window.Peer(options);
 const current=()=>coop===s&&s.peer===peer;
 coopDeadline(s,20000,()=>coopSignalRecover(s,'registration timeout'));
 peer.on('open',()=>{if(!current())return;clearTimeout(s.signalRetry);s.signalRetry=null;s.signalRecoveryAt=null;coopRecord(s,'signaling.open',{restored:!!s.registered});s.registered=true;if(s.conn){coopRecord(s,'signaling.restored');return;}if(create)coopHostWaiting(s);else if(s.roomRetry==null)coopGuestConnect(s);});
 peer.on('connection',c=>{if(!current()){c.close();return;}coopRecord(s,'room.incoming',{version:c.metadata?.version||null,build:c.metadata?.build||null});if(create&&!s.conn){s.incoming=true;coopAttach(s,c);}else if(c.open)c.close();else c.on('open',()=>c.close());});
 peer.on('error',e=>{if(!current())return;const type=e?.type||'unknown';coopRecord(s,'signaling.error',coopErrorInfo(e));if(s.conn?.open)return;
  if(type==='peer-unavailable'&&!create&&!s.channelOpened){coopRetryRoom(s,type);return;}
  if(['network','server-error','socket-error','socket-closed','disconnected'].includes(type)||type==='unavailable-id'&&s.registered){if(!s.channelOpened&&(!s.conn||!create)){if(s.conn)coopDiscardRoomChannel(s);coopSignalRecover(s,type);return;}}
  const messages={'peer-unavailable':'Комната не найдена. Проверь код и версию игры.','unavailable-id':'Код комнаты уже занят. Создай новую.','webrtc':'Ошибка WebRTC до открытия канала.'};coopFail(s,(messages[type]||'Ошибка PeerJS: '+type)+' Скачай журнал.');});
 peer.on('disconnected',()=>{if(!current())return;coopRecord(s,'signaling.disconnected');if(s.conn?.open)return;if(!s.channelOpened&&(!s.conn||!create)){if(s.conn)coopDiscardRoomChannel(s);coopSignalRecover(s,'socket disconnected');}});
 peer.on('close',()=>{if(current()&&!s.conn?.open){if(!s.channelOpened&&(!s.conn||!create)){if(s.conn)coopDiscardRoomChannel(s);coopSignalRecover(s,'socket closed');}else coopFail(s,'PeerJS закрыл соединение. Скачай журнал.');}});
}
async function coopJoin(create){
 if(coop)return;const code=create?coopCode():$('roomInput').value.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(code)){coopStatus('Введите код из 6 английских букв/цифр.');return;}
 const s=coopNewAttempt(code,create);coopKeepAwake(s);
 try{coopPhase(s,'library','Загружаем PeerJS…');await coopPeerLib();if(coop!==s)return;coopRecord(s,'library.ready');coopPhase(s,'benchmark','Тест производительности…');s.profile=coopProfile(await coopBenchmark());if(coop!==s)return;coopRecord(s,'benchmark.done',{score:s.profile.score});coopOpenSignal(s);
 }catch(e){coopRecord(s,'exception',coopErrorInfo(e));coopFail(s,e.message||'Ошибка подключения');}
}
function coopVisibilityChanged(){const s=coop;if(!s)return;coopRecord(s,document.hidden?'page.hidden':'page.visible');if(document.hidden){s.hiddenAt=coopNow();return;}const away=coopNow()-(s.hiddenAt??coopNow());s.hiddenAt=null;coopKeepAwake(s);
 if(s.transport!=='peerjs'||s.running||s.conn||!s.peer)return;
 if(s.peer.disconnected||s.peer.destroyed){coopSignalRecover(s,'page resumed');return;}
 // A suspended browser can report open even when the server lost its registration.
 if(s.slot===0&&s.registered&&away>5000){try{s.peer.disconnect();}catch(e){coopRecord(s,'signaling.disconnect.error',coopErrorInfo(e));}coopSignalRecover(s,'host resumed after suspension');}
}
document.addEventListener('visibilitychange',coopVisibilityChanged);
window.addEventListener('online',()=>{const s=coop;if(s?.transport==='peerjs'&&!s.running&&!s.conn&&(s.peer?.disconnected||s.peer?.destroyed))coopSignalRecover(s,'network restored');});
// Native manual signaling fallback: exchange SDP once, never send it to a third party.
// The transport remains WebRTC and can still fail if the hotspot isolates clients.
function coopNativeAdapter(pc,dc){
 return {peerConnection:pc,dataChannel:dc,get open(){return dc.readyState==='open';},get bufferSize(){return 0;},on(event,fn){const names={data:'message',open:'open',close:'close',error:'error'};dc.addEventListener(names[event]||event,e=>fn(event==='data'?e.data:e));},send(m){dc.send(JSON.stringify(m));},close(){dc.close();}};
}
function coopPackSdp(s,type){const desc=s.nativePc.localDescription;return JSON.stringify({v:COOP_VERSION,room:s.code,type,sdp:desc.sdp});}
function coopParseSdp(raw,type){if(typeof raw!=='string'||raw.length>100000)throw Error('Слишком длинный или пустой код');const v=JSON.parse(raw.trim());if(v?.v!==COOP_VERSION||v.type!==type||! /^[A-Z0-9]{6}$/.test(v.room)||typeof v.sdp!=='string'||!v.sdp.startsWith('v=0'))throw Error('Неподходящий код '+type+'. Проверь версию и шаг.');return v;}
function coopGather(pc){if(pc.iceGatheringState==='complete')return Promise.resolve(true);return new Promise(resolve=>{const end=(ok)=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',step);resolve(ok);};const step=()=>{if(pc.iceGatheringState==='complete')end(true);};const timer=setTimeout(()=>end(false),12000);pc.addEventListener('icegatheringstatechange',step);step();});}
function coopNativePc(s){if(typeof RTCPeerConnection!=='function')throw Error('Браузер не поддерживает WebRTC');s.nativePc=new RTCPeerConnection(COOP_ICE);coopRtcWatch(s);return s.nativePc;}
async function coopManual(create){
 if(coop)return;let incoming;try{if(!create)incoming=coopParseSdp($('coopManualIn').value,'offer');}catch(e){coopStatus('Неверное предложение: '+e.message);return;}
 const s=coopNewAttempt(create?coopCode():incoming.room,create,'manual');$('coopManualOut').value='';
 try{coopPhase(s,'benchmark','Ручное соединение · тест производительности…');s.profile=coopProfile(await coopBenchmark());if(coop!==s)return;coopRecord(s,'benchmark.done',{score:s.profile.score});const pc=coopNativePc(s);
 if(create){const dc=pc.createDataChannel('impact-801',{ordered:true});coopAttach(s,coopNativeAdapter(pc,dc));coopPhase(s,'manual-offer','Собираем предложение WebRTC…');await pc.setLocalDescription(await pc.createOffer());}else{pc.addEventListener('datachannel',e=>{if(coop===s)coopAttach(s,coopNativeAdapter(pc,e.channel));});coopPhase(s,'manual-answer','Собираем ответ WebRTC…');await pc.setRemoteDescription({type:'offer',sdp:incoming.sdp});await pc.setLocalDescription(await pc.createAnswer());}
 const complete=await coopGather(pc);if(coop!==s)return;coopRtcWatch(s);coopRecord(s,'manual.gathered',{complete,kind:create?'offer':'answer'});$('coopManualOut').value=coopPackSdp(s,create?'offer':'answer');$('coopManualCopy').hidden=false;
 if(!s.channelOpened){coopPhase(s,create?'manual-wait-answer':'manual-wait-connect',create?'Скопируй предложение гостю. Затем вставь его ответ сюда и нажми «Принять ответ».':'Скопируй ответ создателю. Ожидаем соединение…');coopDeadline(s,180000,()=>coopFail(s,coopIceFailure(s)));}
 }catch(e){if(coop===s){coopRecord(s,'manual.error',coopErrorInfo(e));coopFail(s,'Ручное соединение: '+e.message);}}
}
async function coopManualAnswer(){const s=coop;if(!s||s.transport!=='manual'||s.slot!==0||s.phase!=='manual-wait-answer'){coopStatus('Сначала создай ручное предложение.');return;}try{const answer=coopParseSdp($('coopManualIn').value,'answer');if(answer.room!==s.code)throw Error('Ответ относится к другой комнате');coopRecord(s,'manual.answer.accepted');coopPhase(s,'ice','Ответ принят. Проверяем прямой канал…');await s.nativePc.setRemoteDescription({type:'answer',sdp:answer.sdp});if(coop===s&&!s.channelOpened)coopDeadline(s,45000,()=>coopFail(s,coopIceFailure(s)));}catch(e){coopRecord(s,'manual.answer.error',coopErrorInfo(e));if(!s.channelOpened)s.phase='manual-wait-answer';coopStatus('Ответ не принят: '+e.message);}}
function coopReceive(s,m){
 if(!m||typeof m.t!=='string')return;
 if(m.t==='hello'&&!s.running){if(m.v!==COOP_VERSION||!coopValidProfile(m.profile)){coopFail(s,'Несовместимая сборка или профиль. Оба откройте Perf8.1.22.');return;}s.other=m.profile;s.lastRx=coopNow();if(s.slot===0){if(!s.setup){s.profiles=[s.profile,s.other];const roles=s.kind==='survival'?{authority:0,ai:0}:coopRole(s.mode,s.profile,s.other);s.setup={t:'setup',v:COOP_VERSION,profiles:s.profiles,...roles,kind:s.kind||'arena',mode:s.mode,bots:s.bots,round:1};}coopSend(s,s.setup,true);}return;}
 if(m.t==='setup'&&s.slot===1&&!s.running&&m.v===COOP_VERSION&&Array.isArray(m.profiles)&&m.profiles.length===2&&m.profiles.every(coopValidProfile)&&[0,1].includes(m.authority)&&[0,1].includes(m.ai)){if(m.profiles[1].model!==s.profile.model||m.profiles[1].score!==s.profile.score){coopFail(s,'Получены параметры другого игрока.');return;}s.setup=m;coopSend(s,{t:'ready'},true);return;}
 if(m.t==='ready'&&s.slot===0&&s.setup){if(coopSend(s,{t:'start'},true)&&!s.running)coopStart(s,s.setup);return;}
 if(m.t==='start'&&s.slot===1&&!s.running&&s.setup){coopStart(s,s.setup);return;}
 if(!s.running)return;s.lastRx=coopNow();
 if(m.t==='ping'&&typeof m.at==='number'){coopSend(s,{t:'pong',at:m.at},true);return;}
 if(m.t==='pong'&&typeof m.at==='number'){s.rtt=coopNumber(coopNow()-m.at,0,60000);return;}
 if(s.kind==='survival'){coopSurvReceive(s,m);return;}
 if(m.t==='input'&&s.slot===s.authority&&m.round===s.round){s.lastInput=coopControls(m.ctrl);s.inputAt=coopNow();return;}
 if(m.t==='ai'&&s.slot===s.authority&&s.ai!==s.slot&&m.round===s.round&&Array.isArray(m.commands)){s.aiCommands=new Map(m.commands.slice(0,10).filter(p=>Array.isArray(p)&&Number.isInteger(p[0])&&p[0]>=2&&p[0]<s.bots+2).map(p=>[p[0],coopControls(p[1])]));s.aiAt=coopNow();return;}
 if(m.t==='world'&&s.slot!==s.authority&&m.round===s.round&&Number.isInteger(m.seq)&&m.seq>s.lastSeq&&Array.isArray(m.cars)){coopApplyWorld(s,m);return;}
 if(m.t==='reset'&&s.slot===s.authority){coopResetWorld(s);return;}
 if(m.t==='round'&&s.slot!==s.authority&&m.round===s.round+1){s.round=m.round;coopBuildWorld(s);return;}
}
function coopBuildWorld(s){
 resetDeath();configureMatch(false,true);activateArena('impact');invalidateObstacleGrid();testMode=false;rallyActive=false;bombState=null;highway=null;sportBall=null;clock=0;killCount=0;particles=[];skids=[];looseParts=[];pickups=[];shake=0;hitBadges=[];gameAudioReset();
 cars=s.profiles.map((p,i)=>{const c=makeCar(i,W*(i?.80:.20),H*.5,i?Math.PI:0,p.model);c.color=p.color;c.suspension=coopNumber(p.suspension,0,1,.5);return c;});
 const models=['caprice','coupe','pickup','sedan','suv'].filter(k=>VEHICLES[k]);for(let i=0;i<s.bots;i++){const model=models[i%models.length]||s.profiles[0].model;const c=makeCar(i+2,W/2,H/2,0,model),r=Math.hypot(c.spec.length,c.spec.width)/2;
 let best=null,clearance=-Infinity;for(let y=H*.15;y<=H*.85;y+=H*.14)for(let x=W*.12;x<=W*.88;x+=W*.095){const gap=Math.min(...cars.map(o=>Math.hypot(x-o.x,y-o.y)-Math.hypot(o.spec.length,o.spec.width)/2-r),...obstacles.map(o=>Math.hypot(x-o.x,y-o.y)-o.r-r));if(gap>clearance){clearance=gap;best={x,y};}}c.x=best.x;c.y=best.y;c.a=Math.atan2(H/2-c.y,W/2-c.x);c.spawn={x:c.x,y:c.y,a:c.a};c.color=palette[(i+2)%palette.length];cars.push(c);}
 player=cars[s.slot];s.targets=new Map();s.lastSeq=-1;s.seq=0;s.lastInput=coopIdle();s.inputAt=0;s.aiCommands.clear();s.aiAt=0;s.worldAt=0;s.lastWorld=0;s.correction=0;clearInput();updateCamera(1,true);updateHUD();
}
function coopStart(s,setup){iaTripMeters=0;clearTimeout(s.deadline);clearInterval(s.handshakeTimer);s.phase='playing';coopRecord(s,'game.start');Object.assign(s,{kind:setup.kind==='survival'?'survival':'arena',profiles:setup.profiles,authority:setup.kind==='survival'?0:setup.authority,ai:setup.kind==='survival'?0:setup.ai,mode:setup.mode,bots:Math.round(coopNumber(setup.bots,0,10,4)),round:1,running:true,started:new Date().toISOString(),lastRx:coopNow(),lastPing:0,lastLog:coopNow(),frames:0,frameAt:coopNow(),lastRendered:coopNow(),frameErrors:0,totalTicks:0,totalFrames:0,frameFaults:{},audioFault:false,fps:0,physMS:0,aiMS:0,steps:0,winTx:0,winRx:0});if(s.kind==='survival'){try{coopSurvStart(s);}catch(e){coopFrameError(s,'survival.start',e);coopFail(s,'Ошибка запуска выживания: '+e.message);return;}}else coopBuildWorld(s);state='playing';$('overlay').hidden=true;$('onlineOverlay').hidden=true;document.body.classList.remove('in-front-menu');$('onlineHud').hidden=false;$('roomCode').textContent=s.code;$('roomPlayers').textContent='2/2';$('coopMetrics').hidden=false;$('coopReset').hidden=s.kind==='survival';try{gameAudioStart();}catch(e){coopFrameError(s,'audio.start',e);}prev=coopNow();accum=0;iaPerfSampleRender=false;iaPerfLast=null;iaEnsureLoop();s.timer=setInterval(()=>coopNetwork(s),1000/(s.kind==='survival'?30:COOP_RATE));notify((s.kind==='survival'?'СОВМЕСТНОЕ ВЫЖИВАНИЕ':'СЕТЕВОЙ ПОЛИГОН')+' · '+s.code);}
function coopResetWorld(s){iaTripMeters=0;s.round++;coopSend(s,{t:'round',round:s.round},true);coopBuildWorld(s);}
const COOP_FIELDS=['x','y','a','vx','vy','hp','boost','roll','pitch','steerAngle','rpm','redline','gear','throttle','brakeLights','yawRate','slip','frontSlip','rearSlip','wheelSpin','flash','damageVersion','lastHit','lastHitAt','armorUntil','spawnShield'];
function coopSnapshot(c){const p={carPack:iaCarPack,id:c.id,alive:c.alive,boosting:!!c.boosting,panels:c.panels,marks:c.marks?.slice(-30).map(({texture,...mark})=>mark)||[],doorHits:c.doorHits,stats:c.stats};for(const k of COOP_FIELDS)p[k]=Number.isFinite(c[k])?c[k]:0;return p;}
function coopApplyWorld(s,m){if(m.cars.length!==cars.length||!Number.isFinite(m.clock)||m.cars.some((p,i)=>p?.id!==cars[i].id||!['x','y','a','hp','vx','vy'].every(k=>Number.isFinite(p[k]))))return;const first=!s.lastWorld;s.lastWorld=coopNow();s.lastSeq=m.seq;clock=m.clock;s.correction=0;
 for(const raw of m.cars){const p=iaAdaptCarSnapshot(raw);const c=cars[p.id];s.correction=Math.max(s.correction,Math.hypot(c.x-p.x,c.y-p.y));if(first||Math.hypot(c.x-p.x,c.y-p.y)>350){c.x=p.x;c.y=p.y;c.a=p.a;}s.targets.set(c.id,p);const changed=first||c.damageVersion!==p.damageVersion;for(const k of COOP_FIELDS)if(!['x','y','a','vx','vy','roll','pitch','steerAngle','rpm','throttle','brakeLights'].includes(k)&&Number.isFinite(p[k]))c[k]=p[k];if(c.alive&&!p.alive)spark(p.x,p.y,24,'#ff8650',150);c.alive=!!p.alive;c.boosting=!!p.boosting;if(p.panels&&typeof p.panels==='object')c.panels=p.panels;if(changed&&Array.isArray(p.marks))c.marks=p.marks.slice(-30).map(({texture,...mark})=>mark);if(p.doorHits)c.doorHits=p.doorHits;if(p.stats)c.stats=p.stats;}
}
function coopNetwork(s){if(coop!==s||!s.running)return;const now=coopNow();if(!document.hidden&&now-s.frameAt>1500&&now-(s.lastWatchdog||0)>1500){s.lastWatchdog=now;coopRecord(s,'frame.watchdog',{ageMs:Math.round(now-s.frameAt)});iaEnsureLoop();}if(now-s.lastRx>COOP_TIMEOUT){coopFail(s,'Связь потеряна более чем на 60 секунд.');return;}
 if(s.kind==='survival')coopSurvNetwork(s,now);else if(s.slot===s.authority){coopSend(s,{t:'world',round:s.round,seq:++s.seq,clock,cars:cars.map(coopSnapshot)});}else{coopSend(s,{t:'input',round:s.round,ctrl:state==='playing'&&!document.hidden?coopControls(mergedInput()):coopIdle()});if(s.ai===s.slot&&s.lastWorld&&now-s.lastWorld<500){const start=coopNow(),commands=[];for(const c of cars)if(c.id>=2&&c.alive)commands.push([c.id,coopControls(tacticalBattleAI(c,1/COOP_RATE))]);s.aiMS+=coopNow()-start;coopSend(s,{t:'ai',round:s.round,commands});}}
 if(now-s.lastPing>1000){s.lastPing=now;coopSend(s,{t:'ping',at:now},true);}
 if(now-s.lastLog>=1000){const sec=(now-s.lastLog)/1000;const row={sec:Math.round(clock),fps:Math.round(s.frames/sec),frameErrors:s.frameErrors,totalTicks:s.totalTicks,renderAgeMs:Math.round(now-s.lastRendered),pingMs:Math.round(s.rtt||0),txKBs:+((s.tx-s.winTx)/sec/1024).toFixed(2),rxKBs:+((s.rx-s.winRx)/sec/1024).toFixed(2),physicsMsPerTick:+(s.physMS/Math.max(1,s.steps)).toFixed(2),aiMsPerSecond:+(s.aiMS/sec).toFixed(2),correctionPx:Math.round(s.correction||0),packetAgeMs:Math.round(now-s.lastRx),skipped:s.skipped,aiFallback:s.staleAi,motionPackets:s.motionPackets||0,motionGaps:s.motionGaps||0,motionJitterMs:Math.round((s.motionJitter||0)*1000),motionBufferMs:Math.round((s.motionDelay||0)*1000),motionExtrapolated:s.motionExtrapolated||0,maxMotionFrameGapMs:Math.round(s.lastRenderGap||0)};s.windows.push(row);if(s.windows.length>600)s.windows.shift();s.lastLog=now;s.winTx=s.tx;s.winRx=s.rx;s.frames=s.physMS=s.aiMS=s.steps=0;s.lastRenderGap=0;$('coopMetrics').textContent=COOP_BUILD+' · '+(s.slot===s.authority?'Физика здесь':'Физика удалённо')+' · ИИ '+(s.ai===s.slot?'здесь':'удалённо')+' | '+row.fps+' FPS · '+row.pingMs+' мс · ↑'+row.txKBs+' ↓'+row.rxKBs+' КБ/с'+(row.fps===0?' · '+(s.lastFrameFault||'Нет кадров — проверка цикла'):'');$('roomNetwork').textContent=row.packetAgeMs>1000?'!':'●';}
}
function coopTick(s,dt){iaTripTick(dt);
 if(s.kind==='survival')return coopSurvTick(s,dt);
 if(s.slot!==s.authority){const f=1-Math.exp(-dt*18),age=Math.min(.12,Math.max(0,(coopNow()-s.lastWorld)/1000));for(const c of cars){const p=s.targets.get(c.id);if(!p)continue;c.x=lerp(c.x,p.x+p.vx*age,f);c.y=lerp(c.y,p.y+p.vy*age,f);c.a+=angleDiff(p.a,c.a)*f;for(const k of ['vx','vy','roll','pitch','steerAngle','rpm','throttle','brakeLights'])if(Number.isFinite(p[k]))c[k]=lerp(c[k]||0,p[k],f);if(c.alive)exhaustPuff(c,dt);}updateDebris(dt);updateHUD();return;}
 const start=coopNow();clock+=dt;shake*=Math.pow(.002,dt);syncObstacleGrid();tickHitBadges(dt);
 for(const c of cars){tickVehicleExtras(c,dt);engineSmoke(c,dt);if(c.alive){let ctrl;if(c.id===s.slot)ctrl=state==='playing'&&!document.hidden?mergedInput():coopIdle();else if(c.id<2)ctrl=coopNow()-s.inputAt<400?s.lastInput:coopIdle();else{const a=coopNow();if(s.ai!==s.slot&&coopNow()-s.aiAt<400&&s.aiCommands.has(c.id))ctrl=s.aiCommands.get(c.id);else{if(s.ai!==s.slot)s.staleAi++;ctrl=tacticalBattleAI(c,dt);}s.aiMS+=coopNow()-a;}drive(c,ctrl,dt);contactWall(c);resolveObstacleCollisions(c);}else{c.vx*=Math.exp(-8*dt);c.vy*=Math.exp(-8*dt);c.x=clamp(c.x+c.vx*dt,M+40,W-M-40);c.y=clamp(c.y+c.vy*dt,M+40,H-M-40);}}
 resolveCarCollisions();updateDebris(dt);updateHUD();s.physMS+=coopNow()-start;s.steps++;
}
const coopOldUpdate=update,coopOldRender=render,coopOldMain=goMainMenu,coopOldOpen=openMenu,coopOldBegin=begin;
update=function(dt){if(coopActive())coopTick(coop,dt);else coopOldUpdate(dt);};
function coopFrameError(s,stage,e){
 s.frameErrors=(s.frameErrors||0)+1;s.lastFrameFault=stage+': '+(e?.name||'error');s.frameFaults??={};const last=s.frameFaults[stage];if(last===undefined||coopNow()-last>5000){s.frameFaults[stage]=coopNow();coopRecord(s,'frame.error',{stage,...coopErrorInfo(e),stack:String(e?.stack||'').split('\n').slice(0,5).join('\n').slice(0,600)});console.error('Coop frame '+stage,e);}
}
function coopFrame(now){
 const s=coop;if(!s?.running)return;s.frameAt=coopNow();const dt=Math.min(.1,Math.max(0,(now-prev)/1000));prev=now;accum+=dt;
 try{readPad();}catch(e){coopFrameError(s,'input',e);}
 let n=0;while(accum>=1/60&&n++<6){accum-=1/60;try{coopTick(s,1/60);s.totalTicks++;}catch(e){coopFrameError(s,'simulation',e);break;}}accum=Math.min(accum,1/60);
 try{if(s.kind==='survival'&&s.slot===1&&!s.loading)csvRenderMotion(s);if(s.kind!=='survival'||!s.loading)updateCamera(dt);}catch(e){coopFrameError(s,'camera',e);}
 try{if(s.kind==='survival'&&s.loading)return;coopOldRender(now);s.frames++;s.totalFrames++;s.lastRendered=coopNow();if(s.totalFrames===1)coopRecord(s,'frame.first',{ticks:s.totalTicks});}catch(e){coopFrameError(s,'render',e);if(typeof ctx.reset==='function')ctx.reset();}
 if(!s.audioFault){try{gameAudioUpdate();if(typeof sv29Ambience==='function')sv29Ambience();updateMenuMusic();updateRaceMusic();}catch(e){s.audioFault=true;coopFrameError(s,'audio',e);}}
}
window.addEventListener('error',e=>{if(coopActive())coopFrameError(coop,'uncaught',e.error||Error(e.message));});
goMainMenu=function(){const was=typeof coopSurvActive==='function'&&coopSurvActive();coopCleanup();if(was)newRound();coopOldMain();};
openMenu=function(kind){coopOldOpen(kind);if(coopActive()&&kind==='pause'){$('descr').textContent='Локальная пауза. Напарник продолжает движение.';$('restart').hidden=true;}};
begin=function(restart=false,practice=null){if(coopActive()){if(state==='pause'){state='playing';$('overlay').hidden=true;clearInput();gameAudioStart();}return;}return coopOldBegin(restart,practice);};
$('mainMenu').onclick=goMainMenu;
$('onlinePlay').onclick=()=>{if(state!=='menu')return;$('onlineOverlay').hidden=false;$('overlay').hidden=true;$('onlineNick').value=settings.nick||'';coopStatus(COOP_BUILD+' · прямое соединение, максимум 2 игрока.');};
$('createRoom').onclick=()=>coopJoin(true);$('joinRoom').onclick=()=>coopJoin(false);
$('onlineBack').onclick=()=>{coopCleanup();$('onlineOverlay').hidden=true;$('overlay').hidden=false;};
$('copyRoom').onclick=()=>{if(coop)navigator.clipboard?.writeText(coop.code).catch(()=>{});};
$('coopCopy').onclick=()=>{if(coop)navigator.clipboard?.writeText(coop.code).catch(()=>{});};
$('coopReset').onclick=()=>{if(coopActive()&&coop.kind!=='survival')if(coop.slot===coop.authority)coopResetWorld(coop);else coopSend(coop,{t:'reset'},true);};
$('coopManualHost').onclick=()=>coopManual(true);$('coopManualGuest').onclick=()=>coopManual(false);$('coopManualAnswer').onclick=coopManualAnswer;$('coopManualCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('coopManualOut').value);coopStatus('Код скопирован. Отправь его второму игроку.');}catch{$('coopManualOut').select();coopStatus('Выделенный код скопируй вручную.');}};
$('coopLogs').onclick=coopDownload;$('coopLiveLogs').onclick=coopDownload;
if(typeof window.addEventListener==='function')window.addEventListener('pagehide',e=>{if(e.persisted)coopRecord(coop,'page.cached');else coopCleanup('page closed');});
