'use strict';
// Original painted game-item sprites. Local axes: positive X faces forward.
const survIcons=new Map();
function svArt(g,id){
 const d=SURV_ITEMS[id];if(!d)return;
 const poly=(p,fill,stroke='#18252a',w=.8)=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=w;g.stroke();};
 const box=(x,y,w,h,fill,stroke='#18252a')=>{g.fillStyle=fill;g.fillRect(x,y,w,h);g.strokeStyle=stroke;g.lineWidth=.65;g.strokeRect(x,y,w,h);};
 const line=(p,color,width=1)=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();};
 const dot=(x,y,r,color)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();};
 const metal=(a,b,c='#39454d')=>{const v=g.createLinearGradient(0,a,0,b);v.addColorStop(0,'#c5d2d4');v.addColorStop(.26,'#829497');v.addColorStop(.55,c);v.addColorStop(.82,'#57666e');v.addColorStop(1,'#242e34');return v;};
 const bolt=(x,y)=>{dot(x,y,1.25,'#19262b');dot(x-.3,y-.3,.65,'#d2d8d5');};
 const tube=(x1,y1,x2,y2,w,chrome=false)=>{line([[x1,y1],[x2,y2]],'#1e272c',w+1.3);line([[x1,y1],[x2,y2]],chrome?'#9eafb6':'#58666c',w);line([[x1,y1-.6],[x2,y2-.6]],chrome?'#edf3f3':'#9fa9a9',Math.max(.55,w*.23));};
 if(d.rackSlots){box(-19,-12,38,24,'#30383a');for(const x of [-14,-7,0,7,14])box(x-1,-11,2,22,'#808c8b');g.strokeStyle='#a3aaa4';g.lineWidth=1.5;g.strokeRect(-19,-12,38,24);}
 else if(id==='searchlight'){box(-10,-7,19,14,'#353e43');box(4,-6,7,12,'#849ba8');box(8,-5,3,10,'#f4f1d5');bolt(-6,0);}
 else if(d.fang){tube(-8,-21,4,-21,4);tube(4,-21,4,21,5,true);tube(4,21,-8,21,4);for(const y of [-16,-6,6,16])poly([[3,y-3],[17,y],[3,y+3]],'#c5c6bb','#482a28',1.1);}else if(id==='exEx'){tube(-29,0,-15,0,6,true);box(-17,-13,35,26,metal(-13,13));box(-15,-11,4,22,'#d5dadd');box(13,-11,4,22,'#c4d5da');tube(17,0,30,0,13,true);dot(30,0,5,'#1a2227');}else if(d.slots.includes('exhaust')){tube(-25,0,-13,0,5,true);box(-13,-9,29,18,metal(-9,9));tube(16,0,28,0,6,true);for(let x=-10;x<14;x+=5)line([[x,-8],[x,8]],'#b9c5c3',.7);if(id==='exHole')for(const x of [-7,7])dot(x,0,3,'#15181a');}else if(d.slots.includes('headlights')){for(const x of [-13,13]){box(x-10,-8,20,16,metal(-8,8));dot(x,0,7,'#dbe7e8');dot(x,0,4,id==='darkEyes'?'#ff263e':id==='beamPoint'?'#fff8cc':'#91bacb');for(let y=-5;y<=5;y+=3)line([[x-6,y],[x+6,y]],'#b8d7e0',.7);}}else if(id==='bigfootWheels'){for(const x of [-12,12]){box(x-10,-22,20,44,'#151d21');for(let y=-19;y<20;y+=7)line([[x-8,y],[x+8,y+4]],'#6d7774',2);}}else if(id==='flareGun'){box(-8,-6,26,12,metal(-6,6,'#b65b36'));box(-6,5,7,10,'#654c34');tube(16,0,26,0,5,true);}else if(id==='flareAmmo'){for(const y of [-6,6]){box(-14,y-3,28,6,'#bd5b39');box(-14,y-3,5,6,'#d6c491');}}else if(id==='syncFire'){box(-13,-12,26,24,metal(-12,12));for(const y of [-8,8]){tube(-10,y,12,y,3,true);dot(0,y,2,'#7fddce');}line([[-6,-8],[5,0],[-6,8]],'#c9dedd',2);}else if(id==='tankTurret'){box(-18,-13,36,26,metal(-13,13,'#78805a'));dot(0,0,10,'#65714b');tube(6,0,32,0,6);box(26,-4,8,8,'#333c32');}else if(id==='lightbar'||id==='fogBar'||id==='owlBar'){box(-5,-23,10,46,metal(-23,23));for(let y=-19;y<=19;y+=8){box(-3,y-3,6,6,id==='owlBar'?'#ffbd62':id==='fogBar'?'#ffe47a':'#e2f4fa');line([[2,y-2],[2,y+2]],'#fff',1.3);}bolt(-3,-21);bolt(-3,21);}
 else if(d.cat==='weapon'||d.cat==='super'){
  box(-13,-5,24,10,metal(-5,5));for(const x of [-10,7])for(const y of [-3,3])bolt(x,y);
  if(id==='rocket'){box(-9,-10,19,20,metal(-10,10,'#536452'));for(let y of [-7,-2.3,2.3,7]){tube(-6,y,24,y,4,true);dot(24,y,1.35,'#1a242b');}box(-9,-10,4,20,'#6c7358');}
  else if(id==='minigun'){box(-12,-7,19,14,metal(-7,7));for(let y of [-4,0,4])tube(4,y,26,y,3,true);box(12,-6,3,12,'#4b5960');box(23,-6,3,12,'#68777b');}
  else if(id==='rail'){box(-15,-7,28,14,metal(-7,7,'#394b55'));box(9,-7,23,3,'#6f99b1');box(9,4,23,3,'#6f99b1');box(8,-2,27,4,'#192b36');for(let x=-10;x<6;x+=4){box(x,-6,2,12,'#7dcbdc');}bolt(-13,0);}
  else if(id==='lightning'){box(-10,-10,20,20,metal(-10,10,'#4b5267'));for(const x of [-7,7])for(const y of [-7,7]){dot(x,y,3,'#202f39');dot(x,y,2,'#83c4ed');}dot(0,0,7,'#324a60');dot(0,0,4,'#b2ecff');line([[-4,0],[0,-4],[2,1],[6,-2]],'#f0fdff',1.2);}
  else if(id==='flame'){box(-13,-7,13,14,metal(-7,7,'#6a4b2c'));box(-11,-6,9,12,'#ba9346');for(let x=-9;x<-2;x+=3)line([[x,-6],[x,6]],'#584c34',1);tube(-3,0,22,0,4,true);box(17,-4,5,8,'#555f5e');}
  else{const long=id==='sniper'?30:id==='sawn'?14:id==='shotgun'?23:22,th=id==='sawn'?2.8:2;poly([[-15,-5],[-7,-5],[-7,-3],[6,-3],[9,-2],[9,2],[4,3],[-6,3],[-8,5],[-15,4]],metal(-5,5,'#4a514c'));tube(5,-(id==='sawn'||id==='shotgun'?1.7:0),long,-(id==='sawn'||id==='shotgun'?1.7:0),th,true);if(id==='sawn'||id==='shotgun')tube(5,1.7,long,1.7,th,true);if([ 'shotgun','sawn'].includes(id)){box(0,-4,8,8,metal(-4,4,'#816243'));for(let x=1;x<8;x+=2)line([[x,-3],[x,3]],'#473c32',.6);}if(id==='rifle'){box(-2,3,5,6,'#3d4b4a');box(7,-3,7,6,'#56656b');}if(id==='sniper'){tube(-5,0,7,0,4);box(-8,-3,4,6,'#435963');box(5,-3,4,6,'#435963');}}
 }else if(d.cat==='armor'){
  const chrome=id.includes('rugby'),heavy=d.absorb>=.7,solid=d.absorb===1;
  if(['latch','private','hermit'].includes(id)){let h=id==='latch'?5:id==='private'?9:13;box(-27,-h/2,54,h,metal(-h/2,h/2,'#50575d'));if(id!=='latch'){line([[-26,0],[26,0]],'#212c32',2);for(let x=-21;x<=21;x+=14)for(let y of [-h*.3,h*.3])bolt(x,y);}else tube(-27,0,27,0,4);}
  else{if(heavy){box(-7,-22,11,44,metal(-22,22,solid?'#696c66':'#49565d'));for(let y=-17;y<=17;y+=7){line([[-5,y],[2,y-3]],'#b1b6ad80',.65);bolt(-5,y);}if(solid){box(-4,-16,6,32,'#747d77');for(let y=-13;y<=13;y+=6)line([[-3,y],[2,y+2]],'#434a4a',.8);}}
   tube(-8,-21,4,-21,solid?5:3,chrome);tube(4,-21,4,21,solid?5:3.5,chrome);tube(4,21,-8,21,solid?5:3,chrome);for(let y of [-12,12]){tube(-7,y,4,y,3,chrome);bolt(2,y);}if(heavy)tube(-3,-20,-3,20,2,true);}
 }else if(d.slots.includes('battery')){
  box(-17,-12,34,24,metal(-12,12,id==='badBat'?'#5d5147':id==='zbsBat'?'#376456':'#485662'));box(-15,-9,30,4,'#29343a');box(-12,-4,24,12,id==='badBat'?'#ac865a':id==='strongBat'?'#dfaf5b':id==='zbsBat'?'#73bf8d':'#75a7b8');box(-14,-14,6,4,'#b54d42');box(8,-14,6,4,'#9dacb1');g.fillStyle='#25353b';g.font='900 8px system-ui';g.textAlign='center';g.fillText(id==='badBat'?'−':id==='zbsBat'?'150':String(d.charge),0,5);
 }else if(d.slots.includes('tank')){
  const w=18+(d.liters||0)*.20;box(-w,-12,w*2,24,metal(-12,12,'#68734f'));for(let x of [-w+6,w-6])box(x-2,-12,4,24,'#424d45');tube(w-4,-9,w+3,-15,4,true);bolt(-w+3,-8);bolt(w-3,8);
 }else if(d.slots.includes('sight')||d.slots.includes('locator')||id.startsWith('radar')){
  box(-13,-11,26,22,metal(-11,11,'#35494f'));box(-10,-7,20,14,'#192a30');if(id.startsWith('radar')){dot(0,0,7,'#41664b');g.strokeStyle='#82c6a4';g.lineWidth=.7;g.beginPath();g.arc(0,0,5,0,Math.PI*2);g.stroke();line([[0,0],[5,-4]],'#bbf9cc',1);dot(id==='radar1'?3:-3,id==='radar3'?4:-2,1.6,'#e9dc83');tube(0,-10,0,-18,2,true);}else{dot(0,0,6,d.color||'#bf9d4b');dot(0,0,3,'#c9edf3');line([[-8,0],[-3,0]],'#83a3ad',1);line([[3,0],[8,0]],'#83a3ad',1);}bolt(-11,-9);bolt(11,9);
 }else if(d.slots.includes('engine')){box(-18,-11,29,22,metal(-11,11));for(let x=-14;x<10;x+=5)box(x,-8,3,16,'#8b969b');box(-18,-5,27,10,'#56666b');dot(14,0,8,'#263d4b');dot(14,0,5,'#8c9b9b');dot(14,0,2,'#283237');}
 else if(d.slots.includes('suspension')){tube(-23,0,23,0,5,true);for(let x=-18;x<20;x+=5)line([[x,-8],[x+4,8]],'#9cb7c0',2);box(-23,-5,5,10,'#5a676c');box(18,-5,5,10,'#5a676c');}
 else if(id==='trunkFrame'){box(-23,-13,46,26,'#344048');box(-18,-9,36,18,'#11191d');tube(-19,-9,19,9,3,true);tube(-19,9,19,-9,3,true);}
 else if(id==='gearUp'){poly([[-17,-10],[1,-10],[8,-6],[21,-4],[21,4],[8,6],[1,10],[-17,10]],metal(-10,10));for(let i=-13;i<4;i+=5)line([[i,-8],[i,8]],'#414f55',1.4);tube(12,0,28,0,4,true);}
 else if(id==='wheelUp'||id==='tirekit'){for(let x of [-10,10]){dot(x,0,13,'#1c242a');g.strokeStyle='#647078';g.lineWidth=1;g.beginPath();g.arc(x,0,10,0,Math.PI*2);g.stroke();dot(x,0,6,'#9da6a7');dot(x,0,3,'#334348');for(let i=0;i<8;i++){let a=i*Math.PI/4;line([[x+10*Math.cos(a),10*Math.sin(a)],[x+13*Math.cos(a+.1),13*Math.sin(a+.1)]],'#5b666a',1.2);}}}
 else if(id==='driveUp'){tube(-24,0,24,0,6,true);for(let x of [-20,20]){box(x-5,-6,10,12,'#526269');dot(x,0,3,'#c5d2d1');}}
 else if(id==='can'||id==='gasCylinder'){const yellow=id==='gasCylinder';box(-10,-15,20,30,metal(-15,15,yellow?'#b29446':'#737c47'));box(-6,-19,12,6,'#3b4642');box(-4,-17,8,3,'#14272d');if(yellow){box(-10,-2,20,5,'#be6942');}else{line([[-7,-8],[7,8]],'#a1ab74',2);line([[7,-8],[-7,8]],'#a1ab74',2);} }
 else if(id==='repairkit'){box(-20,-12,40,24,metal(-12,12,'#676449'));box(-7,-16,14,5,'#7a8170');box(-15,-9,30,4,'#b7b097');tube(-13,4,13,-5,3,true);dot(-14,4,4,'#273239');dot(14,-5,4,'#273239');}
 else if(d.stack){const rocket=id==='rocketAmmo',shell=id==='shell',rows=rocket?3:5;for(let i=0;i<rows;i++){let y=(i-(rows-1)/2)*(rocket?8:5),len=rocket?35:shell?20:id==='sniperAmmo'?31:26;box(-len/2,y-2,len-5,4,metal(y-2,y+2,shell?'#9c4d34':'#b7a06d'));poly([[len/2-5,y-2],[len/2+1,y],[len/2-5,y+2]],shell?'#b9b6a3':'#d4b080');box(-len/2-1,y-2,3,4,'#b8a775');}}
 else {box(-12,-10,24,20,metal(-10,10));bolt(-8,-6);bolt(8,6);}
}
function svIcon(id){
 if(survIcons.has(id))return survIcons.get(id);const canvas=document.createElement('canvas');canvas.width=112;canvas.height=82;const g=canvas.getContext('2d');g.translate(56,41);g.scale(1.45,1.45);if(SURV_ITEMS[id]?.cat==='armor'&&SURV_ITEMS[id].slots.includes('front'))g.rotate(-Math.PI/2);svArt(g,id);survIcons.set(id,canvas);return canvas;
}
function svSearchMount(c,slot,d=sprungGeometry(c)){
 const parent=svRackParent(slot),m=svMount(c,parent,d),rear=slot.endsWith('Rear'),left=slot.endsWith('Left'),dir=rear?Math.PI:left?-Math.PI/2:Math.PI/2;
 return {x:m.x+(rear?-19*m.sx:0),y:m.y+(rear?0:(left?-1:1)*12*m.sy),z:m.z+2.5,dir,sx:.40,sy:.40,flip:1};
}
function svMount(c,slot,d=sprungGeometry(c)){
 const {L,B,belt,roof,widthAt,rlo,rhi}=d;let x=0,y=0,z=belt,flip=1,sx=1,sy=1;
 if(slot==='left'||slot==='right'){const pickup=iaCarPack==='new'&&['hilux','f250','d21'].includes(c.spec.shape);x=L*(pickup?.72:.38);y=(slot==='left'?-1:1)*widthAt(x)*(pickup?.84:.77);z=d.heightAt(x)+1.4;sx=pickup?.43:.58;sy=pickup?.46:.58;}
 else if(slot==='window'){x=rhi-2;y=-B*.92;z=roof-3;sx=sy=.32;}
 else if(slot==='trunkWeapon'){x=-L*.72;y=0;z=belt+2;flip=-1;sx=sy=.45;}
 else if(slot==='roof'){x=(rlo+rhi)*.5;y=0;z=roof+1.4;sx=.70;sy=.70;if(['lightbar','fogBar','owlBar'].includes(c.equipment?.roof?.id)){x=c.spec.bodyClass==='pickup'?d.lo-4:rhi-4;sx=.58;sy=B/25;}else if(c.spec.bodyClass==='pickup'&&d&&survGet(c,'roof')?.cat==='super'){x=(-L+d.lo)*.5;z=belt+7;}}
 else if(slot==='rackBar'){const m=svMount(c,'roof',d);x=m.x+17*m.sx;z=m.z+2;sx=.48;sy=Math.min(.63,d.B/25);}
 else if(SV_SEEK_SLOTS.includes(slot))return svSearchMount(c,slot,d);
 else if(slot==='front'||slot==='rear'){flip=slot==='rear'?-1:1;x=flip*(L+3);z=belt*.47;sx=.69;sy=(B+1)/23;}
 else if(slot==='sideL'||slot==='sideR'){x=0;y=(slot==='sideL'?-1:1)*(B+1.6);z=belt*.45;sx=L*.76/27;sy=.45;}
 else if(slot==='sight'){x=L*.49;z=d.heightAt(x)+1.1;sx=sy=.21;}
 else if(slot==='locator'){x=-L*.73;z=d.heightAt(x)+1.1;sx=sy=.23;}
 else if(slot.startsWith('radar')){x=(rlo+rhi)*.5-L*.19;y=(Number(slot.slice(-1))-2)*B*.30;z=roof+.8;sx=sy=.22;}
 return {x,y,z,flip,sx,sy};
}
const svWeaponTintCache=new Map();
function svWeaponTint(id){let cv=svWeaponTintCache.get(id);if(cv)return cv;cv=document.createElement('canvas');cv.width=112;cv.height=82;const g=cv.getContext('2d');g.drawImage(svIcon(id),0,0);g.globalCompositeOperation='source-in';g.fillStyle='#39cfff';g.fillRect(0,0,112,82);svWeaponTintCache.set(id,cv);return cv;}
function svDrawWeaponFlash(g,c,slot,item){if(c!==player||!c.alive||c.svWeaponFlashSlot!==slot||!svIsWeapon(item))return;const t=performance.now()-c.svWeaponFlashAt;if(!(t>=0&&t<900))return;const pulse=t<250||t>=440&&t<690;if(!pulse)return;g.save();g.globalAlpha=.86;g.drawImage(svWeaponTint(item.id),-56/1.45,-41/1.45,112/1.45,82/1.45);g.restore();}
function drawSurvivalEquipment(g,c,d=sprungGeometry(c)){
 if(!c.equipment)return;
 for(const slot of ['sideL','sideR','front','rear','left','right','roof','trunkWeapon',...SV_RACK_MOUNTS.roof,...SV_RACK_MOUNTS.trunkWeapon,'sight','locator','radar1','radar2','radar3']){
  const item=c.equipment[slot];if(!item)continue;const {x,y,z,flip,sx,sy}=svMount(c,slot,d),p=d.project(x,y,z);
  if(slot==="roof"&&c.spec.bodyClass==="pickup"&&survGet(c,"roof")?.cat==="super")v33PickupFrame(g,c,d,x,z);g.save();g.transform(d.cp,-d.sp*d.sr,0,d.cr,p[0],p[1]);g.scale(sx*flip,sy*flip);if(item.id==='searchlight')g.rotate(svSearchMount(c,slot,d).dir);if(item.hp!=null&&item.hp<=0)g.globalAlpha=.60;
  if(item.id==='rocket')g.scale(1.3,1.3);if(item.id==='tankTurret')g.rotate((c.turretA??c.a)-c.a);svArt(g,item.id);svDrawWeaponFlash(g,c,slot,item);if(SURV_ITEMS[item.id]?.rackSlots){const r=svRackRanges(c)[slot];if(r)for(let i=0;i<r.n;i++)if(c.cargo?.[r.start+i]){const w=34/r.n,x=-17+i*w;g.fillStyle='#664a2e';g.fillRect(x+1,-9,w-1,20);g.fillStyle='#bb925d';g.fillRect(x,-10,w-2,18);g.strokeStyle='#705434';g.lineWidth=1;g.strokeRect(x,-10,w-2,18);g.fillStyle='#d2b381';g.fillRect(x+w*.35,-10,2.5,18);}}if(item.id==='searchlight'&&!svSearchOn(c)){g.fillStyle='#657277';g.fillRect(8,-5,3,10);}if(['lightbar','fogBar','owlBar'].includes(item.id)&&!svBarOn(c)){g.fillStyle='#2e3945aa';g.fillRect(-4,-22,8,44);}g.restore();
 }
}
function svMuzzle(c,slot,d,bearing){
 const geom=sprungGeometry(c),m=svMount(c,slot,geom),len=d.id==='rail'?35:d.id==='sniper'?30:d.id==='sawn'?14:d.id==='lightning'?0:d.id==='rocket'?32.5:d.id==='minigun'?25:22,p=geom.project(m.x+(slot==='window'?0:len*m.sx*m.flip),slot==='window'?(Number.isFinite(bearing)&&angleDiff(bearing,c.a)>0?geom.B:-geom.B):m.y,m.z),co=Math.cos(c.a),si=Math.sin(c.a);
 return {x:c.x+p[0]*co-p[1]*si,y:c.y+p[0]*si+p[1]*co};
}
