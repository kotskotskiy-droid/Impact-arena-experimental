'use strict';
// Original procedural, seamless material tiles. Only rendering; no gameplay RNG.
(function(){
 const patterns=new WeakMap();let asphalt;
 function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
 function tile(){
  if(asphalt)return asphalt;const n=256,c=document.createElement('canvas');c.width=c.height=n;
  const g=c.getContext('2d'),im=g.createImageData(n,n),rand=rng(8127),coarse=Array.from({length:64},rand);
  const noise=(x,y)=>{const u=x/32,v=y/32,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,at=(i,j)=>coarse[(j%8)*8+i%8];return lerp(lerp(at(i,j),at(i+1,j),a),lerp(at(i,j+1),at(i+1,j+1),a),b);};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,r=rand(),z=50+(noise(x,y)-.5)*12+(r-.5)*19+(rand()<.035?18:0);im.data[i]=z;im.data[i+1]=z+4;im.data[i+2]=z+7;im.data[i+3]=255;}g.putImageData(im,0,0);
  // Inset aggregate grains, worn tar and occasional hairline repairs.
  for(let i=0;i<1600;i++){const x=rand()*n,y=rand()*n,size=.4+rand()*1.6;g.fillStyle=i%3?'#b7b6ac24':'#050a103d';g.fillRect(x,y,size,size*.6);}
  for(let i=0;i<3;i++){let x=24+rand()*208,y=24+rand()*208;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x=clamp(x+(rand()-.45)*8,5,251);y=clamp(y+(rand()-.1)*6,5,251);g.lineTo(x,y);}g.lineWidth=.65;g.strokeStyle='#151b2090';g.stroke();}
  return asphalt=c;
 }
 window.iaExpAsphaltPattern=(g,otherwise)=>{if(settings.expAsphalt===false)return otherwise;let p=patterns.get(g);if(!p){p=g.createPattern(tile(),'repeat');patterns.set(g,p);}return p||otherwise;};
 const cell=paintMapCell;
 paintMapCell=function(g,k,x,y){if(k!=='asphalt'||settings.expAsphalt===false)return cell(g,k,x,y);g.fillStyle=iaExpAsphaltPattern(g,MAP_SURFACES.asphalt[1]);g.fillRect(x,y,MAP_CELL+.2,MAP_CELL+.2);};
 const stroke=v34RoadStroke,fillet=v34RoadFillets;
 v34RoadStroke=function(g,r,extra,color){return stroke(g,r,extra,r.type==='asphalt'&&extra===0?iaExpAsphaltPattern(g,color):color);};
 v34RoadFillets=function(g,m,type,extra,color){return fillet(g,m,type,extra,type==='asphalt'&&extra===0?iaExpAsphaltPattern(g,color):color);};
})();
