'use strict';
// Performance diagnostics: numeric accumulators only in the frame loop.
// Context snapshots and DOM updates at most once per 2 seconds. Storage writes
// happen on pause, exit, export or when the page is backgrounded, not in driving.
const iaPerfBuild='33.1.1-perf3';
const iaPerfKey='impact-arena-perf-v2';
const iaPerfHistory=(()=>{try{const a=JSON.parse(localStorage.getItem(iaPerfKey)||'[]');return Array.isArray(a)?a.slice(0,3):[];}catch{return [];}})();
const iaPerfStat=document.getElementById('iaFpsStat'),iaPerfHud=document.getElementById('iaFps'),iaPerfDownload=document.getElementById('iaPerfDownload'),iaPerfStatus=document.getElementById('iaPerfStatus');
const iaPerfEnabled=new URLSearchParams(location.search).get('diag')!=='off';
const iaPerfRound=n=>Math.round(n*100)/100;
let iaPerfRun=null,iaPerfLast=null,iaPerfWindow=null;
function iaPerfTotals(){return {frames:0,ms:0,max:0,slow33:0,slow50:0,slow100:0,update:0,draw:0,audio:0,ticks:0};}
function iaPerfAdd(t,dt,u,r,a,k){
 t.frames++;t.ms+=dt;if(dt>t.max)t.max=dt;
 if(dt>33.34)t.slow33++;if(dt>50)t.slow50++;if(dt>100)t.slow100++;
 t.update+=u;t.draw+=r;t.audio+=a;t.ticks+=k;
}
function iaPerfSummary(t){
 const n=t.frames||1;
 return {frames:t.frames,seconds:iaPerfRound(t.ms/1000),fps:t.ms?iaPerfRound(t.frames*1000/t.ms):null,maxFrameMs:iaPerfRound(t.max),over33ms:t.slow33,over50ms:t.slow50,over100ms:t.slow100,updateMsPerFrame:iaPerfRound(t.update/n),renderMsPerFrame:iaPerfRound(t.draw/n),audioMsPerFrame:iaPerfRound(t.audio/n),ticksPerFrame:iaPerfRound(t.ticks/n)};
}
function iaPerfContext(){
 const r=typeof customRun==='undefined'?null:customRun,near={},all={};let alive=0,nearby=0;
 for(const c of cars){if(!c.alive||c.sv32Gone)continue;alive++;if(c===player)continue;const f=c.faction||'other';all[f]=(all[f]||0)+1;const dx=c.x-player.x,dy=c.y-player.y;if(dx*dx+dy*dy<=700*700){nearby++;near[f]=(near[f]||0)+1;}}
 const tanker=cars.find(c=>c.tanker);
 return {tanker:tanker?{speedKmh:iaPerfRound(Math.hypot(tanker.vx,tanker.vy)*.28),stopped:!!tanker.tankerStopped,escaped:!!tanker.tankerEscaped,driverHp:tanker.driverHP,x:iaPerfRound(tanker.x),y:iaPerfRound(tanker.y)}:null,map:r?.id||arenaKey,weather:r?.weather||null,hour:r&&Number.isFinite(r.hour)?iaPerfRound(r.hour):null,wetness:r?iaPerfRound(r.wetness||0):null,aliveCars:alive,totalCars:cars.length,nearbyBots:nearby,nearbyFactions:near,allFactions:all,obstacles:obstacles.length,particles:particles.length,skids:skids.length,looseParts:looseParts.length,playerHp:iaPerfRound(player?.hp||0),transition:!!r?.transition};
}
function iaPerfRefreshButton(){
 iaPerfDownload.textContent='Скачать журнал FPS · '+iaPerfHistory.length+'/3';
}
function iaPerfSave(){
 try{localStorage.setItem(iaPerfKey,JSON.stringify(iaPerfHistory));return true;}catch{return false;}
}
function iaPerfFlush(){
 const w=iaPerfWindow,r=iaPerfRun;iaPerfWindow=null;
 if(!w||!r||!w.totals.frames)return;
 const s={atSec:iaPerfRound(w.start/1000),...w.context,...iaPerfSummary(w.totals)};
 r.windows.push(s);if(r.windows.length>120)r.windows.shift();
 r.worst.push(s);r.worst.sort((a,b)=>a.fps-b.fps||b.maxFrameMs-a.maxFrameMs);if(r.worst.length>8)r.worst.length=8;
 // Only windows lasting at least one second enter min FPS (a pause/transition can split a window).
 if(s.seconds>=1)r.minWindowFps=r.minWindowFps==null?s.fps:Math.min(r.minWindowFps,s.fps);
 const f=w.totals.frames*1000/w.totals.ms;
 if(w.totals.ms>=1000){iaPerfHud.textContent=f<10?f.toFixed(1):String(Math.round(f));iaPerfHud.style.color=f>=50?'#8ff4cf':f>=30?'#ffdc88':'#ff8f8f';}
}
function iaPerfPause(){
 iaPerfLast=null;iaPerfStat.hidden=true;if(!iaPerfRun)return;
 iaPerfFlush();iaPerfRun.summary=iaPerfSummary(iaPerfRun.totals);
 iaPerfSave();iaPerfRefreshButton();
}
function iaPerfStop(reason){
 if(!iaPerfRun)return;
 iaPerfPause();iaPerfRun.endedAt=new Date().toISOString();iaPerfRun.endReason=reason||'ended';
 iaPerfRun=null;iaPerfSave();iaPerfRefreshButton();
}
function iaPerfStart(){
 if(iaPerfRun)return;
 const r=typeof customRun==='undefined'?null:customRun;
 iaPerfRun={build:iaPerfBuild,startedAt:new Date().toISOString(),mode:r?.survival?'survival':matchMode,root:r?.root||arenaKey,settings:{viewport:[view.w,view.h],dpr:view.dpr,canvas:[canvas.width,canvas.height],gameSpeed:settings.gameSpeed,renderScale:settings.renderScale,renderPreset:settings.renderPreset,cameraZoom:settings.cameraZoom,shadows:settings.qualityShadows,reflections:settings.qualityReflections,shaders:settings.qualityShaders,sound:!!settings.soundEnabled},totals:iaPerfTotals(),summary:null,windows:[],worst:[],minWindowFps:null};
 iaPerfHistory.unshift(iaPerfRun);iaPerfHistory.length=Math.min(3,iaPerfHistory.length);
 iaPerfLast=null;iaPerfWindow=null;iaPerfHud.textContent='…';iaPerfHud.style.color='#8ff4cf';iaPerfStat.hidden=false;
 iaPerfRefreshButton();
}
function iaPerfBeginFrame(now){
 if(!iaPerfEnabled)return false;
 if(document.hidden||settingsOpen||(state!=='playing'&&state!=='wreck')){
  if(iaPerfLast!==null)iaPerfPause();return false;
 }
 if(!iaPerfRun)iaPerfStart();
 if(iaPerfStat.hidden){iaPerfStat.hidden=false;iaPerfHud.textContent='…';}
 return true;
}
function iaPerfEndFrame(now,u,d,a,k){
 if(!iaPerfRun||document.hidden||state!=='playing'&&state!=='wreck'){iaPerfLast=null;return;}
 if(iaPerfLast===null){iaPerfLast=now;return;}
 const dt=now-iaPerfLast;iaPerfLast=now;if(!(dt>0))return;
 const r=iaPerfRun,zone=typeof customRun==='undefined'?null:customRun,key=zone?.id||arenaKey,weather=zone?.weather||'none';
 // The map and weather are checked directly, without building a string or collecting car data per frame.
 if(iaPerfWindow&&(iaPerfWindow.map!==key||iaPerfWindow.weather!==weather))iaPerfFlush();
 if(!iaPerfWindow)iaPerfWindow={map:key,weather,start:r.totals.ms,context:iaPerfContext(),totals:iaPerfTotals()};
 iaPerfAdd(r.totals,dt,u,d,a,k);iaPerfAdd(iaPerfWindow.totals,dt,u,d,a,k);
 if(iaPerfWindow.totals.ms>=2000){iaPerfWindow.context=iaPerfContext();iaPerfFlush();}
}
function iaPerfExport(){
 if(iaPerfRun){iaPerfFlush();iaPerfRun.summary=iaPerfSummary(iaPerfRun.totals);}
 const saved=iaPerfSave(),runs=iaPerfHistory.map(r=>({...r,summary:iaPerfSummary(r.totals)}));
 let previous=[];try{const old=JSON.parse(localStorage.getItem('impact-arena-perf-v1')||'[]');if(Array.isArray(old))previous=old.slice(0,3);}catch{}
 const data={schema:2,build:iaPerfBuild,exportedAt:new Date().toISOString(),runs,previousPerf1Runs:previous,storageSaved:saved,units:{interval:'ms',cpu:'wall time in JavaScript; GPU rendering time is not measured directly'}};
 if(!runs.length&&!previous.length){iaPerfStatus.textContent='Сначала начни заезд и вернись в паузу.';return;}
 try{
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),link=document.createElement('a');
  link.href=url;link.download='impact-arena-fps-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  iaPerfStatus.textContent='Журнал подготовлен: '+runs.length+' заезд(а). Проверь загрузки браузера.';
 }catch(e){iaPerfStatus.textContent='Не удалось скачать журнал. Открой игру в браузере.';}
}
iaPerfDownload.addEventListener('click',iaPerfExport);
iaPerfRefreshButton();
document.addEventListener('visibilitychange',()=>{if(document.hidden)iaPerfPause();});
window.addEventListener('pagehide',iaPerfPause);
