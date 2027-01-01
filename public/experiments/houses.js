'use strict';
// Original procedural, seamless material tiles. Only rendering; no gameplay RNG.
(function(){
 function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
 const roofCache=new Map();
 function roof(n,w,h,flat){
  const key=[n,Math.round(w),Math.round(h),+flat].join('/');if(roofCache.has(key))return roofCache.get(key);
  const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);const g=c.getContext('2d'),rand=rng(n*133+819);w=c.width;h=c.height;
  const pal=[['#975e48','#704738'],['#71858a','#465b63'],['#887656','#62583e'],['#79737c','#514e59']][(n-1)%4];
  const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,flat?'#747c7c':pal[0]);grad.addColorStop(.48,flat?'#697272':pal[0]);grad.addColorStop(.51,flat?'#6a7374':pal[1]);grad.addColorStop(1,flat?'#50595b':pal[1]);g.fillStyle=grad;g.fillRect(0,0,w,h);
  if(flat){for(let y=5;y<h;y+=13){g.fillStyle='#bac1ba28';g.fillRect(0,y,w,.8);}for(let i=0;i<8;i++){g.fillStyle='#262e302a';g.fillRect(rand()*w,rand()*h,8+rand()*20,2+rand()*9);}}
  else for(let y=1;y<h;y+=6){for(let x=-5+(Math.floor(y/6)%2)*5;x<w;x+=10){g.fillStyle=rand()>.5?'#f3d1a51b':'#1e222225';g.fillRect(x,y,9,5);g.strokeStyle='#1c24243f';g.lineWidth=.6;g.strokeRect(x,y,10,6);g.fillStyle='#ead4b22c';g.fillRect(x+.6,y+.4,8,.7);}}
  for(let i=0;i<Math.min(1800,w*h*.17);i++){g.fillStyle=i%2?'#e4ddd323':'#171c202d';g.fillRect(rand()*w,rand()*h,.8+rand()*1.5,.6+rand());}
  if(!flat){g.fillStyle='#22292b65';g.fillRect(0,h/2-1,w,3);g.fillStyle='#d4b7a070';g.fillRect(0,h/2-1.7,w,1.4);}
  g.strokeStyle='#c2b8a940';g.lineWidth=1;g.strokeRect(.5,.5,w-1,h-1);
  if(roofCache.size>=42)roofCache.delete(roofCache.keys().next().value);roofCache.set(key,c);return c;
 }
 const obj=paintMapObject;
 paintMapObject=function(g,o,label=false){
  obj(g,o,label);if(settings.expHouses===false||!mapBuilding(o.type)||sv25Shape(o)||o.destroyed||o.sv717Black||o.sv716Welcome||o.sv716Rocket)return;
  const r=MAP_OBJECTS[o.type]?.[1]||48,n=Number(o.type.slice(-1))||1,w=r*1.58*sv713BuildingScale(o),h=r*1.24*sv713BuildingScale(o),flat=o.type.startsWith('flat')||o.type==='building';
  g.save();g.translate(o.x,o.y);g.rotate((o.rot||0)*Math.PI/180);
  // Leave original chimney, doorway, roof fixtures and service markers visible.
  g.beginPath();g.rect(-w/2+2,-h/2+2,w-4,h-4);
  if(flat){g.rect(-w/2+6,-h/2+7,w-12,13);g.rect(-12,-10,24,20);}
  else{g.rect(w*.19-2,-h*.29-2,16,20);g.rect(-w*.37,h*.32,w*.74,h*.18);}
  g.clip('evenodd');g.drawImage(roof(n,w,h,flat),-w/2,-h/2,w,h);g.restore();
 };
})();
