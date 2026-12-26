'use strict';
// Original top-view mechanical drawings. Each family has its own engine and ancillary layout.
const bayLayouts={
 e30:['i6',false,65,'silver'], '180sx':['turbo4',false,45,'black'], neon:['i4',true,52,'black'],
 focus:['i4',true,55,'black'], laurel:['turbo6',false,60,'silver'], caprice:['carb8',false,64,'blue'],
 '850':['i5',true,64,'silver'], stagea:['turbo6',false,63,'silver'], squire:['efi8',false,65,'blue'],
 tahoe:['carb8',false,62,'black'], prado:['diesel4',false,57,'silver'], discovery:['diesel4',false,58,'black'],
 hilux:['diesel4',false,55,'silver'], f250:['carb8',false,69,'blue'], granada:['v6',false,57,'silver'],
 econoline:['efi8',false,60,'black'], vanette:['service',false,45,'black'], sprinter:['diesel4',false,56,'black']
};
const bayCache=new Map();
function engineBayTexture(shape,paint){
 const key=shape+'|'+paint;if(bayCache.has(key))return bayCache.get(key);
 const cv=document.createElement('canvas');cv.width=244;cv.height=216;const g=cv.getContext('2d');
 g.scale(2.2,2);g.translate(0,54);const [type,transverse,sz,finish]=bayLayouts[shape]||bayLayouts.e30;
 function metal(x,y,w,h,colors){let a=g.createLinearGradient(x,y,x+w,y+h);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a;}
 function box(x,y,w,h,r,fill,stroke='#101519',sw=.8){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function dot(x,y,r,fill,stroke){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.7;g.stroke();}}
 function line(points,color,w=1){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;g.lineWidth=w;g.stroke();}
 function hose(points,w=4){line(points,'#0b1012',w+1.4);line(points,'#353a3b',w);line(points,'#6c737466',Math.max(.8,w*.22));}
 function bolt(x,y){dot(x,y,1.35,'#969d9b','#252d2f');line([[x-.6,y],[x+.6,y]],'#3a4243',.55);}
 const chrome=['#303a3e','#b4bfbd','#717a7c','#d4dbd5','#444e50'],rubber=['#171b1d','#3b4244','#0a0d0f'],silver=['#394447','#a7aeaa','#676f70','#c5cecb','#414a4d'];
 const cover=finish==='blue'?['#15334b','#4f7897','#274764','#254154']:finish==='black'?['#15191b','#464d4f','#20282b','#111718']:silver;
 g.fillStyle='#080d10';g.fillRect(0,-54,112,108);
 box(1,-52,109,104,4,metal(0,-50,105,100,['#101719','#303a3c','#151b1f']));
 // Painted inner fenders, strut towers, firewall and front support.
 for(let s of [-1,1]){
  let y=s<0?-52:38;box(2,y,106,14,2,metal(1,y,100,14,[tint(paint,'black',.6),tint(paint,'white',.16),tint(paint,'black',.44)]),'#111c22');
  dot(37,s*36,8.7,metal(29,s*36-8,17,16,silver),'#11191a');dot(37,s*36,4.1,'#22292a','#738080');bolt(37,s*36);
  for(let j=0;j<3;j++){let a=j*Math.PI*2/3;bolt(37+6.7*Math.cos(a),s*36+6.7*Math.sin(a));}
 }
 box(2,-39,5,78,1,'#242c2e');for(let y=-35;y<=35;y+=12)bolt(4,y);
 // Radiator, fins and fan shroud.
 box(97,-44,11,88,1.6,metal(97,-44,11,88,chrome));box(99,-39,6,78,.9,'#303b40');
 for(let y=-38;y<40;y+=2.7)line([[100,y],[104,y]],'#717d7e',.7);
 box(87,-26,10,52,3,'#111719','#536166');
 for(let s of [-1,1]){dot(92,s*13,8.4,'#171b1d','#5b6667');dot(92,s*13,2,'#7c8583');for(let a=0;a<6;a++){let q=a*Math.PI/3;line([[92+2*Math.cos(q),s*13+2*Math.sin(q)],[92+6*Math.cos(q+.38),s*13+6*Math.sin(q+.38)]],'#525959',2.1);}}
 // Battery and terminals, expansion bottle, fuse box and brake fluid reservoir.
 box(9,24,20,17,1.5,metal(9,24,20,17,rubber),'#111719');box(11,26,16,13,1,'#41484a');g.fillStyle='#adb3a3';g.fillRect(15,30,10,4);dot(12,27,2.8,'#be4236');dot(26,38,2.7,'#8e9798');
 hose([[12,27],[8,19],[11,9]],1.8);
 box(9,-39,18,15,2,metal(9,-39,18,15,['#6a7770','#dbd9c5','#8b9d91']),'#353f3e');dot(15,-32,3.8,'#252c2e','#575d59');
 box(8,-21,9,10,1,'#242c30','#53656b');dot(13,-17,2.3,'#d8d6a9');
 box(70,29,19,12,1.5,metal(70,29,19,12,rubber));for(let x=73;x<88;x+=3)line([[x,30],[x,40]],'#6a7070',.7);
 if(type==='service'){
   // Cab-over Vanette: the nose hatch exposes cooling equipment; the block sits under the cab.
   box(18,-23,64,46,3,metal(18,-23,64,46,['#293a3f','#7a8a8c','#252e30']));for(let y=-19;y<23;y+=3)line([[21,y],[79,y]],'#879591',.7);
   dot(50,0,19,'#151c20','#647173');dot(50,0,5,'#a1aba9');for(let a=0;a<7;a++){let q=a*Math.PI*2/7;line([[50+5*Math.cos(q),5*Math.sin(q)],[50+16*Math.cos(q+.35),16*Math.sin(q+.35)]],'#5a6361',4);}
 }else{
   g.save();g.translate(transverse?57:53,0);if(transverse)g.rotate(Math.PI/2);g.scale(sz/60,1);
   const V=['carb8','efi8','v6'].includes(type),turbo=type.startsWith('turbo'),diesel=type.startsWith('diesel');
   let len=type==='v6'?43:type==='i6'||type==='turbo6'?62:type==='i5'?56:48,half=V?21:16;
   // Lower cast block, exhaust manifold, sump and mounting ears.
   box(-len/2-3,-half-2,len+6,2*half+4,3,metal(-len/2,-half,len,2*half,silver),'#151b1d');
   for(let s of [-1,1]){box(-len/2-1,s<0?-half-4:half-1,len+2,5,1,'#4c4e45');for(let i=0;i<4;i++)bolt(-len/2+5+i*(len-10)/3,s*(half+1));}
   if(V){
    // V bank valve covers and a central intake (classic round air filter or EFI plenum).
    for(let s of [-1,1]){let y=s<0?-20:8;box(-len/2,y,len,12,3,metal(-len/2,y,len,12,cover));box(-len/2+3,y+2,len-6,1.2,.5,'#bdc7c280');for(let i=0;i<4;i++)line([[-len/2+7+i*9,y+4],[-len/2+7+i*9,y+9]],'#1f3034',1.1);}
    box(-len/2+3,-7,len-6,14,3,metal(-len/2,-7,len,14,chrome));if(type==='carb8'){dot(-3,0,15,metal(-18,-15,30,30,['#3a4447','#bac3c2','#5a6567','#e1e6e0']),'#10191d');dot(-3,0,11,'#222b2c','#777f7b');dot(-3,0,2.5,'#c0c7c4');hose([[10,0],[24,0],[26,-13]],6);}
    else{box(-len/2+7,-7,len-14,14,3,metal(-len/2,-7,len,14,rubber));for(let i=0;i<5;i++)line([[-len/2+10+i*6,-4],[-len/2+10+i*6,4]],'#8e9796',.9);}
   }else{
    // Inline rocker cover, coil/injector details, cast runners and timing drive.
    box(-len/2,-10,len,20,3.2,metal(-len/2,-10,len,20,cover));box(-len/2+3,-6,len-6,11,2,metal(-len/2,-6,len-6,11,finish==='black'?rubber:chrome));
    const cyl=type.includes('6')?6:type==='i5'?5:4;
    for(let i=0;i<cyl;i++){let x=-len/2+7+i*(len-14)/(cyl-1);box(x-2,-4,4,7,.8,'#242d30');bolt(x,-.5);hose([[x,11],[x+2,16],[x+5,18]],2);if(diesel)line([[x,-10],[x-1,-15],[x+3,-19]],'#a4acac',1.2);}
    dot(-len/2+7,5,3.8,'#1a2124','#949e9c');line([[-len/2+5,-8],[len/2-4,-8]],'#dee4dba8',1.1);
    if(turbo){dot(11,19,7.6,metal(4,12,15,15,chrome),'#161c1c');dot(11,19,3,'#1b2429');hose([[18,19],[28,17],[34,3]],4.5);}
    if(diesel)box(-len/2+4,-19,len-8,5,1.4,metal(-len/2,-19,len,5,chrome));
   }
   box(len/2-1,-half+2,6,2*half-4,2,'#212b2d');dot(len/2+2,-7,5,'#11191c','#7a8482');dot(len/2+2,8,4.4,'#121b1d','#6c7777');line([[len/2+3,-7],[len/2+5,8]],'#252c2e',2);g.restore();
   if(transverse){hose([[82,-29],[77,-17],[66,-12]],5);hose([[88,20],[79,15],[73,8]],4.3);}
   else{hose([[87,-18],[80,-16],[78,-6]],5);hose([[68,34],[69,20],[58,19]],4);hose([[20,-27],[25,-20],[31,-19]],2.9);}
 }
 // Perimeter fasteners, harness and crossmember.
 for(let x=9;x<105;x+=15){bolt(x,-47);bolt(x,47);}line([[8,-44],[53,-45],[85,-43]],'#161b1d',1.8);box(107,-47,3,94,.65,'#87918f','#222b2c');bolt(108,-36);bolt(108,36);
 if(bayCache.size>=42)bayCache.delete(bayCache.keys().next().value);bayCache.set(key,cv);return cv;
}
function drawEngineBay(g,c,x,end,hw){
 const span=end-x;if(span<=0)return;
 g.save();g.beginPath();g.moveTo(x,-hw);g.lineTo(end,-hw*.92);g.lineTo(end,hw*.92);g.lineTo(x,hw);g.closePath();g.clip();
 g.drawImage(engineBayTexture(c.spec.shape,c.alive?c.color:'#62676b'),x,-hw,span,hw*2);g.restore();
 g.beginPath();g.moveTo(x,-hw);g.lineTo(end,-hw*.92);g.lineTo(end,hw*.92);g.lineTo(x,hw);g.closePath();g.lineWidth=.8;g.strokeStyle='#10191b';g.stroke();
}
