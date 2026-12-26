'use strict';
const MATCH_MODES={annihilation:'ANNIHILATION',deathmatch:'DEATHMATCH'};
let matchMode='annihilation',matchDuration=120,hitBadges=[],matchReason='';
function freshStats(){return {damage:0,kills:0,deaths:0};}
function configureMatch(practice=false,online=false){
 matchMode=online?'online':practice?'practice':['deathmatch','football','race','drift','bomb','highway'].includes(settings.matchMode)?settings.matchMode:'annihilation';
 matchDuration=Math.max(15,Math.min(1800,Math.round(Number(settings.matchSeconds)||120)));
 matchReason='';hitBadges=[];$('resultTable').hidden=true;$('respawnBanner').hidden=true;document.body.classList.remove('respawning');
}
function isTimedMatch(){return matchMode==='annihilation'||matchMode==='deathmatch';}
function isDeathmatch(){return !onlineSession&&!testMode&&matchMode==='deathmatch';}
function formatMatchTime(s){const n=Math.max(0,Math.ceil(s));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function helmetEffectsAllowed(){return ['annihilation','deathmatch','race','online'].includes(matchMode)&&!testMode;}
function awardImpact(victim,attacker,lost,point){
 if(!attacker||attacker===victim||lost<=0)return;
 attacker.stats||=freshStats();attacker.stats.damage+=lost;
 if(attacker===player&&helmetEffectsAllowed()){
  const victimZone=impactZone(victim,point),attackZone=impactZone(attacker,point);
  const kind=victimZone==='rear'?'rear':victimZone==='side'?'side':attackZone==='front'?'headon':'front';
  hitBadges.push({kind,points:lost,age:0,serial:(attacker.hitSerial=(attacker.hitSerial||0)+1)});
  if(hitBadges.length>6)hitBadges.shift();
 }
}
function noteElimination(c){
 c.stats||=freshStats();c.stats.deaths++;if(matchMode==='custom'&&customRun?.survival)sv32Kill(c);
 if(c.lastHit>=0&&clock-c.lastHitAt<7){const killer=cars.find(a=>a.id===c.lastHit);if(killer&&killer!==c){killer.stats||=freshStats();killer.stats.kills++;if(killer===player){killCount=killer.stats.kills;notify('СОПЕРНИК ВЫБИТ!');}}}
 if(isDeathmatch()){c.respawnAt=clock+2;if(c===player){clearInput();document.body.classList.add('respawning');$('respawnBanner').hidden=false;}}
}
function respawnCars(dt){
 if(!isDeathmatch())return;
 for(let i=0;i<cars.length;i++){let c=cars[i];c.spawnShield=Math.max(0,(c.spawnShield||0)-dt);
  if(c.alive||!(c.respawnAt>0)||clock+.0001<c.respawnAt)continue;
  const p=c.spawn||{x:c.x,y:c.y,a:c.a},next=makeCar(c.id,p.x,p.y,p.a,c.spec.key);
  next.stats=c.stats;next.color=c.color;next.suspension=c.suspension;next.spawn={...p};next.spawnShield=1.1;next.hitSerial=c.hitSerial||0;next.ai.rallyX=c.ai.rallyX;next.ai.rallyY=c.ai.rallyY;
  cars[i]=next;if(c===player){player=next;clearInput();$('respawnBanner').hidden=true;document.body.classList.remove('respawning');updateCamera(1,true);notify('ВОЗРОЖДЕНИЕ');}
 }
 if(!player.alive){document.body.classList.add('respawning');$('respawnBanner').hidden=false;$('respawnTime').textContent=Math.max(0,(player.respawnAt-clock)).toFixed(1)+' с';}
}
function rankedCars(){
 let list=[...cars];
 if(matchMode==='annihilation')list.sort((a,b)=>Number(b.alive)-Number(a.alive)||(b.hp-a.hp)||((b.stats?.damage||0)-(a.stats?.damage||0))||a.id-b.id);
 else list.sort((a,b)=>(b.stats?.damage||0)-(a.stats?.damage||0)||(b.stats?.kills||0)-(a.stats?.kills||0)||(a.stats?.deaths||0)-(b.stats?.deaths||0)||a.id-b.id);
 return list;
}
function finishMatch(reason){
 matchReason=reason;const ranked=rankedCars(),winner=ranked[0],won=winner===player&&reason!=='eliminated';openMenu('results');
 $('heading').textContent=won?'ПОБЕДА':reason==='eliminated'||!player.alive&&matchMode==='annihilation'?'ПОТРАЧЕНО':'МАТЧ ОКОНЧЕН';
 $('eyebrow').textContent=MATCH_MODES[matchMode]||'ИТОГ БОЯ';
 $('descr').textContent=reason==='eliminated'?'Твоя машина уничтожена. Положение участников на момент завершения.':(winner===player?'Ты победил!':'Победитель: '+winner.spec.model+' · Бот '+winner.id)+(reason==='timeout'?' · Время вышло.':winner.alive?' · Последняя машина на ходу.':' · Все машины уничтожены.');
 if(matchMode==='deathmatch'&&reason==='timeout')$('descr').textContent=(winner===player?'Ты победил!':'Победитель: '+winner.spec.model+' · Бот '+winner.id)+' · '+Math.round(winner.stats?.damage||0)+' очков урона.';
 $('resultBody').replaceChildren();
 for(let i=0;i<ranked.length;i++){const c=ranked[i],tr=document.createElement('tr');if(c===player)tr.className='player-result';const stats=c.stats||freshStats(),cells=[String(i+1),(c===player?'Ты · ':'Бот '+c.id+' · ')+c.spec.model,String(Math.round(stats.damage)),String(stats.kills),String(stats.deaths),Math.ceil(c.hp)+'%'];for(let v of cells){const td=document.createElement('td');td.textContent=v;tr.appendChild(td);} $('resultBody').appendChild(tr);}
 $('resultTable').hidden=false;$('play').textContent='РЕСТАРТ';$('note').textContent='';
}
function updateMatchHUD(){
 const timed=isTimedMatch()&&!onlineSession&&!testMode;
 $('roundTimeStat').hidden=!timed;$('damageStat').hidden=!!onlineSession;
 $('damageScore').textContent=Math.round(player.stats?.damage||0);
 $('roundTime').textContent=formatMatchTime(matchDuration-clock);$('roundTime').classList.toggle('urgent',timed&&matchDuration-clock<=15);
 if(timed)$('countLabel').textContent=matchMode==='deathmatch'?'В бою':'В строю';
}
function tickHitBadges(dt){for(let b of hitBadges)b.age+=dt;hitBadges=hitBadges.filter(b=>b.age<4);}
