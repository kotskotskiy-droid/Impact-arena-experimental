const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const A=make('all',__dirname+'/public'),B=make('all',__dirname+'/public'),a=A.run,b=B.run;
for(const run of [a,b])run("settings.soundEnabled=false;settings.botLearning=false;");
const profiles=[{model:'caprice',color:'#00ff00',score:100,nick:'A',suspension:.5},{model:'coupe',color:'#ff0000',score:180,nick:'B',suspension:.5}];
assert.equal(a("coopRole('auto',{score:100},{score:180}).authority"),1);
assert.equal(a("coopRole('auto',{score:100},{score:180}).ai"),1);
assert.equal(a("coopRole('auto',{score:100},{score:120}).ai"),0);
for(const [i,x] of [A,B].entries()){x.run(`coop={slot:${i},code:'TEST12',tx:0,rx:0,skipped:0,staleAi:0,aiCommands:new Map(),windows:[],conn:{open:true,send(){}}};coopStart(coop,${JSON.stringify({profiles,authority:1,ai:0,mode:'split',bots:2})});`);}
assert.equal(a('player.id'),0);assert.equal(b('player.id'),1);
assert.equal(a('cars.length'),4);assert.equal(b('cars.length'),4);
const deliver=(from,to,m)=>to.run('coopReceive(coop,'+JSON.stringify(m)+')');
deliver(B,A,JSON.parse(b("JSON.stringify({t:'world',round:1,seq:1,clock,cars:cars.map(coopSnapshot)})")));
assert.equal(a('coop.lastSeq'),1);
deliver(A,B,{t:'input',round:1,ctrl:{gas:1,steer:0}});
deliver(A,B,{t:'ai',round:1,commands:[[2,{gas:1,steer:.2}],[3,{gas:1,steer:-.2}]]});
b('input.gas=true;let initial=player.x;for(let i=0;i<120;i++)update(1/60)');
assert.ok(b('player.x<initial-10'));
assert.ok(b('cars[0].x>W*.20+10'));
assert.equal(b('coop.staleAi'),0);
b('cars[0].x=500;cars[0].y=500;cars[0].a=0;cars[0].vx=160;cars[0].vy=0;cars[1].x=500+(cars[0].spec.length+cars[1].spec.length)/2-2;cars[1].y=500;cars[1].a=Math.PI;cars[1].vx=-160;cars[1].vy=0;cars[0].cool=cars[1].cool=0;resolveCarCollisions()');
assert.ok(b('cars[0].hp<100&&cars[1].hp<100'));
deliver(B,A,JSON.parse(b("JSON.stringify({t:'world',round:1,seq:2,clock,cars:cars.map(coopSnapshot)})")));
assert.equal(a('cars[0].hp'),b('cars[0].hp'));assert.equal(a('cars[1].hp'),b('cars[1].hp'));
a('for(let i=0;i<30;i++)update(1/60);updateCamera(1,true);render(1000)');
b('coop.aiAt=-1000;update(1/60)');assert.ok(b('coop.staleAi>0'));
b('coopResetWorld(coop)');deliver(B,A,{t:'round',round:2});assert.equal(a('coop.round'),2);assert.equal(a('player.hp'),100);
for(const r of [a,b]){r("goMainMenu();newRound(true);state='playing';update(1/60);render(1000)");assert.ok(r('!coopActive()&&testMode'));}
console.log('PASS two contexts, both computing roles, input and AI, collision HP, guest rendering, fallback, reset, offline return');
