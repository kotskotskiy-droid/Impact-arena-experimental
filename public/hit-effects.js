'use strict';
// Original motorsport helmet and glove drawings, animated on the HUD, no external art.
function helmetIcon(g,x,y,facing,color,front=false,tilt=0){
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(facing,1);
 const grad=g.createLinearGradient(-25,-27,19,25);grad.addColorStop(0,tint(color,'white',.5));grad.addColorStop(.43,color);grad.addColorStop(1,tint(color,'black',.40));
 function p(points,fill,stroke='#101a22',width=2){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
 if(front){
  g.beginPath();g.roundRect(-24,-27,48,53,18);g.fillStyle=grad;g.fill();g.lineWidth=2.2;g.strokeStyle='#0b1820';g.stroke();
  g.beginPath();g.roundRect(-20,-13,40,21,9);g.fillStyle='#142936';g.fill();g.strokeStyle='#7195a6';g.stroke();
  p([[-19,0],[-12,7],[12,7],[19,0],[13,13],[-13,13]],'#12212b','#91b1b9',1);p([[-11,15],[11,15],[8,23],[-8,23]],'#26353f',null);
 }else{
  g.beginPath();g.moveTo(-25,20);g.bezierCurveTo(-37,-8,-19,-29,1,-29);g.bezierCurveTo(18,-29,26,-18,29,-6);g.lineTo(15,3);g.lineTo(32,10);g.lineTo(25,22);g.lineTo(-21,24);g.closePath();g.fillStyle=grad;g.fill();g.strokeStyle='#0d181f';g.lineWidth=2.3;g.stroke();
  p([[-6,-14],[25,-13],[27,-4],[12,4],[-6,6],[-12,-1]],'#142735','#536d7a',1.4);
  p([[-5,-11],[22,-10],[18,-7],[-4,-4]],'#cde8ef80',null);p([[8,11],[30,11],[24,19],[9,20]],'#32444f','#101921',1);
  g.beginPath();g.arc(-12,2,4,0,Math.PI*2);g.fillStyle='#c7d5db';g.fill();g.strokeStyle='#41545c';g.lineWidth=1;g.stroke();
 }
 g.strokeStyle='#e8f5f7a9';g.lineWidth=1.1;g.beginPath();g.moveTo(-18,-19);g.quadraticCurveTo(-7,-27,9,-24);g.stroke();g.restore();
}
function gloveIcon(g,x,y,mirror=1,tilt=0){
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(mirror,1);
 // Open glove, four separated fingers and folded thumb, club-racing colours.
 g.beginPath();g.moveTo(-26,17);g.lineTo(-19,4);g.lineTo(-22,-8);g.quadraticCurveTo(-22,-15,-16,-14);g.lineTo(-10,-4);g.lineTo(-10,-26);g.quadraticCurveTo(-7,-33,-3,-27);g.lineTo(-2,-10);g.lineTo(2,-29);g.quadraticCurveTo(7,-33,10,-27);g.lineTo(7,-8);g.lineTo(14,-25);g.quadraticCurveTo(20,-26,20,-20);g.lineTo(15,-5);g.lineTo(22,-15);g.quadraticCurveTo(28,-16,29,-10);g.lineTo(22,8);g.quadraticCurveTo(20,16,11,21);g.lineTo(5,29);g.closePath();g.fillStyle='#f5bc78';g.fill();g.strokeStyle='#492c20';g.lineWidth=2;g.stroke();
 g.beginPath();g.roundRect(-29,16,20,16,3);g.fillStyle='#b65c40';g.fill();g.strokeStyle='#432820';g.stroke();g.strokeStyle='#bc7949';g.lineWidth=1.4;g.beginPath();g.moveTo(-11,0);g.quadraticCurveTo(2,-3,10,10);g.stroke();g.restore();
}
function hitStar(g,x,y,t,color){
 if(t<0||t>1)return;g.save();g.globalAlpha*=1-t;g.translate(x,y);g.scale(.8+t*.6,.8+t*.6);g.strokeStyle=color;g.lineWidth=2.7;for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(Math.cos(a)*5,Math.sin(a)*5);g.lineTo(Math.cos(a)*23,Math.sin(a)*23);g.stroke();}g.restore();
}
function renderHitBadges(g,w,h){
 if(!helmetEffectsAllowed()||!hitBadges.length||!['playing','wreck'].includes(state))return;
 let list=hitBadges.slice(-3);
 for(let [i,b] of list.entries()){
  const t=b.age,fly=t>=2?Math.min(1,(t-2)/2):0,entry=Math.min(1,t/.22),stage=Math.min(1,t/.55),strike=Math.sin(stage*Math.PI/2),recoil=t>.55?Math.sin((t-.55)*10)*Math.exp(-(t-.55)*3):0;
  const lane=(i-(list.length-1)/2)*Math.min(82,w*.16),baseY=Math.min(100,Math.max(65,h*.22)),scale=.50*(.75+.25*entry)*(1-.60*fly);
  const x=w/2+lane*(1-fly),y=baseY+(1-entry)*-14-(baseY-15)*fly*fly;
  const color=b.kind==='headon'?'#ffbd67':b.kind==='rear'?'#eecb89':'#82e6ff';
  g.save();g.translate(x,y);g.scale(scale,scale);g.globalAlpha=Math.min(1,entry+.15)*(1-Math.max(0,(fly-.72)/.28));g.textAlign='center';g.textBaseline='middle';
  g.beginPath();g.roundRect(-73,-41,146,88,14);g.fillStyle='#101c27e9';g.fill();g.strokeStyle=color+'99';g.lineWidth=1.25;g.stroke();
  if(b.kind==='headon'){const d=40-17*strike+recoil*3;helmetIcon(g,-d,-7,1,'#e49a39',false,-recoil*.08);helmetIcon(g,d,-7,-1,'#32b9d9',false,recoil*.08);hitStar(g,0,-9,(t-.4)/.75,color);}
  else if(b.kind==='rear'){helmetIcon(g,22+recoil*5,-8,1,'#3eb7d0',false,recoil*.10);gloveIcon(g,-51+28*strike-recoil*3,-7,1,-.55);hitStar(g,-7,-12,(t-.4)/.75,color);}
  else {helmetIcon(g,17+recoil*5,-7,1,'#35b2cf',true,recoil*.12);gloveIcon(g,-52+32*strike-recoil*3,-8,1,-.95);hitStar(g,-8,-8,(t-.4)/.75,color);}
  g.fillStyle='#e1f3f7';g.font='800 10px system-ui';g.fillText(b.kind==='headon'?'ЛОБ В ЛОБ':b.kind==='rear'?'ПОДЗАТЫЛЬНИК':b.kind==='side'?'БОКОВОЙ УДАР':'ФРОНТАЛЬНЫЙ УДАР',0,24);
  g.fillStyle=color;g.font='900 16px system-ui';g.fillText('+'+Math.max(.1,Math.round(b.points*10)/10),0,38);g.restore();
 }
}
