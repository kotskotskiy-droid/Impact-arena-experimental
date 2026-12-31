'use strict';

// damage.js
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
function iaScratchMark(c,n,point,face,lx,ly,panel){
 const L=c.spec.length/2,B=c.spec.width/2,m=iaPanelModel(c.spec),roof=face==='roof',front=face==='front',rear=face==='rear';
 const zone=roof?'roof':panel?.zone||face,group=zone.startsWith('hood')?'hood':zone,cap=group==='hood'?3:2;
 const bounds=roof?[modelShapes[c.spec.shape].roof[0]*L,-B*.65,modelShapes[c.spec.shape].roof[1]*L,B*.65]:panel?.bounds;
 let x=roof?lx:front?L*.83:rear?-L*.94:dmgClamp(lx,-L+3,L-3),y=roof?ly:front||rear?dmgClamp(ly,-B*.8,B*.8):(face==='left'?-1:1)*B*.89;
 if(bounds){x=dmgClamp(x,bounds[0]+.3,bounds[2]-.3);y=dmgClamp(y,bounds[1]+.3,bounds[3]-.3);}
 c.marks||=[];const arr=c.marks.filter(q=>q.scratch&&q.group===group);if(arr.length>=cap){const old=arr[0];c.marks.splice(c.marks.indexOf(old),1);}
 c.marks.push({scratch:true,roof,group,face,zone,panelBounds:bounds,x,y,angle:front||rear?Math.PI/2:0,seed:Math.floor(iaVfxRand()*0xffffffff),severity:Math.min(.6,n/12),dent:0,roofDent:roof&&n>=5?Math.min(1.4,n*.07):0});
 c.damageVersion=(c.damageVersion||0)+1;
}
function iaRoofContact(c,point){return !!point?.roof||point?.weapon&&point?.x!==undefined&&(()=>{const co=Math.cos(c.a),si=Math.sin(c.a),x=(point.x-c.x)*co+(point.y-c.y)*si,y=-(point.x-c.x)*si+(point.y-c.y)*co,[a,b]=modelShapes[c.spec.shape].roof;return x>c.spec.length*.5*a&&x<c.spec.length*.5*b&&Math.abs(y)<c.spec.width*.27;})();}
function impactMarks(c,n,point,attacker){
 const L=c.spec.length*.5,B=c.spec.width*.5,fx=Math.cos(c.a),fy=Math.sin(c.a);
 const dx=(point?.x??c.x+fx*L)-c.x,dy=(point?.y??c.y+fy*L)-c.y;
 const lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;
 if(iaPanelModel(c.spec)&&(n<4||iaRoofContact(c,point))){const f=iaRoofContact(c,point)?'roof':iaVisualImpactFace(c,point);iaScratchMark(c,n,point,f,lx,ly,f==='roof'?null:iaPanelHit(c,point,f));return;}
 let face,x,y,nx,ny,angle;
 if(['front','rear'].includes(iaVisualImpactFace(c,point))){
   if(iaVisualImpactFace(c,point)==='front'){face='front';x=L-1;nx=-1;angle=Math.PI/2;}else{face='rear';x=-L+1;nx=1;angle=-Math.PI/2;}
   y=dmgClamp(ly,-B+3,B-3);ny=0;
 }else{
   if(iaVisualImpactFace(c,point)==='left'){face='left';y=-B+1;ny=1;angle=0;}else{face='right';y=B-1;ny=-1;angle=Math.PI;}
   x=dmgClamp(lx,-L+5,L-5);nx=0;
 }
 const panel=typeof iaPanelHit==='function'?iaPanelHit(c,point,face):null;
 const severity=dmgClamp(n/36,.12,1);
 c.marks||=[];c.damageVersion=(c.damageVersion||0)+1;
 let match=c.marks.find(m=>!m.geometryOnly&&!m.scratch&&m.face===face&&(!panel||m.zone===panel.zone)&&Math.hypot(m.x-x,m.y-y)<13);
 if(match){
   match.severity=dmgClamp(match.severity+severity*.52,.1,1);
   match.x=(match.x*2+x)/3;match.y=(match.y*2+y)/3;match.hits=(match.hits||1)+1;
 }else{match={x,y,nx,ny,angle,face,severity,hits:1,seed:Math.floor(iaVfxRand()*0xffffffff)};c.marks.push(match);}
 if(panel){match.zone=panel.zone;match.panelBounds=panel.bounds;match.secondary=panel.secondary;match.glassRisk=!!match.glassRisk||n>=23;}
 match.paint=c.color;match.transfer=attacker?.color||match.transfer;
 match.w=22+match.severity*34;match.h=11+match.severity*25;
 if(panel){
  const van=c.spec.bodyClass==='van',front=face==='front',unlocked=!!(c.panels?.hoodOpen||c.panels?.hoodDetached);match.L=L;match.B=B;match.hoodBase=iaPanelModel(c.spec).hood;match.energy=(match.energy||0)+n*(van&&!front?1.35:1);match.peak=Math.max(n,match.peak||0);match.corner=panel.corner;match.cornerLocked=front&&!unlocked;
  match.dent=front?Math.min(3.6,Math.max(0,(match.energy-3)*.052+Math.max(0,match.peak-18)*.035)):Math.min(6.2,Math.max(0,(match.energy-3)*.085+(Math.max(0,match.peak-18))*.055));
  match.extent=Math.min(1,Math.max(0,(match.energy-14)/45));
  if(panel.corner){match.ny=front&&!unlocked?0:-Math.sign(y)*(.18+.45*match.extent);}
  if(face==='front'&&n>15){
   const count=(c.panels?.frontStrongHits||0)+1;
   if(count>=2){let broad=c.marks.find(m=>m.geometryOnly&&m.face==='front');if(!broad){broad={geometryOnly:true,zone:'noseCrush',face:'front',x:L,y:0,nx:-1,ny:0,severity:1,seed:0,L,B};c.marks.push(broad);}broad.dent=Math.min(3.0,1.45+(count-2)*.45);broad.cornerLocked=!unlocked;}
  }
 }else match.dent=Math.max(0,(match.severity-.19)*4.5);
 damageTexture(match);
 if(c.marks.length>20){c.marks.sort((a,b)=>Number(!!b.geometryOnly)-Number(!!a.geometryOnly)||b.severity-a.severity);c.marks.length=20;}
}
function repairMarks(c,healed,oldHp){
 if(healed<=0)return; if(c.hp>=99.8){c.panels=freshPanels();if(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))c.doorHits={};} if(!c.marks?.length)return;
 c.damageVersion=(c.damageVersion||0)+1;
 if(c.hp>=99.8){c.marks=[];return;}
 const remain=dmgClamp((100-c.hp)/Math.max(1,100-oldHp),0,1);
 c.marks=c.marks.filter(m=>{m.severity*=Math.sqrt(remain);return m.severity>.17;});
 for(let m of c.marks){m.w=22+m.severity*34;m.h=11+m.severity*25;m.dent*=Math.sqrt(remain);if(!m.geometryOnly&&!m.scratch)damageTexture(m);}
}
function dentPoint(px,py,marks){
 let x=px,y=py,dx=0,dy=0;const whole=marks?.some(m=>m.geometryOnly&&m.face==='front');
 for(const m of marks||[]){
  if(m.dent<=.01)continue;
  if(m.geometryOnly){const f=dmgClamp((px-m.L*.54)/(m.L*.46),0,1),edge=m.cornerLocked?dmgClamp((1-Math.abs(py/m.B))/.18,0,1):1;dx-=Math.min(m.dent,3)*f*edge;continue;}
  if(m.zone){
   if(m.face==='front'&&m.L){
    // Buckling is a shallow flat-bottomed fold with angled shoulders, not a circular crater.
    const yy=m.cornerLocked?dmgClamp(m.y,-m.B*.57,m.B*.57):m.y,e=m.extent||0,dist=Math.abs(py-yy)/m.B;
    const plateau=.17+e*.17,shoulder=.28+e*.10,across=1-dmgClamp((dist-plateau)/shoulder,0,1);
    const base=m.L*Math.max(.42,m.hoodBase-.06),span=Math.max(1,m.L-base),long=dmgClamp((px-base)/span,0,1);
    const edge=m.cornerLocked?dmgClamp((1-Math.abs(py/m.B))/.16,0,1):1;
    const cap=Math.min(3.6,m.dent),fold=long*(.84+.16*long),f=cap*fold*across*edge*(whole?.70:1);
    dx-=f;dy+=m.ny*f*.20;continue;
   }
   const e=m.extent||0,front=m.face==='front'||m.face==='rear',rx=front?12+e*15:10+e*12,ry=front?8+e*12:11+e*8;
   const dist=Math.hypot((px-m.x)/rx,(py-m.y)/ry);if(dist>=1)continue;
   let weight=Math.pow(1-dist*dist,1.65);
   if(m.panelBounds&&e<.98){const [a,b,c,d]=m.panelBounds,dist=Math.max(a-px,px-c,b-py,py-d,0);weight*=dmgClamp(1-dist/(1.5+e*13),0,1);}
   const crease=1-e*.16+e*.16*Math.sin(px*.75+py*.52+m.seed%17),f=m.dent*weight*crease*(whole&&m.face==='front'?.65:1);
   dx+=m.nx*f;dy+=m.ny*f;
  }else{const r=12+m.severity*11,dist=Math.hypot(px-m.x,py-m.y);if(dist>=r)continue;const f=Math.pow(1-dist/r,1.15)*m.dent*(.73+.27*Math.sin((px*1.31+py*.71+m.seed%17)*.77));x+=m.nx*f;y+=m.ny*f;}
 }
 // Front sheet metal cannot be pushed through the engine or folded into a U.
 if(whole||marks?.some(m=>m.face==='front'&&m.zone&&m.L&&px>m.L*.43))dx=Math.max(dx,-4.5);
 const len=Math.hypot(dx,dy),q=len>12?12/len:1;return [x+dx*q,y+dy*q];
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
   if(m.geometryOnly)continue;if(m.scratch){g.save();if(m.panelBounds){const [a,b,c,d]=m.panelBounds;g.beginPath();g.rect(a,b,c-a,d-b);g.clip();}g.translate(...dentPoint(m.x,m.y,marks));g.rotate(m.angle);const r=seededRandom(m.seed),len=3+r()*5;if(m.roofDent){const gr=g.createRadialGradient(0,0,0,0,0,6);gr.addColorStop(0,'#10192160');gr.addColorStop(1,'#141a2200');g.fillStyle=gr;g.fillRect(-6,-6,12,12);}g.beginPath();g.moveTo(-len*.5,-.7);g.lineTo(-len*.12,.3);g.lineTo(len*.5,.1);g.strokeStyle='#202a30aa';g.lineWidth=.65;g.stroke();g.translate(0,-.4);g.strokeStyle='#dfe5e099';g.lineWidth=.37;g.stroke();g.restore();continue;}if(!m.texture)damageTexture(m);if(m.panelBounds){iaSoftPanelDamage(g,m);if((m.extent||0)>.35){g.save();g.translate(m.x+m.nx*m.dent*.7,m.y+m.ny*m.dent*.7);g.rotate(m.angle);g.globalAlpha=.28+m.extent*.37;g.drawImage(m.texture,-m.w*.45,-m.h*.26,m.w*.9,m.h*.70);g.restore();}continue;}g.save();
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
  if(mark.geometryOnly||mark.scratch)continue;
  if(spec.shape==='econoline'&&(mark.face==='left'||mark.face==='right')&&!/^(left|right)0$/.test(mark.zone||''))continue;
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

;

// vehicles.js
'use strict';
const CLASSES={
 coupe:{label:'Купе',drive:'RWD',driveLabel:'Задний'},
 sedan:{label:'Седан',drive:'FWD',driveLabel:'Передний'},
 wagon:{label:'Универсал',drive:'RWD',driveLabel:'Задний'},
 suv:{label:'Джип',drive:'AWD',driveLabel:'Полный'},
 pickup:{label:'Пикап',drive:'AWD',driveLabel:'Полный'},
 van:{label:'Фургон',drive:'RWD',driveLabel:'Задний'}
};
const CLASS_KEYS=Object.keys(CLASSES);
const VEHICLES={};
// Representative real vehicle variants, metres (length, width, wheelbase).
const IA_DIMENSIONS={coupe:[4.33,1.65,2.57],'180sx':[4.52,1.69,2.48],neon:[4.36,1.71,2.64],sedan:[4.48,1.84,2.64],laurel:[4.76,1.73,2.72],caprice:[5.39,1.91,2.95],wagon:[4.71,1.76,2.66],stagea:[4.80,1.76,2.72],squire:[5.57,2.00,2.95],suv:[5.05,1.95,2.98],prado:[4.69,1.82,2.68],discovery:[4.57,1.80,2.54],pickup:[4.73,1.69,2.85],f250:[5.63,2.02,3.38],granada:[4.80,1.80,2.77],van:[4.85,2.01,3.15],vanette:[4.10,1.60,2.08],sprinter:[5.91,1.93,3.55],'206':[3.84,1.65,2.44],yaris:[3.64,1.66,2.37],pacer:[4.36,1.96,2.54],vaz:[4.13,1.62,2.42],gaz:[4.74,1.80,2.80],moskvich:[4.12,1.55,2.40],firetruck:[8.2,2.50,4.8],ambulance:[5.9,2.05,3.55],schoolbus:[10.5,2.50,6.0]};
function model(key,bodyClass,name,shape,engine,length,width,mass,armor,speed,accel,turn,height,frontBias,wheelbase){
 const dims=IA_DIMENSIONS[key];if(dims){length=Math.round(dims[0]*20);width=Math.round(dims[1]*20);wheelbase=dims[2]/dims[0];}const cl=CLASSES[bodyClass];VEHICLES[key]={key,bodyClass,label:cl.label,model:name,shape,engine,length,width,mass,armor,speed,accel,turn,height,frontBias,wheelbase,drive:cl.drive,driveLabel:cl.driveLabel,boost:speed+108};
}
model('coupe','coupe','BMW E30','e30','e30',78,30,.87,.87,326,440,3.15,.77,.51,.594);
model('180sx','coupe','Nissan 180SX','180sx','focus',82,36,.86,.82,341,451,3.28,.73,.52,.59);
model('neon','coupe','Dodge Neon SRT-4 Widebody','neon','focus',80,37,.85,.80,316,411,3.05,.82,.57,.59);
model('sedan','sedan','Ford Focus II','focus','focus',87,34,1,.99,298,395,2.85,.92,.60,.63);
model('laurel','sedan','Nissan Laurel C34','laurel','e30',93,39,1.12,1.07,305,400,2.78,.89,.53,.63);
model('caprice','sedan','Chevrolet Caprice ’87','caprice','tahoe',110,39,1.39,1.23,268,361,2.41,1.08,.55,.545);
model('wagon','wagon','Volvo 850 T5','850','volvo',94,41,1.16,1.13,283,367,2.66,1.02,.58,.63);
model('stagea','wagon','Nissan Stagea','stagea','e30',99,42,1.22,1.12,302,391,2.65,.98,.53,.63);
model('squire','wagon','Ford Country Squire','squire','tahoe',116,43,1.44,1.34,257,345,2.37,1.10,.54,.64);
model('suv','suv','Chevrolet Tahoe LS ’02','tahoe','tahoe',100,48,1.48,1.36,257,333,2.43,1.5,.55,.61);
model('prado','suv','Land Cruiser Prado J90','prado','hilux',91,45,1.35,1.29,265,349,2.56,1.38,.56,.60);
model('discovery','suv','Land Rover Discovery I 1996','discovery','hilux',93,46,1.43,1.34,251,323,2.4,1.55,.54,.58);
model('pickup','pickup','Toyota Hilux','hilux','hilux',103,44,1.39,1.25,270,350,2.5,1.29,.56,.62);
model('f250','pickup','Ford F-250 ’92','f250','tahoe',122,48,1.76,1.46,245,340,2.18,1.50,.56,.65);
model('granada','pickup','Nissan Hardbody D21 King Cab','d21','e30',97,40,1.15,1.05,284,364,2.69,.96,.54,.62);
model('van','van','Ford Econoline E-150 ’86','econoline','tahoe',103,47,1.45,1.32,249,330,2.34,1.57,.54,.62);
model('vanette','van','Nissan Vanette ’02','vanette','hilux',83,39,1.17,1.03,251,325,2.79,1.49,.56,.60);
model('sprinter','van','Mercedes Sprinter L1H1 2018','sprinter','hilux',125,47,1.72,1.40,238,316,2.19,1.66,.55,.67);

const VEHICLE_KEYS=Object.keys(VEHICLES);
const modelsOf=cl=>VEHICLE_KEYS.filter(k=>VEHICLES[k].bodyClass===cl);
const modelShapes={
 e30:{outline:[[-1,-.80],[-.97,-.91],[-.83,-.97],[-.56,-1],[.46,-.99],[.88,-.92],[.98,-.84],[1,-.71],[1,.71],[.98,.84],[.88,.92],[.46,.99],[-.56,1],[-.83,.97],[-.97,.91],[-1,.80]],cabin:[-.71,.46],roof:[-.55,.17],trunk:-.73,mirrors:.37,belt:true},
 focus:{outline:[[-1,-.59],[-.93,-.8],[-.72,-.98],[-.35,-1],[.11,-.98],[.55,-.99],[.84,-.85],[.99,-.60],[1,-.43],[1,.43],[.99,.60],[.84,.85],[.55,.99],[.11,.98],[-.35,1],[-.72,.98],[-.93,.8],[-1,.59]],cabin:[-.77,.60],roof:[-.46,.18],trunk:-.79,mirrors:.48,belt:false},
 '850':{outline:[[-1,-.89],[-.95,-.99],[-.68,-1],[.42,-1],[.83,-.96],[.98,-.82],[1,-.65],[1,.65],[.98,.82],[.83,.96],[.42,1],[-.68,1],[-.95,.99],[-1,.89]],cabin:[-.88,.32],roof:[-.73,.13],trunk:-.89,mirrors:.27,belt:true},
 tahoe:{outline:[[-1,-.84],[-.94,-.97],[-.65,-1],[.56,-1],[.91,-.95],[1,-.79],[1,.79],[.91,.95],[.56,1],[-.65,1],[-.94,.97],[-1,.84]],cabin:[-.9,.28],roof:[-.76,.09],trunk:-.9,mirrors:.23,belt:true},
 hilux:{outline:[[-1,-.82],[-.97,-.97],[-.17,-1],[-.08,-.95],[.53,-.94],[.86,-.91],[1,-.73],[1,.73],[.86,.91],[.53,.94],[-.08,.95],[-.17,1],[-.97,.97],[-1,.82]],cabin:[-.10,.43],roof:[.02,.24],trunk:-.12,mirrors:.36,belt:true},
 '180sx':{outline:[[-1,-.72],[-.94,-.90],[-.78,-.98],[-.35,-1],[.38,-.98],[.78,-.79],[1,-.45],[1,.45],[.78,.79],[.38,.98],[-.35,1],[-.78,.98],[-.94,.90],[-1,.72]],cabin:[-.79,.23],roof:[-.32,-.01],trunk:-.80,mirrors:.21,belt:false,style:'fastback',lights:'pop'},
 neon:{outline:[[-1,-.44],[-.95,-.73],[-.76,-.91],[-.43,-.99],[.25,-1],[.59,-.95],[.87,-.74],[.99,-.41],[1,0],[.99,.41],[.87,.74],[.59,.95],[.25,1],[-.43,.99],[-.76,.91],[-.95,.73],[-1,.44]],cabin:[-.61,.46],roof:[-.30,.18],trunk:-.62,mirrors:.37,belt:false,style:'round',lights:'round'},
 laurel:{outline:[[-1,-.71],[-.95,-.87],[-.80,-.96],[-.42,-1],[.56,-.98],[.87,-.86],[1,-.69],[1,.69],[.87,.86],[.56,.98],[-.42,1],[-.8,.96],[-.95,.87],[-1,.71]],cabin:[-.45,.27],roof:[-.27,.02],trunk:-.48,mirrors:.24,belt:true,lights:'laurel'},
 caprice:{outline:[[-1,-.86],[-.97,-.98],[-.71,-1],[.68,-1],[.96,-.94],[1,-.81],[1,.81],[.96,.94],[.68,1],[-.71,1],[-.97,.98],[-1,.86]],cabin:[-.53,.39],roof:[-.39,.14],trunk:-.55,mirrors:.31,belt:true,lights:'caprice'},
 stagea:{outline:[[-1,-.76],[-.96,-.93],[-.73,-.99],[.49,-1],[.81,-.91],[.99,-.67],[1,-.50],[1,.50],[.99,.67],[.81,.91],[.49,1],[-.73,.99],[-.96,.93],[-1,.76]],cabin:[-.85,.28],roof:[-.72,.08],trunk:-.87,mirrors:.24,belt:true,lights:'stagea',rack:true},
 squire:{outline:[[-1,-.90],[-.97,-1],[.76,-1],[1,-.86],[1,.86],[.76,1],[-.97,1],[-1,.90]],cabin:[-.95,.35],roof:[-.88,.17],trunk:-.96,mirrors:.29,belt:true,lights:'squire',wood:true,rack:false},
 prado:{outline:[[-1,-.79],[-.94,-.95],[-.56,-1],[.49,-.99],[.86,-.87],[1,-.63],[1,.63],[.86,.87],[.49,.99],[-.56,1],[-.94,.95],[-1,.79]],cabin:[-.82,.33],roof:[-.66,.13],trunk:-.83,mirrors:.28,belt:true,lights:'prado',spare:true},
 discovery:{outline:[[-1,-.91],[-.96,-.99],[-.65,-1],[.56,-1],[.88,-.90],[1,-.76],[1,.76],[.88,.90],[.56,1],[-.65,1],[-.96,.99],[-1,.91]],cabin:[-.90,.26],roof:[-.80,.09],trunk:-.91,mirrors:.19,belt:true,lights:'discovery',spare:true,stepRoof:true},
 f250:{outline:[[-1,-.89],[-.98,-.99],[-.19,-1],[-.14,-.93],[.55,-.95],[.95,-.93],[1,-.80],[1,.80],[.95,.93],[.55,.95],[-.14,.93],[-.19,1],[-.98,.99],[-1,.89]],cabin:[-.07,.41],roof:[.02,.25],trunk:-.09,mirrors:.32,belt:true,lights:'f250'},
 granada:{outline:[[-1,-.70],[-.94,-.89],[-.48,-.96],[-.08,-1],[.55,-1],[.87,-.90],[1,-.73],[1,.73],[.87,.90],[.55,1],[-.08,1],[-.48,.96],[-.94,.89],[-1,.70]],cabin:[-.12,.28],roof:[-.06,.12],trunk:-.14,mirrors:.23,belt:true,lights:'granada',rollbar:true},
 econoline:{outline:[[-1,-.88],[-.94,-.99],[.57,-1],[.87,-.89],[1,-.70],[1,.70],[.87,.89],[.57,1],[-.94,.99],[-1,.88]],cabin:[-.91,.57],roof:[-.87,.35],trunk:-.92,mirrors:.49,belt:true,lights:'econoline',cabGlass:.35},
 vanette:{outline:[[-1,-.80],[-.92,-.98],[.68,-1],[.92,-.90],[1,-.72],[1,.72],[.92,.90],[.68,1],[-.92,.98],[-1,.80]],cabin:[-.87,.90],roof:[-.78,.67],trunk:-.9,mirrors:.76,belt:true,lights:'vanette',cabGlass:.43},
 sprinter:{outline:[[-1,-.88],[-.96,-.99],[-.6,-1],[.53,-.95],[.79,-.80],[.98,-.60],[1,-.44],[1,.44],[.98,.60],[.79,.80],[.53,.95],[-.6,1],[-.96,.99],[-1,.88]],cabin:[-.93,.54],roof:[-.89,.35],trunk:-.94,mirrors:.47,belt:true,lights:'sprinter',cabGlass:.33}

};
function tint(hex,to,t){
 if(!/^#[0-9a-f]{6}$/i.test(hex))return hex;
 let n=parseInt(hex.slice(1),16),target=to==='white'?255:0;let bits=[n>>16&255,n>>8&255,n&255].map(x=>Math.round(x+(target-x)*t));return 'rgb('+bits.join(',')+')';
}
function iaAxleX(s,front){return s.length*.5*((front?1:-1)*s.wheelbase+(s.axleOffset||0));}
function bodyContour(g,spec,marks){
 const layout=modelShapes[spec.shape],L=spec.length/2,B=spec.width/2,points=layout.outline.map(([x,y])=>[x*L,y*B]);g.beginPath();
 for(let i=0;i<points.length;i++){
  let [x,y]=points[i],[xx,yy]=points[(i+1)%points.length],n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/2.6));
  for(let j=0;j<n;j++){let t=j/n,[a,b]=dentPoint(x+(xx-x)*t,y+(yy-y)*t,marks||[]);if(i===0&&j===0)g.moveTo(a,b);else g.lineTo(a,b);}
 }
 g.closePath();
}
function paintVehicle(g,spec,color,hp=100,alive=true,flash=false,boosting=false,shadow=true,marks=[],bodyOnly=false,panels=null){
 if(bodyOnly){g.save();bodyContour(g,spec,marks);g.clip();}
 paintVehicleBase(g,spec,color,hp,alive,flash,boosting,shadow,marks,bodyOnly,panels);
 if(bodyOnly)g.restore();
 if(!bodyOnly){
  const c={spec,color,alive,marks,panels,lightsOff:true},d=sprungGeometry(c);
  iaDrawStockLenses(g,c,d);
 }
}
function paintVehicleBase(g,spec,color,hp=100,alive=true,flash=false,boosting=false,shadow=true,marks=[],bodyOnly=false,panels=null){
 if(['yaris','ambulance'].includes(spec.shape)&&typeof iaYarisAmbPaint==='function'){iaYarisAmbPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly,panels);return;}
 if(['prado','discovery'].includes(spec.shape)&&typeof iaSpareSuvPaint==='function'){iaSpareSuvPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly,panels);return;}
 if(['neon','sprinter'].includes(spec.shape)&&typeof iaNewSportVanPaint==='function'){iaNewSportVanPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly,panels);return;}
 if(['laurel','gaz'].includes(spec.shape)&&typeof iaSedanPaint==='function'){iaSedanPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly,panels);return;}
 if(['tahoe','vaz'].includes(spec.shape)&&typeof iaClassicPaint==='function'){iaClassicPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly,panels);return;}
 if(spec.shape==='850'&&typeof ia850Paint==='function'){ia850Paint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly,panels);return;}
 if(spec.shape==='vanette'&&typeof iaVanettePaint==='function'){iaVanettePaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 if(spec.shape==='econoline'&&typeof iaVanPaint==='function'){iaVanPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 if(spec.shape==='d21'&&typeof iaD21Paint==='function'){iaD21Paint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 if(spec.shape==='f250'&&typeof iaF250Paint==='function'){iaF250Paint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 if(spec.shape==='hilux'&&typeof iaHiluxPaint==='function'){iaHiluxPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 if(spec.shape==='stagea'&&typeof iaStageaPaint==='function'){iaStageaPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 if(spec.shape==='180sx'&&typeof ia180sxPaint==='function'){ia180sxPaint(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 if(typeof BP!=='undefined'&&BP[spec.shape]){paintBlueprintVehicle(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly);return;}
 const L=spec.length/2,B=spec.width/2,shape=spec.shape,m=modelShapes[shape],truck=spec.bodyClass==='pickup',suv=spec.bodyClass==='suv',wagon=spec.bodyClass==='wagon',van=spec.bodyClass==='van',focus=shape==='focus',e30=shape==='e30',coupe=spec.bodyClass==='coupe';
 let paint=alive?color:'#62676b',light=tint(paint,'white',.30),dark=tint(paint,'black',.40);
 function r(x,y,w,h,rad,fill,stroke,sw=1){g.beginPath();g.roundRect(x,y,Math.max(.1,w),Math.max(.1,h),Math.min(rad,Math.max(.1,w/2),Math.max(.1,h/2)));g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function l(x,y,xx,yy,col,w=1){g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();}
 function poly(ps,fill,stroke,sw=1){g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function ellipse(x,y,rx,ry,fill,stroke,sw=1){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function gradient(x,y,xx,yy,stops){let grd=g.createLinearGradient(x,y,xx,yy);stops.forEach(([a,col])=>grd.addColorStop(a,col));return grd;}
 if(shadow){g.save();g.translate(2.6,4.6);bodyContour(g,spec,marks);g.fillStyle='#0009';g.fill();g.restore();}
 // Tyres, wheel arches and mirrors have model-specific stance.
 let wheelLen=suv?21:truck&&shape!=='granada'?19:van?18:focus?17:16,wheelWidth=suv?9:truck&&shape!=='granada'?8:van?8:7;
 const rearWheel=-L*spec.wheelbase,frontWheel=L*spec.wheelbase;
 if(!bodyOnly)for(let x of [rearWheel,frontWheel])for(let side of [-1,1]){
  let y=side===-1?-B+.9:B-wheelWidth-.9;
  r(x-wheelLen/2,y,wheelLen,wheelWidth,2.3,'#080d11','#3c4b54',.8);
  r(x-wheelLen*.29,y+2,wheelLen*.58,wheelWidth-4,1.6,'#303c44');
  for(let i=-2;i<=2;i++)l(x+i*2.3,y+1,x+i*2.3,y+wheelWidth-1,'#53616a88',.7);
 }
 const mx=m.mirrors*L;
 for(let s of [-1,1]){
  r(mx-3,s<0?-B-3.8:B-.1,7.5,4.8,1.8,focus?dark:'#26343d','#10171c',.8);
  l(mx+3.1,s<0?-B-3:B+3.1,mx+3.1,s<0?-B-1:B+.8,'#a9c3cc',.8);
 }
 // Body color, shaded sides and a clipped, locally deformed silhouette.
 let body=gradient(0,-B,0,B,[[0,light],[.17,paint],[.52,paint],[.83,dark],[1,tint(paint,'black',.56)]]);
 bodyContour(g,spec,marks);g.fillStyle=flash?'#ecf7ff':body;g.fill();g.strokeStyle='#070d12';g.lineWidth=1.8;g.stroke();
 g.save();bodyContour(g,spec,marks);g.clip();
 let trim=e30?'#1c262d':wagon?'#333e44':suv?'#29343a':truck?'#2e373a':dark;
 let bandY=B*.78;
 l(-L*.90,-bandY,L*.81,-bandY,'#eef7fb42',1.0);l(-L*.9,bandY,L*.81,bandY,'#0b12175e',1.5);
 if(m.wood){for(let side of [-1,1])r(-L*.9,side>0?B*.70:-B*.96,L*1.78,B*.26,1.1,'#906044','#d5b18a',.6);}if(m.belt){l(-L*.92,-B*.94,L*.89,-B*.94,trim,1.8);l(-L*.92,B*.94,L*.89,B*.94,trim,1.8);}
 // Hood and trunk seams, contrasting molded bumpers.
 const [cabinLo,cabinHi]=m.cabin.map(v=>v*L),[roofLo,roofHi]=m.roof.map(v=>v*L),roofB=B*(van?.86:suv?.73:wagon?.73:m.style==='round'?.68:focus?.70:shape==='caprice'?.68:e30?.69:.63),glassB=B*.82;
 const hoodStart=Math.min(cabinHi+2.0,L-6),hoodEnd=L-4.3;
 poly([[hoodStart,-B*.70],[hoodEnd-1,-B*(focus?.62:.73)],[hoodEnd-1,B*(focus?.62:.73)],[hoodStart,B*.70]],gradient(hoodStart,-B,hoodEnd,B,[[0,light],[.42,paint],[1,tint(paint,'black',.13)]]),'#13222c7a',.8);
 if(e30){l(hoodStart+1,-B*.45,hoodEnd-1,-B*.45,'#15263365',.8);l(hoodStart+1,B*.45,hoodEnd-1,B*.45,'#eefaef40',.8);}
 if(focus){l(hoodStart+1,-B*.58,hoodEnd-1,-B*.29,'#24333c70',.8);l(hoodStart+1,B*.58,hoodEnd-1,B*.29,'#e4f1ef55',.8);}
 if(wagon||suv||truck){l(hoodStart+1,-B*.42,hoodEnd-2,-B*.42,'#283b4370',1);l(hoodStart+1,B*.42,hoodEnd-2,B*.42,'#f6fbf34a',1);}
 if(!truck&&!wagon&&!suv&&!van){
   poly([[-L+4,-B*.69],[cabinLo-1,-B*.64],[cabinLo-1,B*.64],[-L+4,B*.69]],gradient(-L,-B,cabinLo,B,[[0,paint],[1,light]]),'#16232c8c',.8);
 }
 if(truck){
   let bx=-L+4,ex=cabinLo-3;
   // Fifth-generation Hilux: straight cargo box, ribbed floor and raised wheel tubs.
   r(bx,-B+3,ex-bx,B*2-6,1.3,dark,'#18272e',1.2);
   r(bx+3,-B+5,ex-bx-6,B*2-10,1,'#1d2b32','#79838a',.8);
   for(let y=-B+8;y<B-5;y+=3.3)l(bx+5,y,ex-5,y,'#71828a81',.9);
   for(let side of [-1,1])r(rearWheel-6,side===-1?-B+5:B-10,14,5,1.5,'#44525a','#161f24',.7);
   r(-L+1.4,-B+2,3,B*2-4,1.2,'#707b80','#20292f');
   l(bx,-B+2,ex,-B+2,light,1.6);l(bx,B-2,ex,B-2,light,1);
   l(cabinLo-1,-B*.92,cabinLo-1,B*.92,'#1a282d',1.65);
 }
 // Windscreen, rear glass, side glazing and roof, shaped per body.
 let glass=gradient(cabinLo,-glassB,cabinHi,glassB,[[0,'#748d9d'],[.22,'#263e4d'],[.62,'#172b3a'],[1,'#5a7d8f']]);
 let roofCh=focus||m.style==='round'?3.5:1.8;
 const windNose=cabinHi;
 const cabinPoly=[[cabinLo,-glassB*.81],[cabinLo+3,-glassB],[windNose-3,-glassB],[windNose,-glassB*.72],[windNose,glassB*.72],[windNose-3,glassB],[cabinLo+3,glassB],[cabinLo,glassB*.81]];
 poly(cabinPoly,'#101c25','#080f15',1);
 poly([[roofHi,-roofB],[windNose-1,-glassB*.68],[windNose-1,glassB*.68],[roofHi,roofB]],glass,'#111e27',.8);
 poly([[cabinLo+1,-glassB*.77],[roofLo,-roofB],[roofLo,roofB],[cabinLo+1,glassB*.77]],glass,'#111e27',.7);
 // Side windows run the full roof length in the 850 and Tahoe.
 for(let side of [-1,1]){
   poly([[roofLo,side*roofB],[roofHi,side*roofB],[windNose-3,side*glassB],[cabinLo+4,side*glassB]],glass,'#172631',.7);
   let pillar=(roofLo+roofHi)*.5;
   l(pillar,side*roofB,pillar,side*glassB,'#0b171f',suv||wagon?1.8:1.2);
   if(wagon||suv){let rearP=roofLo+(roofHi-roofLo)*.27;l(rearP,side*roofB,rearP,side*glassB,'#0b151b',1.4);}
 }
 let roofGrad=gradient(0,-roofB,0,roofB,[[0,light],[.43,paint],[.92,dark]]);
 poly([[roofLo,-roofB+roofCh],[roofLo+2,-roofB],[roofHi-2,-roofB],[roofHi,-roofB+roofCh],[roofHi,roofB-roofCh],[roofHi-2,roofB],[roofLo+2,roofB],[roofLo,roofB-roofCh]],roofGrad,'#192a34',.8);
 l(roofHi-.4,-roofB+.8,roofHi-.4,roofB-.8,'#c7e4f17f',.8);
 l(roofLo+.5,-roofB+.8,roofLo+.5,roofB-.8,'#e1f5ff40',.65);
 if(e30){ // Boxy E30 roof with optional central sunroof panel.
   r(roofLo+2,-roofB*.59,Math.max(4,(roofHi-roofLo)*.52),roofB*1.18,.9,tint(paint,'black',.08),'#1829308f',.65);
 }
 if(shape==='squire'){for(let y of [-.64,-.22,.22,.64]){l(roofLo+3,roofB*y,roofHi-4,roofB*y,'#17232888',1.5);l(roofLo+3,roofB*y-.25,roofHi-4,roofB*y-.25,'#c7d1d2bb',.65);}}
 if(suv||m.rack){
   for(let side of [-1,1]){r(roofLo+2,side*roofB-(side>0?1.3:0),roofHi-roofLo-4,1.7,.45,'#26343a','#9eacb28a',.55);}
   for(let x of [roofLo+5,roofHi-6])l(x,-roofB+1,x,roofB-1,'#53656d',1.3);
 }
 if(van){
   // Opaque cargo roof, sliding-door shutlines, ribbing and a short cab glazing.
   const cargoEnd=roofHi-(roofHi-roofLo)*.18;
   r(roofLo,-roofB,cargoEnd-roofLo,roofB*2,1.9,roofGrad,'#26333c',.9);
   for(let y of [-roofB*.45,0,roofB*.45])l(roofLo+3,y,cargoEnd-3,y,'#101b274d',.8);
   for(let side of [-1,1]){r(roofLo+2,side<0?-glassB:roofB,cargoEnd-roofLo-2,Math.max(2,glassB-roofB+2),.6,paint);l(roofLo+3,side*B*.92,cargoEnd,side*B*.92,'#19252d',1.1);}
   l(-L+2,-B*.8,-L+2,B*.8,'#202e37',1.3);l(-L+2,0,-L+7,0,'#aab4bc',.8);
 }
 if(m.stepRoof){
   r(roofLo+1,-roofB*.88,(roofHi-roofLo)*.55,roofB*1.76,2,gradient(0,-roofB,0,roofB,[[0,light],[1,dark]]),'#1b2e39',1.1);
   for(let side of [-1,1])r(roofLo+6,side<0?-roofB*.88:roofB*.67,(roofHi-roofLo)*.28,roofB*.20,.65,'#405e71','#121c22',.5);
 }
 if(wagon){l(roofLo+2,-roofB+2,roofHi-1,-roofB+2,'#e0edf556',.85);l(roofLo+2,roofB-2,roofHi-1,roofB-2,'#1c2c34aa',.85);}
 // Hood and door shutlines, handles and wipers.
 l(cabinHi+1,-B*.64,cabinHi+1,B*.64,'#182a32a0',.85);
 l(cabinHi-2,-glassB*.57,cabinHi-2,glassB*.57,'#0b151cc9',.85);

 // Model-specific lights, grilles and bumpers. No logos or reused game assets.
 let frontChrome=gradient(L-4,-B,L-1,B,[[0,'#d5e0e2'],[.4,'#64777f'],[.7,'#eff5f6'],[1,'#73838b']]);
 let tail='#f14337',tailGlow='#ff9b73',head='#65767b';
 if(m.lights){
   const kind=m.lights,boxy=['caprice','squire','f250','econoline','granada'].includes(kind);
   const thin=['laurel','stagea'].includes(kind);
   const grilleWidth=kind==='prado'||kind==='discovery'? .45:boxy?.75:.55;
   if(kind==='pop'){
     for(let sign of [-1,1]){
       let y=sign<0?-B*.81:B*.34;
       r(L-13,y,8.5,B*.47,.7,tint(paint,'black',.05),'#243440',.9);
       r(L-3.5,y,2.5,B*.47,.6,'#ffb36a');
       r(-L+.8,y,3.2,B*.47,.6,tail,'#4d2226',.6);
     }
     l(-L+2,-B*.84,-L+2,B*.84,'#3a2225',1.4);r(-L+5,-B*.38,2.4,B*.76,1,'#18232b');
     l(-L+4,-B*.86,-L+4,B*.86,'#17243a',1.9);
   }else{
    r(L-4.5,-B*grilleWidth,3.7,B*grilleWidth*2,.7,'#18262d','#71848d',.6);
    for(let y=-B*grilleWidth+1;y<B*grilleWidth;y+=2.1)l(L-4.1,y,L-1.3,y,boxy?'#adbac0':'#697c85',.6);
    for(let sign of [-1,1]){
      let y=sign*B*.69;
      if(kind==='round'){ellipse(L-5,y,3.4,3.4,head,'#7b8990',.65);}
      else if(kind==='sprinter'){poly([[L-12,y+sign*2.6],[L-4,y+sign*3],[L-1.5,y-sign*2.2],[L-6,y-sign*3]],head,'#8e9ca1',.7);}
      else if(kind==='econoline'||kind==='vanette'){r(L-6.3,y-3.2,5.0,6.4,.65,'#17252c','#9aabb1',.6);ellipse(L-3.7,y,2.3,2.4,head,'#97a9ab',.4);}
      else {
       let w=thin?7:5.0,h=thin?4.8:6.4;
       r(L-w-1,y-h/2,w,h,.6,head,'#8e9ca2',.65);
       if(boxy)l(L-w*.60,y-h/2,L-w*.60,y+h/2,'#849297',.9);
       if(kind==='prado'||kind==='discovery'||kind==='stagea')r(L-4,y+sign*1.7-1,2.9,2,.3,'#ffbb6d');
      }
      if(['stagea','squire','sprinter','discovery','vanette'].includes(kind)){
        let w=kind==='sprinter'?12:kind==='stagea'?8:6;r(-L+1,sign<0?-B*.92:B*.72,w,B*.19,.6,tail,'#692d2a',.5);
        l(-L+3,sign*B*.81,-L+w-1,sign*B*.81,'#ff946e',.7);
      }else{r(-L+1,y-3.2,4.2,6.4,.6,tail,'#612925',.6);l(-L+3,y-2.7,-L+3,y+2.7,tailGlow,.65);}
    }
    l(L-.9,-B*.86,L-.9,B*.86,boxy?'#d0dadb':'#56646d',boxy?2.2:1.2);
    l(-L+1.1,-B*.85,-L+1.1,B*.85,boxy?'#b5c0c5':'#35454d',boxy?1.8:1.1);
    if(kind==='caprice'||kind==='squire')l(L-9,-B*.72,L-9,B*.72,'#b8c5ca91',.7);
   }
 }else if(e30){
   // E30: squared black nose, four round headlights, twin central kidneys.
   r(L-6,-B*.88,5.3,B*1.76,.7,'#151c21');
   for(let side of [-1,1])for(let step of [0,1]){let y=side*(B*.71-step*B*.31);ellipse(L-3.8,y,2.1,2.5,head,'#7d8b90',.55);ellipse(L-4.2,y-.35,.9,1.1,'#a5b4ba');}
   for(let side of [-1,1]){r(L-5,side*B*.17-(side>0?0:1.7),3,2.2,.6,'#161c22','#b5c1c5',.8);}
   l(L-1.0,-B*.82,L-1,B*.82,'#b9bec0',1.6);
   for(let y of [-B*.85,B*.51])r(-L+1,y,4.5,B*.34,.6,tail,'#653b34',.6);
   l(-L+1.9,-B*.87,-L+1.9,B*.87,'#232d33',1.4);
 }else if(focus){
   // Focus II: curved tapered bonnet, swept-back triangular headlamps.
   poly([[L-11,-B*.94],[L-3,-B*.77],[L-1,-B*.55],[L-7,-B*.39]],head,'#83939a',.6);
   poly([[L-11,B*.94],[L-3,B*.77],[L-1,B*.55],[L-7,B*.39]],head,'#83939a',.6);
   r(L-4,-B*.40,3,B*.8,1.2,'#172631','#9cabb1',.6);
   poly([[-L+1,-B*.70],[-L+8,-B*.88],[-L+6,-B*.42],[-L+1,-B*.43]],tail,'#3c2525',.6);
   poly([[-L+1,B*.70],[-L+8,B*.88],[-L+6,B*.42],[-L+1,B*.43]],tail,'#3c2525',.6);
   l(-L+1.4,-B*.38,-L+1.4,B*.38,dark,1.4);
 }else if(wagon){
   // Volvo 850 Estate: rectilinear hood, narrow grille, tall rear corner lamps.
   r(L-5.5,-B*.42,4,B*.84,.5,'#17252b','#899ca4',.75);l(L-5,-B*.35,L-2,B*.35,'#c5cbce',.65);
   for(let y of [-B*.87,B*.51]){r(L-6,y,5.2,B*.36,.5,head,'#798b93',.65);r(L-6,y,2.0,B*.36,.35,'#efb25f');}
   for(let side of [-1,1]){r(-L+1.2,side<0?-B*.89:B*.73,13,B*.15,.8,tail,'#602c25',.7);r(-L+3,side<0?-B*.87:B*.75,4,B*.10,.35,tailGlow);l(-L+3,side*B*.73,-L+9,side*B*.73,'#e04538',1.3);}
   l(-L+2,-B*.78,-L+2,B*.78,'#26333a',1.6);
 }else if(suv){
   // GMT400 Tahoe: wide rectangular lamps, chunky chrome crossbar and bumpers.
   r(L-7,-B*.85,6,B*1.7,.65,'#24333b','#8a9ba2',.75);
   for(let side of [-1,1]){let y=side<0?-B*.83:B*.49;r(L-6.1,y,4.8,B*.34,.6,head,'#7b8a8e',.65);l(L-3.7,y,L-3.7,y+B*.34,'#7b8a8e',.85);r(L-6.1,y+(side<0?B*.33:-2.2),3.4,2.2,.55,'#e69837');}
   l(L-3,-B*.85,L-3,B*.85,'#c5ced0',1.15);r(L-2.5,-B*.9,3.6,B*1.8,.65,frontChrome,'#202b31',.5);
   for(let side of [-1,1]){r(-L+1,side<0?-B*.86:B*.54,4.2,B*.32,.55,tail,'#4f2b2b',.65);l(-L+1.3,side*B*.70,-L+4.4,side*B*.70,'#ffaf78',.85);}
   r(-L-0.4,-B*.82,2.3,B*1.64,.7,frontChrome,'#28353a',.55);
   l(-L+3,-B*.12,-L+7,-B*.12,'#16252d',.9);
 }else{
   // Legacy simple bodies now use the actual registered stock lens shapes.
   for(let y of [-B*.87,B*.62])r(-L+1,y,3.6,B*.25,.6,tail,'#642e2c',.6);
   r(-L+0.1,-B*.82,1.7,B*1.64,.55,'#8c9a9e');
 }
 // Draw the actual accumulated scrape/crumple texture on panels and keep it clipped.
 drawExtraDetails(g,spec,paint);drawDamage(g,marks);drawGlassCracks(g,spec,marks);
 if(!alive){g.fillStyle='#15191f2c';g.fillRect(-L,-B,L*2,B*2);}
 g.restore();
 bodyContour(g,spec,marks);g.strokeStyle='#0b1217dc';g.lineWidth=1.15;g.stroke();if(m.spare){ellipse(-L-1,0,4.3,B*.48,'#151e22','#5b6970',.9);ellipse(-L-1,0,2.7,B*.26,'#4c5b63','#202b31',.9);}
 if(boosting){g.fillStyle='#72eaff';g.beginPath();g.moveTo(-L,-5);g.lineTo(-L-17-iaVfxRand()*12,0);g.lineTo(-L,5);g.fill();}
}
let renderedClass='';
function buildVehicleCards(){
 const classes=document.getElementById('classCards');
 CLASS_KEYS.forEach(cl=>{let button=document.createElement('button');button.type='button';button.className='classcard';button.dataset.cl=cl;button.textContent=CLASSES[cl].label;button.onclick=()=>selectClass(cl);classes.append(button);});
 buildModelCards(VEHICLES[settings.vehicle]?.bodyClass||'coupe');
}
function buildModelCards(cl){
 if(renderedClass===cl)return;renderedClass=cl;
 const container=document.getElementById('carCards');container.replaceChildren();
 modelsOf(cl).forEach(key=>{const spec=VEHICLES[key],button=document.createElement('button');button.type='button';button.className='carcard';button.dataset.vehicle=key;button.setAttribute('aria-label',spec.model);let preview=document.createElement('canvas');preview.width=240;preview.height=106;button.append(preview);const name=document.createElement('span');name.textContent=spec.model;button.append(name);button.onclick=()=>selectVehicle(key);container.append(button);});
}
function suspensionSetting(key=settings.vehicle){return Math.max(0,Math.min(100,Number(settings.suspension?.[key]??50)));}
function updateVehicleCards(){
 const selected=VEHICLES[settings.vehicle]||VEHICLES.coupe;
 buildModelCards(selected.bodyClass);
 document.querySelectorAll('[data-cl]').forEach(b=>{const active=b.dataset.cl===selected.bodyClass;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});
 document.querySelectorAll('[data-vehicle]').forEach(b=>{let key=b.dataset.vehicle,g=b.querySelector('canvas').getContext('2d'),spec=VEHICLES[key];g.clearRect(0,0,240,106);g.save();g.translate(120,53);const s=Math.min(1.85,204/spec.length,85/(spec.width+9));g.scale(s,s);paintVehicle(g,spec,settings.color,100,true,false,false,false);g.restore();b.classList.toggle('selected',key===settings.vehicle);b.setAttribute('aria-pressed',String(key===settings.vehicle));});
 document.getElementById('carName').textContent=selected.model;
 document.getElementById('driveName').textContent=selected.drive+' · '+selected.driveLabel;
 const tune=suspensionSetting();document.getElementById('suspension').value=tune;document.getElementById('suspValue').textContent=tune+'%';
 document.getElementById('suspDesc').textContent=tune<34?'Мягкая · заметный крен и более плавная реакция':tune>66?'Жёсткая · меньше крена, цепче в повороте':'Средняя · баланс крена и сцепления';
 const metrics=[['Speed',Math.round(selected.speed/341*100)],['Turn',Math.round(selected.turn/3.28*100)],['Armor',Math.round(selected.armor/1.46*100)]];
 for(let [k,v] of metrics){document.getElementById('stat'+k).textContent=v;document.getElementById('stat'+k+'Bar').style.width=v+'%';}
}
function selectVehicle(key){if(!VEHICLES[key])return;settings.vehicle=key;settings.lastModel[VEHICLES[key].bodyClass]=key;persistSettings();updateVehicleCards();if(typeof player!=='undefined'&&player&&state!=='playing'&&state!=='pause'){player.spec=VEHICLES[key];player.marks=[];player.damageVersion=(player.damageVersion||0)+1;player.suspension=suspensionSetting(key)/100;}}
function selectClass(cl){if(!CLASSES[cl])return;let key=settings.lastModel[cl];selectVehicle(VEHICLES[key]?.bodyClass===cl?key:modelsOf(cl)[0]);}
function cycleVehicle(dir){let keys=modelsOf(VEHICLES[settings.vehicle].bodyClass),i=keys.indexOf(settings.vehicle);selectVehicle(keys[(i+dir+keys.length)%keys.length]);}
function cycleClass(dir){const i=CLASS_KEYS.indexOf(VEHICLES[settings.vehicle].bodyClass);selectClass(CLASS_KEYS[(i+dir+CLASS_KEYS.length)%CLASS_KEYS.length]);}

;

// extra-vehicles.js
'use strict';
Object.assign(CLASSES,{hatch:{label:'Хэтчбеки',drive:'FWD',driveLabel:'Передний'},budget:{label:'Бюджетные',drive:'RWD',driveLabel:'Задний'},special:{label:'Специальные',drive:'RWD',driveLabel:'Задний'}});
CLASS_KEYS.push('hatch','budget','special');
const extraModels=[
 ['206','hatch','Peugeot 206','p206','focus',74,32,.79,.77,300,410,3.22,.83,.61,.61,[-.90,.48],[-.74,.10],.30,.69],
 ['yaris','hatch','Toyota Yaris 2015','yaris','focus',67,33,.76,.74,282,389,3.32,1.04,.61,.61,[-.95,.53],[-.80,.16],.39,.59],
 ['pacer','hatch','AMC Pacer','pacer','tahoe',87,44,1.17,.96,264,341,2.75,1.02,.55,.58,[-.90,.42],[-.68,.11],.31,.56],
 ['vaz','budget','ВАЗ 2105','vaz','e30',82,31,.91,.85,270,335,2.95,.94,.53,.62,[-.59,.40],[-.39,.13],.29,.85],
 ['gaz','budget','ГАЗ-24-10','gaz','volvo',101,38,1.32,1.16,257,320,2.48,1.08,.55,.61,[-.56,.34],[-.41,.12],.23,.80],
 ['moskvich','budget','Москвич 412','moskvich','e30',80,33,.96,.91,260,326,2.84,.98,.54,.61,[-.56,.35],[-.42,.12],.24,.76],
 ['firetruck','special','Пожарная машина','firetruck','tahoe',146,53,2.7,1.65,217,242,1.90,1.8,.49,.66,[-.52,.78],[.19,.52],.60,.91],
 ['ambulance','special','Скорая помощь Type III','ambulance','hilux',115,45,1.65,1.27,247,293,2.25,1.6,.55,.64,[-.94,.64],[-.80,.36],.55,.84],
 ['schoolbus','special','Школьный автобус','schoolbus','tahoe',167,49,2.9,1.6,205,239,1.72,1.78,.51,.64,[-.95,.60],[-.89,.42],.55,.91]
];
for(const a of extraModels){const [key,cl,name,shape,engine,length,width,mass,armor,speed,accel,turn,height,bias,wb,cabin,roof,mirrors,corner]=a;model(key,cl,name,shape,engine,length,width,mass,armor,speed,accel,turn,height,bias,wb);VEHICLE_KEYS.push(key);modelShapes[shape]={outline:[[-1,-corner],[-.94,-.95],[-.70,-1],[.40,-1],[.78,-.94],[.97,-corner],[1,-corner*.82],[1,corner*.82],[.97,corner],[.78,.94],[.40,1],[-.70,1],[-.94,.95],[-1,corner]],cabin,roof,trunk:cabin[0]-.03,mirrors,belt:cl!=='hatch',style:cl==='hatch'?'round':'square'};}
function drawExtraDetails(g,spec,color){const L=spec.length/2,B=spec.width/2,k=spec.shape;function r(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}if(k==='p206'){for(let s of [-1,1]){r(-L+2,s>0?B*.61:-B*.82,5,B*.21,'#e55548');}}if(k==='yaris'){r(-L+3,-B*.62,6,B*1.24,'#1e3645');for(let s of [-1,1])r(-L+1,s>0?B*.71:-B*.91,8,B*.20,'#f2584b');}if(k==='pacer'){r(-L*.78,-B*.77,L*.30,B*1.54,'#3b5865');r(-L*.56,-B*.82,L*.06,B*1.64,'#adb5af');}if(['vaz','gaz','moskvich'].includes(k)){r(-L+1,-B*.77,2,B*1.54,'#babbb2');if(k==='gaz')r(L*.50,-B*.06,L*.42,B*.12,'#c2c6bc');}
 if(k==='firetruck'){r(-L*.91,-B*.84,L*1.2,B*1.68,'#9e242b');for(let i=0;i<4;i++){r(-L*.86+i*L*.26,-B*.77,L*.22,B*.42,'#88949b');r(-L*.86+i*L*.26,B*.35,L*.22,B*.42,'#88949b');}r(-L*.88,-5,L*1.14,10,'#28333a');for(let i=0;i<11;i++)r(-L*.85+i*L*.095,-7,2,14,'#c6ced0');r(L*.35,-B*.81,6,B*1.62,'#50c1ff');}
 if(k==='ambulance'){r(-L*.83,-B*.79,L*1.13,B*1.58,'#e0e6dc');r(-L*.54,-4,25,8,'#c33c3d');r(-L*.54+8,-12,8,24,'#c33c3d');r(L*.25,-B*.84,5,B*1.68,'#397cdd');for(let s of [-1,1])r(-L*.88,s>0?B*.79:-B*.92,L*1.22,B*.13,'#d64d45');}
 if(k==='schoolbus'){r(-L*.89,-B*.65,L*1.25,B*1.3,'#d5a53a');for(let i=0;i<7;i++){for(let s of [-1,1])r(-L*.88+i*L*.18,s>0?B*.66:-B*.88,L*.14,B*.22,'#2a4956');}for(let s of [-1,1])r(-L*.9,s>0?B*.90:-B*.96,L*1.4,2,'#1b2225');}
}
function dropCrate(c){let L=c.spec.length/2;looseParts.push({x:c.x-Math.cos(c.a)*(L+12),y:c.y-Math.sin(c.a)*(L+12),a:c.a,vx:c.vx*.4-Math.cos(c.a)*35,vy:c.vy*.4-Math.sin(c.a)*35,spin:1.5,w:19,h:17,color:'#9b7044',kind:'crate'});}
function iaDetachPickupBar(c){if(c.barDetached||c.spec.shape==='d21'||c.spec.bodyClass!=='pickup')return;c.barDetached=true;let x=-c.spec.length*.13;looseParts.push({x:c.x+Math.cos(c.a)*x,y:c.y+Math.sin(c.a)*x,a:c.a,vx:c.vx*.4,vy:c.vy*.4,spin:3,w:8,h:c.spec.width*.85,color:'#252b30',kind:'bar'});}
function tickVehicleExtras(c,dt){iaTickPanelTimers(c,dt);if(c.spec.bodyClass==='pickup'&&!(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))&&c.hp<=25&&!c.barDetached&&iaGameRand()<dt*.25)iaDetachPickupBar(c);for(let p of looseParts){if(p.kind==='crate'&&c.alive&&Math.hypot(c.vx,c.vy)>65&&Math.hypot(c.x-p.x,c.y-p.y)<c.spec.length*.41){p.broken=true;spark(p.x,p.y,14,'#ae8050',80);}}looseParts=looseParts.filter(p=>!p.broken);}
function drawVehicleExtras(g,c){const L=c.spec.length/2,B=c.spec.width/2;
 if(c.armorUntil>clock){const style={coupe:.78,sedan:.85,wagon:.93,suv:1,pickup:1.06,van:.99,hatch:.74,budget:.84,special:1.05}[c.spec.bodyClass]||.9;g.save();g.strokeStyle='#090e12';g.lineWidth=c.spec.bodyClass==='special'?6:4;g.beginPath();g.moveTo(L-7,-B*style);g.lineTo(L+8,-B*style);g.lineTo(L+12,-B*.5);g.lineTo(L+12,B*.5);g.lineTo(L+8,B*style);g.lineTo(L-7,B*style);g.stroke();g.strokeStyle='#4b5359';g.lineWidth=1.2;g.beginPath();g.moveTo(L+8,-B*style);g.lineTo(L+8,B*style);g.stroke();g.restore();}}

;

// blueprints.js
'use strict';
// Hand-traced proportions from the supplied top & side reference views.
// Coordinates stay in source-image geometry until the car is scaled into game units.
// This is original vector artwork; no watermarks, photographs or background graphics are embedded.
const BP={
 e30:{bounds:[175,430,159,257],left:true,outline:[[175,194],[176,182],[180,169],[186,163],[207,161],[235,160],[260,161],[280,162],[350,160],[382,159],[410,162],[426,165],[429,172],[430,207],[429,243],[426,251],[406,255],[382,256],[350,255],[280,253],[260,255],[234,256],[208,255],[186,251],[180,244],[176,232],[175,220]],
  hood:'M181 174 Q182 166 195 166 L239 167 Q245 178 245 207 Q245 235 239 249 L195 249 Q182 248 181 241 Z',
  cabin:'M242 168 Q266 164 284 166 L370 164 Q380 165 393 178 L395 236 Q381 249 370 250 L284 248 Q264 250 242 246 Q247 226 247 207 Q247 188 242 168 Z',
  front:'M246 170 Q259 168 280 177 L280 237 Q259 246 246 244 Q250 226 250 207 Q250 187 246 170 Z',
  rear:'M373 168 Q385 172 392 179 L392 235 Q385 242 373 246 L370 237 L370 177 Z',
  roof:'M280 177 Q325 173 370 177 L370 237 Q325 241 280 237 Q277 207 280 177 Z',
  sideUpper:'M248 168 Q270 163 284 166 L369 165 L381 171 L369 176 Q325 172 280 176 Z',
  sideLower:'M248 246 Q270 251 284 248 L369 250 L381 242 L369 238 Q325 242 280 238 Z',
  trunk:'M396 168 L422 170 L424 244 L396 247 Q397 207 396 168 Z',mirror:[264,162,10,6],door:[329],style:'classic',roofHeight:25,beltHeight:13},
 focus:{bounds:[187,498,133,256],left:true,outline:[[187,194],[188,178],[193,157],[204,145],[220,138],[242,135],[277,134],[336,134],[393,133],[444,135],[474,140],[488,148],[495,161],[498,184],[498,211],[495,233],[487,246],[470,252],[444,255],[393,256],[336,255],[277,255],[242,254],[220,251],[204,245],[193,233],[188,212],[187,200]],
  hood:'M196 166 Q215 153 246 149 Q252 147 254 153 Q246 194 254 236 Q248 243 238 242 Q213 238 196 225 Q190 194 196 166 Z',
  cabin:'M250 151 Q264 140 287 139 Q327 143 365 143 Q403 143 433 141 Q451 141 463 155 Q472 195 463 236 Q447 250 425 248 Q397 245 365 245 Q329 245 285 248 Q264 249 250 239 Q242 195 250 151 Z',
  front:'M254 153 Q267 145 282 149 Q300 153 315 159 Q309 194 315 232 Q296 238 282 241 Q266 245 254 236 Q246 195 254 153 Z',
  rear:'M414 157 Q437 152 455 157 Q462 195 455 232 Q438 237 414 232 Q419 196 414 157 Z',
  roof:'M315 159 Q364 151 414 157 Q419 194 414 232 Q364 239 315 232 Q309 195 315 159 Z',
  sideUpper:'M260 147 Q281 138 307 143 L418 143 Q444 141 458 151 L414 157 Q364 151 315 159 Q288 149 260 147 Z',
  sideLower:'M260 241 Q281 251 307 247 L418 247 Q444 249 458 239 L414 232 Q364 239 315 232 Q288 240 260 241 Z',
  trunk:'M466 151 Q482 153 488 163 Q496 193 488 226 Q482 237 466 240 Q473 194 466 151 Z',mirror:[283,135,11,9],door:[347,410],style:'round',roofHeight:26,beltHeight:14},
 caprice:{bounds:[2,359,174,305],left:true,outline:[[2,197],[5,180],[11,176],[95,175],[137,174],[189,174],[254,174],[348,176],[356,179],[359,240],[356,300],[348,304],[254,305],[189,305],[137,305],[95,304],[11,303],[5,298],[2,283]],
  hood:'M15 184 L110 184 Q104 207 104 239 Q104 269 110 296 L15 296 Q12 239 15 184 Z',
  cabin:'M110 181 L131 177 L248 177 L273 183 L276 297 L248 302 L131 302 L110 296 Q103 239 110 181 Z',
  front:'M113 183 L155 192 L155 287 L113 296 Q105 270 105 239 Q105 207 113 183 Z',
  rear:'M249 192 L273 182 L275 297 L249 287 Z',
  roof:'M155 192 L249 192 L249 287 L155 287 Q152 239 155 192 Z',
  sideUpper:'M117 181 L132 177 L245 177 L268 182 L249 191 L155 191 Z',
  sideLower:'M117 298 L132 302 L245 302 L268 297 L249 288 L155 288 Z',
  trunk:'M276 183 L348 182 L351 298 L276 298 Z',mirror:[128,178,10,7],door:[191,247],style:'box',roofHeight:29,beltHeight:15},
 squire:{bounds:[16,506,50,230],left:false,outline:[[16,64],[21,58],[43,55],[111,53],[210,51],[315,51],[420,52],[489,57],[498,63],[502,102],[506,138],[503,174],[498,218],[489,225],[420,229],[315,230],[210,229],[111,228],[43,226],[21,224],[16,219]],
  hood:'M346 60 L489 61 L498 139 L489 220 L346 223 Q364 185 362 139 Q364 99 346 60 Z',
  cabin:'M25 70 L46 61 L316 57 L346 60 Q362 99 362 139 Q362 181 346 222 L316 226 L46 220 L25 211 Z',
  front:'M298 76 L345 63 Q360 99 360 139 Q360 181 345 219 L298 209 Q305 179 305 139 Q305 100 298 76 Z',
  rear:'M29 83 L45 94 L45 192 L29 204 Z',
  roof:'M45 78 Q172 75 298 76 Q305 100 305 139 Q305 179 298 209 Q172 207 45 211 Z',
  sideUpper:'M28 75 L44 61 L316 57 L344 60 L298 76 L45 78 Z',
  sideLower:'M28 213 L44 220 L316 226 L344 222 L298 209 L45 211 Z',
  trunk:null,mirror:[318,52,15,8],door:[245,173],style:'wagon',roofHeight:32,beltHeight:16}
};
function bpCoordinate(b,x,y){const [x0,x1,y0,y1]=b.bounds;return [(b.left?-1:1)*(2*(x-x0)/(x1-x0)-1),2*(y-y0)/(y1-y0)-1];}
for(const [name,b] of Object.entries(BP)){
 const m=modelShapes[name];m.outline=b.outline.map(([x,y])=>bpCoordinate(b,x,y));
 m.mirrors=bpCoordinate(b,b.mirror[0],b.mirror[1])[0];m.beltHeight=b.beltHeight;m.roofHeight=b.roofHeight;
}
// E30: 759 mm front overhang, 996 rear, 2570 wheelbase.
// Focus II sedan: stock 195/65 R15 tyre, 2640 wheelbase.
Object.assign(VEHICLES.coupe,{axleOffset:.0548,wheelLength:12.1,wheelWidth:3.9});
Object.assign(VEHICLES.sedan,{axleOffset:.004,wheelLength:12.7,wheelWidth:3.9});
// Exact glazing boundaries and model-specific curves. Commands are ordinary Canvas paths.
function bpPath(g,source){const tokens=source.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g);let i=0;g.beginPath();while(i<tokens.length){const t=tokens[i++],n=()=>+tokens[i++];if(t==='M')g.moveTo(n(),n());else if(t==='L')g.lineTo(n(),n());else if(t==='Q')g.quadraticCurveTo(n(),n(),n(),n());else if(t==='C')g.bezierCurveTo(n(),n(),n(),n(),n(),n());else if(t==='Z')g.closePath();}}
function paintBlueprintVehicle(g,spec,color,hp,alive,flash,shadow,marks,bodyOnly){
 const b=BP[spec.shape],L=spec.length/2,B=spec.width/2,[x0,x1,y0,y1]=b.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2,sy=spec.width/(y1-y0),sx=spec.length/(x1-x0)*(b.left?-1:1),paint=alive?color:'#606468',dark=tint(paint,'black',.40),bright=tint(paint,'white',.38);
 function path(str,fill,stroke,sw=1.8){bpPath(g,str);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function ln(a,b,c,d,col,w=1.4){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();}
 function box(x,y,w,h,r,fill,stroke,sw=1.3){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}}
 function ell(x,y,rx,ry,fill,stroke){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke();}}
 function gradient(x,y,xx,yy,stops){let a=g.createLinearGradient(x,y,xx,yy);for(let [t,col]of stops)a.addColorStop(t,col);return a;}
 if(shadow){g.save();g.translate(2.3,3.9);bodyContour(g,spec,marks);g.fillStyle='#0008';g.fill();g.restore();}
 if(!bodyOnly){const w=iaWheelGeometry({spec});for(const x of [w.rear,w.front])for(const side of [-1,1]){const y=side*(x===w.front?w.frontTrack:w.rearTrack);g.beginPath();g.roundRect(x-w.len/2,y-w.w/2,w.len,w.w,1.5);g.fillStyle='#11161a';g.fill();}}
 g.save();if(marks.length){bodyContour(g,spec,marks);g.clip();}g.transform(sx,0,0,sy,-cx*sx,-cy*sy);
 const body=gradient(0,y0,0,y1,[[0,tint(paint,'black',.36)],[.06,bright],[.17,paint],[.37,tint(paint,'white',.14)],[.72,paint],[.94,dark],[1,tint(paint,'black',.57)]]);
 g.beginPath();b.outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=flash?'#fff':body;g.fill();g.strokeStyle='#0d1419';g.lineWidth=3;g.stroke();
 g.save();g.clip();
 const panels=gradient(x0,y0,x1,y1,[[0,tint(paint,'white',.36)],[.36,paint],[.70,tint(paint,'white',.10)],[1,dark]]);
 path(b.hood,panels,'#1c2d34b5',1.65);if(b.trunk)path(b.trunk,panels,'#17262d9a',1.5);
 // Long stamping creases follow the specific hood, never generalized roof rectangles.
 if(spec.shape==='e30'){ln(183,188,239,179,'#d4ebee65',1.5);ln(183,225,239,235,'#142b3478',1.3);ln(182,207,239,207,'#4054584d',.8);ln(189,169,241,169,'#cddbd670',1.1);ln(189,246,241,246,'#1c2931a0',1.1);}
 if(spec.shape==='focus'){path('M199 171 Q226 155 250 157',null,'#e5f4f3aa',1.6);path('M199 220 Q226 236 250 233',null,'#142b3477',1.6);}
 if(spec.shape==='caprice'){ln(15,198,108,205,'#d1e8e987',1.5);ln(15,281,108,272,'#1629318f',1.5);ln(15,239,104,239,'#192e355c',1.2);ln(280,188,345,188,'#d9e4e285',1.3);}
 if(spec.shape==='squire'){ln(362,139,493,139,'#9ba8a956',1.7);ln(358,82,490,70,'#d8e3df61',1.5);ln(358,198,490,211,'#101d2399',1.5);}
 const glass=gradient(x0,y0,x1,y1,[[0,'#9eb8c3'],[.18,'#344f5f'],[.38,'#10222d'],[.69,'#152b39'],[1,'#728c97']]);
 const frontglass=gradient(0,y0,0,y1,[[0,'#7896a6'],[.22,'#1b3445'],[.55,'#10232f'],[.82,'#233b4a'],[1,'#8baab7']]);
 path(b.cabin,'#0d1b23','#14222b',2.4);path(b.sideUpper,glass,'#8099a399',1.2);path(b.sideLower,glass,'#718d9b83',1.2);path(b.front,frontglass,'#0a151c',2);path(b.rear,glass,'#0c161c',2);
 const roof=gradient(0,y0,0,y1,[[0,tint(paint,'white',.42)],[.29,tint(paint,'white',.20)],[.54,paint],[.8,tint(paint,'black',.12)],[1,dark]]);
 path(b.roof,roof,'#0f222b',1.8);path(b.roof,null,'#e4f6ff54',.6);
 // Window pillars, shutlines, handles, cowl and authentic bumper lips.
 if(spec.shape==='e30'){
  for(const y of [166,243]){const s=y<207?1:-1;ln(329,y,329,y+s*11,'#19272e',3);ln(330,y+s*2,330,y+s*10,'#a8b9bc75',.75);ln(255,y-2*s,330,y-2*s,'#263943',1.0);ln(330,y-2*s,330,y+1*s,'#17282e',1.2);box(316,y-3*s,8,1.8,0.5,'#293c44');}
  ln(248,179,249,236,'#10202a',2.0);ln(248,207,253,184,'#84979b',1.0);ln(249,225,254,209,'#7d9297',1.0);
  // Narrow black front bumper edge and the BMW twin kidneys, independent of the lamps.
  path('M175 193 Q175 178 180 169 L184 166 L183 171 Q178 194 178 207 Q178 226 183 244 L184 249 L180 244 Q175 232 175 220 Z','#222a2e','#536468',.8);
  for(const y of [200,209]){box(177.6,y,3.2,7.2,1.2,'#1b2428','#b7c2c0',.85);ln(179,y+.8,179,y+6.2,'#808f91',.65);}
  path('M426 167 L429 176 L429 239 L426 250 L424 246 L426 239 L426 176 L424 170 Z','#242e34','#6b7779',.75);
 }else if(spec.shape==='focus'){
  for(const y of [140,249]){const s=y<195?1:-1;ln(347,y+3*s,347,y+17*s,'#1b2930',3.1);ln(410,y+2*s,414,y+10*s,'#26363e',2.0);ln(347,y-4*s,347,y+2*s,'#23333a',1.3);ln(410,y-3*s,410,y+2*s,'#263944',1.3);box(334,y-3*s,8,1.8,0.6,'#33474e');box(396,y-3*s,8,1.8,.6,'#33474e');}
  ln(253,159,252,233,'#13252e',2);ln(254,173,259,192,'#87989e',1);ln(254,215,259,232,'#87989e',1);
  // Upper grille as a small tapered inlet, not a full-width bumper panel.
  path('M188 182 Q188 194 188 207 L194 205 L194 184 Z','#26353b','#718389',.8);
  for(let y=185;y<206;y+=4)ln(189,y,193,y+2,'#819195',.7);
  path('M493 174 L497 184 L497 211 L493 223 L494 209 L494 187 Z','#4c5c64','#28383f',.8);
 }

 if(spec.shape==='squire'){for(let y of [101,128,155,182]){ln(54,y,218,y+1,'#19272b',2.8);ln(54,y-.8,218,y+.2,'#e6edebcf',1.65);}ln(229,78,229,209,'#44565c7a',3.5);}
 // Narrow bumpers, headlight lens assemblies and rear light shapes specific to the view.
 if(spec.shape==='e30'){
  for(let y of [170,232])box(422,y,6,17,1,'#b73430','#6c312e');box(427,168,2,78,1,'#b6c2c5');
 }else if(spec.shape==='focus'){
  path('M488 149 Q496 156 496 171 L490 167 L479 145 Z','#dc4039','#652d2e',1.2);path('M488 242 Q496 235 496 220 L490 224 L479 246 Z','#dc4039','#652d2e',1.2);
 }else if(spec.shape==='caprice'){
  for(let y of [181,264])box(348,y,8,33,1,'#cd3c33','#70312d',1.2);box(355,181,3,117,1,'#bec8c9');
 }else{for(let y of [67,190])box(19,y,7,25,1,'#e3493c','#7d3331');box(16,62,7,157,1.5,'#aebbbc','#253238');}
 g.restore();g.restore();g.save();g.transform(sx,0,0,sy,-cx*sx,-cy*sy);
 // Door mirrors outside trace; body-coloured housing with thin reflected glass.
 let [mx,my,mw,mh]=b.mirror;for(let side of [-1,1]){let y=side<0?my-mh:2*cy-my;box(mx-mw/2,y,mw,mh+3,2.5,paint,'#16252d');ln(mx-mw*.3,y+2,mx+mw*.32,y+2,'#bbd1da',1.1);}
 g.restore();
 g.save();bodyContour(g,spec,marks);g.clip();drawDamage(g,marks);drawGlassCracks(g,spec,marks);if(!alive){g.fillStyle='#161e2440';g.fillRect(-L,-B,spec.length,spec.width);}g.restore();if(marks.length){bodyContour(g,spec,marks);g.lineWidth=.65;g.strokeStyle='#1a252a';g.stroke();}
}

;

// 180sx-art.js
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
 const p=(x,y)=>dentPoint(x*L,y*B,marks);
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
 g.save();iaBumperCut(g,s,marks);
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
 g.restore();
 if(!bodyOnly)ia180sxBumperTop(g,{spec:s,color,alive,marks},null);
}
// Model-specific visible fascia, projected on the same sprung geometry as
// the original endFace. A front beam is still emitted by sv32Emitters but
// the concealed pop-up lamp never draws a floating white dot.
function ia180sxFascia(g,c,d,front){
 const part=ia180sxBumperParts[front?'front':'rear'];
 const {L,B,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const p=(y,z,depth=0)=>{const [px,py]=dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]);return project(px,py,z);};
 const col=c.alive?c.color:'#55595c';
 const poly=(pts,fill,stroke='#1c2429',sw=.42)=>{g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...p(y,z,k||0)):g.moveTo(...p(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const z0=rocker+.35,z1=belt-.35; // Attached; no independent health/detach logic yet.
 const grd=g.createLinearGradient(...p(0,z0,1.5),...p(0,z1));grd.addColorStop(0,tint(col,'black',.51));grd.addColorStop(.3,tint(col,'black',.12));grd.addColorStop(.75,col);grd.addColorStop(1,tint(col,'white',.22));
 const seamZ=belt-part.fasciaDrop;
 // Upper fascia remains attached to the shell; lower bumper is independently drawn.
 poly([[-1,seamZ,.3],[1,seamZ,.3],[1,z1,0],[-1,z1,0]],grd);
 poly([[-.98,z0,2],[.98,z0,2],[1,seamZ,.3],[-1,seamZ,.3]],grd);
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
  const points=[at(-.972,side*.47),at(-.972,side*.78),at(-.918,side*.78),at(-.918,side*.47)];
  if(hazard||brake>.05){g.save();g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
  const a=at(-.97,side*.64),b=at(-.916,side*.64),grad=g.createLinearGradient(...a,...b);
  grad.addColorStop(0,hazard?'#f59a36':'#ff4a35');grad.addColorStop(.47,hazard?'#ffd068':'#ff9a70');grad.addColorStop(1,hazard?'#ac5428':'#921c20');
  g.globalAlpha=hazard?.9:.55+.45*brake;g.fillStyle=grad;g.fillRect(-L*1.4,-B*3,L*2.8,B*6);g.restore();}
  if(hazard){const pts=[at(.927,side*.73),at(.958,side*.64),at(.97,side*.64),at(.939,side*.73)];g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle='#ffaa43';g.fill();}
  if(reverse){const pts=[at(-.972,side*.22),at(-.972,side*.39),at(-.936,side*.39),at(-.936,side*.22)];g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle='#e2e5cc';g.fill();}
 }
}

// Two independently rendered, fixed visual parts. Their local cutlines are
// stable IDs for a later bumper-damage feature; no new HP or collision state.
const ia180sxBumperParts=Object.freeze({
 front:{id:'180sx.frontBumper',seam:.925,fasciaDrop:4.2,points:[[.925,-.80],[.975,-.70],[1,-.51],[1,.51],[.975,.70],[.925,.80]]},
 rear:{id:'180sx.rearBumper',seam:-.975,fasciaDrop:4.2,points:[[-.975,-.855],[-.986,-.84],[-1,-.70],[-1,.70],[-.986,.84],[-.975,.855]]}
});
function ia180sxBumperTop(g,c,d){return iaSharedBumperTop(g,c,d);}
function ia180sxLegacyBumperTop(g,c,d){
 const L=c.spec.length/2,B=c.spec.width/2,col=c.alive?c.color:'#55595c';
 g.save();if(d)g.transform(d.cp,-d.sp*d.sr,0,d.cr,-d.sp*(d.belt-d.lift),-d.cp*d.sr*(d.belt-d.lift));
 for(const part of Object.values(ia180sxBumperParts)){
  const points=part.points.map(([x,y])=>dentPoint(x*L,y*B,c.marks||[]));
  g.save();g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();
  const grad=g.createLinearGradient(0,-B,0,B);grad.addColorStop(0,tint(col,'black',.4));grad.addColorStop(.18,tint(col,'white',.27));grad.addColorStop(.50,col);grad.addColorStop(.90,tint(col,'black',.25));grad.addColorStop(1,tint(col,'black',.45));
  g.fillStyle=grad;g.fill();g.strokeStyle='#20262b';g.lineWidth=.46;g.stroke();g.clip();
  const x=part.seam*L;g.strokeStyle='#dbe2e355';g.lineWidth=.55;g.beginPath();g.moveTo(x,-B*.85);g.lineTo(x,B*.85);g.stroke();
  if(part.id.includes('front'))for(const side of [-1,1]){g.strokeStyle='#85604b';g.lineWidth=.6;g.beginPath();g.moveTo(.94*L,side*.72*B);g.lineTo(.963*L,side*.64*B);g.stroke();}
  // Reuse existing body impact artwork while the parts are attached.
  drawDamage(g,c.marks||[]);g.restore();
 }
 g.restore();
}

// Pop-ups: the lens is an actual upright front face of the raised wedge.
// The top is painted metal; side triangles are opaque, never emissive.
const ia180sxPopState=new WeakMap();
function ia180sxPopLift(c,now=performance.now()){
 const want=c.alive&&!c.lightsOff?1:0;let a=ia180sxPopState.get(c);
 if(!a){a={value:want,time:now};ia180sxPopState.set(c,a);return a.value;}
 const dt=Math.max(0,Math.min(100,now-a.time));a.time=now;
 a.value=clamp(a.value+Math.sign(want-a.value)*dt/240,0,1);
 if(Math.abs(want-a.value)<.015)a.value=want;
 return a.value;
}
function ia180sxPopGeometry(c,d,side,lift=ia180sxPopLift(c)){
 const {L,B,belt}=d,hinge=.735*L,closed=.916*L,span=closed-hinge,angle=lift*.63;
 const front=hinge+span*Math.cos(angle),z=belt+span*Math.sin(angle),inner=side*.36*B,outer=side*.72*B;
 const point=(x,y,z)=>{const p=dentPoint(x,y,c.marks||[]);return [p[0],p[1],z];};
 return {hinge,closed,front,z,belt,inner,outer,
  A:point(hinge,inner,belt),B:point(hinge,outer,belt),C:point(front,outer,z),D:point(front,inner,z),
  E:point(front,inner,belt),F:point(front,outer,belt),
  recess:[point(hinge,inner,belt),point(hinge,outer,belt),point(closed,outer,belt),point(closed,inner,belt)]};
}
function ia180sxLampOrigin(c,d,side){
 const q=ia180sxPopGeometry(c,d,side);const p=dentPoint(q.front,(q.inner+q.outer)/2,c.marks||[]);
 return d.project(...p,(q.z+q.belt)/2);
}
function ia180sxDrawPopups(g,c,d,now){
 const lift=ia180sxPopLift(c,now);if(lift<.015)return;
 const col=c.alive?c.color:'#55595c';
 const project=p=>d.project(...p);
 const face=(pts,fill,stroke='#252d30',w=.42)=>{g.beginPath();pts.map(project).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const area=pts=>{const p=pts.map(project);return p.reduce((v,a,i)=>{const b=p[(i+1)%p.length];return v+a[0]*b[1]-a[1]*b[0];},0)/2;};
 for(const side of [-1,1]){
  const q=ia180sxPopGeometry(c,d,side,lift),{A,B,C,D,E,F}=q;
  face(q.recess,'#10161a','#343a3d',.4);
  // The exposed side face depends on suspension roll.
  const i=[A,D,E],o=[B,F,C];
  if(Math.abs(area(i))>.04&&area(i)*side<0)face(i,tint(col,'black',.44));
  if(Math.abs(area(o))>.04&&area(o)*side<0)face(o,tint(col,'black',.27));
  // Front face only appears if the front-facing plane is visible.
  if(d.pitch>.008&&Math.abs(area([E,F,C,D]))>.05){
   face([E,F,C,D],'#242b2e');const mid=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
   const lowerA=mid(E,D,.16),lowerB=mid(F,C,.16),upperA=mid(E,D,.88),upperB=mid(F,C,.88);
   const lens=[mid(lowerA,lowerB,.09),mid(lowerA,lowerB,.91),mid(upperA,upperB,.91),mid(upperA,upperB,.09)];
   face(lens,c.alive&&!c.lightsOff?'#e5edf0':'#89989e','#3d4a50',.3);
  }
  const a=project(A),b=project(C),grad=g.createLinearGradient(...a,...b);grad.addColorStop(0,tint(col,'white',.20));grad.addColorStop(1,tint(col,'black',.09));
  face([A,B,C,D],grad,'#222a30',.46);
 }
}

;

// stagea-art.js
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
function iaStageaFascia(g,c,d,front,opticalPass=false){
 let details=false,useLens=false;
 const {L,B,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const p=(y,z,depth=0)=>{const [px,py]=dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]);return project(px,py,z);};
 const col=c.alive?c.color:'#55595c',z0=rocker+.35,z1=belt-.35;
 const poly=(pts,fill,stroke='#1c2429',sw=.42)=>{const isOptic=front&&details&&Math.min(...pts.map(p=>p[1]))>=iaLegacyOptics(c,d).bottom-.015&&fill!==col&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))<1.6;if(opticalPass!==isOptic)return;useLens=isOptic;g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...p(y,z,k||0)):g.moveTo(...p(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}};
 const grd=g.createLinearGradient(...p(0,z0,1.5),...p(0,z1));grd.addColorStop(0,tint(col,'black',.46));grd.addColorStop(.3,tint(col,'black',.10));grd.addColorStop(.75,col);grd.addColorStop(1,tint(col,'white',.23));
 const cut=belt-4.2;poly([[-1,cut,.3],[1,cut,.3],[1,z1,0],[-1,z1,0]],grd);poly([[-.98,z0,2],[.98,z0,2],[1,cut,.3],[-1,cut,.3]],grd);
 if(front){details=true;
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

  if(hazard||c.alive&&brake>.05)face([[-.986,side*.34],[-.986,side*.83],[-.949,side*.83],[-.949,side*.34]],hazard?'#f0a148':brake>.5?'#ff8b71':'#d44b3d');
  if(reverse)face([[-.979,side*.14],[-.979,side*.28],[-.944,side*.28],[-.944,side*.14]],'#e2e5cc');
 }
}

;

// hilux-art.js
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
function iaHiluxFascia(g,c,d,front,opticalPass=false){
 let details=false,useLens=false;
 const {L,B,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const p=(y,z,depth=0)=>project(...dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]),z);
 const col=c.alive?c.color:'#55595c',z0=rocker+.25,z1=belt-.35,cut=belt-4.5;
 const poly=(pts,fill,stroke='#1c2429',sw=.42)=>{const isOptic=front&&details&&Math.min(...pts.map(p=>p[1]))>=iaLegacyOptics(c,d).bottom-.015&&fill!==col&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))<1.6;if(opticalPass!==isOptic)return;useLens=isOptic;g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...p(y,z,k||0)):g.moveTo(...p(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}};
 poly([[-.98,cut,.3],[.98,cut,.3],[1,z1,0],[-1,z1,0]],col);
 poly([[-.94,z0,1.8],[.94,z0,1.8],[1,cut,.3],[-1,cut,.3]],'#424e54');
 if(front){details=true;poly([[-.48,z1-3.5,.2],[.48,z1-3.5,.2],[.48,z1-.9,.15],[-.48,z1-.9,.15]],'#112027','#9fa7a7',.6);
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

  if(hazard||c.alive&&brake>.05)face([[-.965,side*.78],[-.965,side*.91],[-.934,side*.91],[-.934,side*.78]],hazard?'#ffab49':'#ff7155');
  if(reverse)face([[-.965,side*.66],[-.965,side*.75],[-.934,side*.75],[-.934,side*.66]],'#e6e8d9');
 }
}

;

// f250-art.js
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

  path(()=>{M(.937,side*.57);T(.963,side*.57);T(.963,side*.91);T(.937,side*.91);},'#b6c3c5','#3a464c',.45);
  line([[.942,side*.60],[.942,side*.86]],'#e3e8e3',.43);
  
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
function iaF250Fascia(g,c,d,front,opticalPass=false){
 let details=false,useLens=false;
 const {L,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const pt=(y,z,depth=0)=>project(...dentPoint(x-sign*depth,y*widthAt(x-sign*depth),c.marks||[]),z);
 const col=c.alive?c.color:'#55595c',low=Math.max(rocker+.4,belt-6.4),high=belt-.25,cut=low+2.15;
 const poly=(pts,fill,stroke='#253139',sw=.43)=>{const isOptic=front&&details&&Math.min(...pts.map(p=>p[1]))>=iaLegacyOptics(c,d).bottom-.015&&fill!==col&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))<1.6;if(opticalPass!==isOptic)return;useLens=isOptic;g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...pt(y,z,k||0)):g.moveTo(...pt(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const chrome=g.createLinearGradient(...pt(0,low),...pt(0,cut));chrome.addColorStop(0,'#617179');chrome.addColorStop(.45,'#adbabd');chrome.addColorStop(.77,'#e0e5e2');chrome.addColorStop(1,'#87969b');
 poly([[-1,cut,.25],[1,cut,.25],[1,high,0],[-1,high,0]],col);
 poly([[-.96,low,.9],[.96,low,.9],[.98,cut,.35],[-.98,cut,.35]],chrome);
 poly([[-.17,low+.45,.75],[.17,low+.45,.75],[.17,low+1.6,.65],[-.17,low+1.6,.65]],'#343e43');
 if(front){details=true;const z=cut+.15;
  poly([[-.55,z,.15],[.55,z,.15],[.55,high-.8,.08],[-.55,high-.8,.08]],'#30393c','#b0bcbf',.7);
  for(const y of [-.28,.28])poly([[y-.018,z,.13],[y+.018,z,.13],[y+.018,high-.8,.07],[y-.018,high-.8,.07]],'#c0cbcb',null);
  for(const zz of [z+.8,z+1.65])poly([[-.53,zz,.10],[.53,zz,.10],[.53,zz+.28,.09],[-.53,zz+.28,.09]],'#a7b2b5',null);
  for(const side of [-1,1]){poly([[side*.57,z,.12],[side*.94,z,.12],[side*.94,high-.8,.08],[side*.57,high-.8,.08]],c.alive&&!c.lightsOff?'#eef1e6':'#adb9bc');poly([[side*.57,z,.12],[side*.94,z,.12],[side*.94,z+.7,.10],[side*.57,z+.7,.10]],'#b68539');}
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

  if(hazard||c.alive&&brake>.05)face([[-.97,side*.80],[-.97,side*.94],[-.934,side*.94],[-.934,side*.80]],hazard?'#ffb65b':'#ff7259');
  if(reverse)face([[-.97,side*.74],[-.97,side*.82],[-.934,side*.82],[-.934,side*.74]],'#e9ebe2');
 }
}

;

// d21-art.js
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
 const box=grad([[0,'#30383c'],[.17,'#535a5d'],[.42,'#737b7d'],[.75,'#515b60'],[1,'#353b3f']]);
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
 for(let y=-.63;y<=.63;y+=.14){line([[-.919,y],[-.265,y]],'#30383b',.60);line([[-.919,y-.028],[-.265,y-.028]],'#899295',.38);}
 for(const side of [-1,1]){
  path(()=>{M(-.76,side*.75);T(-.76,side*.55);Q(-.75,side*.47,-.68,side*.47);T(-.46,side*.47);Q(-.385,side*.47,-.385,side*.55);T(-.385,side*.75);},'#596367','#283137',.46);
  line([[-.945,side*.85],[-.227,side*.85]],tint(c,side<0?'white':'black',.29),.57);
  path(()=>{M(-.965,side*.77);T(-.929,side*.77);T(-.929,side*.97);T(-.965,side*.95);},'#783a37','#282d30',.43);
  line([[-.955,side*.87],[-.935,side*.87]],'#a97432',.48);
 }
 line([[-.947,-.74],[-.947,.74]],'#252f34',.65);line([[-.945,-.14],[-.945,.14]],'#9ca7ab',.54);
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(marks.length){bodyContour(g,s,marks);g.strokeStyle='#263138';g.lineWidth=.48;g.stroke();}g.restore();
 if(!bodyOnly)iaSharedBumperTop(g,{spec:s,color,alive,marks});
}
function iaD21Fascia(g,c,d,front,opticalPass=false){
 let details=false,useLens=false;
 const {L,belt,rocker,widthAt,project}=d,sign=front?1:-1,x=sign*L;
 const pt=(y,z,dep=0)=>project(...dentPoint(x-sign*dep,y*widthAt(x-sign*dep),c.marks||[]),z);
 const col=c.alive?c.color:'#55595c',high=belt-.2,cut=high-3.6,low=Math.max(rocker+.4,cut-3.4);
 const poly=(pts,fill,stroke='#243036',sw=.42)=>{const isOptic=front&&details&&Math.min(...pts.map(p=>p[1]))>=iaLegacyOptics(c,d).bottom-.015&&fill!==col&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))<1.6;if(opticalPass!==isOptic)return;useLens=isOptic;g.beginPath();pts.forEach(([y,z,k],i)=>i?g.lineTo(...pt(y,z,k||0)):g.moveTo(...pt(y,z,k||0)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const bumper=g.createLinearGradient(...pt(0,low),...pt(0,cut));bumper.addColorStop(0,'#293337');bumper.addColorStop(.52,'#586165');bumper.addColorStop(1,'#737c7d');
 poly([[-.99,cut,.23],[.99,cut,.23],[1,high,0],[-1,high,0]],col);
 poly([[-.95,low,1.1],[.95,low,1.1],[1,cut,.23],[-1,cut,.23]],bumper);
 if(front){details=true;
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

  if(hazard||c.alive&&brake>.05)face([[-.964,side*.79],[-.964,side*.94],[-.932,side*.94],[-.932,side*.79]],hazard?'#ffb45b':'#ff765f');
  if(reverse)face([[-.964,side*.73],[-.964,side*.79],[-.932,side*.79],[-.932,side*.73]],'#ecefe4');
 }
}

;

// econoline-art.js
'use strict';
// 1986 E-series regular cargo van, long 138-inch wheelbase. Original top
// artwork anchored to the supplied four-view blueprint, not a generic van.
modelShapes.econoline={outline:[[-1,-.87],[-.98,-.96],[-.92,-1],[.72,-1],[.88,-.97],[.98,-.89],[1,-.79],[1,.79],[.98,.89],[.88,.97],[.72,1],[-.92,1],[-.98,.96],[-1,.87]],cabin:[-.985,.64],roof:[-.925,.43],trunk:-.98,mirrors:.48,beltHeight:17.8,roofHeight:36,belt:true};
function iaVanPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c',pt=(x,y)=>dentPoint(x*L,y*B,marks);
 const M=(x,y)=>g.moveTo(...pt(x,y)),T=(x,y)=>g.lineTo(...pt(x,y)),Q=(x,y,a,b)=>g.quadraticCurveTo(...pt(x,y),...pt(a,b));
 const path=(fn,fill,stroke='#202a30',sw=.55)=>{g.beginPath();fn();g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
 const line=(pts,col,w=.45)=>{g.beginPath();pts.forEach((p,i)=>i?T(...p):M(...p));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const q=g.createLinearGradient(0,-B,0,B);for(const [i,k] of stops)q.addColorStop(i,k);return q;};
 const paint=grad([[0,tint(c,'black',.4)],[.065,tint(c,'white',.30)],[.20,tint(c,'white',.11)],[.52,c],[.85,tint(c,'black',.08)],[.96,tint(c,'black',.3)],[1,tint(c,'black',.55)]]);
 const glass=grad([[0,'#63747e'],[.21,'#374952'],[.46,'#17232b'],[.77,'#26383e'],[1,'#657780']]);
 if(shadow){g.save();g.translate(2.5,4.6);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [-L*s.wheelbase,L*s.wheelbase])for(const side of [-1,1]){g.fillStyle='#14191d';g.beginPath();g.roundRect(x-9,side<0?-B+1:B-8,18,7,2);g.fill();}
 // Large truck-style mirrors on slender support arms.
 for(const side of [-1,1]){line([[.51,side*.94],[.43,side*1.20]],'#7e8a8d',.72);path(()=>{M(.41,side*1.10);T(.47,side*1.10);T(.48,side*1.25);T(.42,side*1.25);},'#59666d','#19242a',.56);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#172329';g.lineWidth=.8;g.stroke();bodyContour(g,s,marks);g.clip();
 // Short rectangular hood, broad cowl, squared headlamps, full-width grille.
 path(()=>{M(.64,-.88);T(.91,-.86);Q(.95,-.83,.95,-.72);T(.95,.72);Q(.95,.83,.91,.86);T(.64,.88);},paint,'#263139',.62);
 for(const side of [-1,1]){
  line([[.67,side*.66],[.81,side*.70],[.92,side*.77]],tint(c,side<0?'white':'black',.24),.48);
  path(()=>{M(.932,side*.66);T(.957,side*.66);T(.957,side*.88);T(.932,side*.88);},'#c2d1d2','#293237',.4);
  path(()=>{M(.967,side*.80);T(.967,side*.92);T(.932,side*.92);T(.932,side*.80);},'#b48a45','#383b38',.32);
 }
 path(()=>{M(.933,-.64);T(.953,-.64);T(.953,.64);T(.933,.64);},'#263238','#828e90',.45);
 path(()=>{M(.62,-.82);T(.65,-.82);T(.65,.82);T(.62,.82);},'#2a353a','#111c23',.35);
 for(let y=-.74;y<.75;y+=.075)line([[.626,y],[.645,y]],'#9ca5a84d',.38);
 // Windshield, only cab side windows; the cargo side panels are solid metal.
 path(()=>{M(.43,-.83);T(.615,-.90);Q(.645,0,.615,.90);T(.43,.83);},glass,'#152128',.72);
 line([[.605,-.72],[.605,.72]],'#a1b5bf77',.48);
 for(const side of [-1,1]){
  path(()=>{M(.14,side*.85);T(.43,side*.85);T(.595,side*.95);T(.14,side*.95);},glass,'#19262d',.55);
  line([[.45,side*.86],[.49,side*.95]],'#2d3940',.72);
  for(const door of doorsFor(s,side)){let a=door.front*2,b=door.rear*2;line([[a,side*.89],[a,side*.98],[b,side*.98],[b,side*.89]],'#28353b',.52);line([[b+.022,side*.95],[b+.075,side*.95]],'#838d90',.70);}
 }
 // Broad uninterrupted roof, rounded gutters, rear door seams and narrow lamps.
 path(()=>{M(-.925,-.84);Q(-.95,-.70,-.95,-.63);T(-.95,.63);Q(-.95,.70,-.925,.84);T(.43,.84);T(.43,-.84);},paint,'#303b40',.63);
 for(const side of [-1,1]){
  line([[-.90,side*.80],[.405,side*.80]],tint(c,side<0?'white':'black',.27),.53);
  for(const y of [.43,.57])line([[-.83,side*y],[.34,side*y]],tint(c,side<0?'white':'black',.095),.4);
  path(()=>{M(-.969,side*.81);T(-.935,side*.81);T(-.935,side*.94);T(-.969,side*.94);},'#83433e','#293237',.43);
 }
 line([[-.968,-.76],[-.968,.76]],'#313c40',.65);line([[-.95,0],[-.98,0]],'#1c292e',.59);
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(!bodyOnly)iaSharedBumperTop(g,{spec:s,color,alive,marks});
}
function iaVanFascia(g,c,d,front,opticalPass=false){
 let details=false,useLens=false;
 const {L,B,belt,roof,rocker,project}=d,sign=front?1:-1,x=sign*L,col=c.alive?c.color:'#55595c',p=(y,z,k=0)=>project(...dentPoint(iaEndStation(d,front,y)-sign*k,y*B,c.marks||[]),z);
 const poly=(pts,fill,stroke='#233039',w=.48)=>{const isOptic=front&&details&&Math.min(...pts.map(p=>p[1]))>=iaLegacyOptics(c,d).bottom-.015&&fill!==col&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))<1.6;if(opticalPass!==isOptic)return;useLens=isOptic;g.beginPath();for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.max(1,Math.ceil(Math.abs(a[0]-b[0])*18));for(let j=0;j<n;j++){const t=j/n,q=a.map((v,k)=>v+(b[k]-v)*t),z=p(...q);i||j?g.lineTo(...z):g.moveTo(...z);}}g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const rect=(a,b,z,h,fill,depth=0)=>poly([[a,z,depth],[b,z,depth],[b,z+h,depth],[a,z+h,depth]],fill);
 const z=rocker+1.2,bumper=g.createLinearGradient(...p(0,z),...p(0,z+3.8));bumper.addColorStop(0,'#526166');bumper.addColorStop(.5,'#d9e0dd');bumper.addColorStop(1,'#76858a');
 const high=front?belt:roof-1.1,top=front?belt-0.3:roof-2;
 poly([[-.93,z+2.6,.55],[.93,z+2.6,.55],[.97,top,.8],[.78,high,1],[0,high,1],[-.78,high,1],[-.97,top,.8]],col);
 rect(-.93,.93,z,3.2,bumper,.35);
 if(front){details=true;
  rect(-.89,.89,z+5.4,7.3,'#29343a',.5);
  for(let k=0;k<5;k++)rect(-.52,.52,z+6+k*1.12,.27,'#76848a',.40);
  for(const side of [-1,1]){let a=side<0?-.84:.58,b=side<0?-.58:.84;rect(a,b,z+8.5,3.7,'#d1e1e2',.35);rect(a,b,z+5.8,1.8,'#b68943',.35);}
 }else if((c.panels?.rear||0)<2){
  for(const side of [-1,1]){let a=side<0?-.75:.065,b=side<0?-.065:.75;rect(a,b,roof-14,9.6,'#263941',1.0);rect(a+.045,b-.045,roof-13,7.8,'#3f535d',.95);}
  rect(-.008,.008,z+4,roof-z-6,'#282f33',.7);rect(.06,.19,belt-1,.7,'#9aa6aa',.5);rect(-.40,-.08,z+4.2,2.4,'#828b8c',.5);
 }
 if(!front)for(const side of [-1,1]){let a=side<0?-.94:.83,b=side<0?-.83:.94;rect(a,b,belt-5,6.4,'#873c3b',.3);rect(a,b,belt-5,1.4,'#b2b8b5',.3);}
}
function iaVanLamps(g,c,now,d){
 const {L,B,belt,project}=d,brake=c.brakeLights||0,reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3,hazard=!c.alive&&Math.floor(now/450)%2===0;
 const shape=(x,y,w,h,fill)=>{g.beginPath();[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]].forEach(([a,b],i)=>{const p=project(...dentPoint(a*L,b*B,c.marks||[]),belt);i?g.lineTo(...p):g.moveTo(...p);});g.closePath();g.fillStyle=fill;g.fill();};
 for(const side of [-1,1]){

  if(brake>.05||hazard)shape(-.95,side*.88,.013,.055,hazard?'#eeb456':'#ff7568');
  if(reverse)shape(-.95,side*.79,.010,.025,'#e3eae7');
 }
}

;

// vanette-art.js
'use strict';
// Original 2002 Nissan Vanette SK-series four-view reference.
modelShapes.vanette={outline:[[-1,-.77],[-.98,-.90],[-.91,-.98],[-.76,-1],[.69,-1],[.85,-.96],[.95,-.86],[.99,-.68],[1,-.48],[1,.48],[.99,.68],[.95,.86],[.85,.96],[.69,1],[-.76,1],[-.91,.98],[-.98,.90],[-1,.77]],cabin:[-.985,.82],roof:[-.79,.51],trunk:-.98,mirrors:.70,beltHeight:15.5,roofHeight:32.5,belt:true};
function iaVanettePaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c',pt=(x,y)=>dentPoint(x*L,y*B,marks);
 const path=(pts,fill,stroke='#26323a',w=.48)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const line=(pts,stroke,w=.45)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const q=g.createLinearGradient(0,-B,0,B);for(const [v,k] of stops)q.addColorStop(v,k);return q;};
 const paint=grad([[0,tint(c,'black',.38)],[.08,tint(c,'white',.30)],[.21,tint(c,'white',.12)],[.55,c],[.87,tint(c,'black',.12)],[.98,tint(c,'black',.4)],[1,tint(c,'black',.52)]]);
 const glass=grad([[0,'#6d8991'],[.15,'#455e68'],[.42,'#1b2b33'],[.78,'#2e444c'],[1,'#70898f']]);
 if(shadow){g.save();g.translate(2.4,4.2);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [-L*s.wheelbase,L*s.wheelbase])for(const a of [-1,1]){g.fillStyle='#14191d';g.beginPath();g.roundRect(x-7.5,a<0?-B+1:B-6.8,15,6,1.8);g.fill();}
 for(const a of [-1,1]){line([[.72,a*.90],[.69,a*1.17]],'#263239',1.05);path([[.67,a*1.11],[.77,a*1.11],[.78,a*1.30],[.68,a*1.30]],'#39484f','#152127',.54);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#172329';g.lineWidth=.7;g.stroke();bodyContour(g,s,marks);g.clip();
 // Short nose with wraparound rectangular lamp clusters, sculpted bumper shoulders.
 path([[.82,-.88],[.88,-.81],[.94,-.66],[.95,.66],[.88,.81],[.82,.88]],paint,'#2d3c43',.52);
 for(const a of [-1,1]){
  path([[.85,a*.57],[.93,a*.64],[.94,a*.77],[.87,a*.91],[.83,a*.91]],'#bccdd1','#32434b',.48);
  path([[.87,a*.87],[.89,a*.91],[.83,a*.95],[.80,a*.91]],'#ad8245','#323c3f',.34);
  line([[.86,a*.60],[.92,a*.69]],'#ecf2ed',.53);
  line([[.81,a*.96],[.49,a*.96],[.17,a*.98],[-.21,a*.98],[-.70,a*.97]],'#273239',.60);
 }
 path([[.51,-.82],[.78,-.93],[.82,-.72],[.82,.72],[.78,.93],[.51,.82]],glass,'#16252d',.68);
 // Three distinct glass areas along each side; narrow pillars and sliding rails.
 for(const a of [-1,1]){
  for(const [f,b] of [[.51,.18],[.13,-.35],[-.40,-.75]])path([[f,a*.86],[b,a*.86],[b-.012,a*.958],[f+.02,a*.958]],glass,'#23343c',.47);
  path([[.76,a*.91],[.51,a*.86],[.19,a*.86],[.19,a*.958],[.54,a*.968]],glass,'#20313b',.45);
  for(const door of doorsFor(s,a)){const f=door.front*2,b=door.rear*2;line([[f,a*.93],[f,a*.99],[b,a*.99],[b,a*.92]],'#26343c',.52);line([[b+.032,a*.95],[b+.082,a*.95]],'#9aa5a5',.75);}
  line([[-.73,a*.91],[-.39,a*.91],[-.10,a*.91]],'#21323b',.65);
 }
 path([[-.79,-.87],[-.83,-.78],[-.83,.78],[-.79,.87],[.51,.87],[.51,-.87]],paint,'#2b3a42',.62);
 // Stamped roof ribs only at the rear, as on the supplied blueprint.
 for(let y=-.59;y<=.60;y+=.235){line([[-.76,y],[-.68,y],[-.59,y]],tint(c,'black',.18),.64);line([[-.76,y-.023],[-.60,y-.023]],tint(c,'white',.26),.42);}
 for(const a of [-1,1])line([[-.77,a*.83],[.49,a*.83]],tint(c,a<0?'white':'black',.26),.52);
 path([[-.83,-.80],[-.95,-.80],[-.975,-.63],[-.975,.63],[-.95,.80],[-.83,.80]],glass,'#25343b',.50);
 // Rear wiper mounted low on the liftgate, not on the roof.
 line([[-.966,-.15],[-.924,.08],[-.924,.64]],'#141e24',.9);line([[-.924,.08],[-.924,.65]],'#819296',.33);
 for(const a of [-1,1]){path([[-.963,a*.80],[-.93,a*.80],[-.93,a*.94],[-.963,a*.91]],'#863e3b','#223138',.44);line([[-.948,a*.82],[-.948,a*.90]],'#c5bcb3',.48);}
 line([[-.963,-.63],[-.963,.63]],'#33434a',.48);drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(!bodyOnly)iaSharedBumperTop(g,{spec:s,color,alive,marks});
}
function iaVanetteFascia(g,c,d,front,opticalPass=false){
 let details=false,useLens=false;
 const {L,B,belt,roof,rocker,project}=d,sign=front?1:-1,x=sign*L,col=c.alive?c.color:'#55595c';
 const p=(y,z,k=0)=>project(...dentPoint(iaEndStation(d,front,y)-sign*k,y*B,c.marks||[]),z);
 const poly=(pts,fill,stroke='#26323a',w=.4)=>{const isOptic=front&&details&&Math.min(...pts.map(p=>p[1]))>=iaLegacyOptics(c,d).bottom-.015&&fill!==col&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))<1.6;if(opticalPass!==isOptic)return;useLens=isOptic;g.beginPath();for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.max(1,Math.ceil(Math.abs(a[0]-b[0])*14));for(let j=0;j<n;j++){const t=j/n,q=a.map((v,k)=>v+(b[k]-v)*t),z=p(...q);i||j?g.lineTo(...z):g.moveTo(...z);}}g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const rect=(a,b,z,h,fill,k=.5)=>poly([[a,z,k],[b,z,k],[b,z+h,k],[a,z+h,k]],fill);
 const z=rocker+.6,bumper=tint(col,'black',.22);
 if(front){details=true;
  poly([[-.94,z,.9],[.94,z,.9],[1,z+5,.8],[.94,belt-.7,1.2],[-.94,belt-.7,1.2],[-1,z+5,.8]],col);
  poly([[-.97,z+1,.5],[-.82,z,.3],[.82,z,.3],[.97,z+1,.5],[.99,z+4.8,.6],[.82,z+6,.9],[-.82,z+6,.9],[-.99,z+4.8,.6]],bumper);
  rect(-.22,.22,z+3.5,2.3,'#b6bdbb',.4);rect(-.25,.25,z+.65,1.15,'#19242a',.45);
  for(const a of [-1,1]){const y=a<0?-.82:.54,Y=a<0?-.54:.82;poly([[y,z+1.1,.3],[Y,z+1.1,.3],[Y+a*.035,z+2.6,.6],[y-a*.035,z+2.6,.6]],'#1c292e');const lo=a<0?-.89:.52,hi=a<0?-.52:.89;poly([[lo,belt-5.5,.6],[hi,belt-5.5,.6],[hi-a*.08,belt-1.6,.9],[lo+a*.04,belt-1.6,.9]],'#c0d2d5');rect(a<0?-.95:.90,a<0?-.90:.95,belt-5.5,3.8,'#a77b42',.6);}
  poly([[-.48,belt-5.6,.65],[.48,belt-5.6,.65],[.42,belt-1.45,.85],[-.42,belt-1.45,.85]],col);rect(-.08,.08,belt-3.55,.95,'#acb9ba',.6);
 }else{
  poly([[-.96,z+3,.55],[.96,z+3,.55],[.91,roof-2,1.4],[-.91,roof-2,1.4]],col);rect(-.94,.94,z,3.1,bumper,.2);
  if((c.panels?.rear||0)<2){poly([[-.79,belt+1,.45],[.79,belt+1,.45],[.75,roof-3.3,1.3],[-.75,roof-3.3,1.3]],'#31444e');rect(-.20,.20,belt-4,2.6,'#b3bdbd',.45);rect(-.26,.26,belt-.8,.7,'#25323a',.45);}
  for(const a of [-1,1]){const lo=a<0?-.94:.82,hi=a<0?-.82:.94;rect(lo,hi,belt-6.1,5.2,'#873d3a',.45);rect(lo,hi,belt-5,1.7,'#c4c5b7',.45);}
 }
}
function iaVanetteLamps(g,c,now,d){
 const brake=c.brakeLights||0,hazard=!c.alive&&Math.floor(now/450)%2===0,reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3;
 const {L,B,belt,project}=d;
 for(const a of [-1,1]){
  const lamp=(x,y,fill,w=.55,h=1.8)=>{const q=project(...dentPoint(x*L,y*B,c.marks||[]),belt);g.save();g.translate(...q);g.rotate(x>0?iaHeadLampYaw(c,a):0);g.fillStyle=fill;g.fillRect(-w/2,-h/2,w,h);g.restore();};

  if(brake>.05||hazard)lamp(-.951,a*.88,hazard?'#f0ac52':'#ff7568',.9,1.7);
  if(reverse)lamp(-.951,a*.80,'#e4eae6',.7,.9);
 }
}

;

// volvo850-art.js
'use strict';
// Original 850 T5 estate art, measured against the user's orthographic drawing.
// Long square roof, triple side glass, vertical pillar lamps, grille hinged to bonnet.
modelShapes['850']={outline:[[-1,-.78],[-.985,-.92],[-.94,-.98],[-.74,-1],[.50,-1],[.79,-.985],[.94,-.91],[.99,-.81],[1,-.66],[1,.66],[.99,.81],[.94,.91],[.79,.985],[.50,1],[-.74,1],[-.94,.98],[-.985,.92],[-1,.78]],cabin:[-.97,.44],roof:[-.84,.13],trunk:-.97,mirrors:.31,beltHeight:14.9,roofHeight:25.8,belt:true};
function ia850Paint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false,panels=null){
 const L=s.length/2,B=s.width/2,c=alive?color:'#55595c',pt=(x,y)=>dentPoint(x*L,y*B,marks);
 const path=(pts,fill,stroke='#26343b',w=.5)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const line=(pts,stroke,w=.45)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const q=g.createLinearGradient(0,-B,0,B);for(const [v,k] of stops)q.addColorStop(v,k);return q;};
 const paint=grad([[0,tint(c,'black',.40)],[.075,tint(c,'white',.39)],[.17,tint(c,'white',.17)],[.48,c],[.78,tint(c,'black',.10)],[.95,tint(c,'black',.30)],[1,tint(c,'black',.48)]]);
 const glass=grad([[0,'#708892'],[.18,'#334b57'],[.44,'#19272f'],[.76,'#293e49'],[1,'#657e89']]);
 const trim='#29353b';
 if(shadow){g.save();g.translate(2.4,4.2);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [-L*s.wheelbase,L*s.wheelbase])for(const a of [-1,1]){g.fillStyle='#11171b';g.beginPath();g.roundRect(x-8.1,a<0?-B+.6:B-7.1,16.2,6.5,1.7);g.fill();}
 for(const a of [-1,1]){path([[.24,a*.94],[.26,a*1.14],[.34,a*1.20],[.38,a*1.11],[.37,a*.94]],paint,'#1a292f',.60);line([[.27,a*1.12],[.35,a*1.13]],'#aab8bb',.55);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#17252b';g.lineWidth=.75;g.stroke();bodyContour(g,s,marks);g.clip();
 // Bonnet creases converge at the rectangular Volvo grille (it is part of the bonnet).
 path([[.44,-.87],[.65,-.72],[.90,-.48],[.967,-.46],[.967,.46],[.90,.48],[.65,.72],[.44,.87]],paint,'#32434a',.58);
 for(const a of [-1,1]){
  path([[.44,a*.87],[.91,a*.51],[.95,a*.83],[.78,a*.96],[.47,a*.96]],paint,null);line([[.45,a*.86],[.69,a*.65],[.935,a*.48]],tint(c,a<0?'white':'black',.30),.62);
  line([[.952,a*.49],[.941,a*.88]],'#34444a',.38);
  line([[.91,a*.94],[.44,a*.97],[.02,a*.98],[-.31,a*.98],[-.88,a*.96]],'#27343a',.65);
 }
 line([[.956,-.44],[.956,.44]],'#303d43',.42);
 // Cowl, curved windscreen and three pairs of side windows.
 path([[.13,-.74],[.43,-.85],[.45,-.69],[.45,.69],[.43,.85],[.13,.74]],glass,'#152630',.72);
 line([[.435,-.67],[.435,.67]],'#a2babf55',.52);
 for(const a of [-1,1]){
  path([[.14,a*.73],[.39,a*.88],[.33,a*.94],[-.025,a*.94],[-.025,a*.73]],glass,'#223239',.52);
  path([[-.075,a*.74],[-.37,a*.74],[-.40,a*.94],[-.075,a*.94]],glass,'#223239',.49);
  path([[-.425,a*.74],[-.82,a*.75],[-.88,a*.93],[-.47,a*.94]],glass,'#223239',.48);
  for(const door of doorsFor(s,a)){const f=door.front*2,b=door.rear*2;line([[f,a*.93],[f,a*.985],[b,a*.985],[b,a*.92]],'#28333b',.53);line([[b+.025,a*.94],[b+.085,a*.94]],'#a1afb0',.75);}
 }
 path([[-.84,-.73],[.13,-.73],[.13,.73],[-.84,.73]],paint,'#28343a',.64);
 // Distinct raised roof rails, subtle roof channels, rear spoiler lip.
 for(const a of [-1,1]){path([[-.79,a*.68],[-.73,a*.73],[.075,a*.73],[.11,a*.67],[.04,a*.65],[-.74,a*.65]],'#37474d','#16242a',.51);line([[-.73,a*.68],[.04,a*.68]],'#839397',.58);}
 path([[-.85,-.74],[-.95,-.80],[-.97,-.64],[-.97,.64],[-.95,.80],[-.85,.74]],glass,'#1b2b34',.65);
 for(let y=-.60;y<=.62;y+=.19)line([[-.93,y],[-.86,y]],'#a8c0c52f',.28);
 line([[-.963,-.18],[-.923,.02],[-.923,.56]],'#152128',.88);
 path([[-.96,-.81],[-.98,-.75],[-.98,.75],[-.96,.81],[-.94,.72],[-.94,-.72]],paint,'#25343b',.53);
 for(const a of [-1,1]){path([[-.968,a*.79],[-.929,a*.80],[-.865,a*.90],[-.948,a*.97]],'#8b3336','#29363c',.50);line([[-.954,a*.83],[-.913,a*.89]],'#b66c55',.52);}
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(!bodyOnly)iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},sprungGeometry({spec:s,roll:0,pitch:0}),true,0);if(!bodyOnly)iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},sprungGeometry({spec:s,roll:0,pitch:0}),false,0);
}
function ia850HoodGrille(g,c,d,tip,z,w){
 const p=(y,h)=>d.project(tip+.15,y,z-h),a=w*.58;
 const poly=(pts,fill,stroke)=>panelPoly(g,pts.map(([y,h])=>p(y,h)),fill,stroke,.47);
 poly([[-a,0],[a,0],[a,3.0],[-a,3.0]],'#243238','#a7b9bb');
 for(let i=1;i<12;i++){const y=-a+2*a*i/12;g.beginPath();g.moveTo(...p(y,.35));g.lineTo(...p(y,2.7));g.strokeStyle='#889a9f';g.lineWidth=.43;g.stroke();}
 g.beginPath();g.moveTo(...p(-a*.86,2.6));g.lineTo(...p(a*.86,.35));g.strokeStyle='#e2e9e7';g.lineWidth=.65;g.stroke();
}

;

// tahoe-vaz-art.js
'use strict';
// Orthographic originals: GMT800 Tahoe and VAZ 2105. Front = +X.
modelShapes.tahoe={outline:[[-1,-.73],[-.985,-.88],[-.94,-.96],[-.74,-.99],[-.20,-1],[.51,-1],[.81,-.97],[.94,-.89],[.988,-.74],[1,-.55],[1,.55],[.988,.74],[.94,.89],[.81,.97],[.51,1],[-.20,1],[-.74,.99],[-.94,.96],[-.985,.88],[-1,.73]],cabin:[-.96,.49],roof:[-.78,.22],trunk:-.97,mirrors:.32,beltHeight:22.5,roofHeight:36.5,belt:true};
modelShapes.vaz={outline:[[-1,-.85],[-.985,-.96],[-.92,-.99],[-.58,-1],[.54,-1],[.87,-.98],[.975,-.94],[1,-.85],[1,.85],[.975,.94],[.87,.98],[.54,1],[-.58,1],[-.92,.99],[-.985,.96],[-1,.85]],cabin:[-.65,.51],roof:[-.46,.325],trunk:-.66,mirrors:.43,beltHeight:15,roofHeight:25.5,belt:true};
Object.assign(VEHICLES.suv,{axleOffset:.055,wheelLength:15.8,wheelWidth:5.7});
Object.assign(VEHICLES.vaz,{axleOffset:.098,wheelLength:11.6,wheelWidth:3.5});
function iaClassicPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false,panels=null){
 const T=s.shape==='tahoe',L=s.length/2,B=s.width/2,m=modelShapes[s.shape],c=alive?color:'#565c60',pt=(x,y)=>dentPoint(x*L,y*B,marks);
 const poly=(pts,fill,stroke='#26343b',w=.54)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const line=(pts,stroke,w=.5)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const p=g.createLinearGradient(0,-B,0,B);stops.forEach(([v,k])=>p.addColorStop(v,k));return p;};
 const paint=grad([[0,tint(c,'black',.40)],[.08,tint(c,'white',.40)],[.20,tint(c,'white',.18)],[.48,c],[.80,tint(c,'black',.12)],[1,tint(c,'black',.48)]]),
 glass=grad([[0,'#71858c'],[.18,'#344955'],[.48,'#18252c'],[.79,'#304651'],[1,'#617681']]);
 const rw=T?.75:.79,gw=T?.90:.93,hi=m.cabin[1],lo=m.cabin[0],rf=m.roof[1],rr=m.roof[0],seam=iaPanelModel(s);
 if(shadow){g.save();g.translate(2.4,4.2);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const ax of [iaAxleX(s,false),iaAxleX(s,true)])for(const a of [-1,1]){const w=s.wheelWidth,l=s.wheelLength;g.fillStyle='#141b20';g.beginPath();g.roundRect(ax-l/2,a<0?-B:B-w,l,w,1.2);g.fill();}
 for(const a of [-1,1]){const x=m.mirrors;poly([[x-.04,a*.94],[x-.035,a*1.11],[x+.037,a*1.18],[x+.075,a*1.12],[x+.06,a*.95]],T?'#343e42':paint,'#16242b',.63);line([[x-.02,a*1.12],[x+.046,a*1.125]],'#a9b9ba',.55);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#18252b';g.lineWidth=.72;g.stroke();bodyContour(g,s,marks);g.clip();
 const edge=seam.frontSeam-.012;
 // Bonnet and straight stamped creases, never painted over the lamps.
 poly([[hi,-.86],[edge-.04,-(T?.81:.83)],[edge,-.53],[edge,.53],[edge-.04,T?.81:.83],[hi,.86]],paint,'#33434a',.48);
 for(const a of [-1,1]){
  line([[hi+.015,a*(T?.70:.62)],[.72,a*(T?.72:.62)],[edge-.045,a*(T?.65:.63)]],tint(c,a<0?'white':'black',.27),.62);
  if(!T)line([[hi+.022,a*.40],[edge-.08,a*.40]],tint(c,a<0?'white':'black',.15),.40);
  line([[edge-.025,a*.48],[edge-.045,a*.86]],'#34444a',.38);
  line([[.75,a*.96],[.30,a*.985],[-.48,a*.985],[-.83,a*.95]],'#28353b',T?.73:.52);
 }
 poly([[rf,-rw],[hi-.025,-gw],[hi,-.66],[hi,.66],[hi-.025,gw],[rf,rw]],glass,'#17262d',.66);
 line([[hi-.018,-.66],[hi-.018,.66]],'#a5b7bb65',.49);
 // Side glass with genuine B/C pillars; front and rear door edges agree with damage map.
 for(const a of [-1,1]){
  const doors=doorsFor(s,a);
  for(const door of doors){const f=door.front*2,b=door.rear*2,front=door.index===0;
   const pts=front?[[Math.min(rf,f-.025),a*rw],[f-.02,a*gw],[b+.028,a*gw],[b+.028,a*rw]]:[[f-.025,a*rw],[f-.025,a*gw],[b+.035,a*gw],[Math.max(b+.035,rr+.018),a*rw]];
   poly(pts,glass,'#26343b',.49);
   line([[f,a*.93],[f,a*.986],[b,a*.986],[b,a*.93]],'#26363d',.49);
   line([[b+.025,a*.955],[b+.075,a*.955]],T?'#1c2b31':'#28373f',T?1.0:.95);
  }
  if(T)poly([[-.48,a*rw],[-.77,a*rw],[-.88,a*.89],[-.51,a*gw]],glass,'#26343b',.49);
  else {poly([[-.48,a*.80],[-.565,a*.88],[-.61,a*.90],[-.59,a*.81]],'#223039','#32424a',.35);}
 }
 poly([[rr,-rw],[rf,-rw],[rf,rw],[rr,rw]],paint,'#27363d',.55);
 if(T){
  for(const a of [-1,1]){poly([[-.72,a*.70],[-.69,a*.76],[-.09,a*.76],[-.055,a*.70],[-.10,a*.665],[-.70,a*.665]],'#28373d','#18272c',.55);line([[-.68,a*.70],[-.11,a*.70]],'#8a9a9d',.55);}
  for(const x of [-.26,-.62]){line([[x,-.70],[x,.70]],'#26383e',1.6);line([[x-.008,-.66],[x-.008,.66]],'#899a9c',.52);}
 }else{line([[rr+.025,-rw+.025],[rf-.025,-rw+.025]],tint(c,'white',.22),.55);line([[rr+.025,rw-.025],[rf-.025,rw-.025]],tint(c,'black',.25),.55);}
 // Separate rear window. VAZ rear window is fixed; its deck lid is separate.
 poly([[rr,-rw],[lo+.025,-(T?.85:.89)],[lo,-.68],[lo,.68],[lo+.025,T?.85:.89],[rr,rw]],glass,'#1b2a31',.64);
 for(let y=-.60;y<.65;y+=.14)line([[lo+.02,y],[rr-.02,y]],'#bdd1d22c',.24);
 if(T){line([[lo+.025,-.12],[lo+.07,.12],[lo+.07,.55]],'#17232b',.85);}
 else{poly([[seam.rearSeam+.025,-.86],[lo-.025,-.86],[lo-.025,.86],[seam.rearSeam+.025,.86]],paint,'#314149',.56);line([[lo-.06,-.83],[lo-.06,.83]],tint(c,'white',.14),.55);}
 for(const a of [-1,1]){
  const x=seam.rearSeam+.014;
  poly([[x,a*(T?.76:.48)],[x+.048,a*(T?.76:.48)],[x+.061,a*.91],[x,a*.88]],'#873233','#29363b',.5);
  line([[x+.018,a*(T?.79:.52)],[x+.024,a*.85]],'#d27460',.55);
 }
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();if(!bodyOnly)iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},sprungGeometry({spec:s,roll:0,pitch:0}),true,0);if(!bodyOnly)iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},sprungGeometry({spec:s,roll:0,pitch:0}),false,0);
}

;

// laurel-gaz-art.js
'use strict';
// Original body drawings measured from the supplied C34 and 24-10 views.
// +X is front, ±Y is body width; each body keeps its own roof, bonnet and deck.
modelShapes.laurel={outline:[[-1,-.74],[-.988,-.89],[-.942,-.965],[-.80,-.991],[-.48,-1],[.28,-.986],[.62,-.965],[.86,-.93],[.966,-.85],[1,-.65],[1,.65],[.966,.85],[.86,.93],[.62,.965],[.28,.986],[-.48,1],[-.80,.991],[-.942,.965],[-.988,.89],[-1,.74]],cabin:[-.69,.421],roof:[-.412,.173],trunk:-.70,mirrors:.32,beltHeight:15.4,roofHeight:25.4,belt:true};
modelShapes.gaz={outline:[[-1,-.83],[-.986,-.95],[-.935,-.985],[-.70,-.98],[-.38,-1],[.35,-.99],[.70,-.97],[.934,-.96],[.983,-.90],[1,-.75],[1,.75],[.983,.90],[.934,.96],[.70,.97],[.35,.99],[-.38,1],[-.70,.98],[-.935,.985],[-.986,.95],[-1,.83]],cabin:[-.60,.425],roof:[-.405,.235],trunk:-.61,mirrors:.34,beltHeight:17.0,roofHeight:28.3,belt:true};
Object.assign(VEHICLES.laurel,{axleOffset:.060,wheelLength:12.7,wheelWidth:4.0});
Object.assign(VEHICLES.gaz,{axleOffset:.084,wheelLength:14.1,wheelWidth:4.05});
function iaSedanPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false,panels=null){
 const G=s.shape==='gaz',L=s.length/2,B=s.width/2,m=modelShapes[s.shape],c=alive?color:'#565c60',pt=(x,y)=>dentPoint(x*L,y*B,marks),roofW=G?.77:.73,glassW=G?.90:.91;
 const p=(pts,fill,stroke='#26343a',w=.49)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const line=(pts,stroke,w=.45)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const q=g.createLinearGradient(0,-B,0,B);stops.forEach(([a,b])=>q.addColorStop(a,b));return q;};
 const paint=grad([[0,tint(c,'black',.36)],[.10,tint(c,'white',.34)],[.22,tint(c,'white',.18)],[.51,c],[.85,tint(c,'black',.13)],[1,tint(c,'black',.38)]]),glass=grad([[0,'#70868e'],[.18,'#415963'],[.50,'#21343e'],[.82,'#30444e'],[1,'#647c85']]);
 const [lo,hi]=m.cabin,[rr,rf]=m.roof,seam=iaPanelModel(s);
 if(shadow){g.save();g.translate(2,3);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [iaAxleX(s,false),iaAxleX(s,true)])for(const side of [-1,1]){g.fillStyle='#10171c';g.beginPath();g.roundRect(x-s.wheelLength*.5,side<0?-B:B-s.wheelWidth,s.wheelLength,s.wheelWidth,1);g.fill();}
 for(const a of [-1,1]){if(G&&a===1)continue;const x=m.mirrors;p([[x-.035,a*.92],[x-.03,a*1.13],[x+.025,a*1.18],[x+.063,a*1.10],[x+.048,a*.92]],G?'#343b3d':paint,'#1b292e',.55);line([[x-.018,a*1.13],[x+.025,a*1.13]],'#a0afb0',.47);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#17262c';g.lineWidth=.65;g.stroke();bodyContour(g,s,marks);g.clip();
 const edge=seam.frontSeam-.02;
 // The long C34 bonnet has tapered outer creases. The Volga has a wide
 // stamped central power bulge, cowl vents and straight front panel.
 if(G){
  p([[hi,-.83],[edge-.03,-.86],[edge,-.55],[edge,.55],[edge-.03,.86],[hi,.83]],paint,'#425055',.43);
  for(const a of [-1,1])line([[hi+.02,a*.38],[.68,a*.35],[.85,a*.24],[.91,a*.10]],tint(c,a<0?'white':'black',.25),.52);
  line([[.91,-.10],[.92,0],[.91,.10]],tint(c,'black',.22),.46);
  for(const a of [-1,1])for(let y=.22;y<.57;y+=.06)line([[hi+.03,a*y],[hi+.065,a*y]],'#334148',.45);
 }else{
  p([[hi,-.84],[.69,-.77],[edge-.04,-.53],[edge,-.49],[edge,.49],[edge-.04,.53],[.69,.77],[hi,.84]],paint,'#37474c',.45);
  for(const a of [-1,1])line([[hi+.02,a*.84],[.73,a*.68],[edge-.03,a*.49]],tint(c,a<0?'white':'black',.28),.58);
  line([[.938,-.035],[.968,0],[.938,.035]],'#acb9b8',.6);
 }
 // The windscreen and rear glass follow separate curved outlines.
 p([[rf,-roofW],[hi-.035,-glassW],[hi,-.57],[hi+.008,0],[hi,.57],[hi-.035,glassW],[rf,roofW]],glass,'#1c2b32',.64);
 line([[hi-.015,-.55],[hi-.005,.55]],'#a8b9bd55',.48);
 for(const a of [-1,1]){
  const doors=doorsFor(s,a);
  for(const door of doors){const f=door.front*2,b=door.rear*2,front=door.index===0;
   const pts=front?[[rf,a*roofW],[f-.026,a*glassW],[b+.021,a*glassW],[b+.021,a*roofW]]:[[f-.026,a*roofW],[f-.026,a*glassW],[b+.045,a*glassW],[rr+.012,a*roofW]];
   p(pts,glass,'#26383d',.48);
   line([[f,a*.94],[f,a*.985],[b,a*.985],[b,a*.94]],'#29373c',.47);
   line([[b+.031,a*.945],[b+.094,a*.945]],G?'#273339':'#b6c2c1',.80);
  }
  line([[.86,a*.94],[.46,a*.97],[.0,a*.98],[-.47,a*.98],[-.86,a*.94]],G?'#6e797e':'#405158',.65);
  if(G)line([[-.49,a*.80],[-.55,a*.87],[-.57,a*.90]],'#657478',.5);
 }
 p([[rr,-roofW],[rf,-roofW],[rf,roofW],[rr,roofW]],paint,'#28383e',.55);
 for(const a of [-1,1])line([[rr+.035,a*(roofW-.025)],[rf-.035,a*(roofW-.025)]],tint(c,a<0?'white':'black',.22),.46);
 p([[rr,-roofW],[lo+.046,-glassW*.97],[lo,-.66],[lo-.008,0],[lo,.66],[lo+.046,glassW*.97],[rr,roofW]],glass,'#1b2c33',.6);
 for(let i=-.64;i<=.66;i+=.16)line([[rr-.018,i],[lo+.03,i]],'#b2c4c42c',.24);
 p([[lo-.035,-.855],[seam.rearSeam+.04,-.85],[seam.rearSeam+.025,.85],[lo-.035,.855]],paint,'#39474d',.5);
 if(G)line([[lo-.04,0],[seam.rearSeam+.045,0]],tint(c,'black',.18),.4);
 else line([[seam.rearSeam+.075,-.84],[seam.rearSeam+.055,0],[seam.rearSeam+.075,.84]],tint(c,'white',.18),.5);
 // Only wrap-around corner of rear lens is visible overhead; headlamps
 // have no painted white square or emitter on the hood.
 for(const a of [-1,1]){const x=seam.rearSeam+.012,inn=G?.82:.62;p([[x,a*inn],[x+.041,a*inn],[x+.056,a*.94],[x,a*.90]],'#873532','#344247',.38);}
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();
 if(!bodyOnly){const d=sprungGeometry({spec:s});iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},d,true,0);iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},d,false,0);}
}

;

// neon-sprinter-art.js
'use strict';
// Shared rendering helpers, but distinct silhouettes and independently measured panel layouts.
modelShapes.neon={outline:[[-1,-.42],[-.98,-.65],[-.925,-.82],[-.79,-.94],[-.65,-.99],[-.43,-1],[-.20,-.94],[.27,-.95],[.50,-1],[.70,-.98],[.85,-.86],[.96,-.67],[1,-.41],[1,.41],[.96,.67],[.85,.86],[.70,.98],[.50,1],[.27,.95],[-.20,.94],[-.43,1],[-.65,.99],[-.79,.94],[-.925,.82],[-.98,.65],[-1,.42]],cabin:[-.73,.43],roof:[-.40,.13],trunk:-.74,mirrors:.35,beltHeight:14.1,roofHeight:25.2,belt:false,style:'round'};
modelShapes.sprinter={outline:[[-1,-.84],[-.982,-.94],[-.935,-.995],[-.73,-1],[-.14,-1],[.39,-.99],[.65,-.95],[.80,-.85],[.935,-.69],[.99,-.43],[1,-.27],[1,.27],[.99,.43],[.935,.69],[.80,.85],[.65,.95],[.39,.99],[-.14,1],[-.73,1],[-.935,.995],[-.982,.94],[-1,.84]],cabin:[-.973,.68],roof:[-.938,.36],trunk:-.98,mirrors:.53,beltHeight:21,roofHeight:43.5,belt:true,style:'square'};
Object.assign(VEHICLES.neon,{axleOffset:.009,wheelLength:12.7,wheelWidth:4.5});
Object.assign(VEHICLES.sprinter,{axleOffset:-.003,wheelLength:14.6,wheelWidth:4.5});
function iaNewSportVanPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false,panels=null){
 const V=s.shape==='sprinter',L=s.length/2,B=s.width/2,m=modelShapes[s.shape],c=alive?color:'#585e61',pt=(x,y)=>dentPoint(x*L,y*B,marks),rw=V?.88:.65,gw=V?.96:.88;
 const poly=(ps,fill,stroke='#233238',w=.48)=>{g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const line=(ps,stroke,w=.45)=>{g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const a=g.createLinearGradient(0,-B,0,B);stops.forEach(([t,col])=>a.addColorStop(t,col));return a;};
 const paint=grad([[0,tint(c,'black',.43)],[.09,tint(c,'white',.30)],[.22,tint(c,'white',.18)],[.52,c],[.86,tint(c,'black',.16)],[1,tint(c,'black',.39)]]),glass=grad([[0,'#738690'],[.15,'#4a616b'],[.49,'#20343e'],[.85,'#2f4650'],[1,'#72868e']]);
 const [lo,hi]=m.cabin,[rr,rf]=m.roof,pm=iaPanelModel(s);
 if(shadow){g.save();g.translate(2,3);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [iaAxleX(s,false),iaAxleX(s,true)])for(const side of [-1,1]){g.fillStyle='#10191e';g.beginPath();g.roundRect(x-s.wheelLength*.5,side<0?-B:B-s.wheelWidth,s.wheelLength,s.wheelWidth,1);g.fill();}
 for(const a of [-1,1]){let x=m.mirrors;poly([[x-.058,a*.92],[x-.044,a*1.13],[x+.032,a*(V?1.16:1.12)],[x+.065,a*1.05],[x+.045,a*.92]],V?'#39464a':paint,'#17252b',.6);line([[x-.035,a*1.11],[x+.027,a*1.11]],'#849397',.48);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#1c2b31';g.lineWidth=.68;g.stroke();bodyContour(g,s,marks);g.clip();
 if(V){
  // Bonnet with two stamped shoulder lines and black intake housings.
  poly([[hi,-.79],[.84,-.66],[.945,-.40],[.962,0],[.945,.40],[.84,.66],[hi,.79]],paint,'#46565b');
  for(const a of [-1,1]){
   line([[hi+.012,a*.74],[.80,a*.55],[.94,a*.31]],tint(c,a<0?'white':'black',.26),.65);
   poly([[hi+.012,a*.57],[hi+.10,a*.60],[hi+.15,a*.72],[hi+.043,a*.79]],'#303d43','#243338',.45);
   for(let k=0;k<4;k++)line([[hi+.04+k*.022,a*.64],[hi+.06+k*.019,a*.73]],'#53646a',.42);
  }
 }else{
  // Wide body arches, rounded hood and central forward-facing scoop.
  poly([[hi,-.83],[.75,-.78],[.92,-.49],[.954,0],[.92,.49],[.75,.78],[hi,.83]],paint,'#35464b');
  poly([[.60,-.25],[.82,-.25],[.87,-.15],[.87,.15],[.82,.25],[.60,.25]],tint(c,'black',.20),'#3d5052',.5);
  poly([[.84,-.21],[.873,-.14],[.873,.14],[.84,.21]],'#172429',null);
  for(const a of [-1,1]){
   line([[hi+.015,a*.76],[.72,a*.80],[.88,a*.58]],tint(c,a<0?'white':'black',.28),.75);
   for(let k=0;k<5;k++)line([[.50+k*.024,a*.81],[.51+k*.024,a*.91]],'#384950',.55);
   const x=iaAxleX(s,true)/L,z=iaAxleX(s,false)/L;for(const q of [x,z])line([[q-.15,a*.88],[q-.09,a*.97],[q+.08,a*.97],[q+.17,a*.88]],tint(c,'white',.20),.65);
  }
 }
 // Broad windscreen, narrow side glazings, and separately registered doors.
 poly([[rf,-rw],[hi-.025,-gw],[hi+.008,-.55],[hi+.014,0],[hi+.008,.55],[hi-.025,gw],[rf,rw]],glass,'#1a2a30',.64);
 for(const a of [-1,1]){
  if(V){poly([[rf,a*rw],[hi-.025,a*gw],[.11,a*gw],[.11,a*rw]],glass,'#22343b',.5);
   line([[.10,a*.94],[.10,a*.99],[-.50,a*.99]],'#35474e',.55);
   if(a===1){line([[.08,a*.98],[-.50,a*.98]],'#273b41',.68);line([[.06,a*.92],[-.43,a*.92]],'#73898e',.46);line([[.02,a*.97],[-.045,a*.97]],'#243238',.85);}
  }else{
   poly([[rf,a*rw],[hi-.045,a*gw],[.04,a*gw],[.04,a*rw]],glass,'#26393f',.5);
   poly([[.012,a*rw],[.012,a*gw],[-.40,a*.85],[-.53,a*.71],[-.40,a*rw]],glass,'#26393f',.5);
   line([[.38,a*.93],[.15,a*.94],[-.09,a*.93],[-.39,a*.93],[-.67,a*.94]],'#46585b',.52);
   line([[.50,a*.91],[.40,a*.98],[-.40,a*.99],[-.72,a*.94]],tint(c,'black',.27),.6);
  }
  for(const d of doorsFor(s,a)){const f=d.front*2,b=d.rear*2;line([[f,a*.93],[f,a*.985],[b,a*.985],[b,a*.93]],'#2f4147',.5);line([[b+.035,a*.94],[b+.095,a*.94]],'#283a40',.85);}
 }
 if(V){
  poly([[rr,-rw],[rf,-rw],[rf,rw],[rr,rw]],paint,'#394a50',.55);
  for(const a of [-1,1]){
   line([[rr+.05,a*.84],[rf-.045,a*.84]],tint(c,a<0?'white':'black',.27),.65);
   for(const y of [.25,.50])line([[rr+.085,a*y],[.10,a*y]],tint(c,'black',.12),.45);
  }
  line([[.09,-.81],[.09,.81]],tint(c,'white',.14),.45);
  poly([[-.972,-.85],[-.944,-.80],[-.944,.80],[-.972,.85]],tint(c,'black',.27),'#39484d',.33);
  line([[-.97,0],[-.944,0]],'#1c292e',.52);
 }else{
  poly([[rr,-rw],[rf,-rw],[rf-.016,0],[rf,rw],[rr,rw],[rr+.013,0]],paint,'#293b40',.55);
  poly([[rr,-rw],[lo+.02,-.75],[lo-.003,-.46],[lo-.012,0],[lo-.003,.46],[lo+.02,.75],[rr,rw]],glass,'#22343b',.61);
  for(let y=-.56;y<=.56;y+=.15)line([[rr-.025,y],[lo+.04,y]],'#b9c8c630',.26);
  poly([[lo-.015,-.77],[-.955,-.64],[-.97,0],[-.955,.64],[lo-.015,.77]],paint,'#3c4b50',.50);
  if((panels?.rear||0)<2){for(const a of [-1,1])poly([[-.84,a*.67],[-.91,a*.68],[-.94,a*.76],[-.85,a*.77]],tint(c,'black',.39),'#283b41');poly([[-.87,-.82],[-.94,-.76],[-.95,0],[-.94,.76],[-.87,.82],[-.885,0]],paint,'#26373d',.65);line([[-.885,-.74],[-.90,0],[-.885,.74]],tint(c,'white',.26),.6);}
 }
 for(const a of [-1,1]){const pts=V?[[pm.rearSeam+.008,a*.83],[pm.rearSeam+.050,a*.85],[pm.rearSeam+.065,a*.95],[pm.rearSeam+.014,a*.92]]:[[-.94,a*.73],[-.83,a*.80],[-.85,a*.88],[-.945,a*.72]];poly(pts,'#863732','#37464b',.43);}
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();
 if(!bodyOnly){let d=sprungGeometry({spec:s});iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},d,true,0);iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},d,false,0);}
}

;

// spare-suv-art.js
'use strict';
// Body shapes are measured from the two supplied orthographic drawings.
// Excludes the spare tyre: the wheel is independent, with a door-local transform.
modelShapes.prado={outline:[[-1,-.77],[-.987,-.90],[-.933,-.96],[-.76,-.99],[-.49,-1],[.35,-.99],[.67,-1],[.82,-.94],[.94,-.84],[.99,-.68],[1,-.48],[1,.48],[.99,.68],[.94,.84],[.82,.94],[.67,1],[.35,.99],[-.49,1],[-.76,.99],[-.933,.96],[-.987,.90],[-1,.77]],cabin:[-.946,.46],roof:[-.85,.22],trunk:-.97,mirrors:.36,beltHeight:20.4,roofHeight:35.7,belt:true};
modelShapes.discovery={outline:[[-1,-.83],[-.981,-.94],[-.939,-.98],[-.73,-1],[.49,-1],[.80,-.98],[.947,-.91],[.99,-.76],[1,-.64],[1,.64],[.99,.76],[.947,.91],[.80,.98],[.49,1],[-.73,1],[-.939,.98],[-.981,.94],[-1,.83]],cabin:[-.96,.42],roof:[-.885,.185],trunk:-.97,mirrors:.30,beltHeight:21,roofHeight:38.4,belt:true,stepRoof:true};
Object.assign(VEHICLES.prado,{axleOffset:.06,wheelLength:15.5,wheelWidth:5.3});
Object.assign(VEHICLES.discovery,{axleOffset:.076,wheelLength:14.8,wheelWidth:4.8});
const iaSpareConfigs={prado:{u:.13,radius:7.65,depth:4.8,z:19.1,cover:true},discovery:{u:.19,radius:7.4,depth:4.25,z:19.5,cover:false}};
function iaSpareDoorConfig(s){return iaSpareConfigs[s.shape]||null;}
function iaSpareDoorGeometry(c,d,angle=0){
 const cfg=iaSpareDoorConfig(c.spec),w=d.B*.83,base=d.rocker+6,top=d.roof-1.65;
 const hinge=dentPoint(-d.L*.94,w,c.marks||[]),a=angle,sa=Math.sin(a),ca=Math.cos(a);
 // Closed door slants very slightly toward roof; rotate all children about the same hinge.
 const map=(u,z,n=0)=>{const slope=(z-base)/(top-base)*.85;return [hinge[0]+(u-w)*sa-n*ca+slope*ca,hinge[1]+(u-w)*ca+n*sa-slope*sa,z];};
 return {cfg,w,base,top,angle,map,centerU:d.B*cfg.u,centerZ:cfg.z};
}
function iaSuvPoly(g,points,fill,stroke=null,w=.42){
 g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}
}
function iaProjectedArea(ps){return ps.reduce((a,p,i)=>{const q=ps[(i+1)%ps.length];return a+p[0]*q[1]-q[0]*p[1]},0)*.5;}
function iaDrawSpareWheel(g,pose,project,depth){
 const {cfg,map,centerU:u,centerZ:z}=pose,r=cfg.radius,n0=.85,n1=n0+cfg.depth,N=20;
 const at=(a,rad,n)=>map(u+rad*Math.cos(a),z+rad*Math.sin(a),n),ring=(rad,n)=>Array.from({length:N},(_,i)=>at(i*Math.PI*2/N,rad,n));
 const A=ring(r*.96,n0),B=ring(r,n0+.55),C=ring(r,n1-.55),D=ring(r*.96,n1),faces=[];
 function quad(ps,color){faces.push({ps,color,z:ps.reduce((v,p)=>v+depth(p),0)/ps.length});}
 for(let i=0;i<N;i++){
  const j=(i+1)%N,t=i*Math.PI*2/N,s=.20+.32*Math.max(0,Math.sin(t));const col=tint('#263237','white',s*.35);
  quad([A[i],A[j],B[j],B[i]],'#242f34');quad([B[i],B[j],C[j],C[i]],i%2===0?col:tint(col,'black',.21));quad([C[i],C[j],D[j],D[i]],'#1d282e');
 }
 const disk=D.map(q=>project(...q)),faceDepth=depth(map(u,z,n1))-depth(map(u,z,n0)),outerVisible=faceDepth>.015&&Math.abs(iaProjectedArea(disk))>.04;
 if(outerVisible)faces.push({ps:D,color:'#151e23',z:D.reduce((v,p)=>v+depth(p),0)/N,disc:true});
 faces.sort((a,b)=>a.z-b.z);for(const f of faces){iaSuvPoly(g,f.ps.map(q=>project(...q)),f.color,f.disc?'#536168':null,.30);}
 // Groove lines are only painted on the exposed tread surface.
 for(let i=0;i<N;i++){const a=i*Math.PI*2/N;if(depth(at(a,r,n0+1.0))<depth(map(u,z,n0+1.0)))continue;const ps=[at(a,r,n0+.60),at(a+.045,r,n0+cfg.depth*.5),at(a,r,n1-.60)].map(q=>project(...q));g.beginPath();ps.forEach((p,j)=>j?g.lineTo(...p):g.moveTo(...p));g.strokeStyle='#10191e';g.lineWidth=.34;g.stroke();}
 if(!outerVisible)return;
 const paintRing=(rad,color,stroke)=>iaSuvPoly(g,ring(rad,n1+.025).map(q=>project(...q)),color,stroke,.33);
 paintRing(r*.78,'#202c31','#637278');
 if(cfg.cover){paintRing(r*.70,'#657278','#2d3b41');paintRing(r*.56,'#839094','#43545a');const a=map(u-r*.53,z,n1+.04),b=map(u+r*.53,z,n1+.04);g.beginPath();g.moveTo(...project(...a));g.lineTo(...project(...b));g.strokeStyle='#536368';g.lineWidth=.65;g.stroke();paintRing(r*.11,'#3b494c','#9caaaa');}
 else{paintRing(r*.57,'#9eaead','#2d3e43');paintRing(r*.47,'#37494f','#6d8084');for(let i=0;i<5;i++){const a=i*2*Math.PI/5;iaSuvPoly(g,[at(a-.13,r*.16,n1+.06),at(a-.19,r*.49,n1+.06),at(a+.19,r*.49,n1+.06),at(a+.13,r*.16,n1+.06)].map(q=>project(...q)),'#aebdbc','#59696d',.20);}paintRing(r*.20,'#b1bfbd','#4e6064');paintRing(r*.07,'#495b60',null);}
}
function iaDrawSpareDoor(g,c,d,phase){
 const rear=c.panels?.rear||0,open=rear===2;
 if(phase==='open'&&!open)return;
 if(phase==='base'&&rear>=2){if(d.pitch<-.008){const p=iaSpareDoorGeometry(c,d,0);iaSuvPoly(g,[p.map(-p.w,p.base),p.map(p.w,p.base),p.map(p.w,p.top),p.map(-p.w,p.top)].map(q=>d.project(...q)),'#152127','#35474b');}return;}
 const a=open?(c.panels?.spareDoorAngle??.85):0,p=iaSpareDoorGeometry(c,d,a),{w,base,top,map}=p;
 const project=d.project,depth=([x,y,z])=>(x*d.sp+(z-d.lift)*d.cp)*d.cr+y*d.sr;
 const poly=(points,col,stroke)=>iaSuvPoly(g,points.map(([u,z,n])=>project(...map(u,z,n??0))),col,stroke);
 const col=c.alive?c.color:'#565c60',outer=depth(map(0,(base+top)*.5,1))-depth(map(0,(base+top)*.5,0))>.008;
 // Thick door edge and hinge. Faces are drawn only if actually exposed.
 poly([[-w*.91,top,0],[w*.91,top,0],[w*.91,top,1.0],[-w*.91,top,1.0]],tint(col,'white',.24),'#26343a');
 if(open||d.pitch<-.008){poly([[-w,base],[w,base],[w,top-2],[w*.91,top],[-w*.91,top],[-w,top-2]],outer?col:'#34454a','#26353c');poly([[-w*.86,d.belt+1.8],[-w*.80,d.belt+1.2],[w*.80,d.belt+1.2],[w*.86,d.belt+1.8],[w*.79,top-1.7],[w*.72,top-1.15],[-w*.72,top-1.15],[-w*.79,top-1.7]],'#3c515a','#182b33');}
 if(outer){
  poly([[-w*.84,base+2],[-w*.37,base+2],[-w*.37,base+5],[-w*.84,base+5]],'#b9c4c2','#38484f');
  poly([[-w*.82,d.belt-1.4],[-w*.52,d.belt-1.4],[-w*.52,d.belt-.5],[-w*.82,d.belt-.5]],'#27383d','#92a2a3');
 }
 iaDrawSpareWheel(g,p,project,depth);
}
function iaTickSpareDoor(c,dt){
 const p=c.panels,co=Math.cos(c.a),si=Math.sin(c.a),lateral=-c.vx*si+c.vy*co,forward=c.vx*co+c.vy*si,prev=p.spareDoorVelocity||[forward,lateral];
 const accel=clamp((lateral-prev[1])/Math.max(dt,.016)/190,-1,1),long=clamp((forward-prev[0])/Math.max(dt,.016)/220,-1,1);p.spareDoorVelocity=[forward,lateral];
 const a=p.spareDoorAngle??.85,target=clamp(1.03+accel*.5-long*.38-(c.roll||0)*.35,.28,1.75);
 p.spareDoorAngular=((p.spareDoorAngular||0)+(target-a)*9*dt)*Math.exp(-2.4*dt);p.spareDoorAngle=clamp(a+p.spareDoorAngular*dt,.20,1.90);
}
function iaDetachSpareDoor(c){
 const d=sprungGeometry(c),a=c.panels?.spareDoorAngle??.85,p=iaSpareDoorGeometry(c,d,a),q=p.map(0,(p.base+p.top)*.5),co=Math.cos(c.a),si=Math.sin(c.a);
 looseParts.push({kind:'spareDoor',shape:c.spec.shape,x:c.x+q[0]*co-q[1]*si,y:c.y+q[0]*si+q[1]*co,a:c.a+a,vx:c.vx*.32-co*32,vy:c.vy*.32-si*32,spin:(iaVfxRand()-.5)*3,w:p.top-p.base,h:p.w*2,color:c.color,spareU:p.centerU,spareZ:p.centerZ-(p.base+p.top)*.5});
 if(looseParts.length>48)looseParts.shift();
}
function iaDrawLooseSpareDoor(g,p){
 const w=p.w*.5,h=p.h*.5,cfg=iaSpareConfigs[p.shape];
 iaSuvPoly(g,[[-w,-h],[w,-h],[w,h],[-w,h]],p.color,'#17282f',.65);
 iaSuvPoly(g,[[.08*w,-h*.85],[w*.89,-h*.79],[w*.89,h*.79],[.08*w,h*.85]],'#2c414b','#192a32');
 const pose={cfg,centerU:p.spareU,centerZ:p.spareZ,map:(u,z,n)=>[z,u,n]};
 iaDrawSpareWheel(g,pose,(x,y,z)=>[x-z*.14,y+z*.13],p=>p[2]);
}
function iaSpareSuvPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false,panels=null){
 const D=s.shape==='discovery',L=s.length/2,B=s.width/2,m=modelShapes[s.shape],c=alive?color:'#555d60',pt=(x,y)=>dentPoint(x*L,y*B,marks),rw=D?.83:.78,gw=D?.95:.93;
 const poly=(ps,fill,stroke='#293c41',w=.49)=>iaSuvPoly(g,ps.map(([x,y])=>pt(x,y)),fill,stroke,w);
 const line=(ps,stroke,w=.47)=>{g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const a=g.createLinearGradient(0,-B,0,B);stops.forEach(([t,col])=>a.addColorStop(t,col));return a;};
 const paint=grad([[0,tint(c,'black',.40)],[.09,tint(c,'white',.28)],[.22,tint(c,'white',.15)],[.52,c],[.87,tint(c,'black',.15)],[1,tint(c,'black',.37)]]),glass=grad([[0,'#758a91'],[.16,'#48616b'],[.5,'#243942'],[.82,'#334a54'],[1,'#748b92']]);
 const [lo,hi]=m.cabin,[rr,rf]=m.roof,pm=iaPanelModel(s);
 if(shadow){g.save();g.translate(2,3);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly)for(const x of [iaAxleX(s,false),iaAxleX(s,true)])for(const side of [-1,1]){g.fillStyle='#10191e';g.beginPath();g.roundRect(x-s.wheelLength*.5,side<0?-B:B-s.wheelWidth,s.wheelLength,s.wheelWidth,1);g.fill();}
 for(const side of [-1,1]){const x=m.mirrors;poly([[x-.06,side*.94],[x-.052,side*1.15],[x+.026,side*1.20],[x+.075,side*1.12],[x+.055,side*.94]],D?'#303c41':paint,'#17252b',.59);line([[x-.032,side*1.15],[x+.025,side*1.15]],'#9aa8a9',.5);}
 if(!bodyOnly){const d=sprungGeometry({spec:s});iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},d,true,0);iaDrawEndMesh(g,{spec:s,color,alive,marks,panels},d,false,0);iaDrawSpareDoor(g,{spec:s,color,alive,marks,panels},d,'base');}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#192b31';g.lineWidth=.68;g.stroke();bodyContour(g,s,marks);g.clip();
 const hoodFront=pm.frontSeam-.024;
 if(D){
  // Discovery I: almost flat, gently inset rectangular bonnet and squared shoulders.
  poly([[hi,-.88],[.71,-.78],[hoodFront-.095,-.69],[hoodFront-.043,-.49],[hoodFront-.043,.49],[hoodFront-.095,.69],[.71,.78],[hi,.88]],paint,'#4a5b60',.46);
  for(const a of [-1,1])line([[hi+.02,a*.85],[.72,a*.76],[.86,a*.65]],tint(c,a<0?'white':'black',.24),.56);
 }else{
  // J90: flat centre, two pronounced longitudinal creases, broad swept front wings.
  poly([[hi,-.81],[.78,-.74],[hoodFront-.05,-.53],[hoodFront,0],[hoodFront-.05,.53],[.78,.74],[hi,.81]],paint,'#43545a',.48);
  for(const a of [-1,1]){line([[hi+.023,a*.62],[.70,a*.60],[.91,a*.51]],tint(c,a<0?'white':'black',.27),.77);poly([[hi+.009,a*.29],[hi+.049,a*.29],[hi+.049,a*.56],[hi+.009,a*.56]],'#25343a','#3f5053',.36);}
 }
 poly([[rf,-rw],[hi-.025,-gw],[hi+.008,-.52],[hi+.014,0],[hi+.008,.52],[hi-.025,gw],[rf,rw]],glass,'#203039',.68);
 for(const a of [-1,1]){
  const doors=doorsFor(s,a);
  for(const door of doors){const f=door.front*2,b=door.rear*2,front=door.index===0;
   const pts=front?[[rf,a*rw],[f-.027,a*gw],[b+.021,a*gw],[b+.021,a*rw]]:[[f-.021,a*rw],[f-.021,a*gw],[b+.035,a*gw],[b+.035,a*rw]];
   poly(pts,glass,'#31454c',.48);line([[f,a*.945],[f,a*.985],[b,a*.985],[b,a*.945]],'#263b40',.5);
   line([[b+.03,a*.951],[b+.094,a*.951]],D?'#b4c2c1':'#4b5f63',.85);}
  const rear=doors.at(-1).rear*2;
  poly([[rear-.024,a*rw],[rear-.024,a*gw],[-.83,a*(gw-.014)],[-.88,a*(rw+.02)]],glass,'#2d4148',.5);
  for(const x of [iaAxleX(s,false)/L,iaAxleX(s,true)/L]){line([[x-.18,a*.90],[x-.09,a*.98],[x+.08,a*.98],[x+.19,a*.90]],D?'#36444a':'#b0bcbf',.8);}
  line([[-.89,a*.98],[-.61,a*.98],[.31,a*.98],[.84,a*.95]],D?'#30424a':'#8c9ea2',.68);
 }
 poly([[rr,-rw],[rf,-rw],[rf,rw],[rr,rw]],paint,'#25393f',.56);
 if(D){
  // Raised roof with alpine glazing, two sunroofs and two pairs of rails.
  poly([[-.18,-rw],[.02,-rw],[.02,rw],[-.18,rw]],grad([[0,tint(c,'black',.27)],[.18,tint(c,'white',.34)],[.76,tint(c,'white',.11)],[1,tint(c,'black',.27)]]),null);
  line([[-.18,-rw],[-.18,rw]],tint(c,'white',.29),.49);
  for(const x of [-.10,-.56]){poly([[x+.105,-.46],[x+.13,-.36],[x+.13,.36],[x+.105,.46],[x-.105,.46],[x-.13,.36],[x-.13,-.36],[x-.105,-.46]],glass,'#344951',.67);line([[x+.10,-.40],[x-.10,-.40]],'#81969b',.42);}
  for(const a of [-1,1]){poly([[-.27,a*.86],[-.72,a*.86],[-.77,a*.80],[-.30,a*.80]],glass,'#2c3b42',.5);
   for(const [x0,x1] of [[-.19,.10],[-.79,-.31]]){line([[x0,a*.69],[x1,a*.69]],'#283a40',1.55);line([[x0+.025,a*.69],[x1-.025,a*.69]],'#90a3a5',.51);}}
 }else{
  for(const a of [-1,1]){line([[-.79,a*.67],[.095,a*.67]],'#35474e',1.5);line([[-.76,a*.67],[.07,a*.67]],'#acb8b8',.54);}
  for(const a of [-1,1])line([[-.83,a*.73],[.18,a*.73]],tint(c,a<0?'white':'black',.2),.5);
 }
 if((panels?.rear||0)<2){poly([[rr,-rw],[lo+.022,-.79],[lo-.008,-.57],[lo-.012,.57],[lo+.022,.79],[rr,rw]],glass,'#1d3038',.54);line([[lo+.021,-.40],[lo+.014,.42]],'#657d84',.48);}
 else{poly([[rr,-rw],[lo,-.79],[lo,.79],[rr,rw]],'#172329','#34474e',.54);}
 // Only the actual recessed wrap of the corner light lens is visible from above.
 for(const a of [-1,1])poly([[pm.rearSeam+.016,a*.83],[pm.rearSeam+.058,a*.85],[pm.rearSeam+.068,a*.93],[pm.rearSeam+.020,a*.90]],'#8b3836','#34484c',.36);
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();
}

;

// yaris-ambulance-art.js
'use strict';
// Toyota hatchback and a Type III ambulance with a separately projected box.
modelShapes.yaris={outline:[[-1,-.48],[-.974,-.68],[-.913,-.84],[-.78,-.95],[-.60,-.99],[-.25,-1],[.26,-.99],[.55,-.93],[.78,-.82],[.92,-.64],[.99,-.36],[1,0],[.99,.36],[.92,.64],[.78,.82],[.55,.93],[.26,.99],[-.25,1],[-.60,.99],[-.78,.95],[-.913,.84],[-.974,.68],[-1,.48]],cabin:[-.935,.59],roof:[-.665,.175],trunk:-.96,mirrors:.37,beltHeight:14.2,roofHeight:27.6,belt:false,style:'round'};
modelShapes.ambulance={outline:[[-1,-.93],[-.985,-.985],[-.93,-1],[.20,-1],[.265,-.985],[.265,-.88],[.38,-.86],[.68,-.86],[.86,-.80],[.97,-.68],[1,-.55],[1,.55],[.97,.68],[.86,.80],[.68,.86],[.38,.86],[.265,.88],[.265,.985],[.20,1],[-.93,1],[-.985,.985],[-1,.93]],cabin:[-.98,.70],roof:[-.95,.43],trunk:-.98,mirrors:.54,beltHeight:19.6,roofHeight:50.3,cabRoof:33,boxFront:.265,belt:true};
Object.assign(VEHICLES.yaris,{axleOffset:-.003,wheelLength:12.0,wheelWidth:3.7});
Object.assign(VEHICLES.ambulance,{axleOffset:.045,wheelLength:15.7,wheelWidth:5.3});
function iaMedStar(g,x,y,size,project=null){
 const pts=[];for(let i=0;i<6;i++){const a=i*Math.PI/3;for(const [r,q] of [[.48,-.24],[1,-.25],[1,.25],[.48,.24]])pts.push([x+size*r*Math.cos(a+q),y+size*r*Math.sin(a+q)]);}
 iaSuvPoly(g,project?pts.map(q=>project(...q)):pts,'#197fac','#a6c8d6',.22);
}
function iaYarisAmbPaint(g,s,color,hp,alive,flash,shadow,marks=[],bodyOnly=false,panels=null){
 const A=s.shape==='ambulance',L=s.length/2,B=s.width/2,m=modelShapes[s.shape],c=alive?(A?'#e5e9e1':color):'#555d60',pt=(x,y)=>dentPoint(x*L,y*B,marks),rw=A?.72:.73,gw=A?.85:.93;
 const poly=(ps,fill,stroke='#293b41',w=.49)=>iaSuvPoly(g,ps.map(([x,y])=>pt(x,y)),fill,stroke,w);
 const line=(ps,stroke,w=.47)=>{g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(...pt(x,y)):g.moveTo(...pt(x,y)));g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.stroke();};
 const grad=stops=>{const a=g.createLinearGradient(0,-B,0,B);stops.forEach(([t,col])=>a.addColorStop(t,col));return a;};
 const paint=grad([[0,tint(c,'black',.37)],[.09,tint(c,'white',.29)],[.22,tint(c,'white',.15)],[.52,c],[.86,tint(c,'black',.13)],[1,tint(c,'black',.37)]]),glass=grad([[0,'#72868d'],[.16,'#48616b'],[.5,'#243942'],[.82,'#334a54'],[1,'#748b92']]);
 const [lo,hi]=m.cabin,[rr,rf]=m.roof,pm=iaPanelModel(s);
 if(shadow){g.save();g.translate(2,3);bodyContour(g,s,marks);g.fillStyle='#0009';g.fill();g.restore();}
 if(!bodyOnly){const wh=iaWheelGeometry({spec:s});for(const x of [wh.rear,wh.front])for(const side of [-1,1]){const y=side*(x===wh.front?wh.frontTrack:wh.rearTrack);g.fillStyle='#10191e';g.beginPath();g.roundRect(x-s.wheelLength*.5,y-s.wheelWidth*.5,s.wheelLength,s.wheelWidth,1);g.fill();if(A&&x<0){g.fillStyle='#263036';g.fillRect(x-s.wheelLength*.36,y-s.wheelWidth*.4,s.wheelLength*.72,s.wheelWidth*.8);}}}
 for(const a of [-1,1]){let x=m.mirrors;poly([[x-.045,a*(A?.83:.94)],[x-.05,a*1.10],[x+.022,a*1.16],[x+.067,a*1.09],[x+.045,a*(A?.84:.94)]],A?'#536368':paint,'#17252b',.53);line([[x-.027,a*1.10],[x+.018,a*1.10]],'#a3b1b0',.43);}
 g.save();iaBumperCut(g,s,marks);bodyContour(g,s,marks);g.fillStyle=flash?'#fff':paint;g.fill();g.strokeStyle='#1a2c33';g.lineWidth=.66;g.stroke();bodyContour(g,s,marks);g.clip();
 if(A){
  // White cab: rounded Ford-type bonnet, dark cowling and orange stripe only on the outer shoulders.
  poly([[hi,-.77],[.86,-.70],[.956,-.51],[.968,0],[.956,.51],[.86,.70],[hi,.77]],paint,'#536266',.45);
  for(const a of [-1,1]){line([[hi+.023,a*.66],[.86,a*.59],[.951,a*.44]],'#aebdbb',.55);poly([[hi+.012,a*.80],[.86,a*.74],[.948,a*.65],[.90,a*.78],[hi+.02,a*.86]],'#c94735','#9e473d',.27);}
 }else{
  // Compact facelift Yaris, triangular bonnet stampings and swept lamp housings.
  poly([[hi,-.81],[.83,-.58],[.956,-.24],[.97,0],[.956,.24],[.83,.58],[hi,.81]],paint,'#506269',.46);
  for(const a of [-1,1]){line([[hi+.018,a*.75],[.79,a*.59],[.95,a*.25]],tint(c,a<0?'white':'black',.27),.65);
   poly([[.77,a*.67],[.924,a*.46],[.91,a*.61],[.81,a*.79],[.71,a*.82]],tint(c,'black',.24),'#596b70',.33);}
 }
 poly([[rf,-rw],[hi-.025,-gw],[hi+.008,-.55],[hi+.014,0],[hi+.008,.55],[hi-.025,gw],[rf,rw]],glass,'#203139',.62);
 for(const a of [-1,1]){
  for(const d of doorsFor(s,a)){const f=d.front*2,b=d.rear*2;
   if(!A||d.index===0){const ps=A?[[.44,a*.72],[.62,a*.84],[.30,a*.84],[.30,a*.72]]:d.index===0?[[rf,a*rw],[f-.025,a*gw],[b+.02,a*gw],[b+.02,a*rw]]:[[f-.02,a*rw],[f-.02,a*gw],[b+.04,a*gw],[b+.04,a*rw]];poly(ps,glass,'#273b42',.47);}
   line([[f,a*(A?.82:.94)],[f,a*(A?.86:.98)],[b,a*(A?.86:.98)],[b,a*(A?.82:.94)]],'#34494e',.49);line([[b+.035,a*(A?.82:.94)],[b+.075,a*(A?.82:.94)]],'#51656b',.75);}
 }
 if(A){
  const cut=m.boxFront;poly([[cut,-.85],[rf,-rw],[rf,rw],[cut,.85]],paint,'#50646b',.49);
  // Exactly one rectangular medical module. Ribbed roof with a blue Star of Life.
  poly([[-.975,-.94],[-.94,-.985],[cut-.020,-.985],[cut,-.94],[cut,.94],[cut-.020,.985],[-.94,.985],[-.975,.94]],paint,'#33484d',.60);
  for(let j=-.72;j<=.73;j+=.18){line([[-.91,j],[cut-.075,j]],'#a9b7b6',.58);line([[-.91,j+.025],[cut-.075,j+.025]],'#f6f8ef',.38);}
  iaMedStar(g,-L*.43,0,B*.46,(x,y)=>dentPoint(x,y,marks));
  for(let i=0;i<5;i++){const y=-.75+i*.375;poly([[cut-.03,y-.09],[cut-.012,y-.09],[cut-.012,y+.09],[cut-.03,y+.09]],i%2===0?'#a82f36':'#b9c6c7','#33464c',.25);}
  for(const a of [-1,1]){poly([[-.96,a*.89],[-.925,a*.89],[-.925,a*.98],[-.96,a*.98]],'#992c36','#4d4446',.35);poly([[cut-.065,a*.91],[cut-.02,a*.91],[cut-.02,a*.98],[cut-.065,a*.98]],'#992c36','#4d4446',.35);}
 }else{
  poly([[rr,-rw],[rf,-rw],[rf+.01,0],[rf,rw],[rr,rw],[rr-.018,0]],paint,'#31454c',.52);
  for(const a of [-1,1])line([[rr+.035,a*.70],[rf-.036,a*.70]],tint(c,a<0?'white':'black',.22),.5);
  if((panels?.rear||0)<2){poly([[rr,-rw],[lo+.045,-.74],[lo+.007,-.51],[lo-.015,0],[lo+.007,.51],[lo+.045,.74],[rr,rw]],glass,'#21353e',.63);line([[lo+.045,-.39],[lo+.03,.42]],'#a8baba',.45);}
  else poly([[rr,-rw],[lo,-.70],[lo,.70],[rr,rw]],'#152329','#32474e');
  line([[-.62,0],[-.73,0]],'#24353c',.75);
  for(const a of [-1,1])poly([[-.955,a*.59],[-.82,a*.78],[-.85,a*.87],[-.94,a*.73]],'#873739','#3d5157',.39);
 }
 drawDamage(g,marks);drawGlassCracks(g,s,marks);g.restore();
 if(!bodyOnly){const d=sprungGeometry({spec:s});iaDrawEndMesh(g,{spec:s,color:c,alive,marks,panels,lightsOff:true},d,true,0);iaDrawEndMesh(g,{spec:s,color:c,alive,marks,panels,lightsOff:true},d,false,0);}
}
function iaAmbulanceBoxFaces(g,c,d,now){
 const {L,B,belt,roof,roll,pitch,project}=d,cut=.265*L,back=-.975*L,w=B*.97,marks=c.marks||[],col=c.alive?'#e4e7df':'#66696a',zt=roof-.4,z0=belt;
 const p=(x,y,z)=>project(...dentPoint(x,y,marks),z);
 const box=(fn,a,b,lo,hi,fill,stroke='#53646b',sw=.42)=>iaSuvPoly(g,[[a,lo],[b,lo],[b,hi],[a,hi]].map(q=>fn(...q)),fill,stroke,sw);
 const active=c.alive&&c.emergency&&!c.lightsOff,blink=Math.floor(now/180)%2;
 const lamp=(i)=>active&&i%2===blink?'#ff7770':'#992d37';
 function lettering(fn,x,z,word,size,color){
  const O=fn(x,z),X=fn(x+1,z),Z=fn(x,z+1);g.save();g.transform(X[0]-O[0],X[1]-O[1],Z[0]-O[0],Z[1]-O[1],...O);g.scale(1,-1);g.font='bold '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(word,0,0);g.restore();
 }
 if(Math.abs(roll)>.009){
  const side=roll>0?1:-1,f=(x,z)=>p(x,side*w,z);
  box(f,back,cut,z0,zt,tint(col,'black',.12),'#405158',.6);
  box(f,back,cut,z0,z0+2.5,'#cd4936',null);
  for(const [a,b] of [[-.90,-.64],[-.59,-.35],[-.31,-.10]]){box(f,a*L,b*L,z0+3,roof-6,tint(col,'black',.045),'#7d8c8c',.36);box(f,(a+.04)*L,(a+.08)*L,z0+5,z0+6,'#48585d',null);}
  if(side===1){box(f,-.31*L,.23*L,z0+.8,zt-3,tint(col,'black',.05),'#6e7d80');box(f,-.20*L,.09*L,z0+13,zt-5,'#304752','#a4b2b0');box(f,-.27*L,-.22*L,z0+8,z0+9.4,'#4a5b60',null);}
  iaMedStar(g,-.72*L,z0+15,6.7,f);lettering(f,-.31*L,z0+13,'AMBULANCE',4.0,'#ad443c');
  for(const [i,x] of [[0,back+2],[1,cut-4]])box(f,x,x+2.4,zt-3.2,zt-1,lamp(i),'#66777b',.28);
 }
 if(pitch>.009){
  const f=(y,z)=>p(cut,y,z);
  box(f,-w,w,z0,zt,col,'#667777',.55);box(f,-w,w,z0,z0+2.1,'#c94836',null);
  for(let i=0;i<7;i++){const y=(-.82+i*.274)*w;box(f,y-w*.105,y+w*.105,zt-4.3,zt-1.6,'#4a5e63');box(f,y-w*.084,y+w*.084,zt-3.95,zt-1.95,i%2===0?lamp(i>>1):'#c7d5d2',null);}
  lettering(f,0,zt-9,'AMBULANCE',4.3,'#ac3c35');
 }
 if(pitch<-.009){
  const f=(y,z)=>p(back,y,z),open=(c.panels?.rear||0)>=2;
  box(f,-w,w,z0,zt,col,'#4c6064',.55);
  box(f,-w*.82,w*.82,z0+.1,zt-5,open?'#1b2b31':col);
  if(!open){for(const s of [-1,1]){box(f,Math.min(s*.055*w,s*.66*w),Math.max(s*.055*w,s*.66*w),z0+13,zt-8,'#304752','#20333a');box(f,Math.min(s*.055*w,s*.75*w),Math.max(s*.055*w,s*.75*w),z0+.1,z0+2.6,'#cc4938',null);}box(f,-.018*w,.018*w,z0,zt-5,'#647479',null);}
  for(let i=0;i<5;i++){const y=(-.81+i*.405)*w;box(f,y-w*.13,y+w*.13,zt-4.15,zt-1.3,i===0||i===4?lamp(i===4?1:0):i===2?'#a98c42':'#c5d1ce','#586b70',.3);}
  for(const s of [-1,1])iaMedStar(g,s*w*.81,z0+8,2.5,f);
 }
}
function iaAmbulanceBeacons(g,c,d,now){
 if(!c.alive||!c.emergency||c.lightsOff)return;
 const blink=Math.floor(now/180)%2,pt=(x,y)=>d.project(...dentPoint(x*d.L,y*d.B,c.marks||[]),d.roof);
 for(let i=0;i<5;i+=2){if((i>>1)%2!==blink)continue;const y=-.75+i*.375;iaSuvPoly(g,[[.235,y-.09],[.253,y-.09],[.253,y+.09],[.235,y+.09]].map(q=>pt(...q)),'#ff766c',null);}
 for(const a of [-1,1])if((a===1?1:0)===blink)iaSuvPoly(g,[[-.96,a*.89],[-.925,a*.89],[-.925,a*.98],[-.96,a*.98]].map(q=>pt(...q)),'#ff766c',null);
}
let iaParkedAmbulanceSprite;
function iaDrawParkedAmbulance(g){
 if(!iaParkedAmbulanceSprite){
  const s=VEHICLES.ambulance,cv=document.createElement('canvas'),w=Math.ceil(s.length+12),h=Math.ceil(s.width+14);cv.width=w*2;cv.height=h*2;const q=cv.getContext('2d');q.translate(w,h);q.scale(2,2);paintVehicle(q,s,'#e5e9e1',100,true,false,false,false,[],false,null);iaParkedAmbulanceSprite={cv,w,h};
 }
 const {cv,w,h}=iaParkedAmbulanceSprite;g.drawImage(cv,-w/2,-h/2,w,h);
}

function iaAmbulanceDoorGlass(g,c,d){
 const {L,B,belt,roll,project}=d;if(Math.abs(roll)<.009)return;
 const side=roll>0?1:-1,marks=c.marks||[];
 const pt=(x,y,z)=>project(...dentPoint(x*L,side*y*B,marks),z);
 const upper=d.m.cabRoof-.8;
 // Actual front window rake and a vertical rear edge, not a triangle cut
 // from the windscreen texture. The glass plane meets the roof and belt.
 const pts=[pt(.30,.84,belt+.9),pt(.625,.84,belt+.9),pt(.438,.72,upper),pt(.30,.72,upper)];
 const gradient=g.createLinearGradient(...pts[0],...pts[3]);gradient.addColorStop(0,'#344e59');gradient.addColorStop(1,'#71868c');
 iaSuvPoly(g,pts,gradient,'#283d46',.48);
}

;

// engine-bays.js
'use strict';
// Original top-view mechanical drawings. Each family has its own engine and ancillary layout.
const bayLayouts={
 e30:['i6',false,65,'silver'], '180sx':['turbo4',false,45,'black'], neon:['turbo4',true,58,'black'],
 focus:['i4',true,55,'black'], yaris:['i4',true,51,'silver'], ambulance:['efi8',false,65,'black'], laurel:['i6',false,60,'silver'], caprice:['carb8',false,64,'blue'],
 '850':['i5',true,64,'silver'], stagea:['turbo6',false,63,'silver'], squire:['efi8',false,65,'blue'],
 tahoe:['efi8',false,62,'black'], vaz:['i4',false,49,'silver'], gaz:['i4',false,56,'silver'], prado:['diesel4',false,57,'silver'], discovery:['diesel4',false,58,'black'],
 hilux:['diesel4',false,55,'silver'], f250:['carb8',false,69,'blue'], d21:['i4',false,58,'silver'],
 econoline:['efi8',false,60,'black'], vanette:['service',false,45,'black'], sprinter:['diesel4',false,56,'black']
};
const bayCache=new Map();
function engineBayTexture(shape,paint,layer='all'){
 const key=shape+'|'+paint+'|'+layer;if(bayCache.has(key))return bayCache.get(key);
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
 if(layer!=='motor'){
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
 }
 if(layer!=='bay'){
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
    if(shape==='gaz'){dot(-3,0,12,metal(-15,-12,24,24,rubber),'#161c1c');dot(-3,0,8,'#444d4e','#737d7c');dot(-3,0,1.7,'#c7ccc7');hose([[8,0],[20,0],[24,-11]],4.5);}
    if(diesel)box(-len/2+4,-19,len-8,5,1.4,metal(-len/2,-19,len,5,chrome));
   }
   box(len/2-1,-half+2,6,2*half-4,2,'#212b2d');dot(len/2+2,-7,5,'#11191c','#7a8482');dot(len/2+2,8,4.4,'#121b1d','#6c7777');line([[len/2+3,-7],[len/2+5,8]],'#252c2e',2);g.restore();
   if(transverse){hose([[82,-29],[77,-17],[66,-12]],5);hose([[88,20],[79,15],[73,8]],4.3);}
   else{hose([[87,-18],[80,-16],[78,-6]],5);hose([[68,34],[69,20],[58,19]],4);hose([[20,-27],[25,-20],[31,-19]],2.9);}
 }
 }
 if(layer!=='motor'){
 // Perimeter fasteners, harness and crossmember.
 for(let x=9;x<105;x+=15){bolt(x,-47);bolt(x,47);}line([[8,-44],[53,-45],[85,-43]],'#161b1d',1.8);box(107,-47,3,94,.65,'#87918f','#222b2c');bolt(108,-36);bolt(108,36);
 }
 if(bayCache.size>=84)bayCache.delete(bayCache.keys().next().value);bayCache.set(key,cv);return cv;
}
const iaMotorPNGCache=new Map();
function iaMotorPNG(shape,paint){if(typeof Image==='function'){let im=iaMotorPNGCache.get(shape);if(!im){im=new Image();im.src='car-packs/engine-parts/'+encodeURIComponent(shape)+'.png'+(['yaris','ambulance'].includes(shape)?'?v=14':['neon','sprinter'].includes(shape)?'?v=12':['laurel','gaz'].includes(shape)?'?v=11':['tahoe','vaz'].includes(shape)?'?v=9':'');iaMotorPNGCache.set(shape,im);}if(im.complete&&im.naturalWidth>0)return im;}return engineBayTexture(shape,paint,'motor');}
// Crop transparent margins only; size by the engine family's actual footprint.
function iaMotorBounds(shape){
 const boxes={e30:[31,46,180,139],stagea:[34,46,174,139],laurel:[36,46,168,139],'850':[77,38,126,149],focus:[77,40,126,129],neon:[63,40,140,143],yaris:[80,43,120,119],ambulance:[39,49,160,133],vanette:[35,58,150,100]};
 return boxes[shape]||[36,46,166,139];
}
function drawEngineBay(g,c,x,end,hw){
 const span=end-x;if(span<=0)return;
 const revised=iaPanelModel(c.spec),marks=c.marks||[],paint=c.alive?(c.spec.shape==='ambulance'?'#e4e7df':c.color):'#62676b',p=(a,b)=>revised?dentPoint(a,b,marks):[a,b];
 const edge=[];for(let i=0;i<=14;i++){const t=i/14;edge.push(p(x+t*span,-hw*(1-t*.08)));}for(let i=1;i<=16;i++)edge.push(p(end,hw*(-.92+1.84*i/16)));for(let i=1;i<=14;i++){const t=1-i/14;edge.push(p(x+t*span,hw*(1-t*.08)));}for(let i=1;i<=16;i++)edge.push(p(x,hw*(1-2*i/16)));
 const clip=()=>{g.beginPath();edge.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();};
 g.save();clip();g.clip();g.fillStyle='#101719';g.fill();
 const bay=engineBayTexture(c.spec.shape,paint,'bay'),motor=iaMotorPNG(c.spec.shape,paint);
 // Warp the painted sheetmetal and radiator separately in horizontal bands.
 for(let i=0;i<16;i++){const ya=-hw+2*hw*i/16,yb=-hw+2*hw*(i+1)/16,ym=(ya+yb)/2,a=p(x,ym),b=p(end,ym);const dx=Math.max(.4,b[0]-a[0]);g.drawImage(bay,0,i*bay.height/16,bay.width,bay.height/16,a[0],ya+(a[1]+b[1])*.5-ym,dx,yb-ya+.2);}
 const pose=c.panels?.enginePose||{variant:1,angle:0,x:0,y:0};
 // Alpha-only engine layer: stays at its original mounting points for variant one.
 // Variant two is rotated and shifted inside the deformed bay, then clipped.
 const ax=x+span*.5,ay=0,front=Math.min(...Array.from({length:7},(_,i)=>p(end,hw*(-.45+i*.15))[0])),room=Math.max(1,front-x),ang=pose.variant===2?clamp(pose.angle,-Math.PI/6,Math.PI/6):0;
 const box=iaMotorBounds(c.spec.shape),type=bayLayouts[c.spec.shape]?.[0]||'i6',transverse=bayLayouts[c.spec.shape]?.[1],wide=['carb8','efi8','v6'].includes(type);
 const mw=span*(transverse?.76:wide?.86:.83),mh=hw*(transverse?1.58:wide?1.60:1.45),rx=Math.abs(Math.cos(ang))*mw*.5+Math.abs(Math.sin(ang))*mh*.5,ry=Math.abs(Math.sin(ang))*mw*.5+Math.abs(Math.cos(ang))*mh*.5,scale=Math.min(1,room/(2*rx+1),hw*.86/(ry+.3));
 const cx=pose.variant===2?clamp(ax+pose.x,x+rx*scale,Math.max(x+rx*scale,front-rx*scale)):ax,cy=pose.variant===2?clamp(pose.y,-Math.max(0,hw*.85-ry*scale),Math.max(0,hw*.85-ry*scale)):0;
 g.save();g.translate(cx,cy);g.rotate(ang);g.scale(pose.variant===2?scale:1,pose.variant===2?scale:1);g.drawImage(motor,box[0],box[1],box[2],box[3],-mw*.5,-mh*.5,mw,mh);g.restore();g.restore();
 clip();g.lineWidth=.8;g.strokeStyle='#10191b';g.stroke();
}

;

// door-layouts.js
'use strict';
// Model-specific openings. Coordinates are fractions of overall car length from
// its centre (front +0.5, rear -0.5). Never use the full cabin/glass span as a door.
// p = forward hinge edge, q = rear edge. The cargo sliding door has no hinge.
const doorLayouts={
 e30:[[.196,-.094]],'180sx':[[.105,-.125]],neon:[[.195,-.040],[-.047,-.236]],
 focus:[[.247,.024],[.018,-.201]],laurel:[[.205,-.030],[-.036,-.250]],caprice:[[.168,-.006],[-.012,-.188]],
 '850':[[.165,-.058],[-.064,-.232]],stagea:[[.118,-.055],[-.062,-.238]],squire:[[.147,-.031],[-.037,-.205]],
 tahoe:[[.205,-.032],[-.039,-.244]],prado:[[.205,-.032],[-.039,-.244]],discovery:[[.173,-.048],[-.054,-.226]],
 hilux:[[.24,.018],[.010,-.174]],f250:[[.245,.049]],d21:[[.25,.018]],
 econoline:[[.31,.105],[.10,-.02,'cargo','right'],[-.026,-.15,'rearhinge','right']],
 vanette:[[.39,.105],[.082,-.205,'slide']],
 sprinter:[[.305,.050],[.040,-.258,'slide','right']],
 p206:[[.233,.031,.0],[.025,-.184]],yaris:[[.206,-.066],[-.073,-.312]],pacer:[[.212,-.078]],
 vaz:[[.220,-.002],[-.009,-.224]],gaz:[[.205,.002],[-.005,-.205]],moskvich:[[.145,-.032],[-.038,-.193]],
 firetruck:[[.345,.153]],ambulance:[[.315,.143],[.115,-.16,'cargo','right']],schoolbus:[[.370,.226,'fold','right'],[-.365,-.458,'cargo','left']]
};
function doorsFor(spec,side){
 const layout=doorLayouts[spec.shape]||[];return layout.map(([front,rear,type,only],index)=>({front,rear,type:typeof type==='string'?type:'hinge',only,index,id:(side===-1?'left':'right')+index})).filter(d=>!d.only||d.only===(side===-1?'left':'right'));
}
function registerDoorImpact(c,point,face){
 if(face!=='left'&&face!=='right')return;
 const fx=Math.cos(c.a),fy=Math.sin(c.a),local=((point?.x??c.x)-c.x)*fx+((point?.y??c.y)-c.y)*fy,at=local/c.spec.length,side=face==='left'?-1:1;
 let best=null,dist=Infinity;for(const d of doorsFor(c.spec,side)){let offset=at>d.front?at-d.front:at<d.rear?d.rear-at:0;if(offset<dist){dist=offset;best=d;}}
 if(best&&dist<.039){c.doorHits||={};c.doorHits[best.id]=Math.min(6,(c.doorHits[best.id]||0)+1);}
}
function doorLevel(c,d,side){
 if(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))return c.panels?.doorDamage?.[d.id]?.level??c.doorHits?.[d.id]??0;
 if(c.doorHits&&!c.remote)return c.doorHits[d.id]||0;
 // Old online clients transmit only side-panel counters.
 const count=c.panels?.[side===-1?'left':'right']||0;return d.index===0?count:count>=3?count-1:0;
}
function drawModelDoors(g,c,now,seamsOnly=false){
 const B=c.spec.width/2,L=c.spec.length,paint=c.alive?c.color:tint(c.color,'black',.55),motion=Math.hypot(c.vx,c.vy),flutter=Math.sin(now*.009+c.id*1.9)*(.075+Math.min(.12,motion/600));
 for(let side of [-1,1])for(let d of doorsFor(c.spec,side)){
   const x=d.front*L,tail=d.rear*L,len=x-tail,sy=side*B*.94,level=doorLevel(c,d,side),inner=side*B*.76;
   // In closed state the seam delineates the exact same opening used by the moving panel.
   g.strokeStyle='#131d246f';g.lineWidth=.62;g.beginPath();g.moveTo(x,inner);g.lineTo(x,sy);g.lineTo(tail,sy);g.lineTo(tail,inner);g.stroke();
   if(d.type==='slide'){g.strokeStyle='#202c318a';g.beginPath();g.moveTo(tail,side*B*.88);g.lineTo(Math.max(-L*.455,tail-len*.8),side*B*.88);g.stroke();}
   const boarding=c.iaBoardDoor?.id===d.id?c.iaBoardDoor.amount:0;if(seamsOnly||level<2&&!boarding)continue;
   const isCab=d.type==='hinge',extent=B*(isCab?.69:.72);
   panelPoly(g,[[x,side*B*.985],[tail,side*B*.985],[tail+.6,side*extent],[x-.6,side*extent]],'#141c21','#080f13',.62);
   if(isCab){g.fillStyle='#58636a';g.fillRect(tail+len*.28,side===1?B*.73:-B*.88,len*.43,B*.13);}
   else{g.strokeStyle='#56625e';g.lineWidth=.6;for(let a=tail+2;a<x-1;a+=3){g.beginPath();g.moveTo(a,side*B*.78);g.lineTo(a,side*B*.92);g.stroke();}}
   if(d.type==='slide'){
    // The panel lifts a few centimetres out of its track and travels backwards
    // parallel to the body; its length never changes, even on a long wheelbase.
    const travel=Math.min(len*.90,tail+L*.455),slide=Math.max(0,travel*clamp(.42+(level-2)*.18+flutter*.2,.36,1)),px=x-slide;
    g.save();g.translate(px,side*(B+1.8));const depth=B*.24;
    panelPoly(g,[[0,-side*.5],[-len, -side*.5],[-len,side*depth],[0,side*depth]],paint,'#0d151a',.7);
    g.fillStyle=tint(paint,'white',.22);g.fillRect(-len+.8,side===1?depth-1:-depth,len-1.8,.8);
    g.fillStyle='#17232a';g.fillRect(-len*.18-1,side*depth*.2-1,3,1.4);
    g.restore();continue;
   }
   const rearHinge=d.type==='rearhinge',hinge=rearHinge?tail:x,dir=rearHinge?1:-1;
   // Door length comes from the closed seam, without stretching or an overhanging frame.
   const angle=boarding?boarding*1.1:level>=3?clamp(.85+flutter*3.2,.30,1.35):.25+flutter*.22;
   g.save();g.translate(hinge,sy);g.rotate(side*dir*angle);
   const depth=B*(isCab?.30:.25),glass=B*.27;
   const tip=dir*len;
   if(isCab){panelPoly(g,[[0,0],[tip,0],[tip*.92,-side*glass],[tip*.25,-side*glass]],'#36505be0','#131d22',.6);}
   panelPoly(g,[[0,0],[tip,0],[tip*.97,side*depth],[dir*.5,side*depth]],paint,'#10191e',.65);
   g.strokeStyle=tint(paint,'white',.3);g.lineWidth=.6;g.beginPath();g.moveTo(dir*.8,side*depth*.78);g.lineTo(tip*.97,side*depth*.78);g.stroke();
   g.fillStyle='#18232b';g.fillRect(tip*.75-1.2,side*depth*.35-.55,2.4,1.1);
   g.fillStyle='#a2aeb4';g.fillRect(-.75,-.75,1.5,1.5);g.restore();
 }
}

;

// body-panels.js
'use strict';
// Visual panel topology for the revised shells. X is forward, Y right.
// Coordinates are normalized to the existing half-length and half-width.
const iaPanelModels=Object.freeze({
 e30:{hood:.458,rearHinge:-.73,rearEdge:-.961,roofWidth:.612,frontSeam:.964,rearSeam:-.975,deck:true,frontHinge:true},
 focus:{hood:.59,rearHinge:-.78,rearEdge:-.972,roofWidth:.602,frontSeam:.975,rearSeam:-.98,deck:true},
 '180sx':{hood:.36,rearHinge:-.37,rearEdge:-.91,roofWidth:.60,frontSeam:.925,rearSeam:-.975},
 stagea:{hood:.44,rearHinge:-.855,rearEdge:-.96,roofWidth:.68,frontSeam:.95,rearSeam:-.99},
 hilux:{hood:.54,rearHinge:-.965,rearEdge:-1,roofWidth:.66,frontSeam:.95,rearSeam:-.97,tailgate:true},
 f250:{hood:.53,rearHinge:-.967,rearEdge:-1,roofWidth:.68,frontSeam:.965,rearSeam:-.975,tailgate:true},
 d21:{hood:.52,rearHinge:-.96,rearEdge:-1,roofWidth:.69,frontSeam:.962,rearSeam:-.965,tailgate:true},
 econoline:{hood:.64,rearHinge:-.91,rearEdge:-1,roofWidth:.85,frontSeam:.955,rearSeam:-.965,barn:true},
 vanette:{hood:.82,rearHinge:-.79,rearEdge:-.98,roofWidth:.87,frontSeam:.90,rearSeam:-.96},
 tahoe:{hood:.49,rearHinge:-.78,rearEdge:-.97,roofWidth:.75,frontSeam:.972,rearSeam:-.97},
 yaris:{hood:.59,rearHinge:-.665,rearEdge:-.995,roofWidth:.73,frontSeam:.965,rearSeam:-.983},
 ambulance:{hood:.70,rearHinge:-.965,rearEdge:-.993,roofWidth:.94,frontSeam:.973,rearSeam:-.985,barn:true},
 prado:{hood:.46,rearHinge:-.96,rearEdge:-.99,roofWidth:.78,frontSeam:.971,rearSeam:-.978,sideRear:true},
 discovery:{hood:.42,rearHinge:-.965,rearEdge:-.99,roofWidth:.83,frontSeam:.974,rearSeam:-.98,sideRear:true},
 neon:{hood:.43,rearHinge:-.73,rearEdge:-.97,roofWidth:.65,frontSeam:.971,rearSeam:-.977,deck:true},
 sprinter:{hood:.68,rearHinge:-.95,rearEdge:-.995,roofWidth:.88,frontSeam:.96,rearSeam:-.98,barn:true},
 laurel:{hood:.421,rearHinge:-.70,rearEdge:-.97,roofWidth:.73,frontSeam:.97,rearSeam:-.97,deck:true},
 gaz:{hood:.425,rearHinge:-.61,rearEdge:-.97,roofWidth:.77,frontSeam:.97,rearSeam:-.97,deck:true},
 vaz:{hood:.51,rearHinge:-.66,rearEdge:-.96,roofWidth:.79,frontSeam:.972,rearSeam:-.965,deck:true},
 '850':{hood:.44,rearHinge:-.84,rearEdge:-.98,roofWidth:.73,frontSeam:.974,rearSeam:-.98}
});
function iaPanelModel(s){return iaPanelModels[s.shape]||null;}
function iaPanelTopology(s){
 const m=iaPanelModel(s);if(!m)return null;
 const L=s.length/2,B=s.width/2,rect=(a,b,y0,y1)=>[a*L,y0*B,b*L,y1*B];
 const zones={hoodLeft:rect(m.hood,1,-1,-.30),hoodCenter:rect(m.hood,1,-.30,.30),hoodRight:rect(m.hood,1,.30,1),
 frontBumper:rect(m.frontSeam,1,-1,1),rearBumper:rect(-1,m.rearSeam,-1,1),
 rearLid:rect(-1,m.tailgate?-.87:m.barn?-.82:m.rearHinge,-1,1)};
 for(const side of [-1,1]){
  const n=side<0?'left':'right',doors=doorsFor(s,side),y0=side<0?-1:.55,y1=side<0?-.55:1;
  zones[n+'FrontWing']=rect(doors[0].front*2,1,y0,y1);
  zones[n+'RearWing']=rect(-1,doors.at(-1).rear*2,y0,y1);
  for(const door of doors)zones[door.id]=rect(door.rear*2,door.front*2,y0,y1);
 }
 return {zones,parts:{...(m.sideRear?{rearDoor:{id:s.shape+'.rearDoor',attached:true,hinge:'right'},spareWheel:{id:s.shape+'.spareWheel',parent:s.shape+'.rearDoor',attached:true}}:{}),frontBumper:{id:s.shape+'.frontBumper',attached:true,seam:m.frontSeam},rearBumper:{id:s.shape+'.rearBumper',attached:true,seam:m.rearSeam}},hood:['hoodLeft','hoodCenter','hoodRight']};
}
function iaPanelHit(c,point,face=iaVisualImpactFace(c,point)){
 const m=iaPanelModel(c.spec);if(!m)return null;
 const L=c.spec.length/2,B=c.spec.width/2,co=Math.cos(c.a),si=Math.sin(c.a);
 let dx=(point?.x??c.x+co*L)-c.x,dy=(point?.y??c.y+si*L)-c.y;
 if(Math.hypot(dx,dy)<2&&point?.nx!==undefined){dx=point.nx*L;dy=point.ny*L;}
 const x=(dx*co+dy*si)/L,y=(-dx*si+dy*co)/B,top=iaPanelTopology(c.spec),side=face==='left'?-1:1;
 let zone,secondary=null;
 if(face==='front'){zone=y<-.30?'hoodLeft':y>.30?'hoodRight':'hoodCenter';secondary='frontBumper';}
 else if(face==='rear'){zone='rearLid';secondary='rearBumper';}
 else {const n=side<0?'left':'right',doors=doorsFor(c.spec,side);const door=doors.find(d=>x/2<=d.front&&x/2>=d.rear);
  zone=door?door.id:x/2>doors[0].front?n+'FrontWing':x/2<doors.at(-1).rear?n+'RearWing':doors.reduce((a,b)=>Math.abs(x/2-(a.front+a.rear)/2)<Math.abs(x/2-(b.front+b.rear)/2)?a:b).id;
 }
 const corner=(face==='front'||face==='rear')&&Math.abs(y)>.48;
 return {zone,secondary,bounds:top.zones[zone],corner,side:y<0?-1:1,wing:corner?(y<0?'left':'right')+(face==='front'?'FrontWing':'RearWing'):null};
}
function iaPanelImpact(c,n,point,face,p){
 const hit=iaPanelHit(c,point,face);if(!hit)return false;
 p.zones||={};p.doorDamage||={};
 const van=c.spec.bodyClass==='van'||c.spec.shape==='ambulance',stress=Math.min(6,Math.pow(Math.max(0,n-1.5)/12,1.15)*(van&&face!=='front'?1.35:1));
 const increment=(k,scale=1)=>p.zones[k]=Math.min(12,(p.zones[k]||0)+stress*scale);
 increment(hit.zone);if(hit.secondary)increment(hit.secondary,.88);if(hit.wing&&(face!=='front'||p.hoodOpen||p.hoodDetached))increment(hit.wing,.8);
 if(face==='front'){
  if(hit.corner&&n>=24){p.mirrorLost||={};p.mirrorLost[hit.side]=true;}
  if(p.hoodOpen||p.hoodDetached){if(hit.corner&&n>=5){p.lampYaw||={};p.lampYaw[hit.side]=p.lampYaw[hit.side]??(iaVfxRand()<.5?-1:1)*Math.PI/18;}}
  p.frontHits=(p.frontHits||0)+1;if(n>=18||p.frontHits===1&&iaVfxRand()<.15)iaOpenHood(c,p);if(p.frontHits===2&&!p.hoodOpen&&!p.hoodDetached)p.hoodOpenIn=5;else if(p.frontHits>2&&n>=5)iaOpenHood(c,p);
  p.frontStrongHits=(p.frontStrongHits||0)+(n>15?1:0);if(!p.enginePose&&n>=9)p.enginePose={variant:1,angle:0,x:0,y:0};if(n>=22||p.frontStrongHits>=2){const sign=hit.side||1;p.enginePose={variant:2,angle:sign*Math.min(Math.PI/6,(n-8)*.018+(p.frontStrongHits||0)*.038),x:-Math.min(4,n*.13),y:-sign*Math.min(3,n*.09)};}p.frontEnergy=(p.frontEnergy||0)+n;
  p.hood=Math.max(...['hoodLeft','hoodCenter','hoodRight'].map(k=>p.zones[k]||0));
 }else if(face==='rear'){
  p.rearHits=(p.rearHits||0)+1;
  if(p.rear===2){if(van&&iaVfxRand()<.20){p.rear=1;p.rearOpenIn=null;p.rearOpenFor=0;p.rearShut=true;}else p.rear=3;}
  else if(p.rear!==3){if(p.rearHits===2){p.rear=1;p.rearOpenIn=3;}else if(p.rearHits>2&&n>=5)iaOpenRear(c,p);else if(p.rearShut){p.rearOpenIn=3;p.rearShut=false;}}
 }else p[face]=Math.max(0,...Object.keys(p.zones).filter(k=>k.startsWith(face)).map(k=>p.zones[k]));
 if(c.spec.bodyClass==='pickup'&&c.spec.shape!=='d21'&&typeof iaDetachPickupBar==='function'&&((hit.zone==='rearLid'&&p.zones[hit.zone]>=4.3)||(/RearWing$/.test(hit.zone)&&p.zones[hit.zone]>=4.5)))iaDetachPickupBar(c);
 if(/^left\d|^right\d/.test(hit.zone)){
  const d=p.doorDamage[hit.zone]||={energy:0,hits:0,level:0};d.energy+=n;d.hits++;
  const rearDoor=!hit.zone.endsWith('0');
  if(rearDoor){if(d.hits===2&&d.level<2)d.openIn=3;else if(d.hits>2&&n>=5){d.level=2;d.openIn=null;}if(d.level>=2&&(n>=25||d.energy>=30&&d.hits>=3))d.level=3;}
  else{if(n>=(van?20:25)||d.energy>=(van?24:30)&&d.hits>=3)d.level=3;else if(n>(van?9:12))d.level=Math.max(d.level,2);}
  if(!rearDoor&&d.level>=3){p.mirrorLost||={};p.mirrorLost[hit.side]=true;}
  c.doorHits||={};c.doorHits[hit.zone]=d.level;
 }
 return true;
}
// Shared attached bumper caps. Their distinct identities and seam coordinates
// are used by the same panel map. No separate HP or detachment rule is added.
function iaSeamPoints(s,marks,front){const m=iaPanelModel(s),L=s.length/2,B=s.width/2,x=(front?m.frontSeam:m.rearSeam)*L;return Array.from({length:21},(_,i)=>dentPoint(x,(-1.5+i*.15)*B,marks));}
function iaBumperCut(g,s,marks){
 const pts=[...iaSeamPoints(s,marks,true),...iaSeamPoints(s,marks,false).reverse()];g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
}
function iaSharedBumperTop(g,c,d=null){
 const s=c.spec,m=iaPanelModel(s),L=s.length/2,B=s.width/2,col=c.alive?c.color:'#55595c';
 g.save();if(d)g.transform(d.cp,-d.sp*d.sr,0,d.cr,-d.sp*(d.belt-d.lift),-d.cp*d.sr*(d.belt-d.lift));
 for(const front of [true,false]){
  const seam=(front?m.frontSeam:m.rearSeam)*L,sign=front?1:-1;
  g.save();g.beginPath();const edge=iaSeamPoints(s,c.marks||[],front);edge.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.lineTo(sign*(L+15),B*1.5);g.lineTo(sign*(L+15),-B*1.5);g.closePath();g.clip();
  // Shape and deformations are identical to the shell; separate material draw.
  bodyContour(g,s,c.marks||[]);const gr=g.createLinearGradient(0,-B,0,B);
  if(s.shape==='d21'||s.shape==='vanette'||s.shape==='vaz'){gr.addColorStop(0,'#252d31');gr.addColorStop(.2,'#5c6365');gr.addColorStop(.58,'#454e52');gr.addColorStop(1,'#202b30');}else if(['f250','econoline','tahoe'].includes(s.shape)){gr.addColorStop(0,'#67777c');gr.addColorStop(.16,'#dce3e2');gr.addColorStop(.52,'#a7b4b7');gr.addColorStop(1,'#67777c');}else{gr.addColorStop(0,tint(col,'black',.42));gr.addColorStop(.15,tint(col,'white',.26));gr.addColorStop(.52,col);gr.addColorStop(1,tint(col,'black',.45));}g.fillStyle=gr;g.fill();g.strokeStyle='#1e272a';g.lineWidth=.48;g.stroke();g.clip();
  if(s.shape==='vanette'&&front){
   const p=(u,v)=>dentPoint(L*u,B*v,c.marks||[]),seg=(a,b,col,w)=>{g.beginPath();g.moveTo(...p(...a));g.lineTo(...p(...b));g.strokeStyle=col;g.lineWidth=w;g.stroke();};
   for(const side of [-1,1]){seg([.925,side*.64],[.975,side*.46],'#a2b0b2',.60);seg([.942,side*.73],[.978,side*.59],'#28373d',.68);}
   seg([.965,-.28],[.965,.28],'#1b282e',.85);
  }
  g.strokeStyle='#d4dddd60';g.lineWidth=.5;g.beginPath();edge.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();drawDamage(g,(c.marks||[]).filter(m=>!m.geometryOnly));g.restore();
 }
 g.restore();
}
// Tailgate of the pickup hinges at its lower edge. Hatches of both Nissans
// hinge at the roof, and follow the sprung 2.5D geometry, not the ground.
function iaDrawRearPanel(g,c,d,now){
 const m=iaPanelModel(c.spec),hits=c.panels?.rear||0;if(!m||hits<2)return;
 const {L,B,belt,roof,rocker,project}=d,col=c.alive?(c.spec.shape==='ambulance'?'#e4e7df':c.color):'#54575b';
 const width=B*(m.tailgate?.84:m.roofWidth),rear=m.rearEdge*L,hinge=m.rearHinge*L;
 const poly=(pts,fill,stroke='#152026',w=.65)=>{g.beginPath();pts.map(p=>project(...p)).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const p=(x,y,z)=>{const v=dentPoint(x,y,c.marks||[]);return [v[0],v[1],z];};
 if(m.barn){
  const x=-L+.8,base=rocker+3,w=B*.86;
  poly([[x,-w,base],[x,w,base],[x,w,roof-1],[x,-w,roof-1]],'#111b20');
  if(hits<3)for(const side of [-1,1]){const a=c.panels.rearAngles?.[side]??.92,y=side*w,xx=x-w*Math.sin(a),yy=y-side*w*Math.cos(a);poly([[x,y,base],[xx,yy,base],[xx,yy,roof-1],[x,y,roof-1]],col);poly([[x,y,roof-1],[xx,yy,roof-1],[xx+1.15,yy+side*.65,roof-1],[x+1.15,y+side*.65,roof-1]],tint(col,'white',.24));poly([[x+(xx-x)*.16,y+(yy-y)*.16,roof-5],[x+(xx-x)*.84,y+(yy-y)*.84,roof-5],[x+(xx-x)*.84,y+(yy-y)*.84,roof-12],[x+(xx-x)*.16,y+(yy-y)*.16,roof-12]],'#33444e');if(c.spec.shape==='ambulance')poly([[x,y,belt-1],[xx,yy,belt-1],[xx,yy,belt+2],[x,y,belt+2]],'#cb4936',null);}
 }else if(m.deck){
  const w=B*.85,h=hinge,span=h-rear;
  poly([p(h,-w,belt),p(h,w,belt),p(rear,w,belt),p(rear,-w,belt)],'#10191e');
  poly([p(h-.8,-w*.83,belt-.6),p(h-.8,w*.83,belt-.6),p(rear+1,w*.83,belt-.6),p(rear+1,-w*.83,belt-.6)],'#303b41');
  if(hits<3){const a=.98+.15*Math.sin(now*.008+c.id),x=h-span*Math.cos(a),z=belt+span*Math.sin(a);poly([p(h,-w,belt),p(h,w,belt),p(x,w,z),p(x,-w,z)],col);poly([p(h,-w,belt),p(x,-w,z),p(x,-w*.93,z-.6),p(h,-w*.93,belt-.6)],tint(col,'black',.31));}
 }else if(m.tailgate){
  const x=-L+.7,base=rocker+2,span=belt-base;
  poly([p(x,-width,base),p(x,width,base),p(x,width,belt),p(x,-width,belt)],'#10191d');
  if(hits<3){const angle=.70+.14*Math.sin(now*.009+c.id),end=x-span*Math.sin(angle),z=base+span*Math.cos(angle);
   poly([p(x,-width,base),p(x,width,base),p(end,width,z),p(end,-width,z)],col);
   poly([p(end,-width*.88,z),p(end,width*.88,z),p(end+1,width*.88,z),p(end+1,-width*.88,z)],'#293236');
  }
 }else{
  poly([p(hinge,-width,roof),p(hinge,width,roof),p(rear,width,belt),p(rear,-width,belt)],'#11191e');
  poly([p(hinge-.6,-width*.77,roof-.4),p(hinge-.6,width*.77,roof-.4),p(rear+1.2,width*.77,belt+.4),p(rear+1.2,-width*.77,belt+.4)],'#263136');
  if(hits<3){
   const angle=.85+.11*Math.sin(now*.008+c.id),dx=rear-hinge,dz=belt-roof;
   const xx=hinge+dx*Math.cos(angle)+dz*Math.sin(angle),zz=roof-dx*Math.sin(angle)+dz*Math.cos(angle);
   const A=p(hinge,-width,roof),B0=p(hinge,width,roof),C=p(xx,width,zz),D=p(xx,-width,zz);
   poly([A,B0,C,D],col);const mid=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
   const a=mid(A,D,.10),b=mid(B0,C,.10),e=mid(A,D,.84),f=mid(B0,C,.84);
   poly([mid(a,b,.07),mid(a,b,.93),mid(e,f,.93),mid(e,f,.07)],'#29383e','#111b20',.45);
  }
 }
}
// Animating body panels in the same orthographic space as the sprung shell.
function iaDrawHood(g,c,d,now){
 const p=c.panels,m=iaPanelModel(c.spec);if(!m||!p?.hoodOpen||p.hoodDetached)return;
 const {L,B,belt,project}=d,base=m.hood*L,nose=(m.frontSeam-.015)*L,h=m.frontHinge?nose:base,dir=m.frontHinge?-1:1,w=B*.72,span=Math.max(2,nose-base),a=.97+.14*Math.sin(now*.008+c.id)*(1+Math.min(.6,Math.hypot(c.vx,c.vy)/300)),z=belt+span*Math.sin(a),tip=h+dir*span*Math.cos(a),col=c.alive?(c.spec.shape==='ambulance'?'#e4e7df':c.color):'#54575b';
 const pt=(x,y,z)=>project(x,y,z),points=[pt(h,-w,belt+.5),pt(tip,-w*.88,z),pt(tip,w*.88,z),pt(h,w,belt+.5)];
 const gr=g.createLinearGradient(...points[0],...points[1]);gr.addColorStop(0,tint(col,'black',.34));gr.addColorStop(.4,col);gr.addColorStop(1,tint(col,'white',.20));panelPoly(g,points,gr,'#17242b',.7);
 const bend=clamp((p.hood||0)*.35,0,1.6);g.beginPath();g.moveTo(...pt(h+dir*span*.13,-w*.82,belt+span*.22));g.lineTo(...pt(tip-bend,0,z-.5));g.lineTo(...pt(h+dir*span*.13,w*.82,belt+span*.22));g.strokeStyle='#24343d8c';g.lineWidth=.55;g.stroke();if(c.spec.shape==='850')ia850HoodGrille(g,c,d,tip,z,w);
}
// Mask the actual projected opaque upper surfaces. Subtract each separately
// (overlapping polygons in one even-odd path would re-expose their intersection).
function iaDoorOcclusion(g,c,d){
 const {L,B,belt,roof,lo,hi,rlo,rhi,project}=d,m=d.m,marks=c.marks||[];
 const cut=points=>{g.beginPath();g.rect(-L*4,-B*7,L*8,B*14);points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip('evenodd');};
 const p=(x,y,z)=>project(...dentPoint(x,y,marks),z);
 const outline=[];for(let i=0;i<m.outline.length;i++){const a=m.outline[i],b=m.outline[(i+1)%m.outline.length],n=Math.max(1,Math.ceil(Math.hypot((a[0]-b[0])*L,(a[1]-b[1])*B)/2));for(let j=0;j<n;j++){let t=j/n;outline.push(p((a[0]+(b[0]-a[0])*t)*L,(a[1]+(b[1]-a[1])*t)*B,belt));}}
 cut(outline);
 const rw=B*(iaBlueprintRoofWidth[c.spec.shape]??.68);
 const rect=(a,b,wa,wb,za,zb)=>cut([p(a,-wa,za),p(b,-wb,zb),p(b,wb,zb),p(a,wa,za)]);
 if(c.spec.shape==='ambulance'){
  const x=m.boxFront*L;
  rect(-L*.985,x,B*.985,B*.985,roof,roof);
  rect(x,rhi,B*.72,B*.72,m.cabRoof,m.cabRoof);
  rect(rhi,hi,B*.72,B*.85,m.cabRoof,belt);
  // exposed vertical wall of the medical box masks any far-side door
  for(const side of [-1,1])cut([p(-L*.985,side*B*.985,belt),p(x,side*B*.985,belt),p(x,side*B*.985,roof),p(-L*.985,side*B*.985,roof)]);
 }else{
  rect(rlo,rhi,rw,rw,roof,roof);rect(lo,rlo,B*.90,rw,belt,roof);rect(rhi,hi,rw,B*.90,roof,belt);
  for(const side of [-1,1])cut([p(lo,side*B*.90,belt),p(hi,side*B*.90,belt),p(rhi,side*rw,roof),p(rlo,side*rw,roof)]);
 }
}
function iaDrawVanDoors(g,c,d,now,stage='near'){
 const {L,B,belt,roof,rocker,project}=d,p=c.panels;if(!p)return;
 const col=c.alive?(c.spec.shape==='ambulance'?'#e4e7df':c.color):'#54575b',near=Math.abs(d.roll)>.009?Math.sign(d.roll):0;
 const poly=(a,fill,stroke='#16232a',w=.52)=>panelPoly(g,a.map(x=>project(...x)),fill,stroke,w);
 for(const side of [-1,1]){
  const far=near!==0&&side!==near;if(stage==='far'?!far:far)continue;
  for(const door of doorsFor(c.spec,side)){
   const level=doorLevel(c,door,side),boarding=c.iaBoardDoor?.id===door.id?c.iaBoardDoor.amount:0;if(level<2&&!boarding||level>=3)continue;
   const f=door.front*c.spec.length,b=door.rear*c.spec.length,len=f-b,cab=c.spec.shape==='ambulance'&&door.index===0,box=c.spec.shape==='ambulance'&&!cab;
   const sy=side*(box?B*.97:Math.min(d.widthAt((f+b)/2)-.2,B*(cab?.845:.975))),z0=rocker+2,z1=(cab?d.m.cabRoof:roof)-1.1,glass=door.type==='hinge'||c.spec.shape==='vanette'||cab;
   g.save();if(stage==='near')iaDoorOcclusion(g,c,d);
   const swing=boarding?boarding*1.05:clamp((level>=3?.83:.36)+(level>=3?.28:.05)*Math.sin(now*.01+c.id+side)-(c.roll||0)*side*.13,.18,1.2);
   let aX=f,aY=sy,bX=b,bY=sy;
   if(door.type==='slide'){const travel=Math.min(len*.8,Math.max(1,b+L-2))*clamp(.45+(level-2)*.25,.4,1);aX-=travel;bX-=travel;aY=bY=side*(B+1.7);}
   else if(door.type==='rearhinge'){aX=b+len*Math.cos(swing);aY=sy+side*len*Math.sin(swing);}
   else {bX=f-len*Math.cos(swing);bY=sy+side*len*Math.sin(swing);}
   const upperInset=glass?Math.max(0,Math.abs(sy)-B*(cab?.72:iaBlueprintRoofWidth[c.spec.shape]??.75))*.85:0;
   const P=(t,z)=>[aX+(bX-aX)*t,aY+(bY-aY)*t-side*upperInset*clamp((z-belt)/Math.max(1,z1-belt),0,1),z],outer=(t,z)=>{const q=P(t,z);q[1]+=side*.6;return q;};
   const rake=cab?.45:(door.index===0&&door.type==='hinge'?.25:0);
   poly([P(0,z0),P(1,z0),P(1,z1),P(rake,z1),P(0,belt+.5)],col);
   if(glass)poly([P(.08,belt+1),P(.92,belt+1),P(.92,z1-1.4),P(Math.max(rake+.03,.08),z1-1.4)],'#344953','#18242b');
   poly([P(rake,z1),P(1,z1),outer(1,z1),outer(rake,z1)],tint(col,'white',.3));
   if(c.spec.shape==='ambulance')poly([P(0,belt-1.4),P(1,belt-1.4),P(1,belt+.1),P(0,belt+.1)],'#cc4835',null);
   poly([P(.73,belt-1),P(.87,belt-1),P(.87,belt-.3),P(.73,belt-.3)],'#b8c0bd');
   if(door.index===0&&!(c.panels?.mirrorLost?.[side])){
    const mirrorT=clamp((f-d.m.mirrors*L)/Math.max(1,len),.03,.35);
    const anchor=P(mirrorT,belt+.25);iaDrawMirrorHousing(g,c,d,side,anchor);
   }
   g.restore();
  }
 }
}
function iaEndStation(d,front,y){const pts=d.m.outline,sign=front?1:-1;let best=-Infinity;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if(y<Math.min(a[1],b[1])-1e-6||y>Math.max(a[1],b[1])+1e-6)continue;const dy=b[1]-a[1];const x=Math.abs(dy)<1e-6?Math.max(sign*a[0],sign*b[0]):sign*(a[0]+(b[0]-a[0])*(y-a[1])/dy);best=Math.max(best,x);}return sign*d.L*(Number.isFinite(best)?best:.8);}
function iaHeadLampPoint(c,d,side){
 if(c.spec.shape==='180sx')return ia180sxLampOrigin(c,d,side);
 return iaStockLampOrigin(c,d,side);
}
function iaHeadLampYaw(c,side){return c.panels?.lampYaw?.[side]||0;}

// Attached mirror: base is a deformed body point; an open door renders its own mirror.
function iaDrawMirrorHousing(g,c,d,side,anchor){
 const [x,y,z]=anchor,s=c.spec.shape,wide=['econoline','ambulance','sprinter','firetruck','schoolbus'].includes(s),a=wide?2.9:2.05,b=wide?3.9:2.4, q=(dx,dy)=>d.project(x+dx,y+side*dy,z+.15);
 const paint=wide?'#49575d':c.alive?c.color:'#586164';
 panelPoly(g,[q(-.9,-.35),q(.9,-.35),q(1.0,b*.8),q(-.9,b*.8)],'#263137','#172229',.35);
 panelPoly(g,[q(-a,b*.55),q(a*.68,b*.55),q(a,b),q(a*.60,b+1.0),q(-a,b+1)],paint,'#15242b',.43);
 g.beginPath();g.moveTo(...q(-a*.7,b+1));g.lineTo(...q(a*.4,b+1));g.strokeStyle='#b6c8cb';g.lineWidth=.4;g.stroke();
}
function iaDrawAttachedMirrors(g,c,d,stage){
 const s=c.spec,near=Math.abs(d.roll)>.009?Math.sign(d.roll):0;
 for(const side of [-1,1]){
  if(s.shape==='gaz'&&side===1)continue;
  const far=near!==0&&side!==near;if((stage==='far')!==far)continue;
  const door=doorsFor(s,side)[0];if(c.panels?.mirrorLost?.[side]||doorLevel(c,door,side)>=2||c.iaBoardDoor?.id===door.id)continue;
  const x=d.m.mirrors*d.L,w=d.widthAt(x),p=dentPoint(x,side*(w-.16),c.marks||[]);
  iaDrawMirrorHousing(g,c,d,side,[...p,d.belt+.35]);
 }
}
function iaVisualImpactFace(c,point){
 const f=impactFace(c,point);if(!iaPanelModel(c.spec)||!point)return f;
 const co=Math.cos(c.a),si=Math.sin(c.a),dx=(point.x??c.x)-c.x,dy=(point.y??c.y)-c.y,x=(dx*co+dy*si)/(c.spec.length*.5),y=(-dx*si+dy*co)/(c.spec.width*.5),nn=(point.nx||0)*co+(point.ny||0)*si;
 if(Math.abs(x)>=.66&&Math.abs(nn)>.48&&nn*x>0||Math.abs(x)>=.86&&Math.abs(y)>.55)return x>=0?'front':'rear';
 return f;
}

;

// end-mesh.js
'use strict';
// Original model-specific front/rear sections. These are physical shell cross
// sections, not another top sprite. Each row: height, inset from outer contour
// in game units, half-width multiplier. Height 1 joins the clipped upper shell.
const iaEndProfiles={
 e30:{front:[[0,2.5,.80],[.14,1.6,.91],[.26,.45,.96],[.41,.45,.96],[.50,1.5,.94],[.56,1.65,.94],[.94,1.1,.94],[1,0,.95]],rear:[[0,2.6,.78],[.15,1.5,.91],[.26,.35,.97],[.40,.22,.98],[.49,1.3,.96],[.55,1.4,.95],[.93,1.1,.95],[1,0,.96]],head:[.37,.91,.59,.92],tail:[.52,.91,.55,.9]},
 focus:{front:[[0,4.1,.68],[.12,2.9,.83],[.27,1.1,.91],[.40,.55,.93],[.49,1.2,.92],[.56,1.6,.92],[.92,1.3,.93],[1,0,.95]],rear:[[0,3.9,.68],[.15,2.6,.85],[.24,.85,.94],[.40,.35,.96],[.49,1.2,.94],[.55,1.3,.94],[.92,1.15,.93],[1,0,.95]],head:[.50,.96,.60,.93],tail:[.58,.94,.55,.91]},
 yaris:{
  front:[[0,3.8,.72],[.13,2.5,.85],[.22,.7,.95],[.37,.3,.96],[.44,1.15,.95],[.52,1.35,.95],[.92,1.05,.94],[1,0,.96]],
  rear:[[0,3.4,.73],[.13,2.2,.87],[.22,.60,.96],[.38,.35,.96],[.44,1.15,.96],[.53,1.4,.95],[.92,1.05,.94],[1,0,.96]],
  head:[.53,.95,.65,.94],tail:[.70,.98,.57,.94]
 },
 ambulance:{
  front:[[0,3.9,.73],[.13,2.7,.88],[.22,.65,.95],[.37,.35,.95],[.44,1.55,.94],[.53,1.6,.95],[.92,1.1,.95],[1,0,.96]],
  rear:[[0,3.5,.80],[.13,2.2,.91],[.22,.35,.98],[.38,.15,.99],[.44,1.2,.98],[.53,1.2,.98],[.92,.8,.98],[1,0,.98]],
  head:[.65,.96,.57,.92],tail:[.81,.98,.48,.89]
 },
 '850':{
  front:[[0,3.6,.78],[.13,2.1,.89],[.22,.55,.94],[.37,.40,.96],[.43,1.65,.94],[.53,1.75,.94],[.91,1.35,.93],[1,0,.95]],
  rear:[[0,3.3,.77],[.13,1.8,.90],[.24,.45,.95],[.38,.35,.96],[.44,1.25,.94],[.53,1.35,.93],[.91,1.2,.92],[1,0,.95]],
  head:[.49,.90,.57,.90],tail:[.80,.96,.48,.94]
 },
 tahoe:{
  front:[[0,4.8,.68],[.12,3.0,.84],[.22,.65,.89],[.38,.25,.91],[.44,1.8,.90],[.50,2.0,.92],[.89,1.65,.93],[1,0,.94]],
  rear:[[0,4.2,.70],[.12,2.6,.83],[.22,.55,.90],[.38,.25,.92],[.46,2.2,.91],[.52,2.0,.92],[.93,1.55,.92],[1,0,.95]],
  head:[.50,.91,.73,.90],tail:[.77,.97,.55,.94]
 },
 prado:{
  front:[[0,4.7,.75],[.13,2.5,.88],[.22,.6,.95],[.39,.27,.97],[.47,1.45,.95],[.55,1.55,.94],[.91,1.1,.94],[1,0,.95]],
  rear:[[0,4.0,.74],[.13,2.3,.89],[.22,.4,.95],[.39,.19,.97],[.47,1.4,.95],[.55,1.45,.94],[.91,.95,.94],[1,0,.95]],
  head:[.56,.94,.58,.94],tail:[.83,.98,.53,.95]
 },
 discovery:{
  front:[[0,4.9,.75],[.13,2.9,.88],[.22,.65,.94],[.39,.24,.96],[.47,1.70,.94],[.55,1.70,.95],[.91,1.25,.95],[1,0,.96]],
  rear:[[0,4.3,.76],[.13,2.8,.89],[.22,.45,.95],[.39,.20,.96],[.47,1.55,.94],[.55,1.55,.94],[.91,1.1,.94],[1,0,.96]],
  head:[.57,.91,.56,.93],tail:[.84,.98,.50,.94]
 },
 neon:{
  front:[[0,4.1,.73],[.12,2.6,.85],[.23,.9,.94],[.39,.4,.96],[.46,1.4,.94],[.53,1.9,.93],[.91,1.5,.93],[1,0,.95]],
  rear:[[0,4.3,.73],[.14,2.3,.87],[.23,.55,.94],[.38,.3,.96],[.46,1.4,.95],[.54,1.4,.95],[.91,1.0,.94],[1,0,.95]],
  head:[.57,.90,.64,.96],tail:[.59,.93,.58,.94]
 },
 sprinter:{
  front:[[0,5.5,.71],[.15,3.3,.88],[.26,1.5,.93],[.41,.5,.96],[.50,1.4,.96],[.57,1.85,.95],[.91,1.3,.93],[1,0,.95]],
  rear:[[0,3.7,.77],[.14,2.3,.90],[.25,.65,.96],[.41,.28,.96],[.50,1.3,.95],[.56,1.4,.95],[.91,.9,.94],[1,0,.96]],
  head:[.62,.96,.72,.96],tail:[.85,.98,.53,.93]
 },
 laurel:{
  front:[[0,3.8,.76],[.13,2.5,.89],[.22,.55,.95],[.37,.30,.96],[.44,1.35,.94],[.53,1.50,.93],[.91,1.2,.93],[1,0,.95]],
  rear:[[0,3.3,.78],[.13,2.0,.89],[.22,.45,.95],[.37,.26,.96],[.44,1.25,.94],[.53,1.3,.93],[.91,1.0,.93],[1,0,.95]],
  head:[.47,.94,.62,.91],tail:[.50,.94,.59,.90]
 },
 gaz:{
  front:[[0,4.1,.76],[.13,2.7,.87],[.22,.50,.94],[.37,.25,.96],[.44,1.55,.95],[.53,1.55,.95],[.91,1.35,.94],[1,0,.95]],
  rear:[[0,3.5,.80],[.13,2.3,.91],[.22,.38,.96],[.37,.22,.96],[.44,1.4,.95],[.53,1.3,.95],[.91,1.0,.95],[1,0,.96]],
  head:[.65,.91,.54,.94],tail:[.82,.96,.50,.94]
 },
 vaz:{
  front:[[0,4.1,.77],[.13,2.7,.88],[.21,.35,.95],[.36,.15,.96],[.44,1.9,.95],[.49,1.8,.94],[.92,1.6,.94],[1,0,.96]],
  rear:[[0,3.6,.76],[.13,2.1,.90],[.21,.35,.95],[.36,.15,.96],[.43,1.5,.94],[.49,1.35,.94],[.92,1.2,.94],[1,0,.96]],
  head:[.49,.94,.59,.91],tail:[.43,.94,.56,.90]
 }
};
// V16: original nose profiles, separate optical insets. No body extension.
const iaFasciaAngle=15*Math.PI/180;
// Older models with no custom 3D front face: explicit section geometry per car,
// following their own top outlines, bumper depth and lamp layout.
const iaFrontOnlyProfiles={
 caprice:{front:[[0,2.9,.84],[.15,1.6,.95],[.24,.30,.99],[.39,.15,.99],[.48,1.2,.97],[.54,1.5,.96],[.93,1,.97],[1,0,.98]],head:[.48,.94,.60,.92]},
 squire:{front:[[0,3.4,.80],[.13,1.9,.91],[.24,.44,.97],[.40,.25,.98],[.46,1.3,.98],[.54,1.5,.97],[.93,.85,.97],[1,0,.98]],head:[.53,.94,.60,.92]},
 p206:{front:[[0,3.8,.61],[.14,2.8,.85],[.27,.85,.93],[.42,.40,.96],[.48,1.2,.94],[.56,1.2,.91],[.92,.8,.91],[1,0,.92]],head:[.51,.95,.60,.94]},
 pacer:{front:[[0,3.9,.68],[.14,2.35,.83],[.24,.52,.94],[.40,.25,.97],[.49,1.45,.96],[.55,1.6,.95],[.92,1.3,.95],[1,0,.96]],head:[.56,.93,.60,.94]},
 moskvich:{front:[[0,3.1,.78],[.13,1.85,.88],[.23,.45,.95],[.36,.27,.96],[.46,1.3,.95],[.55,1.5,.95],[.91,1.25,.94],[1,0,.96]],head:[.56,.94,.60,.93]},
 firetruck:{front:[[0,4.1,.81],[.15,2.35,.92],[.27,.35,.99],[.40,.20,.99],[.49,1.1,.97],[.58,1.4,.97],[.91,1.1,.97],[1,0,.98]],head:[.63,.95,.60,.88]},
 schoolbus:{front:[[0,4.0,.67],[.15,2.6,.83],[.29,.70,.95],[.42,.30,.97],[.51,1.45,.94],[.59,1.6,.94],[.92,1.25,.93],[1,0,.94]],head:[.59,.94,.59,.88]}
};
const iaLegacyFascias={
 '180sx':(g,c,d,f,o)=>ia180sxFascia(g,c,d,f,o),
 stagea:(g,c,d,f,o)=>iaStageaFascia(g,c,d,f,o),
 hilux:(g,c,d,f,o)=>iaHiluxFascia(g,c,d,f,o),
 f250:(g,c,d,f,o)=>iaF250Fascia(g,c,d,f,o),
 d21:(g,c,d,f,o)=>iaD21Fascia(g,c,d,f,o),
 econoline:(g,c,d,f,o)=>iaVanFascia(g,c,d,f,o),
 vanette:(g,c,d,f,o)=>iaVanetteFascia(g,c,d,f,o)
};
// Optical face lower lip is at the factory outline; upper edge recedes at
// 15 degrees. The only outward allowance is a sub-pixel lens edge (0.16).
// Dent the same stock outline before placing the lens, so it cannot float.
function iaOpticalXYZ(c,d,y,z,bottom){
 const raw=iaFastEndStation(d,true,clamp(y/d.B,-1,1)),p=dentPoint(raw,y,c.marks||[]);
 return [p[0]+.16-Math.max(0,z-bottom)*Math.tan(iaFasciaAngle),p[1],z];
}
function iaLegacyOptics(c,d){
 const b=d.belt,r=d.rocker,k=c.spec.shape;
 const q={
 stagea:[b-4.4,.725,b-2.6],hilux:[b-4.2,.73,b-2.55],
 f250:[Math.max(r+.4,b-6.4)+2.15,.755,b-2.45],
 d21:[b-3.82,.735,b-2.17],econoline:[r+6.6,.71,r+11.55],
 vanette:[b-5.6,.705,b-3.55]
 }[k];
 return {bottom:q[0],center:q[1],z:q[2],width:Math.min(d.B,d.widthAt(d.L-1.2))};
}
function iaLegacyOpticPoint(c,d,y,z){
 const o=iaLegacyOptics(c,d);return d.project(...iaOpticalXYZ(c,d,y*o.width,z,o.bottom));
}
function iaLegacyLampPoint(c,d,side){
 const o=iaLegacyOptics(c,d);return iaLegacyOpticPoint(c,d,side*o.center,o.z);
}
function iaHasEndMesh(s){return !!iaEndProfiles[s.shape];}
const iaEndStations=new WeakMap();
function iaFastEndStation(d,front,y){
 let item=iaEndStations.get(d.m);if(!item){item=[false,true].map(f=>Array.from({length:129},(_,i)=>iaEndStation({...d,L:1},f,-1+i/64)));iaEndStations.set(d.m,item);}
 const a=item[front?1:0],q=clamp((y+1)*64,0,128),i=Math.min(127,Math.floor(q)),t=q-i;return d.L*(a[i]*(1-t)+a[i+1]*t);
}
function iaEndSurface(c,d,front){
 const cfg=iaEndProfiles[c.spec.shape]||iaFrontOnlyProfiles[c.spec.shape],rows=front?cfg.front:cfg.rear,sign=front?1:-1,marks=c.marks||[],m=iaPanelModel(c.spec),seam=(front?(m?.frontSeam??1):-(m?.rearSeam??-1))*d.L,mem=new Map();
 const scale=front&&c.spec.shape==='ambulance'?.86:1;
 const low=d.rocker+.45,span=d.belt-low,optBottom=low+span*.49;
 function at(u,t){
  const key=u.toFixed(4)+':'+t.toFixed(4);if(mem.has(key))return mem.get(key);
  let i=1;while(i<rows.length-1&&t>rows[i][0])i++;const a=rows[i-1],b=rows[i],k=clamp((t-a[0])/(b[0]-a[0]),0,1);
  const w=(a[2]+(b[2]-a[2])*k)*scale,y=u*w,inset=a[1]+(b[1]-a[1])*k,raw=sign*iaFastEndStation(d,front,y);
  const topWeight=clamp((t-.94)/.06,0,1),x=sign*(raw-inset-topWeight*Math.max(0,raw-seam)),z=low+span*t;
  const result=[...dentPoint(x,y*d.B,marks),z];mem.set(key,result);return result;
 }
 // Same individual lens shape and stock width. Only its optical section is
 // tilted; the rest of the mesh never moves and no return strip is generated.
 const opticWidth=Math.min(rows.at(-1)[2]*scale,d.widthAt(d.L*.91)/d.B);
 function lens(u,t){return iaOpticalXYZ(c,d,u*opticWidth*d.B,low+span*t,optBottom);}
 return {at,lens,rows,sign,cfg};
}
function iaEndLampPoint(c,d,side){
 const surf=iaEndSurface(c,d,true),[a,b,lo,hi]=surf.cfg.head;
 return d.project(...surf.lens(side*(a+b)*.5,(lo+hi)*.5));
}
function iaDrawEndMesh(g,c,d,front,now,opticalPass=false){
 const {at,lens,rows,sign,cfg}=iaEndSurface(c,d,front),s=c.spec.shape,col=c.alive?(s==='ambulance'?'#e4e7df':c.color):'#55595c',visible=d.pitch*sign>.008,opticVisible=d.pitch>-(iaFasciaAngle-.008);
 const brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0,reverse=c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3,light=c.alive&&!c.lightsOff;
 const chrome='#afbdbe',rubber='#303b40',black='#19252a',dark=tint(col,'black',.42),paint=tint(col,'black',.13);
 let details=false,useLens=false;const q=(u,t)=>d.project(...at(u,t));
 if(front&&!visible)return;
 if(opticalPass&&!opticVisible)return;
 // Keep the actual outline curved, including when damaged. Tessellate only
 // spans with a changing transverse coordinate; cache the shared vertices.
 function poly(uv,fill,stroke,w=.25,cull=false){
  // Full-width rectangular backplates are original bodywork, never optics.
  // A model's shaped grille and separate lamps use only their own polygons.
  const ts=uv.map(v=>v[1]),us=uv.map(v=>v[0]),span=Math.max(...us)-Math.min(...us);
  const isOptic=front&&details&&Math.min(...ts)>=.49&&Math.max(...ts)<=.991&&(span<1.55||(s==='yaris'&&uv.length>6)||(s==='tahoe'&&Math.max(...ts)-Math.min(...ts)<.08));
  if(opticalPass!==isOptic)return;
  useLens=isOptic;
  const points=[];for(let i=0;i<uv.length;i++){const a=uv[i],b=uv[(i+1)%uv.length],n=Math.max(1,Math.ceil(Math.abs(a[0]-b[0])*8));for(let j=0;j<n;j++){const k=j/n;points.push(q(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k));}}
  const area=points.reduce((v,p,i)=>{const r=points[(i+1)%points.length];return v+p[0]*r[1]-p[1]*r[0]},0)*.5;
  if(cull&&area*sign<.012)return;
  if(Math.abs(area)<.012)return;
  g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}
 }
 const rect=(a,b,lo,hi,fill,stroke=null,w=.24,cull=true)=>poly([[a,lo],[b,lo],[b,hi],[a,hi]],fill,stroke,w,cull);
 const line=(a,b,fill,w=.25)=>{const upper=front&&details&&Math.min(a[1],b[1])>=.49&&Math.max(a[1],b[1])<.99;if(opticalPass!==upper)return;useLens=upper;g.beginPath();const n=Math.max(1,Math.ceil(Math.abs(a[0]-b[0])*12));for(let i=0;i<=n;i++){const t=i/n,p=q(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);i?g.lineTo(...p):g.moveTo(...p);}g.strokeStyle=fill;g.lineWidth=w;g.stroke();};
 const bandColors=['f250','econoline','caprice','squire'].includes(s)?[dark,chrome,chrome,chrome,rubber,paint,col]:['d21','vanette','firetruck','schoolbus'].includes(s)?[dark,rubber,'#57686e','#45535a',rubber,paint,col]:s==='ambulance'?[dark,chrome,chrome,chrome,rubber,paint,col]:s==='yaris'?[dark,paint,paint,paint,dark,paint,col]:s==='prado'?[dark,'#7f8f94','#aebabb','#a4b1b4',rubber,paint,col]:s==='discovery'?[dark,'#414e53','#59686d','#435158',rubber,paint,col]:s==='sprinter'?[dark,rubber,'#4f5d62','#4d595f',rubber,paint,col]:s==='neon'?[dark,paint,paint,paint,dark,paint,col]:s==='gaz'?[dark,paint,chrome,chrome,dark,paint,col]:s==='laurel'?[dark,paint,paint,rubber,paint,paint,col]:s==='tahoe'?[dark,black,chrome,chrome,rubber,paint,col]:s==='vaz'?[dark,rubber,'#49545a','#38434a',dark,paint,col]:[dark,paint,rubber,paint,dark,paint,col];
 // Whole bumper/metal only as the visible faces of the cross section. At
 // flat attitude only the actual outward-facing shoulder is visible.
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1][0],b=rows[i][0];if(!visible&&b>.50)continue;
  rect(-1,1,a,b,bandColors[i-1]||paint,null,.2,true);
 }
 if(!opticalPass&&!visible)return;
 details=true;
 const cluster=(lo,hi,a,b,em,divider=false)=>{
  rect(lo,hi,a,b,'#263438','#152329',.22);const inner=.026;
  rect(lo+inner,hi-inner,a+.035,b-.025,em?'#eaf4ef':'#829296');
  if(divider)rect((lo+hi)*.5-.012,(lo+hi)*.5+.012,a+.035,b-.025,'#53686d');
  else if(!em)for(let i=lo+.07;i<hi-.025;i+=.07)rect(i,i+.012,a+.045,b-.045,'#66797e');
 };
 const colorCircle=(u,t,ru,rt,em)=>{const ellipse=(a,b,fill,st)=>poly(Array.from({length:22},(_,i)=>{const v=i*Math.PI/11;return [u+a*Math.cos(v),t+b*Math.sin(v)]}),fill,st,.25);ellipse(ru,rt,chrome,'#34494e');ellipse(ru*.83,rt*.82,em?'#e7f0ec':'#99adb0','#536b70');};
 const sides=(a,b,fn)=>{fn(-b,-a,-1);fn(a,b,1);};
 if(front){
  if(s==='e30'){
   for(const side of [-1,1]){const u=(x,t)=>[side*x,t];poly([u(.025,.57),u(.19,.55),u(.22,.85),u(.16,.94),u(.025,.91)],chrome,'#495e63');poly([u(.05,.61),u(.16,.60),u(.18,.85),u(.14,.89),u(.05,.87)],black);for(const x of [.08,.115,.15])rect(side*x-.006,side*x+.006,.64,.86,'#75868b');for(const x of [.48,.78])colorCircle(side*x,.74,.125,.16,light);}
   rect(-.20,.20,.24,.37,'#b4c0c2','#44585e');
  }else if(s==='caprice'){
   rect(-.43,.43,.55,.91,chrome,'#495e63');rect(-.40,.40,.60,.86,black);
   for(let t=.62;t<.86;t+=.053)rect(-.39,.39,t,t+.016,'#79898c');
   sides(.47,.94,(a,b)=>cluster(a,b,.60,.91,light,true));
   rect(-.20,.20,.23,.38,'#b3bfc0');
  }else if(s==='squire'){
   rect(-.49,.49,.53,.94,chrome,'#495e63');rect(-.455,.455,.58,.90,black);
   for(let u=-.43;u<.44;u+=.065)rect(u,u+.011,.59,.89,'#91a0a1');
   sides(.53,.94,(a,b)=>{cluster(a,b,.71,.94,light,true);cluster(a,b,.50,.69,light,true);});
   rect(-.17,.17,.25,.36,'#b3bfc0');
  }else if(s==='moskvich'){
   rect(-.51,.51,.56,.91,black,'#617579');for(const t of [.61,.72,.83])rect(-.49,.49,t,t+.022,chrome);
   sides(.55,.94,(a,b)=>cluster(a,b,.60,.92,light));
   rect(-.20,.20,.25,.36,'#b4bec0');
  }else if(s==='pacer'){
   rect(-.49,.49,.56,.90,chrome,'#495e63');rect(-.45,.45,.60,.86,black);
   for(const t of [.64,.73,.82])rect(-.43,.43,t,t+.018,'#72848a');
   for(const side of [-1,1])colorCircle(side*.76,.74,.17,.16,light);
   rect(-.20,.20,.23,.37,'#b4c0c2');
  }else if(s==='focus'){
   poly([[-.44,.81],[.44,.81],[.33,.60],[-.33,.60]],black,'#64767a');
   for(const side of [-1,1]){const u=(a,t)=>[side*a,t];poly([u(.49,.72),u(.94,.93),u(.98,.82),u(.84,.59),u(.56,.61)],'#33464e','#70868c',.35);poly([u(.55,.73),u(.91,.87),u(.93,.80),u(.81,.64),u(.60,.65)],light?'#e7f0ec':'#8fa4a9',null);}
   rect(-.45,.45,.21,.38,black,'#40565c');rect(-.19,.19,.39,.48,'#b5c1c1');
  }else if(s==='p206'){
   poly([[-.23,.81],[.23,.81],[.36,.62],[-.36,.62]],black,'#54666b');
   for(const side of [-1,1]){const u=(a,t)=>[side*a,t];poly([u(.43,.61),u(.64,.67),u(.95,.96),u(.90,.68),u(.75,.55)],'#354951','#81969c',.30);poly([u(.53,.63),u(.66,.70),u(.88,.89),u(.85,.70),u(.73,.60)],light?'#e5f0ec':'#8fa4a9',null);}
   poly([[-.58,.20],[.58,.20],[.49,.39],[-.49,.39]],black);rect(-.17,.17,.38,.46,'#b5c1c1');
  }else if(s==='firetruck'){
   rect(-.54,.54,.51,.93,chrome,'#40575e');rect(-.49,.49,.55,.89,black);for(const t of [.59,.68,.77,.86])rect(-.47,.47,t,t+.023,'#99a9ab');
   sides(.60,.94,(a,b)=>cluster(a,b,.58,.88,light,true));rect(-.20,.20,.27,.39,'#b0bfc0');
  }else if(s==='schoolbus'){
   rect(-.49,.49,.52,.94,'#252e33','#68777b');for(let u=-.45;u<.46;u+=.075)rect(u,u+.022,.56,.90,'#849195');
   sides(.59,.94,(a,b)=>cluster(a,b,.59,.88,light));rect(-.19,.19,.30,.40,'#b0bfc0');
  }else if(s==='yaris'){
   poly([[-.93,.76],[-.48,.74],[-.22,.67],[0,.56],[.22,.67],[.48,.74],[.93,.76],[.70,.63],[.40,.59],[0,.51],[-.40,.59],[-.70,.63]],black);
   poly([[-.54,.15],[.54,.15],[.63,.29],[.43,.45],[-.43,.45],[-.63,.29]],'#1c2c31','#43565b',.34);
   for(let t=.22;t<.40;t+=.07)rect(-.40,.40,t,t+.016,'#53656a');
   for(const side of [-1,1]){const u=(a,t)=>[side*a,t];
    poly([u(.49,.75),u(.94,.95),u(.98,.84),u(.85,.66),u(.54,.67)],'#31464d','#658087',.27);
    poly([u(.54,.75),u(.91,.89),u(.95,.82),u(.83,.70),u(.59,.70)],light?'#e8f2ed':'#9aadb0',null);
    poly([u(.79,.17),u(.92,.20),u(.94,.39),u(.81,.36),u(.70,.22)],'#293a41',null);
   }
   rect(-.19,.19,.30,.43,'#b9c3c1','#43565b');
   rect(-.075,.075,.62,.75,'#95a5a8','#4c6268',.3);
  }else if(s==='ambulance'){
   rect(-.60,.60,.52,.94,chrome,'#42575b',.45);rect(-.56,.56,.55,.91,black);
   for(let t=.60;t<.92;t+=.085)rect(-.54,.54,t,t+.030,'#a9b7b8');
   sides(.65,.96,(a,b)=>{cluster(a,b,.59,.92,light,true);rect(a,b,.49,.58,hazard?'#ffd16a':'#a97d48');});
   for(const side of [-1,1])rect(side*.27-.075,side*.27+.075,.67,.79,c.emergency&&Math.floor(now/180)%2===(side>0?1:0)?'#ff766c':'#8c3136');
   rect(-.95,.95,.22,.39,chrome,'#6e7d81');rect(-.19,.19,.25,.36,'#c5cfcb','#42545b');
  }else if(s==='850'){
   // 850: central tall grille belongs to the bonnet; rectangular headlamps
   // are separate on both sides, corner indicator and three lower intakes.
   rect(-.99,.99,.35,.43,'#343f44');
   rect(-.73,-.45,.075,.17,black);rect(.45,.73,.075,.17,black);rect(-.38,.38,.075,.17,black);
   if(!c.panels?.hoodOpen&&!c.panels?.hoodDetached){
    rect(-.45,.45,.52,.96,chrome,'#32434a',.32);rect(-.411,.411,.565,.92,'#18272c');
    for(let x=-.385;x<.40;x+=.060)rect(x,x+.019,.58,.903,'#89979b');
    poly([[-.39,.575],[-.33,.575],[.39,.905],[.33,.905]],'#c3ccca');
    rect(-.073,.073,.70,.82,'#37474d','#a7b7b8');
   }else rect(-.43,.43,.52,.94,'#111a1e');
   sides(.47,.90,(a,b)=>cluster(a,b,.58,.91,light,true));
   sides(.90,.99,(a,b)=>rect(a,b,.57,.88,hazard?'#f8bc65':'#957545'));
   rect(-.20,.20,.27,.39,'#b8c3c0','#28343a');
  }else if(s==='tahoe'){
   // GMT800: two horizontal lamp rows, split black grille, straight chrome
   // crossbar and bowtie. The separate bumper is low and has dark air slots.
   rect(-.94,.94,.48,.93,'#1c282d');
   sides(.49,.94,(a,b)=>{cluster(a,b,.73,.91,light,true);rect(a,b,.50,.66,'#987b46','#2b3739');rect(a+.026,b-.026,.54,.625,hazard?'#ffc369':'#b69555');});
   rect(-.46,.46,.51,.92,'#202b30');
   for(const t of [.57,.63,.78,.85])rect(-.43,.43,t,t+.016,'#46545b');
   rect(-.96,.96,.665,.731,chrome,'#536469',.21);
   poly([[-.095,.684],[-.040,.684],[-.040,.718],[.040,.718],[.040,.684],[.095,.684],[.095,.754],[.04,.754],[.04,.735],[-.04,.735],[-.04,.754],[-.095,.754]],'#bc9a50');
   rect(-.78,-.37,.25,.34,black);rect(.37,.78,.25,.34,black);rect(-.19,.19,.25,.35,'#adb9b9','#35454a');
  }else if(s==='prado'){
   // Prado J90: vertical chrome grille slats and angled clear rectangular lights.
   poly([[-.54,.92],[.54,.92],[.47,.55],[-.47,.55]],chrome,'#3e5156',.34);
   poly([[-.49,.88],[.49,.88],[.43,.59],[-.43,.59]],'#1b2b31');
   for(let u=-.42;u<=.42;u+=.105)poly([[u-.018,.60],[u+.018,.60],[u+.024,.88],[u-.024,.88]],'#b4c1c0',null);
   rect(-.08,.08,.69,.81,'#536469','#afbdbc');
   sides(.56,.91,(a,b)=>cluster(a,b,.59,.92,light,true));sides(.91,.99,(a,b)=>rect(a,b,.60,.89,hazard?'#f7ad4d':'#a4ada4'));
   rect(-.68,-.27,.22,.39,black);rect(.27,.68,.22,.39,black);
   for(const t of [.27,.34]){rect(-.66,-.29,t,t+.015,'#68797e');rect(.29,.66,t,t+.015,'#68797e');}
   rect(-.23,.23,.22,.39,'#a7b5b7','#3d5158');
  }else if(s==='discovery'){
   // Discovery I: squared lamp pockets with a rounded reflector and horizontal grille.
   rect(-.56,.56,.54,.91,'#9aa9ac','#34474e');rect(-.51,.51,.59,.88,'#26353a');
   for(const t of [.62,.71,.80,.87])rect(-.49,.49,t,t+.018,'#a6b4b5');
   rect(.20,.32,.68,.76,'#627e6d','#a0b7a5');
   sides(.57,.91,(a,b)=>{cluster(a,b,.57,.92,light,false);const mid=(a+b)*.5;rect(mid-.10,mid+.10,.61,.87,light?'#ecf4ed':'#9aa9aa');});
   sides(.92,.99,(a,b)=>rect(a,b,.56,.91,hazard?'#efaa55':'#9fa69e'));
   rect(-.24,.24,.24,.39,'#aab7b7','#43555b');sides(.56,.79,(a,b)=>rect(a,b,.20,.27,'#202c31'));
  }else if(s==='neon'){
   // Rounded SRT headlight assemblies, split upper intake and deep intercooler opening.
   rect(-.45,-.08,.58,.73,black);rect(.08,.45,.58,.73,black);
   for(const side of [-1,1]){
    const cu=side*.73,ct=.79;
    const ellipse=(ru,rt,fill,stroke)=>poly(Array.from({length:28},(_,i)=>{const a=i*Math.PI*2/28;return [cu+ru*Math.cos(a),ct+rt*Math.sin(a)]}),fill,stroke,.24,true);
    ellipse(.18,.205,'#28373d','#46565a');ellipse(.151,.176,light?'#ecf4eb':'#95a7a9','#5c7278');
    const a=side*.84,b=side*.94;rect(Math.min(a,b),Math.max(a,b),.14,.40,black);
   }
   rect(-.45,.45,.13,.44,'#16252a','#3a4b4d');
   for(const t of [.19,.25,.31,.37])rect(-.40,.40,t,t+.022,'#74858b');
   rect(-.96,.96,.075,.12,'#29373c');
  }else if(s==='sprinter'){
   // VS30: broad hexagonal grille, tapered angular lamps, grey moulded bumper.
   poly([[-.57,.93],[.57,.93],[.48,.53],[.28,.46],[-.28,.46],[-.48,.53]],'#1d2b30','#a1aeaf',.55);
   for(const t of [.57,.68,.79,.88]){const w=.47+(t-.56)*.20;rect(-w,w,t,t+.023,'#78888b');}
   const emblem=Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return [.09*Math.cos(a),.75+.09*Math.sin(a)]});poly(emblem,'#293c41','#c2cbcb',.42);
   for(const a of [-Math.PI/2,Math.PI/6,5*Math.PI/6])line([0,.75],[.081*Math.cos(a),.75+.082*Math.sin(a)],'#cfdbd7',.45);
   for(const side of [-1,1]){
    const u=(x,t)=>[side*x,t];
    poly([u(.58,.79),u(.94,.94),u(.99,.86),u(.91,.71),u(.63,.69)],'#26383d','#778a8e',.35);
    poly([u(.64,.80),u(.92,.90),u(.94,.83),u(.87,.75),u(.67,.74)],light?'#eaf4ef':'#86999e','#50666b',.27);
    line(u(.67,.76),u(.89,.82),'#aababc',.38);
    poly([u(.67,.36),u(.92,.40),u(.95,.29),u(.83,.21),u(.68,.25)],'#25363b','#647376',.28);
   }
   rect(-.40,.40,.13,.25,black);rect(-.19,.19,.29,.43,'#a9b5b6','#38484b');
  }else if(s==='laurel'){
   rect(-.95,.95,.57,.94,'#2b373b');
   rect(-.46,.46,.60,.92,chrome,'#526469');rect(-.425,.425,.64,.88,'#3b4749');
   for(const t of [.67,.74,.81])rect(-.42,.42,t,t+.023,'#9ba9aa');
   sides(.47,.94,(a,b)=>cluster(a,b,.62,.91,light,true));
   rect(-.88,-.28,.19,.30,black);rect(.28,.88,.19,.30,black);
   sides(.69,.88,(a,b)=>rect(a,b,.19,.30,hazard?'#e8b45c':'#829394'));
   rect(-.19,.19,.19,.34,'#bfc8c5','#34454a');rect(-.92,.92,.41,.45,chrome);
  }else if(s==='gaz'){
   rect(-.96,.96,.49,.95,'#1b2529');
   for(const t of [.56,.64,.72,.80,.88])rect(-.62,.62,t,t+.016,'#465458');
   for(const side of [-1,1]){
    const cu=.78*side,ct=.73;
    const ellipse=(ru,rt,color,stroke)=>poly(Array.from({length:32},(_,i)=>{const a=i*Math.PI/16;return [cu+ru*Math.cos(a),ct+rt*Math.sin(a)]}),color,stroke,.23,true);
    ellipse(.145,.218,chrome,'#35454a');ellipse(.123,.181,light?'#eaf4ee':'#89989a','#5f7073');
    if(!light)for(let u=cu-.075;u<cu+.08;u+=.037)rect(u,u+.008,.64,.81,'#718388');
   }
   rect(-.95,.95,.25,.36,chrome,'#59696e');rect(-.93,.93,.30,.335,'#39464a');
   sides(.85,.96,(a,b)=>rect(a,b,.40,.48,hazard?'#f7b44e':'#ac8248'));
   rect(-.16,.16,.18,.30,'#bfc7c5','#35454a');
  }else{
   // VAZ-2105: full-width black radiator grille and single square paired
   // reflectors, plain black bumper with thin bright edge. No Tahoe parts.
   rect(-.95,.95,.53,.94,'#253038');
   rect(-.46,.46,.56,.90,'#151f24');for(let x=-.43;x<.445;x+=.07)rect(x,x+.020,.58,.887,'#56646a');
   sides(.49,.93,(a,b)=>cluster(a,b,.57,.91,light,true));
   rect(-.06,.06,.68,.82,'#b9c5c5','#314047');
   rect(-.94,.94,.31,.36,'#859398');rect(-.17,.17,.24,.34,'#c1c8c4','#29353a');
   sides(.60,.85,(a,b)=>rect(a,b,.18,.24,hazard?'#f7ad51':'#735e3b'));
  }
 }else{
  const tail=(a,b,lo,hi)=>{rect(a,b,lo,hi,'#472729','#29353a');rect(a+.018,b-.018,lo+.035,hi-.035,hazard?'#ecaa4f':brake>.05?'#f76c55':light?'#a8453c':'#733332');};
  if(s==='e30'){
   rect(-.94,.94,.24,.36,'#354349','#25333a');rect(-.90,.90,.35,.39,chrome);
   sides(.48,.92,(a,b)=>{tail(a,b,.53,.91);rect(a+.018,b-.018,.78,.90,hazard?'#f8ae50':'#a77e48');rect((a+b)*.5-.035,(a+b)*.5+.035,.57,.77,reverse?'#e7e8db':'#adb4ae');});
   rect(-.25,.25,.56,.75,'#b8c2c0','#37454a');rect(-.06,.06,.87,.93,'#849398');
  }else if(s==='focus'){
   for(const side of [-1,1]){const u=(x,t)=>[side*x,t];poly([u(.52,.55),u(.93,.60),u(.96,.85),u(.74,.94),u(.61,.84)],'#713536','#3d4b50');poly([u(.57,.59),u(.89,.63),u(.91,.83),u(.74,.88),u(.65,.81)],brake>.05?'#fa6454':'#a7433b',null);poly([u(.70,.73),u(.90,.75),u(.89,.83),u(.70,.81)],reverse?'#f0f0dd':'#a8b0aa');}
   rect(-.22,.22,.54,.72,'#c0c8c3','#3c4e55');rect(-.10,.10,.82,.88,'#6e8188');rect(-.78,.78,.22,.30,'#36474b');
  }else if(s==='850'){
   // Tall outer pillar lamps continue onto the sloping rear glass in top
   // artwork. The lower section alone is here, not a second roof-shaped wall.
   rect(-.93,.93,.35,.44,rubber);
   if((c.panels?.rear||0)<2){rect(-.74,.74,.48,.92,col);rect(-.24,.24,.56,.72,'#b8c3c0','#35454a');rect(-.21,.21,.78,.82,'#455257');}
   else rect(-.74,.74,.50,.94,'#141d22');
   sides(.78,.97,(a,b)=>{tail(a,b,.49,.95);rect(a+.02,b-.02,.72,.78,reverse?'#e5e9da':'#a6a99b');rect(a+.02,b-.02,.82,.89,hazard?'#ffb84d':'#a67b46');});
   rect(-.74,-.54,.08,.15,'#162127');
  }else if(s==='yaris'){
   rect(-.84,.84,.51,.92,(c.panels?.rear||0)<2?col:'#162329');
   for(const side of [-1,1]){const u=(a,t)=>[side*a,t];poly([u(.68,.59),u(.91,.57),u(.98,.77),u(.86,.94),u(.72,.90)],'#673b40','#46585c',.35);poly([u(.72,.63),u(.89,.61),u(.94,.77),u(.85,.89),u(.75,.86)],brake>.05?'#f26351':'#a6423b',null);poly([u(.77,.76),u(.94,.78),u(.92,.85),u(.77,.83)],reverse?'#e8e9dc':'#a5aaa2',null);}
   rect(-.22,.22,.50,.67,'#c1ccca','#40545a');rect(-.71,.71,.16,.27,'#34464d');
  }else if(s==='ambulance'){
   rect(-.95,.95,.19,.34,'#444f54','#27363e');rect(-.93,.93,.34,.40,chrome);
   rect(-.98,.98,.77,.91,'#cc4936');sides(.82,.98,(a,b)=>{tail(a,b,.48,.75);rect(a+.02,b-.02,.51,.58,reverse?'#e9eee6':'#b8c3c0');});
   rect(-.18,.18,.51,.65,'#bcc7c4','#3b4f55');rect(-.015,.015,.42,.96,'#59686b');
  }else if(s==='tahoe'){
   rect(-.93,.93,.24,.38,chrome);rect(-.84,.84,.31,.38,'#333e43');
   if((c.panels?.rear||0)<2){rect(-.75,.75,.48,.96,col);rect(-.24,.24,.54,.72,'#adb9b9','#36464b');rect(-.16,.16,.79,.84,'#303c40');}
   else rect(-.75,.75,.51,.95,'#141d22');
   sides(.78,.97,(a,b)=>{tail(a,b,.49,.94);rect(a+.02,b-.02,.75,.82,reverse?'#e5e9da':'#a4aca5');rect(a+.02,b-.02,.84,.93,hazard?'#ffb84d':'#ad8745');});
   rect(-.13,.13,.19,.25,'#28353b');
  }else if(s==='prado'||s==='discovery'){
   // Lamps fixed to rear pillars, not to the hinged spare-wheel door.
   rect(-.95,.95,.22,.41,s==='prado'?'#a0aeb0':'#56676b','#35474c');
   rect(-.82,.82,.49,.95,(c.panels?.rear||0)<2?col:'#152127');
   sides(.84,.98,(a,b)=>{tail(a,b,.51,.95);rect(a+.016,b-.016,.79,.92,reverse?'#edf0e1':'#aebdb9');rect(a+.016,b-.016,.70,.77,hazard?'#f4b151':'#b29a67');});
   sides(.58,.75,(a,b)=>rect(a,b,.27,.33,brake>.05?'#e85a4a':'#7e3531'));
   rect(-.32,.32,.17,.24,'#2e4148');
  }else if(s==='neon'){
   rect(-.90,.90,.49,.92,col);
   for(const side of [-1,1]){
    const u=(x,t)=>[side*x,t];poly([u(.53,.59),u(.9,.57),u(.95,.72),u(.87,.91),u(.65,.95)],'#502a2a','#2b373c',.36);
    poly([u(.58,.62),u(.86,.61),u(.90,.72),u(.83,.87),u(.67,.90)],brake>.05?'#f36a56':'#a8413b',null);
   }
   rect(-.20,.20,.48,.63,'#b9c3bf','#3d4b50');
   rect(-.63,.63,.13,.35,'#303b40','#16262a');for(const t of [.19,.25,.30])rect(-.23,.23,t,t+.018,'#697b80');
   sides(.43,.55,(a,b)=>rect(a,b,.17,.29,'#18252a'));sides(.86,.95,(a,b)=>rect(a,b,.20,.41,black));
  }else if(s==='sprinter'){
   rect(-.96,.96,.22,.45,'#4b585d','#283a40');
   rect(-.78,.78,.51,.94,(c.panels?.rear||0)<2?col:'#151f25');
   if((c.panels?.rear||0)<2){rect(-.017,.017,.51,.96,'#33454b');rect(-.21,.06,.58,.72,'#b6c1bf','#35464b');rect(.13,.25,.77,.81,'#37474c');}
   sides(.84,.99,(a,b)=>{tail(a,b,.53,.95);rect(a+.016,b-.016,.57,.64,reverse?'#e5e9da':'#b3b9ad');});
   rect(-.74,.74,.17,.25,'#2c393f');rect(-.24,.24,.19,.23,'#a5b2b3');
   // Vertical rear doors and glass above belt level, on the physical rear plane.
   const w=d.B*.88,rearX=-d.L*.967,z0=d.belt,z1=d.roof-1.0;
   const R=(u,t)=>d.project(...dentPoint(rearX,u*w,c.marks||[]),z0+(z1-z0)*t);
   const upper=(ps,fill,stroke='#33454c',sw=.4)=>{g.beginPath();ps.forEach((p,i)=>i?g.lineTo(...R(...p)):g.moveTo(...R(...p)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke();}};
   upper([[-1,0],[1,0],[.95,1],[-.95,1]],(c.panels?.rear||0)<2?col:'#17242a');
   if((c.panels?.rear||0)<2){for(const side of [-1,1]){upper([[side*.045,.15],[side*.87,.15],[side*.85,.86],[side*.045,.86]],'#30464f','#20333b',.6);upper([[side*.07,.23],[side*.84,.23],[side*.82,.81],[side*.07,.81]],'#56727b33',null);}}
   upper([[-.16,.94],[.16,.94],[.16,.985],[-.16,.985]],brake>.05?'#f64d43':'#8c3938',null);
  }else if(s==='laurel'){
   rect(-.94,.94,.55,.91,'#534044');
   tail(-.94,-.48,.57,.90);tail(.48,.94,.57,.90);
   rect(-.47,.47,.60,.90,'#b4bdbb','#47585a');rect(-.42,.42,.64,.72,'#687679');
   sides(.49,.68,(a,b)=>rect(a,b,.75,.87,reverse?'#e5e9da':'#aab1a9'));
   rect(-.92,.92,.53,.57,chrome);rect(-.20,.20,.27,.43,'#bdc6c4','#3b4b50');
   rect(-.91,.91,.32,.35,'#354349');
  }else if(s==='gaz'){
   rect(-.94,.94,.25,.36,chrome,'#58666a');rect(-.91,.91,.30,.33,'#374347');
   sides(.82,.96,(a,b)=>{tail(a,b,.49,.94);rect(a+.015,b-.015,.80,.91,hazard?'#f3b151':'#aa7b38');rect(a+.015,b-.015,.52,.60,reverse?'#e5e9da':'#abb1a8');});
   rect(-.18,.18,.48,.64,'#bfc6c4','#35454a');rect(.43,.63,.75,.77,'#354449');
   rect(-.12,.12,.78,.81,'#647479');
  }else{
   // 2105 rear is flat below the separate trunk lid; rectangular lamps
   // are wide and horizontally separated, never vertical SUV stacks.
   rect(-.94,.94,.30,.36,'#79878c');
   sides(.43,.94,(a,b)=>{tail(a,b,.55,.91);rect(a+.02,b-.02,.82,.89,hazard?'#ffb74c':'#ad8248');const mid=(a+b)*.5;rect(mid-.05,mid+.05,.58,.70,reverse?'#e5e9da':'#b3b2a3');});
   rect(-.19,.19,.65,.80,'#b7c0be','#3b4b50');rect(-.07,.07,.88,.92,'#87969a');rect(-.70,-.56,.13,.19,'#263137');
  }
 }
 // Local impact folds, clipped by the physical visible fascia coordinates.
 for(const m of c.marks||[]){if(m.face!==(front?'front':'rear')||m.geometryOnly)continue;const u=clamp(m.y/d.B,-.82,.82),w=clamp((m.w||5)/d.B*.15,.05,.25),z=m.scratch?.48:.47+((m.seed||0)%5)*.048;line([u-w,z],[u+w,z+.055],m.scratch?'#c5cecc9a':'#122027af',m.scratch?.3:.5);}
}

// Only the tiny rear-facing wraparound lens is emissive from overhead.
// This overlay uses the exact same outline and depth as the painted lens.
function iaRearWrapLens(g,c,d,now){
 const k=c.spec.shape;if(!iaHasEndMesh(c.spec)||k==='ambulance')return;
 const brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0;
 if(brake<=.05&&!hazard)return;
 const seam=iaPanelModel(c.spec).rearSeam,marks=c.marks||[];
 for(const side of [-1,1]){
  const points=k==='e30'?[[-.978,.52],[-.94,.52],[-.94,.87],[-.977,.87]]:k==='focus'?[[-.952,.58],[-.90,.72],[-.90,.86],[-.94,.80]]:k==='yaris'?[[-.955,.59],[-.82,.78],[-.85,.87],[-.94,.73]]:['prado','discovery'].includes(k)?[[seam+.016,.83],[seam+.058,.85],[seam+.068,.93],[seam+.020,.90]]:k==='neon'?[[-.94,.73],[-.83,.80],[-.85,.88],[-.945,.72]]:k==='sprinter'?[[seam+.008,.83],[seam+.050,.85],[seam+.065,.95],[seam+.014,.92]]:k==='850'?[[-.968,.79],[-.929,.80],[-.865,.90],[-.948,.97]]:['laurel','gaz'].includes(k)?[[seam+.012,k==='gaz'?.82:.62],[seam+.053,k==='gaz'?.82:.62],[seam+.068,.94],[seam+.012,.90]]:[[seam+.014,k==='tahoe'?.76:.48],[seam+.062,k==='tahoe'?.76:.48],[seam+.075,.91],[seam+.014,.88]];
  g.beginPath();points.forEach(([x,y],i)=>{const a=dentPoint(x*d.L,side*y*d.B,marks),p=d.project(...a,d.belt);i?g.lineTo(...p):g.moveTo(...p);});g.closePath();
  g.save();g.fillStyle=hazard?'#e5a04c':'#e55040';g.globalAlpha*=.65+.25*brake;g.fill();g.restore();
 }
}

function iaDrawFront(g,c,d,now){
 if(d.pitch<=.008)return;
 const legacy=iaLegacyFascias[c.spec.shape];
 if(legacy){legacy(g,c,d,true,false);if(c.spec.shape!=='180sx')legacy(g,c,d,true,true);return;}
 iaDrawEndMesh(g,c,d,true,now,false);iaDrawEndMesh(g,c,d,true,now,true);
}


// Top-edge glass footprints traced by shape. Depth is in world pixels inwards
// from the *individual* nose at that transverse coordinate. E30, Caprice and
// Squire have two reflectors per side; all other pieces follow their own lens.
const iaStockLights={
 e30:{u:.75,p:[[[.31,.46],[.35,.14],[.52,.14],[.56,.46],[.53,1.27],[.34,1.27]],[[.64,.46],[.68,.14],[.83,.14],[.87,.46],[.84,1.27],[.67,1.27]]]},
 focus:{u:.65,p:[[[.48,.45],[.63,.20],[.84,.35],[.94,.95],[.93,2.75],[.83,4.4],[.67,2.75],[.51,1.7]]]},
 neon:{u:.72,p:[[[.58,1.2],[.63,.32],[.74,.18],[.84,.55],[.89,1.38],[.86,3.1],[.76,4.1],[.64,3.5],[.58,2.3]]]},
 laurel:{u:.68,p:[[[.46,.24],[.82,.24],[.91,.52],[.90,1.75],[.79,1.92],[.47,1.2]]]},
 caprice:{u:.79,p:[[[.48,.23],[.65,.23],[.65,1.3],[.48,1.3]],[[.69,.23],[.90,.23],[.90,1.4],[.69,1.4]]]},
 '850':{u:.68,p:[[[.46,.24],[.86,.24],[.91,.6],[.89,1.65],[.46,1.25]]]},
 stagea:{u:.69,p:[[[.49,.27],[.79,.2],[.92,.62],[.90,2.2],[.78,2.45],[.49,1.3]]]},
 squire:{u:.78,p:[[[.52,.23],[.69,.23],[.69,1.22],[.52,1.22]],[[.72,.23],[.92,.23],[.92,1.28],[.72,1.28]]]},
 tahoe:{u:.72,p:[[[.48,.25],[.86,.25],[.92,.48],[.91,1.3],[.52,1.3]]]},
 prado:{u:.71,p:[[[.49,.24],[.86,.27],[.92,.5],[.9,1.9],[.76,2.25],[.5,1.4]]]},
 discovery:{u:.73,p:[[[.54,.22],[.85,.22],[.90,.50],[.89,1.25],[.55,1.25]]]},
 hilux:{u:.71,p:[[[.49,.24],[.88,.24],[.92,.52],[.90,1.42],[.50,1.25]]]},
 f250:{u:.74,p:[[[.56,.23],[.91,.23],[.93,.54],[.92,1.27],[.56,1.27]]]},
 d21:{u:.72,p:[[[.56,.22],[.88,.22],[.88,1.22],[.56,1.22]]]},
 econoline:{u:.71,p:[[[.57,.24],[.84,.24],[.88,.6],[.86,1.15],[.57,1.15]]]},
 vanette:{u:.70,p:[[[.49,.32],[.83,.2],[.91,.8],[.87,2.1],[.62,2.3],[.5,1.7]]]},
 sprinter:{u:.72,p:[[[.52,.35],[.77,.25],[.91,.62],[.94,1.6],[.85,3.15],[.63,2.2],[.52,1.25]]]},
 p206:{u:.67,p:[[[.46,.34],[.67,.22],[.86,.5],[.94,1.9],[.91,4.2],[.77,3.1],[.60,1.7]]]},
 yaris:{u:.64,p:[[[.50,.28],[.68,.20],[.85,.40],[.90,1.3],[.83,2.85],[.70,2.40],[.55,1.40]]]},
 pacer:{u:.73,p:[[[.59,.5],[.65,.18],[.81,.18],[.87,.5],[.84,1.6],[.66,1.6]]]},
 vaz:{u:.69,p:[[[.47,.26],[.91,.26],[.91,1.27],[.47,1.27]]]},
 gaz:{u:.78,p:[[[.63,.5],[.67,.18],[.87,.18],[.91,.5],[.88,1.45],[.66,1.45]]]},
 moskvich:{u:.74,p:[[[.54,.23],[.91,.23],[.91,1.35],[.54,1.35]]]},
 firetruck:{u:.73,p:[[[.60,.22],[.91,.22],[.91,1.42],[.60,1.42]]]},
 ambulance:{u:.71,p:[[[.57,.22],[.79,.22],[.82,.56],[.78,1.28],[.57,1.28]]]},
 schoolbus:{u:.71,p:[[[.55,.25],[.89,.25],[.89,1.16],[.55,1.16]]]}
};
function iaStockLensXYZ(c,d,side,u,inset,z=d.belt){
 const y=side*u*d.B,x=iaFastEndStation(d,true,side*u)-inset;
 return [...dentPoint(x,y,c.marks||[]),z];
}
function iaStockLampOrigin(c,d,side){
 const f=iaStockLights[c.spec.shape];if(!f)return ia180sxLampOrigin(c,d,side);
 // Light begins inside the forward glass (behind the outline), then emerges
 // from this aperture. The beam is drawn beneath the car body.
 return d.project(...iaStockLensXYZ(c,d,side,f.u,.53,d.belt-.25));
}
function iaDrawStockLenses(g,c,d){
 const f=iaStockLights[c.spec.shape];if(!f)return;
 const light=c.alive&&!c.lightsOff&&c.equipment?.headlights?.id!=='darkEyes';
 const paint=(pts,col,edge,w)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=col;g.fill();if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke();}};
 // The aperture is clipped against its painted/deformed shell, not an
 // extruded flat strip. No full-width panel or grille gets emitted here.
 g.save();if(c.marks?.length){g.beginPath();const outline=d.m.outline;
 for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length],n=Math.max(1,Math.ceil(Math.hypot((a[0]-b[0])*d.L,(a[1]-b[1])*d.B)/2));for(let j=0;j<n;j++){const t=j/n,p=d.project(...dentPoint((a[0]+(b[0]-a[0])*t)*d.L,(a[1]+(b[1]-a[1])*t)*d.B,c.marks||[]),d.belt);i||j?g.lineTo(...p):g.moveTo(...p);}}g.closePath();g.clip();}
 for(const side of [-1,1])for(const piece of f.p){
  const p=piece.map(([u,v])=>d.project(...iaStockLensXYZ(c,d,side,u,v)));
  paint(p,'#35484f','#1d2a30',.23);
  const mid=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]),inside=p.map(q=>[mid[0]+(q[0]-mid[0])*.82,mid[1]+(q[1]-mid[1])*.84]);
  const grad=g.createLinearGradient(mid[0]-.75,mid[1]-.55,mid[0]+.75,mid[1]+.55);
  grad.addColorStop(0,light?'#faf8df':'#bac6c6');grad.addColorStop(.55,light?'#e0edf0':'#768990');grad.addColorStop(1,light?'#a8bcc1':'#53686e');
  paint(inside,grad,null,0);
 }
 g.restore();
}

;

// panels.js
'use strict';
let looseParts=[];
function freshPanels(){return {hood:0,rear:0,left:0,right:0};}
function detachable(c,kind){
 const L=c.spec.length/2,B=c.spec.width/2,front=kind==='hood',x=(front?1:-1)*L*.83,fx=Math.cos(c.a),fy=Math.sin(c.a);
 if(kind==='rear'&&iaPanelModel(c.spec)?.sideRear){iaDetachSpareDoor(c);return;}
 if(kind==='rear'&&iaPanelModel(c.spec)?.barn){for(const side of [-1,1])looseParts.push({x:c.x+fx*x-fy*B*.48*side,y:c.y+fy*x+fx*B*.48*side,a:c.a+side*.3,vx:c.vx*.32-fx*32,vy:c.vy*.32-fy*32,spin:side*2.3,w:L*.29,h:B*.82,color:c.color});return;}
 looseParts.push({kind:front&&c.spec.shape==='850'?'volvoHood':undefined,x:c.x+fx*x,y:c.y+fy*x,a:c.a,vx:c.vx*.32+fx*(front?28:-32),vy:c.vy*.32+fy*(front?28:-32),spin:(iaVfxRand()-.5)*5,w:front?L*.55:c.spec.bodyClass==='pickup'?5:L*.36,h:B*1.48,color:c.color});
 if(looseParts.length>48)looseParts.shift();
}
function panelImpact(c,n,point){
 const face=iaVisualImpactFace(c,point);if(iaPanelModel(c.spec)&&iaRoofContact(c,point))return;if(n<(iaPanelModel(c.spec)?4:2.1)&&!(n>=.15&&face==='rear'&&c.panels?.rear===2&&iaPanelModel(c.spec)))return;
 const p=c.panels||(c.panels=freshPanels()),key=face==='front'?'hood':face==='rear'?'rear':face;
 let old=p[key]||0;
 const revised=typeof iaPanelImpact==='function'&&iaPanelImpact(c,n,point,face,p);
 if(!revised){p[key]=Math.min(6,old+1);registerDoorImpact(c,point,face);}
 if(key==='hood'){
  if(revised){if(!p.hoodDetached&&(p.frontStrongHits>=3||p.frontHits>=2&&(n>=42||p.hood>=5))){p.hoodDetached=true;detachable(c,key);}}
  else if(old<5&&p[key]>=5)detachable(c,key);
 }
 if(!revised&&key==='rear'&&old<2&&p[key]>=2&&c.equipment?.trunkFrame&&typeof svTrunkImpact==='function')svTrunkImpact(c);
 if(key==='rear'&&old<3&&p[key]>=3){detachable(c,key);p.rearOpenFor=0;}
 if(!revised&&key==='rear'&&old<2&&p[key]>=2&&c.spec.shape==='econoline')dropCrate(c);
}
function iaOpenHood(c,p){if(p.hoodDetached||p.hoodOpen)return;p.hoodOpen=true;p.hoodOpenIn=null;c.damageVersion=(c.damageVersion||0)+1;}
function iaOpenRear(c,p){if(p.rear===3||p.rear===2)return;p.rear=2;p.rearOpenIn=null;p.rearOpenFor=30;p.rearShut=false;p.rearAngles={[-1]:.85,[1]:.85};if(c.equipment?.trunkFrame&&typeof svTrunkImpact==='function')svTrunkImpact(c);if(c.spec.shape==='econoline'&&!p.crateDropped){p.crateDropped=true;dropCrate(c);}}
function iaTickPanelTimers(c,dt){
 const p=c.panels;if(!iaPanelModel(c.spec)||!p)return;
 if(p.hoodOpenIn!=null&&!p.hoodDetached){p.hoodOpenIn-=dt;if(p.hoodOpenIn<=0)iaOpenHood(c,p);}
 if(p.rearOpenIn!=null&&p.rear<2){p.rearOpenIn-=dt;if(p.rearOpenIn<=0)iaOpenRear(c,p);}
 for(const [id,d] of Object.entries(p.doorDamage||{}))if(d.openIn!=null&&d.level<2){d.openIn-=dt;if(d.openIn<=0){d.level=2;d.openIn=null;c.doorHits||={};c.doorHits[id]=2;}}
 if(p.rear!==2)return;
 p.rearOpenFor=Math.max(0,(p.rearOpenFor??30)-dt);
 if(p.rearOpenFor<=0){p.rear=3;detachable(c,'rear');return;}
 if(iaPanelModel(c.spec).sideRear){iaTickSpareDoor(c,dt);}
 if(iaPanelModel(c.spec).barn){const co=Math.cos(c.a),si=Math.sin(c.a),lateral=-c.vx*si+c.vy*co,forward=c.vx*co+c.vy*si,prev=p.rearVelocity||[forward,lateral];const acc=clamp((lateral-prev[1])/Math.max(.016,dt)/180,-1,1),long=clamp((forward-prev[0])/Math.max(.016,dt)/240,-1,1);p.rearVelocity=[forward,lateral];p.rearAngles||={[-1]:.85,[1]:.85};p.rearAngular||={[-1]:0,[1]:0};for(const side of [-1,1]){const target=clamp(1.05-side*(acc*.65+(c.roll||0)*.6)-long*.40,.25,1.9),a=p.rearAngles[side];p.rearAngular[side]=(p.rearAngular[side]+(target-a)*12*dt)*Math.exp(-2.7*dt);p.rearAngles[side]=clamp(a+p.rearAngular[side]*dt,.17,1.95);}}
}
function moveParts(dt){for(let p of looseParts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.spin*dt;p.vx*=Math.exp(-4*dt);p.vy*=Math.exp(-4*dt);p.spin*=Math.exp(-3*dt);p.x=clamp(p.x,M+7,W-M-7);p.y=clamp(p.y,M+7,H-M-7);}}
function panelPoly(g,points,fill,stroke='#111b21',width=.8){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
function bentPanel(g,w,h,color){let grad=g.createLinearGradient(0,-h/2,0,h/2);grad.addColorStop(0,tint(color,'white',.25));grad.addColorStop(.44,color);grad.addColorStop(1,tint(color,'black',.45));panelPoly(g,[[-w/2,-h/2+1],[-w*.1,-h/2-1],[w/2,-h/2+3],[w/2-1,h/2],[-w*.16,h/2-2],[-w/2,h/2+1]],grad);g.strokeStyle='#111b2180';g.lineWidth=.9;g.beginPath();g.moveTo(-w*.25,-h/2);g.lineTo(w*.03,0);g.lineTo(-w*.2,h/2);g.stroke();}
function drawParts(g){for(let p of looseParts){g.save();g.translate(p.x,p.y);g.rotate(p.a);g.translate(1.2,1.5);g.fillStyle='#0007';g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.translate(-1.2,-1.5);if(p.kind==='crate'){g.fillStyle='#9b7044';g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.strokeStyle='#4a3525';g.strokeRect(-p.w/2,-p.h/2,p.w,p.h);g.fillStyle='#dbc391';g.fillRect(-2,-p.h/2,4,p.h);}else if(p.kind==='bar'){g.strokeStyle='#14191e';g.lineWidth=4;g.strokeRect(-p.w/2,-p.h/2,p.w,p.h);}else if(p.kind==='spareDoor'){iaDrawLooseSpareDoor(g,p);}else {bentPanel(g,p.w,p.h,p.color);if(p.kind==='volvoHood'){g.fillStyle='#28353b';g.fillRect(p.w*.37,-p.h*.27,p.w*.11,p.h*.54);g.strokeStyle='#b3c0c2';g.lineWidth=.5;g.strokeRect(p.w*.37,-p.h*.27,p.w*.11,p.h*.54);for(let y=-p.h*.22;y<p.h*.25;y+=1.4){g.beginPath();g.moveTo(p.w*.39,y);g.lineTo(p.w*.47,y);g.stroke();}}}g.restore();}}
function drawArticulatedPanels(g,c,now){
 const p=c.panels;if(!p)return;
 const L=c.spec.length/2,B=c.spec.width/2,m=modelShapes[c.spec.shape],body=c.spec.bodyClass,[lo,hi]=m.cabin.map(v=>v*L),v=Math.hypot(c.vx,c.vy),flutter=Math.sin(now*.009+c.id*1.9)*(.12+Math.min(.22,v/500));
 const col=c.alive?c.color:tint(c.color,'black',.55);
 const revised=typeof iaPanelModel==='function'&&iaPanelModel(c.spec);
 if(revised?p.hoodDetached||p.hoodOpen:p.hood>=3){
   const x=revised?iaPanelModel(c.spec).hood*L+.3:Math.min(hi+2,L-7),end=Math.max(x+1,L-3.8),hw=B*.72,span=end-x;
   drawEngineBay(g,c,x,end,hw);
   if(!revised&&p.hood<5){let frac=.34+flutter*.5;g.save();g.translate(x+span*frac*.5,0);bentPanel(g,span*frac,hw*2,col);g.restore();}
 }
 if(p.rear>=2&&!(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))){
   const truck=body==='pickup',van=body==='van',end=-L+2,x=truck||van?end+5:Math.min(end+L*.53,lo-1),hw=B*.77;
   panelPoly(g,[[end,-hw],[x,-hw],[x,hw],[end,hw]],'#0d1519','#05090d',1.1);
   if(truck){g.fillStyle='#63727a';g.fillRect(end+2,-hw,2,hw*2);}
   else {g.fillStyle='#29373e';g.fillRect(end+2,-hw*.78,Math.max(1,x-end-3),hw*1.56);}
   if(c.spec.shape==='caprice'){g.fillStyle='#75695b';g.beginPath();g.ellipse((x+end)/2,0,Math.max(2,(x-end)*.34),4,0,0,Math.PI*2);g.fill();g.fillStyle='#c0a17e';g.beginPath();g.arc(x-4,0,3,0,Math.PI*2);g.fill();}if(p.rear<3){
    if(body==='hatch'){g.save();g.translate(x,0);g.scale(.48+flutter*.15,1);bentPanel(g,Math.max(7,x-end),hw*2,col);g.restore();}else if(van){for(let side of [-1,1]){g.save();g.translate(end,side*hw);g.rotate(-side*(.80+flutter));panelPoly(g,[[0,0],[-4,0],[-4,-side*hw],[0,-side*hw]],col,'#10191e',.75);g.restore();}}
    else if(truck){g.save();g.translate(end-4-flutter*4,0);bentPanel(g,6,hw*2,col);g.restore();}
    else {let span=Math.max(3,x-end);g.save();g.translate(x-span*(.20+flutter*.2),0);bentPanel(g,span*(.42+flutter*.3),hw*2,col);g.restore();}
   }
 }
 if(!revised)drawModelDoors(g,c,now,true);
}
// Pre-render soft light textures once; each frame merely composites these on
// asphalt, below the wheels, bodies and track obstacles.
function makeGroundBeam(){
 const cv=document.createElement('canvas');cv.width=184;cv.height=100;const g=cv.getContext('2d');
 const center=50,origin=11,end=175;
 function cone(length,startWidth,endWidth,alpha,blur){
  const z=origin+length;g.save();g.filter='blur('+blur+'px)';
  const grad=g.createLinearGradient(origin,center,z,center);
  grad.addColorStop(0,'rgba(245,252,255,'+alpha+')');grad.addColorStop(.20,'rgba(239,249,255,'+(alpha*.90)+')');grad.addColorStop(.62,'rgba(223,239,255,'+(alpha*.45)+')');grad.addColorStop(1,'rgba(219,237,255,0)');
  g.fillStyle=grad;g.beginPath();g.moveTo(origin,center-startWidth);g.quadraticCurveTo(origin+length*.40,center-startWidth-length*.10,z,center-endWidth);
  g.lineTo(z,center+endWidth);g.quadraticCurveTo(origin+length*.40,center+startWidth+length*.10,origin,center+startWidth);g.closePath();g.fill();g.restore();
 }
 cone(end-origin,4,42,.30,7);cone(146,3,31,.33,3.5);cone(118,2,12,.40,2.5);
 const halo=g.createRadialGradient(16,center,0,16,center,19);halo.addColorStop(0,'rgba(244,251,255,.59)');halo.addColorStop(.34,'rgba(245,250,255,.29)');halo.addColorStop(1,'rgba(230,244,255,0)');g.fillStyle=halo;g.fillRect(0,center-19,36,38);
 return cv;
}
function makeGroundPool(rgb){
 const cv=document.createElement('canvas');cv.width=cv.height=96;const g=cv.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,47);
 for(const [pos,alpha] of [[0,.92],[.19,.73],[.43,.39],[.72,.12],[1,0]])r.addColorStop(pos,'rgba('+rgb+','+alpha+')');
 g.fillStyle=r;g.fillRect(0,0,96,96);return cv;
}
const groundLightBeam=makeGroundBeam(),groundTailPool=makeGroundPool('255,25,31'),groundAmberPool=makeGroundPool('255,152,25');
function drawHeadlights(g,c,now=performance.now()){
 const L=c.spec.length/2,B=c.spec.width/2,brake=clamp(c.brakeLights||0,0,1),hazard=!c.alive&&Math.floor(now/450)%2===0;
 g.save();g.translate(c.x,c.y);g.rotate(c.a);g.globalCompositeOperation='screen';
 if(c.truck){
  const running=iaTruckRunning(c),hazard=iaTruckHazardOn(c),reach=iaTruckHighBeam(c)?315:190;
  if(running){g.globalAlpha=.92;for(const y of [-B*.62,B*.62])g.drawImage(groundLightBeam,L-8,y-39,reach+8,78);}
  if(hazard){g.globalAlpha=.67;for(const y of [-B*.76,B*.76])g.drawImage(groundAmberPool,L-13,y-23,58,46);}
  g.restore();const p=c.trailer||c;if(running||hazard){g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalCompositeOperation='screen';g.globalAlpha=.62;const l=p.spec.length/2,b=p.spec.width/2;for(const y of [-b*.76,b*.76])g.drawImage(hazard?groundAmberPool:groundTailPool,-l-42,y-18,50,36);g.restore();}return;
 }
 if(c.alive){
  const lamps=typeof svLampOrigins==='function'?svLampOrigins(c):[-B*.62,B*.62].map(y=>({x:L-2,y,reach:155,width:78}));
  if(!c.lightsOff){for(const lamp of lamps){g.globalAlpha=.92;g.save();g.translate(lamp.x,lamp.y);g.rotate(lamp.dir||0);g.drawImage(lamp.yellow?sv25YellowBeam:groundLightBeam,-8,-lamp.width*.5,lamp.reach+8,lamp.width);g.restore();}}
  if(c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3){g.globalAlpha=.7;for(const sy of [-B*.52,B*.52]){g.save();g.translate(-L,sy);g.rotate(Math.PI);g.drawImage(groundLightBeam,0,-15,65,30);g.restore();}}for(const sy of [-B*.62,B*.62]){if(c.lightsOff&&brake<.05)continue;const length=67+brake*28,width=36+brake*16;g.globalAlpha=.44+brake*.46;g.drawImage(groundTailPool,-L-length*.78,sy-width*.5,length,width);g.globalAlpha=.52+brake*.35;g.drawImage(groundTailPool,-L-20,sy-13,33,26);}
 }else if(hazard){
  g.globalAlpha=.77;
  for(const sy of [-B*.76,B*.76]){
   g.drawImage(groundAmberPool,L-13,sy-23,58,46);
   g.drawImage(groundAmberPool,-L-45,sy-23,58,46);
  }
 }
 if(c.alive&&c.faction==='law'&&c.alert){const blink=Math.floor(now/145)%2;g.globalAlpha=.42;g.drawImage(blink?groundAmberPool:groundTailPool,-50,-45,100,90);g.globalCompositeOperation='lighter';g.fillStyle=blink?'#305aff35':'#ff263935';g.beginPath();g.ellipse(0,0,52,40,0,0,Math.PI*2);g.fill();}
 if(settings.gfxShaders!==false&&c.alive&&c.faction==='snp'&&(!svNight()||c.alert||c.campPerson>0)){const neon=g.createRadialGradient(0,0,4,0,0,55);neon.addColorStop(0,c.neon+'60');neon.addColorStop(1,c.neon+'00');g.fillStyle=neon;g.globalAlpha=.75;g.fillRect(-55,-55,110,110);}
 g.restore();
}
function exhaustPuff(c,dt){
 const dark=c.hp<=40;c.exPuff=(c.exPuff||0)+dt*(1.4+(c.throttle||0)*(dark?8:5));if(c.exPuff<1)return;c.exPuff-=1;
 const f=Math.cos(c.a),s=Math.sin(c.a),L=c.spec.length/2,B=c.spec.width/2,life=(dark?.75:.44)+iaVfxRand()*.35;
 particles.push({x:c.x-f*(L+2)-s*B*.45,y:c.y-s*(L+2)+f*B*.45,vx:c.vx*.12-f*23,vy:c.vy*.12-s*23,life,max:life,size:(dark?4:2.8)+iaVfxRand()*2,tire:true,exhaust:true,dark,smoke:true});
}
function drawTachometer(c){
 const cv=$('tachometer'),g=cv.getContext('2d'),w=cv.width,h=cv.height,cx=w/2,cy=h/2,R=100,red=c.redline||7000,rpm=c.rpm||880,max=red<5500?5:red>8000?10:8,now=performance.now();
 const surv=typeof customRun!=='undefined'&&customRun?.survival&&typeof survAmmoGauge==='function',ammo=surv?survAmmoGauge(c):null;const hp=Math.max(0,Math.min(1,c.hp/(c.maxHp||100))),nitro=ammo?clamp(ammo.ratio,0,1):Math.max(0,Math.min(1,c.boost/100));
 const pulse=.5+.5*Math.sin(now*.014),critical=hp<=.25,limit=c.alive&&(rpm>=red*.965||c.redlineFlash>0);
 g.clearRect(0,0,w,h);g.save();g.translate(cx,cy);
 let bg=g.createRadialGradient(0,0,R*.2,0,0,R*1.25);bg.addColorStop(0,'#101923fa');bg.addColorStop(.7,'#0c151df8');bg.addColorStop(1,'#203644ee');g.fillStyle=bg;g.beginPath();g.arc(0,0,R*1.19,0,Math.PI*2);g.fill();g.strokeStyle='#3a566b';g.lineWidth=2;g.stroke();
 // Rev-limit indication is separate from the health warning, and flashes only around the outer rim.
 if(limit){g.save();g.strokeStyle='rgba(255,42,45,'+(.18+.72*pulse)+')';g.lineWidth=5;g.shadowBlur=8+12*pulse;g.shadowColor='#ff2529';g.beginPath();g.arc(0,0,R*1.23,0,Math.PI*2);g.stroke();g.restore();}
 // Left HP and right nitro: empty tracks stay visible even at zero.
 function arcGauge(fraction,from,to,ccw,color,warning){
   g.save();g.lineCap='round';g.lineWidth=10;g.strokeStyle='#35444e';g.beginPath();g.arc(0,0,R*1.065,from,to,ccw);g.stroke();
   if(warning){g.shadowBlur=10+10*pulse;g.shadowColor='#ff2428';g.strokeStyle='rgba(255,50,54,'+(.25+.5*pulse)+')';g.lineWidth=12;g.beginPath();g.arc(0,0,R*1.065,from,to,ccw);g.stroke();}
   if(fraction>.001){g.lineWidth=10;g.strokeStyle=color;if(warning){g.globalAlpha=.65+.35*pulse;g.shadowBlur=12+9*pulse;}g.beginPath();g.arc(0,0,R*1.065,from,from+(to-from)*fraction,ccw);g.stroke();}
   g.restore();
 }
 arcGauge(hp,Math.PI*.79,Math.PI*1.27,false,critical?'#ff3033':'#83d84c',critical);
 arcGauge(nitro,Math.PI*.21,-Math.PI*.27,true,'#ffe15a',false);
 const start=Math.PI*.77,end=Math.PI*2.23,angle=n=>start+(end-start)*n/max;
 g.lineWidth=4;g.strokeStyle='#4bb4c7';g.beginPath();g.arc(0,0,R*.85,start,angle(red/1000));g.stroke();g.strokeStyle='#f48145';g.beginPath();g.arc(0,0,R*.85,angle(red/1000),end);g.stroke();
 g.textAlign='center';g.textBaseline='middle';for(let i=0;i<=max*4;i++){let a=angle(i/4),big=i%4===0,rr=R*(big?.69:.77);g.strokeStyle=i/4>=red/1000?'#ffb36b':'#e4f1f4';g.lineWidth=big?2.5:1.3;g.beginPath();g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);g.lineTo(Math.cos(a)*R*.82,Math.sin(a)*R*.82);g.stroke();if(big){g.font='750 18px system-ui';g.fillStyle='#e9f4f6';g.fillText(i/4,Math.cos(a)*R*.55,Math.sin(a)*R*.55);}}
 let a=angle(Math.min(max,rpm/1000));g.strokeStyle=limit?'#ff573f':'#ffac52';g.lineWidth=3.5;g.beginPath();g.moveTo(-Math.cos(a)*9,-Math.sin(a)*9);g.lineTo(Math.cos(a)*R*.78,Math.sin(a)*R*.78);g.stroke();g.fillStyle='#ffb964';g.beginPath();g.arc(0,0,5,0,Math.PI*2);g.fill();
 g.fillStyle='#90adbc';g.font='bold 9px system-ui';g.fillText('RPM ×1000',0,R*.23);g.fillStyle='#d5f5ff';g.font='900 28px system-ui';g.fillText(c.displayGear||c.gear||1,0,R*.43);
 g.font='700 11px monospace';g.fillStyle='#b9deeb';g.fillText((iaTripMeters/1000).toFixed(2)+' км',0,R*.66);
 // Numeric values remain legible and the two arcs cannot be confused.
 g.font='800 14px system-ui';g.fillStyle=critical?'#ff6d6d':'#a5ed79';g.fillText(Math.ceil(hp*100)+'%',-R*.49,R*.80);g.fillStyle='#ffe77c';g.fillText(ammo?ammo.text:Math.floor(nitro*100)+'%',R*.49,R*.80);
 g.font='bold 8px system-ui';g.fillStyle='#b1c5bc';g.fillText('HP',-R*.49,R*.96);g.fillStyle='#cdbc87';g.fillText(surv?'БОЕЗ.':'NITRO',R*.49,R*.96);if(surv&&customRun.forecaster){const next=customRun.nextWeather;g.font='bold 11px system-ui';g.fillStyle='#d5f5ff';g.fillText('▶ '+(SV79_WEATHER_NAMES[next]||'—'),0,R*.82);}g.restore();
}

;

// body3d.js
'use strict';
// Orthographic 3-D body projection. The roof and glass have real elevation,
// the wheel centres remain on the ground and the shell rotates around its suspension.
function sprungGeometry(c){
 const s=c.spec,m=modelShapes[s.shape],L=s.length/2,B=s.width/2;
 const belt=m.beltHeight||Math.min(23,13*s.height**.60+2),roof=m.roofHeight||belt+(s.bodyClass==='pickup'?9:s.bodyClass==='van'?21:s.bodyClass==='suv'?15:10),lo=m.cabin[0]*L,hi=m.cabin[1]*L,rlo=m.roof[0]*L,rhi=m.roof[1]*L;
 const roll=clamp(-(c.roll||0)*.43,-.60,.60),pitch=clamp((c.pitch||0)*.40,-.53,.53),cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const lift=1.5,rocker=s.bodyClass==='suv'||s.bodyClass==='pickup'?4.1:2.5;
 const outline=m.outline;
 function widthAt(x){let n=clamp(x/L,-1,1),best=0;for(let i=0;i<outline.length;i++){let a=outline[i],b=outline[(i+1)%outline.length];if(n>=Math.min(a[0],b[0])-1e-6&&n<=Math.max(a[0],b[0])+1e-6){let t=Math.abs(b[0]-a[0])<1e-6?0:(n-a[0])/(b[0]-a[0]);best=Math.max(best,Math.abs(a[1]+(b[1]-a[1])*t),Math.abs(b[0]-a[0])<1e-6?Math.abs(b[1]):0);}}return B*Math.max(.3,best);}
 function heightAt(x){if(s.shape==='ambulance'){if(x<m.boxFront*L)return roof;if(x<=rhi)return m.cabRoof;if(x<=hi)return belt+(m.cabRoof-belt)*(hi-x)/(hi-rhi);return belt;}if(x<lo||x>hi)return belt;if(x<rlo)return belt+(roof-belt)*(x-lo)/Math.max(.3,rlo-lo);if(x>rhi)return belt+((roof-(m.stepRoof&&s.shape==='discovery'?3.6:0))-belt)*(hi-x)/Math.max(.3,hi-rhi);if(m.stepRoof&&s.shape==='discovery')return roof-3.6*clamp((x/L+.18)/.20,0,1);return roof;}
 function project(x,y,z){z-=lift;return [x*cp-z*sp,y*cr-(x*sp+z*cp)*sr];}
 return {s,m,L,B,belt,roof,lo,hi,rlo,rhi,rocker,widthAt,heightAt,project,roll,pitch,cr,sr,cp,sp,lift};
}
const iaBlueprintRoofWidth={'180sx':.60,stagea:.68,hilux:.66,f250:.68,d21:.69,econoline:.85,vanette:.87,'850':.73,tahoe:.75,vaz:.79,prado:.78,discovery:.83,yaris:.73,ambulance:.94,neon:.65,sprinter:.88,laurel:.73,gaz:.77,e30:.612,focus:.602,caprice:.725,squire:.739};
function drawSprungCar(g,c,sprite,now){
 const d=sprungGeometry(c),{L,B,belt,roof,lo,hi,rlo,rhi,rocker,widthAt,heightAt,project,roll,pitch,cp,sp,cr,sr,lift}=d,s=c.spec,m=d.m;
 const col=c.alive?(s.shape==='ambulance'?'#e4e7df':c.color):'#54575b',dark=tint(col,'black',.52),mid=tint(col,'black',.25),light=tint(col,'white',.25);
 function polygon(points,fill,stroke,sw=.55){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}}
 function stroke(points,color,width=.65){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();}
 const tilt=Math.abs(roll)+Math.abs(pitch);
 // Real faces on the side exposed by suspension roll. Body panels go from
 // rockers to beltline; the cabin above has pillars and glass, not a colour smear.
 function sideFace(side){
  const axles=[iaAxleX(s,false),iaAxleX(s,true)],radius=s.wheelLength?s.wheelLength/2:s.bodyClass==='suv'?10.3:s.bodyClass==='pickup'?9.4:s.bodyClass==='van'?9.3:8.25;
  const lower=x=>{let z=rocker;for(let w of axles){let dx=x-w;if(Math.abs(dx)<radius+1.1)z=Math.max(z,Math.min(belt-1.7,5.5+Math.sqrt((radius+1.1)**2-dx*dx)));}return z;};
  const is180=['180sx','e30','focus'].includes(s.shape),isStagea=s.shape==='stagea',isHilux=s.shape==='hilux'||s.shape==='f250'||s.shape==='d21'||s.shape==='econoline'||s.shape==='vanette'||s.shape==='850'||s.shape==='tahoe'||s.shape==='vaz'||s.shape==='laurel'||s.shape==='gaz'||s.shape==='neon'||s.shape==='sprinter'||s.shape==='prado'||s.shape==='discovery'||s.shape==='yaris'||s.shape==='ambulance';
  const py=(x,z)=>{const y=side*(widthAt(x)-(z<rocker+1?1.1:.18));const p=(is180||isStagea||isHilux)?dentPoint(x,y,c.marks||[]):[x,y];return project(...p,z);};
  const stations=[-L,-L*.98,-L*.9,lo,rlo,rhi,hi,L*.9,L*.98,L,...((is180||isStagea||isHilux)?(c.marks||[]).filter(m=>m.face===(side===-1?"left":"right")).flatMap(m=>[m.x-3,m.x,m.x+3,...(m.panelBounds?[m.panelBounds[0],m.panelBounds[2]]:[])]):[]),...axles.flatMap(x=>[x-radius-1.1,x-radius*.87,x-radius*.55,x,x+radius*.55,x+radius*.87,x+radius+1.1])].filter(x=>x>=-L&&x<=L).sort((a,b)=>a-b);
  // The actual four wheels are rendered once on the unsprung chassis in drawWheels.
  const top=stations.map(x=>py(x,belt)),bottom=[...stations].reverse().map(x=>py(x,lower(x)));
  const grad=g.createLinearGradient(...project(0,side*B,rocker),...project(0,side*B,belt));
  grad.addColorStop(0,dark);grad.addColorStop(.40,mid);grad.addColorStop(.80,col);grad.addColorStop(1,light);
  polygon([...top,...bottom],grad,'#111c22',.55);
  if(is180||isStagea||isHilux){
   // Lower skirt, sculpted wide-body side surface, door crease and marker.
   const a=axles[0]+radius+1.3,b=axles[1]-radius-1.3;
   polygon([py(a,rocker+.4),py(b,rocker+.4),py(b,rocker+2.3),py(a,rocker+2.3)],tint(col,'black',.19),'#253038',.38);
   stroke([py(a,rocker+2.3),py(b,rocker+2.3)],tint(col,'white',.32),.48);
   if(!['f250','d21','econoline','vanette','sprinter'].includes(s.shape)){stroke([py(-L*.91,belt-2.1),py(-L*.57,belt-2.1),py(L*.55,belt-2.1),py(L*.86,belt-2.3)],'#202a30a0',.48);stroke([py(L*.72,belt-4.6),py(L*.81,belt-4.6)],'#935e3d',.85);}
   // Side impact shading follows the deformed visible face but uses the real
   // impact texture, not a persistent painted scratch.
   g.save();g.beginPath();[...top,...bottom].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
   for(const mark of c.marks||[]){if(mark.scratch||mark.geometryOnly||mark.face!==(side===-1?'left':'right'))continue;
    const a=py(mark.x,belt-.5),b=py(mark.x,rocker+.4),w=mark.w*.60,dy=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(dy>.12){if(!mark.texture)damageTexture(mark);g.save();if(mark.panelBounds){const [x0,,x1]=mark.panelBounds;g.beginPath();[py(x0,belt),py(x1,belt),py(x1,rocker),py(x0,rocker)].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();}g.translate((a[0]+b[0])/2,(a[1]+b[1])/2);g.globalAlpha=.76;g.drawImage(mark.texture,-w*.5,-dy*.75,w,dy*1.5);g.restore();}
   }g.restore();
  }
  if(s.shape==='prado'||s.shape==='discovery'){const a=s.shape==='prado'?'#87969b':'#333f44';polygon([py(-L*.94,rocker+1),py(L*.90,rocker+1),py(L*.90,rocker+4.9),py(-L*.94,rocker+4.9)],a,'#435359',.35);}
  if(s.shape==='ambulance'){polygon([py(-L*.96,belt-1.4),py(L*.96,belt-1.4),py(L*.96,belt-.05),py(-L*.96,belt-.05)],'#cc4835',null);}
  if(s.shape==='sprinter'){polygon([py(-L*.92,rocker+1),py(L*.91,rocker+1),py(L*.91,rocker+5.5),py(-L*.92,rocker+5.5)],'#505e64','#33464d',.35);}
  if(s.shape==='vanette'){
   for(const [a,b] of [[-.76,-.37],[-.32,.13],[.19,.58]]){const z0=belt+1.6,z1=roof-2.0,y=side*B*.91;polygon([[a*L,y,z0],[b*L,y,z0],[Math.min(b*L,rhi),side*B*.87,z1],[a*L,side*B*.87,z1]].map(q=>project(...q)),'#334852','#19262d',.56);}
  }
  // Door panels, visible shutlines, handles, running-board and wheel-arch lip.
  const profiles=doorsFor(s,side);
  for(const door of profiles){const front=door.front*s.length,rear=door.rear*s.length,open=doorLevel(c,door,side)>=2;
   if(open)polygon([py(rear,belt-.1),py(front,belt-.1),py(front,lower(front)+.9),py(rear,lower(rear)+.9)],'#121c22','#080d12',.6);
   for(const x of [front,rear])stroke([py(x,belt-.5),py(x,lower(x)+.6)],'#17262f',.65);
   if(!open){const x=rear+(front-rear)*.24;stroke([py(x-1.5,belt-2.2),py(x+1.5,belt-2.2)],'#c2d0d2ab',1.05);}
  }
  if(s.bodyClass==='suv'||s.bodyClass==='pickup')stroke([py(axles[0]+radius+2,rocker+.9),py(axles[1]-radius-2,rocker+.9)],'#222d32',1.8);
  else stroke([py(-L*.80,belt-4),py(L*.84,belt-4)],m.belt?'#24333aa8':'#23404c60',m.belt?1.0:.5);
  for(let w of axles){const pts=[];for(let i=0;i<=8;i++){const x=w-radius-1.1+2*(radius+1.1)*i/8;pts.push(py(x,lower(x)+.45));}stroke(pts,'#14232b',.8);stroke(pts.map(([x,y])=>[x,y-Math.sign(roll)*.45]),'#c8d0ce46',.45);}

 }
 // The nose and tail art already contains each model's bumper, lights and grille.
 // Only draw the lower metal continuation, tapered inwards rather than a second fascia.
 function endFace(front){
  if(front){iaDrawFront(g,c,d,now);return;}
  if(s.shape==='180sx'){ia180sxFascia(g,c,d,front);return;}
  if(s.shape==='stagea'){iaStageaFascia(g,c,d,front);return;}
  if(iaHasEndMesh(s)){iaDrawEndMesh(g,c,d,front,now);return;}
  if(s.shape==='prado'||s.shape==='discovery'){const a=s.shape==='prado'?'#87969b':'#333f44';polygon([py(-L*.94,rocker+1),py(L*.90,rocker+1),py(L*.90,rocker+4.9),py(-L*.94,rocker+4.9)],a,'#435359',.35);}
  if(s.shape==='ambulance'){polygon([py(-L*.96,belt-1.4),py(L*.96,belt-1.4),py(L*.96,belt-.05),py(-L*.96,belt-.05)],'#cc4835',null);}
  if(s.shape==='sprinter'){polygon([py(-L*.92,rocker+1),py(L*.91,rocker+1),py(L*.91,rocker+5.5),py(-L*.92,rocker+5.5)],'#505e64','#33464d',.35);}
  if(s.shape==='vanette'){iaVanetteFascia(g,c,d,front);return;}
  if(s.shape==='econoline'){iaVanFascia(g,c,d,front);return;}
  if(s.shape==='d21'){iaD21Fascia(g,c,d,front);return;}
  if(s.shape==='f250'){iaF250Fascia(g,c,d,front);return;}
  if(s.shape==='hilux'){iaHiluxFascia(g,c,d,front);return;}
  const x=front?L:-L,w=widthAt(x),z0=rocker+.3,inner=x-(front?1:-1)*2.2;
  polygon([project(inner,-w*.94,z0),project(inner,w*.94,z0),project(x,w,belt),project(x,-w,belt)],mid,'#101b21',.45);
 }
 iaDrawAttachedMirrors(g,c,d,'far');iaDrawVanDoors(g,c,d,now,'far');
 endFace(true);if(iaHasEndMesh(s)||pitch<-.012)endFace(false);if(Math.abs(roll)>.009)sideFace(roll>0?1:-1);
 // Map the existing top artwork onto a raised roof, sloping windscreens and
 // sloping side glass. A far-side pane whose normal points away is culled.
 // No second windows are drawn on top of the texture.
 if(iaSpareDoorConfig(s))iaDrawSpareDoor(g,c,d,'base');
 if(s.shape==='ambulance')iaAmbulanceBoxFaces(g,c,d,now);
 const left=-sprite.w/2,right=sprite.w/2,half=sprite.h/2,scaleX=sprite.image.width/sprite.w,scaleY=sprite.image.height/sprite.h;
 const bpRoof=iaBlueprintRoofWidth,rb=B*(bpRoof[s.shape]??(s.bodyClass==='van'?.86:s.bodyClass==='suv'||s.bodyClass==='wagon'?.73:m.style==='round'?.68:.63));
 const gb=s.shape==='yaris'?B*.93:s.shape==='ambulance'?B*.85:s.shape==='prado'?B*.93:s.shape==='discovery'?B*.95:s.shape==='neon'?B*.88:s.shape==='sprinter'?B*.96:s.shape==='laurel'?B*.91:s.shape==='gaz'?B*.90:s.shape==='tahoe'?B*.90:s.shape==='vaz'?B*.93:s.shape==='850'?B*.94:['econoline','vanette'].includes(s.shape)?B*.95:s.shape==='d21'?B*.87:s.shape==='f250'?B*.87:s.shape==='hilux'?B*.85:s.shape==='stagea'?B*.92:s.shape==='180sx'?B*.86:Math.min(B*.98,Math.max(rb+1.5,B*(bpRoof[s.shape]!==undefined?.91:.82)));
 function patch(a,b,y0,y1,z00,z10,z11,z01){
  if(b-a<.03||y1-y0<.03)return;
  const ps=[[a,y0],[b,y0],[b,y1],[a,y1]],zs=[z00,z10,z11,z01],ds=ps.map(([x,y],i)=>project(x,y,zs[i]));
  // Flat / planar patches need only one draw. Twisted windscreen corners
  // use two triangles, with shared vertices and back-face culling.
  const triangles=Math.abs(z00+z11-z10-z01)<1e-5?[[0,1,3,2]]:[[0,1,2],[0,2,3]];
  for(const tri of triangles){
   const [i,j,k]=tri,P=ps[i],Q=ps[j],R=ps[k],A=ds[i],D=ds[j],E=ds[k];
   const ux=Q[0]-P[0],uy=Q[1]-P[1],vx=R[0]-P[0],vy=R[1]-P[1],det=ux*vy-uy*vx;
   const dx=D[0]-A[0],dy=D[1]-A[1],ex=E[0]-A[0],ey=E[1]-A[1];
   if((dx*ey-dy*ex)/det<=.0001)continue;
   const aa=(dx*vy-ex*uy)/det,bb=(dy*vy-ey*uy)/det,cc=(ex*ux-dx*vx)/det,dd=(ey*ux-dy*vx)/det;
   g.save();g.transform(aa,bb,cc,dd,A[0]-aa*P[0]-cc*P[1],A[1]-bb*P[0]-dd*P[1]);
   // Paint the original image through a slightly overlapping source-space
   // clip, not a second coloured undercoat on every individual mesh patch.
   const shape=tri.length===3?tri:[0,1,2,3],cx=shape.reduce((v,k)=>v+ps[k][0],0)/shape.length,cy=shape.reduce((v,k)=>v+ps[k][1],0)/shape.length;
   g.beginPath();shape.forEach((k,n)=>{const p=ps[k],dx=p[0]-cx,dy=p[1]-cy,len=Math.hypot(dx,dy)||1,x=p[0]+dx/len*.40,y=p[1]+dy/len*.40;n?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();g.clip();
   g.drawImage(sprite.image,left,-half,sprite.w,sprite.h);g.restore();
  }
 }
 if(tilt<.009){g.save();g.fillStyle=col;if(iaPanelModel(s)){}else if(typeof Path2D==='function')g.fill(iaCarShadowPath(c));else{bodyContour(g,s,c.marks);g.fill();}g.restore();g.drawImage(sprite.image,left,-half,sprite.w,sprite.h);}
 else if(s.shape==='ambulance'){
  const cut=d.m.boxFront*L,crf=d.m.roof[1]*L;
  patch(left,cut,-half,half,roof,roof,roof,roof);
  patch(cut,hi,-half,-gb,belt,belt,belt,belt);patch(cut,hi,gb,half,belt,belt,belt,belt);
  const cb=B*.72;patch(cut,crf,-gb,-cb,belt,belt,d.m.cabRoof,d.m.cabRoof);patch(cut,crf,cb,gb,d.m.cabRoof,d.m.cabRoof,belt,belt);patch(cut,crf,-cb,cb,d.m.cabRoof,d.m.cabRoof,d.m.cabRoof,d.m.cabRoof);
  patch(crf,hi,-gb,gb,d.m.cabRoof,belt,belt,d.m.cabRoof);
  patch(hi,right,-half,half,belt,belt,belt,belt);
 }else {
  patch(left,lo,-half,half,belt,belt,belt,belt);patch(hi,right,-half,half,belt,belt,belt,belt);
  patch(lo,hi,-half,-gb,belt,belt,belt,belt);patch(lo,hi,gb,half,belt,belt,belt,belt);
  const knots=s.shape==='discovery'?[lo,rlo,-.18*L,.02*L,rhi,hi]:[lo,rlo,rhi,hi];
  for(let i=0;i<knots.length-1;i++){
   const a=knots[i],b=knots[i+1],za=heightAt(a),zb=heightAt(b);
   patch(a,b,-gb,-rb,belt,belt,zb,za);
   patch(a,b,rb,gb,za,zb,belt,belt);
   patch(a,b,-rb,rb,za,zb,zb,za);
  }
 }
 if(s.shape==='ambulance'&&doorLevel(c,doorsFor(s,roll>0?1:-1)[0],roll>0?1:-1)<2)iaAmbulanceDoorGlass(g,c,d);
 if(s.shape==='180sx')ia180sxBumperTop(g,c,d);else if(iaLegacyFascias[s.shape])iaSharedBumperTop(g,c,d);
 if(iaSpareDoorConfig(s))iaDrawSpareDoor(g,c,d,'open');else if(iaPanelModel(s))iaDrawRearPanel(g,c,d,now);
 // Detached panels are attached to the belt/bonnet plane so their position
 // follows the same projection as the engine bay, not the tyre contact plane.
 g.save();g.transform(cp,-sp*sr,0,cr,-sp*(belt-lift),-cp*sr*(belt-lift));drawArticulatedPanels(g,c,now);
 if(c.flash>0){g.save();bodyContour(g,c.spec,c.marks);g.fillStyle='rgba(231,247,255,'+(c.flash*.95)+')';g.fill();g.restore();}g.restore();
 if(iaPanelModel(s))iaDrawHood(g,c,d,now);
 iaDrawStockLenses(g,c,d);iaDrawVanDoors(g,c,d,now);iaDrawAttachedMirrors(g,c,d,"near");
 if(c.sv32Chupa){const fill=(a,b)=>{g.beginPath();for(const [i,x,y] of [[0,a,-B*.74],[1,b,-B*.74],[2,b,B*.74],[3,a,B*.74]]){const p=project(x,y,heightAt(x));i?g.lineTo(...p):g.moveTo(...p);}g.closePath();g.fillStyle='#a30d23b8';g.fill();g.strokeStyle='#f44d5459';g.stroke();};fill(rhi,hi);fill(lo,rlo);}
 if(c.faction&&typeof svFactionBody==='function')svFactionBody(g,c,d);
 if(typeof v33PickupBar==="function")v33PickupBar(g,c,d);if(typeof v33BodyFinish==="function")v33BodyFinish(g,c,d);iaDrawWipers(g,c,d,rb);if(c.equipment&&typeof drawSurvivalEquipment==='function')drawSurvivalEquipment(g,c,d);
 if(s.shape==='180sx')ia180sxDrawPopups(g,c,d,now);
 if(s.shape==='ambulance')iaAmbulanceBeacons(g,c,d,now);
 drawVehicleLamps(g,c,now,d);
}
function lampGlow(g,x,y,r,color,core){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,core);grad.addColorStop(.25,color);grad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);}
function drawVehicleLamps(g,c,now,d=sprungGeometry(c)){
 if(iaHasEndMesh(c.spec)){iaRearWrapLens(g,c,d,now);return;} // front lights exist only on fascia
 if(c.spec.shape==='vanette'){iaVanetteLamps(g,c,now,d);return;}
 if(c.spec.shape==='econoline'){iaVanLamps(g,c,now,d);return;}
 if(c.spec.shape==='d21'){iaD21Lamps(g,c,now,d);return;}
 if(c.spec.shape==='f250'){iaF250Lamps(g,c,now,d);return;}
 if(c.spec.shape==='hilux'){iaHiluxLamps(g,c,now,d);return;}
 if(c.spec.shape==='stagea'){iaStageaLamps(g,c,now,d);return;}
 if(c.spec.shape==='180sx'){ia180sxBrakeLamps(g,c,now,d);return;}
 const {L,B,belt,project}=d,brake=c.brakeLights||0,hazard=!c.alive&&Math.floor(now/450)%2===0;
 if(c.alive){

  if(!c.lightsOff||brake>.05)for(let sy of [-B*.72,B*.72]){let p=project(-L+1.4,sy,belt);lampGlow(g,...p,5+brake*6,'rgba(255,34,25,'+(.25+brake*.48)+')','rgba(255,107,78,'+(.70+brake*.25)+')');g.fillStyle=brake>.3?'#ffd2ae':'#fa4741';g.fillRect(p[0]-1.1,p[1]-1.25,2.2,2.5);}
 }else if(hazard){for(let x of [-L+1.7,L-1.7])for(let sy of [-B*.73,B*.73]){const p=project(x,sy,belt);lampGlow(g,...p,10,'rgba(255,165,28,.60)','rgba(255,235,153,.95)');g.fillStyle='#ffe2a0';g.fillRect(p[0]-1.4,p[1]-1.5,2.8,3);}}
}

// Paired conventional wipers: pivots stay on the cowl, blades sweep on the glass.
function iaWiperPose(span,half,phase){
 const angle=phase*Math.PI/2,radius=half*.83;
 return {ux:-Math.sin(angle),uy:-Math.cos(angle),radius,depth:span*.79};
}
function iaWiperPhase(weather,time){
 const active={rain:1.62,storm:.855,snow:2.16,blizzard:.99}[weather];if(!active)return 0;
 const rest=weather==='rain'?.8:active/9,period=active+rest,t=((time%period)+period)%period;
 return t<active?.5-.5*Math.cos(t/active*TAU):0;
}
function iaDrawWipers(g,c,d,rb){
 if(!c.alive)return;
 const w=matchMode==='custom'&&customRun?.survival?svWeather():'clear';
 const {rhi,hi,project,heightAt,B}=d,span=hi-rhi;if(span<.65)return;
 const half=Math.min(B*.80,rb*1.16),p=(x,y)=>project(x,y,heightAt(x)+.18),phase=iaWiperPhase(w,clock);
 const lower=y=>hi-.12-span*.18*(y/half)**2,upper=y=>rhi+.55+span*.06*(y/half)**2;
 const point=(y,z,ph)=>{const {ux,uy,radius,depth}=iaWiperPose(span,half,ph),yy=y+uy*radius*z,base=lower(y)-.12,x=base+ux*depth*z+(lower(yy)-lower(y))*(1-ph);return p(Math.max(upper(yy)+.2,Math.min(lower(yy)-.08,x)),yy);};
 const line=(y,a,b,color,width)=>{g.beginPath();for(let i=0;i<=8;i++){const xy=point(y,a+(b-a)*i/8,phase);i?g.lineTo(...xy):g.moveTo(...xy);}g.strokeStyle=color;g.lineWidth=width;g.stroke();};
 g.save();g.lineCap='round';g.lineJoin='round';
 g.beginPath();for(let i=0;i<=12;i++){const y=-half+2*half*i/12;const xy=p(lower(y),y);i?g.lineTo(...xy):g.moveTo(...xy);}for(let i=12;i>=0;i--){const y=-half+2*half*i/12;g.lineTo(...p(upper(y),y));}g.closePath();g.clip();
 for(const y of [-half*.08,half*.83]){
  // Trail of the outer blade tip, time-based (no strokes accumulated while parked).
  for(let i=6;i>=1;i--){const older=i*.05,newer=(i-1)*.05,pa=iaWiperPhase(w,clock-older),pb=iaWiperPhase(w,clock-newer);if(Math.abs(pa-pb)<.0001)continue;
   g.beginPath();g.moveTo(...point(y,1,pa));g.lineTo(...point(y,1,pb));g.strokeStyle='rgba(94,213,255,'+(.5*(1-newer/.3))+')';g.lineWidth=1.35;g.stroke();
  }
  line(y,0,.76,'#111b20',2.1);line(y,0,.76,'#819399',.85);
  line(y,.30,1,'#0b1419',2.65);line(y,.30,1,'#9caeaf',.72);
  const base=point(y,0,phase);g.fillStyle='#bfccca';g.beginPath();g.arc(...base,1.25,0,TAU);g.fill();
  g.fillStyle='#24343c';g.beginPath();g.arc(...base,.72,0,TAU);g.fill();
 }
 g.restore();
}

;

// vehicle-render.js
function getCarSprite(c){
 const key=[c.spec.shape,c.spec.length,c.spec.width,c.color,c.alive,c.damageVersion,c.barDetached,c.panels?.hoodOpen,c.panels?.hoodDetached,iaPanelModel(c.spec)?.sideRear?c.panels?.rear:0].join('|');
 if(c.sprite?.key===key&&c.sprite.image?.width>0&&!c.sprite.lost){
  const sp=c.sprite,now=performance.now();
  if(sp.bitmap)return {...sp,image:sp.bitmap};
  if(now-(sp.checked||0)<1200||c!==player)return sp;
  sp.checked=now;try{const g=sp.image.getContext('2d');if(!g.isContextLost?.()&&g.getImageData(sp.image.width>>1,sp.image.height>>1,1,1).data[3]>0)return sp;}catch{}
 }
 c.sprite?.bitmap?.close?.();
 const padding=9,w=c.spec.length+padding*2,h=c.spec.width+padding*2,scale=2.6;
 const image=document.createElement('canvas');image.width=Math.ceil(w*scale);image.height=Math.ceil(h*scale);
 const g=image.getContext('2d',{willReadFrequently:true});g.translate(image.width/2,image.height/2);g.scale(scale,scale);
 paintVehicle(g,c.spec,c.color,c.hp,c.alive,false,false,false,c.marks,true,c.panels);
 const sp=c.sprite={key,image,w:image.width/scale,h:image.height/scale,checked:performance.now(),lost:false};
 image.addEventListener?.('contextlost',()=>{sp.lost=true;});image.addEventListener?.('contextrestored',()=>{sp.lost=true;});
 if(c===player&&typeof createImageBitmap==='function')createImageBitmap(image).then(b=>{if(c.sprite===sp&&!sp.lost)sp.bitmap=b;else b.close();}).catch(()=>{});
 return sp;
}
const iaWheelFitCache=new Map();
function iaWheelGeometry(c){
 const B=c.spec.width/2,L=c.spec.length/2,suv=c.spec.bodyClass==='suv',truck=c.spec.bodyClass==='pickup'&&c.spec.shape!=='granada',van=c.spec.bodyClass==='van',focus=c.spec.shape==='focus';
 let len=c.spec.wheelLength??(suv?21:truck?19:van?18:focus?17:16),w=c.spec.wheelWidth??(suv?9:truck||van?8:7);
 const big=!!(c.sv32Bigfoot||c.equipment?.wheels?.id==='bigfootWheels');
 if(big){len*=1.6;w*=1.8;}
 const rear=iaAxleX(c.spec,false),front=iaAxleX(c.spec,true),track=B-w*.52+(big?w*.6:0),narrow=!big;
 // The track is determined with upright straight wheels. Steering rotates
 // the tyre about its fixed centre, never moves it inwards.
 const steer=c.steerAngle||0;
 let frontTrack=track,rearTrack=track;
 if(narrow){const key=[c.spec.shape,L,B,len,w,rear,front].join('|');let cached=iaWheelFitCache.get(key);if(!cached){
  const d=sprungGeometry(c),fit=x=>{let cap=Infinity;for(let u of [-len/2,0,len/2])cap=Math.min(cap,d.widthAt(x+u)-w/2-.35);return Math.max(w*.6,cap);};
  cached=[fit(front),fit(rear)];if(iaWheelFitCache.size>128)iaWheelFitCache.clear();iaWheelFitCache.set(key,cached);
 }[frontTrack,rearTrack]=cached;}
 return {B,L,len,w,big,rear,front,track,frontTrack,rearTrack,steer};
}
// Visible unsprung suspension connects the exact wheel centres to the sprung
// chassis pivots. It is cosmetic: the tyre positions and simulation stay unchanged.
function iaDrawSuspension(g,c,wh){
 const {B,w,big,rear,front,frontTrack,rearTrack,steer}=wh;
 if(!big&&Math.abs(c.roll||0)+Math.abs(c.pitch||0)<.025&&Math.abs(steer)<.04&&!c.marks?.length)return;
 const d=sprungGeometry(c),heavy=['pickup','suv','van','special'].includes(c.spec.bodyClass),pivot=(x,y)=>d.project(x,y,d.rocker+1.8),hub=(x,side,a=0)=>[x+Math.sin(a)*side*w*.28,side*((x===front?frontTrack:rearTrack)-Math.cos(a)*w*.28)];
 const axle=(x,a,solid)=>{const h0=hub(x,-1,a),h1=hub(x,1,a),center=pivot(x,0);
  g.beginPath();g.moveTo(...h0);if(!solid)g.lineTo(...center);g.lineTo(...h1);g.strokeStyle='#12191d';g.lineWidth=heavy?4.6:3.5;g.stroke();g.strokeStyle='#58626a';g.lineWidth=heavy?2.3:1.7;g.stroke();
  if(solid||c.spec.drive==='AWD'||(x===front?c.spec.drive==='FWD':c.spec.drive==='RWD')){
   const cx=solid?x:center[0],cy=solid?0:center[1];g.beginPath();g.ellipse(cx,cy,heavy?4.4:3.3,heavy?3.1:2.3,0,0,TAU);g.fillStyle='#363e44';g.fill();g.strokeStyle='#161e23';g.lineWidth=.8;g.stroke();
  }
 };
 g.save();g.lineCap='round';g.lineJoin='round';
 axle(rear,0,heavy);axle(front,steer,false);
 // Rear locating links and front double wishbones / steering tie rods.
 g.beginPath();
 for(const side of [-1,1]){
  const back=hub(rear,side),rearPivot=pivot(rear+wh.len*.55,side*B*.53);
  g.moveTo(...rearPivot);g.lineTo(...back);
  if(!heavy){g.moveTo(...pivot(rear-wh.len*.27,side*B*.43));g.lineTo(...back);}
  const f=hub(front,side,steer),p0=pivot(front-wh.len*.35,side*B*.43),p1=pivot(front+wh.len*.32,side*B*.43);
  g.moveTo(...p0);g.lineTo(...f);g.lineTo(...p1);
  g.moveTo(...pivot(front-wh.len*.26,side*B*.20));g.lineTo(f[0]-wh.len*.13*Math.cos(steer),f[1]-wh.len*.13*Math.sin(steer));
 }
 g.strokeStyle='#151d22';g.lineWidth=heavy?3.4:2.8;g.stroke();g.strokeStyle='#69747a';g.lineWidth=heavy?1.6:1.25;g.stroke();g.restore();
}
function drawWheels(c,g=ctx){
 const wh=iaWheelGeometry(c),{len,w,rear,front,frontTrack,rearTrack,steer}=wh;
 iaDrawSuspension(g,c,wh);
 for(let x of [rear,front])for(let side of [-1,1]){
   g.save();const a=x===front?steer:0;g.translate(x,side*(x===front?frontTrack:rearTrack));g.rotate(a);
   g.beginPath();g.roundRect(-len/2,-w/2,len,w,2);g.fillStyle='#080d11';g.fill();g.strokeStyle='#3c4b54';g.lineWidth=.8;g.stroke();g.beginPath();g.roundRect(-len*.29,-w/2+2,len*.58,Math.max(2,w-4),1.6);g.fillStyle='#303c44';g.fill();
   for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*2.3,-w/2+1);g.lineTo(i*2.3,w/2-1);g.strokeStyle='#53616a88';g.lineWidth=.7;g.stroke();}
   g.restore();
 }
}
// A small transparent layer holds just the player's drawn vehicle (not its ground shadow).
// The same rendered pixels cut the night mask; no guessed ellipse, no second body render.
const iaPlayerLayer={canvas:document.createElement('canvas'),transform:null,w:0,h:0},iaMateLayer={canvas:document.createElement('canvas'),transform:null,w:0,h:0},iaStoryLayer={canvas:document.createElement('canvas'),transform:null,w:0,h:0};
function iaDrawCarBody(g,c){
  drawWheels(c,g);
  const sprite=getCarSprite(c);
  drawSprungCar(g,c,sprite,performance.now());if(!iaPanelModel(c.spec)&&c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3){const d=sprungGeometry(c);g.fillStyle='#fff8db';for(const y of [-d.B*.53,d.B*.53]){const p=d.project(-d.L+1,y,d.belt);g.fillRect(p[0]-1.5,p[1]-2,3,4);}}drawVehicleExtras(g,c);
  if(c.boosting){let L=c.spec.length/2;g.fillStyle='#72eaff';g.beginPath();g.moveTo(-L,-5);g.lineTo(-L-17-iaVfxRand()*12,0);g.lineTo(-L,5);g.fill();}
}

;

function iaPackParkingAmbulance(g){iaDrawParkedAmbulance(g);return true;}
