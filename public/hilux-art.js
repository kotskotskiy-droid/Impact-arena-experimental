'use strict';
// Toyota Hilux N100-era cab as in the supplied four-door blueprint.
// 95 × 34 game units and original AWD, wheelbase, suspension and mass retained.
const iaHiluxTrace={outline:[[-1,-.88],[-.985,-.96],[-.91,-.99],[-.45,-1],[-.38,-.96],[.34,-.95],[.52,-.99],[.81,-.98],[.96,-.88],[1,-.74],[1,.74],[.96,.88],[.81,.98],[.52,.99],[.34,.95],[-.38,.96],[-.45,1],[-.91,.99],[-.985,.96],[-1,.88]],cabin:[-.35,.54],roof:[-.32,.27],mirrors:.38};
Object.assign(modelShapes.hilux,iaHiluxTrace);
function iaHiluxPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c';
 const p=(x,y)=>dentPoint(x*L,y*B,marks),M=(...a)=>g.moveTo(...p(...a)),Q=(x,y,a,b)=>g.quadraticCurveTo(...p(x,y),...p(a,b)),T=(...a)=>g.lineTo(...p(...a));
 const path=(fn,fill,stroke='#23292d',sw=.55)=>{g.beginPath();fn();g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const line=(points,col,w=.45)=>{g.beginPath();points.forEach((a,i)=>i?T(...a):M(...a));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=(x,y,a,b,stops)=>{const t=g.createLinearGradient(...p(x,y),...p(a,b));for(const [v,k] of stops)t.addColorStop(v,k);return t;};
 const paint=grad(0,-1,0,1,[[0,tint(c,'black',.48)],[.065,tint(c,'white',.32)],[.16,tint(c,'white',.16)],[.32,c],[.68,tint(c,'black',.07)],[.87,tint(c,'black',.25)],[.96,tint(c,'black',.42)],[1,tint(c,'black',.57)]]);
 const metal=grad(0,-1,0,1,[[0,tint(c,'black',.12)],[.15,tint(c,'white',.25)],[.41,tint(c,'white',.09)],[.75,c],[1,tint(c,'black',.18)]]);
 const glass=grad(-.38,-.86,.54,.86,[[0,'#59656a'],[.18,'#1a242a'],[.4,'#10171b'],[.63,'#202a30'],[.83,'#303b41'],[1,'#76858c']]);
 const bed=grad(0,-.8,0,.8,[[0,'#182126'],[.12,'#41494b'],[.40,'#51595c'],[.75,'#343c40'],[1,'#1c2529']]);
 if(shadow){g.save();g.translate(2.6,4.6);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [-L*s.wheelbase,L*s.wheelbase])for(const side of [-1,1]){g.fillStyle='#111519';g.beginPath();g.roundRect(x-9.5,side<0?-B+1:B-8,19,7,2);g.fill();}
 // Mirrors and squared, separate wheel flares.
 for(const side of [-1,1]){
  path(()=>{M(.33,side*.92);T(.32,side*1.16);Q(.37,side*1.20,.43,side*1.12);T(.43,side*.94);},metal,'#23292d',.6);
  line([[.34,side*1.10],[.409,side*1.1]],'#89979d',.65);
 }
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#11171a';g.lineWidth=.85;g.stroke();
 g.save();bodyContour(g,s,marks);g.clip();
 for(const side of [-1,1]){
  for(const ax of [-s.wheelbase,s.wheelbase]){path(()=>{M(ax-.19,side*.83);Q(ax-.15,side*.98,ax,side*.99);Q(ax+.15,side*.98,ax+.19,side*.83);T(ax+.14,side*.79);Q(ax,side*.92,ax-.14,side*.79);},tint(c,'black',.12),'#243139',.52);}
  line([[-.94,side*.95],[-.43,side*.95],[.34,side*.92],[.78,side*.95]],side<0?'#d6dedf9a':'#17222895',.65);
 }
 // Long hood with the characteristic pressed ridges and rectangular headlamps.
 path(()=>{M(.54,-.77);Q(.70,-.85,.916,-.71);T(.916,.71);Q(.70,.85,.54,.77);Q(.50,0,.54,-.77);},metal,'#273137',.58);
 for(const side of [-1,1]){
  line([[.58,side*.46],[.74,side*.48],[.87,side*.61]],tint(c,side<0?'white':'black',.12),.34);
  path(()=>{M(.91,side*.41);T(.945,side*.42);T(.949,side*.82);T(.894,side*.86);},'#adb5b8','#33424a',.55);
  for(let k=0;k<3;k++)line([[.907+k*.012,side*.46],[.907+k*.012,side*.78]],'#dde5e4',.32);
  line([[.935,side*.84],[.89,side*.92]],'#9d704e',.55);
 }
 path(()=>{M(.91,-.39);T(.95,-.39);T(.95,.39);T(.91,.39);},'#202a2e','#829096',.5);
 for(let y=-.32;y<=.32;y+=.11)line([[.918,y],[.94,y]],'#7e898d',.45);
 // Four-door cab, front and rear glazing with B-pillar and factory sunroof.
 path(()=>{M(-.35,-.81);T(.35,-.85);Q(.53,-.77,.54,-.58);T(.54,.58);Q(.53,.77,.35,.85);T(-.35,.81);},'#17232a','#142027',.65);
 path(()=>{M(.27,-.66);T(.50,-.72);Q(.56,0,.50,.72);T(.27,.66);},glass,'#111b21',.68);
 path(()=>{M(-.32,-.66);T(-.345,-.71);T(-.345,.71);T(-.32,.66);},glass,'#111b20',.55);
 for(const side of [-1,1]){
  path(()=>{M(-.32,side*.66);T(.27,side*.66);T(.46,side*.82);T(-.32,side*.84);},glass,'#202b31',.55);
  line([[.036,side*.67],[.032,side*.84]],'#111a1f',1.12);
  line([[-.30,side*.68],[-.30,side*.82]],'#222c32',.8);
 }
 path(()=>{M(-.32,-.66);T(.27,-.66);T(.27,.66);T(-.32,.66);},metal,'#2c373b',.60);
 path(()=>{M(.08,-.48);Q(.17,-.48,.17,-.35);T(.17,.35);Q(.17,.48,.08,.48);T(-.05,.48);Q(-.10,.48,-.10,.35);T(-.10,-.35);Q(-.10,-.48,-.05,-.48);},'#39484e','#1b272e',.56);
 line([[-.30,-.62],[.25,-.62]],'#e1e4e5a0',.6);
 // Separate open cargo bed: dark ribs, rear wheel tubs, side rails, tailgate.
 path(()=>{M(-.94,-.86);T(-.39,-.86);T(-.39,.86);T(-.94,.86);},metal,'#1d2a30',.7);
 path(()=>{M(-.91,-.73);T(-.43,-.73);T(-.43,.73);T(-.91,.73);},bed,'#162228',.75);
 for(let y=-.62;y<=.62;y+=.13){line([[-.89,y],[-.45,y]],'#121c20',.72);line([[-.89,y-.028],[-.45,y-.028]],'#85919666',.5);}
 for(const side of [-1,1]){
  path(()=>{M(-.78,side*.72);Q(-.75,side*.44,-.61,side*.44);Q(-.48,side*.44,-.46,side*.72);},'#465256','#152229',.55);
  line([[-.93,side*.84],[-.40,side*.84]],side<0?'#d6dce09a':'#1e2b31',.85);
  path(()=>{M(-.965,side*.76);T(-.93,side*.78);T(-.93,side*.94);T(-.965,side*.91);},'#542c2a','#26272b',.45);
 }
 line([[-.94,-.72],[-.94,.72]],'#141c20',.85);
 line([[-.946,-.14],[-.946,.14]],'#9da9aa',.55);
 for(const side of [-1,1])for(const door of doorsFor(s,side)){
  const x=door.front*2,a=door.rear*2;line([[x,side*.84],[x,side*.94],[a,side*.94],[a,side*.84]],'#253137a0',.55);
  line([[a+.03,side*.88],[a+.11,side*.88]],'#141c21',.65);
 }
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(marks.length){bodyContour(g,s,marks);g.strokeStyle='#242a30';g.lineWidth=.52;g.stroke();}g.restore();
 if(!bodyOnly)iaSharedBumperTop(g,{spec:s,color,alive,marks});
}
function iaHiluxFascia(g,c,d,front){
 const {L,B,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const p=(y,z,depth=0)=>project(...dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]),z);
 const col=c.alive?c.color:'#55595c',z0=rocker+.25,z1=belt-.35,cut=belt-4.5;
 const poly=(pts,fill,stroke='#1c2429',sw=.42)=>{g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...p(y,z,k||0)):g.moveTo(...p(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}};
 poly([[-.98,cut,.3],[.98,cut,.3],[1,z1,0],[-1,z1,0]],col);
 poly([[-.94,z0,1.8],[.94,z0,1.8],[1,cut,.3],[-1,cut,.3]],'#424e54');
 if(front){poly([[-.48,z1-3.5,.2],[.48,z1-3.5,.2],[.48,z1-.9,.15],[-.48,z1-.9,.15]],'#112027','#9fa7a7',.6);
  for(const side of [-1,1])poly([[side*.52,z1-3.5,.2],[side*.94,z1-3.5,.2],[side*.94,z1-.9,.15],[side*.52,z1-.9,.15]],c.alive&&!c.lightsOff?'#e1e8de':'#b1bcbf','#46555b');
  poly([[-.48,z0+1,.8],[.48,z0+1,.8],[.48,z0+3.4,.8],[-.48,z0+3.4,.8]],'#1a252b');
 }else{poly([[-.77,cut+.3,.4],[.77,cut+.3,.4],[.77,z1-.4,.2],[-.77,z1-.4,.2]],tint(col,'black',.07));
  for(const side of [-1,1])poly([[side*.80,z0+1.8,.4],[side*.99,z0+1.8,.4],[side*.99,z1-.8,.1],[side*.80,z1-.8,.1]],'#542c2a');
  poly([[-.19,z0+.5,.7],[.19,z0+.5,.7],[.19,z0+2.4,.7],[-.19,z0+2.4,.7]],'#202a30');
 }
}
function iaHiluxLamps(g,c,now,d){
 const {L,B,belt,project}=d,brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0,reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3;
 const at=(x,y)=>project(...dentPoint(x*L,y*B,c.marks||[]),belt);
 const face=(pts,col)=>{g.beginPath();pts.map(([x,y])=>at(x,y)).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=col;g.fill();};
 for(const side of [-1,1]){
  if(c.alive&&!c.lightsOff)face([[.922,side*.45],[.945,side*.45],[.945,side*.78],[.922,side*.78]],'#e8eeec');
  if(hazard||c.alive&&brake>.05)face([[-.965,side*.78],[-.965,side*.91],[-.934,side*.91],[-.934,side*.78]],hazard?'#ffab49':'#ff7155');
  if(reverse)face([[-.965,side*.66],[-.965,side*.75],[-.934,side*.75],[-.934,side*.66]],'#e6e8d9');
 }
}
