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
 const severity=dmgClamp(n/24,.12,1);
 c.marks||=[];c.damageVersion=(c.damageVersion||0)+1;
 let match=c.marks.find(m=>m.face===face&&Math.hypot(m.x-x,m.y-y)<13);
 if(match){
   match.severity=dmgClamp(match.severity+severity*.52,.1,1);
   match.x=(match.x*2+x)/3;match.y=(match.y*2+y)/3;match.hits=(match.hits||1)+1;
 }else{match={x,y,nx,ny,angle,face,severity,hits:1,seed:Math.floor(iaVfxRand()*0xffffffff)};c.marks.push(match);}
 match.paint=c.color;match.transfer=attacker?.color||match.transfer;
 match.w=22+match.severity*34;match.h=11+match.severity*25;
 match.dent=Math.max(0,(match.severity-.19)*8.7);
 damageTexture(match);
 if(c.marks.length>20){c.marks.sort((a,b)=>b.severity-a.severity);c.marks.length=20;}
}
function repairMarks(c,healed,oldHp){
 if(healed<=0)return; if(c.hp>=99.8)c.panels=freshPanels(); if(!c.marks?.length)return;
 c.damageVersion=(c.damageVersion||0)+1;
 if(c.hp>=99.8){c.marks=[];return;}
 const remain=dmgClamp((100-c.hp)/Math.max(1,100-oldHp),0,1);
 c.marks=c.marks.filter(m=>{m.severity*=Math.sqrt(remain);return m.severity>.17;});
 for(let m of c.marks){m.w=22+m.severity*34;m.h=11+m.severity*25;m.dent=Math.max(0,(m.severity-.19)*8.7);damageTexture(m);}
}
function dentPoint(px,py,marks){
 let x=px,y=py;
 for(let m of marks){if(m.dent<=.01)continue;let dist=Math.hypot(px-m.x,py-m.y),r=12+m.severity*16;if(dist>=r)continue;let f=Math.pow(1-dist/r,1.15)*m.dent;const wrinkle=.73+.27*Math.sin((px*1.31+py*.71+m.seed%17)*.77);x+=m.nx*f*wrinkle;y+=m.ny*f*wrinkle;}
 return [x,y];
}
function drawDamage(g,marks){
 if(!marks?.length)return;
 for(let m of marks){
   if(!m.texture)damageTexture(m);g.save();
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
model('neon','coupe','Dodge Neon','neon','focus',80,37,.85,.80,316,411,3.05,.82,.57,.59);
model('sedan','sedan','Ford Focus II','focus','focus',87,34,1,.99,298,395,2.85,.92,.60,.63);
model('laurel','sedan','Nissan Laurel C35','laurel','e30',93,39,1.12,1.07,305,400,2.78,.89,.53,.63);
model('caprice','sedan','Chevrolet Caprice ’87','caprice','tahoe',110,39,1.39,1.23,268,361,2.41,1.08,.55,.545);
model('wagon','wagon','Volvo 850','850','volvo',94,41,1.16,1.13,283,367,2.66,1.02,.58,.63);
model('stagea','wagon','Nissan Stagea','stagea','e30',99,42,1.22,1.12,302,391,2.65,.98,.53,.63);
model('squire','wagon','Ford Country Squire','squire','tahoe',116,43,1.44,1.34,257,345,2.37,1.10,.54,.64);
model('suv','suv','Chevrolet Tahoe ’90','tahoe','tahoe',100,48,1.48,1.36,257,333,2.43,1.5,.55,.61);
model('prado','suv','Land Cruiser Prado J90','prado','hilux',91,45,1.35,1.29,265,349,2.56,1.38,.56,.60);
model('discovery','suv','Land Rover Discovery','discovery','hilux',93,46,1.43,1.34,251,323,2.4,1.55,.54,.58);
model('pickup','pickup','Toyota Hilux','hilux','hilux',103,44,1.39,1.25,270,350,2.5,1.29,.56,.62);
model('f250','pickup','Ford F-250 ’85','f250','tahoe',122,48,1.76,1.46,245,340,2.18,1.50,.56,.65);
model('granada','pickup','Ford Granada Pickup','granada','e30',97,40,1.15,1.05,284,364,2.69,.96,.54,.62);
model('van','van','Ford Econoline E100','econoline','tahoe',103,47,1.45,1.32,249,330,2.34,1.57,.54,.62);
model('vanette','van','Nissan Vanette','vanette','hilux',83,39,1.17,1.03,251,325,2.79,1.49,.56,.60);
model('sprinter','van','Mercedes Sprinter T1N','sprinter','hilux',125,47,1.72,1.40,238,316,2.19,1.66,.55,.67);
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
function bodyContour(g,spec,marks){
 const layout=modelShapes[spec.shape],L=spec.length/2,B=spec.width/2,points=layout.outline.map(([x,y])=>[x*L,y*B]);g.beginPath();
 for(let i=0;i<points.length;i++){
  let [x,y]=points[i],[xx,yy]=points[(i+1)%points.length],n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/2.6));
  for(let j=0;j<n;j++){let t=j/n,[a,b]=dentPoint(x+(xx-x)*t,y+(yy-y)*t,marks||[]);if(i===0&&j===0)g.moveTo(a,b);else g.lineTo(a,b);}
 }
 g.closePath();
}
function paintVehicle(g,spec,color,hp=100,alive=true,flash=false,boosting=false,shadow=true,marks=[],bodyOnly=false){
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
 let tail='#f14337',tailGlow='#ff9b73',head='#fff5c8';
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
   for(let side of [-1,1])for(let step of [0,1]){let y=side*(B*.71-step*B*.31);ellipse(L-3.8,y,2.1,2.5,head,'#7d8b90',.55);ellipse(L-4.2,y-.35,.9,1.1,'#fffdf2');}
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
   // Old Hilux: simple rectangular lamps and a thin horizontal steel grille.
   r(L-6,-B*.85,5.4,B*1.7,.45,'#24363d','#73858a',.6);
   for(let y of [-B*.85,B*.46]){r(L-5.5,y,4.2,B*.39,.5,head,'#8b9697',.55);r(L-5.5,y,1.4,B*.39,.3,'#e5a957');}
   for(let y=-B*.38;y<B*.39;y+=2.1)l(L-5.1,y,L-1.3,y,'#a7b7ba',.7);
   r(L-1.7,-B*.91,2.6,B*1.82,.6,frontChrome);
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
 ['yaris','hatch','Toyota Yaris','yaris','focus',67,33,.76,.74,282,389,3.32,1.04,.61,.61,[-.95,.53],[-.80,.16],.39,.59],
 ['pacer','hatch','AMC Pacer','pacer','tahoe',87,44,1.17,.96,264,341,2.75,1.02,.55,.58,[-.90,.42],[-.68,.11],.31,.56],
 ['vaz','budget','ВАЗ 2105','vaz','e30',82,31,.91,.85,270,335,2.95,.94,.53,.62,[-.59,.40],[-.39,.13],.29,.85],
 ['gaz','budget','ГАЗ 24','gaz','volvo',101,38,1.32,1.16,257,320,2.48,1.08,.55,.61,[-.56,.34],[-.41,.12],.23,.80],
 ['moskvich','budget','Москвич 412','moskvich','e30',80,33,.96,.91,260,326,2.84,.98,.54,.61,[-.56,.35],[-.42,.12],.24,.76],
 ['firetruck','special','Пожарная машина','firetruck','tahoe',146,53,2.7,1.65,217,242,1.90,1.8,.49,.66,[-.52,.78],[.19,.52],.60,.91],
 ['ambulance','special','Скорая помощь','ambulance','hilux',115,45,1.65,1.27,247,293,2.25,1.6,.55,.64,[-.94,.64],[-.80,.36],.55,.84],
 ['schoolbus','special','Школьный автобус','schoolbus','tahoe',167,49,2.9,1.6,205,239,1.72,1.78,.51,.64,[-.95,.60],[-.89,.42],.55,.91]
];
for(const a of extraModels){const [key,cl,name,shape,engine,length,width,mass,armor,speed,accel,turn,height,bias,wb,cabin,roof,mirrors,corner]=a;model(key,cl,name,shape,engine,length,width,mass,armor,speed,accel,turn,height,bias,wb);VEHICLE_KEYS.push(key);modelShapes[shape]={outline:[[-1,-corner],[-.94,-.95],[-.70,-1],[.40,-1],[.78,-.94],[.97,-corner],[1,-corner*.82],[1,corner*.82],[.97,corner],[.78,.94],[.40,1],[-.70,1],[-.94,.95],[-1,corner]],cabin,roof,trunk:cabin[0]-.03,mirrors,belt:cl!=='hatch',style:cl==='hatch'?'round':'square'};}
function drawExtraDetails(g,spec,color){const L=spec.length/2,B=spec.width/2,k=spec.shape;function r(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}if(k==='p206'){for(let s of [-1,1]){r(-L+2,s>0?B*.61:-B*.82,5,B*.21,'#e55548');r(L-7,s>0?B*.49:-B*.74,5,B*.25,'#dbeaff');}}if(k==='yaris'){r(-L+3,-B*.62,6,B*1.24,'#1e3645');for(let s of [-1,1])r(-L+1,s>0?B*.71:-B*.91,8,B*.20,'#f2584b');}if(k==='pacer'){r(-L*.78,-B*.77,L*.30,B*1.54,'#3b5865');r(-L*.56,-B*.82,L*.06,B*1.64,'#adb5af');}if(['vaz','gaz','moskvich'].includes(k)){r(L-3,-B*.76,3,B*1.52,'#b8bdba');r(-L+1,-B*.77,2,B*1.54,'#babbb2');for(let s of [-1,1])r(L-6,s>0?B*.43:-B*.74,4,B*.31,k==='vaz'?'#e4e8da':'#eae6c6');if(k==='gaz')r(L*.50,-B*.06,L*.42,B*.12,'#c2c6bc');}
 if(k==='firetruck'){r(-L*.91,-B*.84,L*1.2,B*1.68,'#9e242b');for(let i=0;i<4;i++){r(-L*.86+i*L*.26,-B*.77,L*.22,B*.42,'#88949b');r(-L*.86+i*L*.26,B*.35,L*.22,B*.42,'#88949b');}r(-L*.88,-5,L*1.14,10,'#28333a');for(let i=0;i<11;i++)r(-L*.85+i*L*.095,-7,2,14,'#c6ced0');r(L*.35,-B*.81,6,B*1.62,'#50c1ff');}
 if(k==='ambulance'){r(-L*.83,-B*.79,L*1.13,B*1.58,'#e0e6dc');r(-L*.54,-4,25,8,'#c33c3d');r(-L*.54+8,-12,8,24,'#c33c3d');r(L*.25,-B*.84,5,B*1.68,'#397cdd');for(let s of [-1,1])r(-L*.88,s>0?B*.79:-B*.92,L*1.22,B*.13,'#d64d45');}
 if(k==='schoolbus'){r(-L*.89,-B*.65,L*1.25,B*1.3,'#d5a53a');for(let i=0;i<7;i++){for(let s of [-1,1])r(-L*.88+i*L*.18,s>0?B*.66:-B*.88,L*.14,B*.22,'#2a4956');}for(let s of [-1,1])r(-L*.9,s>0?B*.90:-B*.96,L*1.4,2,'#1b2225');}
}
function dropCrate(c){let L=c.spec.length/2;looseParts.push({x:c.x-Math.cos(c.a)*(L+12),y:c.y-Math.sin(c.a)*(L+12),a:c.a,vx:c.vx*.4-Math.cos(c.a)*35,vy:c.vy*.4-Math.sin(c.a)*35,spin:1.5,w:19,h:17,color:'#9b7044',kind:'crate'});}
function tickVehicleExtras(c,dt){if(c.spec.bodyClass==='pickup'&&c.hp<=25&&!c.barDetached&&iaGameRand()<dt*.25){c.barDetached=true;let x=-c.spec.length*.13;looseParts.push({x:c.x+Math.cos(c.a)*x,y:c.y+Math.sin(c.a)*x,a:c.a,vx:c.vx*.4,vy:c.vy*.4,spin:3,w:8,h:c.spec.width*.85,color:'#252b30',kind:'bar'});}for(let p of looseParts){if(p.kind==='crate'&&c.alive&&Math.hypot(c.vx,c.vy)>65&&Math.hypot(c.x-p.x,c.y-p.y)<c.spec.length*.41){p.broken=true;spark(p.x,p.y,14,'#ae8050',80);}}looseParts=looseParts.filter(p=>!p.broken);}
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
  trunk:'M466 151 Q482 153 488 163 Q496 193 488 226 Q482 237 466 240 Q473 194 466 151 Z',mirror:[283,135,11,9],door:[351,408],style:'round',roofHeight:26,beltHeight:14},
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
 if(!bodyOnly)for(let x of [-L*spec.wheelbase,L*spec.wheelbase])for(let s of [-1,1]){g.beginPath();g.roundRect(x-7.7,s<0?-B+1:B-6.5,15.4,5.6,1.5);g.fillStyle='#11161a';g.fill();}
 g.save();if(marks.length){bodyContour(g,spec,marks);g.clip();}g.transform(sx,0,0,sy,-cx*sx,-cy*sy);
 const body=gradient(0,y0,0,y1,[[0,tint(paint,'black',.36)],[.06,bright],[.17,paint],[.37,tint(paint,'white',.14)],[.72,paint],[.94,dark],[1,tint(paint,'black',.57)]]);
 g.beginPath();b.outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=flash?'#fff':body;g.fill();g.strokeStyle='#0d1419';g.lineWidth=3;g.stroke();
 g.save();g.clip();
 const panels=gradient(x0,y0,x1,y1,[[0,tint(paint,'white',.36)],[.36,paint],[.70,tint(paint,'white',.10)],[1,dark]]);
 path(b.hood,panels,'#1c2d34b5',1.65);if(b.trunk)path(b.trunk,panels,'#17262d9a',1.5);
 // Long stamping creases follow the specific hood, never generalized roof rectangles.
 if(spec.shape==='e30'){ln(183,188,239,179,'#d4ebee65',1.5);ln(183,225,239,235,'#142b3478',1.3);ln(181,207,244,207,'#4054584d',1.1);}
 if(spec.shape==='focus'){path('M199 171 Q226 155 250 157',null,'#e5f4f3aa',1.6);path('M199 220 Q226 236 250 233',null,'#142b3477',1.6);}
 if(spec.shape==='caprice'){ln(15,198,108,205,'#d1e8e987',1.5);ln(15,281,108,272,'#1629318f',1.5);ln(15,239,104,239,'#192e355c',1.2);ln(280,188,345,188,'#d9e4e285',1.3);}
 if(spec.shape==='squire'){ln(362,139,493,139,'#9ba8a956',1.7);ln(358,82,490,70,'#d8e3df61',1.5);ln(358,198,490,211,'#101d2399',1.5);}
 const glass=gradient(x0,y0,x1,y1,[[0,'#9eb8c3'],[.18,'#344f5f'],[.38,'#10222d'],[.69,'#152b39'],[1,'#728c97']]);
 const frontglass=gradient(0,y0,0,y1,[[0,'#7896a6'],[.22,'#1b3445'],[.55,'#10232f'],[.82,'#233b4a'],[1,'#8baab7']]);
 path(b.cabin,'#0d1b23','#14222b',2.4);path(b.sideUpper,glass,'#8099a399',1.2);path(b.sideLower,glass,'#718d9b83',1.2);path(b.front,frontglass,'#0a151c',2);path(b.rear,glass,'#0c161c',2);
 const roof=gradient(0,y0,0,y1,[[0,tint(paint,'white',.42)],[.29,tint(paint,'white',.20)],[.54,paint],[.8,tint(paint,'black',.12)],[1,dark]]);
 path(b.roof,roof,'#0f222b',1.8);path(b.roof,null,'#e4f6ff54',.6);
 // Window pillars and side shutlines, as located on the reference.

 if(spec.shape==='squire'){for(let y of [101,128,155,182]){ln(54,y,218,y+1,'#19272b',2.8);ln(54,y-.8,218,y+.2,'#e6edebcf',1.65);}ln(229,78,229,209,'#44565c7a',3.5);}
 // Narrow bumpers, headlight lens assemblies and rear light shapes specific to the view.
 if(spec.shape==='e30'){
  box(176,170,7,73,1.5,'#333b3f','#c9d1d0',1.2);for(let y of [183,197,217,231]){ell(178.8,y,3.4,4.8,'#fff4d3','#879b9d');ell(178.3,y-1,1.5,2.7,'#fffdf1');}box(176,202,5,11,1,'#1b2428','#aab7bb',1);ln(181,171,181,243,'#131b21',1.7);for(let y of [170,232])box(422,y,6,17,1,'#b73430','#6c312e');box(427,168,2,78,1,'#b6c2c5'); 
 }else if(spec.shape==='focus'){
  path('M192 159 Q201 147 224 141 L242 139 Q225 154 199 171 Z','#fff5dc','#9caba8',1.4);path('M192 231 Q201 243 224 249 L242 251 Q225 236 199 219 Z','#fff5dc','#9caba8',1.4);path('M190 178 Q187 194 190 213 L196 207 L196 184 Z','#263035','#7c8e94',1.2);path('M488 149 Q496 156 496 171 L490 167 L479 145 Z','#dc4039','#652d2e',1.2);path('M488 242 Q496 235 496 220 L490 224 L479 246 Z','#dc4039','#652d2e',1.2);
 }else if(spec.shape==='caprice'){
  box(3,179,8,121,1.5,'#b5bdbe','#27343a',1.6);for(let y of [194,207,272,285])box(7,y-5,8,11,1,'#fff5d1','#697a7f');box(7,217,7,45,1,'#263438','#bfc9ca');for(let y=222;y<262;y+=5)ln(8,y,13,y,'#aeb9b9',1.1);for(let y of [181,264])box(348,y,8,33,1,'#cd3c33','#70312d',1.2);box(355,181,3,117,1,'#bec8c9');
 }else{box(493,62,8,157,2,'#88969a','#19262b');for(let y of [78,99,178,199])box(490,y,9,16,1,'#fff3d0','#6d8385');box(492,114,7,50,1,'#1a292f','#929da0');for(let y of [67,190])box(19,y,7,25,1,'#e3493c','#7d3331');box(16,62,7,157,1.5,'#aebbbc','#253238');}
 g.restore();g.restore();g.save();g.transform(sx,0,0,sy,-cx*sx,-cy*sy);
 // Door mirrors outside trace; body-coloured housing with thin reflected glass.
 let [mx,my,mw,mh]=b.mirror;for(let side of [-1,1]){let y=side<0?my-mh:2*cy-my;box(mx-mw/2,y,mw,mh+3,2.5,paint,'#16252d');ln(mx-mw*.3,y+2,mx+mw*.32,y+2,'#bbd1da',1.1);}
 g.restore();
 g.save();bodyContour(g,spec,marks);g.clip();drawDamage(g,marks);drawGlassCracks(g,spec,marks);if(!alive){g.fillStyle='#161e2440';g.fillRect(-L,-B,spec.length,spec.width);}g.restore();if(marks.length){bodyContour(g,spec,marks);g.lineWidth=.65;g.strokeStyle='#1a252a';g.stroke();}
}

;

// engine-bays.js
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

;

// door-layouts.js
'use strict';
// Model-specific openings. Coordinates are fractions of overall car length from
// its centre (front +0.5, rear -0.5). Never use the full cabin/glass span as a door.
// p = forward hinge edge, q = rear edge. The cargo sliding door has no hinge.
const doorLayouts={
 e30:[[.184,-.045]],'180sx':[[.105,-.125]],neon:[[.186,-.052]],
 focus:[[.245,.027],[.021,-.184]],laurel:[[.125,-.055],[-.060,-.224]],caprice:[[.168,-.006],[-.012,-.188]],
 '850':[[.130,-.052],[-.060,-.234]],stagea:[[.118,-.055],[-.062,-.238]],squire:[[.147,-.031],[-.037,-.205]],
 tahoe:[[.116,-.040],[-.047,-.212]],prado:[[.139,-.040],[-.046,-.224]],discovery:[[.113,-.053],[-.059,-.223]],
 hilux:[[.203,-.033]],f250:[[.177,-.027]],granada:[[.124,-.052]],
 econoline:[[.250,.065],[.049,-.064,'cargo','right'],[-.069,-.190,'rearhinge','right']],
 vanette:[[.423,.235],[.218,-.034,'slide','right']],
 sprinter:[[.246,.077],[.049,-.157,'slide','right']],
 p206:[[.233,.031,.0],[.025,-.184]],yaris:[[.260,.055],[.049,-.162]],pacer:[[.212,-.078]],
 vaz:[[.160,-.015],[-.022,-.188]],gaz:[[.148,-.026],[-.032,-.185]],moskvich:[[.145,-.032],[-.038,-.193]],
 firetruck:[[.345,.153]],ambulance:[[.267,.097],[.073,-.114,'slide','right']],schoolbus:[[.370,.226,'fold','right'],[-.365,-.458,'cargo','left']]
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
 if(c.doorHits&&!c.remote)return c.doorHits[d.id]||0;
 // Old online clients transmit only side-panel counters.
 const count=c.panels?.[side===-1?'left':'right']||0;return d.index===0?count:count>=3?count-1:0;
}
function drawModelDoors(g,c,now){
 const B=c.spec.width/2,L=c.spec.length,paint=c.alive?c.color:tint(c.color,'black',.55),motion=Math.hypot(c.vx,c.vy),flutter=Math.sin(now*.009+c.id*1.9)*(.075+Math.min(.12,motion/600));
 for(let side of [-1,1])for(let d of doorsFor(c.spec,side)){
   const x=d.front*L,tail=d.rear*L,len=x-tail,sy=side*B*.94,level=doorLevel(c,d,side),inner=side*B*.76;
   // In closed state the seam delineates the exact same opening used by the moving panel.
   g.strokeStyle='#131d246f';g.lineWidth=.62;g.beginPath();g.moveTo(x,inner);g.lineTo(x,sy);g.lineTo(tail,sy);g.lineTo(tail,inner);g.stroke();
   if(d.type==='slide'){g.strokeStyle='#202c318a';g.beginPath();g.moveTo(tail,side*B*.88);g.lineTo(Math.max(-L*.455,tail-len*.8),side*B*.88);g.stroke();}
   const boarding=c.iaBoardDoor?.id===d.id?c.iaBoardDoor.amount:0;if(level<2&&!boarding)continue;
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
   const angle=boarding?boarding*1.1:clamp(.42+(level-2)*.13+flutter,.25,1.16);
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

// panels.js
'use strict';
let looseParts=[];
function freshPanels(){return {hood:0,rear:0,left:0,right:0};}
function detachable(c,kind){
 const L=c.spec.length/2,B=c.spec.width/2,front=kind==='hood',x=(front?1:-1)*L*.83,fx=Math.cos(c.a),fy=Math.sin(c.a);
 looseParts.push({x:c.x+fx*x,y:c.y+fy*x,a:c.a,vx:c.vx*.32+fx*(front?28:-32),vy:c.vy*.32+fy*(front?28:-32),spin:(iaVfxRand()-.5)*5,w:front?L*.55:c.spec.bodyClass==='pickup'?5:L*.36,h:B*1.48,color:c.color});
 if(looseParts.length>48)looseParts.shift();
}
function panelImpact(c,n,point){
 if(n<2.1)return;
 const face=impactFace(c,point),p=c.panels||(c.panels=freshPanels()),key=face==='front'?'hood':face==='rear'?'rear':face;
 let old=p[key]||0;p[key]=Math.min(6,old+1);registerDoorImpact(c,point,face);
 if(key==='hood'&&old<5&&p[key]>=5)detachable(c,key);
 if(key==='rear'&&old<2&&p[key]>=2&&c.equipment?.trunkFrame&&typeof svTrunkImpact==='function')svTrunkImpact(c);if(key==='rear'&&old<3&&p[key]>=3)detachable(c,key);if(key==='rear'&&old<2&&p[key]>=2&&c.spec.shape==='econoline')dropCrate(c);
}
function moveParts(dt){for(let p of looseParts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.spin*dt;p.vx*=Math.exp(-4*dt);p.vy*=Math.exp(-4*dt);p.spin*=Math.exp(-3*dt);p.x=clamp(p.x,M+7,W-M-7);p.y=clamp(p.y,M+7,H-M-7);}}
function panelPoly(g,points,fill,stroke='#111b21',width=.8){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
function bentPanel(g,w,h,color){let grad=g.createLinearGradient(0,-h/2,0,h/2);grad.addColorStop(0,tint(color,'white',.25));grad.addColorStop(.44,color);grad.addColorStop(1,tint(color,'black',.45));panelPoly(g,[[-w/2,-h/2+1],[-w*.1,-h/2-1],[w/2,-h/2+3],[w/2-1,h/2],[-w*.16,h/2-2],[-w/2,h/2+1]],grad);g.strokeStyle='#111b2180';g.lineWidth=.9;g.beginPath();g.moveTo(-w*.25,-h/2);g.lineTo(w*.03,0);g.lineTo(-w*.2,h/2);g.stroke();}
function drawParts(g){for(let p of looseParts){g.save();g.translate(p.x,p.y);g.rotate(p.a);g.translate(1.2,1.5);g.fillStyle='#0007';g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.translate(-1.2,-1.5);if(p.kind==='crate'){g.fillStyle='#9b7044';g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.strokeStyle='#4a3525';g.strokeRect(-p.w/2,-p.h/2,p.w,p.h);g.fillStyle='#dbc391';g.fillRect(-2,-p.h/2,4,p.h);}else if(p.kind==='bar'){g.strokeStyle='#14191e';g.lineWidth=4;g.strokeRect(-p.w/2,-p.h/2,p.w,p.h);}else bentPanel(g,p.w,p.h,p.color);g.restore();}}
function drawArticulatedPanels(g,c,now){
 const p=c.panels;if(!p)return;
 const L=c.spec.length/2,B=c.spec.width/2,m=modelShapes[c.spec.shape],body=c.spec.bodyClass,[lo,hi]=m.cabin.map(v=>v*L),v=Math.hypot(c.vx,c.vy),flutter=Math.sin(now*.009+c.id*1.9)*(.12+Math.min(.22,v/500));
 const col=c.alive?c.color:tint(c.color,'black',.55);
 if(p.hood>=3){
   const x=Math.min(hi+2,L-7),end=L-3.8,hw=B*.77,span=end-x;
   drawEngineBay(g,c,x,end,hw);
   if(p.hood<5){let frac=.34+flutter*.5;g.save();g.translate(x+span*frac*.5,0);bentPanel(g,span*frac,hw*2,col);g.restore();}
 }
 if(p.rear>=2){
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
 drawModelDoors(g,c,now);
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
  if(!c.lightsOff){for(const lamp of lamps){g.globalAlpha=.92;g.drawImage(lamp.yellow?sv25YellowBeam:groundLightBeam,lamp.x-8,lamp.y-lamp.width*.5,lamp.reach+8,lamp.width);}}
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
 function heightAt(x){if(x<lo||x>hi)return belt;if(x<rlo)return belt+(roof-belt)*(x-lo)/Math.max(.3,rlo-lo);if(x>rhi)return belt+(roof-belt)*(hi-x)/Math.max(.3,hi-rhi);return roof;}
 function project(x,y,z){z-=lift;return [x*cp-z*sp,y*cr-(x*sp+z*cp)*sr];}
 return {s,m,L,B,belt,roof,lo,hi,rlo,rhi,rocker,widthAt,heightAt,project,roll,pitch,cr,sr,cp,sp,lift};
}
const iaBlueprintRoofWidth={e30:.612,focus:.602,caprice:.725,squire:.739};
function drawSprungCar(g,c,sprite,now){
 const d=sprungGeometry(c),{L,B,belt,roof,lo,hi,rlo,rhi,rocker,widthAt,heightAt,project,roll,pitch,cp,sp,cr,sr,lift}=d,s=c.spec,m=d.m;
 const col=c.alive?c.color:'#54575b',dark=tint(col,'black',.52),mid=tint(col,'black',.25),light=tint(col,'white',.25);
 function polygon(points,fill,stroke,sw=.55){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}}
 function stroke(points,color,width=.65){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();}
 const tilt=Math.abs(roll)+Math.abs(pitch);
 // Real faces on the side exposed by suspension roll. Body panels go from
 // rockers to beltline; the cabin above has pillars and glass, not a colour smear.
 function sideFace(side){
  const axles=[-L*s.wheelbase,L*s.wheelbase],radius=s.bodyClass==='suv'?10.3:s.bodyClass==='pickup'?9.4:s.bodyClass==='van'?9.3:8.25;
  const lower=x=>{let z=rocker;for(let w of axles){let dx=x-w;if(Math.abs(dx)<radius+1.1)z=Math.max(z,Math.min(belt-1.7,5.5+Math.sqrt((radius+1.1)**2-dx*dx)));}return z;};
  const py=(x,z)=>project(x,side*(widthAt(x)-(z<rocker+1?1.1:.18)),z);
  const stations=[-L,-L*.98,-L*.9,lo,rlo,rhi,hi,L*.9,L*.98,L,...axles.flatMap(x=>[x-radius-1.1,x-radius*.87,x-radius*.55,x,x+radius*.55,x+radius*.87,x+radius+1.1])].filter(x=>x>=-L&&x<=L).sort((a,b)=>a-b);
  // The actual four wheels are rendered once on the unsprung chassis in drawWheels.
  const top=stations.map(x=>py(x,belt)),bottom=[...stations].reverse().map(x=>py(x,lower(x)));
  const grad=g.createLinearGradient(...project(0,side*B,rocker),...project(0,side*B,belt));
  grad.addColorStop(0,dark);grad.addColorStop(.40,mid);grad.addColorStop(.80,col);grad.addColorStop(1,light);
  polygon([...top,...bottom],grad,'#111c22',.55);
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
  const x=front?L:-L,w=widthAt(x),z0=rocker+.3,inner=x-(front?1:-1)*2.2;
  polygon([project(inner,-w*.94,z0),project(inner,w*.94,z0),project(x,w,belt),project(x,-w,belt)],mid,'#101b21',.45);
 }
 if(tilt>.014){if(pitch>0.012)endFace(true);else if(pitch<-.012)endFace(false);if(Math.abs(roll)>.009)sideFace(roll>0?1:-1);}
 // Map the existing top artwork onto a raised roof, sloping windscreens and
 // sloping side glass. A far-side pane whose normal points away is culled.
 // No second windows are drawn on top of the texture.
 const left=-sprite.w/2,right=sprite.w/2,half=sprite.h/2,scaleX=sprite.image.width/sprite.w,scaleY=sprite.image.height/sprite.h;
 const bpRoof=iaBlueprintRoofWidth,rb=B*(bpRoof[s.shape]??(s.bodyClass==='van'?.86:s.bodyClass==='suv'||s.bodyClass==='wagon'?.73:m.style==='round'?.68:.63));
 const gb=Math.min(B*.98,Math.max(rb+1.5,B*(bpRoof[s.shape]!==undefined?.91:.82)));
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
 if(tilt<.009){g.save();g.fillStyle=col;if(typeof Path2D==='function')g.fill(iaCarShadowPath(c));else{bodyContour(g,s,c.marks);g.fill();}g.restore();g.drawImage(sprite.image,left,-half,sprite.w,sprite.h);}
 else {
  patch(left,lo,-half,half,belt,belt,belt,belt);patch(hi,right,-half,half,belt,belt,belt,belt);
  patch(lo,hi,-half,-gb,belt,belt,belt,belt);patch(lo,hi,gb,half,belt,belt,belt,belt);
  const knots=[lo,rlo,rhi,hi];
  for(let i=0;i<3;i++){
   const a=knots[i],b=knots[i+1],za=heightAt(a),zb=heightAt(b);
   patch(a,b,-gb,-rb,belt,belt,zb,za);
   patch(a,b,rb,gb,za,zb,belt,belt);
   patch(a,b,-rb,rb,za,zb,zb,za);
  }
 }
 // Detached panels are attached to the belt/bonnet plane so their position
 // follows the same projection as the engine bay, not the tyre contact plane.
 g.save();g.transform(cp,-sp*sr,0,cr,-sp*(belt-lift),-cp*sr*(belt-lift));drawArticulatedPanels(g,c,now);
 if(c.flash>0){g.save();bodyContour(g,c.spec,c.marks);g.fillStyle='rgba(231,247,255,'+(c.flash*.95)+')';g.fill();g.restore();}g.restore();
 if(c.sv32Chupa){const fill=(a,b)=>{g.beginPath();for(const [i,x,y] of [[0,a,-B*.74],[1,b,-B*.74],[2,b,B*.74],[3,a,B*.74]]){const p=project(x,y,heightAt(x));i?g.lineTo(...p):g.moveTo(...p);}g.closePath();g.fillStyle='#a30d23b8';g.fill();g.strokeStyle='#f44d5459';g.stroke();};fill(rhi,hi);fill(lo,rlo);}
 if(c.faction&&typeof svFactionBody==='function')svFactionBody(g,c,d);
 if(typeof v33PickupBar==="function")v33PickupBar(g,c,d);if(typeof v33BodyFinish==="function")v33BodyFinish(g,c,d);iaDrawWipers(g,c,d,rb);if(c.equipment&&typeof drawSurvivalEquipment==='function')drawSurvivalEquipment(g,c,d);
 drawVehicleLamps(g,c,now,d);
}
function lampGlow(g,x,y,r,color,core){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,core);grad.addColorStop(.25,color);grad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);}
function drawVehicleLamps(g,c,now,d=sprungGeometry(c)){
 const {L,B,belt,project}=d,brake=c.brakeLights||0,hazard=!c.alive&&Math.floor(now/450)%2===0;
 if(c.alive){
  if(!c.lightsOff)for(let sy of [-B*.62,B*.62]){const p=project(L-1.6,sy,belt);lampGlow(g,...p,4.8,c.sv32Chupa?'rgba(255,28,25,.55)':'rgba(225,245,255,.38)',c.sv32Chupa?'#ff2727':'rgba(249,253,255,.92)');g.fillStyle=c.sv32Chupa?'#ff2828':'#f2fbff';g.fillRect(p[0]-1,p[1]-1.4,2,2.8);}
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
 const key=[c.spec.shape,c.spec.length,c.spec.width,c.color,c.alive,c.damageVersion,c.barDetached].join('|');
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
 paintVehicle(g,c.spec,c.color,c.hp,c.alive,false,false,false,c.marks,true);
 const sp=c.sprite={key,image,w:image.width/scale,h:image.height/scale,checked:performance.now(),lost:false};
 image.addEventListener?.('contextlost',()=>{sp.lost=true;});image.addEventListener?.('contextrestored',()=>{sp.lost=true;});
 if(c===player&&typeof createImageBitmap==='function')createImageBitmap(image).then(b=>{if(c.sprite===sp&&!sp.lost)sp.bitmap=b;else b.close();}).catch(()=>{});
 return sp;
}
function iaWheelGeometry(c){
 const B=c.spec.width/2,L=c.spec.length/2,suv=c.spec.bodyClass==='suv',truck=c.spec.bodyClass==='pickup'&&c.spec.shape!=='granada',van=c.spec.bodyClass==='van',focus=c.spec.shape==='focus';
 let len=suv?21:truck?19:van?18:focus?17:16,w=suv?9:truck||van?8:7;
 const big=!!(c.sv32Bigfoot||c.equipment?.wheels?.id==='bigfootWheels');
 if(big){len*=1.6;w*=1.8;}
 return {B,L,len,w,big,rear:-L*c.spec.wheelbase,front:L*c.spec.wheelbase,track:B-w*.52+(big?w*.6:0)};
}
// Visible unsprung suspension connects the exact wheel centres to the sprung
// chassis pivots. It is cosmetic: the tyre positions and simulation stay unchanged.
function iaDrawSuspension(g,c,wh){
 const {B,w,big,rear,front,track}=wh,steer=c.steerAngle||0;
 if(!big&&Math.abs(c.roll||0)+Math.abs(c.pitch||0)<.025&&Math.abs(steer)<.04&&!c.marks?.length)return;
 const d=sprungGeometry(c),heavy=['pickup','suv','van','special'].includes(c.spec.bodyClass),pivot=(x,y)=>d.project(x,y,d.rocker+1.8),hub=(x,side,a=0)=>[x+Math.sin(a)*side*w*.28,side*(track-Math.cos(a)*w*.28)];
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
 const wh=iaWheelGeometry(c),{len,w,rear,front,track}=wh;
 iaDrawSuspension(g,c,wh);
 for(let x of [rear,front])for(let side of [-1,1]){
   g.save();const a=x===front?c.steerAngle||0:0;g.translate(x,side*track);g.rotate(a);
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
  drawSprungCar(g,c,sprite,performance.now());if(c.alive&&c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a)<-3){const d=sprungGeometry(c);g.fillStyle='#fff8db';for(const y of [-d.B*.53,d.B*.53]){const p=d.project(-d.L+1,y,d.belt);g.fillRect(p[0]-1.5,p[1]-2,3,4);}}drawVehicleExtras(g,c);
  if(c.boosting){let L=c.spec.length/2;g.fillStyle='#72eaff';g.beginPath();g.moveTo(-L,-5);g.lineTo(-L-17-iaVfxRand()*12,0);g.lineTo(-L,5);g.fill();}
}

;

function iaAxleX(s,front){return s.length*.5*(front?1:-1)*s.wheelbase;}
function iaHeadLampPoint(c,d,side){return d.project(d.L-1.6,side*d.B*.62,d.belt);}
function iaHeadLampYaw(c,side){return 0;}
function iaPackParkingAmbulance(g){return false;}
