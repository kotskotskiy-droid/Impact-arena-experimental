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
const iaBlueprintRoofWidth={'180sx':.60,stagea:.68,hilux:.66,f250:.68,d21:.69,e30:.612,focus:.602,caprice:.725,squire:.739};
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
  const is180=s.shape==='180sx',isStagea=s.shape==='stagea',isHilux=s.shape==='hilux'||s.shape==='f250'||s.shape==='d21';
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
   if(!['f250','d21'].includes(s.shape)){stroke([py(-L*.91,belt-2.1),py(-L*.57,belt-2.1),py(L*.55,belt-2.1),py(L*.86,belt-2.3)],'#202a30a0',.48);stroke([py(L*.72,belt-4.6),py(L*.81,belt-4.6)],'#935e3d',.85);}
   // Side impact shading follows the deformed visible face but uses the real
   // impact texture, not a persistent painted scratch.
   g.save();g.beginPath();[...top,...bottom].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();
   for(const mark of c.marks||[]){if(mark.face!==(side===-1?'left':'right'))continue;
    const a=py(mark.x,belt-.5),b=py(mark.x,rocker+.4),w=mark.w*.60,dy=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(dy>.12){if(!mark.texture)damageTexture(mark);g.save();if(mark.panelBounds){const [x0,,x1]=mark.panelBounds;g.beginPath();[py(x0,belt),py(x1,belt),py(x1,rocker),py(x0,rocker)].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();}g.translate((a[0]+b[0])/2,(a[1]+b[1])/2);g.globalAlpha=.76;g.drawImage(mark.texture,-w*.5,-dy*.75,w,dy*1.5);g.restore();}
   }g.restore();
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
  if(s.shape==='180sx'){ia180sxFascia(g,c,d,front);return;}
  if(s.shape==='stagea'){iaStageaFascia(g,c,d,front);return;}
  if(s.shape==='d21'){iaD21Fascia(g,c,d,front);return;}
  if(s.shape==='f250'){iaF250Fascia(g,c,d,front);return;}
  if(s.shape==='hilux'){iaHiluxFascia(g,c,d,front);return;}
  const x=front?L:-L,w=widthAt(x),z0=rocker+.3,inner=x-(front?1:-1)*2.2;
  polygon([project(inner,-w*.94,z0),project(inner,w*.94,z0),project(x,w,belt),project(x,-w,belt)],mid,'#101b21',.45);
 }
 if(tilt>.014){if(pitch>0.012)endFace(true);else if(pitch<-.012)endFace(false);if(Math.abs(roll)>.009)sideFace(roll>0?1:-1);}
 // Map the existing top artwork onto a raised roof, sloping windscreens and
 // sloping side glass. A far-side pane whose normal points away is culled.
 // No second windows are drawn on top of the texture.
 const left=-sprite.w/2,right=sprite.w/2,half=sprite.h/2,scaleX=sprite.image.width/sprite.w,scaleY=sprite.image.height/sprite.h;
 const bpRoof=iaBlueprintRoofWidth,rb=B*(bpRoof[s.shape]??(s.bodyClass==='van'?.86:s.bodyClass==='suv'||s.bodyClass==='wagon'?.73:m.style==='round'?.68:.63));
 const gb=s.shape==='d21'?B*.87:s.shape==='f250'?B*.87:s.shape==='hilux'?B*.85:s.shape==='stagea'?B*.92:s.shape==='180sx'?B*.86:Math.min(B*.98,Math.max(rb+1.5,B*(bpRoof[s.shape]!==undefined?.91:.82)));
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
 if(s.shape==='180sx')ia180sxBumperTop(g,c,d);else if(iaPanelModel(s))iaSharedBumperTop(g,c,d);
 if(iaPanelModel(s))iaDrawRearPanel(g,c,d,now);
 // Detached panels are attached to the belt/bonnet plane so their position
 // follows the same projection as the engine bay, not the tyre contact plane.
 g.save();g.transform(cp,-sp*sr,0,cr,-sp*(belt-lift),-cp*sr*(belt-lift));drawArticulatedPanels(g,c,now);
 if(c.flash>0){g.save();bodyContour(g,c.spec,c.marks);g.fillStyle='rgba(231,247,255,'+(c.flash*.95)+')';g.fill();g.restore();}g.restore();
 if(c.sv32Chupa){const fill=(a,b)=>{g.beginPath();for(const [i,x,y] of [[0,a,-B*.74],[1,b,-B*.74],[2,b,B*.74],[3,a,B*.74]]){const p=project(x,y,heightAt(x));i?g.lineTo(...p):g.moveTo(...p);}g.closePath();g.fillStyle='#a30d23b8';g.fill();g.strokeStyle='#f44d5459';g.stroke();};fill(rhi,hi);fill(lo,rlo);}
 if(c.faction&&typeof svFactionBody==='function')svFactionBody(g,c,d);
 if(typeof v33PickupBar==="function")v33PickupBar(g,c,d);if(typeof v33BodyFinish==="function")v33BodyFinish(g,c,d);iaDrawWipers(g,c,d,rb);if(c.equipment&&typeof drawSurvivalEquipment==='function')drawSurvivalEquipment(g,c,d);
 if(s.shape==='180sx')ia180sxDrawPopups(g,c,d,now);
 drawVehicleLamps(g,c,now,d);
}
function lampGlow(g,x,y,r,color,core){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,core);grad.addColorStop(.25,color);grad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);}
function drawVehicleLamps(g,c,now,d=sprungGeometry(c)){
 if(c.spec.shape==='d21'){iaD21Lamps(g,c,now,d);return;}
 if(c.spec.shape==='f250'){iaF250Lamps(g,c,now,d);return;}
 if(c.spec.shape==='hilux'){iaHiluxLamps(g,c,now,d);return;}
 if(c.spec.shape==='stagea'){iaStageaLamps(g,c,now,d);return;}
 if(c.spec.shape==='180sx'){ia180sxBrakeLamps(g,c,now,d);return;}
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
