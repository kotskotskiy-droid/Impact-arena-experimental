const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const profiles=[{model:'caprice',color:'#00ff00',score:100,nick:'A',suspension:.5},{model:'coupe',color:'#ff0000',score:180,nick:'B',suspension:.5}];
for(const authority of [Number(process.argv[2]||0)]){
 const devices=[make('all',__dirname+'/public'),make('all',__dirname+'/public')];
 const queues=[[],[]];const wire=[[],[]];
 for(const [slot,d] of devices.entries()){
  d.ctx.innerWidth=420;d.ctx.innerHeight=240;d.ctx.devicePixelRatio=1;d.ctx.TextEncoder=TextEncoder;d.ctx.testNow=1000;d.ctx.requestAnimationFrame=fn=>{queues[slot].push(fn);return queues[slot].length;};
  d.ctx.send=m=>wire[1-slot].push(JSON.parse(JSON.stringify(m)));
  d.ctx.console={error(){},log(){}};
  d.run(`settings.soundEnabled=false;settings.botLearning=false;settings.renderScale=40;resize();coop={slot:${slot},code:'TEST12',tx:0,rx:0,skipped:0,staleAi:0,aiCommands:new Map(),windows:[],conn:{open:true,send(m){send(m)}}};coopStart(coop,${JSON.stringify({profiles,authority,ai:1-authority,mode:'split',bots:10})});`);
  assert.equal(queues[slot].length,1);
  assert.ok(d.run('cars.every((c,i)=>cars.slice(i+1).every(o=>Math.hypot(c.x-o.x,c.y-o.y)>Math.hypot(c.spec.length,c.spec.width)/2+Math.hypot(o.spec.length,o.spec.width)/2))'));
  d.run('input.gas=true;let startX=player.x;');
 }
 // A browser-only audio failure must not stop rendering or physics.
 devices[authority].run("gameAudioUpdate=()=>{throw Error('test audio exception')}");
 devices[1-authority].run("let realCamera=updateCamera;updateCamera=(...args)=>{updateCamera=realCamera;throw Error('test one-frame camera exception')}");
 for(let i=1;i<=36;i++){
  for(const [slot,d] of devices.entries()){
   d.ctx.testNow=1000+i*1000/30;
   assert.equal(queues[slot].length,1,'one frame queued');queues[slot].shift()(d.ctx.testNow);
   if(i%2===0)d.run('coopNetwork(coop)');
   for(const m of wire[slot].splice(0)){d.ctx.packet=m;d.run('coopReceive(coop,packet)');}
  }
 }
 for(const d of devices){
  assert.ok(d.run('coop.totalFrames>=34'),d.run('JSON.stringify(coop.events)'));assert.ok(d.run('coop.totalTicks>=68'));assert.ok(d.run('Math.hypot(player.x-startX,player.y-H*.5)>8'),d.run('JSON.stringify({slot:coop.slot,x:player.x,y:player.y,startX,vx:player.vx,vy:player.vy,events:coop.events})'));
  assert.ok(d.run("coop.events.some(e=>e.event==='frame.error')"));
  assert.ok(d.run("coop.events.some(e=>e.event==='frame.first')"));
  assert.ok(d.run('coop.windows.at(-1).fps>=25'));
  assert.ok(d.run('coop.windows.at(-1).totalTicks>0'));
 }
}
console.log('PASS sustained RAF, authority assignment, 10 safe bot spawns, both players move, audio/camera error recovery, FPS/tick logs');
