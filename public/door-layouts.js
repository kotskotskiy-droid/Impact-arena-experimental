'use strict';
// Model-specific openings. Coordinates are fractions of overall car length from
// its centre (front +0.5, rear -0.5). Never use the full cabin/glass span as a door.
// p = forward hinge edge, q = rear edge. The cargo sliding door has no hinge.
const doorLayouts={
 e30:[[.184,-.045]],'180sx':[[.105,-.125]],neon:[[.186,-.052]],
 focus:[[.245,.027],[.021,-.184]],laurel:[[.125,-.055],[-.060,-.224]],caprice:[[.168,-.006],[-.012,-.188]],
 '850':[[.130,-.052],[-.060,-.234]],stagea:[[.118,-.055],[-.062,-.238]],squire:[[.147,-.031],[-.037,-.205]],
 tahoe:[[.116,-.040],[-.047,-.212]],prado:[[.139,-.040],[-.046,-.224]],discovery:[[.113,-.053],[-.059,-.223]],
 hilux:[[.24,.018],[.010,-.174]],f250:[[.177,-.027]],granada:[[.124,-.052]],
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
 if(typeof iaPanelModel==='function'&&iaPanelModel(c.spec))return c.panels?.zones?.[d.id]??c.doorHits?.[d.id]??0;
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
