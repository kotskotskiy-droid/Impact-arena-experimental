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
   audioMaster.connect(limiter);audioVehicleBus.connect(limiter);audioPreviewBus.connect(limiter);limiter.connect(audioCtx.destination);
  }catch{return;}
  audioLoading=Promise.allSettled([...engineFiles,...skidFiles,'exhaust','pickupRepair','pickupBoost','exHoleSteady','exSportLoop','exQuietLoop','springCreak','exPop'].map(async key=>{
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
 if(audioMaster)gameAudioQuiet();iaFacilityAudioReset();iaScrapeAt=-Infinity;iaScrapeAmount=0;iaAudioNear.length=iaAudioNearDist.length=0;iaAudioNearAt=-Infinity;iaAudioNearCars=null;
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
 if(typeof highwaySirenAudio==='function')highwaySirenAudio(active);iaFacilityAudio(active);iaContactAudioUpdate(active);if(!active)return;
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
  const exhaustId=c.equipment?.exhaust?.id,exKey=({exHole:'exHoleSteady',exEx:'exSportLoop',exSilence:'exQuietLoop'})[exhaustId]||'exhaust';
  if(ex&&ex.key!==exKey){disposeVoice(ex);exhaustVoices.delete(c.id);ex=null;}
  if(!ex&&c.alive&&!c.testDummy&&att>.02&&(c===player||dist<250)){ex=createVoice(exKey);if(ex)exhaustVoices.set(c.id,ex);}
  const speed=Math.hypot(c.vx,c.vy),gas=c.throttle||0,forward=Math.abs(c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)),kmh=forward*SPEED_KMH;

  const drivenSlip=c.spec.drive==='FWD'?(c.frontSlip||0):c.spec.drive==='RWD'?(c.rearSlip||0):Math.max(c.frontSlip||0,c.rearSlip||0);
  const rpm=Math.max(0,Math.min(1,(c.rpm||880)/(c.redline||7000)));
  const pan=Math.max(-.8,Math.min(.8,survival?((c.x-player.x)*Math.cos(view.rotation||0)-(c.y-player.y)*Math.sin(view.rotation||0))/420:(c.x-player.x)/420));
  if(v){
   smoothAudio(v.source.playbackRate,key==='truck'?.72+rpm*.68:.62+rpm*1.08,.13);
   smoothAudio(v.gain.gain,c.alive?att*(.17+gas*.17+Math.min(speed/320,1)*.08)*(exhaustId==='exSilence'?.30:exhaustId==='exHole'?.55:exhaustId==='exEx'?.62:1):0,.12);
   if(v.pan)smoothAudio(v.pan.pan,pan,.15);
  }
  if(ex){
   const tone=key==='truck'?.65:key==='tahoe'?.77:key==='hilux'?.86:key==='focus'?1.14:key==='volvo'?1.0:.96;
   smoothAudio(ex.source.playbackRate,tone*(.72+rpm*1.4),exhaustId==='exHole'?.18:.10);
   smoothAudio(ex.gain.gain,c.alive?att*(.12+gas*.37+rpm*.11+(c.boosting?.09:0))*(key==='truck'?.48:1)*Math.min(1.8,noise)*(exhaustId==='exHole'?1.32:exhaustId==='exEx'?1.30:exhaustId==='exSilence'?.30:1):0,.09);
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
// Vehicle equipment sounds are field recordings stored locally; see audio/VEHICLE-SOUND-CREDITS.txt.
const iaSpringVoices=new Map(),iaVehicleAudioState=new WeakMap();
function iaSpringEligible(c,kmh,brake){return c.alive&&!c.testDummy&&['suv','pickup'].includes(c.spec.bodyClass)&&Number.isFinite(c.suspension)&&c.suspension<.2&&kmh>=27&&kmh<=62&&brake>=.7&&(c.pitchVel<-.045||c.pitch<-.08);}
function iaSpringPhysics(c,dt){
 c.iaSpringHold=Math.max(0,(c.iaSpringHold||0)-dt);
 const kmh=Math.hypot(c.vx,c.vy)*SPEED_KMH,brake=c.iaBrakeDemand||0;
 if(iaSpringEligible(c,kmh,brake)&&!c.iaSpringLatched){c.iaSpringEvent=(c.iaSpringEvent||0)+1;c.iaSpringHold=.65;c.iaSpringLatched=true;}
 if(brake<.35)c.iaSpringLatched=false;
}
function iaPlayVehicleFx(key,level,pan){const b=audioBuffers[key];if(!b)return;const s=audioCtx.createBufferSource(),g=audioCtx.createGain();s.buffer=b;g.gain.value=level;s.connect(g);let p=null;if(audioCtx.createStereoPanner){p=audioCtx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(audioVehicleBus);}else g.connect(audioVehicleBus);s.onended=()=>{s.disconnect();g.disconnect();p?.disconnect();};s.start();}
function iaVehicleDetail(c,id,gas,rpm,kmh,att,pan){
 let q=iaVehicleAudioState.get(c);if(!q){q={gas,popAt:0};iaVehicleAudioState.set(c,q);}
 if(id==='exEx'&&c.alive&&q.gas>.35&&gas<.15&&rpm>.30&&att>.02&&audioCtx.currentTime>=q.popAt){q.popAt=audioCtx.currentTime+.45;if(iaAudioRand()<.75)iaPlayVehicleFx('exPop',att*.62,pan);}
 q.gas=gas;
 // Latch at the physics step, so brief compression is not missed by rendering.
 if(c.iaSpringHold>0&&q.springEvent!==c.iaSpringEvent&&att>.02&&audioBuffers.springCreak){q.springEvent=c.iaSpringEvent;iaPlayVehicleFx('springCreak',att*.9,pan);}
}

// Fluorescent magnetic ballast: 100 Hz hum with harmonic, starter transient and strike.
let iaTubeVoice=null,iaTubeCycle=-1,iaTubeObject=null;
function iaFacilityAudioReset(){if(iaTubeVoice){for(const o of iaTubeVoice.osc){try{o.stop();}catch{}o.disconnect();}iaTubeVoice.gain.disconnect();iaTubeVoice=null;}iaTubeCycle=-1;iaTubeObject=null;}
function iaTubePulse(f,d,a,type='sine'){
 const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(audioMaster);o.start(t);o.stop(t+d+.01);o.onended=()=>{o.disconnect();g.disconnect();};
}
function iaFacilityAudio(active){
 let nearest=null,dist=Infinity;
 if(active&&matchMode==='custom'&&customRun?.survival&&player)for(const o of customRun.map.objects){if(o.destroyed||o.role!=='fuel')continue;const d=Math.hypot(o.x-player.x,o.y-player.y);if(d<dist){nearest=o;dist=d;}}
 const att=nearest?Math.max(0,1-dist/290)**1.6:0;
 if(!att){if(iaTubeVoice){smoothAudio(iaTubeVoice.gain.gain,0,.05);}iaTubeObject=null;return;}
 if(!iaTubeVoice){const gain=audioCtx.createGain(),osc=[100,200].map((hz,i)=>{const o=audioCtx.createOscillator(),v=audioCtx.createGain();o.type='sine';o.frequency.value=hz;v.gain.value=i?.23:1;o.connect(v).connect(gain);o.start();return o;});gain.gain.value=0;gain.connect(audioMaster);iaTubeVoice={gain,osc};}
 const phase=clock%60,cycle=Math.floor(clock/60),slot=cycle*4+Math.floor(phase/.2);
 smoothAudio(iaTubeVoice.gain.gain,att*.055*(cycle>0&&(phase<.2||phase>=.4&&phase<.6)?.75:1),.045);
 if(iaTubeObject===nearest&&cycle>0&&phase<.8&&slot!==iaTubeCycle){iaTubePulse(phase<.2||phase>=.4&&phase<.6?1450:115,.08,att*.085,'square');if(phase>=.2&&phase<.4||phase>=.6)iaTubePulse(100,.18,att*.065,'triangle');}iaTubeObject=nearest;iaTubeCycle=slot;
}
// Spatial contact audio, one short impact per pair and a continuous sliding contact bed.
const iaHitAt=new WeakMap();let iaScrape=null,iaScrapeAt=-Infinity,iaScrapeAmount=0,iaRecordedBuffers={},iaRecordedLoading=false,iaDriveBy=null;
function iaRecordedLoad(){if(iaRecordedLoading||!audioCtx||typeof iaRecordedAudio==='undefined')return;iaRecordedLoading=true;for(const [k,s] of Object.entries(iaRecordedAudio)){try{const bin=atob(s),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));audioCtx.decodeAudioData(bytes.buffer).then(b=>iaRecordedBuffers[k]=b).catch(()=>{});}catch{}}}
function iaSoundAtt(x,y,range=780){return Math.max(0,1-Math.hypot(x-player.x,y-player.y)/range)**1.3;}
function iaCollisionSound(a,b,x,y,normal,tangent){
 if(!settings.soundEnabled||!audioCtx||!audioMaster||audioCtx.state!=='running'||!player)return;
 const att=iaSoundAtt(x,y);if(att<=0)return;
 if(tangent>9){iaScrapeAt=audioCtx.currentTime;iaScrapeAmount=Math.max(iaScrapeAmount,clamp(tangent/125,0,.8)*att);}
 let map=iaHitAt.get(a);if(!map)iaHitAt.set(a,map=new WeakMap());if(normal<24||audioCtx.currentTime-(map.get(b)??-99)<.23)return;map.set(b,audioCtx.currentTime);
 const vol=clamp(normal/170,.10,.75)*att,buf=iaRecordedBuffers.impact;
 if(!buf){iaTubePulse(95,.15,vol*.18,'triangle');return;}
 const o=audioCtx.createBufferSource(),g=audioCtx.createGain();o.buffer=buf;g.gain.value=vol;o.connect(g).connect(audioMaster);o.start();o.onended=()=>{o.disconnect();g.disconnect();};
}
function iaContactAudioUpdate(active){
 iaRecordedLoad();
 if(active&&audioCtx.currentTime-iaScrapeAt<.10&&!iaScrape){const sr=audioCtx.sampleRate,buf=audioCtx.createBuffer(1,sr,sr),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=iaAudioRand()*2-1;const o=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();o.buffer=buf;o.loop=true;f.type='bandpass';f.frequency.value=2100;f.Q.value=.9;g.gain.value=0;o.connect(f).connect(g).connect(audioMaster);o.start();iaScrape={o,f,g};}
 if(iaScrape){const level=active&&audioCtx.currentTime-iaScrapeAt<.10?iaScrapeAmount*.19:0;smoothAudio(iaScrape.g.gain,level,.04);iaScrapeAmount*=.65;if(audioCtx.currentTime-iaScrapeAt>1){iaScrape.o.stop();iaScrape.o.disconnect();iaScrape.f.disconnect();iaScrape.g.disconnect();iaScrape=null;}}
 const d=active&&customRun?.map?.iaDesertEncounter,t=d?.truck;
 if(t&&!iaDriveBy&&iaRecordedBuffers.truck&&Math.hypot(t.x-player.x,t.y-player.y)<(Math.abs(player.vx)+Math.abs(t.vx))*3.2&&!d.driveByPlayed){d.driveByPlayed=true;const o=audioCtx.createBufferSource(),g=audioCtx.createGain(),pan=audioCtx.createStereoPanner?.();o.buffer=iaRecordedBuffers.truck;g.gain.value=0;o.connect(g);if(pan)g.connect(pan).connect(audioMaster);else g.connect(audioMaster);iaDriveBy={o,g,pan,t};o.start();o.onended=()=>{o.disconnect();g.disconnect();pan?.disconnect();if(iaDriveBy?.o===o)iaDriveBy=null;};}
 if(iaDriveBy){const q=iaDriveBy,l=q.t,att=active&&t===l?iaSoundAtt(l.x,l.y,1700):0;smoothAudio(q.g.gain,att*.75,.08);if(q.pan)smoothAudio(q.pan.pan,clamp(((l.x-player.x)*Math.cos(view.rotation||0)-(l.y-player.y)*Math.sin(view.rotation||0))/420,-.9,.9),.06);}
}
function iaDesertShotSound(x,y){
 if(!audioCtx||!audioMaster||!settings.soundEnabled)return;const b=iaRecordedBuffers.rifle,att=iaSoundAtt(x,y,1200);if(!att)return;if(!b){survSound('rifle',x,y);return;}
 const o=audioCtx.createBufferSource(),g=audioCtx.createGain(),pan=audioCtx.createStereoPanner?.();o.buffer=b;g.gain.value=att*.34;o.connect(g);if(pan){pan.pan.value=clamp(((x-player.x)*Math.cos(view.rotation||0)-(y-player.y)*Math.sin(view.rotation||0))/500,-.8,.8);g.connect(pan).connect(audioMaster);}else g.connect(audioMaster);o.start();o.onended=()=>{o.disconnect();g.disconnect();pan?.disconnect();};
}
