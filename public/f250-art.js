'use strict';
// 1992 F-250 Extended Cab 2+2, proportions from the user's four-view drawing.
// Nose to firewall 25%, cab 33%, cargo box 43%. Original physics remain.
const iaF250Trace={outline:[[-1,-.93],[-.985,-.99],[-.11,-1],[-.105,-.96],[.52,-.96],[.86,-.97],[.96,-.91],[1,-.80],[1,.80],[.96,.91],[.86,.97],[.52,.96],[-.105,.96],[-.11,1],[-.985,.99],[-1,.93]],cabin:[-.114,.53],roof:[-.095,.34],mirrors:.335,trunk:-.13};
Object.assign(modelShapes.f250,iaF250Trace);
function iaF250Paint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c',pt=(x,y)=>dentPoint(x*L,y*B,marks);
 const M=(x,y)=>g.moveTo(...pt(x,y)),T=(x,y)=>g.lineTo(...pt(x,y)),Q=(x,y,a,b)=>g.quadraticCurveTo(...pt(x,y),...pt(a,b));
 const path=(fn,fill,stroke='#202b30',sw=.55)=>{g.beginPath();fn();g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const line=(points,col,w=.45)=>{g.beginPath();points.forEach((p,i)=>i?T(...p):M(...p));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const gradient=(stops)=>{const gr=g.createLinearGradient(0,-B,0,B);for(const [v,k] of stops)gr.addColorStop(v,k);return gr;};
 const metal=gradient([[0,tint(c,'black',.33)],[.12,tint(c,'white',.32)],[.30,tint(c,'white',.12)],[.63,c],[.88,tint(c,'black',.13)],[1,tint(c,'black',.49)]]);
 const glass=gradient([[0,'#738086'],[.2,'#303c43'],[.5,'#142027'],[.8,'#25333b'],[1,'#5e6a71']]);
 const bed=gradient([[0,tint(c,'black',.62)],[.22,tint(c,'black',.36)],[.55,tint(c,'black',.17)],[.85,tint(c,'black',.35)],[1,tint(c,'black',.62)]]);
 if(shadow){g.save();g.translate(2.6,4.6);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [-L*s.wheelbase,L*s.wheelbase])for(const side of [-1,1]){g.fillStyle='#111519';g.beginPath();g.roundRect(x-9.5,side<0?-B+1:B-8,19,7,2);g.fill();}
 // Rectangular stainless-backed mirrors.
 for(const side of [-1,1]){path(()=>{M(.34,side*.94);T(.345,side*1.12);T(.42,side*1.12);T(.42,side*.94);},'#a4b1b6','#252e34',.55);line([[.35,side*1.09],[.40,side*1.09]],'#e3e9e6',.45);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':metal;g.fill();g.strokeStyle='#172329';g.lineWidth=.8;g.stroke();
 g.save();bodyContour(g,s,marks);g.clip();
 // Long, angular pressed hood, chrome nose and squared-off headlamp corners.
 path(()=>{M(.53,-.71);T(.88,-.77);Q(.93,-.73,.94,-.63);T(.94,.63);Q(.93,.73,.88,.77);T(.53,.71);Q(.49,0,.53,-.71);},metal,'#263238',.58);
 for(const side of [-1,1]){
  line([[.55,side*.52],[.86,side*.52],[.92,side*.60]],tint(c,side<0?'white':'black',.18),.55);
  line([[-.95,side*.95],[-.14,side*.95],[.52,side*.92],[.88,side*.93]],side<0?'#d4dddd9a':'#25303990',.65);
  path(()=>{M(.885,side*.55);T(.951,side*.55);T(.964,side*.86);T(.905,side*.91);},'#b6c3c5','#3a464c',.45);
  line([[.91,side*.65],[.951,side*.65]],'#f0f3e9',.68);line([[.914,side*.84],[.954,side*.80]],'#b87b31',1.1);
  for(const ax of [-s.wheelbase,s.wheelbase]){path(()=>{M(ax-.17,side*.88);Q(ax,side*1.01,ax+.17,side*.88);T(ax+.13,side*.82);Q(ax,side*.93,ax-.13,side*.82);},tint(c,'black',.17),'#253137',.45);}
 }
 path(()=>{M(.946,-.53);T(.965,-.53);T(.965,.53);T(.946,.53);},'#343e43','#bec8c9',.5);
 for(const y of [-.35,-.17,0,.17,.35])line([[.949,y],[.964,y]],'#a0a9aa',.42);
 // Short 2+2 cab. Small rear quarter windows are not doors.
 path(()=>{M(-.114,-.84);T(.35,-.87);Q(.49,-.78,.53,-.64);T(.53,.64);Q(.49,.78,.35,.87);T(-.114,.84);},'#19252b','#19252b',.68);
 path(()=>{M(.34,-.68);T(.493,-.75);Q(.55,0,.493,.75);T(.34,.68);},glass,'#111c21',.65);
 path(()=>{M(-.095,-.67);T(-.114,-.72);T(-.114,.72);T(-.095,.67);},glass,'#122027',.5);
 for(const side of [-1,1]){
  path(()=>{M(-.075,side*.68);T(.34,side*.68);T(.46,side*.84);T(-.075,side*.83);},glass,'#1d292f',.50);
  line([[.10,side*.68],[.095,side*.84]],'#17232a',1.35);
  line([[-.075,side*.72],[.065,side*.72]],'#bac5c76a',.43);
 }
 path(()=>{M(-.095,-.68);T(.34,-.68);T(.34,.68);T(-.095,.68);},metal,'#334148',.55);
 line([[-.074,-.63],[.315,-.63]],'#e0e8e590',.60);
 for(const side of [-1,1])for(const door of doorsFor(s,side)){
  const x=door.front*2,a=door.rear*2;line([[x,side*.85],[x,side*.95],[a,side*.95],[a,side*.85]],'#203038a0',.52);
  line([[a+.025,side*.90],[a+.09,side*.90]],'#b4c0c2',.76);
 }
 // Full-length open cargo box with pressed bed ribs and wheel tubs.
 path(()=>{M(-.967,-.90);T(-.136,-.90);T(-.136,.90);T(-.967,.90);},metal,'#203137',.72);
 path(()=>{M(-.939,-.76);T(-.166,-.76);T(-.166,.76);T(-.939,.76);},bed,'#1c292f',.70);
 for(let y=-.65;y<=.65;y+=.13){line([[-.92,y],[-.185,y]],tint(c,'black',.50),.67);line([[-.92,y-.025],[-.185,y-.025]],tint(c,'white',.12),.46);}
 for(const side of [-1,1]){
  path(()=>{M(-.76,side*.76);T(-.76,side*.51);Q(-.75,side*.46,-.70,side*.46);T(-.44,side*.46);Q(-.40,side*.46,-.40,side*.53);T(-.40,side*.76);},tint(c,'black',.26),'#22343c',.55);
  line([[-.95,side*.86],[-.155,side*.86]],side<0?'#c4d1d49a':'#25323a',.74);
  path(()=>{M(-.97,side*.76);T(-.93,side*.76);T(-.93,side*.97);T(-.97,side*.95);},'#773b39','#242c30',.46);
 }
 line([[-.953,-.74],[-.953,.74]],'#26343a',.75);line([[-.95,-.13],[-.95,.13]],'#b6c1c2',.54);
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(marks.length){bodyContour(g,s,marks);g.strokeStyle='#242d32';g.lineWidth=.48;g.stroke();}g.restore();
 if(!bodyOnly)iaSharedBumperTop(g,{spec:s,color,alive,marks});
}
function iaF250Fascia(g,c,d,front){
 const {L,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const pt=(y,z,depth=0)=>project(...dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]),z);
 const col=c.alive?c.color:'#55595c',low=rocker+.4,high=belt-.25,cut=low+3.5;
 const poly=(pts,fill,stroke='#253139',sw=.43)=>{g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...pt(y,z,k||0)):g.moveTo(...pt(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const chrome=g.createLinearGradient(...pt(0,low),...pt(0,cut));chrome.addColorStop(0,'#617179');chrome.addColorStop(.45,'#adbabd');chrome.addColorStop(.77,'#e0e5e2');chrome.addColorStop(1,'#87969b');
 poly([[-1,cut,.25],[1,cut,.25],[1,high,0],[-1,high,0]],col);
 poly([[-.96,low,1.1],[.96,low,1.1],[1,cut,.25],[-1,cut,.25]],chrome);
 poly([[-.17,low+.5,.9],[.17,low+.5,.9],[.17,low+2.5,.7],[-.17,low+2.5,.7]],'#343e43');
 if(front){const z=high-4.4;
  poly([[-.55,z,.15],[.55,z,.15],[.55,high-.8,.08],[-.55,high-.8,.08]],'#30393c','#b0bcbf',.7);
  for(const y of [-.28,0,.28])poly([[y-.018,z,.13],[y+.018,z,.13],[y+.018,high-.8,.07],[y-.018,high-.8,.07]],'#c0cbcb',null);
  for(const zz of [z+1,z+2.2])poly([[-.53,zz,.10],[.53,zz,.10],[.53,zz+.28,.09],[-.53,zz+.28,.09]],'#a7b2b5',null);
  for(const side of [-1,1]){poly([[side*.57,z,.12],[side*.94,z,.12],[side*.94,high-.8,.08],[side*.57,high-.8,.08]],c.alive&&!c.lightsOff?'#eef1e6':'#adb9bc');poly([[side*.57,z,.12],[side*.94,z,.12],[side*.94,z+1,.10],[side*.57,z+1,.10]],'#b68539');}
 }else{
  poly([[-.79,cut+.55,.17],[.79,cut+.55,.17],[.79,high-.65,.12],[-.79,high-.65,.12]],'#48565c');
  for(const side of [-1,1])poly([[side*.81,cut+.5,.15],[side*.99,cut+.5,.15],[side*.99,high-.55,.09],[side*.81,high-.55,.09]],'#6c3533');
 }
}
function iaF250Lamps(g,c,now,d){
 const {L,B,belt,project}=d,brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0,reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3;
 const at=(x,y)=>project(...dentPoint(x*L,y*B,c.marks||[]),belt);
 const face=(pts,col)=>{g.beginPath();pts.map(([x,y])=>at(x,y)).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=col;g.fill();};
 for(const side of [-1,1]){
  if(c.alive&&!c.lightsOff)face([[.908,side*.56],[.951,side*.56],[.951,side*.78],[.908,side*.78]],'#f0f3e9');
  if(hazard||c.alive&&brake>.05)face([[-.97,side*.80],[-.97,side*.94],[-.934,side*.94],[-.934,side*.80]],hazard?'#ffb65b':'#ff7259');
  if(reverse)face([[-.97,side*.74],[-.97,side*.82],[-.934,side*.82],[-.934,side*.74]],'#e9ebe2');
 }
}
