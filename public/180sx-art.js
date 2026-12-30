'use strict';
// Original procedural URAS-inspired 180SX artwork, traced from the supplied
// orthographic reference; normalized coordinates: +X nose, -Y left.
const ia180sxTrace={
 outline:[[-1,-.70],[-.986,-.84],[-.95,-.91],[-.85,-.965],[-.65,-.99],[-.35,-1],[.34,-1],[.62,-.985],[.79,-.94],[.91,-.84],[.975,-.70],[1,-.51],[1,.51],[.975,.70],[.91,.84],[.79,.94],[.62,.985],[.34,1],[-.35,1],[-.65,.99],[-.85,.965],[-.95,.91],[-.986,.84],[-1,.70]],
 cabin:[-.79,.36],roof:[-.37,.045], roofWidth:.60,glassWidth:.86,
 // Door hit/hinge locations intentionally retained from 8.1.22.1.
 door:[.105,-.125],head:[.964,.62],tail:[-.968,.72]
};
Object.assign(modelShapes['180sx'],{outline:ia180sxTrace.outline,cabin:ia180sxTrace.cabin,roof:ia180sxTrace.roof,mirrors:.23});
function ia180sxPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c';
 const p=(x,y)=>[x*L,y*B];
 const M=(...a)=>g.moveTo(...p(...a)),Q=(x,y,a,b)=>g.quadraticCurveTo(...p(x,y),...p(a,b)),T=(...a)=>g.lineTo(...p(...a));
 const path=(fn,fill,stroke='#23292d',sw=.55)=>{g.beginPath();fn();g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const line=(points,col,w=.45)=>{g.beginPath();points.forEach((a,i)=>i?T(...a):M(...a));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=(x,y,a,b,stops)=>{const t=g.createLinearGradient(...p(x,y),...p(a,b));for(const [v,k] of stops)t.addColorStop(v,k);return t;};
 const paint=grad(0,-1,0,1,[[0,tint(c,'black',.48)],[.065,tint(c,'white',.32)],[.16,tint(c,'white',.16)],[.32,c],[.68,tint(c,'black',.07)],[.87,tint(c,'black',.25)],[.96,tint(c,'black',.42)],[1,tint(c,'black',.57)]]);
 const metal=grad(0,-1,0,1,[[0,tint(c,'black',.12)],[.15,tint(c,'white',.25)],[.41,tint(c,'white',.09)],[.75,c],[1,tint(c,'black',.18)]]);
 const glass=grad(-.85,-.85,.38,.85,[[0,'#59656a'],[.18,'#1a242a'],[.40,'#10171b'],[.63,'#202a30'],[.83,'#303b41'],[1,'#76858c']]);
 const rearGlass=grad(0,-.75,0,.75,[[0,'#343d43'],[.16,'#1b2329'],[.55,'#11191e'],[.86,'#202a30'],[1,'#4c5b61']]);
 if(shadow){g.save();g.translate(2.6,4.6);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly){for(let x of [-L*s.wheelbase,L*s.wheelbase])for(let side of [-1,1]){g.fillStyle='#111519';g.beginPath();g.roundRect(x-8,side<0?-B+1:B-7,16,6,2);g.fill();}}
 // Mirrors are independent from the dented main silhouette.
 for(const side of [-1,1]){
  path(()=>{M(.17,side*.91);Q(.10,side*1.07,.16,side*1.17);Q(.23,side*1.20,.29,side*1.07);T(.29,side*.91);},metal,'#23292d',.58);
  line([[.17,side*1.10],[.245,side*1.11]],'#89979d',.65);
 }
 bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#11171a';g.lineWidth=.85;g.stroke();
 g.save();bodyContour(g,s,marks);g.clip();
 // Flared shoulders, bodykit skirts and sculpted bumpers.
 for(const side of [-1,1]){
  path(()=>{M(-.96,side*.78);Q(-.65,side*.99,-.35,side*.94);T(.40,side*.94);Q(.74,side*.95,.91,side*.75);T(.77,side*.68);Q(.45,side*.79,-.37,side*.83);Q(-.74,side*.83,-.96,side*.78);},tint(c,'white',.11),null);
  line([[-.93,side*.83],[-.72,side*.93],[-.24,side*.95],[.36,side*.95],[.72,side*.91],[.92,side*.76]],'#17202799',.55);
  line([[-.85,side*.897],[-.43,side*.971],[.38,side*.96],[.68,side*.915]],side<0?'#f3f4f49a':'#10181d9a',.65);
 }
 // Bonnet, inset pop-up headlamp lids (closed, entirely body colour).
 path(()=>{M(.36,-.70);Q(.56,-.77,.77,-.73);Q(.90,-.64,.935,-.49);T(.935,.49);Q(.90,.64,.77,.73);Q(.56,.77,.36,.70);Q(.31,0,.36,-.70);},metal,'#253039ad',.56);
 for(const side of [-1,1]){
  path(()=>{M(.735,side*.36);T(.916,side*.36);Q(.935,side*.52,.897,side*.66);T(.747,side*.73);Q(.72,side*.52,.735,side*.36);},metal,'#31383e',.56);
  line([[.748,side*.39],[.90,side*.39]],'#c9ced085',.38);
  line([[.39,side*.53],[.69,side*.45]],side<0?'#f3f6f58b':'#242c335e',.55);
 }
 path(()=>{M(.91,-.76);Q(.99,-.53,.994,0);Q(.99,.53,.91,.76);T(.94,.70);Q(.98,0,.94,-.70);},tint(c,'black',.26),null);
 for(const side of [-1,1])line([[.927,side*.73],[.958,side*.64]],'#85604b',.62);
 // Hatch and wing. Both remain on the native belt plane like the base car's trunk.
 path(()=>{M(-.95,-.72);Q(-.86,-.83,-.77,-.78);T(-.74,.78);Q(-.87,.83,-.95,.72);},metal,'#263039',.5);
 // Single fastback greenhouse: four separately defined panes and body-colour roof.
 path(()=>{M(-.79,-.57);Q(-.75,-.81,-.49,-.85);T(.17,-.86);Q(.34,-.82,.36,-.63);Q(.40,0,.36,.63);Q(.34,.82,.17,.86);T(-.49,.85);Q(-.75,.81,-.79,.57);Q(-.83,0,-.79,-.57);},'#141a1d','#13191e',.8);
 path(()=>{M(.045,-.60);Q(.22,-.62,.345,-.65);Q(.394,0,.345,.65);Q(.22,.62,.045,.60);},glass,'#0b1216',.64);
 path(()=>{M(-.37,-.60);Q(-.63,-.64,-.75,-.53);Q(-.81,0,-.75,.53);Q(-.63,.64,-.37,.60);},rearGlass,'#11181b',.65);
 for(const side of [-1,1]){
  path(()=>{M(-.37,side*.60);T(.045,side*.60);T(.30,side*.76);Q(.15,side*.84,-.15,side*.83);T(-.69,side*.72);Q(-.53,side*.64,-.37,side*.60);},glass,'#20282c',.5);
  line([[-.25,side*.61],[-.29,side*.82]],'#111619',1.05);
  line([[-.65,side*.71],[-.44,side*.66],[-.37,side*.62]],'#c0c8cb63',.47);
 }
 path(()=>{M(-.37,-.60);Q(-.18,-.65,.045,-.60);T(.045,.60);Q(-.18,.65,-.37,.60);},metal,'#252d31',.6);
 line([[-.35,-.56],[.02,-.56]],'#e4e8e8a2',.65);
 line([[-.35,.56],[.02,.56]],'#28323a82',.55);
 // Reflected strip and subtle rear demister, not pre-baked damage.
 line([[.095,-.56],[.25,-.57],[.31,-.45]],'#a7b8bf66',.7);
 for(let x=-.68;x<-.40;x+=.065)line([[x,-.49],[x,.49]],'#b5bdbd1b',.30);
 // Factory-style dark tail lenses. Illumination is handled dynamically.
 path(()=>{M(-.982,-.77);Q(-.952,-.88,-.912,-.82);T(-.912,-.44);T(-.978,-.44);},'#42292a','#1a1b1e',.42);
 path(()=>{M(-.982,.77);Q(-.952,.88,-.912,.82);T(-.912,.44);T(-.978,.44);},'#42292a','#1a1b1e',.42);
 for(const side of [-1,1])line([[-.94,side*.48],[-.94,side*.78]],'#845052',.65);
 path(()=>{M(-.98,-.42);T(-.925,-.42);T(-.925,.42);T(-.98,.42);},'#20272b','#151b1d',.4);
 // Low rear spoiler, like reference. Its top remains paintable.
 path(()=>{M(-.90,-.79);Q(-.945,0,-.90,.79);T(-.83,.75);Q(-.865,0,-.83,-.75);},metal,'#30383e',.55);
 line([[-.865,-.72],[-.895,0],[-.865,.72]],'#dce0e0a0',.5);
 // Doors follow the original damage hitboxes exactly, not arbitrary artwork seams.
 for(const side of [-1,1]){
  const x=ia180sxTrace.door[0]*2,a=ia180sxTrace.door[1]*2;
  line([[x,side*.83],[x,side*.94],[a,side*.94],[a,side*.83]],'#20282c96',.50);
  line([[a+.045,side*.88],[a+.13,side*.88]],'#10181d',.65);
 }
 // The active impact texture and glass crack generator run last, clipped
 // to the original dentPoint-deformed contour, never covered by the new paint.
 drawDamage(g,marks);drawGlassCracks(g,s,marks);
 g.restore();if(marks.length){bodyContour(g,s,marks);g.lineWidth=.52;g.strokeStyle='#242a30';g.stroke();}
}
// Model-specific visible fascia, projected on the same sprung geometry as
// the original endFace. A front beam is still emitted by sv32Emitters but
// the concealed pop-up lamp never draws a floating white dot.
function ia180sxFascia(g,c,d,front){
 const {L,B,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const p=(y,z,depth=0)=>{const [px,py]=dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]);return project(px,py,z);};
 const col=c.alive?c.color:'#55595c';
 const poly=(pts,fill,stroke='#1c2429',sw=.42)=>{g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...p(y,z,k||0)):g.moveTo(...p(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const z0=rocker+.35,z1=belt-.35;
 const grd=g.createLinearGradient(...p(0,z0,1.5),...p(0,z1));grd.addColorStop(0,tint(col,'black',.51));grd.addColorStop(.3,tint(col,'black',.12));grd.addColorStop(.75,col);grd.addColorStop(1,tint(col,'white',.22));
 poly([[-.98,z0,2],[.98,z0,2],[1,z1,0],[-1,z1,0]],grd);
 if(front){
  // URAS-style wide central opening flanked by two smaller inlets.
  poly([[-.54,z0+1.2,1.1],[.54,z0+1.2,1.1],[.42,z0+4.2,.75],[-.42,z0+4.2,.75]],'#101517');
  for(const side of [-1,1]){
   poly([[side*.67,z0+1.2,1.1],[side*.92,z0+1.2,1.2],[side*.82,z0+4,.7],[side*.59,z0+4,.7]],'#11171a');
   poly([[side*.68,z1-2,.25],[side*.85,z1-2,.25],[side*.85,z1-1,.25],[side*.68,z1-1,.25]],'#644337',null);
  }
 }else{
  poly([[-.94,z1-4,.3],[.94,z1-4,.3],[.94,z1-.9,.1],[-.94,z1-.9,.1]],'#1d2225');
  for(const side of [-1,1])poly([[side*.47,z1-3.8,.25],[side*.91,z1-3.8,.25],[side*.91,z1-1,.1],[side*.47,z1-1,.1]],'#472d2c','#242125');
  poly([[-.20,z0+2,.9],[.20,z0+2,.9],[.20,z0+4,.7],[-.20,z0+4,.7]],'#282e31','#101719',.4);
  poly([[-.86,z0+.35,1.6],[-.57,z0+.35,1.6],[-.57,z0+1.6,1.3],[-.86,z0+1.6,1.3]],'#151b1e','#5d6366',.5);
 }
}
function ia180sxBrakeLamps(g,c,now,d){
 const {L,B,belt,project}=d,brake=clamp(c.brakeLights||0,0,1);
 const hazard=!c.alive&&Math.floor(now/450)%2===0;
 const reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3;
 if(!hazard&&(!c.alive||brake<=.05)&&!reverse)return;
 // No overlay dot; narrow lens-shaped emissive strips match the painted
 // rear clusters and deform with the same local marks.
 for(const side of [-1,1]){
  const at=(x,y,z=belt)=>{const p=dentPoint(x*L,y*B,c.marks||[]);return project(...p,z);};
  const points=[at(-.976,side*.47),at(-.976,side*.78),at(-.918,side*.78),at(-.918,side*.47)];
  if(hazard||brake>.05){g.save();g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
  const a=at(-.97,side*.64),b=at(-.916,side*.64),grad=g.createLinearGradient(...a,...b);
  grad.addColorStop(0,hazard?'#f59a36':'#ff4a35');grad.addColorStop(.47,hazard?'#ffd068':'#ff9a70');grad.addColorStop(1,hazard?'#ac5428':'#921c20');
  g.globalAlpha=hazard?.9:.55+.45*brake;g.fillStyle=grad;g.fillRect(-L*1.4,-B*3,L*2.8,B*6);g.restore();}
  if(hazard){const pts=[at(.927,side*.73),at(.958,side*.64),at(.97,side*.64),at(.939,side*.73)];g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle='#ffaa43';g.fill();}
  if(reverse){const pts=[at(-.975,side*.22),at(-.975,side*.39),at(-.936,side*.39),at(-.936,side*.22)];g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle='#e2e5cc';g.fill();}
 }
}
