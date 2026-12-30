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
const IA_DIMENSIONS={coupe:[4.33,1.65,2.57],'180sx':[4.52,1.69,2.48],neon:[4.36,1.71,2.64],sedan:[4.48,1.84,2.64],laurel:[4.76,1.73,2.72],caprice:[5.39,1.91,2.95],wagon:[4.71,1.76,2.66],stagea:[4.80,1.76,2.72],squire:[5.57,2.00,2.95],suv:[5.05,1.95,2.98],prado:[4.69,1.82,2.68],discovery:[4.57,1.80,2.54],pickup:[4.73,1.69,2.85],f250:[5.63,2.02,3.38],granada:[4.965,1.69,2.95],van:[4.85,2.01,3.15],vanette:[4.10,1.60,2.08],sprinter:[5.91,1.93,3.55],'206':[3.84,1.65,2.44],yaris:[3.64,1.66,2.37],pacer:[4.36,1.96,2.54],vaz:[4.13,1.62,2.42],gaz:[4.74,1.80,2.80],moskvich:[4.12,1.55,2.40],firetruck:[8.2,2.50,4.8],ambulance:[5.9,2.05,3.55],schoolbus:[10.5,2.50,6.0]};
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
model('f250','pickup','Ford F-250 ’92','f250','tahoe',122,48,1.76,1.46,245,340,2.18,1.50,.56,.65);
model('granada','pickup','Nissan Hardbody D21 King Cab','d21','focus',99,34,1.46,1.22,262,351,2.54,1.32,.55,.594);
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
