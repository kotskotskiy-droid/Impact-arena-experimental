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
 const cx=72,cy=54;
 const ellipse=(x,y,rx,ry,a,color)=>{g.beginPath();g.ellipse(x,y,rx,ry,a,0,Math.PI*2);g.fillStyle=color;g.fill();};
 const polygon=(points,fill,stroke,width=1)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}};
 const stroke=(points,color,width)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.stroke();};
 // The shaded depression has soft edges; the exposed metal inside has sharp ones.
 if(s>.26){
   let grad=g.createRadialGradient(cx+5,cy+7,4,cx,cy,58);
   grad.addColorStop(0,'rgba(5,11,17,'+(.40+s*.40)+')');grad.addColorStop(.48,'rgba(10,14,19,'+(.25+s*.23)+')');grad.addColorStop(1,'rgba(10,14,19,0)');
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
 if(panel){match.zone=panel.zone;match.panelBounds=panel.bounds;match.secondary=panel.secondary;}
 match.paint=c.color;match.transfer=attacker?.color||match.transfer;
 match.w=22+match.severity*34;match.h=11+match.severity*25;
 match.dent=Math.max(0,(match.severity-.19)*8.7);
 damageTexture(match);
 if(c.marks.length>20){c.marks.sort((a,b)=>b.severity-a.severity);c.marks.length=20;}
}
function repairMarks(c,healed,oldHp){
 if(healed<=0)return; if(c.hp>=99.8){c.panels=freshPanels();if(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))c.doorHits={};} if(!c.marks?.length)return;
 c.damageVersion=(c.damageVersion||0)+1;
 if(c.hp>=99.8){c.marks=[];return;}
 const remain=dmgClamp((100-c.hp)/Math.max(1,100-oldHp),0,1);
 c.marks=c.marks.filter(m=>{m.severity*=Math.sqrt(remain);return m.severity>.17;});
 for(let m of c.marks){m.w=22+m.severity*34;m.h=11+m.severity*25;m.dent=Math.max(0,(m.severity-.19)*8.7);damageTexture(m);}
}
function dentPoint(px,py,marks){
 let x=px,y=py;
 for(let m of marks){if(m.dent<=.01)continue;if(m.panelBounds){const [a,b,c,d]=m.panelBounds;if(px<a-.6||px>c+.6||py<b-.6||py>d+.6)continue;}let dist=Math.hypot(px-m.x,py-m.y),r=12+m.severity*16;if(dist>=r)continue;let f=Math.pow(1-dist/r,1.15)*m.dent;const wrinkle=.73+.27*Math.sin((px*1.31+py*.71+m.seed%17)*.77);x+=m.nx*f*wrinkle;y+=m.ny*f*wrinkle;}
 return [x,y];
}
function drawDamage(g,marks){
 if(!marks?.length)return;
 for(let m of marks){
   if(!m.texture)damageTexture(m);g.save();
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
