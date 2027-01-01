'use strict';
(function(){
 const stateByCar=new WeakMap();let tracks=[],world=null,sprite=null;
 function snowy(){return customRun&&(customRun.survival||customRun.iaLab)&&['snow','blizzard'].includes(svWeather());}
 function get(c){let p=stateByCar.get(c);if(!p){p={snow:0,oldPhase:0,prev:null};stateByCar.set(c,p);}return p;}
 function reset(){const key=customRun?.map||player;if(world!==key){world=key;tracks=[];}}
 const oldDrive=drive;
 drive=function(c,ctrl,dt){
  oldDrive(c,ctrl,dt);if(settings.expSnowTracks===false)return;
  const p=get(c),snow=snowy(),v=Math.hypot(c.vx,c.vy);
  if(settings.expSnowTracks===false||!snow||!c.alive||!customRun?.map||v<2){p.prev=null;return;}
  reset();const co=Math.cos(c.a),si=Math.sin(c.a),tr=c.spec.width*.37;
  const last=p.prev;if(last&&Math.hypot(c.x-last.x,c.y-last.y)<4)return;
  if(last&&Math.hypot(c.x-last.x,c.y-last.y)>35)p.prev=null;
  const samples=[iaAxleX(c.spec,true),iaAxleX(c.spec,false)].flatMap(ax=>[-1,1].map(s=>({x:c.x+co*ax-si*tr*s,y:c.y+si*ax+co*tr*s})));
  // Wet test water is not a snowbank. Only actual packed snow under a tyre.
  for(let k=0;k<samples.length;k++){const a=samples[k],b=p.prev?.w[k];if(!b||!sv79SnowAt(customRun.map,a.x,a.y)||!sv79SnowAt(customRun.map,b.x,b.y))continue;if(typeof iaExpWaterDepth==='function'&&iaExpWaterDepth(a.x,a.y)!==null)continue;const len=Math.hypot(a.x-b.x,a.y-b.y);if(len<.5||len>40)continue;
   tracks.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,a:Math.atan2(a.y-b.y,a.x-b.x),l:len+2,w:Math.max(3,c.spec.width*.115),until:clock+54});}
  p.prev={x:c.x,y:c.y,w:samples};if(tracks.length>1400)tracks.splice(0,tracks.length-1400);
 };
 function trackSprite(){
  if(sprite)return sprite;const c=document.createElement('canvas');c.width=48;c.height=20;const g=c.getContext('2d'),z=g.createLinearGradient(0,0,0,20);z.addColorStop(0,'#edfaff00');z.addColorStop(.12,'#edfaffb0');z.addColorStop(.30,'#607789a0');z.addColorStop(.50,'#8ca3b5a0');z.addColorStop(.73,'#bdcbd6b0');z.addColorStop(.88,'#f7fcffb0');z.addColorStop(1,'#eefaff00');g.fillStyle=z;g.fillRect(0,0,48,20);g.strokeStyle='#40596b33';g.lineWidth=.8;for(let x=3;x<48;x+=5){g.beginPath();g.moveTo(x,6);g.lineTo(x+2,14);g.stroke();}return sprite=c;
 }
 const worldFx=v33WorldEffects;
 v33WorldEffects=function(g,now){
  worldFx(g,now);if(settings.expSnowTracks===false||!snowy())return;reset();const span=Math.hypot(view.w,view.h)/(2*view.s)+40;let k=0;g.save();for(const t of tracks){if(t.until<=clock)continue;tracks[k++]=t;if(Math.abs(t.x-view.cx)>span||Math.abs(t.y-view.cy)>span)continue;g.save();g.translate(t.x,t.y);g.rotate(t.a);g.globalAlpha=Math.min(1,(t.until-clock)/12);g.drawImage(trackSprite(),-t.l/2,-t.w/2,t.l,t.w);g.restore();}tracks.length=k;g.restore();
 };
})();
