const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const A=make('all',__dirname+'/public'),B=make('all',__dirname+'/public'),a=A.run,b=B.run,wire=[[],[]];
const profiles=[{model:'caprice',color:'#00ff00',score:100,nick:'A',suspension:.5},{model:'coupe',color:'#ff0000',score:180,nick:'B',suspension:.5}];
for(const [slot,x] of [A,B].entries()){x.ctx.TextEncoder=TextEncoder;x.ctx.deliver=m=>wire[1-slot].push(JSON.parse(JSON.stringify(m)));x.run(`settings.soundEnabled=false;settings.botLearning=false;settings.vehicle='caprice';coop={slot:${slot},code:'TEST12',tx:0,rx:0,skipped:0,staleAi:0,aiCommands:new Map(),windows:[],conn:{open:true,send(m){deliver(m)}}};coopStart(coop,${JSON.stringify({kind:'survival',profiles,authority:0,ai:0,mode:'host',bots:4})});`);}
function flush(){for(let i=0;i<12;i++){for(const [slot,x] of [A,B].entries()){for(const m of wire[slot].splice(0)){x.ctx.msg=m;x.run('coopReceive(coop,msg)');}}}}
function mapSync(){for(let i=0;i<30;i++){a('coopSurvNetwork(coop,coopNow())');flush();if(a('!coop.loading')&&b('!coop.loading'))return;}throw Error(a('JSON.stringify(coop.events)')+' '+b('JSON.stringify(coop.events)'));}
mapSync();
assert.equal(a('csvHumans()[1].spawnShield'),3);
for(let i=1;i<=195;i++){A.ctx.testNow=B.ctx.testNow=1000+i*1000/60;a('coopSurvTick(coop,1/60)');if(i%2===0){a('coopSurvNetwork(coop,coopNow())');flush();}b('coopSurvTick(coop,1/60)');}
assert.equal(a('csvHumans()[1].spawnShield'),0,'guest protection must expire');
assert.equal(b('player.spawnShield'),0,'guest gets authoritative timer');
// Real capsule contacts, with an isolated road-like test strip.
a('let host=csvHumans()[0],guest=csvHumans()[1],bot=cars.find(c=>c.faction==="law");let obs=obstacles;obstacles=[];invalidateObstacleGrid();host.x=650;host.y=500;host.a=0;host.spawnShield=0;guest.x=500;guest.y=500;guest.a=0;guest.vx=0;guest.vy=0;guest.cool=0;bot.x=500;bot.y=500;bot.a=0;bot.vx=0;bot.vy=0;bot.cool=0;bot.spawnShield=0;guest.x=bot.x-(guest.spec.length+bot.spec.length)*.5+8;guest.vx=180;let beforeBot=bot.hp,beforeGuest=guest.hp;collide(guest,bot)');
assert.ok(a('guest.hp<beforeGuest&&bot.hp<beforeBot&&guest.vx<180'),'guest/bot solid contact and mutual damage');
a('host.x=650;host.y=500;guest.x=host.x-(host.spec.length+guest.spec.length)*.5+10;guest.y=500;guest.vx=160;host.vx=0;host.cool=guest.cool=0;let beforeX=guest.x;collide(guest,host)');
assert.ok(a('guest.x<beforeX&&guest.vx<160'),'both players physically collide');
// Fire a real swept bullet from an enemy, without crossing another vehicle.
a('host.x=900;host.y=800;guest.x=500;guest.y=500;guest.a=0;guest.vx=0;bot.x=375;bot.y=500;bot.a=0;for(const c of cars)if(c!==guest&&c!==bot&&c!==host){c.x=900;c.y=900;}guest.hp=100;guest.alive=true;bot.alive=true;bot.campPerson=0;bot.v33BlindUntil=0;bot.v33AmbushWaiting=false;bot.v33Ambush=false;bot.a=0;bot.equipment.left=survItem("rifle");customRun.hour=12;customRun.weather="clear";settings.survWeather="clear";clock+=.034;sv32LightCache.stamp=-1;let beforeShot=guest.hp;survShots=[];let targetForGuest=survTarget(bot,survGet(bot,"left"),"left");survTrace(bot,400,500,0,survDef(survItem("rifle")),"left");for(const p of survShots)sv719BulletTick(p,.2)');
assert.ok(a('targetForGuest?.v===guest'),'bot targets guest using guest viewpoint');
assert.ok(a('guest.hp<beforeShot'),'enemy projectile damages guest');
a('csvState(coop);clock+=.034;csvMotionSend(coop)');flush();B.ctx.testNow+=100;b('csvRenderMotion(coop)');assert.ok(Math.abs(a('guest.hp')-b('player.hp'))<.11,'host damage replicated');
for(const x of [A,B]){x.run('obstacles=[];invalidateObstacleGrid();customRun.hour=0;customRun.weather="clear";settings.survWeather="clear";coop.netWeather="clear";customRun.sv32Flares=[];customRun.sv711Dust=[];for(const c of cars){c.lightsOff=true;c.highBeam=false;c.x=1000;c.y=1000;}let me=player,mate=csvHumans()[1-coop.slot];me.x=500;me.y=500;mate.x=590;mate.y=500;me.a=mate.a=0;clock+=1;sv32LightCache.stamp=-1;updateCamera(1,true);');
 assert.equal(x.run('sv32LightAt(mate.x,mate.y,me)'),false,'no light on partner');
 assert.ok(x.run('svVisibleCars([]).includes(mate)'), 'partner visible without light');
 x.run('coopOldRender(5000)');assert.ok(x.run('!!iaMateLayer.transform'),'night mask receives partner body');
}
a('let movingGuest=csvHumans()[1];csvPlace(movingGuest,csvHumans()[0]);movingGuest.spawnShield=.02;coopSurvTick(coop,1/60);coopSurvTick(coop,1/60)');
assert.equal(a('movingGuest.spawnShield'),0,'new spawn protection expires too');
console.log('PASS guest shield expiry, solid player/bot and player/player contact, enemy bullet HP replicated, both partners visible with lights off, respawn shield expiry');
