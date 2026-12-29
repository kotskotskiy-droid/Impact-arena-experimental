const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const A=make('all',__dirname+'/public'),B=make('all',__dirname+'/public'),a=A.run,b=B.run,wire=[[],[]];
const profiles=[{model:'caprice',color:'#00ff00',score:100,nick:'A',suspension:.5},{model:'coupe',color:'#ff0000',score:180,nick:'B',suspension:.5}];
let measuring=false,bytes=0,queue=[],due=0,oldBytes=0,motionCount=0;
for(const [slot,x] of [A,B].entries()){x.ctx.TextEncoder=TextEncoder;x.ctx.deliver=m=>{const p=JSON.parse(JSON.stringify(m));if(measuring&&slot===0){bytes+=Buffer.byteLength(JSON.stringify(p));const d=[12,45,5,30,18,60][motionCount++%6];due=Math.max(due+.1,A.ctx.testNow+d);queue.push({due,p});}else wire[1-slot].push(p);};x.run(`settings.soundEnabled=false;settings.botLearning=false;settings.vehicle='caprice';coop={slot:${slot},code:'TEST12',tx:0,rx:0,skipped:0,staleAi:0,aiCommands:new Map(),windows:[],conn:{open:true,send(m){deliver(m)}}};coopStart(coop,${JSON.stringify({kind:'survival',profiles,authority:0,ai:0,mode:'host',bots:4})});`);}
function receive(x,p){x.ctx.msg=p;x.run('coopReceive(coop,msg)');}
function flush(){for(let i=0;i<12;i++)for(const [slot,x] of [A,B].entries())for(const m of wire[slot].splice(0))receive(x,m);}
for(let i=0;i<30;i++){a('coopSurvNetwork(coop,coopNow())');flush();if(a('!coop.loading')&&b('!coop.loading'))break;}
assert.ok(a('!coop.loading')&&b('!coop.loading'));
a('let testCar=csvHumans()[1],testX=testCar.x;testCar.vx=120;testCar.vy=0;clock=0;csvResetMotion(coop)');b('csvResetMotion(coop)');measuring=true;
const start=a('testX');let last,maxStep=0,minStep=Infinity,maxLag=0;
for(let i=0;i<=300;i++){const t=i/60;A.ctx.testNow=B.ctx.testNow=1000+t*1000;A.ctx.simT=t;
 a('clock=simT;testCar.x=testX+120*simT;testCar.vx=120;testCar.vy=0');
 if(i%2===0)a('coopSurvNetwork(coop,coopNow())');
 if(i%8===0)oldBytes+=Buffer.byteLength(a('JSON.stringify(csvJson({t:"sv.state",epoch:coop.epoch,seq:0,clock,env:csvRuntime(coop),accounts:coop.accounts,cars:cars.map(c=>csvCar(c)),loot:csvLootData(),pickups:pickups.map(p=>({...p,life:1e9})),shots:[],fx:[]}))'));
 while(queue.length&&queue[0].due<=B.ctx.testNow)receive(B,queue.shift().p);
 b('csvRenderMotion(coop)');const x=b('player.x');if(i>60){const dx=x-last;maxStep=Math.max(maxStep,dx);minStep=Math.min(minStep,dx);maxLag=Math.max(maxLag,start+120*t-x);}last=x;
}
assert.ok(b('coop.motionPackets')>130);
assert.ok(Number.isFinite(maxStep)&&minStep>=-.05&&maxStep<4.5,JSON.stringify({minStep,maxStep}));
assert.ok(maxLag<30,'lag '+maxLag);
assert.ok(bytes<oldBytes*.75,'network '+bytes+' vs '+oldBytes);
console.log(JSON.stringify({newKBs:bytes/5/1024,oldKBs:oldBytes/5/1024,minStep,maxStep,maxLag,packets:b('coop.motionPackets'),jitterMs:b('coop.motionJitter*1000'),bufferMs:b('coop.motionDelay*1000')}));
console.log('PASS 30Hz motion, jittered delivery, monotonic 60fps position, reduced bandwidth');
