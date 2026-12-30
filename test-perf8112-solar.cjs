const {make}=require('./test-runtime.cjs'),assert=require('node:assert/strict');
const {run:r}=make('all',__dirname+'/public'),check=src=>assert.ok(r(src),src);
check("settings.solarCycle===true");
check("iaSolarState(6.2).dx<0&&iaSolarState(19.1).dx>0");
check("Math.abs(iaSolarState(12).dx)<.001&&iaSolarState(12).dy<0");
check("iaSolarState(6.2).length>iaSolarState(12).length&&iaSolarState(19.1).length>iaSolarState(12).length");
check("iaSolarState(0).strength===0&&iaSolarState(12,{clear:1},true).strength===0&&iaSolarState(12,{storm:1}).strength<.1");
check("iaSolarState(5.25).morning>0&&iaSolarState(6.1).warm>.8&&iaSolarState(19.3).warm>.8&&iaSolarState(20.5).blue>.8");
r("startCustomTest(SURV_RANGE,true,false);player.x=800;player.y=800;settings.survWeather='clear';customRun.svRangeWeather='clear';customRun.v33WeatherWeights={clear:1};updateCamera(1,true);");
check("iaSolarEnabled()");
for(const h of [0,5.2,6.3,9,12,16,19.25,20.5,23.9]){r(`sv820SetTime(customRun,${h});render(performance.now())`);check("Number.isFinite(iaSolarFrame.dx)&&Number.isFinite(iaSolarFrame.dy)");}
r("settings.solarCycle=false;render(performance.now())");check("!iaSolarEnabled()&&iaSolarFrame===null");
r("settings.solarCycle=true;settings.survNight=true;render(performance.now())");check("iaSolarFrame.strength===0");
r("settings.survNight=false;sv717Range(customRun);customRun.transition=null;customLoadMap(SV717_GRAVE,SURV_RANGE);render(performance.now())");check("!iaSolarEnabled()&&iaSolarFrame===null");
const rendered=r(`(()=>{let count=0;for(const key of Object.keys(VEHICLES)){
 const c=makeCar(0,0,0,0,key);c.color='#42c3e9';c.roll=1.2;c.pitch=.4;c.steerAngle=.45;
 for(const big of [false,true]){c.sv32Bigfoot=big;const wh=iaWheelGeometry(c);const canvas=document.createElement('canvas');canvas.width=420;canvas.height=420;const g=canvas.getContext('2d');g.translate(210,210);let strokes=0;const oldStroke=g.stroke.bind(g);g.stroke=(...args)=>{strokes++;return oldStroke(...args)};
 iaDrawSuspension(g,c,wh);if(strokes<6)throw Error('Missing suspension links '+key);iaDrawCarBody(g,c);count++;
 }}return count;})()`);assert.equal(rendered,54);
console.log('PASS sun direction east / south / west, shadow length and weather, dawn/dusk lighting, nine actual renders, toggle, forced night, cemetery isolation, 54 suspension poses');
