'use strict';
// Local, bounded performance diagnostics. No network requests or player input recording.
const iaPerfStorageKey='impact-arena-perf-v1',iaPerfBuild='33.1.1-perf1';
const iaPerfHistory=(()=>{try{const a=JSON.parse(localStorage.getItem(iaPerfStorageKey)||'[]');return Array.isArray(a)?a.slice(0,3):[];}catch{return [];}})();
const iaPerfHud=document.getElementById('iaFps'),iaPerfDownload=document.getElementById('iaPerfDownload');
let iaPerfRun=null,iaPerfFrame=null,iaPerfLast=0,iaPerfSavedAt=0,iaPerfSavePending=false,iaPerfWindow=null;
const iaPerfRound=n=>Math.round(n*100)/100;
function iaPerfTotals(){return {frames:0,ms:0,slow33:0,slow50:0,slow100:0,maxFrameMs:0,updateMs:0,renderMs:0,audioMs:0,ticks:0,sections:{}};}
function iaPerfAdd(t,f){
 t.frames++;t.ms+=f.dt;t.slow33+=+(f.dt>1000/30);t.slow50+=+(f.dt>50);t.slow100+=+(f.dt>100);
 t.maxFrameMs=Math.max(t.maxFrameMs,f.dt);t.updateMs+=f.update;t.renderMs+=f.render;t.audioMs+=f.audio;t.ticks+=f.ticks;
 for(const k in f.sections)t.sections[k]=(t.sections[k]||0)+f.sections[k];
}
function iaPerfSummary(t){
 const n=t.frames||1,sections={};for(const k in t.sections)sections[k]=iaPerfRound(t.sections[k]/n);
 return {frames:t.frames,seconds:iaPerfRound(t.ms/1000),fps:t.ms?iaPerfRound(1000*t.frames/t.ms):null,maxFrameMs:iaPerfRound(t.maxFrameMs),over33ms:t.slow33,over50ms:t.slow50,over100ms:t.slow100,updateMsPerFrame:iaPerfRound(t.updateMs/n),renderMsPerFrame:iaPerfRound(t.renderMs/n),audioMsPerFrame:iaPerfRound(t.audioMs/n),ticksPerFrame:iaPerfRound(t.ticks/n),sectionMsPerFrame:sections};
}
function iaPerfContext(){
 const r=typeof customRun==='undefined'?null:customRun,near={},all={};let alive=0,nearby=0;
 for(const c of cars){if(!c.alive||c.sv32Gone)continue;alive++;if(c===player)continue;const f=c.faction||'other';all[f]=(all[f]||0)+1;const dx=c.x-player.x,dy=c.y-player.y;if(dx*dx+dy*dy<=700*700){nearby++;near[f]=(near[f]||0)+1;}}
 return {map:r?.id||arenaKey,weather:r?.weather||null,hour:r?iaPerfRound(r.hour):null,wetness:r?iaPerfRound(r.wetness||0):null,aliveCars:alive,totalCars:cars.length,nearbyBots:nearby,nearbyFactions:near,allFactions:all,obstacles:obstacles.length,particles:particles.length,skids:skids.length,looseParts:looseParts.length,lights:r?.survival&&typeof sv32LightCache!=='undefined'?sv32LightCache.emit.length:0,playerHp:iaPerfRound(player?.hp||0),transition:!!r?.transition};
}
function iaPerfFlushWindow(){
 const w=iaPerfWindow,r=iaPerfRun;iaPerfWindow=null;if(!w||!r||!w.totals.frames)return;
 w.frameTimes.sort((a,b)=>a-b);const p95=w.frameTimes[Math.max(0,Math.ceil(w.frameTimes.length*.95)-1)];
 const sample={atSec:iaPerfRound(w.start/1000),...w.context,...iaPerfSummary(w.totals),p95FrameMs:iaPerfRound(p95),peakCpuMs:iaPerfRound(w.peakCpu),slowestFrameContext:w.peakContext||null};
 r.windows.push(sample);if(r.windows.length>180)r.windows.shift();
 r.worst.push(sample);r.worst.sort((a,b)=>a.fps-b.fps||b.maxFrameMs-a.maxFrameMs);if(r.worst.length>12)r.worst.length=12;
 r.minWindowFps=r.minWindowFps==null?sample.fps:Math.min(r.minWindowFps,sample.fps);
}
function iaPerfSave(){
 iaPerfSavePending=false;iaPerfSavedAt=performance.now();
 try{localStorage.setItem(iaPerfStorageKey,JSON.stringify(iaPerfHistory.slice(0,3)));return true;}catch{return false;}
}
function iaPerfScheduleSave(){
 if(iaPerfSavePending||performance.now()-iaPerfSavedAt<10000)return;
 iaPerfSavePending=true;
 if(typeof requestIdleCallback==='function')requestIdleCallback(iaPerfSave,{timeout:2000});else setTimeout(iaPerfSave,0);
}
function iaPerfStop(reason='ended'){
 if(!iaPerfRun)return;iaPerfFlushWindow();iaPerfRun.endedAt=new Date().toISOString();iaPerfRun.endReason=reason;iaPerfRun.summary=iaPerfSummary(iaPerfRun.totals);iaPerfRun=null;iaPerfLast=0;iaPerfFrame=null;iaPerfHud.hidden=true;iaPerfSave();
}
function iaPerfPause(){
 iaPerfFlushWindow();iaPerfLast=0;iaPerfFrame=null;iaPerfHud.hidden=true;
 if(iaPerfRun){iaPerfRun.summary=iaPerfSummary(iaPerfRun.totals);iaPerfSave();}
}
function iaPerfStart(){
 if(iaPerfRun)iaPerfStop('restart');
 const r=typeof customRun==='undefined'?null:customRun;
 iaPerfRun={build:iaPerfBuild,startedAt:new Date().toISOString(),mode:r?.survival?'survival':matchMode,root:r?.root||arenaKey,settings:{viewport:[view.w,view.h],dpr:view.dpr,canvas:[canvas.width,canvas.height],gameSpeed:settings.gameSpeed,renderScale:settings.renderScale,renderPreset:settings.renderPreset,cameraZoom:settings.cameraZoom,shadows:settings.qualityShadows,reflections:settings.qualityReflections,shaders:settings.qualityShaders,sound:!!settings.soundEnabled},totals:iaPerfTotals(),summary:null,windows:[],worst:[],maps:{},minWindowFps:null};
 iaPerfHistory.unshift(iaPerfRun);iaPerfHistory.length=Math.min(3,iaPerfHistory.length);iaPerfLast=0;iaPerfWindow=null;iaPerfHud.textContent='FPS —';iaPerfHud.hidden=false;iaPerfSave();
}
function iaPerfBeginFrame(now){
 if(document.hidden||state!=='playing'&&state!=='wreck'){iaPerfLast=0;iaPerfFrame=null;iaPerfHud.hidden=true;return;}
 if(!iaPerfRun)iaPerfStart();
 iaPerfHud.hidden=false;
 const dt=iaPerfLast?now-iaPerfLast:0;iaPerfLast=now;
 iaPerfFrame=dt>0?{run:iaPerfRun,dt,update:0,render:0,audio:0,ticks:0,sections:{}}:null;
}
function iaPerfMark(){return iaPerfFrame?performance.now():-1;}
function iaPerfSection(name,start){if(start>=0&&iaPerfFrame)iaPerfFrame.sections[name]=(iaPerfFrame.sections[name]||0)+performance.now()-start;}
function iaPerfEndFrame(update,render,audio,ticks){
 const f=iaPerfFrame;iaPerfFrame=null;if(!f||f.run!==iaPerfRun)return;
 f.update=update;f.render=render;f.audio=audio;f.ticks=ticks;
 const r=iaPerfRun,zone=typeof customRun==='undefined'?null:customRun,map=zone?.id||arenaKey,w=zone?.weather||'none',key=map+'|'+w;
 // Flush on changes of map/weather so a sampled dip always has the right context.
 if(iaPerfWindow&&iaPerfWindow.key!==key)iaPerfFlushWindow();
 if(!iaPerfWindow)iaPerfWindow={key,start:r.totals.ms,context:iaPerfContext(),totals:iaPerfTotals(),frameTimes:[],peakCpu:0,peakContext:null};
 const win=iaPerfWindow;
 if(f.dt>1000/30&&f.dt>win.totals.maxFrameMs)win.peakContext=iaPerfContext();
 iaPerfAdd(r.totals,f);iaPerfAdd(win.totals,f);
 const mapTotal=r.maps[key]||(r.maps[key]={map,weather:w,totals:iaPerfTotals()});iaPerfAdd(mapTotal.totals,f);
 win.frameTimes.push(f.dt);win.peakCpu=Math.max(win.peakCpu,update+render+audio);
 if(win.totals.ms>=2000){win.context=iaPerfContext();const fps=1000*win.totals.frames/win.totals.ms;iaPerfHud.textContent=Math.round(fps)+' FPS';iaPerfHud.style.color=fps>=50?'#8ff4cf':fps>=30?'#ffdc88':'#ff8f8f';iaPerfFlushWindow();r.summary=iaPerfSummary(r.totals);iaPerfScheduleSave();}
}
function iaPerfExport(){
 if(iaPerfRun){iaPerfFlushWindow();iaPerfRun.summary=iaPerfSummary(iaPerfRun.totals);}iaPerfSave();
 const payload={schema:1,build:iaPerfBuild,exportedAt:new Date().toISOString(),units:{frame:'ms',sectionMsPerFrame:'CPU wall time per animation frame; sections are subsets, not additive'},runs:iaPerfHistory.map(r=>({...r,summary:r.summary||iaPerfSummary(r.totals),maps:Object.values(r.maps||{}).map(m=>({map:m.map,weather:m.weather,...iaPerfSummary(m.totals)}))}))};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='impact-arena-fps-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
iaPerfDownload.addEventListener('click',iaPerfExport);
document.addEventListener('visibilitychange',()=>{if(document.hidden)iaPerfPause();});
window.addEventListener('pagehide',()=>{iaPerfPause();});
