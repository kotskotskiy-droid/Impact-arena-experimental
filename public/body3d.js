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
function drawSprungCar(g,c,sprite,now){
 const d=sprungGeometry(c),{L,B,belt,roof,lo,hi,rlo,rhi,rocker,widthAt,heightAt,project,roll,pitch,cp,sp,cr,sr,lift}=d,s=c.spec,m=d.m;
 const col=c.alive?c.color:'#54575b',dark=tint(col,'black',.52),mid=tint(col,'black',.25),light=tint(col,'white',.25);
 function polygon(points,fill,stroke,sw=.55){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}}
 function stroke(points,color,width=.65){g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();}
 function dot(p,r,color){g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fillStyle=color;g.fill();}
 const tilt=Math.abs(roll)+Math.abs(pitch);
 // Real faces on the side exposed by suspension roll. Body panels go from
 // rockers to beltline; the cabin above has pillars and glass, not a colour smear.
 function sideFace(side){
  const axles=[-L*s.wheelbase,L*s.wheelbase],radius=s.bodyClass==='suv'?10.3:s.bodyClass==='pickup'?9.4:s.bodyClass==='van'?9.3:8.25;
  const lower=x=>{let z=rocker;for(let w of axles){let dx=x-w;if(Math.abs(dx)<radius+1.1)z=Math.max(z,Math.min(belt-1.7,5.5+Math.sqrt((radius+1.1)**2-dx*dx)));}return z;};
  const py=(x,z)=>project(x,side*(widthAt(x)-(z<rocker+1?1.1:.18)),z);
  const stations=[-L,-L*.98,-L*.9,lo,rlo,rhi,hi,L*.9,L*.98,L,...axles.flatMap(x=>[x-radius-1.1,x-radius*.87,x-radius*.55,x,x+radius*.55,x+radius*.87,x+radius+1.1])].filter(x=>x>=-L&&x<=L).sort((a,b)=>a-b);
  // Disc and tyre are separately projected in their vertical plane; the arch cuts around them.
  for(let x of axles){let tire=[],hub=[],rim=[];const y=side*(B-.55);for(let i=0;i<20;i++){let t=i*Math.PI/10;tire.push(project(x+Math.cos(t)*radius,y,6.0+Math.sin(t)*radius*.78));hub.push(project(x+Math.cos(t)*radius*.45,y,6+Math.sin(t)*radius*.39));rim.push(project(x+Math.cos(t)*radius*.27,y,6+Math.sin(t)*radius*.23));}polygon(tire,'#0b1014','#3f494d',.4);polygon(hub,'#a2abae','#414b51',.4);polygon(rim,'#39434b');}
  const top=stations.map(x=>py(x,belt)),bottom=[...stations].reverse().map(x=>py(x,lower(x)));
  const grad=g.createLinearGradient(...project(0,side*B,rocker),...project(0,side*B,belt));
  grad.addColorStop(0,dark);grad.addColorStop(.40,mid);grad.addColorStop(.80,col);grad.addColorStop(1,light);
  polygon([...top,...bottom],grad,'#111c22',.55);
  // Door panels, visible shutlines, handles, running-board and wheel-arch lip.
  const profiles=doorsFor(s,side),doors=profiles.filter(d=>d.type==='hinge').length;
  for(const door of profiles){const front=door.front*s.length,rear=door.rear*s.length,open=doorLevel(c,door,side)>=2;
   if(open)polygon([py(rear,belt-.1),py(front,belt-.1),py(front,lower(front)+.9),py(rear,lower(rear)+.9)],'#121c22','#080d12',.6);
   for(const x of [front,rear])stroke([py(x,belt-.5),py(x,lower(x)+.6)],'#17262f',.65);
   if(!open){const x=rear+(front-rear)*.24;stroke([py(x-1.5,belt-2.2),py(x+1.5,belt-2.2)],'#c2d0d2ab',1.05);}
  }
  if(s.bodyClass==='suv'||s.bodyClass==='pickup')stroke([py(axles[0]+radius+2,rocker+.9),py(axles[1]-radius-2,rocker+.9)],'#222d32',1.8);
  else stroke([py(-L*.80,belt-4),py(L*.84,belt-4)],m.belt?'#24333aa8':'#23404c60',m.belt?1.0:.5);
  for(let w of axles){const pts=[];for(let i=0;i<=8;i++){const x=w-radius-1.1+2*(radius+1.1)*i/8;pts.push(py(x,lower(x)+.45));}stroke(pts,'#14232b',.8);stroke(pts.map(([x,y])=>[x,y-Math.sign(roll)*.45]),'#c8d0ce46',.45);}
  // Real cabin side glazing above the beltline, connecting to the higher roof.
  const roofSpan=rhi-rlo,topPoints=[lo,rlo,rhi,hi].map(x=>py(x,heightAt(x)));
  if(roofSpan>1){polygon([...topPoints,py(hi,belt),py(lo,belt)],mid,'#12222b',.45);
   if(s.bodyClass==='van'){polygon([py(Math.max(rlo,rhi-roofSpan*.19),belt+.7),py(rhi,belt+.7),py(rhi,roof-1),py(Math.max(rlo,rhi-roofSpan*.19),roof-1)],'#274656','#172a34',.55);}
   else {
    const left=Math.max(lo+.8,rlo+.7),right=Math.min(hi-.8,rhi-.7);
    const windowFill=g.createLinearGradient(...py(left,belt),...py(left,roof));windowFill.addColorStop(0,'#172b37');windowFill.addColorStop(.65,'#456476');windowFill.addColorStop(1,'#7c9bad');
    let sections=(s.bodyClass==='wagon'||s.bodyClass==='suv')?3:Math.max(1,doors);
    for(let j=0;j<sections;j++){let a=left+(right-left)*j/sections+.7,b=left+(right-left)*(j+1)/sections-.7;if(b>a)polygon([py(a,belt+.8),py(a,roof-1.1),py(b,roof-1.1),py(b,belt+.8)],windowFill,'#14212c',.5);}
    if(hi-rhi>1)polygon([py(rhi+.6,belt+.7),py(rhi+.6,heightAt(rhi+.6)-.6),py(hi-.8,belt+.7)],windowFill,'#172730',.5);
    if(rlo-lo>1)polygon([py(lo+.8,belt+.7),py(rlo-.6,heightAt(rlo-.6)-.6),py(rlo-.6,belt+.7)],windowFill,'#172730',.5);
   }
   stroke(topPoints,'#a5b9be77',.55);
  }
 }
 function endFace(front){
  const x=front?L:-L,w=widthAt(x),z0=rocker+.3,z1=belt, P=(y,z)=>project(x,y,z);
  polygon([P(-w,z0),P(w,z0),P(w,z1),P(-w,z1)],mid,'#101b21',.7);
  polygon([P(-w*.92,z0+1),P(w*.92,z0+1),P(w*.92,z0+3.5),P(-w*.92,z0+3.5)],m.belt?'#9ca9ad':'#263740','#28353b',.5);
  if(front){
   polygon([P(-w*.47,z0+4),P(w*.47,z0+4),P(w*.47,z1-1),P(-w*.47,z1-1)],'#18252d','#687c85',.6);
   for(let y=-w*.4;y<w*.4;y+=2.5)stroke([P(y,z0+4.3),P(y,z1-1.5)],'#839398',.45);
   for(let s of [-1,1]){let y=s*w*.69;polygon([P(y-w*.19,z0+4.5),P(y+w*.19,z0+4.5),P(y+w*.19,z1-1),P(y-w*.19,z1-1)],'#e5e5cf','#889797',.6);}
  }else{
   const brake=c.alive?(c.brakeLights||0):0;
   for(let s of [-1,1]){let y=s*w*.72;polygon([P(y-w*.19,z0+3.7),P(y+w*.19,z0+3.7),P(y+w*.19,z1-1),P(y-w*.19,z1-1)],brake>.25?'#ff533e':'#a83633','#602827',.5);}
   polygon([P(-w*.19,z0+3.6),P(w*.19,z0+3.6),P(w*.19,z0+6.3),P(-w*.19,z0+6.3)],'#bac6c8','#303d42',.45);
   if(c.panels?.rear>=3)polygon([P(-w*.75,z0+3.7),P(w*.75,z0+3.7),P(w*.75,z1-1),P(-w*.75,z1-1)],'#101820','#313c41');
  }
 }
 if(tilt>.014){if(pitch>0.012)endFace(true);else if(pitch<-.012)endFace(false);if(Math.abs(roll)>.009)sideFace(roll>0?1:-1);}
 // Project the actual top texture as a series of affine planes (deck, slope,
 // roof, slope, hood). All plane edges share exact 3-D endpoints.
 const left=-sprite.w/2,right=sprite.w/2,knots=[left,-L,lo,rlo,rhi,hi,L,right].filter(x=>x>=left&&x<=right).sort((a,b)=>a-b);
 const baseZ=x=>heightAt(clamp(x,-L,L))-lift;
 if(tilt<.009){g.drawImage(sprite.image,left,-sprite.h/2,sprite.w,sprite.h);}
 else for(let i=0;i<knots.length-1;i++){
  const a=knots[i],b=knots[i+1],span=b-a;if(span<.06)continue;
  const za=baseZ(a),zb=baseZ(b),slope=(zb-za)/span,k=za-slope*a,sw=sprite.image.width*span/sprite.w,sx=sprite.image.width*(a-left)/sprite.w;
  g.save();g.transform(cp-sp*slope,-sr*(sp+cp*slope),0,cr,-sp*k,-sr*cp*k);
  g.drawImage(sprite.image,sx,0,sw,sprite.image.height,a,-sprite.h/2,span+.04,sprite.h);g.restore();
 }
 // Detached panels are attached to the belt/bonnet plane so their position
 // follows the same projection as the engine bay, not the tyre contact plane.
 g.save();g.transform(cp,-sp*sr,0,cr,-sp*(belt-lift),-cp*sr*(belt-lift));drawArticulatedPanels(g,c,now);
 if(c.flash>0){g.save();bodyContour(g,c.spec,c.marks);g.fillStyle='rgba(231,247,255,'+(c.flash*.95)+')';g.fill();g.restore();}g.restore();
 if(c.sv32Chupa){const fill=(a,b)=>{g.beginPath();for(const [i,x,y] of [[0,a,-B*.74],[1,b,-B*.74],[2,b,B*.74],[3,a,B*.74]]){const p=project(x,y,heightAt(x));i?g.lineTo(...p):g.moveTo(...p);}g.closePath();g.fillStyle='#a30d23b8';g.fill();g.strokeStyle='#f44d5459';g.stroke();};fill(rhi,hi);fill(lo,rlo);}
 if(c.faction&&typeof svFactionBody==='function')svFactionBody(g,c,d);
 if(typeof v33PickupBar==="function")v33PickupBar(g,c,d);if(typeof v33BodyFinish==="function")v33BodyFinish(g,c,d);if(c.equipment&&typeof drawSurvivalEquipment==='function')drawSurvivalEquipment(g,c,d);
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
