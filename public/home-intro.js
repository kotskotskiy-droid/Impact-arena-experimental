'use strict';
// Only the front menu is touched; no simulation or network changes.
let iaHomeIdleSince=null,iaHomeGlowing=false,iaIntroRunning=false,iaIntroDone=false;
function iaHomeIsActive(){return state==='menu'&&menuScreen==='home'&&!settingsOpen&&!$('overlay').hidden&&!document.hidden;}
function iaHomeGlow(on){if(iaHomeGlowing===on)return;iaHomeGlowing=on;$('heading').classList.toggle('ia-idle-glow',on);}
function iaHomeActivity(now=performance.now()){iaHomeIdleSince=null;iaHomeGlow(false);if(iaHomeIsActive())iaHomeIdleSince=now;}
function iaHomeFxTick(now){
 if(!iaHomeIsActive()||iaIntroRunning){iaHomeIdleSince=null;iaHomeGlow(false);return;}
 if(iaHomeIdleSince===null)iaHomeIdleSince=now;
 iaHomeGlow(now-iaHomeIdleSince>=10000);
}
function iaHomeVolume(n,fallback=75){return Number.isFinite(n)?Math.max(0,Math.min(100,n)):fallback;}
function iaHomeSoundMuted(){return !settings.soundEnabled||(settings.soundVolume===0&&settings.effectsVolume===0);}
function iaHomeAudioRefresh(){
 for(const [id,muted,label] of [['iaHomeSound',iaHomeSoundMuted(),'звуки'],['iaHomeMusic',settings.musicVolume===0,'музыку']]){
  const b=$(id);if(!b)continue;const title=(muted?'Включить ':'Отключить ')+label;
  b.setAttribute('aria-pressed',String(muted));b.setAttribute('aria-label',title);b.title=title;
 }
}
function iaHomeAudioToggle(kind){
 if(kind==='sound'){
  if(!iaHomeSoundMuted()){
   settings.homeSoundBefore=[settings.soundVolume,settings.effectsVolume];
   settings.soundVolume=0;settings.effectsVolume=0;
  }else{
   settings.soundEnabled=true;
   if(settings.soundVolume===0&&settings.effectsVolume===0){
    const old=Array.isArray(settings.homeSoundBefore)?settings.homeSoundBefore:[75,75];
    settings.soundVolume=iaHomeVolume(old[0]);settings.effectsVolume=iaHomeVolume(old[1]);
    if(settings.soundVolume===0&&settings.effectsVolume===0)settings.soundVolume=settings.effectsVolume=75;
   }
  }
  $('soundEnabled').checked=settings.soundEnabled;
 }else if(kind==='music'){
  if(settings.musicVolume>0){settings.homeMusicBefore=settings.musicVolume;settings.musicVolume=0;}
  else settings.musicVolume=iaHomeVolume(settings.homeMusicBefore)||75;
 }else return;
 iaVolumeUI();persistSettings();updateMenuMusic();updateRaceMusic();iaHomeActivity();
}
function iaIntroFinish(){
 if(iaIntroDone)return;iaIntroDone=true;iaIntroRunning=false;
 $('iaIntroCurtain').hidden=true;$('iaIntroLogo').hidden=true;
 document.documentElement.classList.remove('ia-intro-running');iaHomeActivity();
}
function iaIntroPosition(){
 const heading=$('heading'),logo=$('iaIntroLogo'),r=heading.getBoundingClientRect(),style=getComputedStyle(heading);
 for(const key of ['fontFamily','fontSize','fontWeight','fontStyle','fontStretch','lineHeight','letterSpacing','textTransform','textAlign','color','whiteSpace','wordSpacing','fontVariant','direction'])if(style[key])logo.style[key]=style[key];
 logo.style.left=r.left+'px';logo.style.top=r.top+'px';logo.style.width=r.width+'px';logo.style.height=r.height+'px';
}
function iaIntroStart(){
 if(iaIntroDone||iaIntroRunning)return;
 if(!iaHomeIsActive()){iaIntroFinish();return;}
 iaIntroRunning=true;const logo=$('iaIntroLogo'),curtain=$('iaIntroCurtain');
 // The same HTML and measured typeface/position keep the logo in place during the reveal.
 logo.innerHTML=$('heading').innerHTML;iaIntroPosition();
 curtain.addEventListener('animationend',e=>{if(e.animationName==='iaIntroCurtain')iaIntroFinish();});
 document.documentElement.classList.add('ia-intro-running');
 // Fallback for backgrounded tabs or missing animationend.
 setTimeout(iaIntroFinish,1100);
}
$('iaHomeSound').onclick=()=>iaHomeAudioToggle('sound');
$('iaHomeMusic').onclick=()=>iaHomeAudioToggle('music');
iaHomeAudioRefresh();
document.addEventListener('pointerdown',()=>iaHomeActivity(),{capture:true,passive:true});
document.addEventListener('keydown',()=>iaHomeActivity(),{capture:true});
document.addEventListener('visibilitychange',()=>iaHomeActivity());
window.addEventListener('resize',()=>{if(iaIntroRunning)iaIntroPosition();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iaIntroStart,{once:true});
else iaIntroStart();
