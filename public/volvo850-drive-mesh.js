/* Volvo 850 estate — independent geometry from the supplied four-view drawing.
 * Coordinates: +X nose, +Y vehicle left, +Z height above road; game units.
 * Side drawing: 1273px long, axle centres 300/1018, ground 1006.
 * Upper skin traced in plan first. Geometry, not a photograph or sprite.
 */
(function(root) {
'use strict';
const X=p=>(p-658.5)*94.2/1273, Z=p=>(1006-p)*94.2/1273;
const axles=[X(300),X(1018)], tireR=Z(918), wheelY=14.65, lift=1.5;
const PI=Math.PI, mix=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const add=(a,b)=>a.map((n,i)=>n+b[i]), sub=(a,b)=>a.map((n,i)=>n-b[i]), mul=(a,b)=>a.map(n=>n*b);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=v=>mul(v,1/(Math.hypot(...v)||1));
const parse=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function interp(table,x) {
 if(x<=table[0][0])return table[0][1];
 for(let i=1;i<table.length;i++)if(x<=table[i][0])return mix(table[i-1][1],table[i][1],(x-table[i-1][0])/(table[i][0]-table[i-1][0]));
 return table.at(-1)[1];
}
// Material values: rgb, paint multiplier flag, gloss, self illumination.
const M={
 paint:[1,1,1,1,.69,0], bevel:[.87,.87,.87,1,.59,0], under:[.25,.27,.28,0,.04,0],
 rubber:[.075,.087,.093,0,.08,0], tread:[.105,.115,.119,0,.08,0], groove:[.036,.043,.046,0,.03,0],
 seal:[.048,.066,.073,0,.22,0], trim:[.135,.154,.164,0,.23,0], trimEdge:[.24,.26,.27,0,.35,0],
 glass:[.142,.205,.235,0,.86,0], glassEdge:[.095,.139,.162,0,.73,0], glassHighlight:[.21,.28,.31,0,.92,0],
 chrome:[.64,.69,.71,0,.81,0], chromeDark:[.35,.39,.40,0,.65,0], rim:[.70,.73,.74,0,.58,0], disc:[.245,.255,.25,0,.34,0],
 dark:[.041,.05,.054,0,.08,0], head:[.74,.79,.80,0,.75,.15], headTop:[.48,.57,.60,0,.78,.15], lensRib:[.37,.45,.48,0,.75,.10], headFlute:[.55,.61,.62,0,.66,.075],
 amber:[.85,.39,.08,0,.63,.02], amberDark:[.56,.24,.055,0,.62,0],
 red:[.69,.065,.055,0,.71,.11], redDark:[.38,.027,.031,0,.66,.045],
 reverse:[.72,.78,.76,0,.65,0], plate:[.81,.83,.79,0,.32,0],
 rail:[.16,.19,.20,0,.4,0], line:[.06,.093,.101,0,.18,0],
 defrost:[.38,.42,.38,0,.31,0], brake:[.32,.33,.32,0,.23,0]
};
function makeBuilder(indexed=false,detail=1,minDetail=16){
 let data=[],indices=[],cache=indexed?new WeakMap():null;
 function emit(p,n,m){
  if(cache){
   let key=cache.get(p);
   if(key&&key.n===n&&key.m===m){indices.push(key.i);return}
   let i=data.length/12;cache.set(p,{n,m,i});indices.push(i)
  }
  data.push(...p,...n,...m)
 }
 function quad(p,n,m,flip=false) {const ids=flip?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(let i of ids)emit(p[i],n[i],m)}
 function tri(a,b,c,m,desired){let n=norm(cross(sub(b,a),sub(c,a)));if(desired&&dot(n,desired)<0)n=mul(n,-1);for(let p of [a,b,c])emit(p,n,m)}
 function surface(nu,nv,fn,m,want){
  if(nu>16)nu=Math.max(minDetail,Math.ceil(nu*detail));if(nv>16)nv=Math.max(minDetail,Math.ceil(nv*detail));
  const p=[],ns=[],ms=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(fn(i/nu,j/nv));ms.push(typeof m==='function'?m(i/nu,j/nv,p.at(-1)):m)}
  const at=(i,j)=>p[clamp(i,0,nu)*(nv+1)+clamp(j,0,nv)];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
   let n=norm(cross(sub(at(i+1,j),at(i-1,j)),sub(at(i,j+1),at(i,j-1))));
   let w=typeof want==='function'?want(i/nu,j/nv,at(i,j)):want;
   if(w&&dot(n,w)<0)n=mul(n,-1);
   if(Math.hypot(...n)<.01)n=norm(w||[0,0,1]);
   ns.push(n)
  }
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){let k=i*(nv+1)+j, ids=[k,k+nv+1,k+nv+2,k+1];for(let t of [0,1,2,0,2,3]){const k=ids[t];emit(p[k],ns[k],ms[k])}}
 }
 function polygon(points,m,desired) {for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],m,desired)}
 // Small swept bead, exterior trim or handle, actually in 3D.
 function tube(points,r,m,sides=8){
  for(let i=0;i<points.length-1;i++){
   let a=points[i],b=points[i+1],d=norm(sub(b,a));if(Math.hypot(...d)<.01)continue;
   let e=norm(cross(d,Math.abs(d[2])>.85?[0,1,0]:[0,0,1])),f=norm(cross(d,e));
   surface(1,sides,(u,v)=>add(add(mix3(a,b,u),mul(e,r*Math.cos(v*2*PI))),mul(f,r*Math.sin(v*2*PI))),m,(u,v)=>add(mul(e,Math.cos(v*2*PI)),mul(f,Math.sin(v*2*PI))));
  }
 }
 function finish(){let vertices=new Float32Array(data);return indexed?{vertices,indices:new Uint32Array(indices)}:vertices}
 return {surface,polygon,tri,tube,finish};
}
const mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const sample=(a,b,n,fn)=>Array.from({length:n+1},(_,i)=>fn(mix(a,b,i/n)));
// PLAN-FIRST 850 SHELL. Each XY control point below was traced from the
// original 1333x1536 drawing's bottom orthographic view. The side drawing
// supplies only heights, wheel centres and door/arch details.
const PX=p=>(p-658)*94.2/1200, PY=q=>q*36.11/460, SX=p=>22+(p-58)*1273/1200, SP=p=>58+(p-22)*1200/1273;
const pw=[[87,208],[98,211],[125,214],[180,219],[235,224],[285,228],[350,230],[450,230],[600,230],[720,230],[780,228],[825,226],[880,224],[925,227],[975,230],[1020,230],[1075,224],[1120,219],[1160,213],[1193,205],[1210,200],[1228,194]];
function curve(table,x){
 if(x<=table[0][0])return table[0][1];if(x>=table.at(-1)[0])return table.at(-1)[1];
 let i=1;while(x>table[i][0])i++;
 const [a,y]=table[i-1],[c,z]=table[i],s=(z-y)/(c-a),t=(x-a)/(c-a);
 let prev=i>1?(y-table[i-2][1])/(a-table[i-2][0]):s,next=i<table.length-1?(table[i+1][1]-z)/(table[i+1][0]-c):s;
 const slope=(a,b)=>a*b<=0?0:2*a*b/(a+b);
 const m=slope(prev,s)*(c-a),n=slope(next,s)*(c-a);
 return (2*t*t*t-3*t*t+1)*y+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*z+(t*t*t-t*t)*n
}
const Wp=x=>curve(pw,x), W=x=>PY(Wp(SP(x)));
const beltTable=[[44,751],[80,751],[180,752],[340,754],[520,758],[675,761],[825,764],[882,767],[925,772],[1018,782],[1090,790],[1170,800],[1235,807],[1262,808]];
const sillTable=[[44,910],[95,917],[180,925],[380,941],[450,944],[820,944],[905,942],[1105,937],[1200,930],[1262,921]];
const belt=x=>Z(curve(beltTable,x)),sill=x=>Z(curve(sillTable,x));
const wheelPx=[300,1018],archRpx=106,archTopPx=[805,801];
function archBottom(x){let z=sill(x);for(let i=0;i<2;i++){let d=(x-wheelPx[i])/archRpx;if(Math.abs(d)<=1)z=Math.max(z,mix(sill(x),Z(archTopPx[i]),Math.sqrt(Math.max(0,1-d*d))))}return z}
function sideWidth(x,z){
 let t=clamp((z-sill(x))/(belt(x)-sill(x)),0,1);
 // Shoulder sits slightly in from maximum outline; rocker tucks in.
 return W(x)-curve([[0,1.02],[.12,.52],[.42,.15],[.67,0],[.85,.10],[1,.37]],t);
}
function sideP(x,z,s,off=0){return [X(x),s*(sideWidth(x,z)+off),z]}
const rearEdgeX=f=>curve([[0,89],[.35,89],[.69,90],[.86,92],[.95,96],[1,103]],Math.abs(f));
const frontEdgeX=f=>curve([[0,1226],[.23,1225],[.39,1221],[.50,1214],[.68,1209],[.84,1203],[.94,1198],[1,1193]],Math.abs(f));
const rearOuter=f=>curve([[0,58],[.45,59],[.74,61],[.90,64],[.97,70],[1,89]],Math.abs(f));
const frontOuter=f=>curve([[0,1258],[.23,1256],[.45,1251],[.64,1243],[.81,1235],[.94,1229],[1,1212]],Math.abs(f));
function deckZ(x,q){
 let sp=SX(x),f=clamp(Math.abs(q)/Wp(x),0,1),base=belt(sp);
 const hood=Z(curve([[40,746],[170,747],[650,751],[845,748],[905,745],[945,748],[1018,754],[1100,765],[1170,777],[1240,792],[1295,803]],sp));
 let z=mix(base,Math.max(base,hood),1-Math.pow(f,3.4));
 if(x>900){
  const line=curve([[905,140],[955,132],[1030,120],[1110,106],[1180,94],[1208,89]],x);
  const w=clamp((x-900)/35,0,1)*clamp((1232-x)/25,0,1);
  z+=w*(.23*Math.exp(-Math.pow((Math.abs(q)-line-6)/13,2))+.14*(1-f*f));
 }
 return z
}
function deckP(x,q,off=0){return [PX(x),PY(q),deckZ(x,q)+off]}
function deckGrid(u,f,off=0){let x=mix(rearEdgeX(f),frontEdgeX(f),u);return deckP(x,f*(Wp(x)-4.85),off)}
const edge=(front,f)=>deckGrid(front?1:0,f);
const edgeSxA=SX(rearEdgeX(1)),edgeSxB=SX(frontEdgeX(1));
const paintShade=(a,g=.67)=>[a,a,a,1,g,0];
const roofRear=f=>curve([[0,169],[.65,167],[1,165]],Math.abs(f));
const roofFront=f=>curve([[0,740],[.35,738],[.65,730],[.85,720],[1,710]],Math.abs(f));
const roofQ=x=>curve([[165,164],[240,165],[420,166],[585,165],[680,164],[710,162],[740,162]],x);
function roofP(u,f,off=0){
 let x=mix(roofRear(f),roofFront(f),u),q=f*roofQ(x);
 let z=Z(curve([[165,633],[275,629],[495,629],[630,630],[710,636],[740,637]],x))+.62*(1-Math.pow(Math.abs(f),2.7));
 return [PX(x),PY(q),z+off]
}
function windshieldP(t,f,off=0){
 const rear=roofP(1,f),q0=rear[1]/PY(1);
 let x=curve([[0,925],[.38,922],[.66,910],[.83,889],[.94,873],[1,858]],Math.abs(f)),q=f*201;
 const base=deckP(x,q);
 let point=mix3(rear,base,t);
 point[2]+=.30*Math.sin(t*PI)*(1-.22*f*f)+off;
 return point
}
function rearGlassP(t,f,off=0){
 const roof=roofP(0,f),x=curve([[0,94],[.65,95],[.9,99],[1,103]],Math.abs(f)),q=f*(Wp(x)-5);
 const bottom=deckP(x,q);
 let p=mix3(bottom,roof,t);
 p[2]+=.22*Math.sin(t*PI)*(1-f*f)+off;
 return p
}
// Boundaries used by both the top glass and side surfaces, sampled from
// exactly the same edges; no separate "top texture" available to leave gaps.
function cabEdge(x){
 let p;
 if(x<165){
  let a=rearGlassP(0,1),c=rearGlassP(1,1),t=clamp((PX(x)-a[0])/(c[0]-a[0]),0,1);p=rearGlassP(t,1)
 }else if(x<=710){p=roofP((x-165)/(710-165),1)}
 else {let a=windshieldP(0,1),c=windshieldP(1,1),t=clamp((PX(x)-a[0])/(c[0]-a[0]),0,1);p=windshieldP(t,1)}
 return {q:p[1]/PY(1),z:p[2]}
}
function cabSideP(x,q,s,off=0){
 const top=cabEdge(x),out=Wp(x)-4.85;
 const qend=clamp(curve([[103,206],[150,211],[350,213],[600,213],[750,212],[850,205]],x),Math.min(out,top.q+3),out);
 let t=clamp((q-top.q)/Math.max(.01,qend-top.q),0,1);
 let t1=curve([[0,0],[.16,.075],[.58,.55],[.90,.91],[1,.975]],t);
 if(q>qend)t1=mix(.975,1,clamp((q-qend)/Math.max(.01,out-qend),0,1));if(q>=out-.001)t1=1;
 const z=mix(top.z,deckZ(x,out),t1)+.07*Math.sin(t1*PI);
 return [PX(x),s*PY(q),z+off]
}
function sideGlassPoint(x,q,s,off){
 const p=cabSideP(x,q,s,0),a=cabSideP(x-.3,q,s),c=cabSideP(x+.3,q,s),d=cabSideP(x,q-.3,s),e=cabSideP(x,q+.3,s);
 let n=norm(cross(sub(c,a),sub(e,d)));if(n[2]<0)n=mul(n,-1);if(Math.abs(n[2])<.1&&n[1]*s<0)n=mul(n,-1);
 return add(p,mul(n,off))
}
function glassMat(u,v){
 // Optical tint and gentle sky reflection across the pane, not texture cracks.
 let reflection=.065*Math.exp(-Math.pow((v-.30)/.28,2))+.025*(1-u);
 let dark=1-.25*Math.pow(Math.abs(2*v-1),4)-.12*Math.pow(u,5);
 return [.13*dark+reflection,.19*dark+reflection,.225*dark+reflection,0,.88,0]
}
function roofMat(u,v){
 let f=Math.abs(2*v-1),a=.76+.24*(1-Math.pow(f,2.6))+
  .105*Math.exp(-Math.pow((v-.28)/.16,2))-.05*(Math.exp(-u*15)+Math.exp(-(1-u)*15));
 return paintShade(a,.79)
}
function hoodMat(u,v,p){
 let f=Math.abs(2*v-1),x=p[0]/(94.2/1200)+658,q=Math.abs(p[1]/PY(1));
 let a=.80+.21*(1-Math.pow(f,2.6))+.08*Math.exp(-Math.pow((v-.27)/.18,2));
 if(x>900){
  let ridge=curve([[905,140],[955,132],[1030,120],[1110,106],[1180,94],[1208,89]],x),d=q-ridge;
  a+=.07*Math.exp(-Math.pow((d-8)/8,2))-.075*Math.exp(-Math.pow(d/3.0,2));
  if(d>0)a-=.035;
 }
 return paintShade(a,.78)
}
function drawPlanShell(b){
 // Solid lower body with true openings. The wheel arch is only one boundary.
 for(let s of [-1,1]){
  b.surface(220,8,(u,v)=>{let x=mix(edgeSxA,edgeSxB,u);return sideP(x,mix(archBottom(x),belt(x),v),s)},M.paint,[0,s,0]);
  for(let i=0;i<2;i++){
   const center=wheelPx[i];
   b.surface(64,3,(u,v)=>{let x=center+archRpx*Math.cos(PI*(1-u)),z=archBottom(x)+v*.43;return sideP(x,z,s,.028+.10*Math.sin(v*PI))},M.paint,[0,s,.2]);
   b.surface(64,4,(u,v)=>{let x=center+archRpx*Math.cos(PI*(1-u)),z=archBottom(x);return [X(x),s*mix(sideWidth(x,z),10.4,v),z-.15*Math.sin(v*PI)]},M.dark,[0,0,-1])
  }
  // Under-floor returns share the outer sill and interior floor, not a floating sheet.
  for(let [a,c] of [[edgeSxA,194],[406,912],[1124,edgeSxB]]){
   if(c<=a)continue;
   b.surface(36,5,(u,v)=>{let x=mix(a,c,u),z=sill(x);return [X(x),s*mix(sideWidth(x,z),10.4,v),mix(z,4.1,v)]},M.bevel,[0,0,-1])
  }
 }
 b.surface(70,8,(u,v)=>[mix(X(edgeSxA),X(edgeSxB),u),mix(-10.4,10.4,v),4.1],M.under,[0,0,-1]);
 // Body shoulder, painted *before* the upper cabin is joined to it.
 b.surface(190,44,(u,v)=>deckGrid(u,2*v-1),hoodMat,[0,0,1]);
 // End fascia closes to the same plan edge: no seam between bonnet and nose.
 for(let front of [false,true]){
  let sg=front?1:-1;
  b.surface(60,16,(u,v)=>{
   let p=edge(front,2*u-1);let x=SX(p[0]/(94.2/1200)+658);
   return [p[0],p[1],mix(sill(x),p[2],v)]
  },M.paint,[sg,0,0])
 }
 // Roof, windscreen, rear screen and two side faces share their geometric edges.
 b.surface(96,44,(u,v)=>roofP(u,2*v-1),roofMat,[0,0,1]);
 b.surface(70,44,(u,v)=>windshieldP(u,2*v-1),M.paint,[0,0,1]);
 b.surface(50,40,(u,v)=>rearGlassP(u,2*v-1),M.paint,[0,0,1]);
 for(let s of [-1,1])b.surface(152,18,(u,v)=>{
  let x=mix(103,858,u),top=cabEdge(x),q=mix(top.q,Wp(x)-4.85,v);
  return cabSideP(x,q,s)
 },M.paint,[0,s,1])
}
// Flat UV strips give a continuous, thin seam with a shadowed bevel. Unlike
// many short cylinders, they cannot break into a dashed line seen from above.
function planStrip(b,side,points,width,fn,mat,offset=.12){
 const n=points.length;
 b.surface(Math.max(16,n*8),3,(u,v)=>{
  let p=u*(n-1),i=Math.min(n-2,Math.floor(p)),f=p-i;
  let x=mix(points[i][0],points[i+1][0],f),q=mix(points[i][1],points[i+1][1],f);
  let a=points[i],c=points[i+1],dx=c[0]-a[0],dy=c[1]-a[1],len=Math.hypot(dx,dy)||1,r=(2*v-1)*width;
  return fn(x-r*dy/len,q+r*dx/len,side,offset)
 },mat,[0,side,.7])
}
function crownPatch(b,fn,t0,t1,f0,f1,m,off){
 b.surface(72,40,(u,v)=>fn(mix(t0,t1,u),mix(f0,f1,v),off),m,[0,0,1])
}
function sideWindow(b,s,outer,inner){
 // Each array gives the traced left/right x boundaries at each plan-view q.
 for(let [rows,mat,off] of [[outer,M.seal,.105],[inner,glassMat,.17]]){
  const q0=rows[0][0],q1=rows.at(-1)[0];
  b.surface(22,37,(u,v)=>{
   let q=mix(q0,q1,u),l=interp(rows.map(r=>[r[0],r[1]]),q),r=interp(rows.map(r=>[r[0],r[2]]),q);
   return sideGlassPoint(mix(l,r,v),q,s,off)
  },mat,[0,s,1])
 }
}
function planCabinDetails(b){
 // The exact curved boundaries of the windshield traced in plan view.
 crownPatch(b,windshieldP,.009,.993,-.976,.976,M.seal,.10);
 crownPatch(b,windshieldP,.044,.944,-.934,.934,glassMat,.16);
 // Dark cowl at the foot of the glass: part of the actual windscreen assembly.
 crownPatch(b,windshieldP,.909,.968,-.926,.926,M.trim,.205);
 // Wipers follow the glass plane; two smooth dark bars, not cracks.
 for(let s of [-1,1]){
  b.tube([windshieldP(.919,s*.76,.25),windshieldP(.855,s*.45,.25),windshieldP(.846,s*.12,.25)],.070,M.seal,8)
 }
 // Thin, dark tailgate glass beneath the shaped spoiler.
 crownPatch(b,rearGlassP,.055,.977,-.86,.86,M.seal,.10);
 crownPatch(b,rearGlassP,.10,.94,-.817,.817,glassMat,.165);
 // Spoiler profile traced at x=96...156, with the curved centre cut-in.
 function spoiler(u,f,off=0){
  let a=Math.abs(f),x0=curve([[0,96],[.72,96],[.91,100],[1,112]],a),x1=curve([[0,127],[.60,128],[.78,140],[.88,155],[1,153]],a);
  let x=mix(x0,x1,u),q=f*164;
  let z=Z(629)-.23*f*f+.20*Math.sin(u*PI);
  return [PX(x),PY(q),z+off]
 }
 b.surface(28,54,(u,v)=>spoiler(u,2*v-1),roofMat,[0,0,1]);
 b.surface(28,54,(u,v)=>spoiler(u,2*v-1,-.52),M.bevel,[0,0,-1]);
 for(let t of [0,1])b.surface(1,54,(u,v)=>spoiler(t,2*v-1,-.52*u),M.paint,[t?1:-1,0,0]);
 for(let s of [-1,1]){
  b.surface(28,3,(u,v)=>spoiler(u,s,-.52*v),M.paint,[0,s,0]);
  // Solid mounts join spoiler to roof; only rear glass lies underneath.
  b.surface(14,12,(u,v)=>{let x=mix(143,170,u),q=s*mix(143,163,v);let z=mix(Z(629)-.48,roofP(.01,s*.95)[2],u);return [PX(x),PY(q),z]},M.paint,[0,0,1]);
  sideWindow(b,s,[[170,162,377],[174,158,375],[207,147,353],[212,149,350]],[[174,167,368],[178,163,366],[203,152,349],[207,154,347]]);
  sideWindow(b,s,[[170,394,564],[174,391,565],[207,374,575],[213,376,573]],[[174,399,558],[178,396,559],[203,380,568],[209,382,567]]);
  sideWindow(b,s,[[171,582,706],[175,579,717],[187,587,748],[203,599,793],[212,606,802]],[[175,587,705],[179,585,715],[187,592,746],[202,603,785],[207,609,793]]);
  // Black window surrounds and painted pillars: all following traced top contours.
  planStrip(b,s,[[140,217],[375,221],[575,221],[740,220],[817,216]],1.0,(x,q,s,off)=>sideGlassPoint(x,q,s,off),M.trim,.10);
  // Roof gutter and rail with a continuous, low rounded cross-section.
  b.surface(112,7,(u,v)=>{
   let x=mix(167,706,u),f=s*mix(.925,.984,v),r=roofP(clamp((x-roofRear(f))/(roofFront(f)-roofRear(f)),0,1),f,.09);
   return r
  },M.seal,[0,0,1]);
  b.surface(100,8,(u,v)=>{
   let x=mix(176,683,u),q=s*(155+2*(2*v-1)),f=q/roofQ(x);
   let r=roofP(clamp((x-roofRear(f))/(roofFront(f)-roofRear(f)),0,1),f,.30+.27*Math.sin(v*PI)*Math.sin(u*PI));
   return r
  },M.rail,[0,0,1]);
  // The rail supports are actual dark rubbers at three positions.
  for(let x of [185,390,665]){
   b.surface(6,6,(u,v)=>{
    let px=x+mix(-9,9,u),f=s*mix(.929,.977,v);
    return roofP(clamp((px-roofRear(f))/(roofFront(f)-roofRear(f)),0,1),f,.18)
   },M.trim,[0,0,1])
  }
 }
}
function planBodyDetails(b){
 for(let s of [-1,1]){
  // Simple accurate side shutlines, handles and protective rub strip.
  for(let x of [357,587,865]){
   b.surface(20,2,(u,v)=>sideP(x+(2*v-1)*.8,mix(archBottom(x)+.4,belt(x)-.16,u),s,.085),M.line,[0,s,0])
  }
  for(let x of [390,620]){
   let z=Z(x===390?778:780);
   b.surface(18,5,(u,v)=>sideP(x-27+54*u,z+(v*2-1)*.26*Math.sqrt(Math.max(.04,1-Math.pow(2*u-1,6))),s,.10),M.trim,[0,s,0]);
   b.tube([sideP(x-21,z+.06,s,.20),sideP(x+18,z+.06,s,.20)],.155,M.paint,8)
  }
  for(let [a,c] of [[edgeSxA,202],[397,921],[1115,edgeSxB]]){
   if(c<=a)continue;
   b.surface(72,4,(u,v)=>{
    let x=mix(a,c,u),z=Z(mix(855+(x-44)*.009,842+(x-44)*.01,v));
    return sideP(x,Math.min(belt(x)-.22,Math.max(z,archBottom(x)+.14)),s,.075+.06*Math.sin(v*PI))
   },M.trim,[0,s,0])
  }
  if(s===1){
   let path=[[198,765],[246,765],[250,770],[250,800],[246,805],[198,805],[195,800],[195,770],[198,765]];
   b.tube(path.map(([x,y])=>sideP(x,Z(y),s,.07)),.043,M.line,5)
  }
  // Bonnet seam exactly follows the two lines on the top drawing (x904,q140
  // to x1210,q89). Subtle rounded crease, no dotted line.
  planStrip(b,s,[[905,140],[955,132],[1030,120],[1110,106],[1180,94],[1208,89]],1.05,(x,q,s,off)=>deckP(x,s*q,off),M.line,.10);
  // Mirror outline is elongated outwards, not a round blob in plan view.
  const c=[PX(800),s*PY(238),Z(750)],ang=s*.27;
  b.tube([sideP(SX(817),Z(764),s,.07),[PX(807),s*PY(225),Z(754)],c],.25,M.trim,8);
  const spow=(x,n)=>Math.sign(x)*Math.pow(Math.abs(x),n);
  function mir(u,v,off=0){
   let a=u*2*PI,t=PI*(v-.5),x=.77*spow(Math.cos(t),.58)*spow(Math.cos(a),.58)+off,y=1.59*spow(Math.cos(t),.58)*spow(Math.sin(a),.58),z=.85*spow(Math.sin(t),.58);
   return [c[0]+x*Math.cos(ang)-y*Math.sin(ang),c[1]+x*Math.sin(ang)+y*Math.cos(ang),c[2]+z]
  }
  b.surface(30,18,(u,v)=>mir(u,v),M.paint,(u,v,p)=>sub(p,c));
  b.surface(16,16,(u,v)=>mir(mix(.40,.60,v),mix(.30,.70,u),-.07),M.glassHighlight,[-1,0,0])
 }
}
function capP(front,f,z,off=0){
 const p=edge(front,f);return [p[0]+(front?1:-1)*off,p[1],Math.min(p[2]-.03,z)]
}
// One continuous rounded bumper skin. Top ring is traced between the
// inner and outer plan outline; its ends meet the side panels and fascia.
function planBumper(b,front){
 const sg=front?1:-1,top=front?Z(858):Z(833),bot=front?Z(946):Z(918),outer=front?frontOuter:rearOuter;
 function ring(f,t,off=0){
  const p=edge(front,f),xo=outer(f),qo=(front?202:208)*f;
  return [mix(p[0],PX(xo),t)+sg*off,PY(mix(p[1]/PY(1),qo,t)),top+.17*Math.sin(t*PI)+.05*(1-f*f)]
 }
 function face(f,t,off=0){
  let p=ring(f,1),r=curve([[0,.72],[.12,.25],[.38,0],[.75,0],[.93,.11],[1,0]],t)
  return [p[0]-sg*r+sg*off,p[1]*(1-.025*(1-t)),mix(bot,top,t)]
 }
 b.surface(68,14,(u,v)=>ring(2*u-1,v),paintShade(.83,.65),[0,0,1]);
 b.surface(68,3,(u,v)=>{let p=ring(2*u-1,mix(.0,.075,v));p[2]+=.09;return p},M.seal,[0,0,1]);
 if(front)b.surface(30,4,(u,v)=>{let p=ring(mix(-.355,.355,u),mix(.075,.16,v));p[2]+=.075;return p},M.chromeDark,[0,0,1]);
 for(let [a,c,m] of [[0,.14,M.bevel],[.14,.74,M.paint],[.74,.93,M.trim],[.93,1,M.paint]]){
  b.surface(70,10,(u,v)=>face(2*u-1,mix(a,c,v)),m,[sg,0,0])
 }
 // Lower return closes the bumper underside into the actual shell.
 b.surface(68,8,(u,v)=>{let q=face(2*u-1,0);const e=edge(front,2*u-1);return [mix(q[0],e[0]-sg*1.0,v),mix(q[1],e[1]*.95,v),mix(bot,sill(SX(e[0]/(94.2/1200)+658)),v)]},M.bevel,[0,0,-1]);
 // Curved corner and side return, joined to the lower body, not a separate box.
 for(let s of [-1,1]){
  const ex=front?frontEdgeX(1):rearEdgeX(1);
  for(let [a,c,m] of [[0,.14,M.bevel],[.14,.74,M.paint],[.74,.93,M.trim],[.93,1,M.paint]]){
   b.surface(30,8,(u,v)=>{
    let t=mix(a,c,v),p=face(s,t),x=PX(ex),z=mix(p[2],Math.max(p[2],sill(SX(ex))),u),q=sideP(SX(ex),z,s,.025);
    return [mix(p[0],x,u),mix(p[1],q[1],u),z]
   },m,[0,s,0])
  }

  // A molded bumper continues along the actual fender surface. It doesn't
  // protrude beyond the traced shoulder; the sub-millimetric offset is only
  // a depth-safe material layer over the same continuous lower skin.
  const near=front?1096:221;
  for(let [a,c,m] of [[0,.14,M.bevel],[.14,.74,M.paint],[.74,.93,M.trim],[.93,1,M.paint]]){
   b.surface(42,6,(u,v)=>{
    let sx=SX(mix(ex,near,u)),t=mix(a,c,v),z=Math.max(sill(sx)+.015,mix(bot,top,t));
    let p=sideP(sx,z,s,.085+.03*Math.sin(u*PI));return p
   },m,[0,s,0])
  }

 }
 return face
}
function facePatch(b,front,a,c,lo,hi,mat,off=.10){
 b.surface(32,12,(u,v)=>{
  let f=mix(a,c,u),r=Math.pow(Math.abs(2*u-1),8);
  return capP(front,f,mix(lo+.10*r,hi-.10*r,v),off)
 },mat,[front?1:-1,0,0])
}
function planFront(b,face){
 // Traced full rectangular headlamps end at the plan body edge. The top
 // lens is a narrow, bent strip which continues the front lens.
 facePatch(b,true,-.385,.385,11.10,15.24,M.seal,.065);
 facePatch(b,true,-.369,.369,11.34,15.02,M.chrome,.125);
 facePatch(b,true,-.350,.350,11.60,14.78,M.dark,.17);
 for(let f=-.335;f<=.335;f+=.024)b.tube([capP(true,f,11.76,.21),capP(true,f,14.62,.21)],.057,M.chromeDark,6);
 b.tube([capP(true,-.32,11.82,.25),capP(true,.32,14.62,.25)],.14,M.chrome,8);
 for(let s of [-1,1]){
  facePatch(b,true,s*.393,s*.975,11.48,14.68,M.seal,.07);
  facePatch(b,true,s*.412,s*.865,11.69,14.52,M.head,.135);
  facePatch(b,true,s*.868,s*.962,11.68,14.49,M.amber,.14);
  for(let i=0;i<19;i++){let f=s*(.426+i*.022);b.tube([capP(true,f,11.82,.18),capP(true,f,14.39,.18)],.025,M.headFlute,5)}
  // In plan: q=89..199, lens inner boundary x≈1184..1208. End
  // points have tapered radii, as in the orthographic drawing.
  function lens(t,v,off){
   let f=s*mix(.445,.98,t),p=edge(true,f),x=p[0]/(94.2/1200)+658,q=p[1]/PY(1),width=curve([[0,2],[.07,12],[.23,17],[.72,18],[.92,15],[1,5]],t);
   return deckP(x-width*(1-v),q,off)
  }
  b.surface(70,10,(u,v)=>lens(u,v,.105),M.seal,[0,0,1]);
  b.surface(60,8,(u,v)=>lens(mix(.035,.91,u),mix(.14,.91,v),.17),M.headTop,[0,0,1]);
  b.surface(16,8,(u,v)=>lens(mix(.91,.99,u),mix(.14,.91,v),.19),M.amber,[0,0,1]);
  for(let t of [.14,.25,.36,.47,.58,.69,.80]){
   b.surface(2,6,(u,v)=>lens(t+(u-.5)*.008,mix(.17,.88,v),.208),M.lensRib,[0,0,1])
  }
 }
 const patch=(a,c,lo,hi,m,off=.12)=>b.surface(30,10,(u,v)=>face(mix(a,c,u),mix(lo,hi,v),off),m,[1,0,0]);
 patch(-.56,.56,.25,.48,M.dark);for(let f=-.51;f<=.51;f+=.085)b.tube([face(f,.27,.16),face(f,.46,.16)],.043,M.trimEdge,5);
 patch(-.25,.25,.47,.78,M.seal);patch(-.232,.232,.50,.75,M.plate,.22);
 for(let s of [-1,1])patch(s*.62,s*.85,.28,.46,M.dark)
}
function planRear(b,face){
 facePatch(b,false,-.405,.405,Z(812),Z(777),M.seal,.07);
 facePatch(b,false,-.36,.36,Z(808),Z(781),M.bevel,.12);
 facePatch(b,false,-.32,.32,Z(804),Z(785),M.plate,.17);
 for(let s of [-1,1]){
  // Vertical lower part of the actual 850 taillamp, plus traced upper corner.
  facePatch(b,false,s*.79,s*.968,Z(823),Z(753),M.seal,.07);
  facePatch(b,false,s*.811,s*.947,Z(819),Z(755),M.red,.13);
  facePatch(b,false,s*.819,s*.94,Z(787),Z(774),M.reverse,.18);
  // Sloped continuation of the taillamp along the entire rear backlight.
  crownPatch(b,rearGlassP,.02,.99,s*.87,s*.991,M.seal,.125);
  crownPatch(b,rearGlassP,.045,.972,s*.88,s*.98,M.red,.18);
  crownPatch(b,rearGlassP,.27,.40,s*.88,s*.98,M.reverse,.23);
  // Tail lamp wraps onto the quarter, in the triangular area seen in plan.
  b.surface(30,16,(u,v)=>{
   let t=mix(.04,.92,u),p=rearGlassP(t,s*.99),x=p[0]/(94.2/1200)+658,q=Math.abs(p[1]/PY(1));
   return sideGlassPoint(x,mix(q,Math.min(Wp(x)-6,q+17*(1-t)),v),s,.14)
  },M.redDark,[0,s,1]);
  b.surface(24,10,(u,v)=>capP(false,s*mix(.80,.95,u),mix(Z(755),Z(751),v),.16),M.red,[-1,0,0]);
  b.surface(24,10,(u,v)=>{
   let f=s*mix(.875,.987,u),e=edge(false,f),p=rearGlassP(0,f);
   let point=mix3(e,p,v);point[2]+=.115;return point
  },M.red,[0,0,1])
 }
 b.surface(50,4,(u,v)=>face(mix(-.46,.46,u),mix(.20,.30,v),.08),M.trim,[-1,0,0]);
 // Exhaust fixed to underbody, below (and not projecting past) the bumper.
 const x=PX(91),y=-10.9,z=Z(935);
 b.surface(12,24,(u,v)=>[mix(x+8,PX(65),u),y+.48*Math.cos(v*2*PI),z+.35*Math.sin(v*2*PI)+.5*(1-u)],M.chromeDark,(u,v)=>[0,Math.cos(v*2*PI),Math.sin(v*2*PI)]);
 b.surface(2,24,(u,v)=>[PX(65),y+.39*u*Math.cos(v*2*PI),z+.26*u*Math.sin(v*2*PI)],M.dark,[-1,0,0])
}
function wheelMesh(indexed=false,game=false){
 const b=makeBuilder(indexed,game?.43:1,game?8:16);
 // A single actual wheel consists of rounded tyre, tread, rim, brake and hub.
 // Axis along local +Y (both wheel faces modeled); front wheels steer as a unit.
 const profile=[[-2.12,.70],[-2.16,.82],[-2.04,.91],[-1.78,.975],[-1.28,1],[-.75,1.006],[0,1.008],[.75,1.006],[1.28,1],[1.78,.975],[2.04,.91],[2.16,.82],[2.12,.70]];
 for(let i=0;i<profile.length-1;i++){
  let [y0,r0]=profile[i],[y1,r1]=profile[i+1];
  b.surface(5,64,(u,v)=>{let r=tireR*mix(r0,r1,u),a=2*PI*v;return [r*Math.cos(a),mix(y0,y1,u),r*Math.sin(a)]},i>=3&&i<=8?M.tread:M.rubber,(u,v)=>[Math.cos(v*2*PI),i<3?-.7:i>8?.7:0,Math.sin(v*2*PI)])
 }
 // Narrow molded circumferential grooves.
 for(let y of [-1.12,-.42,.42,1.12]){
  b.surface(1,64,(u,v)=>{let r=tireR*1.010,a=2*PI*v;return [r*Math.cos(a),y+(u-.5)*.10,r*Math.sin(a)]},M.groove,(u,v)=>[Math.cos(v*2*PI),0,Math.sin(v*2*PI)])
 }
 for(let s of [-1,1]){
  const flat=(r0,r1,y,mat)=>b.surface(4,64,(u,v)=>{let r=mix(r0,r1,u),a=2*PI*v;return [r*Math.cos(a),s*y,r*Math.sin(a)]},mat,[0,s,0]);
  flat(.1,tireR*.73,1.91,M.dark);
  flat(tireR*.66,tireR*.74,2.13,M.rim);
  flat(tireR*.60,tireR*.665,2.06,M.chromeDark);
  flat(.1,tireR*.52,1.94,M.disc);
  // Five broad sculpted spokes, as in the side-drawing wheel.
  for(let k=0;k<5;k++){
   let a=2*PI*k/5;
   b.surface(13,7,(u,v)=>{
    let r=mix(tireR*.16,tireR*.665,u),w=mix(.33,.18,u),aa=a+(2*v-1)*w+.14*Math.sin(u*PI);
    return [r*Math.cos(aa),s*(2.10+.11*Math.sin(u*PI)*(1-Math.pow(2*v-1,2))),r*Math.sin(aa)]
   },M.rim,[0,s,0]);
   b.tube([[tireR*.27*Math.cos(a),s*2.15,tireR*.27*Math.sin(a)],[tireR*.59*Math.cos(a+.025),s*2.15,tireR*.59*Math.sin(a+.025)]],.035,M.chrome,5)
  }
  flat(0,tireR*.22,2.15,M.rim);
  flat(0,tireR*.105,2.18,M.chromeDark);
  for(let k=0;k<5;k++){
   let a=2*PI*k/5,r=tireR*.157;
   b.surface(1,14,(u,v)=>[r*Math.cos(a)+.12*u*Math.cos(v*2*PI),s*2.20,r*Math.sin(a)+.12*u*Math.sin(v*2*PI)],M.dark,[0,s,0])
  }
 }
 return b.finish()
}
function build(indexed=false,game=false){
 const b=makeBuilder(indexed,game?.38:.73,game?8:16);drawPlanShell(b);planCabinDetails(b);planBodyDetails(b);const f=planBumper(b,true),r=planBumper(b,false);planFront(b,f);planRear(b,r);
 return {body:b.finish(),wheel:wheelMesh(indexed,game),axles:axles.slice(),wheelY,tireR,dimensions:{length:94.2,width:36.11,height:Z(613),wheelbase:axles[1]-axles[0]}};
}
const VERT=`precision highp float;attribute vec3 aPos;attribute vec3 aNormal;attribute vec4 aColor;attribute vec2 aMat;
uniform vec3 uR,uU,uD,uCenter,uOffset;uniform vec2 uScale;uniform mat3 uRotate;
uniform vec3 uPivot;uniform vec3 uPaint;varying vec3 vN,vBase,vP;varying vec2 vMat;varying vec3 vLocalPaint;
void main(){vec3 p=uRotate*(aPos-uPivot)+uPivot+uOffset;vec3 q=p-uCenter;
gl_Position=vec4(dot(q,uR)*uScale.x,dot(q,uU)*uScale.y,-dot(q,uD)/100.0,1.0);
vP=p;vLocalPaint=vec3(aPos.xy,aColor.a);vN=normalize(uRotate*aNormal);vBase=mix(aColor.rgb,aColor.rgb*uPaint,aColor.a);vMat=aMat;}`;
const FRAG=`precision highp float;varying vec3 vN,vBase,vP;varying vec2 vMat;varying vec3 vLocalPaint;
uniform vec3 uD;uniform float uLights,uBrake;uniform vec4 uScuffs[6];
vec3 tone(vec3 v){vec3 hi=vec3(.78)+vec3(.22)*(1.0-exp(-max(v-vec3(.78),0.0)/.28));return mix(v,hi,step(vec3(.78),v));}
void main(){vec3 n=normalize(vN);vec3 l=normalize(vec3(.3,-.48,.95));vec3 l2=normalize(vec3(-.56,.55,.35));
float lam=max(dot(n,l),0.0)*.39+max(dot(n,l2),0.0)*.16;
float sky=.48+.23*max(n.z,0.0);float ground=.07*max(-n.z,0.0);
vec3 h=normalize(l+uD);float spec=pow(max(dot(n,h),0.0),mix(10.0,54.0,vMat.x))*vMat.x*.40;
vec3 h2=normalize(l2+uD);spec+=pow(max(dot(n,h2),0.0),26.0)*vMat.x*.13;
float fres=pow(1.0-max(dot(n,uD),0.0),3.0)*vMat.x*.10;
float glass=step(.80,vMat.x)*step(vBase.r,.30)*step(vBase.g+.015,vBase.b);
vec3 reflectDir=reflect(-uD,n);float horizon=pow(max(0.0,reflectDir.z),.8);
vec3 glassSky=vec3(.059,.088,.105)*horizon+vec3(.014,.022,.029);
vec3 col=vBase*(sky+lam+ground)+vec3(.80,.91,1.0)*(spec+fres)+vBase*vMat.y*.12+glass*glassSky;
float scuff=0.0;
for(int i=0;i<6;i++){
 vec4 m=uScuffs[i];vec2 d=vLocalPaint.xy-m.xy;
 float f=exp(-3.0*dot(d,d)/max(1.0,m.z*m.z));
 scuff=max(scuff,m.w*f);
}
col=mix(col,col*.58+vec3(.07,.07,.075),scuff*vLocalPaint.z);
float lightStrength=clamp(vMat.y*6.7,0.0,1.0)*max(uLights,uBrake*step(vBase.g*1.7,vBase.r));
vec3 lampCol=vec3(.93,.97,1.0);
if(vBase.r>vBase.g*1.7) lampCol=vec3(1.0,.115,.065);
col=mix(tone(col),lampCol,lightStrength*.88);
gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);}`;
function camera(opts){
 if(opts.view==='game'||opts.view==='top')return {R:[1,0,0],U:[0,-1,0],D:[0,0,1],center:[0,0,0]};
 const yaw=(opts.yaw??-43)*PI/180,elev=(opts.elevation??28)*PI/180;
 let D=[Math.cos(yaw)*Math.cos(elev),Math.sin(yaw)*Math.cos(elev),Math.sin(elev)],
 R=[-Math.sin(yaw),Math.cos(yaw),0],U=cross(D,R);
 return {R,U,D,center:[0,0,14]}
}
function sceneTransforms(opts={}){
 let roll=clamp(-(opts.roll||0)*.43,-.60,.60),pitch=clamp((opts.pitch||0)*.40,-.53,.53);
 let cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const wheelPositions=[];
 for(let [i,x] of axles.entries())for(let s of [-1,1]){
   const wy=s*wheelY,dz=tireR-lift;
   wheelPositions.push({i,x,s,px:x*cp-dz*sp,py:wy*cr-(x*sp+dz*cp)*sr,pz:lift+wy*sr+(x*sp+dz*cp)*cr})
 }
 let travel=1.4,raise=Math.max(0,tireR-travel-Math.min(...wheelPositions.map(w=>w.pz)));
 const body={rot:[cp,-sp*sr,sp*cr,0,cr,sr,-sp,-cp*sr,cp*cr],offset:[0,0,raise],pivot:[0,0,lift]};
 const wheels=wheelPositions.map(({i,px,py,pz})=>{
  let steer=i===1?(opts.steer||0)*PI/180:0,cs=Math.cos(steer),ss=Math.sin(steer),spin=(opts.spin||0),ct=Math.cos(spin),st=Math.sin(spin);
  return {rot:[cs*ct,ss*ct,-st,-ss,cs,0,cs*st,ss*st,ct],offset:[px,py,Math.max(tireR,pz+raise-travel)],pivot:[0,0,0]}
 });
 return {raise,body,wheels};
}

function createRenderer(canvas,config={}){
 const gl=canvas.getContext('webgl',{alpha:!!config.transparent,antialias:true,preserveDrawingBuffer:true,depth:true});
 if(!gl)return createSoftwareRenderer(canvas,config);
 function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const mesh=build(false,!!config.game),attrs={};for(let a of ['aPos','aNormal','aColor','aMat'])attrs[a]=gl.getAttribLocation(prog,a);
 const uni={};for(let u of ['uR','uU','uD','uCenter','uOffset','uScale','uRotate','uPivot','uPaint','uLights','uBrake','uScuffs[0]'])uni[u]=gl.getUniformLocation(prog,u);
 function buffer(data){let vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return {vbo,count:data.length/12}}
 const body=buffer(mesh.body),wheel=buffer(mesh.wheel),identity=[1,0,0,0,1,0,0,0,1];
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
 function draw(buf,rot,offset,pivot=[0,0,0]){
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.vbo);
  for(let [attr,size,offset] of [['aPos',3,0],['aNormal',3,12],['aColor',4,24],['aMat',2,40]]){gl.enableVertexAttribArray(attrs[attr]);gl.vertexAttribPointer(attrs[attr],size,gl.FLOAT,false,48,offset)}
  gl.uniformMatrix3fv(uni.uRotate,false,rot);gl.uniform3fv(uni.uOffset,offset);gl.uniform3fv(uni.uPivot,pivot);gl.drawArrays(gl.TRIANGLES,0,buf.count)
 }
 function render(opts={}){
  if(canvas.width===0||canvas.height===0)return;
  let c=camera(opts),aspect=canvas.width/canvas.height,span=opts.span??57,viewW=span*2,viewH=viewW/aspect;
  gl.viewport(0,0,canvas.width,canvas.height);
  const bg=opts.background||[.10,.137,.159];gl.clearColor(...bg,config.transparent?0:1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);
  for(let [key,value] of [['uR',c.R],['uU',c.U],['uD',c.D],['uCenter',c.center],['uPaint',parse(opts.paint||'#64ad8e')]])gl.uniform3fv(uni[key],value);
  gl.uniform2fv(uni.uScale,[2/viewW,2/viewH]);gl.uniform1f(uni.uLights,opts.lights?1:0);gl.uniform1f(uni.uBrake,opts.brake||0);
  const sc=new Float32Array(24);(opts.scuffs||[]).slice(0,6).forEach((m,i)=>sc.set([m.x,m.y,m.r,m.s],i*4));gl.uniform4fv(uni['uScuffs[0]'],sc);
  const pose=sceneTransforms(opts);
  if(opts.view!=='game'&&opts.view!=='top')gl.uniform3fv(uni.uCenter,[c.center[0],c.center[1],c.center[2]+pose.raise*.70]);
  draw(body,pose.body.rot,pose.body.offset,pose.body.pivot);
  for(let w of pose.wheels)draw(wheel,w.rot,w.offset,w.pivot);
  return {triangles:(body.count+4*wheel.count)/3,dimensions:mesh.dimensions}
 }
 return {render,mesh,gl};
}
/* Identical mesh, material palette and pose on devices without WebGL.
 * Per-pixel depth buffer; no ordering heuristics and no sprite fallback.
 */
function createSoftwareRenderer(canvas,config={}){
 const ctx=canvas.getContext('2d',{alpha:!!config.transparent});
 if(!ctx)throw Error('Нет доступного графического контекста');
 const mesh=build(true,!!config.game), L=norm([.3,-.48,.95]), L2=norm([-.56,.55,.35]);
 let image=null,depth=null,bodyOut=null,wheelOut=null;
 function render(opts={}){
  const width=canvas.width,height=canvas.height;if(!width||!height)return;
  if(!image||image.width!==width||image.height!==height){
   image=ctx.createImageData(width,height);depth=new Float32Array(width*height);
  }
  const out=image.data, bg=opts.background||[.10,.137,.159],br=Math.round(bg[0]*255),bgc=Math.round(bg[1]*255),bb=Math.round(bg[2]*255);
  for(let k=0;k<out.length;k+=4){out[k]=br;out[k+1]=bgc;out[k+2]=bb;out[k+3]=config.transparent?0:255}depth.fill(-Infinity);
  const c=camera(opts),pose=sceneTransforms(opts),paint=parse(opts.paint||'#64ad8e');
  if(opts.view!=='game'&&opts.view!=='top')c.center[2]+=pose.raise*.70;
  const span=opts.span??57,scale=width/(span*2),D=c.D,R=c.R,U=c.U,C=c.center,
    H1=norm(add(L,D)),H2=norm(add(L2,D)),cx=width*.5,cy=height*.5;
  const lighting=opts.lights?1:0,brake=opts.brake||0,scuffs=opts.scuffs||[],tone=x=>x<=.78?x:.78+.22*(1-Math.exp(-(x-.78)/.28));
  function draw(part,t,isWheel){
   const vertices=part.vertices,indices=part.indices,N=vertices.length/12;
   let values=isWheel?wheelOut:bodyOut;if(!values||values.length!==N*6)values=new Float32Array(N*6);
   if(isWheel)wheelOut=values;else bodyOut=values;
   const A=t.rot,o=t.offset,p=t.pivot;
   for(let v=0,j=0,k=0;v<N;v++,j+=12,k+=6){
    const x=vertices[j]-p[0],y=vertices[j+1]-p[1],z=vertices[j+2]-p[2];
    const tx=A[0]*x+A[3]*y+A[6]*z+p[0]+o[0]-C[0],ty=A[1]*x+A[4]*y+A[7]*z+p[1]+o[1]-C[1],tz=A[2]*x+A[5]*y+A[8]*z+p[2]+o[2]-C[2];
    values[k]=cx+scale*(tx*R[0]+ty*R[1]+tz*R[2]);
    values[k+1]=cy-scale*(tx*U[0]+ty*U[1]+tz*U[2]);
    values[k+2]=tx*D[0]+ty*D[1]+tz*D[2];
    const nx0=vertices[j+3],ny0=vertices[j+4],nz0=vertices[j+5],
      nx=A[0]*nx0+A[3]*ny0+A[6]*nz0,ny=A[1]*nx0+A[4]*ny0+A[7]*nz0,nz=A[2]*nx0+A[5]*ny0+A[8]*nz0;
    const g=vertices[j+10],em=vertices[j+11],flag=vertices[j+9],r=vertices[j+6]*(flag?paint[0]:1),gg=vertices[j+7]*(flag?paint[1]:1),b=vertices[j+8]*(flag?paint[2]:1),
      d=nx*D[0]+ny*D[1]+nz*D[2],lam=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2])*.39+Math.max(0,nx*L2[0]+ny*L2[1]+nz*L2[2])*.16,
      shade=.48+.23*Math.max(nz,0)+.07*Math.max(-nz,0)+lam+em*.12,
      spec=Math.pow(Math.max(0,nx*H1[0]+ny*H1[1]+nz*H1[2]),10+44*g)*g*.40+Math.pow(Math.max(0,nx*H2[0]+ny*H2[1]+nz*H2[2]),26)*g*.13+
       Math.pow(1-clamp(d,0,1),3)*g*.10,
      glass=(g>=.8&&r<=.3&&b>=gg+.015)?1:0,sky=glass*Math.pow(Math.max(0,2*d*nz-D[2]),.8),
      red=r>gg*1.7,light=clamp(em*6.7,0,1)*Math.max(lighting,red?brake:0)*.88;
    let scuff=0;
    if(flag)for(const m of scuffs){let dx=vertices[j]-m.x,dy=vertices[j+1]-m.y;scuff=Math.max(scuff,m.s*Math.exp(-3*(dx*dx+dy*dy)/Math.max(1,m.r*m.r)))}
    const shadeScuff=(v,h)=>mix(v,v*.58+h,scuff);
    values[k+3]=255*clamp(mix(tone(shadeScuff(r*shade+.80*spec+glass*.014+.059*sky,.07)),red?1:.93,light),0,1);
    values[k+4]=255*clamp(mix(tone(shadeScuff(gg*shade+.91*spec+glass*.022+.088*sky,.07)),red?.115:.97,light),0,1);
    values[k+5]=255*clamp(mix(tone(shadeScuff(b*shade+spec+glass*.029+.105*sky,.075)),red?.065:1,light),0,1)
   }
   for(let i=0;i<indices.length;i+=3){
    const ia=indices[i]*6,ib=indices[i+1]*6,ic=indices[i+2]*6;
    const ax=values[ia],ay=values[ia+1],bx=values[ib],by=values[ib+1],cx0=values[ic],cy0=values[ic+1];
    const ux=bx-ax,uy=by-ay,vx=cx0-ax,vy=cy0-ay,area=ux*vy-uy*vx;
    if(Math.abs(area)<.0001)continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx0)-.5)),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx0)-.5)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy0)-.5)),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy0)-.5));
    if(x0>x1||y0>y1)continue;
    const inv=1/area,za=values[ia+2],zb=values[ib+2]-za,zc=values[ic+2]-za,
      ra=values[ia+3],rb=values[ib+3]-ra,rc=values[ic+3]-ra,
      ga=values[ia+4],gb=values[ib+4]-ga,gc=values[ic+4]-ga,
      ba=values[ia+5],bb0=values[ib+5]-ba,bc=values[ic+5]-ba;
    const dbx=vy*inv,dcx=-uy*inv,dby=-vx*inv,dcy=ux*inv;
    let bstart=((x0+.5-ax)*vy-(y0+.5-ay)*vx)*inv,cstart=(ux*(y0+.5-ay)-uy*(x0+.5-ax))*inv;
    for(let y=y0;y<=y1;y++,bstart+=dby,cstart+=dcy){
     let u=bstart,v=cstart,idx=y*width+x0;
     for(let x=x0;x<=x1;x++,idx++,u+=dbx,v+=dcx){
      if(u<-.000001||v<-.000001||u+v>1.000001)continue;
      let z=za+u*zb+v*zc;if(z<depth[idx])continue;
      depth[idx]=z;let k=idx*4;
      out[k]=ra+u*rb+v*rc;out[k+1]=ga+u*gb+v*gc;out[k+2]=ba+u*bb0+v*bc;out[k+3]=255
     }
    }
   }
  }
  draw(mesh.body,pose.body,false);
  for(let w of pose.wheels)draw(mesh.wheel,w,true);
  ctx.putImageData(image,0,0);
  return {triangles:(mesh.body.indices.length+4*mesh.wheel.indices.length)/3,dimensions:mesh.dimensions}
 }
 return {render,mesh,software:true}
}
function projectedGameLamps(opts={}){
 const pose=sceneTransforms(opts),A=pose.body.rot,p=pose.body.pivot;
 function project(v){let [x,y,z]=sub(v,p);return [A[0]*x+A[3]*y+A[6]*z+p[0],A[1]*x+A[4]*y+A[7]*z+p[1]]}
 return {front:[-1,1].map(s=>project(deckP(1198,s*145))),rear:[-1,1].map(s=>project(rearGlassP(.14,s*.94)))}
}
root.Volvo850={build,createRenderer,createSoftwareRenderer,camera,projectedGameLamps,dimensions:{length:94.2,width:36.11,height:Z(613),axles}};
if(typeof module!=='undefined'&&module.exports)module.exports=root.Volvo850;
})(typeof window!=='undefined'?window:globalThis);
