'use strict';
// Arcade tag: a fictional timed game token, passed by body-to-body contact.
// The two rule sets share the same possession state, not the countdown rules.
let bombState=null;
function bombName(c){return c===player?'ТЫ':'БОТ '+c.id+' ('+c.spec.model+')';}
function bombEvent(message){if(!bombState)return;bombState.event=message;bombState.eventUntil=performance.now()+2600;}
function initBomb(){
 bombState=null;if(matchMode!=='bomb')return;
 rallyActive=false;pickups=[];bombState={variant:settings.bombVariant==='timer'?'timer':'last',holder:null,waitUntil:2,deadline:0,grace:0,blocked:null,ended:false,transfers:0,eliminated:[]};
 for(const c of cars)c.bombPasses=0;
 notify('БОМБА · ПРИГОТОВЬСЯ');
}
function bombAssign(){
 const b=bombState,alive=cars.filter(c=>c.alive);if(!b||!alive.length)return;
 b.holder=alive[Math.floor(Math.random()*alive.length)];b.deadline=clock+(b.variant==='timer'?Math.max(10,Number(settings.bombSeconds)||60):10);
 b.grace=clock+.6;b.blocked=null;bombEvent('БОМБА ПОЯВИЛАСЬ: '+bombName(b.holder));
}
function bombContact(a,c){
 const b=bombState;if(matchMode!=='bomb'||!b||b.ended||!b.holder||clock<b.grace||clock+.00001>=b.deadline||!a.alive||!c.alive)return;
 const target=b.holder===a?c:b.holder===c?a:null;
 if(!target||target===b.blocked)return;
 const prev=b.holder;prev.bombPasses=(prev.bombPasses||0)+1;
 b.transfers++;b.holder=target;b.blocked=prev;b.grace=clock+.85;
 if(b.variant==='last')b.deadline=clock+10;
 spark(target.x,target.y,12,'#ffc969',75);bombEvent('ПЕРЕДАЧА: '+bombName(prev)+' → '+bombName(target));
}
function bombTick(){
 const b=bombState;if(!b||b.ended)return;
 const alive=cars.filter(c=>c.alive);
 if(b.variant==='last'&&alive.length<=1){finishBomb(alive[0]);return;}
 if(!b.holder){if(clock+.00001>=b.waitUntil)bombAssign();return;}
 if(b.blocked&&Math.hypot(b.blocked.x-b.holder.x,b.blocked.y-b.holder.y)>(b.blocked.spec.length+b.holder.spec.length)*.55+12)b.blocked=null;
 if(clock+.00001<b.deadline)return;
 const c=b.holder;b.eliminated.push(c.id);c.hp=0;c.alive=false;c.boosting=false;c.panels={hood:6,rear:3,left:4,right:4};noteElimination(c);
 if(c===player){clearInput();document.body.classList.add('spectating');$('spectateBanner').hidden=false;}
 spark(c.x,c.y,75,'#ff995d',330);for(let i=0;i<20;i++)smoke(c.x+(Math.random()-.5)*55,c.y+(Math.random()-.5)*50);
 b.holder=null;b.blocked=null;
 if(b.variant==='timer'){finishBomb();return;}
 if(cars.filter(v=>v.alive).length<=1){finishBomb(cars.find(v=>v.alive));return;}
 b.waitUntil=clock+2;notify(c===player?'ТЫ ВЫБЫЛ · НАБЛЮДЕНИЕ':'СОПЕРНИК ВЫБЫЛ');
}
function finishBomb(winner){
 const b=bombState;if(!b||b.ended)return;b.ended=true;
 const survived=player.alive;openMenu('results');$('eyebrow').textContent='БОМБА · '+(b.variant==='timer'?'ТАЙМЕР':'КТО ПОСЛЕДНИЙ?');
 $('heading').textContent=survived?'ПОБЕДА':'ПОТРАЧЕНО';
 $('descr').textContent=b.variant==='timer'?(survived?'Ты избавился от бомбы. ':'На тебе была бомба в момент окончания таймера. ')+cars.filter(c=>c.alive).length+' из '+cars.length+' выжили.':winner===player?'Ты остался последним!':'Последний выживший: '+(winner?.spec.model||'никто');
 $('note').textContent='Передач всего: '+b.transfers+' · твоих: '+(player.bombPasses||0);$('play').textContent='РЕСТАРТ';
}
function bombAI(c,dt){
 const b=bombState,iq=botIQ(),agg=botAgg(),speed=Math.hypot(c.vx,c.vy);
 if(!b?.holder){const ang=TAU*c.id/cars.length+clock*.20;return botSteer(c,W/2+Math.cos(ang)*W*.29,H/2+Math.sin(ang)*H*.29,dt,{speed:170,avoidCars:true});}
 if(b.holder===c){
  c.bombStuck=Math.hypot(c.vx,c.vy)<18?(c.bombStuck||0)+dt:0; if(c.bombStuck>.65){const br=brain(c);br.stuck=0;br.reverse=0;c.bombRecover=clock+1.25;c.bombStuck=0;const fx=Math.cos(c.a),fy=Math.sin(c.a);c.bombReverse=(c.x<M+100&&fx<0||c.x>W-M-100&&fx>0||c.y<M+100&&fy<0||c.y>H-M-100&&fy>0||obstacles.some(o=>Math.hypot(o.x-c.x-fx*45,o.y-c.y-fy*45)<o.r+45));}if(clock<(c.bombRecover||0)){const reverse=c.bombReverse&&clock<c.bombRecover-.55;return {gas:reverse?0:1,brake:reverse?1:0,steer:c.id%2?1:-1,boost:!reverse};}
  const candidates=cars.filter(t=>t!==c&&t.alive&&t!==b.blocked);
  if(!candidates.length){const a=c.a+.6;return botSteer(c,clamp(c.x+Math.cos(a)*230,M+80,W-M-80),clamp(c.y+Math.sin(a)*230,M+80,H-M-80),dt,{speed:260});}
  const score=t=>Math.hypot(t.x-c.x,t.y-c.y)+Math.abs(angleDiff(Math.atan2(t.y-c.y,t.x-c.x),c.a))*65;
  const t=candidates.sort((a,z)=>score(a)-score(z))[0],d=Math.hypot(t.x-c.x,t.y-c.y),lead=clamp(d/(speed+160),.10,.72)*iq;
  const x=clamp(t.x+t.vx*lead,M+35,W-M-35),y=clamp(t.y+t.vy*lead,M+35,H-M-35),out=botSteer(c,x,y,dt,{speed:c.spec.speed*1.45,boost:true});
  if(Math.hypot(c.vx,c.vy)<30&&Math.abs(angleDiff(Math.atan2(y-c.y,x-c.x),c.a))<1.4){out.gas=1;out.brake=0;}if(d<190&&Math.abs(angleDiff(Math.atan2(y-c.y,x-c.x),c.a))<.55){out.gas=1;out.brake=0;}
  return out;
 }
 // Escape by selecting a clear, far waypoint, favoring the current heading
 // instead of reversing blindly into the pursuer or getting pinned at a wall.
 const pursuer=b.holder;let best=null;
 for(let i=0;i<12;i++){let a=TAU*i/12,x=clamp(c.x+Math.cos(a)*370,M+95,W-M-95),y=clamp(c.y+Math.sin(a)*370,M+95,H-M-95);let d=Math.hypot(x-pursuer.x-pursuer.vx*.55,y-pursuer.y-pursuer.vy*.55),score=d-Math.abs(angleDiff(a,c.a))*100*iq-Math.max(0,240-Math.hypot(x-c.x,y-c.y))*1.3;
  for(const o of obstacles)if(Math.hypot(o.x-x,o.y-y)<o.r+100)score-=190;
  if(!best||score>best.score)best={x,y,score};}
 return botSteer(c,best.x,best.y,dt,{speed:c.spec.speed*(1.1+agg*.25),avoidCars:true,boost:true});
}
function bombHUD(){
 const b=bombState,el=$('sportNotice');el.hidden=!b||!['playing','wreck'].includes(state);
 if(!b)return;
 const remaining=b.holder?b.deadline-clock:b.waitUntil-clock;
 el.textContent=b.holder?(b.holder===player?'БОМБА У ТЕБЯ':'БОМБА · БОТ '+b.holder.id)+' · '+Math.max(0,remaining).toFixed(1)+' с':'БОМБА ЧЕРЕЗ '+Math.max(0,remaining).toFixed(1)+' с';
 el.classList.toggle('bomb-alert',b.holder===player&&remaining<5);
 if(!player.alive)el.textContent='НАБЛЮДЕНИЕ · '+el.textContent;
 if(b.event&&performance.now()<b.eventUntil){el.textContent+=' · '+b.event;}
}
function drawBomb(now){
 const b=bombState;if(matchMode!=='bomb'||!b?.holder||!b.holder.alive)return;
 const c=b.holder,remain=Math.max(0,b.deadline-clock),urgent=remain<3;
 ctx.save();ctx.translate(c.x,c.y);ctx.rotate(-view.rotation);
 ctx.shadowColor=urgent?'#ff342b':'#ffc654';ctx.shadowBlur=urgent?10:5;
 rect(-13,-12,26,24,5,'#2d2024','#ffb752',1.8);ctx.shadowBlur=0;
 rect(-10,-7,20,11,2,'#120f14','#52535a',.7);
 ctx.fillStyle=urgent&&Math.sin(now*.018)<0?'#ff4d45':'#ffe88b';ctx.font='900 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(Math.ceil(remain)),0,-1);
 ctx.fillStyle='#ff6948';ctx.fillRect(-8,7,16*clamp(remain/(b.variant==='timer'?Number(settings.bombSeconds)||60:10),0,1),2);
 ctx.restore();
}
