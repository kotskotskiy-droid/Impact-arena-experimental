const fs=require('fs'),vm=require('vm'),assert=require('assert');const cwd=require('path').join(__dirname,'..','public'),read=f=>fs.readFileSync(cwd+'/'+f,'utf8');
const ctx=vm.createContext({console,Math,Date});const run=s=>vm.runInContext(s,ctx);
run("const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));let customRun={generated:{},map:null},obstacles=[],cars=[],view={w:1200,h:700,s:1,cx:600,cy:350,rotation:0},player={x:90,y:200},clock=0;const M=35;const svPick=a=>a[Math.floor(Math.random()*a.length)],svRand=(a,b)=>a+Math.random()*(b-a),svInt=(a,b)=>Math.floor(svRand(a,b+1));");
run(read('map-editor.js').split('function validMap')[0]);
run("function sv32Obj(m,type,x,y,rot=0,extra={}){const o={id:uid(),type,x,y,rot,role:'none',name:'',target:'',...extra};m.objects.push(o);return o;}");
run(read('stage34.js'));
run(read('survival-upgrade.js').slice(read('survival-upgrade.js').indexOf('function svRayHit'),read('survival-upgrade.js').indexOf('function svObstacleContact')));
const result=run(`(()=>{
 let last=null,least=1,layouts=new Set(),entrances=new Set(),exits=new Set(),miss=0,unconnected=0;
 for(let i=2;i<32;i++){const m=v34Generate('sv-gen-'+i,last?.id||'sv-city'),d=mapDims(m);layouts.add(m.layout);const ts=m.objects.filter(o=>o.type==='tunnel');entrances.add(ts[0].rot);exits.add(ts[1].rot);if(!m.objects.some(o=>o.role==='garage')||!m.objects.some(o=>o.role==='fuel'))miss++;if(last)least=Math.min(least,v34Difference(v34Signature(last),v34Signature(m)));
 const pos=o=>Math.floor(o.y/MAP_CELL)*d.cols+Math.floor(o.x/MAP_CELL),start=pos(ts[0]),end=pos(ts[1]),queue=[start],seen=new Set(queue);for(let k=0;k<queue.length;k++){const j=queue[k],x=j%d.cols;for(const n of [x>0?j-1:-1,x<d.cols-1?j+1:-1,j-d.cols,j+d.cols])if(n>=0&&n<m.cells.length&&!seen.has(n)&&['asphalt','dirt'].includes(m.cells[n])){seen.add(n);queue.push(n);}}if(!seen.has(end))unconnected++;
 customRun.generated[m.id]=m;customRun.map=m;last=m;}
 return {maps:30,layouts:[...layouts],entrances:[...entrances],exits:[...exits],minDifference:least,missingServices:miss,unconnected};
})()`);
console.log('Generation',result);assert(result.minDifference>=.4);assert.equal(result.missingServices,0);assert.equal(result.unconnected,0);assert.equal(result.entrances.length,4);assert.equal(result.exits.length,4);
const light=run(`(()=>{obstacles=[{x:200,y:200,hx:40,hy:60,a:0,r:73}];const blocked=!v34Clear(90,200,320,200);const open=v34Clear(90,200,320,-50);const hidden=!v34Clear(90,200,280,220);return {blocked,open,hidden};})()`);console.log('Occlusion',light);assert(light.blocked&&light.open&&light.hidden);
const highway=run(`(()=>{const m=blankMap('test',7,17);m.highwayCenter={phase:1.2};m.v34Offset=0;let x=v34HighwayCenter(m,900);m.v34Offset=1280;let y=v34HighwayCenter(m,2180);return {x,y,delta:Math.abs(x-y)};})()`);console.log('Highway continuity',highway);assert(highway.delta<.0001);
run("let W=2880,H=2880;const settings={steerAnglePct:150,steerEquipmentPct:150};const botIQ=()=>1;");
run(read('vehicles.js').split('const modelShapes')[0]);run(read('physics.js'));run(read('stage33.js').slice(read('stage33.js').indexOf('function v33NavGrid'),read('stage33.js').indexOf('function v33SafeControl')));
const sim=run(`(()=>{
 const raw=[[.13,.88],[.13,.67],[.38,.67],[.38,.40],[.64,.40],[.64,.19],[.84,.19],[.84,.43]],pts=raw.map(([x,y])=>({x:x*W,y:y*H}));customRun.map={sv32Path:pts};customRun.v33Nav=null;obstacles=[];player={x:pts[0].x,y:pts[0].y};const b={id:95,x:pts[2].x,y:pts[2].y,a:-Math.PI/2,spec:{...VEHICLES.suv,length:118,width:64,mass:4.3},alive:true,vx:0,vy:0,yawRate:0,steerAngle:0,roll:0,pitch:0,sv32PathIndex:3,customGrip:.9,boost:100,suspension:.5};cars=[b];let max=0;for(let i=0;i<60*100;i++){clock=i/60;const ctrl=v34Bigfoot(b,1/60);vehicleStep(b,ctrl,1/60,false);max=Math.max(max,Math.hypot(b.vx,b.vy));if(b.sv32Corner)break;}return {speed:max,index:b.sv32PathIndex,corner:!!b.sv32Corner,x:b.x,y:b.y};
})()`);console.log('Bigfoot real physics',sim);assert(sim.speed>40&&sim.index>=5);
const steering=run(`(()=>{const c={id:0,x:0,y:0,a:0,vx:0,vy:0,spec:{...VEHICLES.wagon,steerFactor:1.3},customGrip:1,suspension:.5};let max=0;for(let i=0;i<120;i++){vehicleStep(c,{gas:1,steer:1},1/60,true);max=Math.max(max,c.steerAngle);}return {max,angle:c.a,distance:Math.hypot(c.x,c.y)};})()`);console.log('Wagon steering',steering);assert(steering.max>1.15&&Math.abs(steering.angle)>.8);
