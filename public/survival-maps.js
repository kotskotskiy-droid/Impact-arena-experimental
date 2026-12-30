'use strict';
const SURV_CITY='survival-town-01',SURV_RANGE='survival-range-01';
function survivalCreateMap(isRange){
 const m=blankMap(isRange?'Полигон выживания':'Посёлок · карта 1',8,isRange?8:7),d=mapDims(m);m.id=isRange?SURV_RANGE:SURV_CITY;
 const XY=(x,y)=>({x:x*d.w,y:y*d.h}),object=(type,x,y,role='none',name='',rot=0)=>m.objects.push({id:m.id+'-o'+m.objects.length,type,...XY(x,y),rot,role,name,target:''});
 function road(pts,width,type='asphalt'){const p=pts.map(([x,y])=>XY(x,y)),hw=width/2,hw2=hw*hw;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy,y0=Math.max(0,Math.floor(((a.y<b.y?a.y:b.y)-hw)/MAP_CELL)),y1=Math.min(d.rows-1,Math.floor(((a.y>b.y?a.y:b.y)+hw)/MAP_CELL)),x0=Math.max(0,Math.floor(((a.x<b.x?a.x:b.x)-hw)/MAP_CELL)),x1=Math.min(d.cols-1,Math.floor(((a.x>b.x?a.x:b.x)+hw)/MAP_CELL));for(let y=y0;y<=y1;y++){const py=(y+.5)*MAP_CELL,vy=py-a.y,row=y*d.cols;for(let x=x0;x<=x1;x++){const px=(x+.5)*MAP_CELL,vx=px-a.x,t=clamp((vx*dx+vy*dy)/den,0,1),ex=vx-t*dx,ey=vy-t*dy;if(Math.hypot(ex,ey)<hw)m.cells[row+x]=type;}}}}
 if(isRange){m.iaRange818=true;m.cells.fill('asphalt');m.spawn=XY(.18,.69);
  object('building',.18,.15,'fuel','АЗС');object('building',.43,.15,'shop','Магазин');object('bigGarage',.68,.15,'garage','Большой гараж');
  for(let y=9;y<14;y++)for(let x=2;x<7;x++)if(Math.hypot(x-4,y-11)<2.6)m.cells[y*d.cols+x]=x<5?'mud':'water';
  for(const [i,target,name] of [[0,'ia-desert-entry','Пустыня · прямая трасса'],[1,'ia-desert-plain','Пустыня · обычная карта'],[2,'ia-desert-city','Город в пустыне']]){object('tunnel',.87,.36+i*.19,'none',name,180);m.objects.at(-1).target=target;}
  object('streetlamp',.53,.48);object('column',.47,.58);object('repair',.20,.35);object('repair',.85,.85);
  m.zones=[{id:'scrab',...XY(.53,.30),w:d.w*.43,h:d.h*.33,count:1,strength:1,vision:450},{id:'rammer',...XY(.53,.66),w:d.w*.43,h:d.h*.30,count:1,strength:1,vision:450}];
 }else{
  // Authored town: no procedural relocation of its buildings or access roads.
  // Coordinates are world units; all junctions and service plots are planned together.
  m.sv716Starter=true;m.v34Vector=true;m.roads=[];
  const pt=(x,y)=>({x,y});
  const street=(points,width=150,type='asphalt',extra={})=>{
   road(points.map(([x,y])=>[x/d.w,y/d.h]),width,type);
   const r={type,width,p:points.map(([x,y])=>pt(x,y)),...extra};m.roads.push(r);return r;
  };
  const place=(type,x,y,role='none',name='',rot=0,extra={})=>{object(type,x/d.w,y/d.h,role,name,rot);return Object.assign(m.objects.at(-1),extra);};
  street([[300,420],[1400,420],[2260,420],[2260,1120],[2260,1820],[300,1820],[300,1120],[300,420]]);
  street([[300,1120],[1400,1120],[2260,1120]]);
  street([[1400,100],[1400,420],[1400,1120]],150);
  // One off-road bypass through the eastern wooded block, away from service courts.
  street([[2260,1120],[2440,1350],[2440,1600],[2260,1820]],80,'dirt');
  place('tunnel',1400,100,'none','Северный тоннель',90,{target:'sv-gen-2'});
  const fuel1=place('building',680,735,'fuel','Западная заправка',180);
  const fuel2=place('building',720,1470,'fuel','Южная заправка',0);
  const shop=place('building',1850,730,'shop','Магазин',0);
  const garage=place('bigGarage',1920,1490,'garage','Гараж · 3 места',0);
  const hospital=place('building',1300,1460,'hospital','Больница',180);
  const access=(o,pts,w)=>street(pts,w,'asphalt',{access:true,owner:o.id});
  // Two separate, marked connections onto each station, at its front edge.
  for(const x of [530,830])access(fuel1,[[x,420],[x,545]],94);
  for(const x of [570,870])access(fuel2,[[x,1820],[x,1655]],94);
  access(shop,[[1850,1120],[1850,955]],100);
  street([[1690,955],[2010,955]],174,'asphalt',{parking:true,owner:shop.id});
  access(shop,[[1850,827],[1850,880]],44);
  access(garage,[[1920,1820],[1920,1640]],150);
  access(hospital,[[1300,1120],[1300,1260]],110);
  street([[1160,1260],[1440,1260]],132,'asphalt',{parking:true,owner:hospital.id});
  access(hospital,[[1300,1335],[1300,1310]],44);
  const house=(type,x,y,rot,edge)=>{
   const o=place(type,x,y,'none','',rot,{sv713Yard:true});
   const a=rot*Math.PI/180,dist=MAP_OBJECTS[type][1]*.62+20;
   const end=[x-Math.sin(a)*dist,y+Math.cos(a)*dist];
   street([edge,end],52,'asphalt',{access:true,owner:o.id,driveway:true,sv716Driveway:true});
  };
  for(const [i,x] of [550,820,1090,1700,1970].entries())house('house'+(i%4+1),x,180,0,[x,345]);
  for(const [i,x] of [550,820,1120,1465,1770,2050].entries())house('house'+(i%4+1),x,2050,180,[x,1895]);
  house('house2',1110,650,270,[1325,650]);house('house3',1110,940,270,[1325,940]);
  // Houses not facing a road do not get a fake driveway or yard.
  place('flat2',1640,1680,'none','',90);
  // Green areas are off street and outside all service footprints and yards.
  for(const [x,y] of [[115,180],[115,300],[115,650],[115,830],[120,1000],[115,1310],[110,1510],[115,1690],[115,2020],[2430,175],[2440,310],[2440,620],[2440,860],[2030,540],[2150,570],[2060,730],[2160,820],[2130,1480],[2100,1630],[405,1980],[1100,1670],[1435,1660],[1600,1440],[1590,1570],[995,1480]])place('tree',x,y);
  for(const [f,x,y] of [['law',1770,420],['snp',300,720],['scav',2260,1240],['wander',600,1120]])m.zones.push({id:'faction-'+f,faction:f,x:x-15,y:y-15,w:30,h:30,count:1,strength:1,vision:440,home:pt(x,y)});
  m.spawn=pt(1920,1490);

 }
 return m;
}
function survivalEnsureMaps(){for(const [id,isRange] of [[SURV_CITY,false],[SURV_RANGE,true]]){let existing=userMaps.find(m=>m.id===id);if(existing&&(isRange?!existing.iaRange818:!existing.sv716Starter)){const at=userMaps.indexOf(existing);existing=survivalCreateMap(isRange);userMaps[at]=existing;}if(!existing)userMaps.push(survivalCreateMap(isRange));else existing.mode='survival';if(isRange){const m=existing||userMaps.at(-1);if(!m.objects.some(o=>o.role==='specStation')){const d=mapDims(m);m.objects.push({id:SURV_RANGE+'-spec',type:'building',x:d.w*.46,y:d.h*.85,rot:0,role:'specStation',name:'Станция спека',target:''});}if(!m.objects.some(o=>o.role==='events')){const d=mapDims(m);m.objects.push({id:SURV_RANGE+'-events',type:'building',x:d.w*.85,y:d.h*.80,rot:0,role:'events',name:'Испытания событий',target:''});}if(!m.objects.some(o=>o.role==='meteo')){const d=mapDims(m);m.objects.push({id:SURV_RANGE+'-meteo',type:'building',x:d.w*.85,y:d.h*.15,rot:0,role:'meteo',name:'Метеостанция',target:''});}}}}
survivalEnsureMaps();
function survivalOptions(){survivalEnsureMaps();return userMaps.filter(m=>m.mode==='survival').map(m=>[m.id,m.name]);}
