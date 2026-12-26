'use strict';
const extraSoundFiles={menu:'menu.ogg',armor:'armor.ogg',whistle:'whistle.ogg',goal:'goal.ogg'};let menuTrack=null,extraUnlocked=false;
function playExtraSound(name){if(!settings.soundEnabled||!extraUnlocked||!extraSoundFiles[name])return;const a=new Audio('./audio/'+extraSoundFiles[name]);a.volume=settings.soundVolume/100*.65;a.play().catch(()=>{});}
function updateMenuMusic(){if(!extraUnlocked||!extraSoundFiles.menu)return;if(!menuTrack){menuTrack=new Audio('./audio/'+extraSoundFiles.menu);menuTrack.loop=true;}if(state==='menu'&&settings.soundEnabled){menuTrack.volume=settings.soundVolume/100*.18;if(menuTrack.paused)menuTrack.play().catch(()=>{});}else if(!menuTrack.paused)menuTrack.pause();}
document.addEventListener('pointerdown',()=>{extraUnlocked=true;updateMenuMusic();},{passive:true});document.addEventListener('keydown',()=>{extraUnlocked=true;updateMenuMusic();});
