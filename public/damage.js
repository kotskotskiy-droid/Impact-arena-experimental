'use strict';
// Paint chips, gouges and folded metal are generated once per impact and retained
// in vehicle-local coordinates. They rotate and travel with the damaged vehicle.
const dmgClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function seededRandom(seed){
 let v=seed>>>0;
 return () => {v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296;};
}
function damageTexture(mark){
 const image=document.createElement('canvas');image.width=144;image.height=108;
 const g=image.getContext('2d'),r=seededRandom(mark.seed),s=dmgClamp(mark.severity,.08,1);
 const cx=72,cy=54,local=!!mark.zone;
 const ellipse=(x,y,rx,ry,a,color)=>{g.beginPath();g.ellipse(x,y,rx,ry,a,0,Math.PI*2);g.fillStyle=color;g.fill();};
 const polygon=(points,fill,stroke,width=1)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}};
 const stroke=(points,color,width)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.stroke();};
 if(local){
  // A shallow, irregular dimple, not the old high-contrast rectangular patch.
  const paint=mark.paint||'#46555c',face=mark.face,angle=(r()-.5)*.7;
  g.save();g.translate(cx,cy);g.rotate(angle);g.scale(1,.64);
  const grad=g.createRadialGradient(3,3,1,0,0,48);grad.addColorStop(0,'rgba(6,14,18,'+(.13+s*.15)+')');grad.addColorStop(.38,'rgba(12,20,24,'+(.07+s*.10)+')');grad.addColorStop(1,'rgba(10,14,19,0)');
  g.fillStyle=grad;g.fillRect(-50,-50,100,100);
  g.restore();
  // Few curved metal folds and narrow scratches, with irregular ends.
  for(let i=0;i<2+Math.floor(s*2);i++){
   const x=cx+(r()-.5)*36,y=cy+(r()-.5)*24,len=10+r()*21,bend=(r()-.5)*14;
   const curve=(dy,col,w)=>{g.beginPath();g.moveTo(x-len*.48,y+dy);g.quadraticCurveTo(x-len*.06,y+bend*.62+dy,x+len*.13,y+bend*.27+dy);g.quadraticCurveTo(x+len*.38,y-bend*.12+dy,x+len*.53,y+bend*.37+dy);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();};
   g.globalAlpha=.33+s*.32;curve(0,tint(paint,'black',.58),1.7+s*.9);g.globalAlpha=.30+s*.2;curve(-1.6,tint(paint,'white',.58),1.1);g.globalAlpha=1;
  }
  for(let i=0;i<3+Math.floor(s*3);i++){const x=cx+(r()-.5)*55,y=cy+(r()-.5)*42,dx=3+r()*10,dy=(r()-.5)*9;stroke([[x,y],[x+dx*.7,y+dy*.35],[x+dx,y+dy]],i%3===0?'#e1e6e5a0':'#17232985',.72+r()*.45);}
  if(mark.transfer){g.globalAlpha=.33;stroke([[cx-9,cy+9],[cx+2,cy+6],[cx+11,cy+8]],mark.transfer,1.5);g.globalAlpha=1;}
  mark.texture=image;return image;
 }
 // The shaded depression has soft edges; the exposed metal inside has sharp ones.
 if(s>.26){
   let grad=g.createRadialGradient(cx+5,cy+7,4,cx,cy,58);
   grad.addColorStop(0,'rgba(5,11,17,'+(local?.17+s*.21:.40+s*.40)+')');grad.addColorStop(.48,'rgba(10,14,19,'+(local?.09+s*.16:.25+s*.23)+')');grad.addColorStop(1,'rgba(10,14,19,0)');
   ellipse(cx,cy,63,43,-.12,grad);
   // Retain the painted body: creases and narrow chips instead of a broad metal patch.
   const paint=mark.paint||'#46555c';
   for(let i=0;i<5+Math.floor(s*5);i++){
    let x=cx+(r()-.5)*76,y=cy+(r()-.5)*45,dx=(r()-.5)*38,dy=(r()-.5)*22;
    polygon([[x,y],[x+dx,y+dy],[x+dx*.38,y+dy+4]],i%2===0?tint(paint,'black',.42):tint(paint,'white',.17));
    stroke([[x,y],[x+dx,y+dy]],'#0b151a80',1.3);
   }
   if(mark.transfer){for(let i=0;i<3;i++){let y=cy+(r()-.5)*25,x=cx-25+r()*18;stroke([[x,y],[x+17,y-2],[x+36,y+3]],mark.transfer,2+r()*2);}}
   for(let i=0;i<4+Math.floor(s*5);i++){
    let x=cx+(r()-.5)*88,y=cy+(r()-.5)*45;
    let xx=x+8+r()*17,yy=y+(r()-.5)*15;
    stroke([[x,y],[x+3,y-3],[xx,yy]],'#252b31bb',2.4+r()*1.3);
    stroke([[x+1,y+1],[x+4,y-2],[xx,yy+1]],'#e7eef1a0',1.2);
   }
 }
 // Scratches extend outside the dent, with a dark scored edge and a silver core.
 for(let i=0;i<2+Math.floor(s*5);i++){
   let x=7+r()*54,y=24+r()*61,len=15+r()*(30+s*45),skew=(r()-.5)*16;
   let pts=[[x,y],[x+len*.43,y+skew*.3+(r()-.5)*5],[x+len,y+skew]];
   stroke(pts,'#171f27b0',2.2+r()*2.1);
   stroke(pts.map(([px,py])=>[px,py-1.2]),i%3===0?'#fbfdffdf':'#b9c8d2ca',.85+r()*1.4);
 }
 // Flaking paint fragments and stone chips.
 for(let i=0;i<4+Math.floor(s*6);i++){
    let x=cx+(r()-.5)*115,y=cy+(r()-.5)*73,z=.5+r()*(1.1+s*3);
    if(Math.hypot((x-cx)/1.7,y-cy)>34)continue;
    polygon([[x-z,y],[x,y-z*.6],[x+z,y+z*.3],[x-z*.15,y+z]],r()<.5?'#c2cdd6d4':'#424f59d9');
 }
 if(local){
  // Transparent edge: scratches and creases dissolve into surrounding paint.
  g.globalCompositeOperation='destination-in';const fade=g.createRadialGradient(cx,cy,10,cx,cy,69);
  fade.addColorStop(0,'#fff');fade.addColorStop(.52,'#ffffffd0');fade.addColorStop(.94,'#ffffff00');fade.addColorStop(1,'#ffffff00');
  g.fillStyle=fade;g.fillRect(0,0,144,108);g.globalCompositeOperation='source-over';
 }
 mark.texture=image;return image;
}
function impactMarks(c,n,point,attacker){
 const L=c.spec.length*.5,B=c.spec.width*.5,fx=Math.cos(c.a),fy=Math.sin(c.a);
 const dx=(point?.x??c.x+fx*L)-c.x,dy=(point?.y??c.y+fy*L)-c.y;
 const lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;
 let face,x,y,nx,ny,angle;
 if(['front','rear'].includes(impactFace(c,point))){
   if(impactFace(c,point)==='front'){face='front';x=L-1;nx=-1;angle=Math.PI/2;}else{face='rear';x=-L+1;nx=1;angle=-Math.PI/2;}
   y=dmgClamp(ly,-B+3,B-3);ny=0;
 }else{
   if(impactFace(c,point)==='left'){face='left';y=-B+1;ny=1;angle=0;}else{face='right';y=B-1;ny=-1;angle=Math.PI;}
   x=dmgClamp(lx,-L+5,L-5);nx=0;
 }
 const panel=typeof iaPanelHit==='function'?iaPanelHit(c,point,face):null;
 const severity=dmgClamp(n/24,.12,1);
 c.marks||=[];c.damageVersion=(c.damageVersion||0)+1;
 let match=c.marks.find(m=>m.face===face&&(!panel||m.zone===panel.zone)&&Math.hypot(m.x-x,m.y-y)<13);
 if(match){
   match.severity=dmgClamp(match.severity+severity*.52,.1,1);
   match.x=(match.x*2+x)/3;match.y=(match.y*2+y)/3;match.hits=(match.hits||1)+1;
 }else{match={x,y,nx,ny,angle,face,severity,hits:1,seed:Math.floor(iaVfxRand()*0xffffffff)};c.marks.push(match);}
 if(panel){match.zone=panel.zone;match.panelBounds=panel.bounds;match.secondary=panel.secondary;match.glassRisk=!!match.glassRisk||n>=23;}
 match.paint=c.color;match.transfer=attacker?.color||match.transfer;
 match.w=22+match.severity*34;match.h=11+match.severity*25;
 match.dent=Math.max(0,(match.severity-.19)*(panel?1.85:8.7));
 damageTexture(match);
 if(c.marks.length>20){c.marks.sort((a,b)=>b.severity-a.severity);c.marks.length=20;}
}
function repairMarks(c,healed,oldHp){
 if(healed<=0)return; if(c.hp>=99.8){c.panels=freshPanels();if(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))c.doorHits={};} if(!c.marks?.length)return;
 c.damageVersion=(c.damageVersion||0)+1;
 if(c.hp>=99.8){c.marks=[];return;}
 const remain=dmgClamp((100-c.hp)/Math.max(1,100-oldHp),0,1);
 c.marks=c.marks.filter(m=>{m.severity*=Math.sqrt(remain);return m.severity>.17;});
 for(let m of c.marks){m.w=22+m.severity*34;m.h=11+m.severity*25;m.dent=Math.max(0,(m.severity-.19)*(m.zone?1.85:8.7));damageTexture(m);}
}
function dentPoint(px,py,marks){
 let x=px,y=py,dx=0,dy=0;
 for(const m of marks){
  if(m.dent<=.01)continue;let edge=1;
  if(m.panelBounds){const [a,b,c,d]=m.panelBounds;if(px<a-.6||px>c+.6||py<b-.6||py>d+.6)continue;
   // Fade at internal seams, but not at the outer perimeter.
   const f=t=>{t=dmgClamp(t/2.8,0,1);return t*t*(3-2*t);};
   if(m.face==='front')edge=f(px-a)*((m.zone==='hoodCenter'||m.zone==='hoodRight')?f(py-b):1)*((m.zone==='hoodCenter'||m.zone==='hoodLeft')?f(d-py):1);
   else if(m.face==='left'||m.face==='right')edge=f(px-a)*f(c-px);
  }
  const dist=Math.hypot(px-m.x,py-m.y),r=m.zone?10+m.severity*8:12+m.severity*16;if(dist>=r)continue;
  const f=Math.pow(1-dist/r,1.15)*m.dent*edge,wrinkle=m.zone?.88+.12*Math.sin((px*1.31+py*.71+m.seed%17)*.77):.73+.27*Math.sin((px*1.31+py*.71+m.seed%17)*.77);
  if(m.zone){dx+=m.nx*f*wrinkle;dy+=m.ny*f*wrinkle;}else{x+=m.nx*f*wrinkle;y+=m.ny*f*wrinkle;}
 }
 const len=Math.hypot(dx,dy),q=len>1.5?1.5/len:1;
 return [x+dx*q,y+dy*q];
}
const iaLocalDamageCache=new WeakMap();
function iaSoftPanelDamage(g,m){
 const [a,b,c,d]=m.panelBounds,scale=3,w=Math.max(1,Math.ceil((c-a)*scale)),h=Math.max(1,Math.ceil((d-b)*scale));
 let cached=iaLocalDamageCache.get(m);
 if(!cached||cached.src!==m.texture){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const q=cv.getContext('2d');
  q.scale(scale,scale);q.translate(-a,-b);q.save();q.translate(m.x+m.nx*m.h*.20,m.y+m.ny*m.h*.20);q.rotate(m.angle);
  q.drawImage(m.texture,-m.w*.395,-m.h*.38,m.w*.79,m.h*.76);q.restore();
  const mask=(x0,y0,x1,y1,len)=>{const gr=q.createLinearGradient(x0,y0,x1,y1);const t=Math.min(.45,3.4/Math.max(len,.01));gr.addColorStop(0,'#ffffff00');gr.addColorStop(t,'#fff');gr.addColorStop(1-t,'#fff');gr.addColorStop(1,'#ffffff00');q.fillStyle=gr;q.fillRect(a,b,c-a,d-b);};
  q.globalCompositeOperation='destination-in';mask(a,b,c,b,c-a);mask(a,b,a,d,d-b);q.globalCompositeOperation='source-over';
  cached={src:m.texture,cv};iaLocalDamageCache.set(m,cached);}
 g.save();g.globalAlpha=.75+m.severity*.20;g.drawImage(cached.cv,a,b,c-a,d-b);g.restore();
}
function drawDamage(g,marks){
 if(!marks?.length)return;
 for(let m of marks){
   if(!m.texture)damageTexture(m);if(m.panelBounds){iaSoftPanelDamage(g,m);continue;}g.save();
   if(m.panelBounds){const [a,b,c,d]=m.panelBounds;g.beginPath();g.rect(a,b,c-a,d-b);g.clip();}
   // The metal texture lies slightly inward so it remains visible after the dent changes the outline.
   g.translate(m.x+m.nx*m.h*.27,m.y+m.ny*m.h*.27);g.rotate(m.angle);
   g.globalAlpha=dmgClamp(.63+m.severity*.37,0,1);
   g.drawImage(m.texture,-m.w/2,-m.h/2,m.w,m.h);
   g.restore();
 }
}
function drawGlassCracks(g,spec,marks){
 if(!marks?.length)return;
 const m=modelShapes[spec.shape],L=spec.length/2,B=spec.width/2,[lo,hi]=m.cabin.map(x=>x*L),[rlo,rhi]=m.roof.map(x=>x*L),gb=B*.82,rb=B*(spec.bodyClass==='van'?.84:spec.bodyClass==='suv'||spec.bodyClass==='wagon'?.73:spec.shape==='focus'?.70:.64);
 for(const mark of marks){
  if(mark.zone&&mark.face==='front'&&!mark.glassRisk)continue;
  if(mark.zone&&/Wing$/.test(mark.zone))continue;
  if(mark.severity<.26&&(mark.hits||0)<2)continue;
  const front=mark.face==='front',rear=mark.face==='rear',side=mark.face==='left'?-1:1,region=front?'front':rear?'rear':side<0?'sideUpper':'sideLower';
  g.save();const b=typeof BP!=='undefined'?BP[spec.shape]:null;
  if(b){const [x0,x1,y0,y1]=b.bounds,sx=spec.length/(x1-x0)*(b.left?-1:1),sy=spec.width/(y1-y0),cx=(x0+x1)/2,cy=(y0+y1)/2;g.transform(sx,0,0,sy,-cx*sx,-cy*sy);bpPath(g,b[region]);g.clip();g.transform(1/sx,0,0,1/sy,cx,cy);}
  else{let p=front?[[rhi,-rb],[hi-1,-gb*.68],[hi-1,gb*.68],[rhi,rb]]:rear?[[lo+1,-gb*.77],[rlo,-rb],[rlo,rb],[lo+1,gb*.77]]:[[rlo,side*rb],[rhi,side*rb],[hi-3,side*gb],[lo+4,side*gb]];g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();}
  const r=seededRandom(mark.seed^0xa76f);let x=front?(hi+rhi)*.5:rear?(lo+rlo)*.5:dmgClamp(mark.x,rlo+1,rhi-1),y=front||rear?dmgClamp(mark.y,-B*.48,B*.48):side*B*.76;
  const rad=3+mark.severity*10,lines=4+Math.floor(mark.severity*6);
  for(let i=0;i<lines;i++){let a=i*Math.PI*2/lines+r()*.48;let length=rad*(.6+r()*.9),p=[[x,y],[x+Math.cos(a)*length*.32,y+Math.sin(a)*length*.32],[x+Math.cos(a+.17)*length*.69,y+Math.sin(a+.17)*length*.69],[x+Math.cos(a-.08)*length,y+Math.sin(a-.08)*length]];
   let branch=[p[2],[p[2][0]+Math.cos(a+.85)*length*.38,p[2][1]+Math.sin(a+.85)*length*.38]];
   for(let [j,list]of [p,branch].entries()){g.beginPath();list.forEach(([xx,yy],i)=>i?g.lineTo(xx,yy):g.moveTo(xx,yy));g.lineCap='round';g.lineWidth=j?.33:.55;g.strokeStyle='#091d2baf';g.stroke();g.beginPath();list.forEach(([xx,yy],i)=>i?g.lineTo(xx+.12,yy-.17):g.moveTo(xx+.12,yy-.17));g.lineWidth=j?.23:.36;g.strokeStyle='rgba(206,237,246,'+(.5+mark.severity*.38)+')';g.stroke();}
  }
  g.fillStyle='#d9f4f5d0';g.beginPath();g.arc(x,y,.6,0,Math.PI*2);g.fill();g.restore();
 }
}
