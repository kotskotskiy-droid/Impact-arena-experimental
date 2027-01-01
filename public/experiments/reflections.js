'use strict';
// Low-cost directional environment map, projected onto individual sprung faces.
// It deliberately does not use a second car sprite or a screen-space rectangle.
(function(){
 const envs=new Map();
 function env(key){
  if(envs.has(key))return envs.get(key);
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d'),night=key.startsWith('night'),overcast=key.endsWith('cloud');
  let sky=g.createLinearGradient(0,0,0,128);sky.addColorStop(0,night?'#142740':overcast?'#788c98':'#5688b1');sky.addColorStop(.58,night?'#3f5267':overcast?'#bec8ca':'#c1d8e3');sky.addColorStop(1,night?'#101e25':'#6c807f');g.fillStyle=sky;g.fillRect(0,0,512,128);
  for(let x=0;x<512;x+=37){const y=13+((x*19)%31);g.fillStyle=night?'#a7bdcd10':'#f2f6f339';g.beginPath();g.ellipse(x,y,35,6+(x%9),0,0,TAU);g.fill();}
  const horizon=night?'#172b35':'#5a6b70';g.fillStyle=horizon;for(let x=0;x<512;x+=23){const h=12+(x*19%31);g.fillRect(x,96-h,17,h+32);if(x%3===0){g.fillStyle=night?'#d5be781e':'#c2ccca37';g.fillRect(x+3,100-h,3,5);g.fillStyle=horizon;}}
  envs.set(key,c);return c;
 }
 function reflectFace(g,c,d,pts,kind,amount){
  const p=pts.map(([x,y,z])=>d.project(x,y,z));
  const A=p[0],U=p[1],V=p[3],det=(U[0]-A[0])*(V[1]-A[1])-(U[1]-A[1])*(V[0]-A[0]);if(det<.2)return;
  const ax=pts[1][0]-pts[0][0],ay=pts[1][1]-pts[0][1],az=pts[1][2]-pts[0][2],bx=pts[3][0]-pts[0][0],by=pts[3][1]-pts[0][1],bz=pts[3][2]-pts[0][2];
  let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,n=Math.hypot(nx,ny,nz)||1;nx/=n;ny/=n;nz/=n;
  // The same pitch/roll rotation as project(). The eye is above the car.
  const ux=nx*d.cp-nz*d.sp,uz=nx*d.sp+nz*d.cp,uy=ny*d.cr-uz*d.sr,z=ny*d.sr+uz*d.cr;
  if(z<.02)return;const theta=Math.atan2(uy,ux)+c.a,rx=2*z*ux,ry=2*z*uy,rz=2*z*z-1;
  const night=customRun&&(customRun.survival||customRun.iaLab)&&v33Darkness()>.62,w=customRun?svWeather():'clear',tex=env((night?'night':'day')+(['rain','storm','snow','blizzard','fog'].includes(w)?'cloud':'clear'));
  const fresnel=.20+.80*(1-z)**3,alpha=amount*(kind==='glass'?.45+.55*fresnel:.35+.65*fresnel)*(night?.58:1);
  let sx=((theta/TAU*512+512)%512+512)%512,sy=clamp(60-Math.asin(clamp(rz,-1,1))*38,0,98);
  // Nearby structures darken the matching azimuth, but no raycasts per pixel.
  let shade=0;if(customRun?.map?.objects&&kind==='glass'&&c===player){const a=Math.atan2(ry,rx)+c.a;for(const o of customRun.map.objects){if(!mapBuilding(o.type)&&o.type!=='tree')continue;const dx=o.x-c.x,dy=o.y-c.y,dist=Math.hypot(dx,dy);if(dist<230&&Math.abs(angleDiff(Math.atan2(dy,dx),a))<.48){shade=Math.max(shade,(1-dist/230)*.16);}}}
  g.save();g.beginPath();p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.clip();
  g.transform(U[0]-A[0],U[1]-A[1],V[0]-A[0],V[1]-A[1],A[0],A[1]);g.globalCompositeOperation='source-over';g.globalAlpha*=alpha;
  const sw=kind==='glass'?105:155,sh=28,first=Math.min(sw,512-sx);g.drawImage(tex,sx,sy,first,sh,0,0,first/sw,1);if(first<sw)g.drawImage(tex,0,sy,sw-first,sh,first/sw,0,1-first/sw,1);if(shade){g.globalAlpha=shade;g.fillStyle='#142b32';g.fillRect(0,0,1,1);}g.restore();
 }
 const old=v33BodyFinish;
 v33BodyFinish=function(g,c,d){
  old(g,c,d);if(settings.expReflections===false||!c.alive||!v33Quality('Reflections'))return;
  const {L,B,lo,hi,rlo,rhi,roof,belt,s,m,heightAt,widthAt}=d,rb=B*(iaBlueprintRoofWidth[s.shape]??(s.bodyClass==='van'?.86:['suv','wagon'].includes(s.bodyClass)?.73:m.style==='round'?.68:.63)),gb=Math.min(B*.94,Math.max(rb+1.5,B*.85)),q=v33Quality('Reflections')/3;
  const plane=(a,b,wa,wb,z1,z2,kind,alpha)=>{if(b-a>1&&wa>1&&wb>1)reflectFace(g,c,d,[[a,-wa,z1],[b,-wb,z2],[b,wb,z2],[a,wa,z1]],kind,alpha*q);};
  // Inset masks to leave the factory trim, damaged glass edges, and pillars intact.
  const fspan=hi-rhi,back=rlo-lo;const cab=heightAt(rhi);
  if(fspan>2)plane(rhi+fspan*.11,hi-fspan*.17,rb*.91,Math.min(gb*.85,rb*1.10),heightAt(rhi+fspan*.11),heightAt(hi-fspan*.17),'glass',.37);
  if(back>2&&s.shape!=='ambulance'&&s.bodyClass!=='pickup'&&s.bodyClass!=='van')plane(lo+back*.18,rlo-back*.12,rb*.98,rb*.89,heightAt(lo+back*.18),heightAt(rlo-back*.12),'glass',.29);
  // Side glass: split at the pillar and follow the individual cabin slope.
  if(s.shape!=='ambulance')for(const side of [-1,1]){
   const sections=[[rlo+1,(rlo+rhi)/2-1],[(rlo+rhi)/2+1,rhi-1]];
   for(const [a,b] of sections){
    if(b-a<2||c.panels?.left>=2||c.panels?.right>=2)continue;
    const inner=rb+(.15*(gb-rb)),outer=rb+.82*(gb-rb),zi=heightAt((a+b)/2)-.15*(roof-belt),zo=heightAt((a+b)/2)-.82*(roof-belt);
    const pts=side>0?[[a,inner,zi],[b,inner,zi],[b,outer,zo],[a,outer,zo]]:[[a,-outer,zo],[b,-outer,zo],[b,-inner,zi],[a,-inner,zi]];
    reflectFace(g,c,d,pts,'glass',.25*q);
   }
  }
  // Paint has weaker, broader highlights; split the bonnet down its crease.
  if(!c.panels?.hoodOpen&&!c.panels?.hoodDetached&&!(c.panels?.hood>=3))for(const side of [-1,1]){
   const a=hi+1.9,b=L-4;if(b-a<3)continue;const wa=widthAt(a)*.73,wb=widthAt(b)*.72;
   const pts=side>0?[[a,1,belt+.3],[b,1,belt+.3],[b,wb,belt-.65],[a,wa,belt-.65]]:[[a,-wa,belt-.65],[b,-wb,belt-.65],[b,-1,belt+.3],[a,-1,belt+.3]];
   reflectFace(g,c,d,pts,'paint',.18*q);
  }
  if(!['pickup','van'].includes(s.bodyClass)&&s.shape!=='ambulance'){const knots=s.shape==='discovery'?[rlo+1,-.18*L,.02*L,rhi-1]:[rlo+1,rhi-1];for(let i=1;i<knots.length;i++)plane(knots[i-1],knots[i],rb*.77,rb*.77,heightAt(knots[i-1]),heightAt(knots[i]),'paint',.12);}
 };
})();
