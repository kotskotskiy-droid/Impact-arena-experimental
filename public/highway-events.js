'use strict';
// Each completed game minute and each kilometre gets one independent roll.
function highwayEventsTick(h,dt){
 h.nextEmergencyMinute??=1; h.nextBlockKm??=1;h.roadblocks??=[];
 while(h.seconds>=h.nextEmergencyMinute*60){h.nextEmergencyMinute++;
  if(iaGameRand()<.10){const key=iaGameRand()<.5?'ambulance':'firetruck';for(let i=0;i<15;i++){const x=player.x+600+i*130,lane=i%5,t=makeCar(h.serial++,x,roadY(x,lane),Math.atan(roadSlope(x)),key);t.traffic=true;t.emergency=true;t.color=key==='firetruck'?'#b13a34':'#eceee6';t.lane=lane;t.cruise=235;t.vx=235;t.vy=235*roadSlope(x);if(highwaySpawnClear(t,h.traffic,h.cones)){h.traffic.push(t);break;}}}
 }
 while(h.start+h.nextBlockKm*ROAD_KM<h.maxX+2300){const n=h.nextBlockKm++,x=h.start+n*ROAD_KM;if(iaGameRand()>=.15)continue;
  const first=Math.floor(iaGameRand()*4),lanes=[first,first+1];h.roadblocks.push({x,lanes});
  for(const l of lanes){const t=makeCar(h.serial++,x,roadY(x,l),Math.atan(roadSlope(x))+.15*(l===first?1:-1),'caprice');t.traffic=true;t.police=true;t.roadblock=true;t.color='#e4e9ea';t.lane=l;t.cruise=0;t.vx=t.vy=0;h.traffic=h.traffic.filter(o=>!trafficLanes(o).has(l)||Math.abs(o.x-x)>240);h.traffic.push(t);for(let i=0;i<3;i++){const cx=x-95+i*25;h.cones.push({x:cx,y:roadY(cx,l)+(i%2?22:-22),lane:l,hit:false,block:true});}}
 }
 h.roadblocks=h.roadblocks.filter(b=>b.x>player.x-1800);
 const next=h.roadblocks.find(b=>b.x>player.x&&b.x-player.x<750);if(next&&!next.warned){next.warned=true;notify('ВПЕРЕДИ ПОЛИЦЕЙСКИЙ БЛОК');}
}
function drawHighwayEmergency(g,t){
 if(!t.emergency&&!t.roadblock)return;
 if(iaCarPack==="new"&&t.spec.shape==="ambulance")return;
 g.save();g.translate(t.x,t.y);g.rotate(t.a);const b=t.spec.width*.42,x=t.spec.length*.18,pulse=Math.floor(clock*8)%2===0;g.fillStyle='#26323b';g.fillRect(x-4,-b,8,b*2);for(const s of [-1,1]){g.fillStyle=(pulse===(s<0))?'#68c2ff':'#982d35';g.shadowColor=g.fillStyle;g.shadowBlur=8;g.fillRect(x-3,s<0?-b:2,6,b-2);}g.restore();
}
let sirenVoice=null;
function highwaySirenAudio(active){
 if(!audioCtx||!audioMaster)return;
 const list=active&&matchMode==='highway'&&highway?[highway.police?.car,highway.police2?.car,...highway.traffic.filter(t=>t.emergency||t.roadblock)].filter(c=>c?.alive):[];
 const strength=list.reduce((m,c)=>Math.max(m,Math.max(0,1-Math.hypot(c.x-player.x,c.y-player.y)/800)**1.6),0);
 if(!sirenVoice&&strength>.01){const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='triangle';gain.gain.value=0;osc.connect(gain).connect(audioMaster);osc.start();sirenVoice={osc,gain};}
 if(sirenVoice){smoothAudio(sirenVoice.gain.gain,strength*.19,.12);smoothAudio(sirenVoice.osc.frequency,740+510*(.5+.5*Math.sin(performance.now()*.006)),.035);}
}
