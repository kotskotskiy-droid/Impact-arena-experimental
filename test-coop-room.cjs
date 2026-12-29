const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const X=make('all',__dirname+'/public'),r=X.run;
X.ctx.TextEncoder=TextEncoder;
r(`
let timerCounter=0,timers=new Map();
setTimeout=(fn,ms)=>{const id=++timerCounter;timers.set(id,{fn,ms});return id};
clearTimeout=id=>timers.delete(id);
function fireTimer(id){const t=timers.get(id);if(t){timers.delete(id);t.fn();}}
class MockEvents{constructor(){this.events={}}on(k,f){(this.events[k]??=[]).push(f)}emit(k,...a){for(const f of this.events[k]||[])f(...a)}}
class MockConn extends MockEvents{constructor(){super();this.open=false;}close(){this.open=false;this.emit('close')}send(){}}
class MockPeer extends MockEvents{constructor(id,opts){super();this.id=typeof id==='string'?id:'guest-id';this.open=false;this.disconnected=false;this.destroyed=false;this.connects=[];}register(){this.open=true;this.disconnected=false;this.emit('open',this.id)}connect(id){const c=new MockConn();this.connects.push({id,c});return c}disconnect(){this.open=false;this.disconnected=true;this.emit('disconnected')}reconnect(){this.reconnected=(this.reconnected||0)+1;this.register()}destroy(){this.destroyed=true;this.open=false;this.emit('close')}}
window.Peer=MockPeer;
let guest=coopNewAttempt('ABC123',false);guest.profile=coopProfile(100);coopOpenSignal(guest);guest.peer.register();
`);
assert.equal(r('guest.peer.connects.length'),1);
assert.equal(r('guest.peer.connects[0].id'),r('COOP_NS+"ABC123"'));
r("let staleConnection=guest.conn;guest.peer.emit('error',{type:'peer-unavailable',message:'not found'})");
assert.ok(r('coop===guest&&guest.phase==="room-retry"&&guest.conn===null'));
r('fireTimer(guest.roomRetry)');
assert.equal(r('guest.peer.connects.length'),2);
r("staleConnection.emit('close');staleConnection.emit('error',{type:'webrtc'})");
assert.ok(r('coop===guest&&guest.conn===guest.peer.connects[1].c'));
r('guest.conn.open=true;guest.conn.emit("open")');
assert.equal(r('guest.phase'),'handshake');
r('coopCleanup("guest test");let host=coopNewAttempt("ABC123",true);host.profile=coopProfile(100);coopOpenSignal(host);host.peer.register()');
assert.equal(r('host.phase'),'waiting');
r('host.peer.disconnect();fireTimer(host.signalRetry)');
assert.equal(r('host.phase'),'waiting');
assert.equal(r('host.peer.id'),r('COOP_NS+"ABC123"'));
r('document.hidden=true;coopVisibilityChanged()');X.ctx.testNow=9000;
r('document.hidden=false;coopVisibilityChanged();fireTimer(host.signalRetry)');
assert.equal(r('host.phase'),'waiting');
assert.equal(r('host.peer.reconnected'),2);
r('let incoming=new MockConn();host.peer.emit("connection",incoming);incoming.open=true;incoming.emit("open")');
assert.equal(r('host.phase'),'handshake');
r('coopCleanup("host test")');
assert.ok(r('!coop'));
console.log('PASS room lookup retry after missing peer, stale connection isolation, host re-registers same code on disconnect and mobile resume, successful channel opens');
