'use strict';
// Performance diagnostics: numeric accumulators only in the frame loop.
// Context snapshots and DOM updates at most once per 2 seconds. Storage writes
// happen on pause, exit, export or when the page is backgrounded, not in driving.
const iaPerfBuild='33.1.1-perf8.1.13';
// Non-persistent A/B switch: compare identical builds with individual optimisations disabled.
const iaPerfQuery=new URLSearchParams(location.search),iaOpt=iaPerfQuery.get('opt')||'all';
const iaOptShadows=iaOpt==='all'||iaOpt==='shadows',iaOptLights=iaOpt==='all'||iaOpt==='lights',iaOptAllocs=iaOpt==='all'||iaOpt==='allocs';
const iaPerf5Opt=iaPerfQuery.get('perf5')||'all',iaOptV34=iaPerf5Opt==='all'||iaPerf5Opt==='lighting',iaOptNav=iaPerf5Opt==='all'||iaPerf5Opt==='nav',iaOptWeather=iaPerf5Opt==='all'||iaPerf5Opt==='weather';
const iaPerf6Opt=iaPerfQuery.get('perf6')||'all',iaOptCombat=iaPerf6Opt==='all'||iaPerf6Opt==='combat',iaOptHud=iaPerf6Opt==='all'||iaPerf6Opt==='hud';
const iaPerf7Opt=iaPerfQuery.get('perf7')||'all',iaOptRayBins=iaPerf7Opt==='all'||iaPerf7Opt==='rays',iaOptLightCull=iaPerf7Opt==='all'||iaPerf7Opt==='cull',iaOptDiscovery=iaPerf7Opt==='all'||iaPerf7Opt==='discovery',iaOptMinimap=iaPerf7Opt==='all'||iaPerf7Opt==='map';
const iaPerfKey='impact-arena-perf-v2';
const iaPerfHistory=(()=>{try{const a=JSON.parse(coopStorage.getItem(iaPerfKey)||'[]');return Array.isArray(a)?a.slice(0,3):[];}catch{return [];}})();
const iaPerfStat=document.getElementById('iaFpsStat'),iaPerfHud=document.getElementById('iaFps'),iaPerfDownload=document.getElementById('iaPerfDownload'),iaPerfStatus=document.getElementById('iaPerfStatus');
const iaPerfEnabled=iaPerfQuery.get('diag')!=='off';
const iaPerfRound=n=>Math.round(n*100)/100;
let iaPerfRun=null,iaPerfLast=null,iaPerfWindow=null;
// One bounded histogram per active run/window. No frame duplication, no cross-run leakage.
// 0.25ms bins through 1000ms; the last bin contains larger stalls. Store exact sums for 1% low.
const iaPerfHistStep=.25,iaPerfHistCap=4000,iaPerfHists=new WeakMap();
const iaPerfPhaseNames=['worldEffects','groundLights','cars','atmosphere','hud','minimap','tachometer','hudDom','sightGeometry','beamGeometry','waterReflections','customObjects','surfaceLights','carVisibility','mapBackground'];
const iaPerfFramePhases=new Float64Array(iaPerfPhaseNames.length);
const iaPerfUpdatePhaseNames=['worldTicks','ai','safeControl','drive','obsCollisions','carCollisions','survivalPost','debris','hudUpdate','prepare','extrasGrip','interactions','transition','worldBase','worldWeather','worldEvents','worldPerception','postEvents','postDrivers','postCombat','postOther'];
const iaPerfUpdatePhases=new Float64Array(iaPerfUpdatePhaseNames.length);
let iaPerfUpdateFrameTicks=0;
function iaPerfUpdateTick(){if(iaPerfSampleRender)iaPerfUpdateFrameTicks++;}
function iaPerfUpdateEnd(i,start){if(iaPerfSampleRender)iaPerfUpdatePhases[i]+=performance.now()-start;}

let iaPerfSampleRender=false;
function iaPerfTotals(){
 const t={frames:0,ms:0,max:0,slow33:0,slow50:0,slow100:0,update:0,draw:0,audio:0,ticks:0,maxTickMs:0,phaseSamples:0,phaseSums:Array(iaPerfPhaseNames.length).fill(0),updatePhaseSamples:0,updatePhaseTicks:0,updatePhaseSums:Array(iaPerfUpdatePhaseNames.length).fill(0)};
 iaPerfHists.set(t,{counts:new Uint32Array(iaPerfHistCap+1),sums:new Float64Array(iaPerfHistCap+1)});return t;
}
function iaPerfAdd(t,dt,u,r,a,k,maxTick=0){
 t.frames++;t.ms+=dt;if(dt>t.max)t.max=dt;
 if(dt>33.34)t.slow33++;if(dt>50)t.slow50++;if(dt>100)t.slow100++;
 t.update+=u;t.draw+=r;t.audio+=a;t.ticks+=k;t.maxTickMs=Math.max(t.maxTickMs,maxTick);
 const h=iaPerfHists.get(t),bin=Math.min(iaPerfHistCap,Math.floor(dt/iaPerfHistStep));h.counts[bin]++;h.sums[bin]+=dt;
 if(iaPerfSampleRender){t.phaseSamples++;for(let i=0;i<iaPerfFramePhases.length;i++)t.phaseSums[i]+=iaPerfFramePhases[i];if(iaPerfUpdateFrameTicks>0){t.updatePhaseSamples++;t.updatePhaseTicks+=iaPerfUpdateFrameTicks;for(let i=0;i<iaPerfUpdatePhases.length;i++)t.updatePhaseSums[i]+=iaPerfUpdatePhases[i];}}
}
function iaPerfDistribution(t){
 const h=iaPerfHists.get(t);if(!h||!t.frames)return {p95FrameMs:null,p99FrameMs:null,low1Fps:null};
 const n=t.frames,t95=Math.ceil(n*.95),t99=Math.ceil(n*.99);let count=0,p95=null,p99=null;
 for(let i=0;i<h.counts.length;i++){const c=h.counts[i];if(!c)continue;count+=c;const representative=h.sums[i]/c;
  if(p95===null&&count>=t95)p95=representative;if(count>=t99){p99=representative;break;}}
 const tail=Math.max(1,Math.ceil(n*.01));let left=tail,sum=0;
 for(let i=h.counts.length-1;i>=0&&left>0;i--){const c=h.counts[i];if(!c)continue;const take=Math.min(left,c);sum+=h.sums[i]*take/c;left-=take;}
 return {p95FrameMs:iaPerfRound(p95),p99FrameMs:iaPerfRound(p99),low1Fps:sum>0?iaPerfRound(1000*tail/sum):null};
}
function iaPerfSummary(t){
 const n=t.frames||1,phases={};if(t.phaseSamples)for(let i=0;i<iaPerfPhaseNames.length;i++)phases[iaPerfPhaseNames[i]]=iaPerfRound(t.phaseSums[i]/t.phaseSamples);
 const uPhases={},uTick={};if(t.updatePhaseSamples)for(let i=0;i<iaPerfUpdatePhaseNames.length;i++){const name=iaPerfUpdatePhaseNames[i];uPhases[name]=iaPerfRound(t.updatePhaseSums[i]/t.updatePhaseSamples);uTick[name]=iaPerfRound(t.updatePhaseSums[i]/t.updatePhaseTicks);}
 return {frames:t.frames,seconds:iaPerfRound(t.ms/1000),fps:t.ms?iaPerfRound(t.frames*1000/t.ms):null,maxFrameMs:iaPerfRound(t.max),over33ms:t.slow33,over50ms:t.slow50,over100ms:t.slow100,updateMsPerFrame:iaPerfRound(t.update/n),renderMsPerFrame:iaPerfRound(t.draw/n),audioMsPerFrame:iaPerfRound(t.audio/n),ticksPerFrame:iaPerfRound(t.ticks/n),tickMsAvg:t.ticks?iaPerfRound(t.update/t.ticks):null,maxTickMs:t.maxTickMs==null?null:iaPerfRound(t.maxTickMs),...iaPerfDistribution(t),renderPhaseSamples:t.phaseSamples||0,renderPhaseMs:phases,updatePhaseSamples:t.updatePhaseSamples||0,updatePhaseTicks:t.updatePhaseTicks||0,updatePhaseMs:uPhases,updatePhaseMsPerTick:uTick};
}
function iaPerfPhaseStart(){return iaPerfSampleRender?performance.now():0;}
function iaPerfPhaseEnd(i,start){if(iaPerfSampleRender)iaPerfFramePhases[i]+=performance.now()-start;}
function iaPerfContext(){
 const r=typeof customRun==='undefined'?null:customRun,near={},all={};let alive=0,nearby=0;
 for(const c of cars){if(!c.alive||c.sv32Gone)continue;alive++;if(c===player)continue;const f=c.faction||'other';all[f]=(all[f]||0)+1;const dx=c.x-player.x,dy=c.y-player.y;if(dx*dx+dy*dy<=700*700){nearby++;near[f]=(near[f]||0)+1;}}
 const tanker=cars.find(c=>c.tanker),chupa=cars.find(c=>c.sv32Chupa);
 const lights=typeof sv32LightCache!=='undefined'&&sv32LightCache.map===r?.id?sv32LightCache.emit:[];
 return {chupa:chupa?{alive:!!chupa.alive,escaping:!!chupa.sv32Escape,distance:iaPerfRound(Math.hypot(chupa.x-player.x,chupa.y-player.y)),lightsOff:!!chupa.lightsOff}:null,lightEmitters:lights.length,clippedEmitters:lights.reduce((n,l)=>n+(l.v34Clip?1:0),0),lightsOff:cars.filter(c=>c.alive&&c.lightsOff).length,exploredCells:r?.discovered?.[r.id]?.size||0,tanker:tanker?{speedKmh:iaPerfRound(Math.hypot(tanker.vx,tanker.vy)*.28),stopped:!!tanker.tankerStopped,escaped:!!tanker.tankerEscaped,driverHp:tanker.driverHP,x:iaPerfRound(tanker.x),y:iaPerfRound(tanker.y)}:null,map:r?.id||arenaKey,weather:r?.weather||null,solarCycle:settings.solarCycle!==false,hour:r&&Number.isFinite(r.hour)?iaPerfRound(r.hour):null,wetness:r?iaPerfRound(r.wetness||0):null,aliveCars:alive,totalCars:cars.length,nearbyBots:nearby,nearbyFactions:near,allFactions:all,obstacles:obstacles.length,particles:particles.length,skids:skids.length,looseParts:looseParts.length,playerHp:iaPerfRound(player?.hp||0),transition:!!r?.transition,cameraSafeEdges:settings.cameraSafeEdges!==false,cameraMode:settings.cameraMode,playerScreenOffset:[iaPerfRound((player.x-view.cx)*view.s*Math.cos(view.rotation)-(player.y-view.cy)*view.s*Math.sin(view.rotation)),iaPerfRound((player.x-view.cx)*view.s*Math.sin(view.rotation)+(player.y-view.cy)*view.s*Math.cos(view.rotation))],shots:typeof survShots==='undefined'?0:survShots.length};
}
// Rare state changes only; match the actual event to the surrounding FPS windows.
function iaPerfEvent(kind){
 if(!iaPerfEnabled||!iaPerfRun)return;
 const events=iaPerfRun.events??(iaPerfRun.events=[]);
 events.push({kind,atSec:iaPerfRound(iaPerfRun.totals.ms/1000),clock:iaPerfRound(clock),...iaPerfContext()});
 if(events.length>48)events.shift();
}
function iaPerfChupaVisible(visible){
 if(!iaPerfEnabled||!iaPerfRun||state!=='playing'||matchMode!=='custom'||!customRun?.survival)return;
 const present=visible.some(c=>c.sv32Chupa&&c.alive);
 if(present===!!iaPerfRun.lastChupaVisible)return;
 iaPerfRun.lastChupaVisible=present;iaPerfEvent(present?'chupa_visible':'chupa_out_of_view');
}
function iaPerfRefreshButton(){
 iaPerfDownload.textContent='Скачать журнал FPS · '+iaPerfHistory.length+'/3';
}
function iaPerfSave(){
 try{coopStorage.setItem(iaPerfKey,JSON.stringify(iaPerfHistory));return true;}catch{return false;}
}
function iaPerfFlush(){
 const w=iaPerfWindow,r=iaPerfRun;iaPerfWindow=null;
 if(!w||!r||!w.totals.frames)return;
 const s={atSec:iaPerfRound(w.start/1000),...w.context,...(iaGpuEnabled?{gpuScalePercent:w.gpuScale*100,renderCanvas:w.renderCanvas}:{}),...iaPerfSummary(w.totals)};
 r.windows.push(s);if(r.windows.length>120)r.windows.shift();
 r.worst.push(s);r.worst.sort((a,b)=>a.fps-b.fps||b.maxFrameMs-a.maxFrameMs);if(r.worst.length>8)r.worst.length=8;
 // Only windows lasting at least one second enter min FPS (a pause/transition can split a window).
 if(s.seconds>=1)r.minWindowFps=r.minWindowFps==null?s.fps:Math.min(r.minWindowFps,s.fps);
 const f=w.totals.frames*1000/w.totals.ms;
 if(w.totals.ms>=1000){iaPerfHud.textContent=f<10?f.toFixed(1):String(Math.round(f));iaPerfHud.style.color=f>=50?'#8ff4cf':f>=30?'#ffdc88':'#ff8f8f';}
}
function iaPerfPause(){
 if(iaGpuEnabled)iaGpuPause();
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
 iaPerfRun={build:iaPerfBuild,optimizations:{shadows:iaOptShadows,lights:iaOptLights,allocs:iaOptAllocs,lighting5:iaOptV34,nav5:iaOptNav,weather5:iaOptWeather,combat6:iaOptCombat,hud6:iaOptHud,rayBins7:iaOptRayBins,waterCull7:iaOptLightCull,discovery7:iaOptDiscovery,minimap7:iaOptMinimap},startedAt:new Date().toISOString(),browser:navigator.userAgent||null,mode:r?.survival?'survival':matchMode,root:r?.root||arenaKey,settings:{viewport:[view.w,view.h],dpr:view.dpr,canvas:[canvas.width,canvas.height],gameSpeed:settings.gameSpeed,renderScale:settings.renderScale,renderPreset:settings.renderPreset,cameraZoom:settings.cameraZoom,cameraSafeEdges:settings.cameraSafeEdges!==false,shadows:settings.qualityShadows,solarCycle:settings.solarCycle!==false,reflections:settings.qualityReflections,shaders:settings.qualityShaders,sound:!!settings.soundEnabled},totals:iaPerfTotals(),summary:null,windows:[],worst:[],minWindowFps:null};
 iaPerfHistory.unshift(iaPerfRun);iaPerfHistory.length=Math.min(3,iaPerfHistory.length);
 iaPerfLast=null;iaPerfWindow=null;iaPerfHud.textContent='…';iaPerfHud.style.color='#8ff4cf';iaPerfStat.hidden=false;
 iaPerfRefreshButton();
}
function iaPerfBeginFrame(now){
 iaPerfSampleRender=false;
 if(!iaPerfEnabled)return false;
 if(document.hidden||settingsOpen||(state!=='playing'&&state!=='wreck')){
  if(iaPerfLast!==null||(iaGpuEnabled&&iaGpuPhase))iaPerfPause();return false;
 }
 if(!iaPerfRun)iaPerfStart();
 if(iaPerfStat.hidden){iaPerfStat.hidden=false;iaPerfHud.textContent='…';}
 iaPerfSampleRender=iaPerfLast!==null&&iaPerfRun.totals.frames%30===0;if(iaPerfSampleRender){iaPerfFramePhases.fill(0);iaPerfUpdatePhases.fill(0);iaPerfUpdateFrameTicks=0;}
 if(iaGpuEnabled)iaGpuBegin(now);
 return true;
}
function iaPerfEndFrame(now,u,d,a,k,maxTick=0){
 if(!iaPerfRun||document.hidden||state!=='playing'&&state!=='wreck'){if(iaGpuEnabled&&iaGpuPhase)iaGpuPause('inactive');iaPerfLast=null;return;}
 if(iaGpuEnabled)iaGpuEnd(now,u,d,a,k,maxTick);
 if(iaPerfLast===null){iaPerfLast=now;return;}
 const dt=now-iaPerfLast;iaPerfLast=now;if(!(dt>0))return;
 const r=iaPerfRun,zone=typeof customRun==='undefined'?null:customRun,key=zone?.id||arenaKey,weather=zone?.weather||'none';
 // The map and weather are checked directly, without building a string or collecting car data per frame.
 if(iaPerfWindow&&(iaPerfWindow.map!==key||iaPerfWindow.weather!==weather||iaGpuEnabled&&iaPerfWindow.gpuScale!==iaGpuScale))iaPerfFlush();
 if(!iaPerfWindow)iaPerfWindow={map:key,weather,start:r.totals.ms,context:iaPerfContext(),totals:iaPerfTotals(),...(iaGpuEnabled?{gpuScale:iaGpuScale,renderCanvas:[canvas.width,canvas.height]}:{})};
 iaPerfAdd(r.totals,dt,u,d,a,k,maxTick);iaPerfAdd(iaPerfWindow.totals,dt,u,d,a,k,maxTick);
 if(iaPerfWindow.totals.ms>=2000){iaPerfWindow.context=iaPerfContext();iaPerfFlush();}
}
function iaPerfExport(){
 if(iaPerfRun){iaPerfFlush();iaPerfRun.summary=iaPerfSummary(iaPerfRun.totals);}
 const saved=iaPerfSave(),runs=iaPerfHistory.map(r=>({...r,summary:iaPerfHists.has(r.totals)?iaPerfSummary(r.totals):r.summary||iaPerfSummary(r.totals)}));
 let previous=[];try{const old=JSON.parse(coopStorage.getItem('impact-arena-perf-v1')||'[]');if(Array.isArray(old))previous=old.slice(0,3);}catch{}
 let lastRuntimeError=null;try{lastRuntimeError=JSON.parse(coopStorage.getItem('impact-last-runtime-error')||'null');}catch{}
 const data={schema:5,build:iaPerfBuild,lastRuntimeError,exportedAt:new Date().toISOString(),runs,previousPerf1Runs:previous,storageSaved:saved,units:{interval:'ms',cpu:'wall time in JavaScript; GPU rendering time is not measured directly',gpuDiagnostic:'opt-in resolution sweep; RAF interval paired with preceding measured JS, residual is NOT GPU time',percentiles:'0.25 ms histogram through 1000 ms; overflow averaged in final bin',low1Fps:'1000 / mean frame time of slowest ceil(1%) frames; approximated only at histogram bin boundary',renderPhaseMs:'sampled wall time, every 30 measured frames; minimap, tachometer and hudDom are included in hud; sightGeometry and beamGeometry are nested in lighting/render phases, do not sum twice',updatePhaseMs:'sampled custom-map update phase wall time per sampled frame with >=1 custom tick; worldBase, worldWeather, worldEvents and worldPerception are included in worldTicks; postEvents, postDrivers, postCombat and postOther are included in survivalPost; do not sum twice',updatePhaseMsPerTick:'same samples divided by number of sampled custom-map ticks'}};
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
