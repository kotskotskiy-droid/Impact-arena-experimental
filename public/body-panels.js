'use strict';
// Visual panel topology for the revised shells. X is forward, Y right.
// Coordinates are normalized to the existing half-length and half-width.
const iaPanelModels=Object.freeze({
 '180sx':{hood:.36,rearHinge:-.37,rearEdge:-.91,roofWidth:.60,frontSeam:.925,rearSeam:-.975},
 stagea:{hood:.44,rearHinge:-.855,rearEdge:-.96,roofWidth:.68,frontSeam:.95,rearSeam:-.99},
 hilux:{hood:.54,rearHinge:-.965,rearEdge:-1,roofWidth:.66,frontSeam:.95,rearSeam:-.97,tailgate:true},
 f250:{hood:.53,rearHinge:-.967,rearEdge:-1,roofWidth:.68,frontSeam:.965,rearSeam:-.975,tailgate:true},
 d21:{hood:.52,rearHinge:-.96,rearEdge:-1,roofWidth:.69,frontSeam:.962,rearSeam:-.965,tailgate:true}
});
function iaPanelModel(s){return iaPanelModels[s.shape]||null;}
function iaPanelTopology(s){
 const m=iaPanelModel(s);if(!m)return null;
 const L=s.length/2,B=s.width/2,rect=(a,b,y0,y1)=>[a*L,y0*B,b*L,y1*B];
 const zones={hoodLeft:rect(m.hood,1,-1,-.30),hoodCenter:rect(m.hood,1,-.30,.30),hoodRight:rect(m.hood,1,.30,1),
 frontBumper:rect(m.frontSeam,1,-1,1),rearBumper:rect(-1,m.rearSeam,-1,1),
 rearLid:rect(-1,m.tailgate?-.87:m.rearHinge,-1,1)};
 for(const side of [-1,1]){
  const n=side<0?'left':'right',doors=doorsFor(s,side),y0=side<0?-1:.55,y1=side<0?-.55:1;
  zones[n+'FrontWing']=rect(doors[0].front*2,1,y0,y1);
  zones[n+'RearWing']=rect(-1,doors.at(-1).rear*2,y0,y1);
  for(const door of doors)zones[door.id]=rect(door.rear*2,door.front*2,y0,y1);
 }
 return {zones,parts:{frontBumper:{id:s.shape+'.frontBumper',attached:true,seam:m.frontSeam},rearBumper:{id:s.shape+'.rearBumper',attached:true,seam:m.rearSeam}},hood:['hoodLeft','hoodCenter','hoodRight']};
}
function iaPanelHit(c,point,face=impactFace(c,point)){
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
 return {zone,secondary,bounds:top.zones[zone]};
}
function iaPanelImpact(c,n,point,face,p){
 const hit=iaPanelHit(c,point,face);if(!hit)return false;
 p.zones||={};
 // Units of local panel stress, not hit count or HP. Very light taps
 // leave surface marks but cannot instantly unlatch an intact panel.
 const stress=Math.min(6,Math.pow(Math.max(0,n-1.5)/12,1.15));
 const increment=(k,scale=1)=>p.zones[k]=Math.min(6,(p.zones[k]||0)+stress*scale);
 increment(hit.zone);if(hit.secondary)increment(hit.secondary,.88);
 if(face==='front')p.hood=Math.max(...['hoodLeft','hoodCenter','hoodRight'].map(k=>p.zones[k]||0));
 else if(face==='rear')p.rear=p.zones.rearLid||0;
 else p[face]=Math.max(0,...Object.keys(p.zones).filter(k=>k.startsWith(face)).map(k=>p.zones[k]));
 if(c.spec.bodyClass==='pickup'&&c.spec.shape!=='d21'&&typeof iaDetachPickupBar==='function'&&((hit.zone==='rearLid'&&p.zones[hit.zone]>=4.3)||(/RearWing$/.test(hit.zone)&&p.zones[hit.zone]>=4.5)))iaDetachPickupBar(c);
 if(/^left\d|^right\d/.test(hit.zone)){c.doorHits||={};c.doorHits[hit.zone]=p.zones[hit.zone];}
 return true;
}
// Shared attached bumper caps. Their distinct identities and seam coordinates
// are used by the same panel map. No separate HP or detachment rule is added.
function iaBumperCut(g,s,marks){
 const m=iaPanelModel(s),L=s.length/2,B=s.width/2;
 g.beginPath();g.rect(m.rearSeam*L,-B*1.5,(m.frontSeam-m.rearSeam)*L,B*3);g.clip();
}
function iaSharedBumperTop(g,c,d=null){
 const s=c.spec,m=iaPanelModel(s),L=s.length/2,B=s.width/2,col=c.alive?c.color:'#55595c';
 g.save();if(d)g.transform(d.cp,-d.sp*d.sr,0,d.cr,-d.sp*(d.belt-d.lift),-d.cp*d.sr*(d.belt-d.lift));
 for(const front of [true,false]){
  const seam=(front?m.frontSeam:m.rearSeam)*L,sign=front?1:-1;
  g.save();g.beginPath();g.rect(front?seam:-L-1,-B*1.1,front?L-seam+1:seam+L+1,B*2.2);g.clip();
  // Shape and deformations are identical to the shell; separate material draw.
  bodyContour(g,s,c.marks||[]);const gr=g.createLinearGradient(0,-B,0,B);
  if(s.shape==='d21'){gr.addColorStop(0,'#252d31');gr.addColorStop(.2,'#5c6365');gr.addColorStop(.58,'#454e52');gr.addColorStop(1,'#202b30');}else if(s.shape==='f250'){gr.addColorStop(0,'#67777c');gr.addColorStop(.16,'#dce3e2');gr.addColorStop(.52,'#a7b4b7');gr.addColorStop(1,'#67777c');}else{gr.addColorStop(0,tint(col,'black',.42));gr.addColorStop(.15,tint(col,'white',.26));gr.addColorStop(.52,col);gr.addColorStop(1,tint(col,'black',.45));}g.fillStyle=gr;g.fill();g.strokeStyle='#1e272a';g.lineWidth=.48;g.stroke();g.clip();
  g.strokeStyle='#d4dddd60';g.lineWidth=.5;g.beginPath();g.moveTo(seam,-B);g.lineTo(seam,B);g.stroke();drawDamage(g,c.marks||[]);g.restore();
 }
 g.restore();
}
// Tailgate of the pickup hinges at its lower edge. Hatches of both Nissans
// hinge at the roof, and follow the sprung 2.5D geometry, not the ground.
function iaDrawRearPanel(g,c,d,now){
 const m=iaPanelModel(c.spec),hits=c.panels?.rear||0;if(!m||hits<2)return;
 const {L,B,belt,roof,rocker,project}=d,col=c.alive?c.color:'#54575b';
 const width=B*(m.tailgate?.84:m.roofWidth),rear=m.rearEdge*L,hinge=m.rearHinge*L;
 const poly=(pts,fill,stroke='#152026',w=.65)=>{g.beginPath();pts.map(p=>project(...p)).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const p=(x,y,z)=>{const v=dentPoint(x,y,c.marks||[]);return [v[0],v[1],z];};
 if(m.tailgate){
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
