'use strict';
let sportBall=null,teamScore=[0,0],sportWait=0,sportPhase='',sportLaps=3,sportFinished=false;
function sportsMode(){return ['football','race','drift'].includes(matchMode);}
function sportSound(name){if(typeof playExtraSound==='function')playExtraSound(name);}
function initSport(){
 sportFinished=false;sportBall=null;teamScore=[0,0];sportLaps=Math.max(1,Math.min(30,Number(settings.laps)||3));
 if(!sportsMode())return;
 rallyActive=false;pickups=[];
 if(matchMode==='football'){cars.forEach((c,i)=>{c.team=i<3?0:1;c.cards=0;c.color=c===player?settings.color:c.team?'#eb635a':'#48a0ef';});footballRound();}
 else{cars.forEach((c,i)=>{let idx=(240-5-Math.floor(i/2)*5)%240,p=trackNodes[idx],q=trackNodes[(idx+1)%240],a=Math.atan2(q.y-p.y,q.x-p.x),off=(i%2?1:-1)*52;c.x=p.x-Math.sin(a)*off;c.y=p.y+Math.cos(a)*off;c.a=a;c.spawn={x:c.x,y:c.y,a};c.trackIndex=idx;c.progress=0;c.lap=0;c.driftPoints=0;c.driftMode=matchMode==='drift';c.raceMode=matchMode==='race';});sportWait=2;sportPhase='start';notify(matchMode==='drift'?'ДРИФТ-ФИЗИКА':'ПРИГОТОВИТЬСЯ');}
}
function footballRound(){
 resetFootballAI();
 sportBall={x:W/2,y:H/2,vx:0,vy:0,z:0,vz:0,r:22,rot:null,out:false,lastTouch:null};sportWait=1;sportPhase='start';
 for(let i=0;i<cars.length;i++){let c=cars[i],team=c.team,slot=i%3;if(c.cards>=2)continue;if(!c.alive){let next=makeCar(c.id,c.x,c.y,0,c.spec.key);Object.assign(next,{cards:c.cards,team,color:c.color,stats:c.stats,suspension:c.suspension});cars[i]=next;if(c===player)player=next;c=next;}c.x=W*(team?.75:.25);c.y=H/2+(slot-1)*225;c.a=team?Math.PI:0;c.vx=c.vy=c.yawRate=0;}
 notify('ПРИГОТОВИТЬСЯ');
}
function sportElimination(c){if(matchMode==='football'){c.cards=(c.cards||0)+1;if(c===player){clearInput();notify(c.cards>=2?'КРАСНАЯ КАРТОЧКА · НАБЛЮДЕНИЕ':'ЖЁЛТАЯ КАРТОЧКА · СЛЕДУЮЩИЙ РАУНД');}}}
function sportBefore(dt){
 if(!sportsMode())return true;
 if(sportFinished){if(state==='playing')finishSport(true);return false;}
 if(sportWait>0){sportWait-=dt;if(sportWait<=0){if(sportPhase==='goal'||sportPhase==='reset'){if(Math.max(...teamScore)>=3){finishSport();return false;}footballRound();return false;}sportPhase='live';sportSound('whistle');notify('СТАРТ!');}return false;}return !sportFinished;
}
function sportAfter(dt){
 if(matchMode==='football'){const b=sportBall,f=fieldInset(),r=b.r;
 // Ball is a free body with rolling resistance, height, restitution and angular rotation.
 if(b.out){b.outTime-=dt;if(b.outTime<=0){b.x=b.throwX;b.y=b.throwY;b.vx=b.throwVX;b.vy=b.throwVY;b.z=85;b.vz=-30;b.out=false;b.throwTime=.8;notify('МЯЧ В ИГРЕ');}else{b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=Math.exp(-2.8*dt);b.vy*=Math.exp(-2.8*dt);b.x=clamp(b.x,12,W-12);b.y=clamp(b.y,12,H-12);b.z=Math.max(0,b.z+b.vz*dt);b.vz-=360*dt;rotateSoccerBall(b,dt);return;}}
 b.throwTime=Math.max(0,(b.throwTime||0)-dt);
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=Math.exp(-.24*dt);b.vy*=Math.exp(-.24*dt);b.vz-=360*dt;b.z+=b.vz*dt;
 if(b.z<0){b.z=0;b.vz=Math.abs(b.vz)>24?-b.vz*.56:0;}
 // Closest point on the car's oriented body rectangle: resolve penetration and
 // apply a mass-dependent impulse only on approach (including angular motion).
 for(const c of cars){if(!c.alive||b.z>42||b.throwTime>.25)continue;const fx=Math.cos(c.a),fy=Math.sin(c.a),dx=b.x-c.x,dy=b.y-c.y,localX=dx*fx+dy*fy,localY=-dx*fy+dy*fx,L=c.spec.length*.49,B=c.spec.width*.48;
 let px=clamp(localX,-L,L),py=clamp(localY,-B,B),nx=localX-px,ny=localY-py,d=Math.hypot(nx,ny);
 if(d<.001){const tx=L-Math.abs(localX),ty=B-Math.abs(localY);if(tx<ty){nx=Math.sign(localX)||1;ny=0;px=nx*L;py=localY;d=-tx;}else{ny=Math.sign(localY)||1;nx=0;px=localX;py=ny*B;d=-ty;}}else{nx/=d;ny/=d;}
 if(d>=r)continue;
 const wx=nx*fx-ny*fy,wy=nx*fy+ny*fx,contactX=px*fx-py*fy,contactY=px*fy+py*fx;
 b.x+=wx*(r-d+.4);b.y+=wy*(r-d+.4);const cvx=c.vx-(c.yawRate||0)*contactY,cvy=c.vy+(c.yawRate||0)*contactX;
 const approach=(cvx-b.vx)*wx+(cvy-b.vy)*wy;if(approach>0){const invBall=1/.18,invCar=1/c.spec.mass,impulse=approach*1.56/(invBall+invCar);b.vx+=wx*impulse*invBall;b.vy+=wy*impulse*invBall;c.vx-=wx*impulse*invCar;c.vy-=wy*impulse*invCar;b.lastTouch=c.team;if(approach>100)b.vz=Math.max(b.vz,Math.min(175,approach*.44));}
 }
 footballUnjam(dt,b);
 let velocity=Math.hypot(b.vx,b.vy);if(velocity>580){b.vx*=580/velocity;b.vy*=580/velocity;}rotateSoccerBall(b,dt);
 const crossLeft=b.x+r<f,crossRight=b.x-r>W-f,crossTop=b.y+r<f,crossBottom=b.y-r>H-f;
 if((crossLeft||crossRight)&&Math.abs(b.y-H/2)<140-r*.25&&b.z<70){teamScore[crossRight?0:1]++;sportPhase='goal';sportWait=2;sportSound('goal');$('sportNotice').textContent='ГОООЛ!';return;}
 if(crossLeft||crossRight||crossTop||crossBottom){const side=crossTop?'top':crossBottom?'bottom':crossLeft?'left':'right';b.out=true;b.outTime=1.25;b.throwX=clamp(b.x,f+100,W-f-100);b.throwY=clamp(b.y,f+100,H-f-100);b.throwVX=side==='left'?130:side==='right'?-130:0;b.throwVY=side==='top'?130:side==='bottom'?-130:0;notify('АУТ · ВБРАСЫВАНИЕ');return;}
 if(!cars.some(c=>c.alive&&c.team===0)||!cars.some(c=>c.alive&&c.team===1)){if([0,1].some(t=>cars.filter(c=>c.team===t).every(c=>c.cards>=2))){finishSport();$('descr').textContent+=' · Матч остановлен: команда выбыла.';return;}sportPhase='reset';sportWait=2;notify('НОВЫЙ РАУНД · КОМАНДА РАЗБИТА');}
 }else if(matchMode==='race'||matchMode==='drift'){for(let c of cars){if(!c.alive)continue;const old=c.trackIndex,{idx,d}=nearestTrack(c);let delta=(idx-old+360)%240-120;c.trackIndex=idx;if(d<trackWidth+20&&Math.abs(delta)<14)c.progress=Math.max(-20,c.progress+delta);c.lap=Math.max(0,Math.floor(c.progress/240));if(d>trackWidth+8){if(matchMode==='drift'){const drag=Math.exp(-dt*clamp((d-trackWidth)/170,.14,.64));c.vx*=drag;c.vy*=drag;}else {const p=trackNodes[idx],dx=p.x-c.x,dy=p.y-c.y,d2=Math.hypot(dx,dy)||1;c.vx+=dx/d2*160*dt;c.vy+=dy/d2*160*dt;c.vx*=Math.exp(-.38*dt);c.vy*=Math.exp(-.38*dt);if(d>trackWidth+45){c.x+=dx/d2*(d-trackWidth-45);c.y+=dy/d2*(d-trackWidth-45);}}}if(matchMode==='drift'){const speed=Math.hypot(c.vx,c.vy),angle=Math.abs(c.slip||0);if(speed>50&&angle>.16&&angle<1.4&&d<trackWidth)c.driftPoints+=speed*angle*dt*.65;}}
 if(matchMode==='race'&&cars.some(c=>c.lap>=sportLaps)||matchMode==='drift'&&player.lap>=sportLaps||!player.alive){finishSport();}}
}
function finishSport(force=false){if(sportFinished&&!force)return;sportFinished=true;const ranking=[...cars].sort((a,b)=>matchMode==='drift'?b.driftPoints-a.driftPoints:b.progress-a.progress);openMenu('results');$('heading').textContent=matchMode==='football'?(teamScore[0]>teamScore[1]?'ПОБЕДА':'МАТЧ ОКОНЧЕН'):'ФИНИШ';$('descr').textContent=matchMode==='football'?'Синие '+teamScore[0]+' : '+teamScore[1]+' Красные':ranking.map((c,i)=>(i+1)+'. '+(c===player?'Ты':c.spec.model)+' — '+(matchMode==='drift'?Math.round(c.driftPoints)+' очков':c.lap+'/'+sportLaps+' кр.')).join(' · ');$('play').textContent='РЕСТАРТ';$('mainMenu').hidden=false;$('note').textContent='';$('overlay').querySelector('.panel').scrollTop=0;}
function drawSport(){if(sportBall)drawSoccerBall(ctx,sportBall);}
function sportHUD(){const el=$('sportNotice');el.hidden=!sportsMode()||!['playing','wreck'].includes(state);if(!sportsMode())return;el.textContent=matchMode==='football'?(sportPhase==='goal'?'ГОООЛ!  ':sportBall?.out?'АУТ · ':'')+'СИНИЕ '+teamScore[0]+' : '+teamScore[1]+' КРАСНЫЕ'+(player.cards?' · '+(player.cards>=2?'🟥':'🟨'):''):'КРУГ '+Math.min(sportLaps,player.lap+1)+' / '+sportLaps+(matchMode==='drift'?' · '+Math.round(player.driftPoints||0)+' ОЧКОВ':'');}
