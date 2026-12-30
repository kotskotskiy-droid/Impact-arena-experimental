'use strict';
// Opt-in only: ?gpu=1. Canvas 2D has no GPU elapsed-time query API.
// The WebGL probe is separate, is destroyed before sampling and never times game frames.
const iaGpuEnabled=iaPerfEnabled&&iaPerfQuery.get('gpu')==='1';
const iaGpuLevels=[1,.75,.5,1],iaGpuWarmMs=2000,iaGpuMeasureMs=8000;
let iaGpuScale=1,iaGpuPhase=null,iaGpuPending=null,iaGpuCapability=null;
function iaGpuProbe(){
 const result={renderer:'Canvas 2D',gameGpuTimingAvailable:false,gameGpuMs:null,
  reason:'CanvasRenderingContext2D exposes no GPU elapsed-time query; WebGL results do not measure this canvas.',
  canvasAttributes:null,webgl:null};
 try{if(typeof ctx.getContextAttributes==='function')result.canvasAttributes=ctx.getContextAttributes();}catch{}
 let gl=null;
 try{
  const c=document.createElement('canvas');c.width=c.height=1;
  gl=c.getContext('webgl2')||c.getContext('webgl');
  if(gl){
   const version=gl.getParameter(gl.VERSION),is2=/WebGL 2/i.test(version);
   const timer=gl.getExtension(is2?'EXT_disjoint_timer_query_webgl2':'EXT_disjoint_timer_query');
   const debug=gl.getExtension('WEBGL_debug_renderer_info');
   result.webgl={version,timerExtensionAvailable:!!timer,timerExtension:is2?'EXT_disjoint_timer_query_webgl2':'EXT_disjoint_timer_query',vendor:debug?gl.getParameter(debug.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),unmaskedRendererAvailable:!!debug};
  }else result.webgl={available:false};
 }catch(e){result.webgl={available:false,error:String(e.message||e)};}
 finally{try{gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch{}}
 return result;
}
function iaGpuLabel(value){const el=document.getElementById('iaFpsLabel');if(el&&el.textContent!==value)el.textContent=value;}
function iaGpuSetScale(scale){
 if(iaGpuScale===scale)return;
 iaGpuScale=scale;
 // Only the physical backing resolution changes. CSS viewport, camera and sim are untouched.
 iaApplyRenderResolution();
}
function iaGpuKey(){return [customRun?.id||arenaKey,customRun?.weather||'',view.w,view.h,iaRenderDpr(),settings.cameraZoom,settings.qualityShadows,settings.qualityReflections,settings.qualityShaders,settings.solarCycle!==false,settings.gameSpeed].join('|');}
function iaGpuCreate(now){
 const diag=iaPerfRun.gpuDiagnostic,scale=iaGpuLevels[diag.nextPhase];
 iaGpuSetScale(scale);
 iaGpuPhase={index:diag.nextPhase,scale,key:iaGpuKey(),started:now,context:iaPerfContext(),pixels:[canvas.width,canvas.height],viewport:[view.w,view.h],baseDpr:iaRenderDpr(),dpr:view.dpr,elapsed:0,totals:iaPerfTotals(),over20:0,over25:0,js:0};
 iaGpuPending=null;iaGpuLabel('GPU '+Math.round(scale*100)+'%');
}
function iaGpuAdd(p,dt,frame){
 const t=p.totals;t.frames++;t.ms+=dt;t.max=Math.max(t.max,dt);
 t.slow33+=dt>33.34?1:0;t.slow50+=dt>50?1:0;t.slow100+=dt>100?1:0;
 p.over20+=dt>20?1:0;p.over25+=dt>25?1:0;
 t.update+=frame.u;t.draw+=frame.d;t.audio+=frame.a;t.ticks+=frame.k;t.maxTickMs=Math.max(t.maxTickMs,frame.maxTick);p.js+=frame.u+frame.d+frame.a;
 const h=iaPerfHists.get(t),bin=Math.min(iaPerfHistCap,Math.floor(dt/iaPerfHistStep));h.counts[bin]++;h.sums[bin]+=dt;
}
function iaGpuFinish(reason){
 const p=iaGpuPhase,r=iaPerfRun;iaGpuPending=null;iaGpuPhase=null;
 if(!p||!r?.gpuDiagnostic)return;
 const diag=r.gpuDiagnostic,t=p.totals;
 if(t.frames){
  const s=iaPerfSummary(t);delete s.renderPhaseMs;delete s.updatePhaseMs;delete s.updatePhaseMsPerTick;
  diag.segments.push({phase:p.index+1,scalePercent:Math.round(p.scale*100),complete:reason==='complete',endReason:reason,canvas:p.pixels,viewport:p.viewport,baseDpr:p.baseDpr,dpr:p.dpr,startContext:p.context,endContext:iaPerfContext(),...s,over20ms:p.over20,over25ms:p.over25,jsMeasuredMsPerFrame:iaPerfRound(p.js/t.frames),intervalMinusMeasuredJsMs:iaPerfRound((t.ms-p.js)/t.frames),gameGpuMs:null});
  if(diag.segments.length>32)diag.segments.shift();
 }
 if(reason==='complete')diag.nextPhase++;
 diag.complete=diag.nextPhase===iaGpuLevels.length;
}
function iaGpuPause(reason='pause'){
 if(!iaGpuEnabled)return;
 iaGpuFinish(reason);iaGpuSetScale(1);iaGpuLabel('FPS');
}
function iaGpuBegin(now){
 if(!iaGpuEnabled||!iaPerfRun)return;
 // Never change online games or run the diagnostic while spectating.
 if(onlineSession||state!=='playing'||customRun?.transition){iaGpuPause('inactive_or_transition');return;}
 const r=iaPerfRun;
 if(!r.gpuDiagnostic){
  iaGpuCapability??=iaGpuProbe();
  r.gpuDiagnostic={capabilities:iaGpuCapability,levels:iaGpuLevels.map(x=>x*100),warmupMs:iaGpuWarmMs,measurementMs:iaGpuMeasureMs,nextPhase:0,complete:false,segments:[],notes:'Percentages are relative to the current backing resolution (linear dimensions). RAF intervals paired with preceding frame JS; not GPU time or presentation timestamps. Drive on the same map with similar scene complexity; transitions restart the current phase.'};
 }
 const diag=r.gpuDiagnostic;
 if(diag.complete){iaGpuSetScale(1);iaGpuLabel('FPS · OK');return;}
 if(iaGpuPhase&&iaGpuPhase.key!==iaGpuKey())iaGpuPause('scene_or_settings_changed');
 if(iaGpuPhase&&iaGpuPending){
  const p=iaGpuPhase,frame=iaGpuPending,dt=now-frame.at;
  iaGpuPending=null;
  if(dt>0){
   // Count only intervals whose preceding frame began after warmup.
   if(p.elapsed>=iaGpuWarmMs)iaGpuAdd(p,dt,frame);
   p.elapsed+=dt;
   if(p.totals.ms>=iaGpuMeasureMs)iaGpuFinish('complete');
  }
 }
 if(diag.complete){iaGpuSetScale(1);iaGpuLabel('FPS · OK');return;}
 if(!iaGpuPhase)iaGpuCreate(now);
}
function iaGpuEnd(now,u,d,a,k,maxTick){
 if(!iaGpuEnabled||!iaGpuPhase)return;
 if(state!=='playing'||document.hidden||customRun?.transition||iaGpuPhase.key!==iaGpuKey()){iaGpuPause('scene_or_settings_changed');return;}
 iaGpuPending={at:now,u,d,a,k,maxTick};
}
