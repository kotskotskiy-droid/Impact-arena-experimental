'use strict';
// Contextual action selection: learn a reward for each tactic in each situation.
// Only small aggregate numbers are persisted on the current device, never raw input.
const BOT_ACTIONS=['ram','flank','intercept','evade','repair'];
let botLearning={};try{botLearning=JSON.parse(localStorage.getItem('impact-bot-learning-v2')||'{}')||{};}catch{}
let botSaveAt=0;
function botIQ(){return Math.max(0,Math.min(1,(settings.botIQ??65)/100||0));}
function botAgg(){return Math.max(0,Math.min(1,(settings.botAggression??65)/100||0));}
function brain(c){return c.ai.brain||=( {action:null,until:0,started:0,damage:0,hp:100,dist:0,context:'',reverse:0,stuck:0,lastX:c.x,lastY:c.y,side:c.id%2?1:-1,lead:.5,attempts:0} );}
function botBucket(context,action){const k=context+':'+action;return botLearning[k]||=( {n:0,value:0} );}
function learnBot(c,b,dist){if(!b.action)return;const damage=(c.stats?.damage||0)-b.damage,hpLost=b.hp-c.hp,approach=clamp((b.dist-dist)/300,-1,1);const reward=clamp(damage*.105-hpLost*.075+approach*.10+(c.hp>b.hp?.7:0)-(damage<.2&&['ram','flank','intercept'].includes(b.action)?.36:0),-3,3);if(!settings.botLearning)return;const rec=botBucket(b.context,b.action);rec.n=Math.min(rec.n+1,10000);rec.value+= (reward-rec.value)*Math.max(.045,1/rec.n);if(clock>botSaveAt+8){botSaveAt=clock;try{localStorage.setItem('impact-bot-learning-v2',JSON.stringify(botLearning));}catch{}}}
function pickBattlePlan(c){
 const b=brain(c),iq=botIQ(),agg=botAgg(),speed=Math.hypot(c.vx,c.vy);
 let t=null,bestScore=Infinity;
 const hasHit=clock-c.lastHitAt<5;
 for(let i=0;i<cars.length;i++){
  const v=cars[i];if(v===c||!v.alive)continue;
  const dx=v.x-c.x,dy=v.y-c.y,d=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);
  const err=Math.abs(angleDiff(ang,c.a)),rel=angleDiff(Math.atan2(c.y-v.y,c.x-v.x),v.a),side=1-Math.abs(Math.cos(rel));
  const score=d+err*85*iq+(v.hp*.7-side*115)*iq-(hasHit&&v.id===c.lastHit?70*agg:0);
  if(t===null||score<bestScore){bestScore=score;t=v;}
 }
 if(!t)return null;
 if(b.action&&clock<b.until){let old=cars.find(v=>v.id===b.target&&v.alive);if(old)t=old;else b.until=0;}
 let d=Math.hypot(t.x-c.x,t.y-c.y);
 if(clock>=b.until||!b.action){learnBot(c,b,d);
 let repair=undefined,repairD=Infinity;
 for(let i=0;i<pickups.length;i++){const p=pickups[i];if(p.kind!=='repair')continue;const d=Math.hypot(p.x-c.x,p.y-c.y);if(repair===undefined||d<repairD){repairD=d;repair=p;}}
 const near=repair!==undefined&&repairD<550;
 const danger=c.hp<42,context=(danger?'low':c.hp<70?'mid':'high')+':'+(d<180?'close':'far')+':'+(c.spec.mass>1.3?'heavy':'light');
 const scores={ram:.4+agg*.8+(c.spec.mass>1.2?.24:0),flank:.25+iq*.9+(t.hp<55?.22:0),intercept:.28+iq*.8+(Math.hypot(t.vx,t.vy)>100?.35:0),evade:(danger?.9:.12)+(1-agg)*.7,repair:near&&c.hp<77?1.15+(100-c.hp)/65:-5};
 let bestAct=BOT_ACTIONS[0],bestS=-Infinity;
 for(let i=0;i<BOT_ACTIONS.length;i++){const a=BOT_ACTIONS[i],bk=settings.botLearning?botBucket(context,a):null,s=scores[a]+(bk?bk.value*iq*.85:0)+iaGameRand()*(.85-iq*.6)+(bk?.10/Math.sqrt(1+bk.n):0);if(i===0||s>bestS){bestS=s;bestAct=a;}}
 b.action=bestAct;
 b.context=context;b.target=t.id;b.until=clock+2.4+iq*1.7+iaGameRand()*.7;b.started=clock;b.damage=c.stats?.damage||0;b.hp=c.hp;b.dist=d;b.attempts++;b.side=(iaGameRand()<.5?-1:1);b.phase=b.action==='flank'?'approach':'commit';b.repair=repair;
 }
 return {target:t,b,d};
}
function botSteer(c,tx,ty,dt,options={}){if(typeof v33NavSteer==="function"&&typeof customRun!=="undefined"&&customRun?.survival&&!c.bossTank&&!c.sv32Bigfoot&&!c.sv32Chupa)return v33NavSteer(c,tx,ty,dt,options);
 const b=brain(c),iq=botIQ(),agg=botAgg(),speed=Math.hypot(c.vx,c.vy),dist=Math.hypot(tx-c.x,ty-c.y),fx=Math.cos(c.a),fy=Math.sin(c.a);
 let desired=Math.atan2(ty-c.y,tx-c.x),avoid=0,nearest=Infinity;
 // Predict obstacle and wall intersections and steer around, rather than ramming scenery.
 const obsRange=100+speed*(.20+iq*.45),carPad=c.spec.width*.65,avoidMul=1.2+iq;
 for(let i=0;i<obstacles.length;i++){const o=obstacles[i],dx=o.x-c.x,dy=o.y-c.y,along=dx*fx+dy*fy;if(along<=0)continue;const radius=o.r+carPad+14,lim=obsRange+radius;if(along>=lim)continue;const lat=-dx*fy+dy*fx;if(Math.abs(lat)<radius){const weight=(1-along/lim)*clamp((radius-Math.abs(lat))/radius,0,1);if(along<nearest){nearest=along;avoid=-(Math.sign(lat)||b.side)*weight*avoidMul;}}}
 if(!options.track){let edge=80+speed*.27;if(c.x<edge&&fx<-.15||c.x>W-edge&&fx>.15||c.y<edge&&fy<-.15||c.y>H-edge&&fy>.15){desired=Math.atan2(H/2-c.y,W/2-c.x);if(speed<30&&b.reverse<=0)b.reverse=.65;}}
 desired+=avoid;
 // Other cars are obstacles in a race; in football avoid teammates, not opponents.
 if(options.avoidCars){const maxC=105+speed*.18,carAvoid=.25+iq*.48;for(let i=0;i<cars.length;i++){const t=cars[i];if(t===c||!t.alive||(options.teamOnly&&t.team!==c.team))continue;const dx=t.x-c.x,dy=t.y-c.y,along=dx*fx+dy*fy;if(along<=10||along>=maxC)continue;const lat=-dx*fy+dy*fx;if(Math.abs(lat)<(t.spec.width+c.spec.width)*.6){desired-=(Math.sign(lat)||b.side)*carAvoid*(1-along/maxC);}}}
 b.lastX=c.x;b.lastY=c.y;
 if(speed<19&&dist>50)b.stuck+=dt;else b.stuck=Math.max(0,b.stuck-dt*2);
 if(b.stuck>1.25+(1-iq)*.9){b.reverse=.70+iaGameRand()*.4;b.stuck=0;b.side*=-1;}
 const err=angleDiff(desired,c.a);if(b.reverse>0){b.reverse-=dt;return {steer:clamp(-err*1.5||b.side,-1,1),gas:0,brake:speed>35?.55:.8,boost:false};}
 // Look ahead and use a stable steering controller with speed-aware braking.
 const steer=clamp(err*(1.5+iq*.9)-c.yawRate*(.18+iq*.11),-1,1),corner=Math.abs(err);
 const targetSpeed=options.speed??(c.spec.speed*(.64+agg*.27));
 const safeSpeed=targetSpeed*(1-clamp(corner/2.5,0,.66))*(nearest<70?.58:1);
 let gas=clamp((safeSpeed-speed)/65+.63,.10,1),brake=speed>safeSpeed+50?clamp((speed-safeSpeed-25)/170,0,.5):0;
 if(corner>2.25&&speed<55)gas=.55;
 if(options.stop){const target=clamp((dist-25)*1.9,0,safeSpeed);gas=dist<30?0:clamp((target-speed)/65+.50,0,1);brake=speed>target+12?clamp((speed-target)/105,0,.65):0;if(dist<30&&speed<10){gas=0;brake=0;}}
 return {steer,gas,brake,boost:!!options.boost&&agg>.35&&corner<.22&&dist>150&&speed>85&&c.boost>20,handbrake:0};
}
function tacticalBattleAI(c,dt){
 if(rallyActive){let target=c.ai;return botSteer(c,target.rallyX,target.rallyY,dt,{speed:190,stop:true});}
 const plan=pickBattlePlan(c);if(!plan)return {gas:0};const {target:t,b,d}=plan,iq=botIQ(),agg=botAgg(),speed=Math.hypot(c.vx,c.vy);
 const impact=(c.stats?.damage||0)-b.damage;
 if(impact>1&&['ram','flank','intercept'].includes(b.action)){
  if(b.phase!=='recover'){b.phase='recover';b.recoverUntil=clock+.85+iq*.55;b.until=Math.max(b.until,b.recoverUntil);}
  if(clock>=b.recoverUntil){b.until=0;}else{
   // Clear the collision, deliberately create a new run-up instead of grinding.
   const dir=Math.atan2(c.y-t.y,c.x-t.x)+b.side*.55;
   return botSteer(c,clamp(c.x+Math.cos(dir)*210,M+80,W-M-80),clamp(c.y+Math.sin(dir)*210,M+80,H-M-80),dt,{speed:190+agg*55});
  }
 }
 let lead=clamp(d/Math.max(90,speed+75),.14,1.05)*iq,tx=t.x+t.vx*lead,ty=t.y+t.vy*lead,options={boost:b.action==='ram'||b.action==='intercept',speed:c.spec.speed*(.75+agg*.25)};
 if(b.action==='flank'){
   // Stage on the less protected side, then explicitly commit to the opponent.
   const side=b.side,fx=Math.cos(t.a),fy=Math.sin(t.a),sideX=tx-fy*side*98,sideY=ty+fx*side*98;
   const seenFrom=angleDiff(Math.atan2(c.y-t.y,c.x-t.x),t.a),lateral=Math.abs(Math.sin(seenFrom));
   if(b.phase==='approach'&&(Math.hypot(c.x-sideX,c.y-sideY)<73||d<155&&lateral>.62||clock-b.started>1.7))b.phase='commit';
   if(b.phase==='approach'){tx=sideX;ty=sideY;options.speed=205;}else{const err=angleDiff(Math.atan2(ty-c.y,tx-c.x),c.a);options.boost=Math.abs(err)<.4;}
 }
 if(b.action==='intercept'){const tv=Math.hypot(t.vx,t.vy),lead2=tv>40?clamp(d/(speed+tv*.5+60),.15,1.2)*iq:.12;tx=t.x+t.vx*lead2;ty=t.y+t.vy*lead2;}
 if(b.action==='evade'){let dx=c.x-t.x,dy=c.y-t.y,l=Math.hypot(dx,dy)||1;tx=clamp(c.x+dx/l*260,M+100,W-M-100);ty=clamp(c.y+dy/l*260,M+100,H-M-100);options.speed=220+agg*50;}
 if(b.action==='repair'&&b.repair&&pickups.includes(b.repair)){tx=b.repair.x;ty=b.repair.y;options.speed=220;}else if(b.action==='repair'){b.until=0;}
 // Don't stop accelerating as a planned ram gets close; steering still uses curvature limits.
 const ctrl=botSteer(c,clamp(tx,M+45,W-M-45),clamp(ty,M+45,H-M-45),dt,options);
 const err=Math.abs(angleDiff(Math.atan2(ty-c.y,tx-c.x),c.a));if(['ram','flank','intercept'].includes(b.action)&&err<.45&&d<200&&b.phase!=='approach'){ctrl.gas=1;ctrl.brake=0;ctrl.boost=agg>.48&&c.boost>18&&d>65;}
 return ctrl;
}
function trackTangent(idx){const n=trackNodes.length,p=trackNodes[(idx-3+n)%n],q=trackNodes[(idx+3)%n];return Math.atan2(q.y-p.y,q.x-p.x);}
// Track-specific recovery, including a physical reverse/three-point turn.
// Unlike the arena AI, this keeps the bot on its own lap at figure-eight crossings.
function trackClearance(c,heading){
 const dx=Math.cos(heading),dy=Math.sin(heading),margin=M+c.spec.width*.58+9;
 let x=dx>.01?(W-margin-c.x)/dx:dx<-.01?(margin-c.x)/dx:Infinity;
 let y=dy>.01?(H-margin-c.y)/dy:dy<-.01?(margin-c.y)/dy:Infinity;
 return Math.max(0,Math.min(x,y));
}
function trackRecoveryControl(c,dt){
 const b=brain(c),speed=Math.hypot(c.vx,c.vy),idx=c.trackIndex??0,n=trackNodes.length,near=trackNodes[idx],next=trackNodes[(idx+7)%n];
 const off=Math.hypot(c.x-near.x,c.y-near.y),forward=trackClearance(c,c.a),rear=trackClearance(c,c.a+Math.PI),outward=forward<Math.max(65,speed*.55);
 const goalX=clamp(next.x,M+90,W-M-90),goalY=clamp(next.y,M+90,H-M-90),err=angleDiff(Math.atan2(goalY-c.y,goalX-c.x),c.a);
 const wrong=Math.abs(err)>1.85,wallTouch=clock-(c.wallAt??-100)<.6;
 const r=b.trackRescue||=( {slow:0,time:0,reverse:0,attempts:0,refX:c.x,refY:c.y,refAt:clock,stuckFor:0} );
 // Monitor real movement over a whole second, not just wheel RPM.
 if(clock-r.refAt>=.8){const moved=Math.hypot(c.x-r.refX,c.y-r.refY);r.stuckFor=moved<19?r.stuckFor+(clock-r.refAt):0;r.refAt=clock;r.refX=c.x;r.refY=c.y;}
 r.slow=speed<25&&(outward||off>trackWidth*.74||wrong||wallTouch)?r.slow+dt:Math.max(0,r.slow-dt*2);
 const needs=outward||off>trackWidth*.82||wrong&&speed<75||r.slow>.48||r.stuckFor>1.3;
 if(!c.trackRecovering&&!needs)return null;
 if(!c.trackRecovering){c.trackRecovering=true;r.time=0;r.attempts=0;r.reverse=0;b.reverse=0;}
 r.time+=dt;
 if(r.reverse>0){r.reverse-=dt;const turn=clamp(-err*1.3,-1,1)||b.side;return {gas:0,brake:.97,steer:turn,handbrake:0};}
 // Resume the racing controller once the course and body agree.
 if(off<trackWidth*.53&&!outward&&Math.abs(err)<.65&&speed>48){c.trackRecovering=false;r.time=r.slow=r.stuckFor=0;return null;}
 if((forward<70||wallTouch&&outward||r.stuckFor>1.3||r.slow>.8&&wrong)&&rear>80&&speed<65){
   r.reverse=1.15;r.attempts++;r.slow=r.stuckFor=0;return {gas:0,brake:1,steer:clamp(-err*1.3,-1,1)||b.side,handbrake:0};
 }
 // Emergency return to the last known track sector only if repeated physical
 // attempts failed for over seven seconds. No lap or score is awarded.
 if(r.time>7.5&&r.stuckFor>.8){
   const p=trackNodes[idx],a=trackTangent(idx),lane=[0,-trackWidth*.23,trackWidth*.23].map(s=>({x:p.x-Math.sin(a)*s,y:p.y+Math.cos(a)*s})).sort((u,v)=>Math.min(...cars.filter(t=>t!==c&&t.alive).map(t=>Math.hypot(t.x-v.x,t.y-v.y)))-Math.min(...cars.filter(t=>t!==c&&t.alive).map(t=>Math.hypot(t.x-u.x,t.y-u.y))))[0];c.x=lane.x;c.y=lane.y;c.a=a;c.vx=c.vy=c.yawRate=c.powerSlide=c.driftCarry=0;c.steerAngle=0;c.trackRecovering=false;c.trackRescues=(c.trackRescues||0)+1;r.time=r.slow=r.stuckFor=0;return {gas:.4,steer:0};
 }
 const limit=wrong?65:outward?75:off>trackWidth?125:170;
 return {gas:speed<limit?clamp(.34+(limit-speed)/150,.34,.82):0,brake:speed>limit+25?clamp((speed-limit)/130,0,.78):0,steer:clamp(err*2.25-c.yawRate*.13,-1,1),handbrake:0};
}
function driftBattleAI(c,dt,policy){
 const n=trackNodes.length,idx=c.trackIndex??0,speed=Math.hypot(c.vx,c.vy),iq=botIQ(),agg=botAgg(),b=brain(c);
 const recovery=trackRecoveryControl(c,dt);if(recovery)return recovery;
 const tangent=trackTangent(idx),ahead=Math.round(7+speed*.033),future=trackTangent((idx+ahead)%n),curve=angleDiff(future,tangent);
 const k=trackNodes[(idx+ahead)%n],lane=(c.id%3-1)*trackWidth*.12;
 let tx=k.x-Math.sin(future)*lane,ty=k.y+Math.cos(future)*lane;
 const center=trackNodes[idx],off=Math.hypot(c.x-center.x,c.y-center.y),course=speed>18?Math.atan2(c.vy,c.vx):c.a;
 // A drift match is still a car battle: target enemies alongside or just ahead,
 // not a collision-free racing line. Never leave the track just to ram someone.
 const rival=cars.filter(t=>t!==c&&t.alive&&Math.hypot(t.x-c.x,t.y-c.y)<190+agg*70).map(t=>({t,d:Math.hypot(t.x-c.x,t.y-c.y),along:(t.x-c.x)*Math.cos(tangent)+(t.y-c.y)*Math.sin(tangent)})).filter(q=>q.along>-20&&q.along<205).sort((a,z)=>a.d-z.d)[0];
 const attack=!!rival&&agg>.25&&c.hp>24&&off<trackWidth*.53&&speed>58&&trackClearance(c,c.a)>speed*.72;
 if(attack){const lead=clamp(rival.d/(speed+90),.13,.47);tx=lerp(tx,rival.t.x+rival.t.vx*lead,.78*agg+.15);ty=lerp(ty,rival.t.y+rival.t.vy*lead,.78*agg+.15);b.driftAction='attack';}
 else b.driftAction='drift';
 const desiredCourse=Math.atan2(ty-c.y,tx-c.x),courseError=angleDiff(desiredCourse,course);
 // Start a slide ahead of the bend. At max lock this becomes a real
 // power/handbrake drift, not a circle with fake drift points.
 const turnSign=Math.sign(Math.abs(curve)>.055?curve:courseError)||b.side;
 const corner=Math.abs(curve)>.065||Math.abs(courseError)>.14;
 if((corner||attack)&&speed>65&&off<trackWidth*.69&&Math.abs(courseError)<1.15&&trackClearance(c,course)>speed*.68){
  const demand=turnSign*clamp(.25+Math.abs(curve)*.27+agg*.07,.27,.47);
  const steering=clamp(angleDiff(desiredCourse+(Math.abs(c.slip)<.10?turnSign*.20:0),c.a)*2.2-c.yawRate*.045,-1,1);
  const initiate=Math.abs(c.slip||0)<.12&&speed>85&&Math.abs(curve)>.13;
  return {steer:steering,gas:1,brake:0,handbrake:initiate?.37:0,driftIntent:demand,boost:attack&&agg>.70&&rival.d<130&&Math.abs(courseError)<.25};
 }
 // Recover if pushed wide or spun, accelerate again before the next drift.
 const ctl=botSteer(c,tx,ty,dt,{track:true,avoidCars:false,speed:clamp(c.spec.speed*1.16*policy,160,355),boost:off<trackWidth*.7&&Math.abs(courseError)<.25&&speed<100});
 if(off>trackWidth*.7||Math.abs(courseError)>1.4){ctl.gas=Math.min(ctl.gas,.65);ctl.brake=Math.max(ctl.brake,speed>145?.25:0);}
 b.driftAction='recover';return ctl;
}
function adaptiveSportPolicy(c){
 const b=brain(c),mode=matchMode,iq=botIQ(),agg=botAgg(),metrics={hp:c.hp,damage:c.stats?.damage||0,progress:c.progress||0,points:c.driftPoints||0,team:teamScore[c.team]||0,dist:sportBall?Math.hypot(c.x-sportBall.x,c.y-sportBall.y):0,ballX:sportBall?.x||0},context=mode+':'+(mode==='football'?(Math.abs(sportBall.x-W/2)>W*.22?'outside':'center'):(Math.abs(c.slip||0)>.27?'slide':'stable'));
 let s=b.sport;if(!s||clock>=s.until){
  if(s&&settings.botLearning){let reward=mode==='football'?(metrics.team-s.metrics.team)*2+clamp((s.metrics.dist-metrics.dist)/240,-.6,.6)+(c.team?-1:1)*clamp((metrics.ballX-s.metrics.ballX)/500,-.6,.6):mode==='drift'?(metrics.points-s.metrics.points)/65+(metrics.damage-s.metrics.damage)*.045+clamp((metrics.progress-s.metrics.progress)/18,-1,1)*.4:clamp((metrics.progress-s.metrics.progress)/12,-1,2);reward-=Math.max(0,s.metrics.hp-metrics.hp)*.04;let rec=botBucket(s.context,s.action);rec.n=Math.min(10000,rec.n+1);rec.value+=(clamp(reward,-3,3)-rec.value)*Math.max(.045,1/rec.n);if(clock>botSaveAt+8){botSaveAt=clock;try{localStorage.setItem('impact-bot-learning-v2',JSON.stringify(botLearning));}catch{}}}
  const priorities={balanced:.55,safe:.35+(1-agg)*.35,attack:.35+agg*.42},action=['balanced','safe','attack'].map(a=>({a,score:priorities[a]+(settings.botLearning?botBucket(context,a).value*.65*iq:0)+iaGameRand()*(.6-iq*.27)})).sort((a,z)=>z.score-a.score)[0].a;
  b.sport=s={action,context,metrics,until:clock+3+iaGameRand()*1.5};
 }
 return s.action==='attack'?1.12:s.action==='safe'?.82:1;
}
function tacticalSportAI(c,dt){
 const iq=botIQ(),agg=botAgg(),speed=Math.hypot(c.vx,c.vy),policy=adaptiveSportPolicy(c);
 if(matchMode==='football')return footballBot(c,dt,policy);
 if(matchMode==='drift')return driftBattleAI(c,dt,policy);
 const recovery=trackRecoveryControl(c,dt);if(recovery)return recovery;
 const n=trackNodes.length,idx=c.trackIndex??0,step=Math.round(6+speed*.038+iq*4),p=trackNodes[(idx+step)%n],q=trackNodes[(idx+step+4)%n],r=trackNodes[(idx+2)%n],curve=Math.abs(angleDiff(Math.atan2(q.y-p.y,q.x-p.x),Math.atan2(p.y-r.y,p.x-r.x))),safe=clamp(c.spec.speed*(1.34+iq*.26)-curve*240,105,c.spec.speed*1.63);
 const a=Math.atan2(q.y-p.y,q.x-p.x),lane=(c.id%3-1)*trackWidth*.23;
 const ctrl=botSteer(c,p.x-Math.sin(a)*lane,p.y+Math.cos(a)*lane,dt,{track:true,avoidCars:true,speed:safe*policy,boost:matchMode==='race'&&curve<.12});
 
 return ctrl;
}
