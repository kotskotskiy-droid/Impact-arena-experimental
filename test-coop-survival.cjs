const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const A=make('all',__dirname+'/public'),B=make('all',__dirname+'/public'),a=A.run,b=B.run,wire=[[],[]];
const profiles=[{model:'caprice',color:'#00ff00',score:100,nick:'A',suspension:.5},{model:'coupe',color:'#ff0000',score:180,nick:'B',suspension:.5}];
for(const [slot,x] of [A,B].entries()){x.ctx.TextEncoder=TextEncoder;x.ctx.deliver=m=>wire[1-slot].push(JSON.parse(JSON.stringify(m)));x.run(`settings.soundEnabled=false;settings.botLearning=false;settings.vehicle='caprice';coop={slot:${slot},code:'TEST12',tx:0,rx:0,skipped:0,staleAi:0,aiCommands:new Map(),windows:[],conn:{open:true,send(m){deliver(m)}}};coopStart(coop,${JSON.stringify({kind:'survival',profiles,authority:0,ai:0,mode:'host',bots:4})});`);}
function flush(){for(let i=0;i<12;i++){for(const [slot,x] of [A,B].entries()){for(const m of wire[slot].splice(0)){x.ctx.msg=m;x.run('coopReceive(coop,msg)');}}}}
function mapSync(){for(let i=0;i<30;i++){a('coopSurvNetwork(coop,coopNow())');flush();if(a('!coop.loading')&&b('!coop.loading'))return;}throw Error(a('JSON.stringify(coop.events)')+' '+b('JSON.stringify(coop.events)'));}
mapSync();assert.equal(a('customRun.id'),b('customRun.id'));assert.equal(a('JSON.stringify(customRun.map.cells)'),b('JSON.stringify(customRun.map.cells)'));assert.equal(a('JSON.stringify(customRun.map.objects)'),b('JSON.stringify(customRun.map.objects)'));
assert.equal(a('cars.length'),6);assert.equal(b('cars.length'),6);assert.equal(b('player.id'),1000);assert.ok(a('Math.hypot(cars[0].x-cars.at(-1).x,cars[0].y-cars.at(-1).y)>100'));assert.ok(a('!svHostile(player,cars.at(-1))'));
a('input.gas=true;let initA=player.x');b('input.gas=true;let initB=player.x');for(let i=1;i<=90;i++){A.ctx.testNow=B.ctx.testNow=1000+i*1000/60;if(i%3===0){b('coopSurvNetwork(coop,coopNow())');flush();}a('coopSurvTick(coop,1/60)');if(i%6===0){a('coopSurvNetwork(coop,coopNow())');flush();}b('coopSurvTick(coop,1/60)');}
assert.ok(a('Math.abs(player.x-initA)>3'));assert.ok(b('Math.abs(player.x-initB)>3'));assert.ok(a('coop.accounts.every((v,i)=>v.fuel<survCapacity(csvHumans()[i]))'));
a('coopOldRender(2500)');b('coopOldRender(2500)');
// Both receive the same snowbank stage, and only the last attacker earns cash.
a('settings.survWeather="blizzard";customRun.weather="blizzard";sv79SnowTick(customRun,0);customRun.sv79Snow.stage=2;sv79SnowRebuild(customRun,customRun.sv79Snow);csvState(coop)');flush();
assert.equal(b('svWeather()'),'blizzard');assert.equal(b('customRun.sv79Snow.stage'),2);assert.ok(b('customRun.sv79Snow.grid instanceof Map'));b('coopOldRender(2500)');
a('settings.survWeather="clear";sv79SnowTick(customRun,0);let target=cars.find(c=>c.faction==="law");target.cash=17;target.alive=false;target.hp=0;target.lastHit=1000;csvRewards(coop);csvRewards(coop)');
assert.equal(a('coop.accounts[1].money'),17);assert.equal(a('coop.accounts[0].money'),0);
// Host validates one shared item. Two players cannot duplicate it.
a('let h=csvHumans();h[1].x=h[0].x+20;h[1].y=h[0].y;survLoot.push({csvId:99,x:h[0].x+8,y:h[0].y,items:[survItem("repairkit")],cash:0})');
assert.ok(a('csvAct(coop,0,{kind:"loot",id:99,index:0})'),a('JSON.stringify({cargo:h[0].cargo,loot:survLoot.at(-1),block:survLineBlocked(h[0].x,h[0].y,h[0].x+8,h[0].y)})'));assert.ok(!a('csvAct(coop,1,{kind:"loot",id:99,index:0})'));
a('let portal=customRun.map.objects.find(o=>o.type==="tunnel"&&!o.v34Locked&&o.target);customRun.cool=0;h[0].x=portal.x;h[0].y=portal.y;h[1].x=portal.x+200;h[1].y=portal.y;csvTunnelTick(coop)');
assert.ok(a('coop.accounts[0].waiting&&!coop.loading'));a('h[0].x+=200;csvTunnelTick(coop)');assert.equal(a('coop.accounts[0].waiting'),null);
a('h[0].x=portal.x;h[0].y=portal.y;h[1].x=portal.x;h[1].y=portal.y;csvTunnelTick(coop)');assert.ok(a('coop.loading'));
mapSync();assert.equal(a('coop.epoch'),2);assert.equal(b('coop.epoch'),2);assert.equal(a('customRun.id'),b('customRun.id'));assert.ok(a('customRun.map.objects.some(o=>o.type==="tunnel"&&o.v34Locked)'));assert.ok(a('Object.keys(customRun.maps).length===0'));
a('coopOldRender(2600)');b('coopOldRender(2600)');
a('let c0=csvHumans()[0],c1=csvHumans()[1];c1.alive=false;c1.hp=0;coop.accounts[1].deadEpoch=1;let garage=customRun.map.objects.find(o=>o.role==="garage");if(!garage){garage={x:c0.x,y:c0.y,role:"garage",type:"building",rot:0};customRun.map.objects.push(garage);}csvParkRevives(coop);let reserve=cars.find(v=>v.coopReviveFor===1);c0.x=reserve.x;c0.y=reserve.y');
assert.ok(a('csvCanRevive(coop,1)'));assert.ok(a('csvAct(coop,1,{kind:"revive"})'));assert.ok(a('csvHumans()[1].alive&&coop.accounts[1].revives===1'));assert.ok(!a('csvAct(coop,1,{kind:"revive"})'));
a('goMainMenu()');b('goMainMenu()');assert.ok(a('!coopActive()&&!customRun'));assert.ok(b('!coopActive()&&!customRun'));
console.log('PASS survival host map + client checksum, 4 factions, both players drive, fuel, render, atomic loot, reversible tunnel wait, next map + locked entry, one revive, cleanup');
