'use strict';
// WC34: traced from the supplied 4800 × 1760 mm drawing. The original
// game's 96 × 35 shell, 2720 mm wheelbase, wheel pivots and door hit spans stay.
const iaStageaTrace={
 outline:[[-1,-.73],[-.993,-.87],[-.96,-.955],[-.91,-.985],[-.72,-1],[.43,-1],[.73,-.973],[.87,-.925],[.95,-.82],[.99,-.64],[1,-.43],[1,.43],[.99,.64],[.95,.82],[.87,.925],[.73,.973],[.43,1],[-.72,1],[-.91,.985],[-.96,.955],[-.993,.87],[-1,.73]],
 cabin:[-.96,.44],roof:[-.855,.14],roofWidth:.68,glassWidth:.92,mirrors:.29
};
Object.assign(modelShapes.stagea,{outline:iaStageaTrace.outline,cabin:iaStageaTrace.cabin,roof:iaStageaTrace.roof,mirrors:iaStageaTrace.mirrors});
function iaStageaPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c';
 const p=(x,y)=>dentPoint(x*L,y*B,marks);
 const M=(...a)=>g.moveTo(...p(...a)),Q=(x,y,a,b)=>g.quadraticCurveTo(...p(x,y),...p(a,b)),T=(...a)=>g.lineTo(...p(...a));
 const path=(fn,fill,stroke='#23292d',sw=.55)=>{g.beginPath();fn();g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const line=(points,col,w=.45)=>{g.beginPath();points.forEach((a,i)=>i?T(...a):M(...a));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=(x,y,a,b,stops)=>{const t=g.createLinearGradient(...p(x,y),...p(a,b));for(const [v,k] of stops)t.addColorStop(v,k);return t;};
 const paint=grad(0,-1,0,1,[[0,tint(c,'black',.48)],[.065,tint(c,'white',.32)],[.16,tint(c,'white',.16)],[.32,c],[.68,tint(c,'black',.07)],[.87,tint(c,'black',.25)],[.96,tint(c,'black',.42)],[1,tint(c,'black',.57)]]);
 const metal=grad(0,-1,0,1,[[0,tint(c,'black',.12)],[.15,tint(c,'white',.25)],[.41,tint(c,'white',.09)],[.75,c],[1,tint(c,'black',.18)]]);
 const glass=grad(-.96,-.92,.44,.92,[[0,'#59656a'],[.18,'#1a242a'],[.4,'#10171b'],[.63,'#202a30'],[.83,'#303b41'],[1,'#76858c']]);
 const wind=grad(0,-.72,0,.72,[[0,'#647278'],[.17,'#303b43'],[.49,'#152025'],[.85,'#29353a'],[1,'#65747b']]);
 if(shadow){g.save();g.translate(2.6,4.6);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [-L*s.wheelbase,L*s.wheelbase])for(const side of [-1,1]){g.fillStyle='#111519';g.beginPath();g.roundRect(x-8,side<0?-B+1:B-7,16,6,2);g.fill();}
 for(const side of [-1,1]){
  path(()=>{M(.23,side*.91);Q(.20,side*1.07,.26,side*1.17);Q(.32,side*1.20,.36,side*1.07);T(.36,side*.91);},metal,'#23292d',.58);
  line([[.25,side*1.10],[.33,side*1.11]],'#89979d',.65);
 }
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#11171a';g.lineWidth=.85;g.stroke();
 g.save();bodyContour(g,s,marks);g.clip();
 // Flared, almost parallel shoulders and the long square estate roof.
 for(const side of [-1,1]){
  line([[-.91,side*.96],[-.45,side*.974],[.4,side*.96],[.75,side*.925],[.94,side*.77]],side<0?'#ecf0ed9a':'#10181d9a',.65);
  line([[-.91,side*.92],[.45,side*.92],[.77,side*.88]],'#25303995',.65);
 }
 // Hood follows the windscreen's curved lower seal, not a short sedan bonnet.
 path(()=>{M(.44,-.78);Q(.65,-.87,.91,-.70);Q(.96,-.54,.963,0);Q(.96,.54,.91,.70);Q(.65,.87,.44,.78);Q(.36,0,.44,-.78);},metal,'#263039a8',.55);
 for(const side of [-1,1]){
  line([[.47,side*.70],[.73,side*.62],[.89,side*.51]],side<0?'#f3f5eb80':'#232d3359',.58);
  path(()=>{M(.937,side*.51);T(.975,side*.53);Q(.975,side*.71,.935,side*.80);T(.85,side*.89);Q(.825,side*.78,.865,side*.52);},'#88979b','#26343b',.55);
  path(()=>{M(.908,side*.55);T(.950,side*.56);Q(.949,side*.71,.912,side*.80);T(.865,side*.84);T(.865,side*.57);},'#c7d0d0','#657278',.35);
  for(const y of [.60,.69,.78])line([[.876,side*y],[.925,side*y]],'#ecede4',.44);
 }
 path(()=>{M(.975,-.46);Q(1,0,.975,.46);T(.938,.42);Q(.95,0,.938,-.42);},'#1d2226','#333d42',.46);
 // Large wagon greenhouse. The pillars match the supplied side profile.
 path(()=>{M(-.96,-.66);Q(-.92,-.89,-.83,-.91);T(.23,-.91);Q(.401,-.82,.44,-.69);Q(.45,0,.44,.69);Q(.401,.82,.23,.91);T(-.83,.91);Q(-.92,.89,-.96,.66);},'#141b1f','#1c272b',.75);
 path(()=>{M(.14,-.68);T(.40,-.78);Q(.463,0,.40,.78);T(.14,.68);},wind,'#0d161a',.65);
 path(()=>{M(-.855,-.68);T(-.945,-.62);Q(-.966,0,-.945,.62);T(-.855,.68);},glass,'#10171b',.6);
 for(const side of [-1,1]){
  path(()=>{M(-.855,side*.68);T(.14,side*.68);T(.34,side*.85);T(-.80,side*.90);T(-.90,side*.82);},glass,'#192228',.55);
  // Front B-pillar, angled rear door C-pillar, rear D-pillar.
  line([[-.065,side*.69],[-.08,side*.89]],'#12191d',1.05);
  line([[-.34,side*.69],[-.48,side*.90]],'#181e22',1.75);
  line([[-.83,side*.69],[-.88,side*.87]],'#1d2529',1.25);
  line([[-.79,side*.84],[-.51,side*.84]],'#bcc6c96b',.43);
 }
 path(()=>{M(-.855,-.68);T(.14,-.68);T(.14,.68);T(-.855,.68);},metal,'#263039',.6);
 line([[-.82,-.64],[.11,-.64]],'#e3e8e49b',.64);
 line([[-.82,.64],[.11,.64]],'#24323a86',.55);
 // Factory longitudinal roof rails, low profile, mounted on the painted roof.
 for(const side of [-1,1]){
  line([[-.79,side*.62],[.035,side*.62]],'#141e22',1.6);
  line([[-.79,side*.62],[.035,side*.62]],'#6a7578',.59);
  for(const x of [-.79,-.36,.035])line([[x-.023,side*.62],[x+.023,side*.62]],'#303a3e',1.5);
 }
 // Rear hatch seam and wide red lenses, dark when unlit.
 line([[-.973,-.81],[-.973,.81]],'#1b292f',.65);
 for(const side of [-1,1]){
  path(()=>{M(-.988,side*.86);T(-.989,side*.31);T(-.946,side*.31);T(-.934,side*.87);},'#482c2b','#1a2024',.46);
  line([[-.960,side*.35],[-.960,side*.83]],'#985a55',.72);
  line([[-.941,side*.35],[-.941,side*.81]],'#bcc0ba',.35);
 }
 // Door shutlines stay aligned with the actual pre-existing door hit spans.
 for(const side of [-1,1])for(const door of doorsFor(s,side)){
  const x=door.front*2,a=door.rear*2;
  line([[x,side*.86],[x,side*.96],[a,side*.96],[a,side*.86]],'#20282c96',.50);
  line([[a+.035,side*.90],[a+.105,side*.90]],'#10181d',.65);
 }
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();
 if(marks.length){bodyContour(g,s,marks);g.lineWidth=.52;g.strokeStyle='#242a30';g.stroke();}g.restore();if(!bodyOnly)iaSharedBumperTop(g,{spec:s,color,alive,marks});
}
function iaStageaFascia(g,c,d,front){
 const {L,B,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const p=(y,z,depth=0)=>{const [px,py]=dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]);return project(px,py,z);};
 const col=c.alive?c.color:'#55595c',z0=rocker+.35,z1=belt-.35;
 const poly=(pts,fill,stroke='#1c2429',sw=.42)=>{g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...p(y,z,k||0)):g.moveTo(...p(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}};
 const grd=g.createLinearGradient(...p(0,z0,1.5),...p(0,z1));grd.addColorStop(0,tint(col,'black',.46));grd.addColorStop(.3,tint(col,'black',.10));grd.addColorStop(.75,col);grd.addColorStop(1,tint(col,'white',.23));
 const cut=belt-4.2;poly([[-1,cut,.3],[1,cut,.3],[1,z1,0],[-1,z1,0]],grd);poly([[-.98,z0,2],[.98,z0,2],[1,cut,.3],[-1,cut,.3]],grd);
 if(front){
  poly([[-.42,z0+1.4,1],[.42,z0+1.4,1],[.38,z0+4,.5],[-.38,z0+4,.5]],'#161d20');
  poly([[-.48,z1-4,.3],[.48,z1-4,.3],[.48,z1-1,.2],[-.48,z1-1,.2]],'#171d20');
  for(const side of [-1,1]){
   poly([[side*.51,z1-3.7,.2],[side*.94,z1-3.6,.2],[side*.90,z1-1,.1],[side*.51,z1-.9,.1]],c.alive&&!c.lightsOff?'#e0e7e8':'#b1babc','#424f54');
   for(const y of [.63,.79])poly([[side*y,z1-3.1,.16],[side*(y+.09),z1-3.1,.16],[side*(y+.09),z1-1.45,.1],[side*y,z1-1.45,.1]],'#dce2df','#89969a',.23);
   poly([[side*.67,z0+1.7,1],[side*.92,z0+1.7,1],[side*.90,z0+2.8,.8],[side*.67,z0+2.8,.8]],'#9baaaa','#29363b',.36);
  }
 }else{
  for(const side of [-1,1])poly([[side*.30,z1-3.5,.3],[side*.96,z1-3.5,.3],[side*.96,z1-.6,.1],[side*.30,z1-.6,.1]],'#572e2d');
  poly([[-.21,z0+2,.9],[.21,z0+2,.9],[.21,z0+4,.7],[-.21,z0+4,.7]],'#30373b');
 }
}
function iaStageaLamps(g,c,now,d){
 const {L,B,belt,project}=d,brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0;
 const reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3;
 const at=(x,y)=>project(...dentPoint(x*L,y*B,c.marks||[]),belt);
 const face=(pts,color)=>{g.beginPath();pts.map(([x,y])=>at(x,y)).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=color;g.fill();};
 for(const side of [-1,1]){
  if(c.alive&&!c.lightsOff)face([[.875,side*.56],[.946,side*.56],[.92,side*.75],[.875,side*.81]],'#e7ece3');
  if(hazard||c.alive&&brake>.05)face([[-.986,side*.34],[-.986,side*.83],[-.949,side*.83],[-.949,side*.34]],hazard?'#f0a148':brake>.5?'#ff8b71':'#d44b3d');
  if(reverse)face([[-.979,side*.14],[-.979,side*.28],[-.944,side*.28],[-.944,side*.14]],'#e2e5cc');
 }
}
