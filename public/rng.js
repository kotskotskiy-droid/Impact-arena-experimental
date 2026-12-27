// Independent random streams. Load before every other game script.
function iaMulberry32(seed){
  let s=seed>>>0;
  return function(){
    s=(s+0x6D2B79F5)>>>0;
    let t=Math.imul(s^(s>>>15),s|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
var iaGameRand,iaVfxRand,iaAudioRand;
function iaSetRngSeed(gameSeed,vfxSeed=gameSeed^0x9E3779B9,audioSeed=gameSeed^0x85EBCA6B){
  iaGameRand=iaMulberry32(gameSeed);
  iaVfxRand=iaMulberry32(vfxSeed);
  iaAudioRand=iaMulberry32(audioSeed);
}
iaSetRngSeed((Math.random()*4294967296)>>>0);
