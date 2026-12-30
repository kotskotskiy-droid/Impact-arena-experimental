'use strict';
// Decorative roadside mailboxes, local to Survival maps. They are soft scenery.
const IA_MAIL_COLORS=['#168aff','#ff8c21','#eb3942','#24b75a'];
function iaMailboxPrepare(m){
 if(!m||m.sv717Grave||m.v34Highway||m.mailboxes)return;
 m.mailboxes=[];
 if(!m.roads?.length)return;
 const main=m.roads.filter(r=>!r.access&&!r.parking),d=mapDims(m);
 for(const h of m.objects){
  if(!/^house[1-4]$/.test(h.type)||h.role!=='none'||!h.sv713Yard)continue;
  const drive=m.roads.find(r=>r.owner===h.id&&r.driveway&&r.p.length>1);if(!drive)continue;
  const edge=drive.p[0];let best=null,dist=Infinity;
  for(const r of main)for(let i=1;i<r.p.length;i++){
   const a=r.p[i-1],b=r.p[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(!len)continue;
   const t=clamp(((edge.x-a.x)*dx+(edge.y-a.y)*dy)/(len*len),0,1),x=a.x+t*dx,y=a.y+t*dy,dd=Math.hypot(x-edge.x,y-edge.y);
   if(dd<dist){dist=dd;best={x,y,tx:dx/len,ty:dy/len,w:r.width};}
  }
  if(!best||dist>best.w/2+110)continue;
  const q=best,side=Math.sign((h.x-q.x)*-q.ty+(h.y-q.y)*q.tx)||1,nx=-q.ty*side,ny=q.tx*side;
  for(const sign of [1,-1]){
   const along=drive.width/2+14,x=q.x+nx*(q.w/2+12)+q.tx*along*sign,y=q.y+ny*(q.w/2+12)+q.ty*along*sign;
   if(x<15||y<15||x>d.w-15||y>d.h-15||v34RoadDist(m,x,y)<4||m.objects.some(o=>o!==h&&!o.destroyed&&Math.hypot(o.x-x,o.y-y)<Math.min(30,MAP_OBJECTS[o.type]?.[1]||10)+8)||m.mailboxes.some(o=>Math.hypot(o.x-x,o.y-y)<30))continue;
   m.mailboxes.push({id:'mail-'+h.id,houseId:h.id,x,y,a:Math.atan2(-ny,-nx),color:IA_MAIL_COLORS[Math.floor(iaVfxRand()*4)],broken:false,parts:[]});break;
  }
 }
}
function iaMailboxBreak(o,c){
 if(o.broken)return;o.broken=true;
 const speed=Math.max(30,Math.hypot(c.vx,c.vy)),dir=Math.atan2(c.vy,c.vx);
 const scatter=(kind,i,color)=>{const a=dir+(iaVfxRand()-.5)*1.8,v=Math.min(220,speed*.45)*(0.45+iaVfxRand()*.55);return {kind,color,x:o.x,y:o.y,a:o.a+i*.8,vx:Math.cos(a)*v,vy:Math.sin(a)*v,spin:(iaVfxRand()-.5)*12};};
 o.parts=[scatter('post',0),scatter('post',1),scatter('box',2,o.color)];
 const count=1+Math.floor(iaVfxRand()*4),pink=iaVfxRand()<.1?Math.floor(iaVfxRand()*count):-1;
 for(let i=0;i<count;i++)o.parts.push(scatter('letter',i,i===pink?'#f5a8cb':'#f8f8ed'));
}
function iaMailboxTick(m,dt){
 for(const o of m.mailboxes||[]){
  if(!o.broken){for(const c of cars){if(!c.alive||c.storyParked||c.sv714Stock||Math.abs(c.vx)+Math.abs(c.vy)<8||Math.abs(c.x-o.x)>c.spec.length+20||Math.abs(c.y-o.y)>c.spec.length+20)continue;
   const dx=o.x-c.x,dy=o.y-c.y,co=Math.cos(c.a),si=Math.sin(c.a);
   if(Math.abs(dx*co+dy*si)<c.spec.length/2+6&&Math.abs(-dx*si+dy*co)<c.spec.width/2+6){iaMailboxBreak(o,c);break;}
  }}
  if(o.broken)for(const p of o.parts){if(Math.abs(p.vx)+Math.abs(p.vy)<.3)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.spin*dt;const k=Math.exp(-3.8*dt);p.vx*=k;p.vy*=k;p.spin*=k;}
 }
}
function iaMailboxDraw(g,m){
 const span=Math.hypot(view.w,view.h)/view.s*.65+100;
 const body=(color,broken)=>{if(settings.gfxShadows!==false&&!iaSolarMaskReady){g.fillStyle='#0005';g.fillRect(-5,-2,16,11);}g.fillStyle=color;g.fillRect(-8,-6,16,11);g.strokeStyle='#233139';g.lineWidth=1;g.strokeRect(-8,-6,16,11);g.fillStyle=broken?'#18232b':'#b7c0c5';g.fillRect(4,-5,4,9);if(broken){g.fillStyle=color;g.fillRect(8,-5,5,10);g.strokeRect(8,-5,5,10);}g.strokeStyle='#f53639';g.lineWidth=2;g.beginPath();g.moveTo(-4,-6);g.lineTo(-4,broken?-13:-9);g.lineTo(2,broken?-13:-9);g.stroke();};
 for(const o of m.mailboxes||[]){if(Math.abs(o.x-view.cx)>span||Math.abs(o.y-view.cy)>span)continue;g.save();if(!o.broken){g.translate(o.x,o.y);g.rotate(o.a);g.fillStyle='#9a7853';g.fillRect(-2,-2,4,13);body(o.color,false);}else for(const p of o.parts){g.save();g.translate(p.x,p.y);g.rotate(p.a);
  if(p.kind==='box')body(p.color,true);
  else if(p.kind==='post'){g.fillStyle='#8c6845';g.fillRect(-2,-6,4,12);g.strokeStyle='#c6a27a';g.strokeRect(-2,-6,4,12);}
  else {g.fillStyle=p.color;g.fillRect(-4,-3,8,6);g.strokeStyle='#b7abb0';g.lineWidth=.5;g.beginPath();g.moveTo(-4,-3);g.lineTo(0,0);g.lineTo(4,-3);g.stroke();}
  g.restore();
 }g.restore();}
}
