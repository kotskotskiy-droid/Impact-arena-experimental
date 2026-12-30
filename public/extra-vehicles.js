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
function iaDetachPickupBar(c){if(c.barDetached||c.spec.shape==='d21'||c.spec.bodyClass!=='pickup')return;c.barDetached=true;let x=-c.spec.length*.13;looseParts.push({x:c.x+Math.cos(c.a)*x,y:c.y+Math.sin(c.a)*x,a:c.a,vx:c.vx*.4,vy:c.vy*.4,spin:3,w:8,h:c.spec.width*.85,color:'#252b30',kind:'bar'});}
function tickVehicleExtras(c,dt){if(c.spec.bodyClass==='pickup'&&!(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))&&c.hp<=25&&!c.barDetached&&iaGameRand()<dt*.25)iaDetachPickupBar(c);for(let p of looseParts){if(p.kind==='crate'&&c.alive&&Math.hypot(c.vx,c.vy)>65&&Math.hypot(c.x-p.x,c.y-p.y)<c.spec.length*.41){p.broken=true;spark(p.x,p.y,14,'#ae8050',80);}}looseParts=looseParts.filter(p=>!p.broken);}
function drawVehicleExtras(g,c){const L=c.spec.length/2,B=c.spec.width/2;
 if(c.armorUntil>clock){const style={coupe:.78,sedan:.85,wagon:.93,suv:1,pickup:1.06,van:.99,hatch:.74,budget:.84,special:1.05}[c.spec.bodyClass]||.9;g.save();g.strokeStyle='#090e12';g.lineWidth=c.spec.bodyClass==='special'?6:4;g.beginPath();g.moveTo(L-7,-B*style);g.lineTo(L+8,-B*style);g.lineTo(L+12,-B*.5);g.lineTo(L+12,B*.5);g.lineTo(L+8,B*style);g.lineTo(L-7,B*style);g.stroke();g.strokeStyle='#4b5359';g.lineWidth=1.2;g.beginPath();g.moveTo(L+8,-B*style);g.lineTo(L+8,B*style);g.stroke();g.restore();}}
