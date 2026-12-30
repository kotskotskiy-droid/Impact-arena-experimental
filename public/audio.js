'use strict';
// All sources are prerecorded, compressed sound effects made for this project.
const engineFiles=['e30','focus','volvo','tahoe','hilux','truck'];
const skidFiles=['skidDry','skidScrub','skidSharp','tires'];
const iaAudioNear=[],iaAudioNearDist=[];let iaAudioNearAt=-Infinity,iaAudioNearCars=null;
let audioCtx=null,audioMaster=null,audioVehicleBus=null,audioPreviewBus=null,audioBuffers={},audioLoading=null,audioVoices=new Map(),exhaustVoices=new Map(),tireVoice=null,previewVoice=null,previewSeq=0;
function gameAudioStart(audition=false){
 if(!settings.soundEnabled&&audition!==true)return;
 if(!audioCtx){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{
   audioCtx=new AC();audioMaster=audioCtx.createGain();audioMaster.gain.value=0;
   audioVehicleBus=audioCtx.createGain();audioVehicleBus.gain.value=0;audioPreviewBus=audioCtx.createGain();audioPreviewBus.gain.value=.85;
   const limiter=audioCtx.createDynamicsCompressor();limiter.threshold.value=-11;limiter.ratio.value=5;
   audioMaster.connect(limiter);audioVehicleBus.connect(limiter);audioPreviewBus.connect(limiter);limiter.connect(audioCtx.destination);iaMakeVehicleFx();
  }catch{return;}
  audioLoading=Promise.allSettled([...engineFiles,...skidFiles,'exhaust','pickupRepair','pickupBoost'].map(async key=>{
   const res=await fetch('./audio/'+key+'.ogg');if(!res.ok)throw Error('Audio '+key);
   audioBuffers[key]=await audioCtx.decodeAudioData(await res.arrayBuffer());
  }));
 }
 if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
}
function createVoice(key,destination=audioVehicleBus){
 if(!audioCtx||!audioBuffers[key])return null;
 const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();source.buffer=audioBuffers[key];source.loop=true;gain.gain.value=0;
 let pan=null;source.connect(gain);
 if(audioCtx.createStereoPanner){pan=audioCtx.createStereoPanner();gain.connect(pan).connect(destination);}else gain.connect(destination);
 source.start(0,iaAudioRand()*source.buffer.duration);return {source,gain,pan,key};
}
function disposeVoice(v){if(v){try{v.source.stop();}catch{}v.source.disconnect();v.gain.disconnect();v.pan?.disconnect();}}
function smoothAudio(param,v,rate=.10){param.setTargetAtTime(v,audioCtx.currentTime,rate);}
function gameAudioQuiet(){if(audioMaster&&audioCtx){smoothAudio(audioMaster.gain,0,.04);smoothAudio(audioVehicleBus.gain,0,.04);}}
function gameAudioReset(){
 if(audioMaster)gameAudioQuiet();iaAudioNear.length=iaAudioNearDist.length=0;iaAudioNearAt=-Infinity;iaAudioNearCars=null;
 for(const v of audioVoices.values())disposeVoice(v);audioVoices.clear();
 for(const v of exhaustVoices.values())disposeVoice(v);exhaustVoices.clear();
 disposeVoice(tireVoice);tireVoice=null;for(const v of iaSpringVoices.values())disposeVoice(v);iaSpringVoices.clear();
}
function stopSkidPreview(){
 previewSeq++;disposeVoice(previewVoice);previewVoice=null;
 if(document.getElementById('previewSkid'))$('previewSkid').textContent='▶ Прослушать';
}
async function previewSkid(){
 if(previewVoice){stopSkidPreview();return;}
 stopSkidPreview();const seq=previewSeq;
 gameAudioStart(true);if(!audioCtx){$('previewSkid').textContent='Звук недоступен';return;}
 $('previewSkid').textContent='Загрузка…';
 await audioLoading;
 if(seq!==previewSeq)return;
 const key=settings.skidSound;previewVoice=createVoice(key,audioPreviewBus);
 if(!previewVoice){$('previewSkid').textContent='Звук недоступен';return;}
 let v=previewVoice,t=audioCtx.currentTime;
 $('previewSkid').textContent='■ Стоп';
 v.gain.gain.setValueAtTime(0,t);
 v.gain.gain.linearRampToValueAtTime((settings.soundVolume/100)*.85,t+.12);
 v.gain.gain.setValueAtTime((settings.soundVolume/100)*.85,t+1.75);
 v.gain.gain.linearRampToValueAtTime(0,t+2.0);
 v.source.stop(t+2.02);
 v.source.onended=()=>{if(previewVoice===v){disposeVoice(v);previewVoice=null;$('previewSkid').textContent='▶ Прослушать';}};
}
function playPickup(kind){if(kind==="armor"){playExtraSound("armor");return;}
 if(!settings.soundEnabled||!audioCtx||!audioMaster)return;
 const buffer=audioBuffers[kind==='repair'?'pickupRepair':'pickupBoost'];if(!buffer)return;
 const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();source.buffer=buffer;gain.gain.value=1.1;source.connect(gain).connect(audioMaster);source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
}
function gameAudioUpdate(){
 if(!audioMaster||audioCtx.state!=='running')return;
 const active=(state==='playing'||state==='wreck')&&settings.soundEnabled;
 smoothAudio(audioMaster.gain,active?settings.effectsVolume/100*.84:0,.075);smoothAudio(audioVehicleBus.gain,active?settings.soundVolume/100*.84:0,.075);
 if(typeof highwaySirenAudio==='function')highwaySirenAudio(active);if(!active)return;
 let tire=0;
 const survival=matchMode==='custom'&&customRun?.survival,near=survival?iaAudioNear:null;
 if(near&&(iaAudioNearCars!==cars||audioCtx.currentTime>=iaAudioNearAt)){
  iaAudioNearCars=cars;iaAudioNearAt=audioCtx.currentTime+.15;near.length=iaAudioNearDist.length=0;
  for(const c of cars){if(c===player||!c.alive||c.testDummy||c.sv32Gone||c.tankerEscaped)continue;const dx=c.x-player.x,dy=c.y-player.y,d=dx*dx+dy*dy;let i=0;while(i<iaAudioNearDist.length&&iaAudioNearDist[i]<=d)i++;if(i>=4)continue;near.splice(i,0,c);iaAudioNearDist.splice(i,0,d);if(near.length>4)near.length=iaAudioNearDist.length=4;}
  for(const pool of [audioVoices,exhaustVoices,iaSpringVoices])for(const [id,v] of pool)if(id!==player.id&&!near.some(c=>c.id===id)){disposeVoice(v);pool.delete(id);}
 }
 for(const c of cars){
  if(near&&c!==player&&!near.includes(c))continue;
  const key=c.spec.engine||'e30',dist=Math.hypot(c.x-player.x,c.y-player.y);
  const noise=survival?sv32Noise(c):1,range=survival?110*SV32_M:470,fade=Math.max(0,1-dist/(range*noise)),att=c===player?1:survival?fade**1.5*.95*(fade>0?Math.max(.55,sv32SoundFactor(c.x,c.y,player.x,player.y)):0):fade**2*.48;
  let v=audioVoices.get(c.id),ex=exhaustVoices.get(c.id);
  if(v&&v.key!==key){disposeVoice(v);audioVoices.delete(c.id);v=null;}
  if(!v&&c.alive&&!c.testDummy&&att>.002){v=createVoice(key);if(v)audioVoices.set(c.id,v);}
  const exhaustId=c.equipment?.exhaust?.id,exKey=({exHole:'exHoleLoop',exEx:'exSportLoop',exSilence:'exQuietLoop'})[exhaustId]||'exhaust';
  if(ex&&ex.key!==exKey){disposeVoice(ex);exhaustVoices.delete(c.id);ex=null;}
  if(!ex&&c.alive&&!c.testDummy&&att>.02&&(c===player||dist<250)){ex=createVoice(exKey);if(ex)exhaustVoices.set(c.id,ex);}
  const speed=Math.hypot(c.vx,c.vy),gas=c.throttle||0,forward=Math.abs(c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)),kmh=forward*SPEED_KMH;

  const drivenSlip=c.spec.drive==='FWD'?(c.frontSlip||0):c.spec.drive==='RWD'?(c.rearSlip||0):Math.max(c.frontSlip||0,c.rearSlip||0);
  const rpm=Math.max(0,Math.min(1,(c.rpm||880)/(c.redline||7000)));
  const pan=Math.max(-.8,Math.min(.8,survival?((c.x-player.x)*Math.cos(view.rotation||0)-(c.y-player.y)*Math.sin(view.rotation||0))/420:(c.x-player.x)/420));
  if(v){
   smoothAudio(v.source.playbackRate,key==='truck'?.72+rpm*.68:.62+rpm*1.08,.13);
   smoothAudio(v.gain.gain,c.alive?att*(.17+gas*.17+Math.min(speed/320,1)*.08)*(exhaustId==='exSilence'?.38:exhaustId==='exHole'?.78:1):0,.12);
   if(v.pan)smoothAudio(v.pan.pan,pan,.15);
  }
  if(ex){
   const tone=key==='truck'?.65:key==='tahoe'?.77:key==='hilux'?.86:key==='focus'?1.14:key==='volvo'?1.0:.96;
   smoothAudio(ex.source.playbackRate,tone*(.67+rpm*1.22),.10);
   smoothAudio(ex.gain.gain,c.alive?att*(.12+gas*.37+rpm*.11+(c.boosting?.09:0))*(key==='truck'?.48:1)*Math.min(1.8,noise)*(exhaustId==='exHole'?1.22:exhaustId==='exEx'?1.05:exhaustId==='exSilence'?.13:1):0,.09);
   if(ex.pan)smoothAudio(ex.pan.pan,pan,.15);
  }
  iaVehicleDetail(c,exhaustId,gas,rpm,kmh,att,pan);
  if(c.alive&&!c.testDummy)tire=Math.max(tire,att*Math.max(0,(c.skidIntensity||0)-.20)*Math.min(1,speed/55+(c.throttle||0)*.4+(c.wheelSpin||0)*.7));
 }
 const tireKey=settings.skidSound||'skidDry';
 if(tireVoice&&tireVoice.key!==tireKey){disposeVoice(tireVoice);tireVoice=null;}
 if(!tireVoice&&audioBuffers[tireKey])tireVoice=createVoice(tireKey);
 if(tireVoice){smoothAudio(tireVoice.gain.gain,tire*.70,.065);smoothAudio(tireVoice.source.playbackRate,.88+tire*.30,.16);}
}
document.addEventListener('pointerdown',()=>gameAudioStart(),{capture:true,passive:true});
document.addEventListener('keydown',()=>gameAudioStart(),{capture:true,passive:true});
// Original, lightweight procedural vehicle effects, generated once, never fetched.
const iaSpringVoices=new Map(),iaVehicleAudioState=new WeakMap();
function iaMakeVehicleFx(){
 const sr=audioCtx.sampleRate;let seed=17341;
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 const make=(key,dur,fn)=>{const n=Math.round(sr*dur),b=audioCtx.createBuffer(1,n,sr),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=fn(i/sr,noise(),i/n);audioBuffers[key]=b;};
 const tau=Math.PI*2;
 make('exHoleLoop',2,(t,n)=>{const p=(t*38+.20*Math.sin(t*tau*3))%1,env=Math.exp(-Math.max(0,p)*4),burble=.65+.35*Math.sin(t*tau*5);return .48*env*(Math.sin(t*tau*38)+.42*Math.sin(t*tau*76)+.18*Math.sin(t*tau*114)+.16*n)*burble;});
 make('exSportLoop',2,(t,n)=>{const p=(t*48)%1,env=.35+.65*Math.exp(-p*4);return .32*env*(Math.sin(t*tau*48)+.65*Math.sin(t*tau*96)+.32*Math.sin(t*tau*192)+.16*Math.sin(t*tau*336)+.11*n);});
 make('exQuietLoop',2,(t,n)=>.13*Math.sin(t*tau*55)+.025*Math.sin(t*tau*110)+.012*n);
 make('exPop',.23,(t,n,p)=>.69*Math.exp(-p*10)*(n*.73+Math.sin(t*tau*(115-30*p))*.27)*Math.min(1,p*90));
 make('springCreak',.8,(t,n,p)=>{const env=.55+.45*Math.sin(t*tau*5);return .16*env*(Math.sin(tau*(190*t+9*Math.sin(t*tau*1.25)))+.3*Math.sin(t*tau*440)+.12*n);});
}
function iaSpringEligible(c,kmh,brake){return c.alive&&!c.testDummy&&['suv','pickup'].includes(c.spec.bodyClass)&&Number.isFinite(c.suspension)&&c.suspension<.2&&kmh>=27&&kmh<=62&&brake>=.7&&c.pitchVel<-.045;}
function iaPlayVehicleFx(key,level,pan){const b=audioBuffers[key];if(!b)return;const s=audioCtx.createBufferSource(),g=audioCtx.createGain();s.buffer=b;g.gain.value=level;s.connect(g);let p=null;if(audioCtx.createStereoPanner){p=audioCtx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(audioVehicleBus);}else g.connect(audioVehicleBus);s.onended=()=>{s.disconnect();g.disconnect();p?.disconnect();};s.start();}
function iaVehicleDetail(c,id,gas,rpm,kmh,att,pan){
 let q=iaVehicleAudioState.get(c);if(!q){q={gas,popAt:0};iaVehicleAudioState.set(c,q);}
 if(id==='exEx'&&c.alive&&q.gas>.35&&gas<.15&&rpm>.30&&att>.02&&audioCtx.currentTime>=q.popAt){q.popAt=audioCtx.currentTime+.45;if(iaAudioRand()<.75)iaPlayVehicleFx('exPop',att*.62,pan);}
 q.gas=gas;
 const brake=c.iaBrakeDemand??(c.brakeLights?1:0),eligible=iaSpringEligible(c,kmh,brake)&&att>.02;
 let v=iaSpringVoices.get(c.id);
 if(eligible&&!v){v=createVoice('springCreak');if(v)iaSpringVoices.set(c.id,v);}
 if(v){smoothAudio(v.gain.gain,eligible?att*Math.min(.62,.14+Math.abs(c.pitchVel)*.8):0,.045);if(v.pan)smoothAudio(v.pan.pan,pan,.10);}
}
