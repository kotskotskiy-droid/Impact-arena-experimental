'use strict';
(function(){
 const glass=new WeakMap();
 function get(c){let p=glass.get(c);if(!p){p={snow:0,oldPhase:0};glass.set(c,p);}return p;}
 function snowy(){return customRun&&(customRun.survival||customRun.iaLab)&&['snow','blizzard'].includes(svWeather());}
 const base=drive;
 drive=function(c,ctrl,dt){base(c,ctrl,dt);if(settings.expSnowGlass===false)return;const p=get(c),snow=snowy(),phase=snow?iaWiperPhase(svWeather(),clock):0,clear=Math.abs(phase-p.oldPhase);p.oldPhase=phase;p.snow=clamp(p.snow+dt*(snow?(svWeather()==='blizzard'?.065:.035):-.17)-clear*.013,0,.72);};
 const wipers=iaDrawWipers;
 iaDrawWipers=function(g,c,d,rb){
  if(settings.expSnowGlass!==false&&c.alive){const p=get(c),n=p.snow,span=d.hi-d.rhi,half=Math.min(d.B*.80,rb*1.16);if(n>.015&&span>2&&half>2){
   const point=(u,v)=>{const y=v*half,x=d.rhi+span*u;return d.project(x,y,d.heightAt(x)+.19);};
   g.save();g.beginPath();for(let i=0;i<=16;i++){const v=-1+2*i/16,xy=point(.97-.18*v*v,v);i?g.lineTo(...xy):g.moveTo(...xy);}for(let i=16;i>=0;i--){const v=-1+2*i/16;g.lineTo(...point(.08+.06*v*v,v));}g.closePath();g.clip();
   // Mostly at the windscreen edges; two central swept fans stay transparent.
   for(let i=0;i<40;i++){const u=((i*73+19)%101)/101,v=((i*41+7)%103)/51.5-1,edge=Math.max(Math.abs(v),Math.abs(u-.5)*1.7);if(edge<.69&&i%7)continue;const xy=point(u,v);g.fillStyle='rgba(234,245,250,'+(n*(edge>.69?.83:.22))+')';g.beginPath();g.ellipse(xy[0],xy[1],.6+(i%4)*.35,.38+(i%3)*.3,0,0,TAU);g.fill();}
   g.restore();
  }}
  return wipers(g,c,d,rb);
 };
})();
