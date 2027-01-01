'use strict';
// Shallow water: one horizontal free surface over a four-step bed.
// Damped height-field, wheel displacement, surface tension, drag and wake rings.
(function(){
 const scale=SV32_M,step=10*scale,length=40*scale,width=15*scale;
 let scene=null,field=null,rings=[],lastClock=-1,acc=0,rect=null,rectKey='';
 function local(){return !onlineSession&&!coopActive();}
 function pool(){if(settings.expWaterPool===false||!local())return null;
  const id=customRun?.id;if(!(testMode&&!customRun||[SURV_RANGE,'ia-lab-asphalt','ia-lab-garage'].includes(id)))return null;
  const key=(id||'garage')+'/'+W+'/'+H;if(key!==rectKey){rectKey=key;const y=H*(id===SURV_RANGE||id==='ia-lab-asphalt'?.85:.83),x=W*.46-length/2;rect={x,y:y-width/2,w:length,h:width};}return rect;
 }
 function depth(x,y){const p=pool();if(!p||x<p.x||x>=p.x+p.w||y<p.y||y>=p.y+p.h)return null;return -Math.min(3,Math.floor((x-p.x)/step));}
 window.iaExpWaterDepth=depth;
 function init(){
  const p=pool(),key=customRun?.map||player;if(scene!==key||(!field&&p)||(field&&!p)){scene=key;rings=[];lastClock=-1;acc=0;field=null;}
  if(!p)return null;if(field)return field;
  const nx=66,ny=26,c=document.createElement('canvas');c.width=nx;c.height=ny;const g=c.getContext('2d');
  return field={p,nx,ny,h:new Float32Array(nx*ny),v:new Float32Array(nx*ny),next:new Float32Array(nx*ny),canvas:c,g,im:g.createImageData(nx,ny),dirty:true};
 }
 function spring(f,dt){
  // Stable explicit damped wave equation (CFL < 0.5). No gameplay RNG.
  const {nx,ny,h,v,next}=f;
  for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const i=y*nx+x,lap=h[i-1]+h[i+1]+h[i-nx]+h[i+nx]-4*h[i],dep=Math.min(3,Math.floor(x/(nx/4))),tension=19+dep*5;v[i]=(v[i]+lap*tension*dt)*Math.exp(-1.7*dt);next[i]=clamp(h[i]+v[i]*dt,-1.6,1.6);}
  // Absorbing banks: shallow reflected swell instead of a hard wall.
  for(let x=1;x<nx-1;x++){next[x]=next[x+nx]*.56;next[(ny-1)*nx+x]=next[(ny-2)*nx+x]*.56;}
  for(let y=0;y<ny;y++){next[y*nx]=next[y*nx+1]*.56;next[y*nx+nx-1]=next[y*nx+nx-2]*.56;}
  f.h=next;f.next=h;f.dirty=true;
 }
 function disturb(f,x,y,force){
  if(!f)return;const a=Math.round((x-f.p.x)/f.p.w*(f.nx-1)),b=Math.round((y-f.p.y)/f.p.h*(f.ny-1));
  if(a<1||a>=f.nx-1||b<1||b>=f.ny-1)return;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)f.v[(b+dy)*f.nx+a+dx]=clamp(f.v[(b+dy)*f.nx+a+dx]+force*(dx||dy?.35:1),-11,11);
 }
 const seen=new WeakMap(),wakeAt=new WeakMap();
 function contact(p,c){
  const co=Math.cos(c.a),si=Math.sin(c.a),tr=c.spec.width*.38,pts=[];
  for(const ax of [iaAxleX(c.spec,true),iaAxleX(c.spec,false)])for(const side of [-1,1]){const x=c.x+co*ax-si*tr*side,y=c.y+si*ax+co*tr*side,d=depth(x,y);if(d!==null)pts.push({x,y,d,side,front:ax>0});}
  return pts;
 }
 const base=drive;
 drive=function(c,ctrl,dt){
  if(!local()||settings.expWaterPool===false&&settings.expWaterWaves===false)return base(c,ctrl,dt);
  const f=init(),p=f?.p,near=p&&c.x>p.x-c.spec.length&&c.x<p.x+p.w+c.spec.length&&c.y>p.y-c.spec.length&&c.y<p.y+p.h+c.spec.length,pts=near?contact(p,c):[];
  const s=Math.hypot(c.vx,c.vy),count=pts.length,dep=count?pts.reduce((z,q)=>z-q.d,0)/count:0;
  const grip=c.customGrip,drag=c.surfaceDrag;
  if(count){const fraction=count*.25;c.customGrip=(Number.isFinite(grip)?grip:1)*(1-fraction*(.12+dep*.08));
   // Baseline water resistance plus speed-dependent drag; mass keeps trucks heavier.
   c.surfaceDrag=(drag||0)+fraction*(.15+.11*dep+Math.min(1.15,s/270)*(.14+.13*dep));
  }
  const skidsBefore=skids.length;try{base(c,ctrl,dt);if(count&&skids.length>skidsBefore)skids.length=skidsBefore;}finally{c.customGrip=grip;c.surfaceDrag=drag;}
  if(count&&s>2){let at=seen.get(c);if(at==null||clock-at>.055||clock<at){seen.set(c,clock);for(const q of pts){const force=Math.min(3.5,s*.016)*(1+(-q.d)*.20);disturb(f,q.x,q.y,force);disturb(f,q.x-Math.cos(c.a)*8,q.y-Math.sin(c.a)*8,-force*.48);}
    if(s>9&&(wakeAt.get(c)==null||clock-wakeAt.get(c)>.15||clock<wakeAt.get(c))){wakeAt.set(c,clock);const a=Math.atan2(c.vy,c.vx),q=pts.filter(q=>q.front);for(const w of (q.length?q:pts.slice(0,2))){rings.push({x:w.x,y:w.y,a,t:clock,pool:p,amp:clamp(s/145,.22,1)});}if(rings.length>160)rings.splice(0,rings.length-160);}}
   // Front/rear water loading couples weakly to suspension, never lifts the car unrealistically.
   const front=pts.filter(q=>q.front).length,back=count-front;c.pitch=clamp((c.pitch||0)+(front-back)*Math.min(s/120,1)*(.018+dep*.006)*dt,-1.4,1.4);
  }
  if(settings.expWaterWaves!==false&&s>9&&customRun?.survival&&c.sv710Surface==='water'&&svWeather()!=='blizzard'&&!count){const at=seen.get(c);if(at==null||clock-at>.13||clock<at){seen.set(c,clock);const patch=sv29PatchAt(customRun.map,c.x,c.y,'water');if(patch){rings.push({x:c.x,y:c.y,a:c.a,t:clock,patch,amp:clamp(s/100,.2,1)});if(rings.length>160)rings.shift();}}}
 };
 function paintField(g,f){
  const {p,nx,ny,h,im}=f;if(f.dirty){for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=y*nx+x,j=i*4,dep=Math.min(3,Math.floor(x/nx*4)),dx=h[i]-h[Math.max(y*nx,i-1)],dy=h[i]-h[Math.max(0,i-nx)],light=clamp((dx+dy)*125+h[i]*11,-45,65),band=Math.sin(y*.31+x*.17)*2+Math.sin(y*1.1+x*.48)*1.5;
    im.data[j]=clamp(104-dep*11+light+band,0,255);im.data[j+1]=clamp(143-dep*8+light+band,0,255);im.data[j+2]=clamp(147-dep*5+light+band,0,255);im.data[j+3]=255;}f.g.putImageData(im,0,0);f.dirty=false;}
  g.save();g.fillStyle='#2d3e42';g.fillRect(p.x-2,p.y-2,p.w+4,p.h+4);g.drawImage(f.canvas,p.x,p.y,p.w,p.h);g.strokeStyle='#c7e4df8c';g.lineWidth=1;g.strokeRect(p.x+.7,p.y+.7,p.w-1.4,p.h-1.4);
  // Section marks stay on the banks; the surface itself has a single level.
  g.font='bold 14px system-ui';g.textAlign='center';g.fillStyle='#d4e6e5';g.fillText('ВОДА · 15 × 40 м',p.x+p.w/2,p.y-26);
  for(let i=0;i<4;i++){const x=p.x+(i+.5)*step;g.fillText(i===0?'0 px':'−'+i+' px',x,p.y-8);if(i){g.fillStyle='#cddfe0';g.fillRect(p.x+i*step-.6,p.y-5,1.2,4);g.fillRect(p.x+i*step-.6,p.y+p.h+1,1.2,4);}}g.restore();
 }
 const draw=v33WorldEffects;
 v33WorldEffects=function(g,now){
  const f=init();if(f){if(lastClock<0||clock<lastClock)lastClock=clock;acc+=clamp(clock-lastClock,0,.15);lastClock=clock;while(acc>=1/30){spring(f,1/30);acc-=1/30;}paintField(g,f);
   const p=f.p;g.save();g.beginPath();g.rect(p.x,p.y,p.w,p.h);g.clip();
   for(const c of cars){const speed=Math.hypot(c.vx,c.vy),a=Math.atan2(c.vy,c.vx),n=c.spec.length*.5,w=c.spec.width*.5;if(speed<12||depth(c.x+Math.cos(a)*n,c.y+Math.sin(a)*n)===null)continue;
    g.save();g.translate(c.x,c.y);g.rotate(a);g.globalAlpha=clamp(speed/240,.12,.48);g.strokeStyle='#d1e8e4';g.lineWidth=1.8;g.beginPath();g.moveTo(n-9,-w-3);g.quadraticCurveTo(n+11,-w*.68,n+10,0);g.quadraticCurveTo(n+11,w*.68,n-9,w+3);g.stroke();g.restore();
   }g.restore();}
  draw(g,now);if(!rings.length)return;
  let n=0;for(const r of rings){const t=clock-r.t;if(t<0||t>1.3)continue;rings[n++]=r;if(Math.abs(r.x-view.cx)>view.w/view.s+80||Math.abs(r.y-view.cy)>view.h/view.s+80)continue;if(r.pool?!f:settings.expWaterWaves===false)continue;g.save();if(r.pool){g.beginPath();g.rect(r.pool.x,r.pool.y,r.pool.w,r.pool.h);}else sv29Path(g,[r.patch],.98);g.clip();g.translate(r.x,r.y);g.rotate(r.a);
   for(let i=0;i<(r.pool?1:2);i++){const q=t-i*.11;if(q<0)continue;const radius=4+q*28,opacity=(1-t/1.3)*r.amp*(r.pool?.55:.60);
    // A dark trough followed by a pale crest, widening behind the moving wheel.
    g.globalAlpha=opacity*.60;g.strokeStyle='#375c66';g.lineWidth=1.4;g.beginPath();g.ellipse(-q*13-1,0,radius*.66,radius,0,1.15,TAU-1.15);g.stroke();
    g.globalAlpha=opacity;g.strokeStyle='#d7f0e8';g.lineWidth=.85;g.beginPath();g.ellipse(-q*13,0,radius*.65,radius,0,1.15,TAU-1.15);g.stroke();
   }g.restore();}rings.length=n;
 };
 // Let the existing surface query agree with the invisible bottom in survival.
 const surface=svSurfaceType;
 svSurfaceType=function(m,x,y){return m===customRun?.map&&depth(x,y)!==null?'water':surface(m,x,y);};
})();
