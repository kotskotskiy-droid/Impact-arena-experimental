'use strict';
// v33.1.1: observer-space lighting, connected randomized roads, independent drivers.
let v34SightCache=null;
const V34_GRID_SIZE=200,V34_GRID_THRESHOLD=16;
const _v34ObsGrid=new Map(),_v34ObsBuckets=[],_v34ObsIdx=[],_v34CarPool=[],_v34Angles=[],_v34Meta=[],_v34MetaPool=[];
let _v34ObsRef=null,_v34ObsLen=-1,_v34ObsVer=0,_v34ObsUsed=0,_v34SyncPass=0,_v34SyncedInPass=false;
let _v34SnapX=new Float64Array(0),_v34SnapY=new Float64Array(0),_v34SnapVR=new Float64Array(0),_v34SnapR=new Float64Array(0),_v34SnapHX=new Float64Array(0),_v34SnapHY=new Float64Array(0),_v34SnapA=new Float64Array(0),_v34SnapNC=new Uint8Array(0);
let _v34Stamp=new Int32Array(0),_v34StampId=0;
function _v34Key(cx,cy){return ((cx+0x20000)&0x3ffff)*0x40000+((cy+0x20000)&0x3ffff);}
function _v34Cmp(a,b){return a-b;}
function v34InvalidateCache(){_v34ObsRef=null;_v34ObsLen=-1;v34SightCache=null;_v34ObsVer++;}
function _v34Insert(key,idx){
 let b=_v34ObsGrid.get(key);
 if(!b){if(_v34ObsUsed<_v34ObsBuckets.length){b=_v34ObsBuckets[_v34ObsUsed];b.length=0;}else{b=[];_v34ObsBuckets.push(b);}_v34ObsUsed++;_v34ObsGrid.set(key,b);}
 b.push(idx);
}
function _v34RebuildObsGrid(){
 const len=obstacles.length;
 _v34ObsRef=obstacles;_v34ObsLen=len;_v34ObsVer++;_v34ObsGrid.clear();_v34ObsUsed=0;
 if(_v34Stamp.length<len){
  const cap=Math.max(len,_v34Stamp.length*2||64);
  _v34Stamp=new Int32Array(cap);_v34SnapX=new Float64Array(cap);_v34SnapY=new Float64Array(cap);
  _v34SnapVR=new Float64Array(cap);_v34SnapR=new Float64Array(cap);_v34SnapHX=new Float64Array(cap);
  _v34SnapHY=new Float64Array(cap);_v34SnapA=new Float64Array(cap);_v34SnapNC=new Uint8Array(cap);
 }
 for(let i=0;i<len;i++){
  const o=obstacles[i],x=o?o.x:0,y=o?o.y:0,vr=o&&o.visionR?o.visionR:0,r=o&&o.r?o.r:0,hx=o&&o.hx?o.hx:0,hy=o&&o.hy?o.hy:0,a=o&&o.a?o.a:0,nc=o&&o.noCollision?1:0;
  _v34SnapX[i]=x;_v34SnapY[i]=y;_v34SnapVR[i]=vr;_v34SnapR[i]=r;_v34SnapHX[i]=hx;_v34SnapHY[i]=hy;_v34SnapA[i]=a;_v34SnapNC[i]=nc;
  if(!o)continue;
  const br=Math.max(vr,r,0);
  const minX=Math.floor((x-br)/V34_GRID_SIZE),maxX=Math.floor((x+br)/V34_GRID_SIZE);
  const minY=Math.floor((y-br)/V34_GRID_SIZE),maxY=Math.floor((y+br)/V34_GRID_SIZE);
  for(let cy=minY;cy<=maxY;cy++)for(let cx=minX;cx<=maxX;cx++)_v34Insert(_v34Key(cx,cy),i);
 }
}
// Nested read-only scopes, never spanning a game update or mutation.
function v34BeginPass(){if(iaOptV34&&_v34SyncPass++===0)_v34SyncedInPass=false;}
function v34EndPass(){if(iaOptV34&&_v34SyncPass>0&&--_v34SyncPass===0)_v34SyncedInPass=false;}
function _v34SyncObsGrid(){
 const len=obstacles.length;
 if(_v34SyncPass>0&&_v34SyncedInPass&&_v34ObsRef===obstacles&&_v34ObsLen===len)return;
 _v34SyncObsGridExact(len);
 if(_v34SyncPass>0)_v34SyncedInPass=true;
}
function _v34SyncObsGridExact(len){
 if(len<V34_GRID_THRESHOLD){if(_v34ObsRef!==obstacles||_v34ObsLen!==len){_v34ObsRef=obstacles;_v34ObsLen=len;_v34ObsVer++;}return;}
 if(_v34ObsRef!==obstacles||_v34ObsLen!==len){_v34RebuildObsGrid();return;}
 for(let i=0;i<len;i++){
  const o=obstacles[i],x=o?o.x:0,y=o?o.y:0,vr=o&&o.visionR?o.visionR:0,r=o&&o.r?o.r:0,hx=o&&o.hx?o.hx:0,hy=o&&o.hy?o.hy:0,a=o&&o.a?o.a:0,nc=o&&o.noCollision?1:0;
  if(x!==_v34SnapX[i]||y!==_v34SnapY[i]||vr!==_v34SnapVR[i]||r!==_v34SnapR[i]||hx!==_v34SnapHX[i]||hy!==_v34SnapHY[i]||a!==_v34SnapA[i]||nc!==_v34SnapNC[i]){_v34RebuildObsGrid();return;}
 }
}
function _v34QueryObs(minX,maxX,minY,maxY,sorted=true){
 if(++_v34StampId===0x7fffffff){_v34Stamp.fill(0);_v34StampId=1;}
 const stamp=_v34StampId;_v34ObsIdx.length=0;
 const gx0=Math.floor(minX/V34_GRID_SIZE),gx1=Math.floor(maxX/V34_GRID_SIZE);
 const gy0=Math.floor(minY/V34_GRID_SIZE),gy1=Math.floor(maxY/V34_GRID_SIZE);
 for(let cy=gy0;cy<=gy1;cy++)for(let cx=gx0;cx<=gx1;cx++){
  const b=_v34ObsGrid.get(_v34Key(cx,cy));if(!b)continue;
  for(let k=0;k<b.length;k++){const idx=b[k];if(_v34Stamp[idx]!==stamp){_v34Stamp[idx]=stamp;_v34ObsIdx.push(idx);}}
 }
 if(sorted&&_v34ObsIdx.length>1)_v34ObsIdx.sort(_v34Cmp);
 return _v34ObsIdx;
}
function v34Blockers(x,y,range,owner=null){
 const result=[],len=obstacles.length;
 if(len<V34_GRID_THRESHOLD){
  for(let i=0;i<len;i++){const o=obstacles[i],dx=o.x-x,dy=o.y-y,lim=range+(o.visionR||o.r)+20;if(dx*dx+dy*dy<lim*lim)result.push(o);}
 }else{
  _v34SyncObsGrid();
  const idxs=_v34QueryObs(x-range-20,x+range+20,y-range-20,y+range+20);
  for(let k=0;k<idxs.length;k++){const o=obstacles[idxs[k]],dx=o.x-x,dy=o.y-y,lim=range+(o.visionR||o.r)+20;if(dx*dx+dy*dy<lim*lim)result.push(o);}
 }
 for(let i=0;i<cars.length;i++){
  const c=cars[i];if(c===owner||c.sv32Gone)continue;
  if((c.tanker||c.truck)&&c.trailer){const v=c.trailer,hx=v.spec.length*.48,hy=v.spec.width*.48;if(Math.hypot(v.x-x,v.y-y)<range+hx+hy)result.push({x:v.x,y:v.y,a:v.a,hx,hy,r:Math.hypot(hx,hy),vehicle:c});}
  const hx=c.spec.length*.48,hy=c.spec.width*.48,dx=c.x-x,dy=c.y-y,lim=range+hx+hy;
  if(dx*dx+dy*dy<lim*lim){
   let w=_v34CarPool[i];if(!w){w={x:0,y:0,hx:0,hy:0,a:0,r:0,vehicle:c};_v34CarPool[i]=w;}
   w.x=c.x;w.y=c.y;w.hx=hx;w.hy=hy;w.a=c.a;w.r=Math.hypot(hx,hy);w.vehicle=c;
   result.push(w);
  }
 }
 return result;
}
function v34Ray(o,x,y,dx,dy,r){return svRayHit(o,x,y,dx,dy,r,true);}
function v34Clear(x,y,tx,ty,owner=null,target=null,ignoreCars=false){
 const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);if(d<3)return true;
 const ux=dx/d,uy=dy/d,maxD=d-3,len=obstacles.length;
 if(len<V34_GRID_THRESHOLD){
  for(let i=0;i<len;i++){const o=obstacles[i],ox=o.x-x,oy=o.y-y,lim=d+(o.visionR||o.r)+20;if(ox*ox+oy*oy>=lim*lim)continue;if(v34Ray(o,x,y,ux,uy,maxD)<maxD)return false;}
 }else{
  _v34SyncObsGrid();
  // Grid cells already cover each obstacle's bounding radius. Only boolean hit/no-hit matters.
  const minX=iaOptV34?Math.min(x,tx)-20:x-d-20,maxX=iaOptV34?Math.max(x,tx)+20:x+d+20,minY=iaOptV34?Math.min(y,ty)-20:y-d-20,maxY=iaOptV34?Math.max(y,ty)+20:y+d+20;
  const idxs=_v34QueryObs(minX,maxX,minY,maxY,!iaOptV34);
  for(let k=0;k<idxs.length;k++){const o=obstacles[idxs[k]],ox=o.x-x,oy=o.y-y,lim=d+(o.visionR||o.r)+20;if(ox*ox+oy*oy>=lim*lim)continue;if(v34Ray(o,x,y,ux,uy,maxD)<maxD)return false;}
 }
 if(ignoreCars)return true;
 for(let i=0;i<cars.length;i++){
  const c=cars[i];if(c===owner||c===target||c.sv32Gone)continue;
  if((c.truck||c.tanker)&&c.trailer){const v=c.trailer,hx=v.spec.length*.48,hy=v.spec.width*.48,r=Math.hypot(hx,hy);if(Math.hypot(v.x-x,v.y-y)<d+r&&Math.hypot(v.x-tx,v.y-ty)>r+1&&v34Ray({x:v.x,y:v.y,a:v.a,hx,hy,r},x,y,ux,uy,maxD)<maxD)return false;}
  const hx=c.spec.length*.48,hy=c.spec.width*.48,ox=c.x-x,oy=c.y-y,lim=d+hx+hy;
  if(ox*ox+oy*oy>=lim*lim)continue;
  const r=Math.hypot(hx,hy),tdx=c.x-tx,tdy=c.y-ty,tr=r+1;
  if(tdx*tdx+tdy*tdy<tr*tr)continue;
  const ca=Math.cos(c.a),sa=Math.sin(c.a),rx=x-c.x,ry=y-c.y,p=rx*ca+ry*sa,q=-rx*sa+ry*ca,u=ux*ca+uy*sa,v=-ux*sa+uy*ca;
  let lo=0,hi=maxD,hit=true;
  if(Math.abs(u)<1e-8){if(Math.abs(p)>hx)hit=false;}else{let a=(-hx-p)/u,b=(hx-p)/u;if(a>b){const t=a;a=b;b=t;}if(a>lo)lo=a;if(b<hi)hi=b;if(lo>hi)hit=false;}
  if(hit){if(Math.abs(v)<1e-8){if(Math.abs(q)>hy)hit=false;}else{let a=(-hy-q)/v,b=(hy-q)/v;if(a>b){const t=a;a=b;b=t;}if(a>lo)lo=a;if(b<hi)hi=b;if(lo>hi)hit=false;}}
  if(hit&&lo<maxD)return false;
 }
 return true;
}
// Visual beams end at the first obstacle on the ground, but illuminate its visible surface.
function v34SurfaceEnd(m,dx,dy,entry,limit){
 if(!m)return entry;
 let end=limit;
 if(m.hx){
  const u=dx*m.ca+dy*m.sa,v=-dx*m.sa+dy*m.ca;
  if(Math.abs(u)>=1e-8)end=Math.min(end,((u>0?m.hx:-m.hx)-m.p)/u);
  if(Math.abs(v)>=1e-8)end=Math.min(end,((v>0?m.hy:-m.hy)-m.q)/v);
 }else{
  const t=m.tx*dx+m.ty*dy,side=m.tx*dy-m.ty*dx;
  end=Math.min(end,t+Math.sqrt(Math.max(0,m.br2-side*side)));
 }
 return Math.max(entry,end);
}
function v34MetaSlot(i){
 if(!iaOptV34||i>=2048)return {};
 let m=_v34MetaPool[i];if(!m){m={hx:0,hy:0,ca:0,sa:0,p:0,q:0,tx:0,ty:0,br:0,br2:0};_v34MetaPool[i]=m;}return m;
}
// Coarse angular index: preserve every original angle, blocker order and exact
// ray intersection. Include an extra bin on both sides and a larger epsilon
// than the exact bounding-circle filter to cover wrap and floating-point edges.
const V34_RAY_BINS=64,V34_RAY_STEP=TAU/V34_RAY_BINS;
const _v34RayBins=Array.from({length:V34_RAY_BINS},()=>[]);
function v34BinIndex(a){return (Math.floor(a/V34_RAY_STEP)%V34_RAY_BINS+V34_RAY_BINS)%V34_RAY_BINS;}
function v34BinMeta(m,d,a){
 const r=m.br+1e-7*(1+Math.abs(m.br)+d);
 if(!Number.isFinite(r)||!Number.isFinite(d+a)||m.br<0||d<=r){for(const b of _v34RayBins)b.push(m);return;}
 const delta=Math.asin(Math.min(1,r/d)),lo=Math.floor((a-delta)/V34_RAY_STEP)-1,hi=Math.floor((a+delta)/V34_RAY_STEP)+1;
 for(let j=lo;j<=hi;j++)_v34RayBins[(j%V34_RAY_BINS+V34_RAY_BINS)%V34_RAY_BINS].push(m);
}
function v34Clip(g,x,y,reach,near,start=-Math.PI,end=Math.PI,rangeFn=null,surface=null){
 const N=Math.max(32,Math.ceil((end-start)*30)),span=end-start,endT=start+TAU;
 const useBins=iaOptRayBins&&near.length>=10;
 if(useBins)for(const b of _v34RayBins)b.length=0;
 _v34Angles.length=0;_v34Meta.length=0;
 for(let i=0;i<=N;i++)_v34Angles.push(start+span*i/N);
 const add=(a)=>{while(a<start)a+=TAU;while(a>endT)a-=TAU;if(a>=start&&a<=end)_v34Angles.push(a);};
 for(let i=0;i<near.length;i++){
  const o=near[i],dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  if(o.hx){
   const co=Math.cos(o.a),si=Math.sin(o.a),hx=o.hx,hy=o.hy,rx=-dx,ry=-dy;
   const p=rx*co+ry*si,q=-rx*si+ry*co;
   for(let sx=-1;sx<=1;sx+=2)for(let sy=-1;sy<=1;sy+=2){const xx=sx*hx,yy=sy*hy,b=Math.atan2(dy+xx*si+yy*co,dx+xx*co-yy*si);add(b-.002);add(b+.002);}
   const m=v34MetaSlot(_v34Meta.length);m.hx=hx;m.hy=hy;m.ca=co;m.sa=si;m.p=p;m.q=q;m.tx=dx;m.ty=dy;m.br=o.r;m.br2=o.r*o.r;_v34Meta.push(m);if(useBins)v34BinMeta(m,d,a);
  }else{
   const rad=o.visionR||o.r;
   if(d>rad){const b=Math.asin(rad/d);add(a-b-.002);add(a-b+.002);add(a+b-.002);add(a+b+.002);}
   if(!(o.visionR&&d<rad)){const m=v34MetaSlot(_v34Meta.length);m.hx=0;m.tx=dx;m.ty=dy;m.br=rad;m.br2=rad*rad;_v34Meta.push(m);if(useBins)v34BinMeta(m,d,a);}
  }
 }
 _v34Angles.sort(_v34Cmp);
 const pts=new Array(_v34Angles.length);if(surface){surface.length=pts.length;surface.hit=false;}
 for(let k=0;k<_v34Angles.length;k++){
  const a=_v34Angles[k],dx=Math.cos(a),dy=Math.sin(a);
  const limit=rangeFn?rangeFn(a):reach;let r=limit,first=null;
  const candidates=useBins?_v34RayBins[v34BinIndex(a)]:_v34Meta;
  for(let i=0;i<candidates.length;i++){
   const m=candidates[i],t=m.tx*dx+m.ty*dy;
   const eps=m.hx?1e-9*(1+m.br+Math.abs(t)):0;
   if(t+m.br < -eps||t-m.br>r+eps)continue;
   const side=m.tx*dy-m.ty*dx;
   if(m.hx?Math.abs(side)>m.br+eps:Math.abs(side)>=m.br)continue;
   if(m.hx){
    const u=dx*m.ca+dy*m.sa,v=-dx*m.sa+dy*m.ca;let lo=0,hi=r,hit=true;
    if(Math.abs(u)<1e-8){if(Math.abs(m.p)>m.hx)hit=false;}else{let s0=(-m.hx-m.p)/u,s1=(m.hx-m.p)/u;if(s0>s1){const tmp=s0;s0=s1;s1=tmp;}if(s0>lo)lo=s0;if(s1<hi)hi=s1;if(lo>hi)hit=false;}
    if(hit){if(Math.abs(v)<1e-8){if(Math.abs(m.q)>m.hy)hit=false;}else{let s0=(-m.hy-m.q)/v,s1=(m.hy-m.q)/v;if(s0>s1){const tmp=s0;s0=s1;s1=tmp;}if(s0>lo)lo=s0;if(s1<hi)hi=s1;if(lo>hi)hit=false;}}
    if(hit&&lo<r){r=lo;first=m;}
   }else{
    const root=Math.sqrt(Math.max(0,m.br2-side*side));if(t+root<0)continue;const h=Math.max(0,t-root);if(h<r){r=h;first=m;}
   }
  }
  pts[k]=[x+dx*r,y+dy*r];
  if(surface){const end=v34SurfaceEnd(first,dx,dy,r,limit);if(end>r+1e-6){surface[k]=[x+dx*end,y+dy*end];surface.hit=true;}else surface[k]=pts[k];}
 }
 return pts;
}
function v34Trace(g,pts,origin=null){if(origin)g.moveTo(origin.x,origin.y);for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i||origin)g.lineTo(x,y);else g.moveTo(x,y);}g.closePath();}
function v34Path(g,pts,origin=null){g.beginPath();v34Trace(g,pts,origin);}
function v34SightClip(g,withSurface=false){
 _v34SyncObsGrid();const p=player,mapId=customRun.id,c=v34SightCache;
 if(!c||c.map!==mapId||c.clock!==clock||c.cx!==view.cx||c.cy!==view.cy||c.s!==view.s||c.rot!==view.rotation||c.w!==view.w||c.h!==view.h||c.px!==p.x||c.py!==p.y||c.obsVer!==_v34ObsVer||c.weather!==svWeather()){
  const phase=iaPerfPhaseStart(),span=Math.hypot(view.w,view.h)/view.s+60,surface=[],vision=iaOptRayBins?sv29WeatherVision():null,basis=iaOptRayBins?sv29ScreenRayBasis(p):null;
  const pts=v34Clip(g,p.x,p.y,span,v34Blockers(p.x,p.y,span,p),-Math.PI,Math.PI,a=>iaRenderSightRay(p,a,basis,vision)+3,surface);
  iaPerfPhaseEnd(8,phase);
  v34SightCache={map:mapId,clock,cx:view.cx,cy:view.cy,s:view.s,rot:view.rotation,w:view.w,h:view.h,px:p.x,py:p.y,obsVer:_v34ObsVer,weather:svWeather(),pts,surface};
 }
 v34Path(g,withSurface?v34SightCache.surface:v34SightCache.pts);g.clip();
}
function v34BeamGeometry(g,l){
 if(!l.v34Clip){const phase=iaPerfPhaseStart(),surface=[];l.v34Clip=v34Clip(g,l.x,l.y,l.r*1.05,v34Blockers(l.x,l.y,l.r*1.18,l.owner),l.a-l.arc-.06,l.a+l.arc+.06,null,surface);l.v34SurfaceClip=surface;iaPerfPhaseEnd(9,phase);}
}
function v34BeamClip(g,l,mode='ground'){
 v34BeamGeometry(g,l);
 if(mode==='surfaceOnly'){
  if(!l.v34SurfaceClip.hit)return false;
  g.beginPath();v34Trace(g,l.v34SurfaceClip,l);v34Trace(g,l.v34Clip,l);g.clip('evenodd');
 }else{v34Path(g,mode==='full'?l.v34SurfaceClip:l.v34Clip,l);g.clip();}
 return true;
}
// Conservative screen test for a world-space disk, including shake/AA.
function v34DiskMayTouchView(x,y,r,pad=4){
 if(!iaOptLightCull||!Number.isFinite(x+y+r)||r<0)return true;
 const rot=view.rotation||0,co=Math.cos(rot),si=Math.sin(rot),s=view.s,dx=x-view.cx,dy=y-view.cy,lim=r*s+Math.abs(shake)*.5+pad;
 const sx=view.w*.5+(dx*co-dy*si)*s,sy=view.h*.5+(dx*si+dy*co)*s;
 return sx+lim>=0&&sx-lim<=view.w&&sy+lim>=0&&sy-lim<=view.h;
}
function v34Beam(g,l,mask=false,surfaceOnly=false){
 g.save();if(!v34BeamClip(g,l,surfaceOnly?'surfaceOnly':mask?'full':'ground')){g.restore();return;}
 g.translate(l.x,l.y);g.rotate(l.a);g.globalAlpha=l.alpha*(mask?1:(l.color==='#ff2724'?.75:l.kind==='head'?.37:.56)*(.20+.80*v33Darkness()));
 if(!mask)g.globalCompositeOperation=l.color==='#ff2724'?'source-over':'screen';
 const w=Math.tan(l.arc)*l.r*2;g.translate(0,-w/2);g.drawImage(l.search?sv712SearchTexture(mask?'#000000':l.color):sv32BeamTexture(l.arc,mask?'#000000':l.color,l.profile),0,0,l.r,w);g.restore();
}
function iaPlayerHeadlight(l){return l.owner===player&&(l.kind==='head'||l.owl);}
function v34GroundLights(g){
 const span=Math.hypot(view.w,view.h)/view.s*.65,lights=sv32Lights(),visible=l=>Math.hypot(l.x-view.cx,l.y-view.cy)<span+l.r&&v34DiskMayTouchView(l.x,l.y,l.r*1.05);
 g.save();v34BeginPass();try{
  g.save();v34SightClip(g);for(const l of lights)if(!iaPlayerHeadlight(l)&&visible(l))v34Beam(g,l);sv710WaterLights(g);g.restore();
  for(const l of lights)if(iaPlayerHeadlight(l)&&visible(l))v34Beam(g,l);
 }finally{v34EndPass();g.restore();}
}
// Draw only the added surface strip after vehicles and objects have been painted.
function v34SurfaceLights(g){
 if(!v34SightCache?.surface)return;const span=Math.hypot(view.w,view.h)/(2*view.s),lights=sv32Lights(),visible=l=>l.v34SurfaceClip?.hit&&(!iaOptV34||Math.hypot(l.x-view.cx,l.y-view.cy)<=span+l.r*1.05+8);
 g.save();v34Path(g,v34SightCache.surface);g.clip();for(const l of lights)if(!iaPlayerHeadlight(l)&&visible(l))v34Beam(g,l,false,true);g.restore();
 for(const l of lights)if(iaPlayerHeadlight(l)&&visible(l))v34Beam(g,l,false,true);
}
// Transient visual light: bounded, reused textures and data. Never queried by AI,
// weapon targeting, map discovery or other simulation rules.
const v34FxLights=[],v34FxPool=[],v34FxTextures=new Map();
let v34StormFlash=0;
function v34NightBars(){return matchMode==='custom'&&customRun?.survival&&v33Darkness()>.01;}
function v34PrepareFxLights(){
 for(const l of v34FxLights){l.fx=null;l.owner=null;}v34FxLights.length=0;v34StormFlash=0;
 if(matchMode!=='custom'||!customRun?.survival||v33Darkness()<.01)return;
 v34StormFlash=clamp((customRun.thunder||0)*2.6,0,1);
 if(!survFx.length)return;
 const span=Math.hypot(view.w,view.h)/(2*view.s)+Math.abs(shake)/view.s+10;
 for(const f of survFx){
  if(f.life<=0)continue;
  let x=f.x,y=f.y,tx=x,ty=y,r,alpha,color;
  switch(f.type){
   case 'muzzle':r=f.big?112:77;alpha=.94;color='#ffb75f';break;
   case 'rail':tx=f.tx;ty=f.ty;r=70;alpha=.92;color='#8bdfff';break;
   case 'bolt':tx=f.tx;ty=f.ty;r=66;alpha=.86;color='#a9baff';break;
   case 'flame':{const p=1-clamp(f.life/f.max,0,1),len=f.range*(.6+p*.5);tx=x+Math.cos(f.a)*len;ty=y+Math.sin(f.a)*len;r=48;alpha=.72;color='#ff9f45';break;}
   case 'flash':r=f.r;alpha=f.alpha??.94;color='#ffb75f';break;
   default:continue;
  }
  if(!(r>0)||!Number.isFinite(x+y+tx+ty))continue;
  const dx=(x+tx)*.5-view.cx,dy=(y+ty)*.5-view.cy,reach=span+r+Math.hypot(tx-x,ty-y)*.5;
  if(dx*dx+dy*dy>reach*reach)continue;
  const i=v34FxLights.length,l=v34FxPool[i]??(v34FxPool[i]={});
  Object.assign(l,{x,y,tx,ty,r,alpha:alpha*clamp(f.life/f.max,0,1),color,owner:f.owner??null,fx:f});v34FxLights.push(l);
 }
}
function v34FxTexture(color,strip){
 const key=color+(strip?'|strip':'|disk');let cv=v34FxTextures.get(key);if(cv)return cv;
 cv=document.createElement('canvas');cv.width=strip?2:128;cv.height=128;const q=cv.getContext('2d');
 const grad=strip?q.createLinearGradient(0,0,0,128):q.createRadialGradient(64,64,0,64,64,64);
 if(strip){for(const [at,a] of [[0,'00'],[.18,'30'],[.37,'ba'],[.5,'ff'],[.63,'ba'],[.82,'30'],[1,'00']])grad.addColorStop(at,color+a);}
 else{for(const [at,a] of [[0,'ff'],[.26,'ba'],[.64,'30'],[1,'00']])grad.addColorStop(at,color+a);}
 q.fillStyle=grad;q.fillRect(0,0,cv.width,cv.height);v34FxTextures.set(key,cv);return cv;
}
function v34DrawFxLights(g,mask,dark){
 if(!v34FxLights.length)return;
 g.save();g.globalCompositeOperation=mask?'destination-out':'screen';
 for(const l of v34FxLights){
  const {x,y,tx,ty,r}=l,dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy),disk=v34FxTexture(l.color,false);
  g.globalAlpha=l.alpha*(mask?1:dark*.50);
  if(len>1){
   g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
   g.drawImage(v34FxTexture(l.color,true),0,-r,len,r*2);g.restore();
   g.drawImage(disk,tx-r,ty-r,r*2,r*2);
  }
  g.drawImage(disk,x-r,y-r,r*2,r*2);
 }
 g.restore();
}
function v34FxCarVisible(c){
 if(c.sv32Gone||c.tankerEscaped||sv711DustBlocked(player.x,player.y,c.x,c.y))return false;
 const dx=c.x-player.x,dy=c.y-player.y,d=Math.hypot(dx,dy);
 if(d>sv29ScreenRay(player,Math.atan2(dy,dx),sv29WeatherVision()))return false;
 let lit=v34StormFlash>.28;
 if(!lit)for(const l of v34FxLights){
  if(l.alpha<.12)continue;
  const ux=l.tx-l.x,uy=l.ty-l.y,den=ux*ux+uy*uy,t=den?clamp(((c.x-l.x)*ux+(c.y-l.y)*uy)/den,0,1):0;
  const x=l.x+ux*t,y=l.y+uy*t,ex=c.x-x,ey=c.y-y,r=l.r*.8;
  if(ex*ex+ey*ey<r*r&&v34Clear(x,y,c.x,c.y,l.owner,c)){lit=true;break;}
 }
 return lit&&v34Clear(player.x,player.y,c.x,c.y,player,c);
}
function v34RenderCars(visible){
 if(!v34FxLights.length&&v34StormFlash<=.28)return visible;
 let out=visible;
 for(const c of cars)if(!visible.includes(c)&&v34FxCarVisible(c)){if(out===visible)out=visible.slice();out.push(c);}
 return out;
}
// World-space point light and finite-height shadows, cached at 10 Hz.
const iaFlareCache=new WeakMap();
function iaFlareShadowData(f){
 const r=sv32FlareRad(f),h=f.iaHeight??Math.max(1,65*(f.age<19?1-(f.age-4)/15:0)),old=iaFlareCache.get(f);
 if(old&&old.map===customRun.map&&Math.abs(old.age-f.age)<(f.iaRadius?.18:.1)&&Math.hypot(old.x-f.x,old.y-f.y)<3)return old;
 const d={map:customRun.map,age:f.age,x:f.x,y:f.y,r,h,blocks:[],polys:[],mask:old?.mask,tint:old?.tint,painted:false};
 const blockers=r>0?v34Blockers(f.x,f.y,r):[],trucks=new Set(),shapes=[];
 for(const o of blockers){const t=o.vehicle;if(t&&(t.truck||t.tanker)){if(!trucks.has(t)){trucks.add(t);shapes.push(...iaTruckShadowShapes(t));}}else shapes.push(o);}
 function shadow(base,height,receiver=0){
  if(height<=receiver)return [];
  const factor=height>=h?1e8:(h-receiver)/Math.max(.01,h-height),far=base.map(([x,y])=>{const vx=x-f.x,vy=y-f.y,z=Math.max(1,Math.min(factor,(r+40)/Math.max(.01,Math.hypot(vx,vy))));return [f.x+vx*z,f.y+vy*z];}),out=[];
  for(let i=0;i<base.length;i++){const j=(i+1)%base.length,A=base[i],B=base[j];if((B[1]-A[1])*(A[0]-f.x)-(B[0]-A[0])*(A[1]-f.y)>0)out.push([A,B,far[j],far[i]]);}
  return out;
 }
 for(const o of shapes){
  if(f.iaOwner&&o.object===f.iaOwner)continue;
  const k=o.object?.type||'',rad=o.visionR||o.r||8,co=Math.cos(o.a||0),si=Math.sin(o.a||0);
  const height=o.height??(o.vehicle?(o.vehicle.tanker||o.vehicle.truck?43:22):k&&mapBuilding(k)?(k.startsWith('flat')?70:k.startsWith('house')?52:42)*(o.object?.destroyed?.24:1):k==='tree'?58:k==='bush'?9:k==='streetlamp'||k==='watchtower'?65:/truck|cabover/i.test(k)?43:k==='wreck'?13:k==='cone'?8:14);
  if(Math.hypot(o.x-f.x,o.y-f.y)<2)continue;
  const base=o.pts||(o.hx&&o.hy?[[-o.hx,-o.hy],[o.hx,-o.hy],[o.hx,o.hy],[-o.hx,o.hy]].map(([x,y])=>[o.x+x*co-y*si,o.y+x*si+y*co]):Array.from({length:10},(_,i)=>[o.x+rad*Math.cos(i*TAU/10),o.y+rad*Math.sin(i*TAU/10)]));
  if(o.part){const roofs=shapes.filter(p=>p.vehicle===o.vehicle&&p.pts&&p.height>=20);
   d.polys.push({quads:shadow(base,height),exclude:roofs.map(p=>p.pts)});
   // Only the excess height casts onto a neighbouring roof, not the full ground shadow.
   for(const roof of roofs)if(roof.part!==o.part&&height>roof.height&&h>roof.height)d.polys.push({quads:shadow(base,height,roof.height),inside:roof.pts});
  }else d.polys.push({quads:shadow(base,height)});
  d.blocks.push({x:o.x,y:o.y,a:o.a||0,hx:o.hx,hy:o.hy,r:rad,visionR:rad,vehicle:o.vehicle,height});
 }
 iaFlareCache.set(f,d);return d;
}
function iaFlareLitAt(f,x,y,target){
 const d=iaFlareShadowData(f),dx=x-d.x,dy=y-d.y,len=Math.hypot(dx,dy);if(len>d.r||!d.r)return false;if(len<2)return true;
 for(const o of d.blocks){if(target&&o.vehicle===target)continue;const ox=x-o.x,oy=y-o.y;if(ox*ox+oy*oy<o.r*o.r)continue;const hit=v34Ray(o,d.x,d.y,dx/len,dy/len,len);if(hit<len-1&&o.height>=d.h*(1-hit/len))return false;}
 return true;
}
function iaFlarePool(g,f,mask){
 const r=sv32FlareRad(f);if(!r||!v34DiskMayTouchView(f.x,f.y,r))return;
 const d=iaFlareShadowData(f),size=f.iaRadius?192:512;
 if(!d.painted){
  const cv=d.mask||document.createElement('canvas');d.mask=cv;cv.width=cv.height=size;const q=cv.getContext('2d'),k=size/(2*d.r);
  q.setTransform(k,0,0,k,size/2-d.x*k,size/2-d.y*k);
  const grad=q.createRadialGradient(d.x,d.y,0,d.x,d.y,d.r);grad.addColorStop(0,'#000');grad.addColorStop(.46,'#000a');grad.addColorStop(1,'#0000');q.fillStyle=grad;q.fillRect(d.x-d.r,d.y-d.r,2*d.r,2*d.r);
  q.globalCompositeOperation='destination-out';q.fillStyle='#000';
  const trace=p=>{for(let i=0;i<p.length;i++)i?q.lineTo(...p[i]):q.moveTo(...p[i]);q.closePath();};
  for(const group of d.polys){q.save();
   if(group.exclude){q.beginPath();q.rect(d.x-d.r,d.y-d.r,2*d.r,2*d.r);for(const p of group.exclude)trace(p);q.clip('evenodd');}
   if(group.inside){q.beginPath();trace(group.inside);q.clip();}
   for(const p of group.quads){q.beginPath();trace(p);q.fill();}q.restore();
  }
  const tint=d.tint||document.createElement('canvas');d.tint=tint;tint.width=tint.height=size;const t=tint.getContext('2d');t.drawImage(cv,0,0);t.globalCompositeOperation='source-in';t.fillStyle=f.color||'#ffb55a';t.fillRect(0,0,size,size);d.painted=true;
 }
 g.save();g.globalCompositeOperation=mask?'destination-out':'screen';g.globalAlpha=mask?(f.iaAlpha??(f.age>=14?.8:1)):(f.iaTint??.12);g.drawImage(mask?d.mask:d.tint,d.x-d.r,d.y-d.r,d.r*2,d.r*2);g.restore();
}
function v34NightMask(q,g,scale,night,flash){
 const dark=v33Darkness(),shade=.02;
 if(dark<.01){
  // Draw the outside-of-sight shade directly, without another full-screen buffer.
  const span=Math.hypot(view.w,view.h)/view.s+80;g.save();svWorldTransform(g);g.save();v34SightClip(g,true);g.restore();
  g.beginPath();g.rect(view.cx-span,view.cy-span,span*2,span*2);v34Trace(g,v34SightCache.surface);g.fillStyle='rgba(0,0,0,.02)';g.fill('evenodd');g.restore();return;
 }
 q.clearRect(0,0,view.w,view.h);const moon=v33MoonNight(),base=Math.max(0,dark*((moon?.86:.94)-flash*.84)),alpha=Math.min(1,base+shade);
 q.fillStyle='rgba('+(moon?'7,15,32':'4,7,13')+','+alpha+')';q.fillRect(0,0,view.w,view.h);
 q.save();svWorldTransform(q);q.globalCompositeOperation='destination-out';
 iaRevealPlayerBody(q,scale);sv717Glyph(q,true);sv717WagonPool(q,true);
 q.save();const span=Math.hypot(view.w,view.h)/view.s*.65;v34BeginPass();try{v34SightClip(q,true);
 q.fillStyle='rgba(0,0,0,'+(alpha?1-base/alpha:1)+')';q.fill();
 for(const l of sv32Lights())if(!iaPlayerHeadlight(l)&&Math.hypot(l.x-view.cx,l.y-view.cy)<span+l.r){v34Beam(q,l,true);if(l.owner===player){const r=l.r>100?24:16;sv32Pool(q,l.x+Math.cos(l.a)*5,l.y+Math.sin(l.a)*5,r,.32*l.alpha);}}
 v34DrawFxLights(q,true,dark);if(svLaserFrame?.hit)sv32Pool(q,svLaserFrame.tx,svLaserFrame.ty,7,.7);
 for(const z of customRun.map.zones||[])if(z.faction&&z.faction!=='law'&&z.faction!=='wander'&&z.home){
  // The entire circular pool must be offscreen, accounting for rotating camera.
  if(iaOptLights){const dx=z.home.x-view.cx,dy=z.home.y-view.cy,limit=Math.hypot(view.w,view.h)/(2*view.s)+102;if(dx*dx+dy*dy>limit*limit)continue;}
  sv32Pool(q,z.home.x,z.home.y,100,.85);
 }
 }finally{v34EndPass();q.restore();}for(const l of sv32Lights())if(iaPlayerHeadlight(l)&&v34DiskMayTouchView(l.x,l.y,l.r*1.05)){v34Beam(q,l,true);sv32Pool(q,l.x+Math.cos(l.a)*5,l.y+Math.sin(l.a)*5,18,.33*l.alpha);}iaStreetLamps(q,true);for(const f of customRun.sv32Flares||[])iaFlarePool(q,f,true);q.restore();g.drawImage(svDarkCanvas,0,0,view.w,view.h);
 g.save();svWorldTransform(g);v34BeginPass();try{if(v34FxLights.length){g.save();v34SightClip(g,true);v34DrawFxLights(g,false,dark);g.restore();}v34SightClip(g);for(const l of sv32Lights()){if(Math.hypot(l.x-player.x,l.y-player.y)>span||!v34Clear(player.x,player.y,l.x,l.y,player,l.owner))continue;g.globalCompositeOperation='screen';sv32Pool(g,l.x,l.y,8,dark*.35*l.alpha,l.color);g.fillStyle=l.color;g.globalAlpha=dark*l.alpha*.8;g.beginPath();g.arc(l.x,l.y,1.5,0,TAU);g.fill();g.globalAlpha=1;}}finally{v34EndPass();g.restore();}g.save();svWorldTransform(g);iaStreetLamps(g,false);for(const f of customRun.sv32Flares||[])iaFlarePool(g,f,false);for(const t of cars)if((t.tanker||t.truck)&&iaTruckVisible(t))iaTruckMarkers(g,t,true);g.restore();
}
function v34DrawCanopies(g){const span=Math.hypot(view.w,view.h)/view.s*.72;for(const o of customRun.map.objects){if(!['tree','bush'].includes(o.type)||Math.hypot(o.x-view.cx,o.y-view.cy)>span+(MAP_OBJECTS[o.type]?.[1]||100))continue;g.save();if(Math.hypot(player.x-o.x,player.y-o.y)<(o.type==='tree'?36:MAP_OBJECTS.bush[1]))g.globalAlpha=.75;paintMapObject(g,o,false);g.restore();}}
function v34Door(c){return {x:c.x+Math.cos(c.a)*c.spec.length*.12-Math.sin(c.a)*(c.spec.width*.5+6),y:c.y+Math.sin(c.a)*c.spec.length*.12+Math.cos(c.a)*(c.spec.width*.5+6)};}
function v34People(){const e=customRun?.map?.hostage;return [...(customRun?.map?.zombies||[]),...(customRun?.map?.storyPeople||[]),...(e?.state==='running'&&e.person?[e.person]:[]),...cars.flatMap(c=>c.v34Person?[c.v34Person]:[])];}
function v34DriverTick(dt){
 for(const c of cars){if(c.campPerson>.12&&c.alive&&!c.v34Person){const q=v34Door(c);c.v34Person={...q,car:c.id,hp:14,a:c.a,dead:false,inCar:false};}
  const p=c.v34Person;if(!p||p.dead)continue;if(!c.alive){p.dead=true;continue;}
  const door=v34Door(c),home=c.factionHome,returning=c.alert||!home||!svNight()||Math.hypot(c.x-home.x,c.y-home.y)>125||c.campPerson<=0;
  if(returning){c.campPerson=1;if(iaBoardCar(p,c,dt)){c.v34Person=null;c.campPerson=0;}continue;}const q={x:home.x+Math.cos(c.unit*2.4)*24,y:home.y+Math.sin(c.unit*2.4)*24},d=Math.hypot(q.x-p.x,q.y-p.y);if(returning&&d<8){c.v34Person=null;c.campPerson=0;continue;}if(d>3){p.a=Math.atan2(q.y-p.y,q.x-p.x);p.x+=Math.cos(p.a)*Math.min(d,dt*54);p.y+=Math.sin(p.a)*Math.min(d,dt*54);}
  if(returning)c.campPerson=1;
 }
 for(const p of v34People()){if(p.dead||p.inCar)continue;if(p.sv717Zombie){if(p.grab)sv718GrabPose(p,player);else sv718Runover(p,player,dt);continue;}for(const c of cars){if(c.id===p.car||!c.alive)continue;const co=Math.cos(c.a),si=Math.sin(c.a),dx=p.x-c.x,dy=p.y-c.y,x=dx*co+dy*si,y=-dx*si+dy*co,L=c.spec.length*.48+4,B=c.spec.width*.48+4;if(Math.abs(x)>L||Math.abs(y)>B)continue;
 let nx=0,ny=0,over=0;if(L-Math.abs(x)<B-Math.abs(y)){nx=Math.sign(x||1);over=L-Math.abs(x);}else{ny=Math.sign(y||1);over=B-Math.abs(y);}const wx=nx*co-ny*si,wy=nx*si+ny*co;p.x+=wx*(over+1);p.y+=wy*(over+1);const speed=c.vx*wx+c.vy*wy;if(speed>18&&(p.hitAt||-10)<clock-.35){p.hitAt=clock;const victim=cars.find(v=>v.id===p.car);if(victim){victim.lastHit=c.id;victim.lastHitAt=clock;}sv25HitPerson(p,speed*.44);if(p.dead&&victim)victim.lootDropped=false;c.vx*=.96;c.vy*=.96;}}}
}
function iaPersonShadowPaint(g,q){g.fillStyle='#08101866';g.shadowColor='#07101777';g.shadowBlur=q>1?4:0;g.beginPath();g.ellipse(0,0,7,4,0,0,TAU);g.fill();g.shadowBlur=0;}
function v34DrawPeople(g){
 const q=v33Quality('Shadows'),scale=iaOptShadows&&iaShadowCameraStable&&q>1&&g.globalAlpha===1&&g.globalCompositeOperation==='source-over'?iaShadowScale():0,span=Math.hypot(view.w,view.h)/view.s;
 for(const p of v34People()){if(p.inCar||p.sv717Zombie&&p.dead||Math.hypot(p.x-view.cx,p.y-view.cy)>span||!p.grab&&!sv32Sight(player,p.x,p.y,!(p.sv717Zombie&&(p.sv719Burn>0||p.sv719Stun>0))))continue;
  g.save();g.translate(p.x,p.y);g.rotate(p.a||0);if(q&&!p.grab){const sp=scale?iaShadowGet('person|'+q,scale,7,4,4,sg=>iaPersonShadowPaint(sg,q),iaShadowAngle(g)):null;if(sp)iaShadowDraw(g,sp,3,4);else{g.save();g.translate(3,4);iaPersonShadowPaint(g,q);g.restore();}}
  if(p.sv717Zombie){sv718DrawZombie(g,p);g.restore();continue;}g.fillStyle=p.dead?'#514b42':'#827663';g.fillRect(-5,-3,10,6);g.fillStyle='#c6a98a';g.beginPath();g.arc(4,0,3,0,TAU);g.fill();g.restore();
 }
}
const V34_ROAD_CELL=192;
function _v34RoadKey(cx,cy){return ((cx+0x20000)&0x3ffff)*0x40000+((cy+0x20000)&0x3ffff);}
function v34RoadInvalidate(m){if(m&&m._v34RoadIdx)delete m._v34RoadIdx;}
function v34RoadIndex(m){
 const roads=m.roads||[],rLen=roads.length;
 let idx=m._v34RoadIdx;
 if(idx&&idx.roadsRef===roads&&idx.roadsLen===rLen&&idx.offset===(m.v34Offset||0))return idx;
 const segs=[],grid=new Map();
 let minCX=Infinity,maxCX=-Infinity,minCY=Infinity,maxCY=-Infinity;
 for(let ri=0;ri<rLen;ri++){
  const r=roads[ri],pts=r.p,hw=r.width*.5,hw2=hw*hw,isAsphalt=r.type==='asphalt';
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy,den=l2||1;
   const sMinX=(a.x<b.x?a.x:b.x)-hw,sMaxX=(a.x>b.x?a.x:b.x)+hw;
   const sMinY=(a.y<b.y?a.y:b.y)-hw,sMaxY=(a.y>b.y?a.y:b.y)+hw;
   const si=segs.length;
   segs.push({ri,ax:a.x,ay:a.y,dx,dy,den,hw,hw2,type:r.type,isAsphalt,minX:sMinX,maxX:sMaxX,minY:sMinY,maxY:sMaxY});
   const gx0=Math.floor(sMinX/V34_ROAD_CELL),gx1=Math.floor(sMaxX/V34_ROAD_CELL);
   const gy0=Math.floor(sMinY/V34_ROAD_CELL),gy1=Math.floor(sMaxY/V34_ROAD_CELL);
   if(gx0<minCX)minCX=gx0;if(gx1>maxCX)maxCX=gx1;
   if(gy0<minCY)minCY=gy0;if(gy1>maxCY)maxCY=gy1;
   for(let cy=gy0;cy<=gy1;cy++)for(let cx=gx0;cx<=gx1;cx++){const k=_v34RoadKey(cx,cy);let bucket=grid.get(k);if(!bucket){bucket=[];grid.set(k,bucket);}bucket.push(si);}
  }
 }
 idx={roadsRef:roads,roadsLen:rLen,offset:m.v34Offset||0,segs,grid,minCX,maxCX,minCY,maxCY,seen:new Uint32Array(segs.length),stamp:0};
 Object.defineProperty(m,'_v34RoadIdx',{value:idx,configurable:true});
 return idx;
}
function _v34SegDistance(x,y,s){const vx=x-s.ax,vy=y-s.ay,t=clamp((vx*s.dx+vy*s.dy)/s.den,0,1);return Math.hypot(vx-t*s.dx,vy-t*s.dy);}
function v34RoadSurfaceAt(m,x,y){
 const idx=v34RoadIndex(m),bucket=idx.grid.get(_v34RoadKey(Math.floor(x/V34_ROAD_CELL),Math.floor(y/V34_ROAD_CELL)));
 if(!bucket)return null;
 const segs=idx.segs;let foundDirt=false;
 for(let i=0;i<bucket.length;i++){
  const s=segs[bucket[i]];
  if(x<s.minX||x>s.maxX||y<s.minY||y>s.maxY)continue;
  if(_v34SegDistance(x,y,s)<s.hw){if(s.isAsphalt)return 'asphalt';if(s.type==='dirt')foundDirt=true;}
 }
 return foundDirt?'dirt':null;
}
function v34DistSeg(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);}
function v34RoadDist(m,x,y){
 const idx=v34RoadIndex(m),segs=idx.segs;
 if(!segs.length)return Infinity;
 const cx0=Math.floor(x/V34_ROAD_CELL),cy0=Math.floor(y/V34_ROAD_CELL);
 const maxRing=Math.max(Math.abs(cx0-idx.minCX),Math.abs(cx0-idx.maxCX),Math.abs(cy0-idx.minCY),Math.abs(cy0-idx.maxCY));
 let best=Infinity;
 if(maxRing>128||!Number.isFinite(maxRing)){let d=Infinity;for(const s of segs)d=Math.min(d,_v34SegDistance(x,y,s)-s.hw);return d;}
 const seen=idx.seen;if(idx.stamp===0xffffffff){seen.fill(0);idx.stamp=0;}const stamp=++idx.stamp;
 for(let ring=0;ring<=maxRing;ring++){
  const gy0=cy0-ring,gy1=cy0+ring,gx0=cx0-ring,gx1=cx0+ring;
  for(let cy=gy0;cy<=gy1;cy++)for(let cx=gx0;cx<=gx1;cx++){
   if(ring>0&&cy!==gy0&&cy!==gy1&&cx!==gx0&&cx!==gx1)continue;
   const bucket=idx.grid.get(_v34RoadKey(cx,cy));if(!bucket)continue;
   for(let k=0;k<bucket.length;k++){
    const si=bucket[k];if(seen[si]===stamp)continue;seen[si]=stamp;
    const s=segs[si],d=_v34SegDistance(x,y,s)-s.hw;
    if(d<best)best=d;
   }
  }
  const bound=Math.min((cx0+ring+1)*V34_ROAD_CELL-x,x-(cx0-ring)*V34_ROAD_CELL,(cy0+ring+1)*V34_ROAD_CELL-y,y-(cy0-ring)*V34_ROAD_CELL);
  if(best<bound-1e-6)break;
 }
 return best;
}
function v34Road(m,p,width,type='asphalt'){m.roads.push({p,width,type});v34RoadInvalidate(m);}
function v34Raster(m){v34RoadInvalidate(m);delete m.sv29Terrain;const d=mapDims(m),ordered=[...m.roads].sort((a,b)=>(a.type==='asphalt')-(b.type==='asphalt'));for(let ri=0;ri<ordered.length;ri++){const r=ordered[ri],w=r.width/2,w2=w*w,type=r.type,pts=r.p;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy||1,y0=Math.max(0,Math.floor(((a.y<b.y?a.y:b.y)-w)/MAP_CELL)),y1=Math.min(d.rows-1,Math.floor(((a.y>b.y?a.y:b.y)+w)/MAP_CELL)),x0=Math.max(0,Math.floor(((a.x<b.x?a.x:b.x)-w)/MAP_CELL)),x1=Math.min(d.cols-1,Math.floor(((a.x>b.x?a.x:b.x)+w)/MAP_CELL));for(let y=y0;y<=y1;y++){const py=(y+.5)*MAP_CELL,vy=py-a.y,row=y*d.cols;for(let x=x0;x<=x1;x++){const px=(x+.5)*MAP_CELL,vx=px-a.x,t=clamp((vx*dx+vy*dy)/den,0,1),ex=vx-t*dx,ey=vy-t*dy;if(Math.hypot(ex,ey)<=w)m.cells[row+x]=type;}}}}}
function v34Portal(m,side,target,name){const d=mapDims(m),t=svRand(.13,.87),pad=100,q=side===0?{x:t*d.w,y:pad,rot:90}:side===1?{x:d.w-pad,y:t*d.h,rot:180}:side===2?{x:t*d.w,y:d.h-pad,rot:270}:{x:pad,y:t*d.h,rot:0};return sv32Obj(m,'tunnel',q.x,q.y,q.rot,{target,name});}
function v34Signature(m){const d=mapDims(m),s=[];for(let y=0;y<24;y++)for(let x=0;x<24;x++)s.push(['asphalt','dirt','concrete'].includes(m.cells[Math.floor((y+.5)*d.rows/24)*d.cols+Math.floor((x+.5)*d.cols/24)]));return s;}
function v34Difference(a,b){let u=0,n=0;for(let i=0;i<a.length;i++){if(a[i]||b[i])u++;if(a[i]!==b[i])n++;}return n/Math.max(1,u);}
function v34Layout(id,from,forcedTopology=null){
 const depth=Number(id.split('-').at(-1))||2,big=iaGameRand()<.30,m=blankMap('Территория '+depth,big?20:16,big?17:14),d=mapDims(m);m.id=id;m.procedural=true;m.v34Vector=true;m.roads=[];
 const sides=[0,1,2,3].sort(()=>iaGameRand()-.5),entry=v34Portal(m,sides[0],from,'Назад'),exit=v34Portal(m,sides[1],'sv-gen-'+(depth+1),'Следующая территория'),portals=[entry,exit];if(iaGameRand()<.30){const f=svPick(['law','snp','scav']),p=v34Portal(m,sides[2],'sv-gen-fort-'+f+'-'+depth,'Охраняемый тоннель');p.sv713Guard=f;portals.push(p);}if(id.includes('-fort-'))portals.push(v34Portal(m,sides[3],'sv-highway-'+depth,'Шоссе'));
 const a=entry.rot*Math.PI/180;m.spawn={x:entry.x+Math.cos(a)*92,y:entry.y+Math.sin(a)*92};const nodes=[],topology=forcedTopology||svPick(['кольцо','развязки','сетка','извилистый коридор','ветви']);m.layout=topology;
 const point=(x,y)=>({x:x*d.w,y:y*d.h});if(topology==='сетка'){const nx=svInt(3,5),ny=svInt(3,4);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)nodes.push(point((x+1)/(nx+1)+svRand(-.045,.045),(y+1)/(ny+1)+svRand(-.045,.045)));}else if(topology==='кольцо'){const n=svInt(9,13),p=svRand(0,TAU);for(let i=0;i<n;i++){const a=p+i*TAU/n;nodes.push(point(.5+Math.cos(a)*svRand(.26,.36),.5+Math.sin(a)*svRand(.26,.36)));}nodes.push(point(.5,.5));}else if(topology==='извилистый коридор'){for(let i=0;i<11;i++)nodes.push(point(.14+i*.072, .5+Math.sin(i*.93+svRand(-.2,.2))*svRand(.23,.34)));}else{for(let i=0;i<22;i++){const p=point(svRand(.13,.87),svRand(.13,.87));if(nodes.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>420))nodes.push(p);}}
 const dirtRoads=[],edges=new Set(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),connect=(i,j,optional=false)=>{if(i===j)return;const key=[i,j].sort((a,b)=>a-b).join(':');if(edges.has(key))return;edges.add(key);const a=nodes[i],b=nodes[j],w=svRand(0,1)<.18?176:svPick([112,128,144]),type=optional&&iaGameRand()<.40?'dirt':'asphalt';let p=[a,b];if(dist(a,b)>650&&iaGameRand()<.55){const dx=b.x-a.x,dy=b.y-a.y,k=svRand(-.13,.13);p=[a,{x:(a.x+b.x)/2-dy*k,y:(a.y+b.y)/2+dx*k},b];}if(type==='dirt')dirtRoads.push({p,w});else v34Road(m,p,w,type);};
 const connected=new Set([0]);while(connected.size<nodes.length){let best=Infinity,edge=null;for(const i of connected)for(let j=0;j<nodes.length;j++){if(connected.has(j))continue;const dd=dist(nodes[i],nodes[j]);if(dd<best){best=dd;edge=[i,j];}}if(!edge)break;connect(...edge);connected.add(edge[1]);}
 for(let i=0;i<nodes.length;i++){const near=nodes.map((p,j)=>({j,d:i===j?Infinity:dist(nodes[i],p)})).sort((a,b)=>a.d-b.d);if(iaGameRand()<.78)connect(i,near[1].j,true);if(topology==='кольцо'&&i<nodes.length-1)connect(i,(i+1)%(nodes.length-1));}
 for(const p of portals){const a=p.rot*Math.PI/180,q={x:p.x+Math.cos(a)*210,y:p.y+Math.sin(a)*210},n=nodes.reduce((a,b)=>dist(a,q)<dist(b,q)?a:b);v34Road(m,[p,q,n],156,'asphalt');}
 if(!dirtRoads.length){let pair=null,best=Infinity;for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){if(edges.has(i+':'+j))continue;const dd=dist(nodes[i],nodes[j]);if(dd<best){best=dd;pair=[nodes[i],nodes[j]];}}if(pair)dirtRoads.push({p:pair,w:100});}for(const r of dirtRoads)v34Road(m,r.p,r.w,'dirt');
 const roads=m.roads.filter(r=>r.type==='asphalt'),reserve=(x,y,r)=>m.objects.every(o=>Math.hypot(x-o.x,y-o.y)>r+sv711ObjectRadius(o)+28);
 function building(type,role,name){const rad=sv711ObjectRadius({type,role});for(let i=0;i<400;i++){const r=svPick(roads),j=svInt(1,r.p.length-1),a=r.p[j-1],b=r.p[j],t=svRand(.17,.83),dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),s=iaGameRand()<.5?-1:1,nx=-dy/l*s,ny=dx/l*s,q={x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)},gap=r.width/2+rad+(role==='shop'?240:90),x=q.x+nx*gap,y=q.y+ny*gap;if(x<rad+80||x>d.w-rad-80||y<rad+80||y>d.h-rad-80||!reserve(x,y,rad)||v34RoadDist(m,x,y)<rad+25)continue;const rot=(Math.atan2(-ny,-nx)-Math.PI/2)*180/Math.PI;sv32Obj(m,type,x,y,(rot+360)%360,{role,name});const end={x:x-nx*sv711MarkerDistance({type,role}),y:y-ny*sv711MarkerDistance({type,role})};v34Road(m,[q,end],role==='none'?50:84,'asphalt');m.roads.at(-1).access=true;m.roads.at(-1).owner=m.objects.at(-1).id;if(role==='shop'||role==='hospital')sv711Parking(m,end,nx,ny);return true;}return false;}
 building('bigGarage','garage','Гараж');building('building','fuel','АЗС');if(iaGameRand()<.8)building('building','shop','Магазин');if(iaGameRand()<.5)building('building','fuel','Вторая АЗС');building('building',svPick(['police','hospital','admin']),'Служебное здание');
 for(let i=0;i<(forcedTopology?64:big?55:34);i++)building(iaGameRand()<.72?'house'+svInt(1,4):'flat'+svInt(1,3),'none','');
 for(let i=0;i<650;i++){const x=svRand(90,d.w-90),y=svRand(90,d.h-90),type=svPick(['tree','tree','tree','bush','bush','wreck','truckBox','caboverTank']),rad=MAP_OBJECTS[type][1];const rd=v34RoadDist(m,x,y);if(rd<rad+35||x<rad||y<rad||x>d.w-rad||y>d.h-rad||!reserve(x,y,rad))continue;const truck=type.includes('truck')||type.includes('cabover');if((type==='wreck'||truck)&&rd>rad+155)continue;if(type==='dumpster'&&!m.objects.some(o=>mapBuilding(o.type)&&Math.hypot(x-o.x,y-o.y)<sv711ObjectRadius(o)+100))continue;if(truck&&iaGameRand()<.85)continue;sv32Obj(m,type,x,y,svInt(0,359));}
 for(let i=0;i<25;i++){const x=svInt(2,d.cols-3),y=svInt(2,d.rows-3),type=svPick(['mud','water','mud']);if(v34RoadDist(m,(x+.5)*MAP_CELL,(y+.5)*MAP_CELL)<90)continue;for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++)if(iaGameRand()<.7&&type==='mud')m.cells[yy*d.cols+xx]=type;}
 v34Raster(m);sv710PlaceWater(m);return m;
}
function v34Generate(id,from){const prev=customRun?.generated?.[from]||customRun?.zoneCache?.[from]||customRun?.map,ordinary=!id.includes('-fort-'),dry=ordinary&&prev?.desert&&prev.iaDesertKind!=='city'&&prev.iaDesertKind!=='plain';if(ordinary&&prev?.iaDesertKind==='plain'){const city=iaDesertTerrain(v34Layout(id,from,'сетка'));city.iaDesertKind='city';city.name='Город в пустыне · '+id.split('-').at(-1);return city;}if(ordinary&&!prev?.desert&&((customRun?.iaOrdinaryCount||0)+1)%5===0&&iaGameRand()<.5){const m=sv711DesertLayout(id,from);m.iaDesertKind='entry';return m;}const old=prev?.cells?v34Signature(prev):null;let best=null,score=-1;for(let i=0;i<5;i++){const m=v34Layout(id,from),s=old?v34Difference(old,v34Signature(m)):1;if(s>score){score=s;best=m;}if(s>=.4)break;}return dry?iaDesertTerrain(best):best;}
function v34RoadStroke(g,r,extra,color){g.strokeStyle=color;g.lineWidth=r.width+extra;g.beginPath();r.p.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();}
// Small rounded inside corners at shared road nodes; preserve the road centre
// lines and widths used by terrain / collision queries.
function v34RoadFillets(g,m,type,extra,color){
 if(m.v34Highway)return;const junctions=new Map(),add=(a,b,w)=>{const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1)return;const key=a.x+','+a.y;let node=junctions.get(key);if(!node)junctions.set(key,node={x:a.x,y:a.y,rays:[]});node.rays.push({x:dx/len,y:dy/len,a:Math.atan2(dy,dx),w,len});};
 for(const r of m.roads){if(r.type!==type||r.driveway)continue;const w=(r.width+extra)*.5;for(let i=1;i<r.p.length;i++){add(r.p[i-1],r.p[i],w);add(r.p[i],r.p[i-1],w);}}
 g.fillStyle=color;g.beginPath();
 for(const n of junctions.values()){const rays=n.rays;if(rays.length<2)continue;rays.sort((a,b)=>a.a-b.a);
  for(let i=0;i<rays.length;i++){const a=rays[i],b=rays[(i+1)%rays.length],cross=a.x*b.y-a.y*b.x;if(cross<.25)continue;const ax=-a.y*a.w,ay=a.x*a.w,bx=b.y*b.w,by=-b.x*b.w,dx=bx-ax,dy=by-ay;
   const t=(dx*b.y-dy*b.x)/cross,u=(dx*a.y-dy*a.x)/cross;if(t<0||u<0||t>a.len-4||u>b.len-4||t>a.w*2||u>b.w*2)continue;
   const x=n.x+ax+a.x*t,y=n.y+ay+a.y*t,r=Math.min(16,a.len-t,b.len-u);g.moveTo(x,y);g.lineTo(x+a.x*r,y+a.y*r);g.quadraticCurveTo(x,y,x+b.x*r,y+b.y*r);g.closePath();
  }
 }g.fill();
}
function v34DrawRoads(g,m){
 const d=mapDims(m);g.fillStyle=MAP_SURFACES[m.desert?'sand':'grass'][1];g.fillRect(0,0,d.w,d.h);if(!m.desert)sv710Grass(g,0,0,d.w,d.h);sv713DrawYards(g,m);g.save();g.lineCap='round';g.lineJoin='round';
 // Paint the union of connecting surfaces, rather than outlining every road piece.
 if(!m.v34Highway){for(const r of m.roads)if(r.iaSidewalk)v34RoadStroke(g,r,26,m.desert?'#a99d84':'#aaa9a0');}
 for(const type of ['dirt','asphalt']){const color=type==='asphalt'?'#797b72':'#a08a66';for(const r of m.roads)if(r.type===type&&!r.driveway)v34RoadStroke(g,r,12,color);v34RoadFillets(g,m,type,12,color);}
 for(const type of ['dirt','asphalt']){const color=m.desert&&type==='dirt'?'#ad946d':MAP_SURFACES[type][1];for(const r of m.roads)if(r.type===type&&!r.driveway)v34RoadStroke(g,r,0,color);v34RoadFillets(g,m,type,0,color);if(type==='dirt')sv711Ruts(g,m);}
 iaDirtJunctionFade(g,m);g.restore();sv714DrawDriveways(g,m);
}
function v34RoadMarkClear(idx,ri,x,y){
 const bucket=idx.grid.get(_v34RoadKey(Math.floor(x/V34_ROAD_CELL),Math.floor(y/V34_ROAD_CELL)));if(!bucket)return true;
 for(const k of bucket){const s=idx.segs[k];if(s.ri===ri||s.hw<48)continue;if(_v34SegDistance(x,y,s)<s.hw)return false;}return true;
}
function v34RoadDetails(g,m){
 const idx=v34RoadIndex(m);g.save();g.lineJoin='round';g.strokeStyle='#c8c5ac88';g.lineWidth=2;g.beginPath();
 for(let ri=0;ri<m.roads.length;ri++){const r=m.roads[ri];if(r.type!=='asphalt'||r.parking||r.width<90)continue;let phase=0;
  for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<.01)continue;
   for(let t=0;t<len;){const dash=phase%45,step=Math.min(len-t,(dash<18?18:45)-dash);if(step<1e-7){phase=Math.round(phase+1e-6);continue;}
    if(dash<18){const x0=a.x+dx*t/len,y0=a.y+dy*t/len,x1=a.x+dx*(t+step)/len,y1=a.y+dy*(t+step)/len;if(v34RoadMarkClear(idx,ri,x0,y0)&&v34RoadMarkClear(idx,ri,x1,y1)){for(const off of r.lanes===4?[-r.width/4,0,r.width/4]:r.lanes===3?[-r.width/6,r.width/6]:[0]){g.moveTo(x0-dy/len*off,y0+dx/len*off);g.lineTo(x1-dy/len*off,y1+dx/len*off);}}}
    t+=step;phase+=step;
   }
  }
 }g.stroke();g.restore();sv710Junctions(g,m);
}
function v34HighwayCenter(m,y){const d=mapDims(m),t=(y-(m.v34Offset||0))/1700,p=m.highwayCenter;const k=Math.floor(t),f=t-k,noise=i=>{const v=Math.sin(i*127.1+p.phase*311.7)*43758.5453;return (v-Math.floor(v))*2-1;};return d.w*.5+165*lerp(noise(k),noise(k+1),f*f*(3-2*f));}
function v34HighwayRows(m){const d=mapDims(m);m.roads=[{type:'asphalt',width:380,p:Array.from({length:Math.ceil(d.h/32)+1},(_,i)=>({x:v34HighwayCenter(m,i*32),y:i*32}))}];if(m.v34TankerStart!=null)for(const o of m.objects)if(o.v34TankerExit){const y=o.y,c=v34HighwayCenter(m,y+160);m.roads.push({type:'asphalt',width:112,p:[{x:c-100,y:y+160},{x:v34HighwayCenter(m,y+80)-215,y:y+80},{x:o.x,y}]});}v34RoadInvalidate(m);m.cells.fill('grass');v34Raster(m);}
function v34HighwayObjects(m,y0,y1){
 const off=m.v34Offset||0,step=192,first=Math.ceil((y0-off)/step),last=Math.floor((y1-off)/step);
 for(let k=first;k<=last;k++){const y=off+k*step;if(y<90||y>mapDims(m).h-90)continue;for(const side of [-1,1]){
  if((k%13+13)%13===5||side<0&&m.v34TankerStart!=null&&[y-96,y,y+96].some(v=>v34TankerExitNear(m,v)))continue;
  const yA=y-step/2+3,yB=y+step/2-3,xA=v34HighwayCenter(m,yA)+side*230,xB=v34HighwayCenter(m,yB)+side*230;
  if(m.objects.some(o=>o.iaRail&&o.iaRailKey===k+':'+side))continue;
  sv32Obj(m,'barrier',(xA+xB)/2,(yA+yB)/2,Math.atan2(yB-yA,xB-xA)*180/Math.PI,{iaRail:Math.hypot(xB-xA,yB-yA),iaRailKey:k+':'+side});
 }}
 iaHighwayWrecks(m,y0,y1);for(let y=y0+230;y<y1-100;y+=svInt(320,580)){if((m.v34TankerStart==null||!v34TankerExitNear(m,y))&&iaGameRand()<.6)sv32Obj(m,svPick(['wreck','cone','truckBox']),v34HighwayCenter(m,y)+(iaGameRand()<.5?-1:1)*170,y,90);}
}
function v34HighwayInit(m,id,from){m.v34Highway=true;m.v34Vector=true;m.v34Offset=0;m.v34ExitTarget='sv-gen-'+((Number(id.split('-').at(-1))||2)+1);m.objects=m.objects.filter(o=>o.type==='tunnel'&&o.target===from);const d=mapDims(m),back=m.objects[0];back.x=v34HighwayCenter(m,back.y);back.v34Locked=true;m.spawn={x:back.x,y:back.y-100};m.v34TankerStart=m.spawn.y;v34TankerExits(m);const z=m.zones[0],y=back.y-(m.encounter.flee?450:20),x=v34HighwayCenter(m,y);Object.assign(z,{x:x-145,y:y-60,home:{x,y}});v34HighwayRows(m);v34HighwayObjects(m,80,d.h-280);return m;}
// Tanker pursuit uses the existing bounded road window, with global route coordinates.
const V34_TANKER_EXIT=1000*SV32_M,V34_TANKER_ESCAPE=2000*SV32_M;
function v34TankerExitNear(m,y){const progress=m.v34TankerStart+m.v34Offset-y,k=Math.round(progress/V34_TANKER_EXIT);return k>=1&&Math.abs(progress-k*V34_TANKER_EXIT)<360;}
function v34TankerExits(m){
 const d=mapDims(m),origin=m.v34TankerStart+m.v34Offset;
 m.objects=m.objects.filter(o=>!o.v34TankerExit&&!o.v34ExitSign&&!(o.x<v34HighwayCenter(m,o.y)&&v34TankerExitNear(m,o.y)&&['barrier','wreck','truckBox','caboverTank','truckTank','caboverBox','cone'].includes(o.type)));
 const first=Math.max(1,Math.ceil((origin-d.h+220)/V34_TANKER_EXIT)),last=Math.floor((origin-100)/V34_TANKER_EXIT);
 for(let k=first;k<=last;k++){const y=origin-k*V34_TANKER_EXIT,x=v34HighwayCenter(m,y)-550;
  m.objects.push({id:m.id+'-exit-'+k,type:'tunnel',x,y,rot:0,role:'none',target:m.v34ExitTarget,name:'Выход · '+k+' км',v34TankerExit:true,v34Locked:!m.tankerEvent&&!m.v34Won});
  m.objects.push({id:m.id+'-sign-'+k,type:'sign',x:v34HighwayCenter(m,y+235)-306,y:y+235,rot:0,role:'none',target:'',name:'Выход налево',v34ExitSign:true});
 }
}
function v34TankerInit(m,id,from){
 m.tankerEvent=true;m.v34Highway=true;m.v34Vector=true;m.v34Offset=0;m.v34ExitTarget='sv-gen-'+Number(id.split('-').at(-1));m.zones=[];
 const back=m.objects.find(o=>o.type==='tunnel'&&o.target===from);m.objects=back?[back]:[];const d=mapDims(m);
 const y=d.h-190,x=v34HighwayCenter(m,y);m.spawn={x,y};m.v34TankerStart=y;
 if(back){back.x=v34HighwayCenter(m,back.y);back.v34Locked=true;}
 v34TankerExits(m);v34HighwayObjects(m,80,d.h-280);v34HighwayRows(m);return m;
}
function v34TankerEscape(m,c){
 m.v34TankerEscaped=true;m.v34TankerRemote=null;c.tankerEscaped=true;c.alive=false;cars=cars.filter(v=>v!==c);
 notify('СБЕЖАЛ\nВыход ищи слева по знаку',6500);
}
function v34TankerTick(m,dt){
 if(m.v34TankerEscaped)return;
 let remote=m.v34TankerRemote,c=remote?.car||cars.find(v=>v.tanker);
 if(!c)return;if(c.tankerStopped){if(!c.iaCoast&&!c.iaCoastDone)iaFinishTankerCoast(c);return;}if(!c.alive){sv25StopTanker(c);return;}
 if(remote){remote.speed=Math.min(iaTankerSpeedLimit(c),remote.speed+dt*(remote.speed*SPEED_KMH>=80&&remote.speed*SPEED_KMH<92?24*1.05:24));remote.y-=remote.speed*dt;const y=remote.y+m.v34Offset,x=v34HighwayCenter(m,y);
  if(player.y>y&&Math.hypot(player.x-x,player.y-y)>=V34_TANKER_ESCAPE){v34TankerEscape(m,c);return;}
  // Restore the same truck with its damage and driver health as the road window catches up.
  if(y>650&&y<H-200){const a=Math.atan2(-100,v34HighwayCenter(m,y-100)-x);Object.assign(c,{x,y,a,vx:Math.cos(a)*remote.speed,vy:Math.sin(a)*remote.speed});c.spawn={x,y,a};iaTankerAlign(c);cars.push(c);m.v34TankerRemote=null;}
 }else{
  if(player.y>c.y&&Math.hypot(player.x-c.x,player.y-c.y)>=V34_TANKER_ESCAPE){v34TankerEscape(m,c);return;}
  if(c.y<550&&c.vy<-15){m.v34TankerRemote={car:c,y:c.y-m.v34Offset,speed:Math.max(15,-c.vy)};cars=cars.filter(v=>v!==c);}
 }
}
function v34Repaint(m){const d=mapDims(m),s=Math.min(1,3072/Math.max(d.w,d.h)),g=background.getContext('2d');g.setTransform(s,0,0,s,0,0);v34DrawRoads(g,m);sv29PaintTerrain(g,m);if(m.v34Highway)svDrawRoadDetails(g,m);else v34RoadDetails(g,m);g.strokeStyle='#a6a497';g.lineWidth=5;g.strokeRect(M,M,W-2*M,H-2*M);}
function v34HighwayTick(r,dt){const m=r.map;if(!m.v34Highway)return;const living=m.tankerEvent?[]:cars.filter(c=>c.faction==='highway'&&c.alive);if(Math.min(player.y,...living.map(c=>c.y+700))<Math.max(1100,view.h/view.s+350)&&player.y<H-1500){const dy=1280;const shift=o=>{if(o&&Number.isFinite(o.y))o.y+=dy;};for(const list of [cars,pickups,particles,skids,looseParts,survShots,survFx,survLoot,m.objects,r.sv32Flares||[],r.sv710TracksMap===m?r.sv710Tracks||[]:[]])for(const o of list){if(list===survLoot&&o.car)continue;if(list===m.objects&&o.type==='wreck'){o.wreckVariant=iaWreckVariant(o);if(o.iaFlight){o.iaFlight.y+=dy;}}shift(o);}for(const c of cars){if(c.spawn)shift(c.spawn);if(c.trailer){shift(c.trailer);if(Number.isFinite(c.trailer.hitchY))c.trailer.hitchY+=dy;}if(c.ai){c.ai.homeY+=dy;}delete c.v33Nav;}view.cy+=dy;m.v34Offset+=dy;m.objects=m.objects.filter(o=>o.y<H-50);v34TankerExits(m);v34HighwayObjects(m,80,dy+70);v34HighwayRows(m);delete m.sv29Terrain;obstacles=m.objects.filter(o=>o.type!=='tunnel').flatMap(sv25Obstacles);r.v33Nav=null;r.seenCars?.clear();sv32LightCache.stamp=-1;v34InvalidateCache();const d=mapDims(m),set=r.discovered[r.id];if(set)r.discovered[r.id]=new Set([...set].map(i=>i+dy/MAP_CELL*d.cols).filter(i=>i<d.rows*d.cols));v34Repaint(m);}
 if(m.tankerEvent){v34TankerTick(m,dt);return;}
 if(!living.length&&!m.v34Won){m.v34Won=true;for(const o of m.objects)delete o.v34Locked;notify('БИТВА ВЫИГРАНА · СЪЕЗДЫ ОТКРЫТЫ');}}
function v34Bigfoot(c,dt){const path=customRun.map.sv32Path;if(c.sv32Corner)return {gas:0,brake:1,steer:0};let q=path[c.sv32PathIndex];if(!q)return {gas:0,brake:1,steer:0};if(Math.hypot(c.x-q.x,c.y-q.y)<(c.sv32PathIndex===path.length-1?42:90)){c.sv32PathIndex++;q=path[c.sv32PathIndex];if(!q){c.sv32Corner=true;return {gas:0,brake:1,steer:0};}}return v33NavSteer(c,q.x,q.y,dt,{speed:Math.hypot(c.x-player.x,c.y-player.y)<350?245:165,avoidCars:false});}
function v34Cash(){if(!player.alive)return;for(const p of survLoot){if(p.cash>0&&survLootDistance(p)<135){customRun.money=(customRun.money||0)+p.cash;p.cash=0;}}}
// Item catalogue is data-driven; tapping a slot never buys or equips automatically.
let v34Slot=null;
function v34Compatible(i){return !!v34Slot&&svSlotAllowed(svCurrent(),v34Slot,i);}
function v34SelectSlot(slot){v34Slot=slot;svSelected=null;const role=customServiceObject?.role;if(svTargetKind==='loot')svSource='loot';else if(role==='shop'||role==='garage'||customRun.root===SURV_RANGE||svPage==='bots'){if(!['warehouse','arsenal'].includes(svSource)||!customRun[svSource]?.some(v34Compatible))svSource='catalog';}else svSource='cargo';svFilter='all';svScroll.source=0;const e=$('svSourceScroll');if(e)e.scrollTop=0;svRender();}
function v34Num(n){return Number(n.toFixed(2)).toLocaleString('ru-RU',{maximumFractionDigits:2});}
function v34Info(item){const d=survDef(item);if(!d)return;const overlay=document.createElement('div');overlay.id='v34ItemInfo';overlay.className='v34-item-overlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');const box=svNode('section','v34-item-box','',overlay);const head=svNode('div','v34-item-head','',box);svNode('h3','',d.name,head);const close=svNode('button','','×',head);close.setAttribute('aria-label','Закрыть');close.onclick=()=>overlay.remove();const image=svNode('canvas','','',box);image.width=112;image.height=82;image.getContext('2d').drawImage(svIcon(item.id),0,0);svNode('p','',String(d.desc||'').replace(/Брут(?!альность)/g,'Брутальность'),box);
 const stats=svNode('dl','','',box),line=(label,val)=>{svNode('dt','',label,stats);svNode('dd','',typeof val==='number'?v34Num(val):String(val),stats);};
 if(d.slots.length)line('Слоты',d.slots.map(s=>SURV_SLOTS[s]||s).join(', '));if(d.rackSlots)line('Дополнительные ячейки',d.rackSlots);if(d.id==='searchlight')line('Луч','Один, направленный');
 if(d.damage!=null)line('Базовый урон',v34Num(d.damage*.9*.96)+(d.pellets?' за дробину':'')+' HP');if(d.pellets)line('Дробин',d.pellets);if(d.range)line('Дальность',v34Num(d.range/SV32_M)+' м');if(d.delay)line('Интервал выстрелов',v34Num(d.delay)+' с');if(d.reload)line('Перезарядка',v34Num(d.reload)+' с'+(d.single?' / патрон':''));if(d.mag!=null)line('Боезапас',v34Num(item.ammo??d.mag)+' / '+d.mag);if(d.ammo)line('Боеприпасы',SURV_ITEMS[d.ammo]?.name||d.ammo);if(d.stack)line('В ячейке',v34Num(item.n??d.stack)+' / '+d.stack);if(d.dur)line('Прочность',v34Num(item.hp??d.dur)+' / '+d.dur);if(d.absorb!=null)line('Поглощение',v34Num(d.absorb*100)+'%');if(d.ram!=null)line('Бонус тарана',d.ram);if(d.charge&&d.cat!=='super')line('Заряд',v34Num(item.charge??d.charge)+' / '+d.charge);const brut=d.brut??({shotgun:5,sawn:20,pistol:1,rifle:6,sniper:10,smg:3,hardhead:2,rugbyhead:4,coffin:6,heaven:8,ironass:2,rugbyass:4,grave:6,hell:8,latch:2,private:4,hermit:6,lightbar:4,fogBar:6}[d.id]??(d.cat==='super'?7:null));if(brut!=null)line('Брутальность',(brut>=0?'+':'')+v34Num(brut));if(d.noise!=null)line('Слышимость',v34Num(d.noise*100)+'%');if(d.energy)line('Расход заряда',v34Num(d.energy)+'%');if(['lightbar','fogBar','owlBar'].includes(d.id)){line('Дальность света','×2,35');line('Ширина лучей','Три расходящихся пучка');if(d.id==='fogBar')line('Дальность в тумане','×2,7');}if(d.steer)line('Выворот','+'+v34Num((d.steer-1)*100)+'%');
 overlay.onclick=e=>{if(e.target===overlay)overlay.remove();};customService.append(overlay);close.focus();}
function v34QuickLoot(){const ref=svSelected,item=ref&&svResolve(ref),c=svCurrent();if(ref?.kind!=='loot'||!item)return;if(item.id==='roofRack'){svMessage('Установи Путишественник на крышу');return;}const d=survDef(item);if(d?.stack){for(let i=0;i<c.cargo.length;i++){const cur=c.cargo[i];if(cur?.id===item.id&&cur.n<d.stack){svMove(ref,{kind:'cargo',index:i});if(!svResolve(ref))break;}}}if(svResolve(ref)){const i=c.cargo.indexOf(null);if(i>=0)svMove(ref,{kind:'cargo',index:i});else{svMessage('Багажник заполнен');return;}}svSelected=null;svRender();}
// Perf7.11: real-size service courts and dry territory.
function sv711Parking(m,end,nx,ny){
 const p=(l,w)=>({x:end.x+nx*l+ny*w,y:end.y+ny*l-nx*w});
 v34Road(m,[p(-85,-128),p(-85,128)],196,'asphalt');m.roads.at(-1).parking=true;
}
function sv711Ruts(g,m){
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const r of m.roads){if(r.type!=='dirt')continue;for(const side of [-1,1]){g.strokeStyle=m.desert?'#89734d66':'#67523766';g.lineWidth=9;g.beginPath();for(let i=0;i<r.p.length;i++){const a=r.p[Math.max(0,i-1)],b=r.p[Math.min(r.p.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,p=r.p[i],x=p.x-dy/l*side*14,y=p.y+dx/l*side*14;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}}
 g.restore();
}
function sv711DesertLayout(id,from){
 const depth=Number(id.split('-').at(-1))||2,m=blankMap('Пустыня · территория '+depth,16,14),d=mapDims(m),y=d.h*.5;
 Object.assign(m,{id,procedural:true,v34Vector:true,desert:true,layout:'пустыня',roads:[]});m.cells.fill('sand');
 const back=sv32Obj(m,'tunnel',100,y,0,{target:from,name:'Назад'}),out=sv32Obj(m,'tunnel',d.w-100,y,180,{target:'sv-gen-'+(depth+1),name:'Следующая территория'});
 m.spawn={x:back.x+92,y};const settlements=svInt(1,2),xs=settlements===1?[d.w*.50]:[d.w*.30,d.w*.72];
 const main=[back,...xs.map(x=>({x,y})),out];v34Road(m,main,380,'asphalt');m.roads[0].lanes=4;
 for(let i=0;i<xs.length;i++){
  const x=xs[i],side=i===0?-1:1,yy=y+side*900,q={x,y:yy};v34Road(m,[{x,y},q],112,'asphalt');
  const a={x:x-630,y:yy},b={x:x+630,y:yy};v34Road(m,[a,q,b],92,'asphalt');
  v34Road(m,[a,{x:a.x,y:yy+side*360},{x:b.x,y:yy+side*360},b],92,'dirt');
  const buildings=[[-610,'building','fuel','АЗС'],[0,'building','shop','Магазин'],[610,'bigGarage','garage','Гараж']];
  if(i===1)buildings.splice(1,1);
  for(const [off,type,role,name] of buildings){const h=sv711ObjectRadius({type,role}),nx=0,ny=-side,px=x+off,py=yy-side*(h+(role==='shop'?285:190));const o=sv32Obj(m,type,px,py,side<0?180:0,{role,name}),end=mapMarkerForDesert(o);v34Road(m,[{x:px,y:yy},end],84,'asphalt');m.roads.at(-1).access=true;m.roads.at(-1).owner=o.id;if(role==='shop')sv711Parking(m,end,nx,ny);}
  for(let j=0;j<3;j++){const hx=x-420+j*420,hy=yy+side*220,o=sv32Obj(m,'house'+(j+1),hx,hy,side<0?0:180);v34Road(m,[{x:hx,y:yy},mapMarkerForDesert(o)],50,'asphalt');m.roads.at(-1).access=true;m.roads.at(-1).owner=o.id;}
 }
 function mapMarkerForDesert(o){const a=o.rot*Math.PI/180,r=sv711MarkerDistance(o);return {x:o.x-Math.sin(a)*r,y:o.y+Math.cos(a)*r};}
 for(let i=0;i<140;i++){const x=svRand(130,d.w-130),y=svRand(130,d.h-130);if(v34RoadDist(m,x,y)<55||m.objects.some(o=>Math.hypot(x-o.x,y-o.y)<sv711ObjectRadius(o)+35))continue;sv32Obj(m,iaGameRand()<.42?'cactus':'dryBush',x,y,svInt(0,359));}
 for(let i=0;i<24;i++){const x=svInt(3,d.cols-4),j=svInt(3,d.rows-4);if(v34RoadDist(m,(x+.5)*MAP_CELL,(j+.5)*MAP_CELL)<155)continue;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(iaGameRand()<.75)m.cells[(j+dy)*d.cols+x+dx]='fineSand';}
 v34Raster(m);return m;
}

function sv713BuildingScale(o){return o.role==='hospital'?4:o.role==='police'?2:1;}
function sv713Footprint(o){const b=sv25Shape(o),r=MAP_OBJECTS[o.type]?.[1]||20,k=sv713BuildingScale(o);return {w:b?.w||r*.79*k,h:b?.h||r*.62*k};}
function sv713RoadOverlap(m,x,y,r){
 if(!m.v34Vector){const d=mapDims(m);return ['asphalt','concrete','dirt'].includes(m.cells[Math.floor(y/MAP_CELL)*d.cols+Math.floor(x/MAP_CELL)]);}
 return v34RoadDist(m,x,y)<r+8;
}
function sv713FinalAccess(m){
 const d=mapDims(m),main=m.roads.filter(r=>!r.access&&!r.parking),buildings=m.objects.filter(o=>mapBuilding(o.type)),solid=buildings.filter(o=>!['fuel','garage'].includes(o.role));
 const near=(x,y)=>{let best=null,dd=Infinity;for(const r of main)for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),q={x:a.x+t*dx,y:a.y+t*dy},n=(x-q.x)**2+(y-q.y)**2;if(n<dd){dd=n;best=q;}}return best;};
 const segmentClear=(a,b,w)=>solid.every(o=>{const f=sv713Footprint(o),p=sv25Local(o,a.x,a.y),q=sv25Local(o,b.x,b.y),dx=q.x-p.x,dy=q.y-p.y;let lo=0,hi=1;for(const [v,u,r] of [[p.x,dx,f.w+w*.4],[p.y,dy,f.h+w*.4]]){if(Math.abs(u)<1e-6){if(Math.abs(v)>r)return true;}else{let x=(-r-v)/u,y=(r-v)/u;if(x>y)[x,y]=[y,x];lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return true;}}return false;});
 for(const road of m.roads.filter(r=>r.access&&r.owner)){const o=buildings.find(o=>o.id===road.owner);if(!o)continue;const end=road.p.at(-1);if(o.type.startsWith('house')&&o.role==='none'){o.sv713Yard=true;road.driveway=true;}if(road.p.slice(1).every((p,i)=>segmentClear(road.p[i],p,road.width)))continue;
  const a=(o.rot||0)*Math.PI/180,f=sv713Footprint(o),p=(x,y)=>({x:o.x+x*Math.cos(a)-y*Math.sin(a),y:o.y+x*Math.sin(a)+y*Math.cos(a)}),routes=[];
  for(const s of [-1,1]){const front=p(s*(f.w+road.width*.7+25),f.h+road.width*.6+25),back=p(s*(f.w+road.width*.7+25),-f.h-road.width*.6-25);for(const n of [front,back]){const q=near(n.x,n.y);if(!q)continue;const list=n===front?[q,front,end]:[q,back,front,end];if(list.every(p=>p.x>40&&p.x<d.w-40&&p.y>40&&p.y<d.h-40)&&list.slice(1).every((p,i)=>segmentClear(list[i],p,road.width)))routes.push(list);}}
  if(routes.length){routes.sort((a,b)=>a.reduce((n,p,i)=>n+(i?Math.hypot(p.x-a[i-1].x,p.y-a[i-1].y):0),0)-b.reduce((n,p,i)=>n+(i?Math.hypot(p.x-b[i-1].x,p.y-b[i-1].y):0),0));road.p=routes[0];}else {const q=near(end.x,end.y);if(q&&segmentClear(q,end,road.width))road.p=[q,end];else road.sv713Remove=true;}
 }
 m.roads=m.roads.filter(r=>!r.sv713Remove);for(const o of buildings)if(o.sv713Yard&&!m.roads.some(r=>r.owner===o.id))delete o.sv713Yard;v34RoadInvalidate(m);v34Raster(m);
}
// Place municipal containers only in service backyards and actual gaps between buildings.
function iaPlaceDumpsters(m){
 if(!m.v34Vector||m.v34Highway||m.sv717Grave||m.id===SURV_RANGE)return;
 if(!m.sv716Starter&&!m.desert&&!m.id.startsWith('sv-gen-')&&m.id!==SURV_CITY)return;
 m.objects=m.objects.filter(o=>o.type!=='dumpster');
 const buildings=m.objects.filter(o=>mapBuilding(o.type)),d=mapDims(m),rad=31,used=new Set();
 function clear(x,y,owner){
  if(x<rad+10||y<rad+10||x>d.w-rad-10||y>d.h-rad-10||v34RoadDist(m,x,y)<rad+5)return false;
  return m.objects.every(o=>{
   if(mapBuilding(o.type)){const f=sv713Footprint(o),p=sv25Local(o,x,y);return Math.abs(p.x)>f.w+rad+6||Math.abs(p.y)>f.h+rad+6;}
   return Math.hypot(x-o.x,y-o.y)>sv711ObjectRadius(o)+rad+8;
  });
 }
 function put(owner,lx,ly,kind){
  const a=(owner.rot||0)*Math.PI/180,x=owner.x+lx*Math.cos(a)-ly*Math.sin(a),y=owner.y+lx*Math.sin(a)+ly*Math.cos(a);
  if(!clear(x,y,owner))return false;
  sv32Obj(m,'dumpster',x,y,owner.rot||0,{dumpsterOwner:owner.id,dumpsterPlacement:kind});used.add(owner.id);return true;
 }
 for(const o of buildings.filter(x=>x.role==='shop')){
  const f=sv713Footprint(o);
  for(const gap of [44,58,72]){if([-.55,.55,0,-.8,.8].some(k=>put(o,f.w*k,-f.h-gap,'shop-back')))break;}
 }
 for(const o of buildings){
  if(used.has(o.id)||o.role==='fuel'||o.role==='shop'||(Math.round(o.x+o.y)%3+3)%3!==0)continue;
  const f=sv713Footprint(o),a=(o.rot||0)*Math.PI/180;
  for(const side of [-1,1]){
   const lx=side*(f.w+44),ly=-f.h*.3,x=o.x+lx*Math.cos(a)-ly*Math.sin(a),y=o.y+lx*Math.sin(a)+ly*Math.cos(a);
   const neighbor=buildings.some(b=>{if(b===o)return false;const p=sv25Local(b,x,y),g=sv713Footprint(b);return Math.hypot(Math.max(0,Math.abs(p.x)-g.w),Math.max(0,Math.abs(p.y)-g.h))<126;});
   if(neighbor&&put(o,lx,ly,'alley'))break;
  }
 }
}
function sv713FinalizeMap(m){
 if(m.sv713Ready)return m;m.sv713Ready=true;
 if(m.sv716Starter){
  // Authored roads are final. Never run the random building mover or dead-end filler.
  const hospital=m.objects.find(o=>o.role==='hospital');
  if(hospital&&iaGameRand()<.5)sv32Obj(m,'wreck',hospital.x+90,1260,90,{sv713Wreck:'ambulance'});
  const buildings=m.objects.filter(o=>mapBuilding(o.type));
  m.objects=m.objects.filter(o=>o.type!=='tree'||v34RoadDist(m,o.x,o.y)>MAP_OBJECTS.tree[1]+10&&!sv712FuelSurface(m,o.x,o.y)&&!buildings.some(b=>{const f=sv713Footprint(b),p=sv25Local(b,o.x,o.y);return Math.abs(p.x)<f.w+35&&Math.abs(p.y)<f.h+35;}));
  iaPrivateGaragePrepare(m);v34Raster(m);iaPlaceDumpsters(m);return m;
 }
 if(m.v34Vector&&!m.v34Highway){if(m.id===SURV_CITY||m.desert)sv713PlaceServices(m);sv713FinalAccess(m);const d=mapDims(m);for(const o of m.objects.filter(o=>o.role==='hospital')){const a=(o.rot||0)*Math.PI/180,dist=sv711MarkerDistance(o),end={x:o.x-Math.sin(a)*dist,y:o.y+Math.cos(a)*dist};if(!m.roads.some(r=>r.parking&&r.p.some(p=>Math.hypot(p.x-end.x,p.y-end.y)<250)))sv711Parking(m,end,Math.sin(a),-Math.cos(a));if(iaGameRand()<.5){const x=end.x+Math.cos(a)*100-Math.sin(a)*70,y=end.y+Math.sin(a)*100+Math.cos(a)*70;if(x>90&&y>90&&x<d.w-90&&y<d.h-90)sv32Obj(m,'wreck',x,y,(o.rot||0)+90,{sv713Wreck:'ambulance'});}}v34RoadInvalidate(m);v34Raster(m);}
 const buildings=m.objects.filter(o=>mapBuilding(o.type));m.objects=m.objects.filter(o=>{if(!['tree','bush','dryBush','cactus'].includes(o.type)){if(['wreck','truckBox','caboverTank','dumpster','cone'].includes(o.type)&&o.sv713Wreck!=='ambulance'&&buildings.some(b=>b.role==='fuel'&&Math.abs(sv25Local(b,o.x,o.y).x)<sv713Footprint(b).w+110&&Math.abs(sv25Local(b,o.x,o.y).y)<sv713Footprint(b).h+110))return false;return true;}const r=MAP_OBJECTS[o.type][1];if(sv713RoadOverlap(m,o.x,o.y,r))return false;return !buildings.some(b=>{const p=sv25Local(b,o.x,o.y),f=sv713Footprint(b),pad=b.role==='fuel'?105:20;return Math.abs(p.x)<f.w+r+pad&&Math.abs(p.y)<f.h+r+pad;});});
 if(m.v34Vector&&!m.v34Highway&&m.id.startsWith('sv-gen-'))m.objects=m.objects.filter(o=>{
 if(o.sv713Wreck==='ambulance')return true;
 const rd=v34RoadDist(m,o.x,o.y),rad=MAP_OBJECTS[o.type]?.[1]||0;
 if(o.type==='dumpster')return buildings.some(b=>Math.hypot(o.x-b.x,o.y-b.y)<sv711ObjectRadius(b)+110)&&rd>rad+8;
 if(o.type==='wreck'||/truck|cabover/i.test(o.type))return rd>rad+8&&rd<rad+180;
 return true;
 });
 for(const o of m.objects)if(o.type==='wreck'&&!o.sv713Wreck)o.sv713Wreck=['broken','burnt','abandoned'][(Math.floor(o.x+o.y)%3+3)%3];
 if(m.v34Vector&&!m.v34Highway){sv713DeadEnds(m);iaPrivateGaragePrepare(m);}iaPlaceDumpsters(m);m.sv713Guards=m.objects.filter(o=>o.sv713Guard);for(const o of m.sv713Guards){const a=(o.rot||0)*Math.PI/180,x=o.x+Math.cos(a)*160,y=o.y+Math.sin(a)*160;for(const side of [-1,1])sv32Obj(m,'barrier',o.x+Math.cos(a)*51-Math.sin(a)*side*21,o.y+Math.sin(a)*51+Math.cos(a)*side*21,(o.rot||0)+90,{sv713Gate:o.id});o.v34Locked=true;m.zones.push({id:'guard-'+o.id,faction:o.sv713Guard,x:x-85,y:y-85,w:170,h:170,count:2,strength:1,vision:550,home:{x,y}});}return m;
}
function sv713DrawYards(g,m){for(const o of m.objects){if(!o.sv713Yard)continue;const f=sv713Footprint(o);g.save();g.translate(o.x,o.y);g.rotate((o.rot||0)*Math.PI/180);g.fillStyle=m.desert?'#baa27d':'#526844';g.fillRect(-f.w-32,-f.h-30,(f.w+32)*2,(f.h+32)*2);g.strokeStyle='#827e66';g.lineWidth=2;g.beginPath();g.moveTo(-f.w-32,f.h+32);g.lineTo(-f.w-32,-f.h-30);g.lineTo(f.w+32,-f.h-30);g.lineTo(f.w+32,f.h+32);g.stroke();g.restore();}}



function sv713GateTick(r){
 const m=r.map;if(!m.sv713Guards?.some(o=>o.v34Locked))return;
 for(const o of m.sv713Guards){if(!o.sv713Guard||!o.v34Locked||cars.some(c=>c.alive&&c.zoneId==='guard-'+o.id))continue;o.v34Locked=false;const gates=new Set(m.objects.filter(v=>v.sv713Gate===o.id));if(gates.size){m.objects=m.objects.filter(v=>!gates.has(v));obstacles=obstacles.filter(v=>!gates.has(v.object));invalidateObstacleGrid();v34InvalidateCache();r.v33Nav=null;}notify('ОХРАНА УСТРАНЕНА · ТОННЕЛЬ ОТКРЫТ');}
}



// Rebuild existing service access on the original map and desert settlements:
// the main street is never allowed to run through a solid building.
function sv713PlaceServices(m){
 const d=mapDims(m),services=m.objects.filter(o=>['fuel','shop','garage','hospital'].includes(o.role)),ids=new Set(services.map(o=>o.id));
 m.roads=m.roads.filter(r=>!r.parking&&!ids.has(r.owner));const main={roads:m.roads.filter(r=>!r.access&&r.type==='asphalt')},clearance={roads:m.roads.filter(r=>!r.access&&!r.parking)},placed=[];
 for(const o of services.sort((a,b)=>(b.role==='shop')-(a.role==='shop')||sv711ObjectRadius(b)-sv711ObjectRadius(a))){
  const f=sv713Footprint(o),r=Math.hypot(f.w,f.h),parking=['shop','hospital'].includes(o.role),pad=parking?105:25,ox=o.x,oy=o.y;
  let best=null,score=Infinity;
  for(const road of main.roads)for(let i=1;i<road.p.length;i++){const a=road.p[i-1],b=road.p[i],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);if(l<30)continue;for(let t=40;t<l-25;t+=65)for(const side of [-1,1]){
   const nx=-dy/l*side,ny=dx/l*side,q={x:a.x+dx*t/l,y:a.y+dy*t/l};for(const extra of [0,75,150,225]){const gap=road.width*.5+f.h+pad+extra,x=q.x+nx*gap,y=q.y+ny*gap;
   const bound=o.role==='fuel'?r+80:r+25;if(m.zones.some(z=>z.fort&&Math.hypot(x-z.home.x,y-z.home.y)<sv711ObjectRadius(o)+225)||x<bound||x>d.w-bound||y<bound||y>d.h-bound||v34RoadDist(clearance,x,y)<Math.min(f.w,f.h)+12||placed.some(p=>{const z=sv713Footprint(p);return Math.hypot(x-p.x,y-p.y)<r+Math.hypot(z.w,z.h)+(o.role==='fuel'||p.role==='fuel'?90:35);}))continue;
   const s=(x-ox)**2+(y-oy)**2;if(s>=score)continue;score=s;best={x,y,q,nx,ny};
  }}}
  if(!best){const a=(o.rot||0)*Math.PI/180,end={x:o.x-Math.sin(a)*sv711MarkerDistance(o),y:o.y+Math.cos(a)*sv711MarkerDistance(o)};let q=null,bestDist=Infinity;for(const road of main.roads)for(let i=1;i<road.p.length;i++){const a=road.p[i-1],b=road.p[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((end.x-a.x)*dx+(end.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),p={x:a.x+dx*t,y:a.y+dy*t},dd=Math.hypot(p.x-end.x,p.y-end.y);if(dd<bestDist){q=p;bestDist=dd;}}if(q){v34Road(m,[q,end],90,'asphalt');Object.assign(m.roads.at(-1),{access:true,owner:o.id});if(parking)sv711Parking(m,end,Math.sin(a),-Math.cos(a));}placed.push(o);continue;}
  const {x,y,q,nx,ny}=best;o.x=x;o.y=y;o.rot=Math.atan2(nx,-ny)*180/Math.PI;placed.push(o);
  const end={x:x-nx*sv711MarkerDistance(o),y:y-ny*sv711MarkerDistance(o)};
  v34Road(m,[q,end],o.role==='fuel'?150:90,'asphalt');Object.assign(m.roads.at(-1),{access:true,owner:o.id});
  if(parking)sv711Parking(m,end,nx,ny);
 }
 // A house cannot occupy a forecourt or the new service corridor.
 const dropped=new Set();m.objects=m.objects.filter(o=>{if(!mapBuilding(o.type)||o.role!=='none')return true;const r=sv711ObjectRadius(o);if(placed.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<sv711ObjectRadius(p)+r*.72+12)){dropped.add(o.id);return false;}return true;});
 m.roads=m.roads.filter(r=>!dropped.has(r.owner));v34RoadInvalidate(m);v34Raster(m);
}



function sv713DeadEnds(m){
 const d=mapDims(m),main=m.roads.filter(r=>!r.access&&!r.parking),green=o=>['tree','bush','cactus','dryBush'].includes(o.type);
 for(const r of main.filter(r=>r.type==='asphalt'))for(const i of [0,r.p.length-1]){
  const p=r.p[i],q=r.p[i===0?1:i-1];if(!q||m.objects.some(o=>!green(o)&&mapBuilding(o.type)&&Math.hypot(o.x-p.x,o.y-p.y)<r.width+100))continue;
  if(main.some(s=>s!==r&&s.p.slice(1).some((b,j)=>v34DistSeg(p.x,p.y,s.p[j],b)<s.width*.5+10)))continue;
  const dx=p.x-q.x,dy=p.y-q.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  let done=false;
  for(const step of [r.width*.5+85,r.width*.5+120,r.width*.5+160]){if(done)break;for(const side of [0,50,-50]){
   const hx=p.x+ux*step-uy*side,hy=p.y+uy*step+ux*side;
   if(hx<125||hy<125||hx>d.w-125||hy>d.h-125||v34RoadDist({roads:main.filter(q=>q!==r)},hx,hy)<95||m.zones.some(z=>z.fort&&Math.hypot(hx-z.home.x,hy-z.home.y)<320))continue;
   if(m.objects.some(o=>!green(o)&&Math.hypot(o.x-hx,o.y-hy)<sv711ObjectRadius(o)+98))continue;
   const rot=Math.atan2(-uy,-ux)*180/Math.PI-90,h=sv32Obj(m,'house2',hx,hy,rot,{sv713Yard:true,iaDeadEndHouse:true}),end={x:hx-ux*77,y:hy-uy*77};
   m.roads.push({type:'asphalt',width:56,p:[{x:p.x,y:p.y},end],access:true,driveway:true,owner:h.id,sv716Driveway:true});
   m.objects=m.objects.filter(o=>!green(o)||Math.hypot(o.x-hx,o.y-hy)>105+sv711ObjectRadius(o)&&v34DistSeg(o.x,o.y,p,end)>35+sv711ObjectRadius(o));done=true;break;
  }}
 }
 v34RoadInvalidate(m);
}
function sv714DrawDriveways(g,m){
 const byId=new Map(m.objects.map(o=>[o.id,o]));
 for(const r of m.roads){if(!r.driveway||r.p.length<2)continue;const o=byId.get(r.owner);if(!o)continue;
  if(r.iaPrivateDrive){const p=r.p;g.save();g.lineCap='butt';g.lineJoin='round';const path=()=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));},walk=()=>{const a=r.iaWalk[0],b=r.iaWalk[1],q=p[1];g.beginPath();g.moveTo(q.x,q.y);g.lineTo(a.x,a.y);const h=byId.get(r.owner),angle=(h?.rot||0)*Math.PI/180,fx=Math.cos(angle),fy=Math.sin(angle),along=(b.x-a.x)*fx+(b.y-a.y)*fy;g.quadraticCurveTo(a.x+fx*along,a.y+fy*along,b.x,b.y);};g.strokeStyle='#6b7069';path();g.lineWidth=r.width+4;g.stroke();walk();g.lineWidth=18;g.stroke();g.strokeStyle=m.desert?'#b8a78b':'#a6a6a0';path();g.lineWidth=r.width;g.stroke();walk();g.lineWidth=14;g.stroke();g.restore();continue;}
  if(r.sv716Driveway){const a=r.p[0],b=r.p.at(-1),dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;g.save();g.lineCap='butt';g.strokeStyle='#74766d';g.lineWidth=r.width+4;g.beginPath();g.moveTo(a.x-ux*3,a.y-uy*3);g.lineTo(b.x,b.y);g.stroke();g.strokeStyle='#999d97';g.lineWidth=r.width;g.stroke();g.strokeStyle='#c0c1b7';g.lineWidth=14;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x+ux*20,b.y+uy*20);g.stroke();g.restore();continue;}
  const start=r.p[0],next=r.p[1],dx=next.x-start.x,dy=next.y-start.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  // Begin at the edge of the street, not across its lane markings.
  let cut=0;for(const q of m.roads){if(q===r||q.driveway||q.parking)continue;for(let j=1;j<q.p.length;j++)if(v34DistSeg(start.x,start.y,q.p[j-1],q.p[j])<q.width*.5+2)cut=Math.max(cut,q.width*.5);}
  const p=[{x:start.x+ux*Math.min(l*.75,Math.max(0,cut-2)),y:start.y+uy*Math.min(l*.75,Math.max(0,cut-2))},...r.p.slice(1)],end=p.at(-1),prev=p.at(-2),ex=end.x-prev.x,ey=end.y-prev.y,el=Math.hypot(ex,ey)||1,fx=ex/el,fy=ey/el,col=m.desert?'#ae9b7d':'#a6a6a0';
  g.save();g.lineCap='butt';g.lineJoin='bevel';g.strokeStyle='#706f66';g.lineWidth=r.width+4;g.beginPath();p.forEach((v,i)=>i?g.lineTo(v.x,v.y):g.moveTo(v.x,v.y));g.stroke();g.strokeStyle=col;g.lineWidth=r.width;g.stroke();
  const q=p[0],half=r.width/2;g.fillStyle=col;g.beginPath();g.moveTo(q.x-uy*(half+11),q.y+ux*(half+11));g.lineTo(q.x+uy*(half+11),q.y-ux*(half+11));g.lineTo(q.x+ux*26+uy*half,q.y+uy*26-ux*half);g.lineTo(q.x+ux*26-uy*half,q.y+uy*26+ux*half);g.closePath();g.fill();
  // Square parking apron and short pedestrian path to the porch.
  g.translate(end.x,end.y);g.rotate(Math.atan2(fy,fx));g.fillStyle=col;g.fillRect(-26,-half,26,half*2);g.fillStyle=m.desert?'#b8ad95':'#bcbdb4';g.fillRect(0,-7,31,14);g.strokeStyle='#777b7633';g.lineWidth=1;g.beginPath();g.moveTo(-22,-half);g.lineTo(-22,half);g.moveTo(-44,-half);g.lineTo(-44,half);g.stroke();g.restore();
 }
}

// Perf7.16: one persistent entrance sign per visited portal of territory 2.
function sv716Welcome(m,source){
 if(m.id!=='sv-gen-2'||!source)return;
 const ent=m.objects.find(o=>o.type==='tunnel'&&o.target===source)||m.objects.filter(o=>o.type==='tunnel').sort((a,b)=>Math.hypot(a.x-m.spawn.x,a.y-m.spawn.y)-Math.hypot(b.x-m.spawn.x,b.y-m.spawn.y))[0];
 if(!ent||m.objects.some(o=>o.sv716Welcome===ent.id))return;
 const a=(ent.rot||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a),d=mapDims(m);
 let best=null,score=Infinity;
 // Keep the sign's whole rectangle on the verge, outside the portal and road.
 for(const f of [125,175,225,275,325,375,425])for(const side of [-1,1])for(const l of [135,165,205,245,285,325]){
  const x=ent.x+co*f-si*l*side,y=ent.y+si*f+co*l*side;
  if(x<100||y<55||x>d.w-100||y>d.h-55||v34RoadDist(m,x,y)<30)continue;
  if([[-78,-36],[-78,36],[78,-36],[78,36],[0,0],[-78,0],[78,0],[0,-36],[0,36]].some(([dx,dy])=>v34RoadDist(m,x+dx,y+dy)<5))continue;
  if(m.objects.some(o=>Math.hypot(o.x-x,o.y-y)<sv711ObjectRadius(o)+88))continue;
  const cost=f+Math.abs(l-165)*1.25;if(cost<score){best={x,y};score=cost;}
 }
 if(!best){
  // If a dense portal has no verge, mount the panel directly over the portal
  // on its existing concrete frame; it does not create an obstacle in the lane.
  const f=-22;best={x:ent.x+co*f,y:ent.y+si*f,sv716Mounted:true};
 }
 m.objects.push({id:'welcome-'+ent.id,type:'sign',...best,rot:0,role:'none',target:'',name:'WELCOME TO',sv716Welcome:ent.id});
}
function sv716DrawWelcome(g,o){
 g.save();g.translate(o.x,o.y);
 if(!o.sv716Mounted){g.fillStyle='#25302d77';g.fillRect(-78,-31,166,79);g.fillStyle='#666b62';for(const x of [-65,65])g.fillRect(x-3,23,6,28);}
 g.fillStyle='#4a504b';g.fillRect(-83,-36,166,72);g.fillStyle='#c1c2ac';g.fillRect(-80,-33,160,66);g.strokeStyle='#70766e';g.lineWidth=2;g.strokeRect(-77,-30,154,60);
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#394846';g.font='900 17px system-ui';g.fillText('WELCOME TO',0,-19);
 g.fillStyle='#636765';for(let j=0;j<5;j++){const x=-66+(j%2)*4,y=-10+j*4;g.fillRect(x,y,132-(j%3)*3,5);}
 g.strokeStyle='#a3322c';g.lineWidth=3;g.beginPath();g.moveTo(-66,-7);g.lineTo(61,4);g.moveTo(-62,7);g.lineTo(66,-5);g.stroke();
 g.fillStyle='#8d201e';g.font='italic 900 13px cursive';g.fillText('здесь вам не рады',0,20);g.restore();
}

function iaDesertTerrain(m){m.desert=true;m.iaDesertKind='plain';m.name='Пустыня · '+m.name;m.cells=m.cells.map(t=>['grass','mud','water','snow','ice'].includes(t)?'sand':t);m.objects=m.objects.map(o=>['tree','bush'].includes(o.type)?{...o,type:o.type==='tree'?'cactus':'dryBush'}:o);const d=mapDims(m);for(let i=0;i<22;i++){const x=svInt(2,d.cols-3),y=svInt(2,d.rows-3);if(v34RoadDist(m,(x+.5)*MAP_CELL,(y+.5)*MAP_CELL)<155)continue;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)m.cells[(y+a)*d.cols+x+b]='fineSand';}v34Raster(m);return m;}

function iaHighwayExitMeters(m,p=player){const progress=m.v34TankerStart+m.v34Offset-p.y,k=Math.max(1,Math.ceil((progress-20*SV32_M)/V34_TANKER_EXIT));return Math.max(0,Math.round((k*V34_TANKER_EXIT-progress)/SV32_M));}

function iaPrivateGaragePrepare(m){
 if(m.iaGaragesReady||!m.roads?.length||m.v34Highway||m.sv717Grave)return;m.iaGaragesReady=true;
 const houses=m.objects.filter(o=>/^house[1-4]$/.test(o.type)&&o.role==='none'),main=m.roads.filter(r=>r.type==='asphalt'&&!r.access&&!r.parking&&!r.driveway),d=mapDims(m);
 for(const r of main)if(r.width<=180&&houses.some(h=>r.p.slice(1).some((b,i)=>v34DistSeg(h.x,h.y,r.p[i],b)<r.width/2+350)))r.iaSidewalk=true;
 let placed=0;
 for(const h of houses){if(placed&&sv29Hash(Math.round(h.x),Math.round(h.y),91)>.35)continue;const road=m.roads.find(r=>r.owner===h.id&&r.driveway&&r.p.length>=2);if(!road)continue;
  const f=sv713Footprint(h),a=(h.rot||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a),p=(x,y)=>({x:h.x+x*co-y*si,y:h.y+x*si+y*co});
  for(const side of [1,-1]){const gx=side*(f.w+47),gy=f.h-66,center=p(gx,gy),entrance=p(gx,f.h+15),port=p(gx,f.h+55);
   if(center.x<100||center.y<100||center.x>d.w-100||center.y>d.h-100)continue;
   if(v34RoadDist({roads:main},center.x,center.y)<65)continue;
   if(m.objects.some(o=>{if(o===h||['tree','bush','cactus','dryBush'].includes(o.type))return false;const z=sv25Local({x:h.x,y:h.y,rot:h.rot},o.x,o.y),r=mapBuilding(o.type)?Math.hypot(sv713Footprint(o).w,sv713Footprint(o).h):sv711ObjectRadius(o);return Math.abs(z.x-gx)<40+r+9&&Math.abs(z.y-gy)<66+r+9;}))continue;
   let start=null,best=Infinity;
   for(const r of main)for(let i=1;i<r.p.length;i++){const u=r.p[i-1],v=r.p[i],dx=v.x-u.x,dy=v.y-u.y,t=clamp(((port.x-u.x)*dx+(port.y-u.y)*dy)/(dx*dx+dy*dy||1),0,1),q={x:u.x+dx*t,y:u.y+dy*t},dist=Math.hypot(port.x-q.x,port.y-q.y);if(dist<best){best=dist;const f=Math.min(dist,r.width/2);start={x:q.x+(port.x-q.x)/Math.max(1,dist)*f,y:q.y+(port.y-q.y)/Math.max(1,dist)*f};}}
   if(!start||best>600||((start.x-port.x)*-si+(start.y-port.y)*co)<-12)continue;
   const end=p(gx,f.h),walk=p(gx-side*31,f.h+32),door=p(0,f.h+4);const garage=sv32Obj(m,'building',center.x,center.y,h.rot,{iaPrivateGarage:true,houseId:h.id});
   h.iaGarage=garage.id;h.sv713Yard=true;road.p=[start,port,end];road.width=62;road.iaPrivateDrive=true;road.iaWalk=[walk,door];road.sv716Driveway=false;
   m.objects=m.objects.filter(o=>!['tree','bush','cactus','dryBush'].includes(o.type)||Math.hypot(o.x-center.x,o.y-center.y)>95+sv711ObjectRadius(o)&&v34DistSeg(o.x,o.y,start,port)>37+sv711ObjectRadius(o));placed++;break;
  }
 }
 v34RoadInvalidate(m);if(placed&&!m.sv716Starter)v34Raster(m);
}

// Fixed world-space lights: a fixture never occludes itself and shadows originate at the fixture.
const iaFacilityCache=new WeakMap();
let iaFacilityFrame={};
function iaFacilitySources(){
 const m=customRun?.map;if(!m)return [];if(iaFacilityFrame.map===m&&iaFacilityFrame.clock===clock)return iaFacilityFrame.list;
 const list=[],phase=clock%60;
 for(const o of m.objects){if(o.destroyed)continue;const b=sv25Shape(o);if(o.type!=='streetlamp'&&b?.kind!=='fuel'&&b?.kind!=='garage')continue;
  let fs=iaFacilityCache.get(o);if(!fs){fs=[];iaFacilityCache.set(o,fs);}
  const a=(o.rot||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
  const add=(i,x,y,r,h,color,alpha,tint,clip)=>{const f=fs[i]??(fs[i]={});Object.assign(f,{x:o.x+x*co-y*si,y:o.y+x*si+y*co,age:clock,iaOwner:o,iaRadius:r,iaHeight:h,color,iaAlpha:alpha,iaTint:tint,clip});list.push(f);};
  if(o.type==='streetlamp'){add(0,15,0,185,67,'#ffbd62',.97,.23);continue;}
  if(b.kind==='fuel'){let i=0;for(const x of [-b.w*.52,b.w*.52])for(const y of [-b.h*.42,b.h*.42]){const j=i++;if(j===0&&clock>=60&&(phase<.2||(phase>=.4&&phase<.6)))continue;add(j,x,y,Math.max(95,b.h*1.17),48,'#e6f3ff',.76,.16);}}
  else{let i=0;for(const x of b.big?[-b.w*2/3,0,b.w*2/3]:[0])for(const y of [-b.h*.46,b.h*.46])add(i++,x,y,Math.max(105,b.h*1.38,b.w*.62),48,'#e6f3ff',.92,.18,{o,x:0,w:b.w-6,h:b.h-6});}
 }
 iaFacilityFrame={map:m,clock,list};return list;
}
function iaFacilityInClip(f,x,y){if(!f.clip)return true;const {o,w,h}=f.clip,a=(o.rot||0)*Math.PI/180,dx=x-o.x,dy=y-o.y;return Math.abs(dx*Math.cos(a)+dy*Math.sin(a))<w&&Math.abs(-dx*Math.sin(a)+dy*Math.cos(a))<h;}
function iaFacilityLitAt(x,y,target){return iaFacilitySources().some(f=>Math.hypot(x-f.x,y-f.y)<f.iaRadius&&iaFacilityInClip(f,x,y)&&iaFlareLitAt(f,x,y,target));}
function iaGarageSpill(g,o,b,mask){
 g.save();g.translate(o.x,o.y);g.rotate((o.rot||0)*Math.PI/180);
 const edge=b.h+(b.private?0:37),doors=b.big?[-b.w*2/3,0]:[0],doorW=b.big?25:b.w*.65;
 g.globalCompositeOperation=mask?'destination-out':'screen';
 for(const x of doors){g.save();g.beginPath();g.rect(x-150,edge-2,300,110);g.clip();g.translate(x,edge-9);g.scale(doorW*1.7/100,1);
  const grad=g.createRadialGradient(0,0,0,0,0,100);grad.addColorStop(0,mask?'rgba(0,0,0,.82)':'rgba(221,240,255,.21)');grad.addColorStop(.38,mask?'rgba(0,0,0,.45)':'rgba(221,240,255,.11)');grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grad;g.fillRect(-100,0,200,100);g.restore();
 }g.restore();
}
function iaStreetLamps(g,mask){
 const garageEntrances=new Set();
 for(const f of iaFacilitySources()){
  if(!v34DiskMayTouchView(f.x,f.y,f.iaRadius+105))continue;
  const o=f.iaOwner,b=sv25Shape(o),a=(o.rot||0)*Math.PI/180;
  if(f.clip){const {w,h}=f.clip;
   if(!garageEntrances.has(o)){garageEntrances.add(o);iaGarageSpill(g,o,b,mask);}
   if(!sv25Inside(o,player))continue;
   g.save();g.translate(o.x,o.y);g.rotate(a);g.beginPath();g.rect(-w,-h,2*w,2*h);g.clip();g.rotate(-a);g.translate(-o.x,-o.y);iaFlarePool(g,f,mask);
   if(!mask){g.globalCompositeOperation='screen';g.save();g.translate(f.x,f.y);g.rotate(a);g.fillStyle='#e6f3ff60';g.fillRect(-8,-1.6,16,3.2);g.restore();}
   g.restore();
  }else if(b?.kind==='fuel'&&!sv25Inside(o,player)){
   // The opaque canopy is not a screen for the lamps underneath.
   g.save();g.translate(o.x,o.y);g.rotate(a);g.beginPath();g.rect(-b.w-500,-b.h-500,2*b.w+1000,2*b.h+1000);g.rect(-b.w,-b.h,b.w*2,b.h*2);g.clip('evenodd');g.rotate(-a);g.translate(-o.x,-o.y);iaFlarePool(g,f,mask);g.restore();
  }else iaFlarePool(g,f,mask);
 }
}
let iaOwlMask=null;
function iaOwlFog(g,paint){
 if(!svBarOn(player)||svBarItem(player)?.id!=='owlBar'){paint(g);return;}
 const lights=sv32Lights().filter(l=>l.owner===player&&l.owl);if(!lights.length){paint(g);return;}
 const scale=Math.min(1,850/view.w,650/view.h),w=Math.ceil(view.w*scale),h=Math.ceil(view.h*scale);
 const cv=iaOwlMask??(iaOwlMask=document.createElement('canvas'));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
 const q=cv.getContext('2d');q.setTransform(scale,0,0,scale,0,0);q.clearRect(0,0,view.w,view.h);paint(q);
 q.save();svWorldTransform(q);q.globalCompositeOperation='destination-out';
 for(const l of lights)v34Beam(q,{...l,alpha:.38},true);q.restore();g.drawImage(cv,0,0,view.w,view.h);
}
// Path around the inflated oriented vehicle rectangle to the driver's door.
function iaBoardCar(p,c,dt){
 const L=c.spec.length/2+8,B=c.spec.width/2+8,co=Math.cos(c.a),si=Math.sin(c.a),local=(x,y)=>({x:(x-c.x)*co+(y-c.y)*si,y:-(x-c.x)*si+(y-c.y)*co}),world=(x,y)=>({x:c.x+x*co-y*si,y:c.y+x*si+y*co});
 const d=doorsFor(c.spec,-1)[0]||doorsFor(c.spec,1)[0],side=d?.id.startsWith('right')?1:-1,doorX=d?(d.front+d.rear)*c.spec.length/2:c.spec.length*.12,door={x:doorX,y:side*(B+3)},u=local(p.x,p.y);
 if(p.iaBoardTime!=null){p.iaBoardTime+=dt;c.iaBoardDoor={id:d?.id,amount:clamp(Math.min(p.iaBoardTime/.25,(.85-p.iaBoardTime)/.25),0,1)};if(p.iaBoardTime>=.85){delete c.iaBoardDoor;delete p.iaBoardTime;return true;}return false;}
 // A straight segment is safe only if it does not cross the inflated body.
 const inside=(x,y)=>Math.abs(x)<L-.1&&Math.abs(y)<B-.1;
 if(inside(u.x,u.y)){const distX=L-Math.abs(u.x),distY=B-Math.abs(u.y);if(distX<distY)u.x=Math.sign(u.x||1)*(L+1);else u.y=Math.sign(u.y||side)*(B+1);Object.assign(p,world(u.x,u.y));}
 const clear=(a,b)=>{for(let i=1;i<32;i++){let k=i/32;if(inside(lerp(a.x,b.x,k),lerp(a.y,b.y,k)))return false;}return true;};
 let target=door;if(!clear(u,door)){const corners=[{x:-L-1,y:-B-1},{x:L+1,y:-B-1},{x:L+1,y:B+1},{x:-L-1,y:B+1}],nodes=[u,...corners,door],dist=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),used=new Set();dist[0]=0;for(let k=0;k<nodes.length;k++){let i=-1;for(let j=0;j<nodes.length;j++)if(!used.has(j)&&(i<0||dist[j]<dist[i]))i=j;if(i<0||!Number.isFinite(dist[i]))break;used.add(i);for(let j=1;j<nodes.length;j++){if(j===i||used.has(j)||!clear(nodes[i],nodes[j]))continue;const n=dist[i]+Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y);if(n<dist[j]){dist[j]=n;prev[j]=i;}}}let i=5;if(prev[i]<0)return false;while(prev[i]>0)i=prev[i];target=nodes[i];}
 const q=world(target.x,target.y),dd=Math.hypot(q.x-p.x,q.y-p.y);if(target===door&&dd<2){p.iaBoardTime=0;return false;}if(dd>.001){p.a=Math.atan2(q.y-p.y,q.x-p.x);const step=Math.min(dd,50*dt);p.x+=Math.cos(p.a)*step;p.y+=Math.sin(p.a)*step;}return false;
}

function iaDirtJunctionFade(g,m){
 const asphalt=m.roads.filter(r=>r.type==='asphalt'&&!r.driveway),dirt=m.roads.filter(r=>r.type==='dirt');
 for(const r of dirt)for(const i of [0,r.p.length-1]){const end=r.p[i],inside=r.p[i===0?1:i-1];if(!inside)continue;let best=null;for(const s of asphalt)for(let j=1;j<s.p.length;j++){const a=s.p[j-1],b=s.p[j],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((end.x-a.x)*dx+(end.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),x=a.x+dx*t,y=a.y+dy*t,dist=Math.hypot(end.x-x,end.y-y);if(dist<s.width/2+r.width*.65&&(!best||dist<best.dist))best={x,y,dist,hw:s.width/2,dx,dy};}if(!best)continue;
 const a=Math.atan2(inside.y-end.y,inside.x-end.x),ux=Math.cos(a),uy=Math.sin(a),cross=Math.abs((ux*best.dy-uy*best.dx)/(Math.hypot(best.dx,best.dy)||1)),radius=r.width*.66,reach=Math.min(best.hw/Math.max(.4,cross),best.hw*1.8),x=end.x+ux*Math.max(0,reach-best.dist-5),y=end.y+uy*Math.max(0,reach-best.dist-5);
 g.save();g.translate(x,y);g.rotate(a);g.scale(1/Math.max(.65,cross),1);const grad=g.createRadialGradient(0,0,0,0,0,radius);grad.addColorStop(0,m.desert?'#ad946d':'#90734c');grad.addColorStop(.32,m.desert?'#ad946dbb':'#90734cbb');grad.addColorStop(1,'#90734c00');g.fillStyle=grad;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();
 }
}
