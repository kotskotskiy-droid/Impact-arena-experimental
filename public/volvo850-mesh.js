/* Volvo 850 estate — independent geometry from the supplied four-view drawing.
 * Coordinates: +X nose, +Y vehicle left, +Z height above road; game units.
 * Side drawing: 1273px long, axle centres 300/1018, ground 1006.
 * No images, previous body mesh, or other game car assets are used.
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
 paint:[1,1,1,1,.63,0], bevel:[.87,.87,.87,1,.59,0], under:[.25,.27,.28,0,.04,0],
 rubber:[.075,.087,.093,0,.08,0], tread:[.105,.115,.119,0,.08,0], groove:[.036,.043,.046,0,.03,0],
 seal:[.048,.066,.073,0,.22,0], trim:[.135,.154,.164,0,.23,0], trimEdge:[.24,.26,.27,0,.35,0],
 glass:[.142,.205,.235,0,.86,0], glassEdge:[.095,.139,.162,0,.73,0], glassHighlight:[.21,.28,.31,0,.92,0],
 chrome:[.64,.69,.71,0,.81,0], chromeDark:[.35,.39,.40,0,.65,0], rim:[.70,.73,.74,0,.58,0], disc:[.245,.255,.25,0,.34,0],
 dark:[.041,.05,.054,0,.08,0], head:[.74,.79,.80,0,.75,.15], headFlute:[.55,.61,.62,0,.66,.075],
 amber:[.85,.39,.08,0,.63,.02], amberDark:[.56,.24,.055,0,.62,0],
 red:[.69,.065,.055,0,.71,.11], redDark:[.38,.027,.031,0,.66,.045],
 reverse:[.72,.78,.76,0,.65,0], plate:[.81,.83,.79,0,.32,0],
 rail:[.16,.19,.20,0,.4,0], line:[.06,.093,.101,0,.18,0],
 defrost:[.38,.42,.38,0,.31,0], brake:[.32,.33,.32,0,.23,0]
};
function makeBuilder(indexed=false){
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
  const p=[],ns=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)p.push(fn(i/nu,j/nv));
  const at=(i,j)=>p[clamp(i,0,nu)*(nv+1)+clamp(j,0,nv)];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
   let n=norm(cross(sub(at(i+1,j),at(i-1,j)),sub(at(i,j+1),at(i,j-1))));
   let w=typeof want==='function'?want(i/nu,j/nv,at(i,j)):want;
   if(w&&dot(n,w)<0)n=mul(n,-1);
   if(Math.hypot(...n)<.01)n=norm(w||[0,0,1]);
   ns.push(n)
  }
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){let k=i*(nv+1)+j, ids=[k,k+nv+1,k+nv+2,k+1];quad(ids.map(t=>p[t]),ids.map(t=>ns[t]),m)}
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
// Side ordinate, transcribed from the side blueprint. Top-view half-width
// transcribed separately; no generic estate/stretched-sedan profile.
const halfWTable=[[44,15.18],[59,16.20],[87,16.86],[142,17.17],[220,17.46],[300,17.6],[367,17.57],[455,17.51],[550,17.46],[650,17.45],[755,17.39],[860,17.37],[940,17.49],[1018,17.6],[1100,17.43],[1175,17.12],[1220,16.60],[1247,15.96],[1262,15.25]];
const beltTable=[[44,751],[80,751],[180,752],[340,754],[520,758],[675,761],[825,764],[882,767],[925,772],[1018,782],[1090,790],[1170,800],[1235,807],[1262,808]];
const sillTable=[[44,910],[95,917],[180,925],[380,941],[450,944],[820,944],[905,942],[1105,937],[1200,930],[1262,921]];
const W=x=>interp(halfWTable,x), belt=x=>Z(interp(beltTable,x)), sill=x=>Z(interp(sillTable,x));
const wheelPx=[300,1018], archRpx=106, archTopPx=[805,801];
function archBottom(x){
 let z=sill(x);
 for(let i=0;i<2;i++){
  let d=(x-wheelPx[i])/archRpx;
  if(Math.abs(d)<=1)z=Math.max(z,mix(sill(x),Z(archTopPx[i]),Math.sqrt(Math.max(0,1-d*d))));
 }
 return z
}
function sideWidth(x,z){
 let t=clamp((z-sill(x))/(belt(x)-sill(x)),0,1);
 // tucked rocker, rounded lower panel, slight shoulder bevel
 return W(x)-interp([[0,1.08],[.12,.52],[.32,.16],[.64,0],[.84,.10],[1,.60]],t)
}
function sideP(x,z,s,offset=0){return [X(x),s*(sideWidth(x,z)+offset),z]}
function hoodProfile(x,frac){
 const top=Z(interp([[44,745],[80,744],[450,748],[750,753],[860,749],[920,745],[970,749],[1018,756],[1100,767],[1170,779],[1235,795],[1262,808]],x));
 return mix(belt(x),top,1-Math.pow(Math.abs(frac),4));
}
function deckBase(x,f){return [X(x), f*(W(x)-.60),hoodProfile(x,f)]}
function offsetSurface(fn,x,f,off){
 let p=fn(x,f);if(!off)return p;
 let n=norm(cross(sub(fn(x+.25,f),fn(x-.25,f)),sub(fn(x,f+.005),fn(x,f-.005))));
 if(n[2]<0)n=mul(n,-1);
 return add(p,mul(n,off))
}
function deckP(x,f,off=0){return offsetSurface(deckBase,x,f,off)}
const CAB_A=48,CAB_B=900;
const cabBelt=x=>hoodProfile(x,1);
const cabTopTable=[[48,751],[55,721],[67,683],[81,655],[96,640],[113,635],[165,632],[360,630],[565,631],[630,633],[677,637],[706,643],[729,654],[762,674],[796,695],[830,717],[862,738],[883,752],[900,768]];
const cabWidthTable=[[48,15.0],[55,14.5],[67,13.65],[81,12.95],[96,12.25],[113,12.03],[165,12.30],[300,12.45],[565,12.52],[630,12.42],[677,12.12],[706,12.18],[729,12.64],[762,13.32],[796,14.02],[830,14.75],[862,15.45],[883,16.05],[900,16.73]];
const cabTop=x=>Math.max(cabBelt(x),Z(interp(cabTopTable,x)));
const cabRoofW=x=>Math.min(W(x)-.65,interp(cabWidthTable,x));
function cabSideP(x,z,s,off=0) {
 x=clamp(x,CAB_A,CAB_B);let t=clamp((z-cabBelt(x))/Math.max(.01,cabTop(x)-cabBelt(x)),0,1);
 let w=mix(W(x)-.60,cabRoofW(x),t)+.16*Math.sin(t*PI);
 return [X(x),s*(w+off),z]
}
function cabTopBase(x,f){
 let z=cabTop(x),rise=Math.min(.61,(z-cabBelt(x))*.15);
 return [X(x),cabRoofW(x)*f,z+rise*(1-Math.pow(Math.abs(f),2.6))]
}
function cabTopP(x,f,off=0){return offsetSurface(cabTopBase,x,f,off)}
function paintShell(b){
 // Lower side sections and the actual open wheel arch lips.
 for(let sign of [-1,1]){
  b.surface(260,10,(u,v)=>{let x=mix(44,1262,u);return sideP(x,mix(archBottom(x),belt(x),v),sign)},M.paint,[0,sign,0]);
  for(let i=0;i<2;i++){
   const center=wheelPx[i];
   b.surface(60,3,(u,v)=>{let x=center+archRpx*Math.cos(PI*(1-u)),z=archBottom(x)+v*.48;return sideP(x,z,sign,.10*Math.sin(v*PI)+.032)},M.paint,[0,sign,.1]);
   // Inner return lip is a real surface; never draws a duplicate wheel.
   b.surface(60,3,(u,v)=>{let x=center+archRpx*Math.cos(PI*(1-u)),z=archBottom(x);return [X(x),sign*mix(sideWidth(x,z),11.35,v),z-.17*Math.sin(v*PI)]},M.dark,[0,0,-1]);
  }
  // Rocker returns, clipped where the wheels pass.
  for(let [a,c] of [[44,194],[406,912],[1124,1262]]){
   b.surface(30,2,(u,v)=>{let x=mix(a,c,u),z=sill(x);return [X(x),sign*mix(sideWidth(x,z),10.8,v),z-.13*Math.sin(v*PI)]},M.bevel,[0,0,-1]);
  }
 }
 b.surface(180,36,(u,v)=>deckP(mix(44,1262,u),2*v-1),M.paint,[0,0,1]);
 // End caps are part of the same metal volume, not hovering bumpers.
 for(let front of [false,true]){
  let x=front?1262:44,sg=front?1:-1;
  b.surface(30,32,(u,v)=>{let f=2*v-1,z=mix(sill(x),hoodProfile(x,f),u);return [X(x),sideWidth(x,Math.min(z,belt(x)))*f,z]},M.paint,[sg,0,0]);
 }
 b.surface(40,4,(u,v)=>[mix(X(44),X(1262),u),mix(-10.8,10.8,v),4.05],M.under,[0,0,-1]);
 // Cabin side and crown: common seam coordinates; both always painted.
 for(let s of [-1,1])b.surface(154,10,(u,v)=>{let x=mix(CAB_A,CAB_B,u);return cabSideP(x,mix(cabBelt(x),cabTop(x),v),s)},M.paint,[0,s,0]);
 b.surface(160,36,(u,v)=>cabTopP(mix(CAB_A,CAB_B,u),2*v-1),M.paint,[0,0,1]);
}
// Patch on the cabin side. Window outlines are side-image coordinates,
// sampled independently at the actual lower and upper edges.
function glassSide(b,s,outer,inner){
 function draw(rows,m,off){
  const t0=rows[0][0],t1=rows.at(-1)[0];
  b.surface(28,28,(u,v)=>{
   let t=mix(t0,t1,u), x=mix(interp(rows.map(r=>[r[0],r[1]]),t),interp(rows.map(r=>[r[0],r[2]]),t),v);
   return cabSideP(x,Math.min(cabTop(x)-.025,Z(t)),s,off)
  },m,[0,s,0]);
 }
 draw(outer,M.seal,.105);draw(inner,M.glass,.155);
}
// For the sloping windshield and tailgate, the patch follows the curved
// crown: curved upper and lower borders, smooth glass, flush rubber surround.
function crownPatch(b,a,c,w,m,off,curveA=0,curveC=0){
 b.surface(44,34,(u,v)=>{
  let f=(v*2-1)*w;
  let x=mix(a+curveA*f*f,c+curveC*f*f,u);
  return cabTopP(x,f,off)
 },m,[0,0,1])
}
function cabinDetails(b){
 for(let s of [-1,1]){
  glassSide(b,s,[[646,137,367],[650,128,374],[741,109,352],[748,115,348]],[[650,139,364],[654,133,368],[738,115,348],[743,121,344]]);
  glassSide(b,s,[[646,390,555],[650,386,561],[750,364,575],[756,365,570]],[[651,396,552],[655,392,556],[746,371,569],[751,373,565]]);
  glassSide(b,s,[[646,580,675],[653,580,700],[667,582,727],[700,586,777],[733,592,829],[750,596,847],[759,598,843]],[[651,586,673],[658,585,696],[670,587,721],[702,591,770],[733,597,820],[747,601,838],[754,604,835]]);
  // Fine lower window molding, real B and C pillars remain paint around seals.
  b.tube(sample(108,849,52,x=>cabSideP(x,cabBelt(x)+.33,s,.090)),.095,M.trim,6);
  // Roof gutters, sitting on the exact shoulder.
  b.tube(sample(111,699,34,x=>cabTopP(x,s*.98,.075)),.10,M.seal,6);
 }
 crownPatch(b,713,892,.965,M.seal,.115,-12,-24);
 crownPatch(b,721,883,.914,M.glass,.175,-12,-22);
 crownPatch(b,49,99,.86,M.seal,.125,0,4);
 crownPatch(b,51,94,.823,M.glass,.195,1,4);
 // Windshield lower rubber and wipers (real rods; not fake cracks).
 for(let s of [-1,1]){
  let pts=[cabTopP(879-18*.65*.65,s*.65,.28),cabTopP(862,s*.11,.27),cabTopP(857,s*.045,.27)];
  b.tube(pts,.09,M.seal,6);
  b.tube([cabTopP(862,s*.65,.25),cabTopP(856,s*.19,.25)],.12,M.trim,8)
 }
 for(let t=0;t<7;t++){
  let x=55+t*5.0;
  b.surface(4,42,(u,v)=>{let f=mix(-.75,.75,v);return cabTopP(x+1.0*f*f+(u-.5)*.85,f,.29)},M.defrost,[0,0,1])
 }
 b.tube([cabTopP(65,.06,.35),cabTopP(73,-.13,.35),cabTopP(76,-.58,.35)],.10,M.trim,7);
 // Roof rails: raised rails with distinct mount feet, not lines on the roof.
 for(let s of [-1,1]){
  const railY=s*10.95;
  const at=(p,h)=>{let f=railY/cabRoofW(p);return [X(p),railY,cabTopP(p,f)[2]+h]};
  b.tube([at(139,.05),at(167,.8),...sample(177,602,20,p=>at(p,.87)),at(618,.65),at(646,.06)],.24,M.rail,10);
  for(let x of [173,375,598]) b.tube([at(x,.04),at(x,.77)],.30,M.rail,10);
 }
 // Rear spoiler integrated into the tailgate, as on provided estate.
 function spoiler(u,v,h=0){
  let f=2*v-1,px=mix(58+9*f*f,111+3*f*f,u);
  return [X(px),f*12.5,Z(630)+.24*Math.sin(u*PI)-.22*f*f+h]
 }
 b.surface(24,24,(u,v)=>spoiler(u,v),M.paint,[0,0,1]);
 b.surface(24,24,(u,v)=>spoiler(u,v,-.45),M.bevel,[0,0,-1]);
 for(let u of [0,1])b.surface(1,32,(t,v)=>spoiler(u,v,-.45*t),M.paint,[u?1:-1,0,0]);
 for(let v of [0,1])b.surface(24,2,(u,t)=>spoiler(u,v,-.45*t),M.paint,[0,v?1:-1,0]);
 for(let sign of [-1,1])b.tube([cabTopP(93,sign*.86,.04),[X(83),sign*10.45,Z(630)-.37]],.30,M.paint,8);

}
function bodyDetails(b){
 for(let s of [-1,1]){
  function shut(x,za,zb){
   b.tube(sample(za,zb,19,z=>sideP(x,z,s,.055)),.045,M.line,5)
  }
  // Front/rear door bottom and shut lines are from side view, not three identical boxes.
  for(let x of [357,587,865])shut(x,archBottom(x)+.25,belt(x)-.12);
  b.tube(sample(397,862,74,x=>sideP(x,sill(x)+.68,s,.055)),.045,M.line,5);
  // Seam follows the wheel arch at the rear door.
  b.tube(sample(357,397,21,x=>sideP(x,archBottom(x)+.28,s,.061)),.044,M.line,5);
  // Recessed door handles
  for(let x of [390,620]){
   const z=Z(x===390?778:780);
   b.surface(16,5,(u,v)=>{
    let px=x-29+58*u, zz=z+(2*v-1)*.27*Math.sqrt(Math.max(.02,1-Math.pow(2*u-1,6)));
    return sideP(px,zz,s,.075)
   },M.trim,[0,s,0]);
   b.tube([sideP(x-23,z+.08,s,.20),sideP(x+19,z+.08,s,.20)],.19,M.paint,8);
  }
  // Fuel filler on the side in the drawing.
  if(s===1){
   const path=[[198,765],[246,765],[250,770],[250,800],[246,805],[198,805],[195,800],[195,770],[198,765]];
   b.tube(path.map(([x,y])=>sideP(x,Z(y),s,.055)),.045,M.line,5);
  }
  // Protective side molding separated at the physical arch openings.
  for(let [a,c] of [[49,202],[397,921],[1115,1260]]) {
   b.surface(64,4,(u,v)=>{
    let x=mix(a,c,u),z=Z(mix(855+(x-44)*.009,841+(x-44)*.010,v));
    return sideP(x,Math.min(belt(x)-.2,Math.max(z,archBottom(x)+.16)),s,.12+.065*Math.sin(v*PI))
   },M.trim,[0,s,0]);
   b.tube(sample(a,c,32,x=>sideP(x,Math.max(Z(843+(x-44)*.01),archBottom(x)+.1),s,.19)),.039,M.trimEdge,5)
  }
  // Sill is metal, with a low rubber accent continuous between arches.
  b.tube(sample(409,907,36,x=>sideP(x,sill(x)+.22,s,.045)),.085,M.bevel,7);
  // Front indicator, set into the fender instead of sticking out.
  b.surface(8,3,(u,v)=>sideP(mix(887,905,u),Z(mix(833,826,v)),s,.08),M.amber,[0,s,0]);
 }
 // Hood shut lines from hood shoulders in the top view, joins nose edge.
 for(let s of [-1,1]){
  b.tube(sample(905,1250,55,x=>deckP(x,s*interp([[905,.93],[1000,.84],[1140,.70],[1250,.42]],x),.045)),.047,M.line,5);
 }
 b.tube(sample(-.96,.96,50,f=>deckP(909+10*(1-f*f),f,.045)),.055,M.line,5);
 // Two door mirrors have solid rounded housings on short triangular mounts.
 for(let s of [-1,1]){
  const center=[X(804),s*19.28,Z(748)];
  let mount=sideP(824,Z(765),s,.10);
  b.tube([mount,[X(814),s*17.5,Z(752)],center],.39,M.trim,10);
  // Superellipsoid mirrors (side view: rectangular softened shape).
  function superpow(x,n){return Math.sign(x)*Math.pow(Math.abs(x),n)}
  b.surface(32,18,(u,v)=>{
   let a=2*PI*u,t=PI*(v-.5);
   return [center[0]+1.37*superpow(Math.cos(t),.51)*superpow(Math.cos(a),.51),center[1]+1.87*superpow(Math.cos(t),.51)*superpow(Math.sin(a),.51),center[2]+.94*superpow(Math.sin(t),.56)]
  },M.paint,(u,v,p)=>sub(p,center));
  b.surface(20,20,(u,v)=>{
   let a=mix(PI-.65,PI+.65,v),t=mix(-.63,.63,u);
   return [center[0]+1.37*superpow(Math.cos(t),.51)*superpow(Math.cos(a),.51)-.065,
     center[1]+1.87*superpow(Math.cos(t),.51)*superpow(Math.sin(a),.51),
     center[2]+.94*superpow(Math.sin(t),.56)]
  },M.glassHighlight,[-1,0,0]);
 }
}
function bumper(b,front){
 const sg=front?1:-1;
 const yMax=front?16.9:17.3;
 const xout=front?47.1:-47.1;
 const top=front?Z(858):Z(833),bot=front?Z(946):Z(918);
 // Cap curves into quarter panels; skin wraps around and returns inward.
 function p(f,t,off=0){
  const y=f*yMax;
  const corner=2.7*Math.pow(Math.abs(f),8);
  const bump=interp([[0,-.85],[.12,-.30],[.40,0],[.76,.10],[.92,-.25],[1,-.66]],t);
  return [xout+sg*(bump-corner+off),y,mix(bot,top,t)]
 }
 for(let [a,c,m] of [[0,.13,M.bevel],[.13,.74,M.paint],[.74,.94,M.trim],[.94,1,M.paint]]){
  b.surface(64,8,(u,v)=>p(2*u-1,mix(a,c,v)),m,[sg,0,0]);
 }
 // Upper/lower returns, so the bumper really meets the body.
 for(let t of [0,1]){
  b.surface(64,5,(u,v)=>{let q=p(2*u-1,t);return [q[0]-sg*v*4.3,q[1]*(1-.045*v),q[2]+(t?-.12:.16)*v]},t?M.paint:M.bevel,[0,0,t?1:-1]);
 }
 for(let s of [-1,1]){
  for(let [a,c,m] of [[0,.13,M.bevel],[.13,.74,M.paint],[.74,.94,M.trim],[.94,1,M.paint]]){
   b.surface(12,8,(u,v)=>{
    let q=p(s,mix(a,c,v)),x=mix(q[0],X(front?1194:103),u);
    return [x,s*mix(yMax,sideWidth(front?1194:103,q[2]),u),q[2]]
   },m,[0,s,0])
  }
 }
 b.tube(sample(-.97,.97,60,f=>p(f,.83,.04)),.045,M.trimEdge,5);
 return p
}
// Slightly beveled lens / trim shapes lying on the front and rear faces.
function endPatch(b,front,y0,y1,z0,z1,mat,offset=.06,shape=.10){
 const x=X(front?1262:44)+(front?1:-1)*offset;
 b.surface(38,14,(u,v)=>{
  let y=mix(y0,y1,u),r=Math.pow(Math.abs(2*u-1),8);
  return [x,y,mix(z0+shape*r,z1-shape*r,v)]
 },mat,[front?1:-1,0,0]);
}
function frontDetail(b,bumperP){
 const x=X(1262);
 // Grille dimensions measured relative to the headlamp inner boundaries.
 endPatch(b,true,-6.45,6.45,11.15,15.24,M.seal,.06,.16);
 endPatch(b,true,-6.17,6.17,11.38,15.02,M.chrome,.097,.14);
 endPatch(b,true,-5.88,5.88,11.63,14.80,M.dark,.13,.11);
 for(let y=-5.66;y<5.7;y+=.41){
  b.tube([[x+.153,y,11.78],[x+.153,y,14.65]],.062,M.chromeDark,5)
 }
 b.tube([[x+.19,-5.2,11.8],[x+.19,5.2,14.6]],.155,M.chrome,6);
 b.surface(1,18,(u,v)=>[x+.228,.45*Math.cos(v*2*PI),13.27+.45*Math.sin(v*2*PI)],M.chrome,[1,0,0]);
 // Rectangular Volvo 850 headlamp units, with original lens ribs and
 // separately modeled corner indicators wrapping onto front quarter.
 for(let s of [-1,1]){
  let a=s*6.65,c=s*15.08;
  endPatch(b,true,Math.min(a,c),Math.max(a,c),11.42,14.87,M.seal,.05,.22);
  let h0=s*6.92,h1=s*13.12;
  endPatch(b,true,Math.min(h0,h1),Math.max(h0,h1),11.66,14.61,M.head,.09,.13);
  let k0=s*13.17,k1=s*14.86;
  endPatch(b,true,Math.min(k0,k1),Math.max(k0,k1),11.66,14.57,M.amber,.10,.15);
  for(let i=0;i<23;i++){
   let y=s*(7.02+i*.26);
   b.tube([[x+.135,y,11.79],[x+.135,y,14.47]],.023,M.headFlute,4)
  }
  b.tube([[x+.15,s*7.02,13.2],[x+.15,s*13.05,13.2]],.038,M.headFlute,5);
  // Wrapping corner optical lens on the true shoulder, follows deck.
  b.surface(24,8,(u,v)=>{
   let px=mix(1231+13*(1-v),1262,u);
   let f=s*mix(.915,.997,v);
   return deckP(px,f,.10)
  },M.amber,[0,0,1]);
  b.surface(22,8,(u,v)=>{
   let px=mix(1227,1262,u),z=mix(belt(px)-1.7,belt(px)-.39,v);
   return sideP(px,z,s,.09)
  },M.amber,[0,s,0]);
  b.surface(20,6,(u,v)=>{
   let px=mix(1252-13*v,1262,u),f=s*mix(.465,.907,v);
   return deckP(px,f,.10)
  },M.head,[0,0,1]);
 }
 // Lower intake and plate follow bumper surface, not floating rectangles.
 function bumperPatch(f0,f1,t0,t1,m,off=.12){
  b.surface(32,12,(u,v)=>{
   let f=mix(f0,f1,u),r=Math.pow(Math.abs(u*2-1),8);
   return bumperP(f,mix(t0+.035*r,t1-.035*r,v),off)
  },m,[1,0,0])
 }
 bumperPatch(-.56,.56,.25,.48,M.dark);
 for(let f=-.52;f<=.52;f+=.09)b.tube([bumperP(f,.27,.16),bumperP(f,.46,.16)],.047,M.trimEdge,5);
 bumperPatch(-.25,.25,.46,.77,M.seal);
 bumperPatch(-.234,.234,.49,.74,M.plate,.22);
 for(let s of [-1,1])bumperPatch(s*.62,s*.85,.27,.46,M.dark);
}
function rearDetail(b,bumperP){
 const rearX=X(44);
 // Tailgate lower portion, shutline and plate recess.
 for(let s of [-1,1]){
  b.tube([[rearX-.042,s*12.95,Z(831)],[rearX-.042,s*13.25,Z(816)],[rearX-.042,s*13.4,Z(753)]],.062,M.line,5);
 }
 b.tube([[rearX-.055,-12.95,Z(831)],[rearX-.055,12.95,Z(831)]],.055,M.line,5);
 endPatch(b,false,-6.7,6.7,Z(812),Z(777),M.seal,.055,.16);
 endPatch(b,false,-5.88,5.88,Z(808),Z(781),M.bevel,.092,.12);
 endPatch(b,false,-5.3,5.3,Z(804),Z(785),M.plate,.125,.08);
 b.tube([[rearX-.14,-4.1,Z(778)],[rearX-.14,4.1,Z(778)]],.15,M.trim,8);
 // Tall, slim 850 wagon lamp columns from bumper to roof. Each lens
 // follows the rear slope and wraps the side; nothing hovers off the body.
 for(let s of [-1,1]){
  const low=Z(823),high=Z(753);
  // Lower (tailgate metal section) of each lamp.
  endPatch(b,false,s*12.95,s*15.07,low,high,M.seal,.04,.07);
  endPatch(b,false,s*13.13,s*14.93,low+.17,high-.16,M.red,.071,.05);
  endPatch(b,false,s*13.16,s*14.90,low+2.7,low+3.62,M.reverse,.085,.03);
  for(let z=low+.28;z<high-.15;z+=.38)b.tube([[rearX-.085,s*13.25,z],[rearX-.085,s*14.82,z]],.032,M.redDark,5);
  // Top sections contour exactly to the rear window surround and the slope.
  function tailTop(a,c,f0,f1,m,off){
   b.surface(30,11,(u,v)=>cabTopP(mix(a,c,u),s*mix(f0,f1,v),off),m,[0,0,1])
  }
  tailTop(49,99,.864,.996,M.seal,.13);
  tailTop(51,96,.883,.985,M.red,.18);
  tailTop(63,69,.883,.985,M.reverse,.215);
  tailTop(80,93,.883,.985,M.redDark,.215);
  b.surface(9,9,(u,v)=>deckP(mix(44,52,u),s*mix(.88,.985,v),.13),M.red,[0,0,1]);
  for(let x=55;x<94;x+=4)b.tube(sample(.896,.982,8,f=>cabTopP(x,s*f,.245)),.029,M.redDark,4);
  // Quarter-panel wrap: connected optical lenses on the actual body side.
  b.surface(22,10,(u,v)=>{
   let x=mix(47,77,u),z=mix(Z(821),belt(x)-.13,v);
   return sideP(x,z,s,.11)
  },M.red,[0,s,0]);
  b.surface(28,15,(u,v)=>{
   let z=mix(Z(750),Z(645),v);
   const rear=interp([[Z(751),48],[Z(721),55],[Z(683),67],[Z(655),81],[Z(640),96]],z);
   let x=mix(rear+2,rear+19,u);
   return cabSideP(x,Math.min(z,cabTop(x)-.08),s,.105)
  },M.redDark,[0,s,0]);
 }
 // Rear bumper lower black insert and single exhaust tucked under bumper.
 b.surface(25,8,(u,v)=>bumperP(mix(-.46,.46,u),mix(.21,.31,v),.035),M.trim,[-1,0,0]);
 const exY=-10.9,exZ=Z(934);
 b.surface(10,24,(u,v)=>[mix(rearX+8.0,rearX-1.2,u),exY+.55*Math.cos(v*2*PI),exZ+.38*Math.sin(v*2*PI)+.40*(1-u)],M.chromeDark,(u,v)=>[0,Math.cos(v*2*PI),Math.sin(v*2*PI)]);
 b.surface(1,24,(u,v)=>[rearX-1.21,exY+.44*u*Math.cos(v*2*PI),exZ+.28*u*Math.sin(v*2*PI)],M.dark,[-1,0,0]);
}
function wheelMesh(indexed=false){
 const b=makeBuilder(indexed);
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
function build(indexed=false){
 const b=makeBuilder(indexed);paintShell(b);cabinDetails(b);bodyDetails(b);const f=bumper(b,true),r=bumper(b,false);frontDetail(b,f);rearDetail(b,r);
 return {body:b.finish(),wheel:wheelMesh(indexed),axles:axles.slice(),wheelY,tireR,dimensions:{length:94.2,width:35.2,height:Z(613),wheelbase:axles[1]-axles[0]}};
}
const VERT=`precision highp float;attribute vec3 aPos;attribute vec3 aNormal;attribute vec4 aColor;attribute vec2 aMat;
uniform vec3 uR,uU,uD,uCenter,uOffset;uniform vec2 uScale;uniform mat3 uRotate;
uniform vec3 uPivot;uniform vec3 uPaint;varying vec3 vN,vBase,vP;varying vec2 vMat;
void main(){vec3 p=uRotate*(aPos-uPivot)+uPivot+uOffset;vec3 q=p-uCenter;
gl_Position=vec4(dot(q,uR)*uScale.x,dot(q,uU)*uScale.y,-dot(q,uD)/100.0,1.0);
vP=p;vN=normalize(uRotate*aNormal);vBase=mix(aColor.rgb,aColor.rgb*uPaint,aColor.a);vMat=aMat;}`;
const FRAG=`precision highp float;varying vec3 vN,vBase,vP;varying vec2 vMat;
uniform vec3 uD;uniform float uLights;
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
float lightStrength=clamp(vMat.y*6.7,0.0,1.0)*uLights;
vec3 lampCol=vec3(.93,.97,1.0);
if(vBase.r>vBase.g*1.7) lampCol=vec3(1.0,.115,.065);
col=mix(col,lampCol,lightStrength*.88);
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

function createRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true,depth:true});
 if(!gl)return createSoftwareRenderer(canvas);
 function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const mesh=build(),attrs={};for(let a of ['aPos','aNormal','aColor','aMat'])attrs[a]=gl.getAttribLocation(prog,a);
 const uni={};for(let u of ['uR','uU','uD','uCenter','uOffset','uScale','uRotate','uPivot','uPaint','uLights'])uni[u]=gl.getUniformLocation(prog,u);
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
  const bg=opts.background||[.10,.137,.159];gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);
  for(let [key,value] of [['uR',c.R],['uU',c.U],['uD',c.D],['uCenter',c.center],['uPaint',parse(opts.paint||'#64ad8e')]])gl.uniform3fv(uni[key],value);
  gl.uniform2fv(uni.uScale,[2/viewW,2/viewH]);gl.uniform1f(uni.uLights,opts.lights?1:0);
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
function createSoftwareRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Нет доступного графического контекста');
 const mesh=build(true), L=norm([.3,-.48,.95]), L2=norm([-.56,.55,.35]);
 let image=null,depth=null,bodyOut=null,wheelOut=null;
 function render(opts={}){
  const width=canvas.width,height=canvas.height;if(!width||!height)return;
  if(!image||image.width!==width||image.height!==height){
   image=ctx.createImageData(width,height);depth=new Float32Array(width*height);
  }
  const out=image.data, bg=opts.background||[.10,.137,.159],br=Math.round(bg[0]*255),bgc=Math.round(bg[1]*255),bb=Math.round(bg[2]*255);
  for(let k=0;k<out.length;k+=4){out[k]=br;out[k+1]=bgc;out[k+2]=bb;out[k+3]=255}depth.fill(-Infinity);
  const c=camera(opts),pose=sceneTransforms(opts),paint=parse(opts.paint||'#64ad8e');
  if(opts.view!=='game'&&opts.view!=='top')c.center[2]+=pose.raise*.70;
  const span=opts.span??57,scale=width/(span*2),D=c.D,R=c.R,U=c.U,C=c.center,
    H1=norm(add(L,D)),H2=norm(add(L2,D)),cx=width*.5,cy=height*.5;
  const lighting=opts.lights?1:0;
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
      light=clamp(em*6.7,0,1)*lighting*.88,red=r>gg*1.7;
    values[k+3]=255*clamp(mix(r*shade+.80*spec+glass*.014+.059*sky,red?1:.93,light),0,1);
    values[k+4]=255*clamp(mix(gg*shade+.91*spec+glass*.022+.088*sky,red?.115:.97,light),0,1);
    values[k+5]=255*clamp(mix(b*shade+spec+glass*.029+.105*sky,red?.065:1,light),0,1)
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
      out[k]=ra+u*rb+v*rc;out[k+1]=ga+u*gb+v*gc;out[k+2]=ba+u*bb0+v*bc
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
root.Volvo850={build,createRenderer,createSoftwareRenderer,camera,dimensions:{length:94.2,width:35.2,height:Z(613),axles}};
if(typeof module!=='undefined'&&module.exports)module.exports=root.Volvo850;
})(typeof window!=='undefined'?window:globalThis);
