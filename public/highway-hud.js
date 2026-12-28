'use strict';
let miniMapZoom=1,extraHudAt=0;
try{miniMapZoom=Math.max(.55,Math.min(3,Number(localStorage.getItem('impact-minimap-zoom'))||1));}catch{}
function changeMiniMapZoom(d){miniMapZoom=Math.max(.55,Math.min(raceTracks.length-1,Math.round(miniMapZoom*d*100)/100));try{localStorage.setItem('impact-minimap-zoom',String(miniMapZoom));}catch{}$('miniPlus').disabled=miniMapZoom>=3;$('miniMinus').disabled=miniMapZoom<=.55;}
$('miniPlus').onclick=()=>changeMiniMapZoom(1.3);$('miniMinus').onclick=()=>changeMiniMapZoom(1/1.3);
const raceTracks=[{name:'ROCK',file:'race-rock.mp3'},{name:'D&B',file:'race-dnb.mp3'},{name:'ELECTRO',file:'race-electro.mp3'},{name:'POP',file:'race-pop.mp3'},{name:'DESERT',file:'race-desert.mp3'},{name:'SYNTH',file:'race-synth.mp3'}];
let raceTrackIndex=0,raceAudio=null,raceMusicPaused=false,racePlayPending=false,raceMusicUnlocked=false,raceTryAt=0;
try{raceTrackIndex=Math.max(0,Math.min(3,Math.round(Number(localStorage.getItem('impact-race-track')))||0));raceMusicPaused=localStorage.getItem('impact-race-paused')==='1';}catch{}
function raceSave(){try{localStorage.setItem('impact-race-track',String(raceTrackIndex));localStorage.setItem('impact-race-paused',raceMusicPaused?'1':'0');}catch{}}
function ensureRaceAudio(){if(raceAudio)return raceAudio;if(typeof Audio==='undefined')return null;try{raceAudio=new Audio((raceTracks[raceTrackIndex].url||'./audio/'+raceTracks[raceTrackIndex].file));raceAudio.preload='none';raceAudio.addEventListener('ended',()=>selectRaceTrack(1));raceAudio.addEventListener('error',()=>{if(raceTracks[raceTrackIndex]?.radio){selectRaceTrack(-raceTrackIndex);if(typeof radioStatus!=='undefined')radioStatus.textContent='Поток недоступен. Возврат к музыке игры.';}});return raceAudio;}catch{return null;}}
function selectRaceTrack(dir){raceTrackIndex=(raceTrackIndex+dir+raceTracks.length)%raceTracks.length;const a=ensureRaceAudio();if(a){a.pause();a.src=(raceTracks[raceTrackIndex].url||'./audio/'+raceTracks[raceTrackIndex].file);a.load?.();}racePlayPending=false;raceTryAt=0;raceSave();updateRaceMusic();}
function updateRaceMusic(){
 const active=state==='playing'&&settings.soundEnabled&&!raceMusicPaused&&raceMusicUnlocked;
 if(active){const a=ensureRaceAudio();if(a){a.volume=Math.min(1,settings.soundVolume/100*.47);if(a.paused&&!racePlayPending&&performance.now()>=raceTryAt){racePlayPending=true;Promise.resolve(a.play()).catch(()=>{raceTryAt=performance.now()+2000;}).finally(()=>racePlayPending=false);}}}
 else if(raceAudio&&!raceAudio.paused)raceAudio.pause();
 $('cassetteName').textContent=raceTracks[raceTrackIndex].name;$('racePause').textContent=raceMusicPaused?'▶':'Ⅱ';$('racePause').setAttribute('aria-label',raceMusicPaused?'Включить музыку':'Пауза музыки');$('cassettePlayer').classList.toggle('tape-playing',!!raceAudio&&!raceAudio.paused&&active);
}
$('racePrevious').onclick=()=>{raceMusicUnlocked=true;selectRaceTrack(-1);};$('raceNext').onclick=()=>{raceMusicUnlocked=true;selectRaceTrack(1);};$('racePause').onclick=()=>{raceMusicUnlocked=true;raceMusicPaused=!raceMusicPaused;raceTryAt=0;raceSave();updateRaceMusic();};
document.addEventListener('pointerdown',()=>{raceMusicUnlocked=true;raceTryAt=0;},{passive:true,capture:true});document.addEventListener('keydown',()=>{raceMusicUnlocked=true;raceTryAt=0;},{capture:true});
function updateHudExtras(now){
 const active=state==='playing'||state==='wreck',follow=active&&matchMode==='highway'&&settings.cameraMode==='follow';
 document.body.classList.toggle('hw-follow',follow);$('miniZoom').hidden=true;$('cassettePlayer').hidden=!active||settings.showCassette===false;$('dialSpeed').hidden=!active;
 if(follow&&matchMode==='highway')$('sportNotice').hidden=now<=toastUntil;
 if(!active||now<extraHudAt)return;extraHudAt=now+220;
 const t=$('tachometer').getBoundingClientRect(),tape=$('cassettePlayer'),speed=$('dialSpeed');
 iaHudStyle(speed,'left',t.left+'px');iaHudStyle(speed,'width',t.width+'px');iaHudStyle(speed,'top',t.bottom+1+'px');
 if(!settings.hudLayout?.[layoutOrientation()]?.cassettePlayer){iaHudStyle(tape,'left',Math.max(2,Math.min(innerWidth-53,t.left))+'px');iaHudStyle(tape,'top',Math.min(innerHeight-34,t.bottom+24)+'px');}
}
