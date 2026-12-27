'use strict';
const SURV_CITY='survival-town-01',SURV_RANGE='survival-range-01';
function survivalCreateMap(isRange){
 const m=blankMap(isRange?'Полигон выживания':'Посёлок · карта 1',isRange?6:8,isRange?5:7),d=mapDims(m);m.id=isRange?SURV_RANGE:SURV_CITY;
 const XY=(x,y)=>({x:x*d.w,y:y*d.h}),object=(type,x,y,role='none',name='',rot=0)=>m.objects.push({id:m.id+'-o'+m.objects.length,type,...XY(x,y),rot,role,name,target:''});
 function road(pts,width,type='asphalt'){const p=pts.map(([x,y])=>XY(x,y)),hw=width/2,hw2=hw*hw;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy,y0=Math.max(0,Math.floor(((a.y<b.y?a.y:b.y)-hw)/MAP_CELL)),y1=Math.min(d.rows-1,Math.floor(((a.y>b.y?a.y:b.y)+hw)/MAP_CELL)),x0=Math.max(0,Math.floor(((a.x<b.x?a.x:b.x)-hw)/MAP_CELL)),x1=Math.min(d.cols-1,Math.floor(((a.x>b.x?a.x:b.x)+hw)/MAP_CELL));for(let y=y0;y<=y1;y++){const py=(y+.5)*MAP_CELL,vy=py-a.y,row=y*d.cols;for(let x=x0;x<=x1;x++){const px=(x+.5)*MAP_CELL,vx=px-a.x,t=clamp((vx*dx+vy*dy)/den,0,1),ex=vx-t*dx,ey=vy-t*dy;if(Math.hypot(ex,ey)<hw)m.cells[row+x]=type;}}}}
 function trees(x,y,rx,ry,n){for(let i=0;i<n;i++){const a=i*2.39996,rad=Math.sqrt((i+.5)/n);object('tree',x+Math.cos(a)*rx*rad,y+Math.sin(a)*ry*rad);}}
 if(isRange){m.cells.fill('asphalt');m.spawn=XY(.18,.69);
  object('building',.18,.15,'fuel','АЗС');object('building',.43,.15,'shop','Магазин');object('bigGarage',.68,.15,'garage','Большой гараж');
  for(let y=9;y<14;y++)for(let x=2;x<7;x++)if(Math.hypot(x-4,y-11)<2.6)m.cells[y*d.cols+x]=x<5?'mud':'water';
  object('column',.47,.58);object('repair',.20,.35);object('repair',.85,.85);
  m.zones=[{id:'scrab',...XY(.53,.30),w:d.w*.43,h:d.h*.33,count:1,strength:1,vision:450},{id:'rammer',...XY(.53,.66),w:d.w*.43,h:d.h*.30,count:1,strength:1,vision:450}];
 }else{
  // User's paper: north tunnel, right-side shop/wooded dirt loop, western fuel,
  // central hospital/parking, southern spawn and second fuel, southeast garage.
  road([[.015,.12],[.26,.13],[.52,.13],[.74,.13],[.97,.12]],155);
  road([[.73,.01],[.73,.13],[.72,.25],[.72,.60],[.79,.77],[.94,.90]],145);
  road([[.12,.14],[.12,.38],[.12,.70],[.12,.87],[.20,.91],[.89,.91]],155);
  road([[.12,.70],[.29,.71],[.54,.71],[.72,.70],[.85,.77]],155);
  road([[.12,.38],[.24,.26],[.36,.23],[.52,.24],[.59,.31],[.64,.39],[.72,.39]],140);
  road([[.59,.13],[.59,.26],[.56,.39],[.55,.53],[.58,.71]],128);
  road([[.72,.33],[.81,.35],[.91,.32],[.94,.41]],90,'dirt');
  road([[.73,.57],[.85,.58],[.94,.55],[.96,.65],[.96,.78],[.94,.90]],98,'dirt');
  for(let y=0;y<d.rows;y++)for(let x=0;x<d.cols;x++){const xx=(x+.5)/d.cols,yy=(y+.5)/d.rows;if(xx>.53&&xx<.70&&yy>.28&&yy<.46)m.cells[y*d.cols+x]='concrete';}
  object('tunnel',.73,.035,'none','Северный тоннель',90);
  for(const [x,y] of [[.57,.075],[.65,.075],[.82,.075],[.90,.075],[.53,.19],[.65,.19],[.76,.19],[.84,.19],[.92,.19],[.39,.52],[.47,.52],[.39,.63],[.47,.63],[.52,.94],[.62,.94],[.72,.94],[.86,.94]])object('house'+(1+m.objects.length%4),x,y);
  for(const [x,y,r] of [[.23,.39,90],[.34,.39,90],[.23,.54,90],[.34,.54,90],[.21,.77,0],[.34,.77,0],[.48,.77,0],[.60,.77,0],[.055,.89,90],[.19,.96,0],[.31,.96,0],[.84,.70,90]])object('flat'+(1+m.objects.length%3),x,y,'none','',r);
  object('building',.085,.32,'fuel','Западная заправка',90);object('building',.79,.94,'fuel','Южная заправка',180);object('building',.90,.31,'shop','Магазин',0);object('building',.94,.83,'garage','Гараж',90);object('building',.61,.51,'hospital','Больница');
  trees(.22,.04,.19,.019,18);trees(.38,.28,.13,.05,20);trees(.43,.42,.066,.05,12);trees(.85,.25,.09,.038,13);trees(.86,.45,.09,.056,19);trees(.61,.61,.06,.046,12);trees(.80,.65,.06,.044,9);trees(.76,.81,.07,.025,9);
  m.spawn=XY(.44,.9);
 }
 return m;
}
function survivalEnsureMaps(){for(const [id,isRange] of [[SURV_CITY,false],[SURV_RANGE,true]]){const existing=userMaps.find(m=>m.id===id);if(!existing)userMaps.push(survivalCreateMap(isRange));else existing.mode='survival';}}
survivalEnsureMaps();
function survivalOptions(){survivalEnsureMaps();return userMaps.filter(m=>m.mode==='survival').map(m=>[m.id,m.name]);}
function survivalRandomZones(m){if(m.id!==SURV_CITY||m.zones.length)return m;const d=mapDims(m),spawn=m.spawn;
 const spots=[[.31,.32],[.66,.28],[.78,.59],[.14,.55],[.84,.79],[.45,.71]].sort(()=>Math.random()-.5);
 m=meClone(m);for(let i=0;i<3;i++){const [x,y]=spots[i],cx=x*d.w,cy=y*d.h;if(Math.hypot(cx-spawn.x,cy-spawn.y)<350)continue;m.zones.push({id:'zone-'+i,x:clamp(cx-240,70,d.w-580),y:clamp(cy-230,70,d.h-540),w:500,h:460,count:1+Math.floor(Math.random()*3),strength:.8+Math.random()*.45,vision:360});}return m;
}
