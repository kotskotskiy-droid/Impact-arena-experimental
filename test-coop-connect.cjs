const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const A=make('all',__dirname+'/public'),B=make('all',__dirname+'/public');
for(const x of [A,B]){x.ctx.TextEncoder=TextEncoder;x.run('settings.soundEnabled=false;settings.botLearning=false;');}
const qa=[],qb=[];
function wire(x,q,slot,model,score){x.ctx.deliver=m=>q.push(JSON.parse(JSON.stringify(m)));x.run(`coop={slot:${slot},code:'TEST12',transport:'peerjs',attemptAt:coopNow(),events:[],mode:'auto',bots:2,tx:0,rx:0,skipped:0,staleAi:0,aiCommands:new Map(),windows:[],profile:{model:'${model}',color:'#00ff00',score:${score},nick:'Test',suspension:.5}};let handlers={};let link={open:true,on(k,f){handlers[k]=f},send(m){deliver(m)},close(){}};coopAttach(coop,link);`);}
wire(A,qa,0,'caprice',100);wire(B,qb,1,'coupe',180);
assert.equal(A.run("coop.phase"),'handshake');assert.equal(B.run("coop.phase"),'handshake');
// Delay host hello; deliver setup first. This used to be discarded by guest.
const helloA=qa.shift();const helloB=qb.shift();A.ctx.msg=helloB;A.run('handlers.data(msg)');
assert.equal(qa[0].t,'setup');B.ctx.msg=qa.shift();B.run('handlers.data(msg)');
assert.equal(qb[0].t,'ready');assert.equal(B.run('coop.running===true'),false);
A.ctx.msg=qb.shift();A.run('handlers.data(msg)');
assert.equal(A.run('coop.running'),true);assert.equal(qa[0].t,'start');
B.ctx.msg=qa.shift();B.run('handlers.data(msg)');assert.equal(B.run('coop.running'),true);
B.ctx.msg=helloA;B.run('handlers.data(msg)');
assert.equal(A.run('coop.authority'),1);assert.equal(B.run('coop.authority'),1);
assert.equal(A.run('player.id'),0);assert.equal(B.run('player.id'),1);
assert.ok(A.run("coop.events.some(e=>e.event==='game.start')"));
A.run("coopCleanup('test successful')");
assert.ok(JSON.parse(A.store.get('impact-coop-logs-v1'))[0].started);
B.run("coopCleanup('test successful')");
B.run("coop={code:'FAIL12',slot:1,attemptAt:coopNow(),attempted:'now',events:[],phase:'ice',transport:'peerjs',windows:[]};coopRecord(coop,'ice.candidate',{type:'host',protocol:'udp'});coopFail(coop,'Тест таймаута')");
const log=JSON.parse(B.store.get('impact-coop-logs-v1'))[0];
assert.equal(log.started,null);assert.equal(log.phase,'ice');assert.equal(log.events[0].event,'ice.candidate');assert.equal(log.events.at(-1).event,'attempt.end');
assert.equal(B.run("coopCandidateSummary('a=candidate:1 1 udp 123 192.168.1.3 123 typ host\\r\\na=candidate:2 1 udp 111 12.12.12.12 34 typ srflx').srflx"),1);
assert.equal(B.run("coopParseSdp(JSON.stringify({v:COOP_VERSION,room:'ABC123',type:'offer',sdp:'v=0\\r\\n'}),'offer').room"),'ABC123');
assert.throws(()=>B.run("coopParseSdp(JSON.stringify({v:1,room:'ABC123',type:'offer',sdp:'v=0'}),'offer')"));
console.log('PASS channel already open, JSON handshake with setup before hello, explicit start, authority agreement, successful/failed attempt logs, SDP candidate summary and manual version validation');
