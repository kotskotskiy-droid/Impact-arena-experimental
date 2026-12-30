'use strict';
// Original painted Nissan D21 King Cab orthographic shell, based on the supplied
// 4-view drawing: square red bonnet, broad B pillar, fixed rear quarter panes,
// open cargo bed and dark bumpers. Existing save key "granada" is retained.
const iaD21Trace={
 outline:[[-1,-.91],[-.985,-.99],[-.22,-1],[-.195,-.96],[.48,-.95],[.60,-.99],[.86,-.98],[.96,-.90],[1,-.76],[1,.76],[.96,.90],[.86,.98],[.60,.99],[.48,.95],[-.195,.96],[-.22,1],[-.985,.99],[-1,.91]],
 cabin:[-.197,.52],roof:[-.177,.275],mirrors:.43,trunk:-.215,beltHeight:15.9,roofHeight:29.5,belt:true
};
modelShapes.d21=iaD21Trace;
function iaD21Paint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c',pt=(x,y)=>dentPoint(x*L,y*B,marks);
 const M=(x,y)=>g.moveTo(...pt(x,y)),T=(x,y)=>g.lineTo(...pt(x,y)),Q=(x,y,a,b)=>g.quadraticCurveTo(...pt(x,y),...pt(a,b));
 const path=(fn,fill,stroke='#202a30',sw=.52)=>{g.beginPath();fn();g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const line=(points,col,w=.45)=>{g.beginPath();points.forEach((p,i)=>i?T(...p):M(...p));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=(stops)=>{const gr=g.createLinearGradient(0,-B,0,B);for(const [v,k] of stops)gr.addColorStop(v,k);return gr;};
 const paint=grad([[0,tint(c,'black',.36)],[.09,tint(c,'white',.27)],[.22,tint(c,'white',.12)],[.52,c],[.83,tint(c,'black',.12)],[.96,tint(c,'black',.38)],[1,tint(c,'black',.50)]]);
 const glass=grad([[0,'#73838c'],[.22,'#36454e'],[.47,'#17232a'],[.78,'#26353c'],[1,'#6b7c85']]);
 const box=grad([[0,tint(c,'black',.60)],[.17,tint(c,'black',.39)],[.42,tint(c,'black',.27)],[.75,tint(c,'black',.35)],[1,tint(c,'black',.63)]]);
 if(shadow){g.save();g.translate(2.6,4.6);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const ax of [-L*s.wheelbase,L*s.wheelbase])for(const side of [-1,1]){g.fillStyle='#111519';g.beginPath();g.roundRect(ax-9.5,side<0?-B+1:B-8,19,7,2);g.fill();}
 for(const side of [-1,1]){
  path(()=>{M(.38,side*.92);T(.385,side*1.13);Q(.42,side*1.20,.46,side*1.13);T(.47,side*.92);},'#444e52','#172127',.58);
  line([[.40,side*1.10],[.45,side*1.10]],'#a0aeb4',.53);
 }
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#15212a';g.lineWidth=.76;g.stroke();
 g.save();bodyContour(g,s,marks);g.clip();
 // Clean, flat rectangular hood and slim inset rectangular lamps. The bonnet
 // seam follows the curve of the nose; no decorative strips across the wings.
 path(()=>{M(.52,-.79);T(.87,-.81);Q(.94,-.79,.95,-.66);T(.95,.66);Q(.94,.79,.87,.81);T(.52,.79);Q(.50,0,.52,-.79);},paint,'#472a2b',.49);
 for(const side of [-1,1]){
  path(()=>{M(.931,side*.56);T(.961,side*.56);T(.961,side*.86);T(.937,side*.88);},'#bbc6c6','#344046',.41);
  line([[.937,side*.61],[.937,side*.79]],'#edf1ed',.51);
  // Charcoal wheel-arch edging, not body-side decals.
  for(const ax of [-s.wheelbase,s.wheelbase]){
   path(()=>{M(ax-.185,side*.93);Q(ax,side*1.055,ax+.185,side*.93);T(ax+.153,side*.87);Q(ax,side*.98,ax-.153,side*.87);},'#3c4549','#222b30',.29);
  }
 }
 path(()=>{M(.944,-.54);T(.962,-.54);T(.962,.54);T(.944,.54);},'#303a3e','#434d51',.45);
 // Full upright King Cab body, trapezoidal windscreen and separate fixed
 // quarter windows behind each large front door.
 path(()=>{M(-.197,-.84);T(.275,-.87);Q(.43,-.83,.52,-.70);T(.52,.70);Q(.43,.83,.275,.87);T(-.197,.84);},paint,'#283239',.64);
 path(()=>{M(.275,-.68);T(.509,-.76);Q(.522,0,.509,.76);T(.275,.68);},glass,'#142027',.65);
 path(()=>{M(-.177,-.69);T(-.195,-.73);T(-.195,.73);T(-.177,.69);},glass,'#172229',.55);
 for(const side of [-1,1]){
  path(()=>{M(.016,side*.69);T(.275,side*.69);T(.456,side*.84);T(.016,side*.84);},glass,'#263139',.48);
  path(()=>{M(-.157,side*.69);T(-.050,side*.69);T(-.050,side*.84);T(-.157,side*.84);},glass,'#263139',.48);
  line([[.017,side*.88],[.024,side*.95]],'#33383b',.66);
 }
 path(()=>{M(-.177,-.69);T(.275,-.69);T(.275,.69);T(-.177,.69);},paint,'#27343a',.53);
 line([[-.157,-.65],[.25,-.65]],tint(c,'white',.28),.44);
 for(const side of [-1,1])for(const door of doorsFor(s,side)){
  const x=door.front*2,a=door.rear*2;line([[x,side*.86],[x,side*.94],[a,side*.94],[a,side*.85]],'#24323a8c',.45);
  line([[a+.027,side*.90],[a+.10,side*.90]],'#747f82',.73);
 }
 // Long bed with raised painted rails and original stamped floor/rib shading.
 path(()=>{M(-.963,-.89);T(-.217,-.89);T(-.217,.89);T(-.963,.89);},paint,'#233137',.66);
 path(()=>{M(-.938,-.75);T(-.244,-.75);T(-.244,.75);T(-.938,.75);},box,'#283339',.59);
 for(let y=-.63;y<=.63;y+=.14){line([[-.919,y],[-.265,y]],tint(c,'black',.43),.60);line([[-.919,y-.028],[-.265,y-.028]],tint(c,'white',.09),.38);}
 for(const side of [-1,1]){
  path(()=>{M(-.76,side*.75);T(-.76,side*.55);Q(-.75,side*.47,-.68,side*.47);T(-.46,side*.47);Q(-.385,side*.47,-.385,side*.55);T(-.385,side*.75);},tint(c,'black',.25),'#283137',.46);
  line([[-.945,side*.85],[-.227,side*.85]],tint(c,side<0?'white':'black',.29),.57);
  path(()=>{M(-.965,side*.77);T(-.929,side*.77);T(-.929,side*.97);T(-.965,side*.95);},'#783a37','#282d30',.43);
  line([[-.955,side*.87],[-.935,side*.87]],'#a97432',.48);
 }
 line([[-.947,-.74],[-.947,.74]],'#252f34',.65);line([[-.945,-.14],[-.945,.14]],'#9ca7ab',.54);
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(marks.length){bodyContour(g,s,marks);g.strokeStyle='#263138';g.lineWidth=.48;g.stroke();}g.restore();
 if(!bodyOnly)iaSharedBumperTop(g,{spec:s,color,alive,marks});
}
function iaD21Fascia(g,c,d,front){
 const {L,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const pt=(y,z,dep=0)=>project(...dentPoint(x-sign*dep,y*widthAt(x-sign*dep),c.marks||[]),z);
 const col=c.alive?c.color:'#55595c',high=belt-.2,cut=high-3.6,low=Math.max(rocker+.4,cut-3.4);
 const poly=(pts,fill,stroke='#243036',sw=.42)=>{g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...pt(y,z,k||0)):g.moveTo(...pt(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const bumper=g.createLinearGradient(...pt(0,low),...pt(0,cut));bumper.addColorStop(0,'#293337');bumper.addColorStop(.52,'#586165');bumper.addColorStop(1,'#737c7d');
 poly([[-.99,cut,.23],[.99,cut,.23],[1,high,0],[-1,high,0]],col);
 poly([[-.95,low,1.1],[.95,low,1.1],[1,cut,.23],[-1,cut,.23]],bumper);
 if(front){
  const bottom=cut+.18,top=high-.38;
  for(const [a,b] of [[-.53,-.22],[-.18,.18],[.22,.53]])poly([[a,bottom+.22,.12],[b,bottom+.22,.12],[b-.02,top,.10],[a+.02,top,.10]],'#1a2327','#788183',.45);
  for(const side of [-1,1]){
   poly([[side*.58,bottom,.18],[side*.89,bottom,.18],[side*.89,top,.10],[side*.58,top,.10]],c.alive&&!c.lightsOff?'#edf1e8':'#b5c1c4','#56636a',.45);
   poly([[side*.91,bottom,.15],[side*.98,bottom,.15],[side*.98,top,.08],[side*.91,top,.08]],'#ccd4d2');
   poly([[side*.55,low+.9,.7],[side*.83,low+.9,.7],[side*.83,low+1.75,.55],[side*.55,low+1.75,.55]],'#c1943e');
  }
 }else{
  poly([[-.79,cut+.12,.15],[.79,cut+.12,.15],[.79,high-.5,.08],[-.79,high-.5,.08]],col);
  poly([[-.18,cut+.2,.12],[.18,cut+.2,.12],[.18,cut+1.45,.10],[-.18,cut+1.45,.10]],'#354044');
  for(const side of [-1,1]){poly([[side*.82,cut+.10,.15],[side*.99,cut+.10,.15],[side*.99,high-.4,.10],[side*.82,high-.4,.10]],'#863e3a');poly([[side*.82,high-1.1,.10],[side*.99,high-1.1,.10],[side*.99,high-.4,.10],[side*.82,high-.4,.10]],'#b98a3b');}
 }
}
function iaD21Lamps(g,c,now,d){
 const {L,B,belt,project}=d,brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0,reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3;
 const at=(x,y)=>project(...dentPoint(x*L,y*B,c.marks||[]),belt);
 const face=(pts,col)=>{g.beginPath();pts.map(([x,y])=>at(x,y)).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=col;g.fill();};
 for(const side of [-1,1]){
  if(c.alive&&!c.lightsOff)face([[.94,side*.58],[.961,side*.58],[.961,side*.84],[.94,side*.84]],'#e9efe7');
  if(hazard||c.alive&&brake>.05)face([[-.964,side*.79],[-.964,side*.94],[-.932,side*.94],[-.932,side*.79]],hazard?'#ffb45b':'#ff765f');
  if(reverse)face([[-.964,side*.73],[-.964,side*.79],[-.932,side*.79],[-.932,side*.73]],'#ecefe4');
 }
}
