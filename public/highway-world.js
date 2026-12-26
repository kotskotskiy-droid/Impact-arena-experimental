'use strict';
// Procedural loops beside the highway, anchored to the same deterministic world
// coordinates as the traffic. Distances are measured by longitudinal progress.
const HW_STATION_STEP=500,HW_RESCUE_RADIUS=50*3.6/SPEED_KMH;
function smoothRoad(t){t=clamp(t,0,1);return t*t*(3-2*t);}
function branchOffset(b,x){
 const f=(x-b.x0)/(b.x1-b.x0),entry=Math.min(smoothRoad(f/.27),smoothRoad((1-f)/.27));
 const rough=b.kind==='village'?entry*(Math.sin(f*23+b.number)*45+Math.sin(f*51)*12):0; return b.side*(ROAD_HALF-64+(b.offset-(ROAD_HALF-64))*entry+rough);
}
function branchY(b,x){return roadCenter(x)+branchOffset(b,x);}
function highwayWorldGenerate(h,until){
 h.stations??=[];h.detours??=[];h.nextStation??=1;h.nextDetour??=0;h.wrecks??=[];
 while(h.start+h.nextStation*HW_STATION_STEP*ROAD_KM/1000-550<until){
  const n=h.nextStation++,x=h.start+n*HW_STATION_STEP*ROAD_KM/1000,side=n%2?1:-1;
  const b={kind:'station',number:n,distance:n*HW_STATION_STEP,x,x0:x-640,x1:x+640,side,offset:398,width:102,used:false,objects:[]};
  b.y=branchY(b,x);b.truckX=x+75;b.truckY=branchY(b,b.truckX)+side*45;
  b.objects.push({type:'station',x:x-125,y:b.y+side*150,r:61,w:120,h:76,side},{type:'pump',x:x-125,y:b.y+side*68,r:15,w:13,h:56,side});
  b.parked=makeHighwayTruck(-2000-n,b.truckX,side>0?4:0,n%2?'hood':'cabover',n%2?'box':'tank','#aebec4');b.parked.x=b.truckX;b.parked.y=b.truckY;b.parked.a=Math.atan(roadSlope(b.truckX));b.parked.vx=b.parked.vy=0;const v=b.parked.trailer,L=b.parked.spec.length*.5+3+v.spec.length*.5;v.x=b.truckX-Math.cos(b.parked.a)*L;v.y=b.truckY-Math.sin(b.parked.a)*L;v.a=b.parked.a;v.vx=v.vy=0;
  h.stations.push(b);
 }
 while(h.start+(100+h.nextDetour*1000)*ROAD_KM/1000<until){
  const n=h.nextDetour++,x0=h.start+(100+n*1000)*ROAD_KM/1000,x1=x0+5760+(n%3)*480,side=n%2?1:-1;
  // Avoid overlap with a station's entrance.
  const k=Math.max(1,Math.floor((x0-h.start)/(HW_STATION_STEP*ROAD_KM/1000)));if([k,k+1,k+2].some(j=>{const sx=h.start+j*HW_STATION_STEP*ROAD_KM/1000;return (j%2?1:-1)===side&&(Math.abs(sx-x0)<1050||Math.abs(sx-x1)<1050);}))continue;
  const b={kind:'village',number:n,x0,x1,x:(x0+x1)/2,side,offset:640+(n%3)*30,width:70,objects:[]};
  b.y=branchY(b,b.x);
  for(let j=0;j<18;j++){const x=x0+(x1-x0)*(.27+j*.026),y=branchY(b,x),outer=side*(b.width+62+(j%2)*18);b.objects.push({type:'house',x,y:y+outer,r:33,w:58+(j%3)*10,h:43,side,variant:j});if(j%2===0)b.objects.push({type:'house',x:x+26,y:y-side*(b.width+60),r:30,w:55,h:39,side:-side,variant:j+1});}
  h.detours.push(b);h.heals.push({kind:'repair',x:b.x,y:b.y,hit:false,village:true});
 }
}
function highwayBranches(h=highway){return [...(h?.stations||[]),...(h?.detours||[])];}
function highwayTravelSurface(p){
 const main={kind:'main',y:roadCenter(p.x),width:ROAD_HALF+25},options=[main];
 for(const b of highwayBranches())if(p.x>=b.x0-30&&p.x<=b.x1+30){options.push({kind:b.kind,y:branchY(b,clamp(p.x,b.x0,b.x1)),width:b.width,branch:b});}
 let best=options[0],e=Math.abs(p.y-best.y)-best.width;
 for(const s of options.slice(1)){const gap=Math.abs(p.y-s.y)-s.width;if(gap<e){e=gap;best=s;}}
 return {...best,excess:Math.max(0,e)};
}
function highwayWorldContact(p,dt){
 const surf=highwayTravelSurface(p),off=p.y-surf.y,excess=surf.excess,c=p.truckPlayer?.78:1;
 p.customGrip=surf.kind==='village'?.76:excess>8?.58:1;
 if(surf.kind==='village'){const drag=Math.exp(-dt*.085);p.vx*=drag;p.vy*=drag;if(Math.sin(p.x*.012+surf.branch.number)>.66){p.pitch+=Math.sin(p.x*.09)*dt*1.6;p.roll+=Math.sin(p.x*.06)*dt*.4;p.vx*=Math.exp(-dt*.12);}}
 if(excess>0){const drag=Math.exp(-dt*(.45+Math.min(excess,350)*.0028)*c);p.vx*=drag;p.vy*=Math.exp(-dt*.52);if(excess>70)p.vy-=Math.sign(off)*Math.min(150,(excess-70)*1.1)*dt;if(excess>105&&p.cool<=0&&Math.hypot(p.vx,p.vy)>60){damage(p,Math.min(3.5,excess/90),null,{x:p.x,y:p.y+Math.sign(off)*p.spec.width*.5});p.cool=.9;}}
 // The shoulder is not an invisible wall at an exit. Only a distant outer
 // world boundary keeps the camera from drifting beyond generated scenery.
 const globalOff=p.y-roadCenter(p.x);
 if(Math.abs(globalOff)>950){p.y=roadCenter(p.x)+Math.sign(globalOff)*950;p.vy*=-.30;}
 for(const b of highwayBranches())if(p.x>b.x0-220&&p.x<b.x1+220)for(const o of b.objects){if(Math.abs(p.x-o.x)<150)collideObstacle(p,o);if(p.trailer&&Math.hypot(p.trailer.x-o.x,p.trailer.y-o.y)<o.r+p.trailer.spec.width*.5+5){p.vx*=Math.exp(-dt*3.5);p.vy*=Math.exp(-dt*3.5);if(p.cool<=0&&Math.hypot(p.vx,p.vy)>40){damage(p,3,null,{x:p.trailer.x,y:p.trailer.y});p.cool=.40;}}}
 if(surf.kind==='village'&&highway.lastVillage!==surf.branch.number){highway.lastVillage=surf.branch.number;notify('СРЕЗКА · ПОСЁЛОК');}
 if(surf.kind==='main')highway.lastVillage=null;
}
function beginHighwayRescue(h){
 const old=player,st=h.stations.filter(s=>!s.used&&Math.hypot(s.x-old.x,s.y-old.y)<=HW_RESCUE_RADIUS).sort((a,b)=>Math.hypot(a.x-old.x,a.y-old.y)-Math.hypot(b.x-old.x,b.y-old.y))[0];
 if(!st)return false;st.used=true;clearInput();old.vx=old.vy=0;old.boosting=false;
 const start={x:old.x-Math.sin(old.a)*old.spec.width*.65,y:old.y+Math.cos(old.a)*old.spec.width*.65},end={x:st.truckX,y:st.truckY- st.side*30},distance=Math.hypot(end.x-start.x,end.y-start.y);
 h.rescue={station:st,old,start,end,runner:{...start,a:Math.atan2(end.y-start.y,end.x-start.x)},time:0,duration:clamp(distance/150,1.35,4.2)};
 notify('ЗАПРАВКА РЯДОМ · БЕГИ К ТЯГАЧУ!');return true;
}
function highwayRescueTick(h,dt){
 const r=h.rescue;if(!r)return false;r.time+=dt;h.seconds+=dt;const f=clamp(r.time/r.duration,0,1),e=smoothRoad(f);r.runner.x=lerp(r.start.x,r.end.x,e);r.runner.y=lerp(r.start.y,r.end.y,e);
 if(f>=1){h.wrecks.push(r.old);player=makePlayerHighwayTruck(r.station);cars=[player];h.rescue=null;addTruckPolice(h);notify('ТЯГАЧ · 105 HP · 111 КМ/Ч');clearInput();updateCamera(1,true);}
 return true;
}
function drawHighwaySite(g,b){
 if(b.kind==='station'){
  const x=b.x,y=b.y,side=b.side;g.save();g.translate(x,y);
  // Parking forecourt, pump canopy and little service shop.
  g.fillStyle='#686c69';g.fillRect(-270,-95,540,190);g.strokeStyle='#b0b3a0';g.lineWidth=2;g.strokeRect(-268,-93,536,186);
  g.strokeStyle='#e1dfc18c';g.lineWidth=2;for(let i=-240;i<245;i+=85){g.beginPath();g.moveTo(i,side*91);g.lineTo(i,side*61);g.stroke();}
  g.fillStyle='#111c21';g.fillRect(-188,side>0?104:-184,128,80);g.fillStyle='#c7ccbe';g.fillRect(-193,side>0?108:-188,128,76);g.fillStyle='#426b71';g.fillRect(-193,side>0?108:-188,128,12);
  g.fillStyle='#20444d';g.font='900 13px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('АЗС',-129,side*150);
  g.fillStyle='#15262b';g.fillRect(-177,side>0?34:-100,104,66);g.fillStyle='#80a4a4';g.fillRect(-181,side>0?30:-96,104,66);g.fillStyle='#e2e7df';g.fillRect(-181,side>0?30:-96,104,7);
  g.fillStyle='#49746d';for(const dx of [-158,-104]){g.fillRect(dx,side*66-11,13,22);g.fillStyle='#d9dfcf';g.fillRect(dx+2,side*66-8,9,5);g.fillStyle='#49746d';}
  g.restore();
  if(!b.used||highway.rescue?.station===b)drawHighwayTruck(g,b.parked);
  const sx=b.x0+130,sy=branchY(b,sx)+b.side*105;g.fillStyle='#1f5057';g.fillRect(sx-23,sy-13,46,26);g.strokeStyle='#bce3db';g.lineWidth=1.6;g.strokeRect(sx-23,sy-13,46,26);g.fillStyle='#edfff8';g.font='bold 12px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('АЗС',sx,sy);
 }else{
  for(const o of b.objects){g.save();g.translate(o.x,o.y);g.fillStyle='#26392b8e';g.fillRect(-o.w/2+5,-o.h/2+5,o.w,o.h);g.fillStyle=['#b6936f','#a9a5a0','#8e9b89'][o.variant%3];g.fillRect(-o.w/2,-o.h/2,o.w,o.h);g.fillStyle=['#8e503a','#65737c','#777149'][o.variant%3];g.fillRect(-o.w/2,-o.h/2,o.w,o.h/2);g.fillStyle='#ffffff25';g.fillRect(-o.w/2,0,o.w,2);g.fillStyle='#303d40';g.fillRect(o.w*.18,-o.h/2+6,8,10);g.strokeStyle='#acb098';g.lineWidth=1.4;g.strokeRect(-o.w/2-15,-o.h/2-11,o.w+30,o.h+22);g.restore();}
  const x=b.x0+180,y=branchY(b,x)+b.side*105;g.fillStyle='#665030';g.fillRect(x-37,y-13,74,26);g.strokeStyle='#e1d3a8';g.lineWidth=1.6;g.strokeRect(x-37,y-13,74,26);g.fillStyle='#f7e6be';g.font='bold 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('СЪЕЗД',x,y);
 }
}
function drawHighwayBranches(g,x0,x1){
 for(const b of highwayBranches()){if(b.x1<x0-250||b.x0>x1+250)continue;
  g.lineJoin='round';g.lineCap='round';const path=()=>{g.beginPath();for(let x=b.x0;x<=b.x1+1;x+=18){const xx=Math.min(x,b.x1);x===b.x0?g.moveTo(xx,branchY(b,xx)):g.lineTo(xx,branchY(b,xx));}g.lineTo(b.x1,branchY(b,b.x1));};
  path();g.strokeStyle=b.kind==='station'?'#9b9278':'#665f44';g.lineWidth=b.width*2+22;g.stroke();path();g.strokeStyle=b.kind==='station'?'#535b5d':'#9b8054';g.lineWidth=b.width*2;g.stroke();
  if(b.kind==='village'){for(let k=0;k<2;k++){g.beginPath();for(let x=b.x0+60;x<b.x1-40;x+=22){const y=branchY(b,x)+(k?19:-19);x===b.x0+60?g.moveTo(x,y):g.lineTo(x,y);}g.strokeStyle='#6e593c50';g.lineWidth=6;g.stroke();}}
  drawHighwaySite(g,b);
 }
 for(const c of highway.wrecks||[])if(c.x>x0-200&&c.x<x1+200)drawCar(c);
 const r=highway.rescue;if(r){const p=r.runner,a=p.a,stride=Math.sin(r.time*23)*4;g.save();g.translate(p.x,p.y);g.rotate(a);g.fillStyle='#0f171ba8';g.beginPath();g.ellipse(-2,3,9,5,0,0,TAU);g.fill();g.strokeStyle='#334c68';g.lineWidth=4;g.beginPath();g.moveTo(-3,-2);g.lineTo(-8-stride,-5);g.moveTo(-3,2);g.lineTo(-8+stride,5);g.stroke();g.strokeStyle='#b5cbd0';g.lineWidth=3;g.beginPath();g.moveTo(0,-4);g.lineTo(3+stride,-7);g.moveTo(0,4);g.lineTo(3-stride,7);g.stroke();g.fillStyle='#278ca2';g.fillRect(-5,-4,11,8);g.fillStyle='#dcb798';g.beginPath();g.arc(6,0,4,0,TAU);g.fill();g.restore();}
}
function nearHighwayFeature(x,y){return highwayBranches().some(b=>x>b.x0-35&&x<b.x1+35&&(Math.abs(y-branchY(b,clamp(x,b.x0,b.x1)))<b.width+32||b.objects.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+25)));}
