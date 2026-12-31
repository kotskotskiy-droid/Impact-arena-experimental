'use strict';
// v33.1: all controls are live, with independent defaults and persisted settings.
const V33_PHYS=[['steerAnglePct','Максимальный угол выворота',50,150,5],['steerResponsePct','Скорость поворота руля',50,200,5],['steerEquipmentPct','Доля прибавки от «Выворота»',0,100,5],['steerReturnPct','Возврат руля к центру',25,200,5]];
const V33_GFX=['Shadows','Reflections','Shaders'];
function v33Quality(n){return clamp(Number(settings['quality'+n]??(settings['gfx'+n]===false?0:3)),0,3);}
function v33ApplySettings(){for(const [key] of V33_PHYS)if($(key)){$(key).value=settings[key]??100;$('val-'+key).textContent=$(key).value+'%';}for(const n of V33_GFX){const key='quality'+n;if($(key))$(key).value=v33Quality(n);settings['gfx'+n]=v33Quality(n)>0;}if($('solarCycle'))$('solarCycle').value=settings.solarCycle!==false?'on':'off';if(typeof state!=='undefined'&&state==='menu'&&menuScreen==='home')$('note').textContent='Выбрано: '+VEHICLES[settings.vehicle].model+' · v'+iaPerfBuild;}
function v33Bind(action,i){
 const compatible=(a,b)=>['fire','boost'].includes(a)&&['fire','boost'].includes(b),base={gas:[7,0],brake:[6,1],boost:[5,2],handbrake:[4,3]},keys=Object.keys(settings.binds),list=k=>settings.binds[k]===null?(base[k]||[]):[settings.binds[k]];
 const conflicts=keys.filter(k=>k!==action&&!compatible(k,action)&&list(k).includes(i)),old=list(action)[0],next={...settings.binds};
 for(const k of conflicts){const alt=list(k).find(v=>v!==i&&!keys.some(j=>j!==action&&j!==k&&!compatible(k,j)&&list(j).includes(v)));
 if(alt!==undefined)next[k]=alt;
 else if(Number.isInteger(old)&&old!==i&&!keys.some(j=>j!==action&&j!==k&&!compatible(k,j)&&list(j).includes(old)))next[k]=old;
 else {$('padStatus').textContent='Кнопка уже занята: '+k+'. Сначала переназначь это действие.';return;}
 }next[action]=i;settings.binds=next;
}
function v33Interact(){if(state!=='playing'||!customRun?.survival)return;const loot=survNearestLoot();if(loot){svOpen('loot',loot);return;}if(player.sv32Puncture&&Math.hypot(player.vx,player.vy)<7){sv32TireButton.click();return;}const o=customRun.map.objects.find(o=>!o.destroyed&&mapBuilding(o.type)&&o.role!=='none'&&Math.hypot(player.x-mapMarker(o).x,player.y-mapMarker(o).y)<65);if(o){customRun.serviceLock=o.id;openCustomService(o);return;}const pin=[...document.querySelectorAll('button:not([hidden])')].find(b=>b.id==='sv29PushButton'&&b.offsetWidth);if(pin)pin.click();}
function v33SettingsUI(){
 const tabs=$('settingsTabs'),content=$('settingsContent'),body=document.createElement('div');body.id='v33SettingsBody';tabs.before(body);body.append(tabs,content);
 const add=(id,name)=>{const t=document.createElement('button');t.type='button';t.id='tab-'+id;t.dataset.settingsTab=id;t.setAttribute('role','tab');t.setAttribute('aria-controls','settings-'+id);t.setAttribute('aria-selected','false');t.tabIndex=-1;t.textContent=name;tabs.append(t);const page=document.createElement('div');page.id='settings-'+id;page.dataset.settingsPage=id;page.className='settings-page';page.setAttribute('role','tabpanel');page.setAttribute('aria-labelledby',t.id);page.hidden=true;content.append(page);return page;};
 const pad=add('gamepad','Геймпад'),gfx=add('graphics','Графика'),hud=add('hud','HUD');
 const control=$('settings-controls'),section=[...control.children].find(e=>e.classList.contains('setting-section')&&e.textContent==='ГЕЙМПАД');
 if(section){let el=section;while(el&&el!==hudSection){const next=el.nextElementSibling;pad.append(el);el=next;}}
 pad.prepend($('hideTouch').closest('label'));
 for(const [id,name] of [['interact','Взаимодействие / добыча'],['lights','Фары вкл / выкл'],['beam','Ближний / дальний'],['fire','Огонь (выживание)'],['cargo','Багажник'],['weaponPrev','Оружие: предыдущее'],['weaponNext','Оружие: следующее']]){const b=document.createElement('button');b.dataset.bind=id;b.type='button';b.append(name,document.createElement('b'));b.onclick=()=>{binding=binding===id?null:id;applySettings();};$('bindings').append(b);}
 for(const id of ['renderScale','renderPreset'])gfx.append($(id).closest('.field'));gfx.append($('full'),$('fullStatus'));
 for(const n of V33_GFX){const old=$('gfx'+n);if(old)old.closest('label').hidden=true;const label={Shadows:'Тени',Reflections:'Отражения',Shaders:'Шейдеры / свет и материалы'}[n];const el=sv25Field(gfx,label,'quality'+n,'select',[[0,'Выкл.'],[1,'Низкие'],[2,'Средние'],[3,'Высокие']]);el.onchange=()=>{settings['quality'+n]=+el.value;settings['gfx'+n]=+el.value>0;persistSettings();applySettings();};}
 const solar=sv25Field(gfx,'Цикл теней дня (тест)','solarCycle','select',[['on','Вкл.'],['off','Выкл.']]);solar.onchange=()=>{settings.solarCycle=solar.value==='on';persistSettings();applySettings();};
 sv29Graphics.hidden=true;for(const e of [...$('settings-camera').children])if(e.classList.contains('setting-section')&&e.textContent==='ГРАФИКА')e.hidden=true;
 hud.append($('serviceScale').closest('.field'));for(const id of ['hudLayoutOpen','editorOpen']){if(id==='hudLayoutOpen')hud.append($(id));}
 if(hudSection){let el=hudSection;while(el){const next=el.nextElementSibling;hud.append(el);el=next;}}
 const physics=$('settings-physics');const head=document.createElement('div');head.className='setting-section';head.textContent='РУЛЕВОЕ УПРАВЛЕНИЕ';physics.append(head);
 for(const [id,label,min,max,step] of V33_PHYS){const el=sv25Field(physics,label,id,'range');el.min=min;el.max=max;el.step=step;const out=document.createElement('output');out.id='val-'+id;el.previousElementSibling.append(out);el.oninput=()=>{settings[id]=+el.value;out.textContent=el.value+'%';persistSettings();};}
 const hint=document.createElement('p');hint.className='v33Hint';hint.textContent='100% сохраняет прежнее поведение; настройки действуют только на твою машину.';physics.append(hint);
 for(const id of ['controls','gamepad','camera','graphics','sound','physics','game','hud'])tabs.append($('tab-'+id));
 v33ApplySettings();
}
// Weather is a continuous mixture, even while weather events keep discrete identities.
const V33_WEATHERS=['clear','rain','storm','snow','fog','heat','blizzard'];
function v33WeatherWeights(){const w=svWeather();return customRun?.v33WeatherWeights||{[w]:1};}
function v33WeatherVision(){if(svWeather()==='blizzard')return .4;const rates={clear:1,rain:.90,storm:.83,snow:.95,fog:.85,heat:1,blizzard:.4};let f=0;for(const [key,value] of Object.entries(v33WeatherWeights()))f+=(rates[key]??1)*value;return f||1;}
function v33WeatherGrip(t,s,w){if(w==='blizzard'&&['snow','ice','mud'].includes(s))return svTireGrip(t,s,w);let f=0;for(const [key,value] of Object.entries(v33WeatherWeights()))f+=svTireGrip(t,s,key)*value;return f||svTireGrip(t,s,w);}
function v33Smooth(x){x=clamp(x,0,1);return x*x*(3-2*x);}
const SV_DUSK=18.3;
function svNightNumberInitial(hour){return hour>=SV_DUSK||hour<7?1:0;}
function svAdvanceHour(r,hours){if(r.map?.sv717Grave)return;const prev=r.hour??12,next=prev+hours;r.svNightNumber??=svNightNumberInitial(prev);r.svNightNumber+=Math.floor((next-SV_DUSK)/24)-Math.floor((prev-SV_DUSK)/24);r.hour=next%24;}
function v33MoonNight(r=customRun){return !!r?.survival&&r.svNightNumber>0&&r.svNightNumber%4===0;}
function v33Sun(){const h=customRun?.hour??12;if(settings.survNight)return 0;return v33Smooth((h-4.7)/2.3)*v33Smooth((21-h)/2.7);}
function v33Darkness(){return customRun?.survival||customRun?.iaLab?1-v33Sun():0;}
function v33Twilight(){const h=customRun?.hour??12;return settings.survNight?0:Math.max(0,1-Math.abs(h-6)/1.8,1-Math.abs(h-19.5)/1.8);}
// Experimental visual-only sun. North is -Y; east is +X, independent
// of the camera and car heading. Existing night/AI/time rules stay intact.
function iaSolarEnabled(){return settings.solarCycle!==false&&matchMode==='custom'&&!!customRun?.survival&&!customRun.map?.sv717Grave;}
function iaSolarState(hour,weights={clear:1},forcedNight=false){
 const h=((Number(hour)||0)%24+24)%24,dawn=5.5,noon=12,dusk=20;
 const p=h<=noon?clamp((h-dawn)/(noon-dawn),0,1)*.5:.5+clamp((h-noon)/(dusk-noon),0,1)*.5;
 const angle=p*Math.PI,alt=Math.sin(angle),sunX=Math.cos(angle),sunY=Math.sin(angle);
 const direct=clamp((weights.clear||0)+(weights.heat||0)*.9+(weights.snow||0)*.45+(weights.rain||0)*.14+(weights.storm||0)*.05+(weights.fog||0)*.12+(weights.blizzard||0)*.04,0,1);
 const strength=forcedNight?0:v33Smooth((h-dawn)/.65)*v33Smooth((dusk-h)/.8)*direct;
 const length=clamp(.33+2.5*(1-alt)**1.45,.33,2.83);
 const warm=forcedNight?0:Math.max(v33Smooth((h-5.4)/.4)*Math.max(0,1-Math.abs(h-6.1)/1.25),Math.max(0,1-Math.abs(h-19.3)/1.5))*direct;
 const morning=forcedNight?0:v33Smooth((h-4.6)/.7)*v33Smooth((6.15-h)/.65);
 const blue=forcedNight?0:v33Smooth((h-19.65)/.85)*v33Smooth((21.5-h)/1.2);
 return {sunX,sunY,dx:-sunX*length,dy:-sunY*length,strength,warm,morning,blue,direct,length};
}
let iaSolarFrame=null,iaSolarMaskReady=false,iaSolarMaskTransform=null,iaSolarOpacity=0;
const iaSolarObjects=document.createElement('canvas'),iaSolarUnion=document.createElement('canvas'),iaSolarBounds=[];
function iaSolarAddBounds(x,y,r,h,sun){const dx=sun.dx*h,dy=sun.dy*h;iaSolarBounds.push([x-r+Math.min(0,dx),y-r+Math.min(0,dy),x+r+Math.max(0,dx),y+r+Math.max(0,dy)]);}
function iaSolarMayShade(c){if(!iaSolarMaskReady)return false;const r=Math.hypot(c.spec.length,c.spec.width)*.5+8;return iaSolarBounds.some(b=>c.x+r>=b[0]&&c.x-r<=b[2]&&c.y+r>=b[1]&&c.y-r<=b[3]);}
function iaSolarPolygon(g,pts){let area=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];area+=a[0]*b[1]-a[1]*b[0];}if(area<0)pts=pts.slice().reverse();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);g.closePath();}
function iaSolarSweep(g,base,top){iaSolarPolygon(g,base);iaSolarPolygon(g,top);for(let i=0;i<base.length;i++){const j=(i+1)%base.length;iaSolarPolygon(g,[base[i],base[j],top[j],top[i]]);}}

function iaSolarLight(){return iaSolarFrame||iaSolarState(customRun?.hour,v33WeatherWeights(),settings.survNight);}
function iaSolarAtmosphere(g){
 const light=iaSolarLight(),rot=view.rotation||0,co=Math.cos(rot),si=Math.sin(rot),x=light.sunX*co-light.sunY*si,y=light.sunX*si+light.sunY*co;
 if(light.morning>.001){g.fillStyle='rgba(222,233,244,'+(light.morning*.15)+')';g.fillRect(0,0,view.w,view.h);}
 if(light.blue>.001){g.fillStyle='rgba(80,113,195,'+(light.blue*.19)+')';g.fillRect(0,0,view.w,view.h);}
 if(light.warm>.001){
  const w=view.w,h=view.h,span=Math.abs(x)*w/2+Math.abs(y)*h/2||1,grad=g.createLinearGradient(w/2+x*span,h/2+y*span,w/2-x*span,h/2-y*span);
  grad.addColorStop(0,'rgba(255,133,63,'+(light.warm*.30)+')');grad.addColorStop(.55,'rgba(244,151,87,'+(light.warm*.12)+')');grad.addColorStop(1,'rgba(96,109,159,'+(light.warm*.075)+')');g.fillStyle=grad;g.fillRect(0,0,w,h);
 }
}
function v33Atmosphere(g,now){
 const r=customRun,weights=v33WeatherWeights(),dark=v33Darkness(),flash=clamp((r.thunder||0)*2.6,0,1),q=svDarkG,scale=Math.min(1,850/view.w,650/view.h),ww=Math.ceil(view.w*scale),hh=Math.ceil(view.h*scale);
 if(svDarkCanvas.width!==ww||svDarkCanvas.height!==hh){svDarkCanvas.width=ww;svDarkCanvas.height=hh;}q.setTransform(scale,0,0,scale,0,0);
 if(r.iaLab)iaLabNightMask(q,g,scale,dark,flash);else sv32NightMask(q,g,scale,dark>.01,flash);if(dark>.01&&v33MoonNight(r)){g.fillStyle='rgba(76,116,190,'+(.04*dark)+')';g.fillRect(0,0,view.w,view.h);}
 const twilight=v33Twilight();if(iaSolarEnabled())iaSolarAtmosphere(g);else if(twilight>.01){const glow=g.createLinearGradient(0,0,view.w,view.h);glow.addColorStop(0,'rgba(255,159,83,'+(.19*twilight)+')');glow.addColorStop(1,'rgba(79,101,182,'+(.15*twilight)+')');g.fillStyle=glow;g.fillRect(0,0,view.w,view.h);}
 if(weights.fog>.001)iaOwlFog(g,q=>{q.fillStyle='rgba(160,176,183,'+weights.fog*(.34-.12*dark)+')';q.fillRect(0,0,view.w,view.h);});
 const rain=(weights.rain||0)+(weights.storm||0),snow=svWeather()==='blizzard'?0:weights.snow||0,storm=weights.storm||0,t=now/1000,wind=r.sv29Wind,wa=(wind?.a||0)+(view.rotation||0),wx=(wind?.strength||0)*.30*Math.cos(wa),wy=Math.max(.20,.63+(wind?.strength||0)*.30*Math.sin(wa));
 if(iaOptWeather){
 if(rain>.005){g.save();g.fillStyle='rgba(93,119,138,'+rain*(.10-.04*dark)+')';g.fillRect(0,0,view.w,view.h);const count=Math.min(svRainDrops.length,Math.ceil(view.w*view.h/1900*(1+storm*.7))),vx=wx,vw=view.w,vh=view.h,shade=1-dark*.35;g.strokeStyle='#d2e5f2';for(let i=0;i<count;i++){const p=svRainDrops[i],x=((p.x+t*p.v*vx)%1+1)%1*vw,y=((p.y+t*p.v*wy)%1+1)%1*vh;g.globalAlpha=rain*p.a*shade;g.lineWidth=.45+p.phase*.45;g.beginPath();g.moveTo(x,y);g.lineTo(x+(7+p.len*.75+storm*6)*wx*view.w/(wy*view.h),y+7+p.len*.75+storm*6);g.stroke();}g.restore();}
 if(snow>.005){const flow=iaSnowScreenWind(now);g.save();const count=Math.min(500,Math.ceil(view.w*view.h/2300)),vw=view.w,vh=view.h,shade=1-dark*.45;g.fillStyle='#eef4f8';for(let i=0;i<count;i++){const p=svRainDrops[i],x=((p.x+p.v*flow.x)%1+1)%1*vw,y=((p.y+p.v*flow.y)%1+1)%1*vh;g.globalAlpha=snow*p.a*shade;g.beginPath();g.arc(x,y,.8+p.phase*1.9,0,TAU);g.fill();}g.restore();}
 }else{
 if(rain>.005){g.save();g.fillStyle='rgba(93,119,138,'+rain*(.10-.04*dark)+')';g.fillRect(0,0,view.w,view.h);const count=Math.min(svRainDrops.length,Math.ceil(view.w*view.h/1900*(1+storm*.7))),wind=r.sv29Wind;for(let i=0;i<count;i++){const p=svRainDrops[i],x=((p.x+t*p.v*wx)%1+1)%1*view.w,y=((p.y+t*p.v*wy)%1+1)%1*view.h;g.globalAlpha=rain*p.a*(1-dark*.35);g.strokeStyle='#d2e5f2';g.lineWidth=.45+p.phase*.45;g.beginPath();g.moveTo(x,y);g.lineTo(x+(7+p.len*.75+storm*6)*wx*view.w/(wy*view.h),y+7+p.len*.75+storm*6);g.stroke();}g.restore();}
 if(snow>.005){const flow=iaSnowScreenWind(now);g.save();const count=Math.min(500,Math.ceil(view.w*view.h/2300));for(let i=0;i<count;i++){const p=svRainDrops[i],x=((p.x+p.v*flow.x)%1+1)%1*view.w,y=((p.y+p.v*flow.y)%1+1)%1*view.h;g.globalAlpha=snow*p.a*(1-dark*.45);g.fillStyle='#eef4f8';g.beginPath();g.arc(x,y,.8+p.phase*1.9,0,TAU);g.fill();}g.restore();}
 }
 if(svWeather()==='blizzard')sv79BlizzardAir(g,now,dark);
 if(r.map?.mystery?.phase==='running'&&r.map.mystery.flashUntil>r.map.mystery.t){g.fillStyle='rgba(244,250,255,.92)';g.fillRect(0,0,view.w,view.h);}if(flash>0){g.fillStyle='rgba(215,232,255,'+flash*.16+')';g.fillRect(0,0,view.w,view.h);}
}
function v33WeaponFactor(c,attacker){return .9*.96*(c!==player&&attacker&&attacker!==player&&c.faction&&c.faction===attacker.faction? .5:1);}
for(const d of Object.values(SURV_ITEMS))if(d.cat==='armor'&&d.dur){const old=d.dur;d.dur=Math.round(old*103)/100;d.desc=d.desc.replace(old+' прочности',String(d.dur).replace('.',',')+' прочности');}
function v33LightNotice(v){const bar=svBarOn(v);return (bar||svSearchOn(v)?850:v.highBeam?680:440)*v33WeatherVision();}
function v33PickupBar(g,c,d){if(c.spec.bodyClass!=='pickup'||c.spec.shape==='d21'||c.barDetached||!!svBarItem(c))return;const p=d.project(d.lo-4,0,d.roof+2);g.save();g.transform(d.cp,-d.sp*d.sr,0,d.cr,p[0],p[1]);g.strokeStyle='#151a1d';g.lineWidth=3;g.strokeRect(-4,-d.B*.86,8,d.B*1.72);g.fillStyle='#414b50';g.fillRect(-1,-d.B*.85,5,d.B*1.7);for(let i=0;i<5;i++){g.fillStyle=svBarOn(c)?'#fff7d4':'#685d40';g.fillRect(1,-d.B*.75+i*d.B*.375-2,4,4);}g.restore();}
function v33PickupFrame(g,c,d,x,z){const p=d.project(x,0,z);g.save();g.transform(d.cp,-d.sp*d.sr,0,d.cr,p[0],p[1]);g.strokeStyle='#263238';g.lineWidth=3;g.strokeRect(-11,-d.B*.63,22,d.B*1.26);g.beginPath();g.moveTo(-11,-d.B*.63);g.lineTo(11,d.B*.63);g.moveTo(-11,d.B*.63);g.lineTo(11,-d.B*.63);g.stroke();g.fillStyle='#515f62';g.fillRect(-7,-7,14,14);g.restore();}
// Rasterise at the actual device-pixel density. Canvas shadowBlur is in device pixels,
 // not world units; the previous 1px/world-unit proposal changed blur at every zoom.
 // The bounded LRU is external to cars/maps, so cached canvases never enter saved/online state.
const iaShadowLRU=new Map(),iaShadowIds=new WeakMap();let iaShadowNextId=1,iaShadowBytes=0,iaShadowCreates=0,iaShadowPrevRotation=NaN,iaShadowCameraStable=true;
const iaShadowMaxBytes=12*1024*1024,iaShadowMaxCreates=12;
function iaShadowFrameBegin(){iaSolarMaskReady=false;iaSolarFrame=iaSolarEnabled()?iaSolarState(customRun.hour,v33WeatherWeights(),settings.survNight):null;iaShadowCreates=0;const rotation=view.rotation||0;iaShadowCameraStable=Number.isFinite(iaShadowPrevRotation)&&Math.round(rotation*10000)===Math.round(iaShadowPrevRotation*10000);iaShadowPrevRotation=rotation;}
function iaShadowAngle(g){const t=g.getTransform();return Math.round(Math.atan2(t.b,t.a)*10000)/10000;}
function iaShadowScale(){
 const scale=view.s*view.dpr;
 // During animated zoom use the exact original draw rather than create dozens of sizes.
 const target=view.baseScale*clamp((Number(settings.cameraZoom)||100)/100,.60,1.50)*view.dpr;
 return Number.isFinite(scale)&&scale>0&&Math.abs(scale-target)<.001?Math.round(scale*1000)/1000:0;
}
function iaShadowGet(key,scale,halfW,halfH,blur,paint,angle=0){
 if(!scale)return null;key+='|'+scale+'|'+angle;
 let sp=iaShadowLRU.get(key);if(sp){iaShadowLRU.delete(key);iaShadowLRU.set(key,sp);return sp;}
 if(iaShadowCreates>=iaShadowMaxCreates)return null;
 const co=Math.cos(angle),si=Math.sin(angle),pad=Math.ceil(blur*3+4),w=Math.ceil((Math.abs(co)*halfW+Math.abs(si)*halfH)*scale)*2+pad*2,h=Math.ceil((Math.abs(si)*halfW+Math.abs(co)*halfH)*scale)*2+pad*2,bytes=w*h*4;
 if(bytes>iaShadowMaxBytes/4||w<=0||h<=0)return null;
 while(iaShadowBytes+bytes>iaShadowMaxBytes&&iaShadowLRU.size){const k=iaShadowLRU.keys().next().value;iaShadowBytes-=iaShadowLRU.get(k).bytes;iaShadowLRU.delete(k);}
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const sg=cv.getContext('2d');
 sg.setTransform(co*scale,si*scale,-si*scale,co*scale,w/2,h/2);paint(sg);sp={cv,w:w/scale,h:h/scale,bytes,angle};
 iaShadowLRU.set(key,sp);iaShadowBytes+=bytes;iaShadowCreates++;return sp;
}
function iaShadowDraw(g,sp,x=0,y=0){g.save();g.translate(x,y);g.rotate(-sp.angle);g.drawImage(sp.cv,-sp.w/2,-sp.h/2,sp.w,sp.h);g.restore();}
const iaCarShadowPaths=new WeakMap(),iaCarShadowLastAngle=new WeakMap();
function iaCarShadowPath(c){
 const s=c.spec,v=c.damageVersion||0,prev=iaCarShadowPaths.get(c);
 if(prev&&prev.shape===s.shape&&prev.l===s.length&&prev.w===s.width&&prev.version===v&&prev.marks===c.marks)return prev.path;
 const path=new Path2D();bodyContour({beginPath(){},moveTo:(x,y)=>path.moveTo(x,y),lineTo:(x,y)=>path.lineTo(x,y),closePath:()=>path.closePath()},s,c.marks);
 iaCarShadowPaths.set(c,{shape:s.shape,l:s.length,w:s.width,version:v,marks:c.marks,path});return path;
}
function iaCarShadowPaint(g,c,q){if(q>=2){g.shadowColor='#07101788';g.shadowBlur=q===3?9:4;}g.fillStyle=q===1?'#07101753':'#07101787';if(iaOptShadows&&typeof Path2D==='function')g.fill(iaCarShadowPath(c));else{bodyContour(g,c.spec,c.marks);g.fill();}}
// Append the swept silhouette of an oriented footprint to one shared path.
function iaSolarBox(g,x,y,a,rx,ry,height,sun){
 if(!(rx>0&&ry>0&&height>0))return;
 const co=Math.cos(a),si=Math.sin(a),dx=sun.dx*height,dy=sun.dy*height;
 const base=[[-rx,-ry],[rx,-ry],[rx,ry],[-rx,ry]].map(([u,v])=>[x+u*co-v*si,y+u*si+v*co]);
 iaSolarSweep(g,base,base.map(([u,v])=>[u+dx,v+dy]));
}
function iaSolarDisc(g,x,y,rx,ry,a=0){g.moveTo(x+Math.cos(a)*rx,y+Math.sin(a)*rx);g.ellipse(x,y,rx,ry,a,0,TAU);g.closePath();}
function iaSolarInView(x,y,r,h,sun){const span=Math.hypot(view.w,view.h)/(2*view.s)+r+8;return Math.abs(x-view.cx)<=span+Math.abs(sun.dx)*h&&Math.abs(y-view.cy)<=span+Math.abs(sun.dy)*h;}
function iaSolarMapShadows(g,sun,q,opaque=false){
 if(sun.strength<=.001)return;
 g.save();g.beginPath();
 for(const o of customRun.map.objects){
  const k=o.type,r=MAP_OBJECTS[k]?.[1]||20,a=(o.rot||0)*Math.PI/180;
  if(o.iaRail){if(iaSolarInView(o.x,o.y,o.iaRail/2,7,sun))iaSolarBox(g,o.x,o.y,a,o.iaRail/2,3,7,sun);continue;}
  if(['repair','boost','armor','ball','goal','spawn','tunnel'].includes(k))continue;
  const b=mapBuilding(k)?sv25Shape(o):null,scale=mapBuilding(k)?sv713BuildingScale(o):1;
  let rx=b?.w||r*.79*scale,ry=b?.h||r*.62*scale,h=mapBuilding(k)?(k.startsWith('flat')?70:k.startsWith('house')?52:42)*Math.min(2.5,scale):k==='tree'?58:k==='bush'?9:k==='watchtower'?68:k==='statue'?52:/truck|cabover/i.test(k)?44:k==='streetlamp'?65:k==='column'?32:k==='sign'?20:k==='cone'?8:k==='stump'?5:k==='cactus'?23:k==='dryBush'?6:14;
  let x=o.x,y=o.y;
  if(b){rx+=6;ry+=b.private?3:b.kind==='garage'?21:7;const ext=b.private?2:b.kind==='garage'?18:3;x-=Math.sin(a)*ext;y+=Math.cos(a)*ext;if(o.destroyed)h*=.24;}
  else if(!mapBuilding(k)){
   rx=r;ry=/truck|cabover/i.test(k)?26:k==='dumpster'?r*.62:k==='bench'?r*.48:k==='statue'||k==='watchtower'?r*.8:r*.6;
   if(k==='bush'||k==='tree')rx=ry=r;
  }
  if(k==='wreck'){const f=iaWreckGeometry(o);rx=f.hx;ry=f.hy;h=13;}
  if(!iaSolarInView(x,y,Math.hypot(rx,ry),h,sun))continue;
  if(opaque)iaSolarAddBounds(x,y,Math.hypot(rx,ry),h,sun);
  if(k==='wreck'){iaSolarWreck(g,o,sun);continue;}
  if(/truck|cabover/i.test(k)){const t=iaParkedTruckParts(o);for(const v of [t,t.trailer])iaSolarBox(g,v.x,v.y,v.a,v.spec.length/2,v.spec.width/2,v===t?37:43,sun);continue;}
  if(k==='tree'){
   // Trunk joins the displaced crown shadow; no fake giant circular trunk.
   const dx=sun.dx*h,dy=sun.dy*h,angle=Math.atan2(dy,dx);
   iaSolarBox(g,x,y,angle,3,r*.16,h,sun);
   iaSolarDisc(g,x+dx,y+dy,r*.97,r*.88,angle);
  }else if(['bush','stump','cone','cactus','dryBush','column'].includes(k)){
   const dx=sun.dx*h,dy=sun.dy*h,angle=Math.atan2(dy,dx),len=Math.hypot(dx,dy);
   iaSolarDisc(g,x+dx*.5,y+dy*.5,rx+len*.5,k==='bush'?ry*.9:rx*.75,angle);
  }else iaSolarBox(g,x,y,a,rx,ry,h,sun);
 }
 for(const o of customRun.map.mailboxes||[]){if(!o.broken&&iaSolarInView(o.x,o.y,10,12,sun)){if(opaque)iaSolarAddBounds(o.x,o.y,12,12,sun);iaSolarBox(g,o.x,o.y,o.a,1.8,1.8,10,sun);const dx=sun.dx*10,dy=sun.dy*10;iaSolarBox(g,o.x+dx,o.y+dy,o.a,8,5,3,sun);}else if(o.broken)for(const p of o.parts||[]){if(p.kind==='letter'||!iaSolarInView(p.x,p.y,10,3,sun))continue;iaSolarBox(g,p.x,p.y,p.a,p.kind==='box'?8:2,p.kind==='box'?5:6,3,sun);}}
 // Unattached arena obstacles are not duplicated by the map-object path.
 for(const o of obstacles){if(o.custom||o.noCollision)continue;const rx=o.hx||o.r,ry=o.hy||o.r;if(iaSolarInView(o.x,o.y,Math.hypot(rx,ry),20,sun)){if(opaque)iaSolarAddBounds(o.x,o.y,Math.hypot(rx,ry),20,sun);iaSolarBox(g,o.x,o.y,o.a||0,rx,ry,20,sun);}}
 g.fillStyle=opaque?'#0f1721':'rgba(15,23,33,'+((.22+.045*q)*sun.strength)+')';g.fill();g.restore();
}
function iaSolarCarShadows(g,list,opaque=false){
 if(!iaSolarEnabled())return;const q=v33Quality('Shadows'),sun=iaSolarLight();if(!q||sun.strength<=.001)return;
 g.save();g.beginPath();
 for(const c of list){if(c.sv32Gone||c.tankerEscaped)continue;const s=c.spec,r=s.length*.5,b=s.width*.5,h=c.truck||c.tanker?40:c.bossTank?33:Math.min(45,20*s.height+5);
  if(c.truck||c.tanker){for(const p of iaTruckShadowShapes(c))if(iaSolarInView(p.x,p.y,p.r,p.height,sun))iaSolarSweep(g,p.pts,p.pts.map(([x,y])=>[x+sun.dx*p.height,y+sun.dy*p.height]));continue;}
  if(!iaSolarInView(c.x,c.y,Math.hypot(r,b),h,sun))continue;
  if(c.bossTank||!modelShapes[s.shape]){iaSolarBox(g,c.x,c.y,c.a,r,b,h,sun);if(c.trailer){const v=c.trailer;iaSolarBox(g,v.x,v.y,v.a,v.spec.length/2,v.spec.width/2,40,sun);}continue;}
  const d=sprungGeometry(c),co=Math.cos(c.a),si=Math.sin(c.a),world=(x,y,z)=>{const p=z?d.project(x,y,z):[x,y];return [c.x+p[0]*co-p[1]*si+sun.dx*z,c.y+p[0]*si+p[1]*co+sun.dy*z];};
  const outline=d.m.outline.map(([x,y])=>dentPoint(x*d.L,y*d.B,c.marks||[]));
  iaSolarSweep(g,outline.map(([x,y])=>world(x,y,0)),outline.map(([x,y])=>world(x,y,d.belt)));
  const rb=d.B*(iaBlueprintRoofWidth[s.shape]??(s.bodyClass==='van'?.86:s.bodyClass==='suv'||s.bodyClass==='wagon'?.73:.65));
  const gb=Math.min(d.B*.94,rb+2),cab=[[d.lo,-gb],[d.hi,-gb],[d.hi,gb],[d.lo,gb]],roof=[[d.rlo,-rb],[d.rhi,-rb],[d.rhi,rb],[d.rlo,rb]];
  iaSolarSweep(g,cab.map(([x,y])=>world(x,y,d.belt)),roof.map(([x,y])=>world(x,y,d.roof)));
  const wh=iaWheelGeometry(c);for(const x of [wh.front,wh.rear])for(const side of [-1,1]){const y=side*(x===wh.front?(wh.frontTrack??wh.track):(wh.rearTrack??wh.track));iaSolarPolygon(g,[[x-wh.len/2,y-wh.w/2],[x+wh.len/2,y-wh.w/2],[x+wh.len/2,y+wh.w/2],[x-wh.len/2,y+wh.w/2]].map(p=>world(...p,0)));}
 }
 g.fillStyle=opaque?'#0f1721':'rgba(15,23,33,'+((.25+.04*q)*sun.strength)+')';g.fill();g.restore();
}
// Opaque union first; a single alpha composite prevents double-dark overlaps.
function iaSolarEraseLights(g,lights,mode){
 g.save();v34SightClip(g);g.globalCompositeOperation='destination-out';
 for(const l of lights){g.save();if(v34BeamClip(g,l,mode)){g.translate(l.x,l.y);g.rotate(l.a);g.globalAlpha=clamp(l.alpha,0,1);const w=Math.tan(l.arc)*l.r*2,tex=l.search?sv712SearchTexture('#000000'):sv32BeamTexture(l.arc,'#000000',l.profile);g.translate(0,-w/2);g.drawImage(tex,0,0,l.r,w);g.drawImage(tex,0,0,l.r,w);}g.restore();}
 g.restore();
}
function iaSolarPrepare(g,list){
 iaSolarMaskReady=false;iaSolarBounds.length=0;if(!iaSolarEnabled())return;
 const q=v33Quality('Shadows'),sun=iaSolarLight();if(!q||sun.strength<=.001)return;
 const scale=Math.min(1,1000/view.w,650/view.h),w=Math.max(1,Math.ceil(view.w*scale)),h=Math.max(1,Math.ceil(view.h*scale)),f=scale/view.dpr,t=g.getTransform(),m=iaSolarMaskTransform={a:t.a*f,b:t.b*f,c:t.c*f,d:t.d*f,e:t.e*f,f:t.f*f};
 function mask(cv){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}const k=cv.getContext('2d');k.setTransform(1,0,0,1,0,0);k.globalAlpha=1;k.globalCompositeOperation='source-over';k.clearRect(0,0,w,h);return k;}
 const o=mask(iaSolarObjects),u=mask(iaSolarUnion);
 o.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);iaSolarMapShadows(o,sun,q,true);
 u.drawImage(iaSolarObjects,0,0);u.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);iaSolarCarShadows(u,list,true);
 const lights=sv32Lights().filter(l=>(l.kind==='head'||l.kind==='bar'||l.kind==='search'||l.search)&&v34DiskMayTouchView(l.x,l.y,l.r*1.05));
 v34BeginPass();try{iaSolarEraseLights(u,lights,'ground');iaSolarEraseLights(o,lights,'full');}finally{v34EndPass();}
 iaSolarOpacity=(.25+.04*q)*sun.strength;iaSolarMaskReady=true;
 g.save();g.setTransform(view.dpr,0,0,view.dpr,0,0);g.globalAlpha=iaSolarOpacity;g.drawImage(iaSolarUnion,0,0,view.w,view.h);g.restore();
}
function iaSolarShadeLayer(g,c){
 if(!iaSolarMayShade(c))return;const t=iaSolarMaskTransform,co=Math.cos(c.a),si=Math.sin(c.a),a=t.a*co+t.c*si,b=t.b*co+t.d*si,cc=-t.a*si+t.c*co,d=-t.b*si+t.d*co,e=t.a*c.x+t.c*c.y+t.e,f=t.b*c.x+t.d*c.y+t.f,det=a*d-b*cc;
 if(Math.abs(det)<1e-8)return;
 g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=iaSolarOpacity;g.transform(d/det,-b/det,-cc/det,a/det,(cc*f-d*e)/det,(b*e-a*f)/det);g.drawImage(iaSolarObjects,0,0);g.restore();
}
function v33CarShadow(g,c){
 const q=v33Quality('Shadows');if(!q)return;if(iaSolarEnabled()){if(iaSolarMaskReady)return;g.save();g.fillStyle='rgba(10,16,23,.13)';if(typeof Path2D==='function')g.fill(iaCarShadowPath(c));else{bodyContour(g,c.spec,c.marks);g.fill();}g.restore();return;}g.save();g.translate(2.5,4);
 let sp=null;
 if(iaOptShadows&&g.globalAlpha===1&&g.globalCompositeOperation==='source-over'){
  const s=c.spec;let damage='clean';if(c.marks?.length){let id=iaShadowIds.get(c);if(!id){id=iaShadowNextId++;iaShadowIds.set(c,id);}damage=id+':'+(c.damageVersion||0)+':'+c.marks.length;}
  const angle=0,scale=iaShadowCameraStable?iaShadowScale():0;if(scale)sp=iaShadowGet('car|'+s.shape+'|'+s.length+'|'+s.width+'|'+q+'|'+damage,scale,s.length/2+20,s.width/2+20,q===3?9:q===2?4:0,sg=>iaCarShadowPaint(sg,c,q),angle);
 }
 if(sp)iaShadowDraw(g,sp);else iaCarShadowPaint(g,c,q);g.restore();
}
function iaObstacleShadowPaint(g,isBox,rx,ry,q,alpha){
 if(q>=2){g.shadowColor='#07101770';g.shadowBlur=q===3?10:5;}
 g.fillStyle='rgba(5,14,20,'+alpha+')';
 if(isBox)g.fillRect(-rx,-ry,rx*2,ry*2);else{g.beginPath();g.ellipse(0,0,rx*1.15,ry*.85,0,0,TAU);g.fill();}
}
function iaObstacleShadow(g,o,sun,q,scale){
 const rx=o.hx||o.r,ry=o.hy||o.r,isBox=!!o.hx,alpha=(.13+q*.055)*(.55+sun*.45);
 g.save();g.translate(o.x+4+9*sun,o.y+5+8*sun);g.rotate(o.a||0);
 let sp=null;
 if(scale&&q>=2){
  // Paint BOTH semi-transparent fill and its shadow into the sprite, not an opaque
  // silhouette with alpha applied afterwards. Preserve source-over composition.
  const a8=Math.round(alpha*64)*4,key='obs|'+Number(isBox)+'|'+rx+'|'+ry+'|'+q+'|'+a8;
  sp=iaShadowGet(key,scale,isBox?rx:rx*1.15,isBox?ry:ry*.85,q===3?10:5,sg=>iaObstacleShadowPaint(sg,isBox,rx,ry,q,a8/255),0);
 }
 if(sp)iaShadowDraw(g,sp);else iaObstacleShadowPaint(g,isBox,rx,ry,q,alpha);g.restore();
}
function v33BodyFinish(g,c,d){const q=v33Quality('Shaders'),r=v33Quality('Reflections');if(!q&&!r)return;const sun=customRun?.survival?v33Sun():.9,wet=customRun?.survival?(customRun.wetness||0):0;
 const {rlo,rhi,B,project,roof}=d;g.save();g.beginPath();for(const [i,x,y] of [[0,rlo,-B*.65],[1,rhi,-B*.65],[2,rhi,B*.65],[3,rlo,B*.65]]){const p=project(x,y,roof);i?g.lineTo(...p):g.moveTo(...p);}g.closePath();g.clip();
 if(q){let p=project(0,-B,roof),t=project(0,B,roof),direct=sun;if(iaSolarEnabled()){const l=iaSolarLight();direct=l.strength;const co=Math.cos(c.a),si=Math.sin(c.a),x=l.sunX*co+l.sunY*si,y=-l.sunX*si+l.sunY*co,mid=(rlo+rhi)/2,span=Math.abs(x)*(rhi-rlo)/2+Math.abs(y)*B*.65;p=project(mid+x*span,y*span,roof);t=project(mid-x*span,-y*span,roof);}const grad=g.createLinearGradient(...p,...t);grad.addColorStop(0,'rgba(244,225,192,'+(.07*q*direct)+')');grad.addColorStop(.4,'rgba(245,250,255,'+(.025*q)+')');grad.addColorStop(1,'rgba(5,18,33,'+(.045*q)+')');g.fillStyle=grad;g.fillRect(-d.L*1.5,-B*2,d.L*3,B*4);}
 if(r>=1){const p=project(rlo,0,roof),t=project(rhi,0,roof),shine=g.createLinearGradient(...p,...t);shine.addColorStop(0,'#d9efff00');shine.addColorStop(.35,'rgba(215,243,255,'+(.04*r+.12*wet)+')');shine.addColorStop(.49,'#e4f6ff00');shine.addColorStop(1,'#e4f6ff00');g.fillStyle=shine;g.fillRect(-d.L*1.5,-B*2,d.L*3,B*4);}g.restore();}
function v33WorldEffects(g,now){const q=v33Quality('Shadows'),ref=v33Quality('Reflections'),shader=v33Quality('Shaders'),sun=customRun?.survival?v33Sun():.9,span=Math.hypot(view.w,view.h)/view.s*.67;
 if(q&&!iaSolarEnabled()&&customRun?.survival&&matchMode==='custom'){g.save();const scale=iaOptShadows&&iaShadowCameraStable&&g.globalAlpha===1&&g.globalCompositeOperation==='source-over'?iaShadowScale():0;for(const o of obstacles){if(o.noCollision||Math.hypot(o.x-view.cx,o.y-view.cy)>span+o.r)continue;iaObstacleShadow(g,o,sun,q,scale);}g.restore();}
 if(ref&&customRun?.survival&&matchMode==='custom'&&(customRun.wetness||0)>.05){g.save();v34SightClip(g);const wet=customRun.wetness;for(const l of sv32Lights()){if(Math.hypot(l.x-view.cx,l.y-view.cy)>span+l.r||!['asphalt','concrete','water'].includes(svSurfaceType(customRun.map,l.x,l.y)))continue;g.save();v34BeamClip(g,l);g.translate(l.x,l.y);g.rotate(l.a);g.globalCompositeOperation='screen';const len=l.r*(.40+ref*.10),w=18+ref*10;g.globalAlpha=wet*ref*.10*l.alpha;g.translate(0,-w);g.drawImage(sv32BeamTexture(l.arc,l.color,l.profile),0,0,len,w*2);g.restore();}g.restore();}
 if(shader>=2&&matchMode==='custom'&&customRun?.survival&&!iaSolarEnabled()){let tw=v33Twilight();if(tw>.05){g.save();g.fillStyle='rgba(239,164,104,'+(.025*shader*tw)+')';g.fillRect(view.cx-span,view.cy-span,span*2,span*2);g.restore();}}
}
function v33StatusIcon(g,c,y){g.save();g.globalAlpha=.4;g.lineWidth=1.6;if(c.v33BlindUntil>clock){g.strokeStyle='#fff';g.beginPath();g.ellipse(0,y,7,3.5,0,0,TAU);g.stroke();g.beginPath();g.arc(0,y,1.8,0,TAU);g.fillStyle='#fff';g.fill();}else{g.fillStyle='#efac37';g.strokeStyle='#ed442c';g.beginPath();g.moveTo(0,y-7);g.lineTo(-7,y+5);g.lineTo(7,y+5);g.closePath();g.fill();g.stroke();g.fillStyle='#2c2020';g.fillRect(-.8,y-3,1.6,5);g.fillRect(-.8,y+3,1.6,1.6);}g.restore();}
// Navigation mesh: inflate real collision footprints, not the tree canopy or imaginary circles.
// A* is computed only on goal changes or after blocked movement.
function v33AssignCounts(m){
 const zones=m.zones.filter(z=>z.faction&&z.faction!=='highway');if(!zones.length)return;
 const roll=iaGameRand(),count=roll<.05?1:roll<.60?svInt(2,6):roll<.85?svInt(7,12):13;
 zones.forEach(z=>z.count=0);const order=zones.slice().sort(()=>iaGameRand()-.5);for(let i=0;i<count;i++)order[i%order.length].count++;
 m.zones=m.zones.filter(z=>!zones.includes(z)||z.count>0);
}
function v33NavGrid(){
 const r=customRun,g=r.v33Nav;if(g&&g.obstacles===obstacles)return g;const step=48,nx=Math.ceil(W/step),ny=Math.ceil(H/step),blocked=new Uint8Array(nx*ny),margin=23;
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if((x+.5)*step<M+margin||(y+.5)*step<M+margin||(x+.5)*step>W-M-margin||(y+.5)*step>H-M-margin)blocked[y*nx+x]=1;
 for(const o of obstacles){if(o.noCollision)continue;const size=o.r+margin+step*.2,ca=Math.cos(o.a||0),sa=Math.sin(o.a||0);
  for(let y=Math.max(0,Math.floor((o.y-size)/step));y<=Math.min(ny-1,Math.floor((o.y+size)/step));y++)for(let x=Math.max(0,Math.floor((o.x-size)/step));x<=Math.min(nx-1,Math.floor((o.x+size)/step));x++){const dx=(x+.5)*step-o.x,dy=(y+.5)*step-o.y;let hit;if(o.hx){const a=Math.abs(dx*ca+dy*sa),b=Math.abs(-dx*sa+dy*ca);hit=Math.hypot(Math.max(a-o.hx,0),Math.max(b-o.hy,0))<margin;}else hit=Math.hypot(dx,dy)<o.r+margin;if(hit)blocked[y*nx+x]=1;}
 }
 return r.v33Nav={step,nx,ny,blocked,obstacles};
}
function v33Cell(g,x,y){return clamp(Math.floor(y/g.step),0,g.ny-1)*g.nx+clamp(Math.floor(x/g.step),0,g.nx-1);}
function v33CellPoint(g,id){return {x:(id%g.nx+.5)*g.step,y:(Math.floor(id/g.nx)+.5)*g.step};}
function v33Nearest(g,x,y,filter=null){let id=v33Cell(g,x,y);if(!g.blocked[id]&&(!filter||filter(v33CellPoint(g,id))))return id;const cx=id%g.nx,cy=Math.floor(id/g.nx);let best=-1,dist=Infinity;
 for(let r=1;r<=18;r++){for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const xx=cx+dx,yy=cy+dy;if(xx<0||yy<0||xx>=g.nx||yy>=g.ny)continue;const i=yy*g.nx+xx;if(g.blocked[i])continue;const p=v33CellPoint(g,i),d=Math.hypot(p.x-x,p.y-y);if(d<dist&&(!filter||filter(p))){dist=d;best=i;}}if(best>=0)return best;}return -1;
}
function v33Line(g,x,y,tx,ty){const dist=Math.hypot(tx-x,ty-y),n=Math.max(1,Math.ceil(dist/(g.step*.36)));for(let i=1;i<=n;i++){const t=i/n;if(g.blocked[v33Cell(g,lerp(x,tx,t),lerp(y,ty,t))])return false;}return true;}
const _v33DX=[1,-1,0,0,1,1,-1,-1],_v33DY=[0,0,1,-1,1,-1,1,-1],_v33DC=[1,1,1,1,1.414,1.414,1.414,1.414];
let _v33Dist=new Float32Array(0),_v33Prev=new Int32Array(0),_v33Seen=new Int32Array(0),_v33Closed=new Int32Array(0),_v33Stamp=0;
let _v33HeapId=new Int32Array(256),_v33HeapF=new Float64Array(256);
let _v33ObsStamp=new Int32Array(0),_v33ObsStampId=0;
function _v33NextObsStamp(){
 const len=obstacles.length;
 if(_v33ObsStamp.length<len)_v33ObsStamp=new Int32Array(Math.max(len,_v33ObsStamp.length*2||64));
 if(++_v33ObsStampId===0x7fffffff){_v33ObsStamp.fill(0);_v33ObsStampId=1;}
 return _v33ObsStampId;
}
function v33Path(g,start,goal){
 if(start<0||goal<0||start===goal)return [];const a=v33CellPoint(g,start),b=v33CellPoint(g,goal);if(v33Line(g,a.x,a.y,b.x,b.y))return [goal];
 const nx=g.nx,ny=g.ny,len=nx*ny,blocked=g.blocked,gx=goal%nx,gy=Math.floor(goal/nx);
 if(_v33Seen.length<len){const cap=Math.max(len,_v33Seen.length*2||1024);_v33Dist=new Float32Array(cap);_v33Prev=new Int32Array(cap);_v33Seen=new Int32Array(cap);_v33Closed=new Int32Array(cap);}
 if(++_v33Stamp===0x7fffffff){_v33Seen.fill(0);_v33Closed.fill(0);_v33Stamp=1;}
 const stamp=_v33Stamp,dist=_v33Dist,prev=_v33Prev,seen=_v33Seen,closed=_v33Closed;
 let hLen=0;
 const push=(id,f)=>{
  if(hLen>=_v33HeapId.length){const cap=_v33HeapId.length*2,ni=new Int32Array(cap),nf=new Float64Array(cap);ni.set(_v33HeapId);nf.set(_v33HeapF);_v33HeapId=ni;_v33HeapF=nf;}
  let at=hLen++;
  while(at){const p=(at-1)>>1;if(_v33HeapF[p]<=f)break;_v33HeapId[at]=_v33HeapId[p];_v33HeapF[at]=_v33HeapF[p];at=p;}
  _v33HeapId[at]=id;_v33HeapF[at]=f;
 };
 const pop=()=>{
  const bestId=_v33HeapId[0];hLen--;
  if(hLen){const lastId=_v33HeapId[hLen],lastF=_v33HeapF[hLen];let at=0;
   while(at*2+1<hLen){let k=at*2+1;if(k+1<hLen&&_v33HeapF[k+1]<_v33HeapF[k])k++;if(_v33HeapF[k]>=lastF)break;_v33HeapId[at]=_v33HeapId[k];_v33HeapF[at]=_v33HeapF[k];at=k;}
   _v33HeapId[at]=lastId;_v33HeapF[at]=lastF;
  }
  return bestId;
 };
 const h0=Math.hypot(start%nx-gx,Math.floor(start/nx)-gy);
 seen[start]=stamp;dist[start]=0;prev[start]=-1;push(start,h0);
 let best=start,bestH=h0,loops=0;
 while(hLen&&loops++<6500){
  const id=pop();if(closed[id]===stamp)continue;closed[id]=stamp;
  const x=id%nx,y=Math.floor(id/nx),curH=Math.hypot(x-gx,y-gy);
  if(curH<bestH){bestH=curH;best=id;}
  if(id===goal){best=goal;break;}
  const baseD=dist[id],row=y*nx;
  for(let di=0;di<8;di++){
   const dx=_v33DX[di],dy=_v33DY[di],xx=x+dx,yy=y+dy;
   if(xx<0||yy<0||xx>=nx||yy>=ny)continue;
   const k=yy*nx+xx;
   if(blocked[k]||closed[k]===stamp||(dx&&dy&&(blocked[row+xx]||blocked[yy*nx+x])))continue;
   const d=baseD+_v33DC[di];
   if(seen[k]===stamp&&d>=dist[k])continue;
   seen[k]=stamp;dist[k]=d;prev[k]=id;
   push(k,d+Math.hypot(xx-gx,yy-gy));
  }
 }
 const path=[];for(let id=best;id!==start&&id>=0;id=prev[id])path.push(id);return path.reverse();
}
// Query the existing collision grid in original obstacle order. Sync before reading
// (spawns can run before the first physics tick or immediately after a map shift).
const _v33ObsCandidates=[];
function _v33QueryObs(x,y,r,sorted=true){
 if(obstacles.length<OBS_GRID_THRESHOLD||!Number.isFinite(r)||r<0)return null;
 syncObstacleGrid();
 const pad=r+1e-6,stamp=_v33NextObsStamp(),out=_v33ObsCandidates;out.length=0;
 const x0=Math.floor((x-pad)/OBS_GRID_SIZE),x1=Math.floor((x+pad)/OBS_GRID_SIZE);
 const y0=Math.floor((y-pad)/OBS_GRID_SIZE),y1=Math.floor((y+pad)/OBS_GRID_SIZE);
 for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
  const bucket=_obsGrid.get(_gridKey(cx,cy));if(!bucket)continue;
  for(let k=0;k<bucket.length;k++){const i=bucket[k];if(_v33ObsStamp[i]===stamp)continue;_v33ObsStamp[i]=stamp;out.push(i);}
 }
 if(sorted&&out.length>1)out.sort(_cmpNum);
 return out;
}
const _v33RaySides=[-.87,0,.87];
function v33Clearance(c,a,range,carsToo=true,except=null){
 const ca=Math.cos(a),sa=Math.sin(a),B=c.spec.width*.48,L=c.spec.length*.48;let hit=range;
 const bx=c.x+ca*L,by=c.y+sa*L,idxs=_v33QueryObs(c.x,c.y,range+L,!iaOptNav),len=idxs?idxs.length:obstacles.length;
 for(let i=0;i<len;i++){
  const o=obstacles[idxs?idxs[i]:i];if(o.noCollision||Math.hypot(o.x-c.x,o.y-c.y)>range+o.r+L)continue;
  for(const side of _v33RaySides){const x=bx-sa*B*side,y=by+ca*B*side;hit=Math.min(hit,svRayHit(o,x,y,ca,sa,hit,false));}
 }
 // distance to world border from front bumper
 if(ca>.001)hit=Math.min(hit,Math.max(0,(W-M-B-bx)/ca));else if(ca<-.001)hit=Math.min(hit,Math.max(0,(M+B-bx)/ca));
 if(sa>.001)hit=Math.min(hit,Math.max(0,(H-M-B-by)/sa));else if(sa<-.001)hit=Math.min(hit,Math.max(0,(M+B-by)/sa));
 if(carsToo)for(const v of cars){if(v===c||v===except||!v.alive)continue;const x=v.x-c.x,y=v.y-c.y,along=x*ca+y*sa;if(along<=0)continue;const lat=Math.abs(x*sa-y*ca),rr=v.spec.width*.55+B;if(lat<rr)hit=Math.min(hit,Math.max(0,along-L-v.spec.length*.38));}
 return hit;
}
function v33NavSteer(c,tx,ty,dt,options={}){
 const g=iaBotNavGrid(c,tx,ty),n=c.v33Nav||(c.v33Nav={at:-Infinity,reverse:0,stuck:0}),speed=Math.hypot(c.vx,c.vy),targetDist=Math.hypot(tx-c.x,ty-c.y),iq=botIQ(),avoid=options.avoidCars!==false;
 if(n.roadOnly!==(g!==v33NavGrid())){n.roadOnly=g!==v33NavGrid();n.path=[];n.at=-Infinity;}if(c.iaReturnRoad){tx=c.iaReturnRoad.x;ty=c.iaReturnRoad.y;}tx=clamp(tx,M+35,W-M-35);ty=clamp(ty,M+35,H-M-35);
 const dest=v33Nearest(g,tx,ty),start=v33Nearest(g,c.x,c.y);
 if(dest<0||start<0)return {gas:0,brake:speed>4?.6:0,steer:0};
 const goal=v33CellPoint(g,dest),blocked=g.blocked[v33Cell(g,c.x,c.y)];
 let point=goal,clear=!blocked&&v33Line(g,c.x,c.y,goal.x,goal.y);
 if(clear){n.path=[];n.goal=dest;point=v33Line(g,c.x,c.y,tx,ty)?{x:tx,y:ty}:goal;}
 else{
  if((n.goal!==dest&&clock-n.at>.7)||!n.path?.length&&clock-n.at>1.3||clock-n.at>3.5||c.v33Contact>n.at&&clock-n.at>.7){n.path=v33Path(g,start,dest);n.goal=dest;n.at=clock;}
  if(blocked)point=v33CellPoint(g,start);
  else{const nx=g.nx,st=g.step;while(n.path?.length){const pid=n.path[0],px=(pid%nx+.5)*st,py=(Math.floor(pid/nx)+.5)*st,dx=c.x-px,dy=c.y-py;if(Math.hypot(dx,dy)<31)n.path.shift();else break;}if(n.path?.length){let index=0;const lim=Math.min(9,n.path.length);for(let i=1;i<lim;i++){const pid=n.path[i],px=(pid%nx+.5)*st,py=(Math.floor(pid/nx)+.5)*st;if(v33Line(g,c.x,c.y,px,py))index=i;else break;}point=v33CellPoint(g,n.path[index]);}else point=v33CellPoint(g,start);}
 }
 let err=angleDiff(Math.atan2(point.y-c.y,point.x-c.x),c.a),look=clamp(65+speed*.6,85,220),front=v33Clearance(c,c.a,look,avoid),left=v33Clearance(c,c.a-.48,look,avoid),right=v33Clearance(c,c.a+.48,look,avoid);
 if(front<look*.65&&Math.abs(err)<.9){if(left>right+15)err-=.56*(1-front/look);else if(right>left+15)err+=.56*(1-front/look);}
 if(speed<14&&targetDist>60)n.stuck+=dt;else n.stuck=Math.max(0,n.stuck-dt*2);
 if(n.reverse<=0&&(n.stuck>1.15||front<11&&speed<16&&Math.abs(err)>.5||c.v33Contact>clock-.3&&speed<12)){const rear=v33Clearance(c,c.a+Math.PI,90,true);if(rear>24){n.reverse=.60+iaGameRand()*.5;n.side=left>right?-1:1;n.stuck=0;}else{n.at=-Infinity;n.stuck=0;}}
 if(n.reverse>0){n.reverse-=dt;if(v33Clearance(c,c.a+Math.PI,42,true)<8){n.reverse=0;return {gas:0,brake:0,steer:0};}return {gas:0,brake:speed>35?.35:.70,steer:clamp(-(Math.sign(err)||n.side||1)*.85,-1,1),handbrake:0,v33Reverse:true};}
 const steer=clamp(err*(1.75+iq*.5)-c.yawRate*.23,-1,1),corner=Math.abs(err),limit=Math.min(options.speed??170,c.spec.speed*.72);
 let desired=limit*(1-clamp(corner/2.3,0,.78));desired=Math.min(desired,Math.sqrt(Math.max(0,front-12)*320));if(options.stop||targetDist<80)desired=Math.min(desired,Math.max(0,(targetDist-20)*1.65));
 const forward=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
 let gas=clamp((desired-speed)/65+.19,0,1),brake=forward>3&&speed>desired+8?clamp((speed-desired)/65,0,.85):0;
 if( desired<8&&speed<8){gas=0;brake=0;}
 return {steer,gas,brake,handbrake:0,boost:false};
}
function v33SafeControl(c,cc,dt){
 if(c.sv32Bigfoot||c.sv32Chupa||c.tanker||c.faction==='highway'||c.v33PanicUntil>clock&&c.v33PanicAction==='mistake')return;
 const speed=Math.hypot(c.vx,c.vy),u=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a),range=clamp(40+speed*.75,52,220);
 if(cc.v33Reverse)return;const front=v33Clearance(c,c.a,range,false);if(front<Math.max(10,u*u/360+11)){cc.gas=0;if(u>4)cc.brake=Math.max(cc.brake||0,.85);else cc.brake=0;}
 if(c.v33BlindUntil>clock){cc.gas=0;cc.brake=u>5?.65:0;}
}
function v33EntryProtected(v,c){return v===player&&customRun?.survival&&customRun.root!==SURV_RANGE&&((customRun.v33GraceUntil||0)>clock||c?.v33Ambush&&Math.hypot(c.x-player.spawn.x,c.y-player.spawn.y)<50*SV32_M);}
function v33BotCanFireAt(c,v){if(c.v33BlindUntil>clock||v33EntryProtected(v,c)||c.v33AmbushWaiting)return false;if(v===player&&c!==player&&(!sv714PlayerSeesBot(c)||!svVisibility(player,c)&&!sv710OccludedCar(c)))return false;if(customRun?.root===SURV_RANGE&&!c.faction&&svWeather()!=='blizzard')return true;return svCanSee(c,v);}
function v33FireClear(c,v){if(!c.faction)return true;const dx=v.x-c.x,dy=v.y-c.y,d=Math.hypot(dx,dy);if(d<1)return false;return !cars.some(a=>a!==c&&a!==v&&a.alive&&a.faction===c.faction&&((a.x-c.x)*dx+(a.y-c.y)*dy)/d>d*.07&&((a.x-c.x)*dx+(a.y-c.y)*dy)/d<d&&Math.abs((a.x-c.x)*dy-(a.y-c.y)*dx)/d<a.spec.width*.64+7);}
// Conservative spawn clearance, independent of the collision broad phase.
function v33SpawnClear(x,y,radius,ignore=null){
 if(x<M+radius||y<M+radius||x>W-M-radius||y>H-M-radius)return false;
 const idxs=_v33QueryObs(x,y,radius,!iaOptNav),len=idxs?idxs.length:obstacles.length;
 for(let i=0;i<len;i++){
  const o=obstacles[idxs?idxs[i]:i];if(o.noCollision)continue;const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy);if(d>o.r+radius)continue;
  if(o.hx){const ca=Math.cos(o.a||0),sa=Math.sin(o.a||0);if(Math.hypot(Math.max(0,Math.abs(dx*ca+dy*sa)-o.hx),Math.max(0,Math.abs(-dx*sa+dy*ca)-o.hy))<radius)return false;}
  else if(d<o.r+radius)return false;
 }
 for(const c of cars)if(c!==ignore&&!(Math.hypot(x-c.x,y-c.y)>=radius+Math.hypot(c.spec.length,c.spec.width)*.5+5))return false;
 return true;
}
function v33FindSpawn(x,y,spec,minDistance,ignore=null){
 const g=v33NavGrid(),radius=Math.hypot(spec.length,spec.width)*.5+4;let best=null,dist=Infinity;
 for(let i=0;i<g.blocked.length;i++){if(g.blocked[i])continue;const p=v33CellPoint(g,i),d=Math.hypot(p.x-x,p.y-y);if(d>=dist||Math.hypot(p.x-player.x,p.y-player.y)<minDistance||!v33SpawnClear(p.x,p.y,radius,ignore))continue;best=p;dist=d;}
 return best;
}
function v33Enter(r,m,saved){
 r.v33Nav=null;r.v33GraceUntil=m.id===SURV_RANGE?0:clock+4;r.v33LastEntry={x:player.x,y:player.y};
 r.v33WeatherWeights??={[svWeather()]:1};
 if(!saved){const g=v33NavGrid();for(const c of cars){if(c===player||!c.alive||c.bossTank||c.tanker||c.sv32Bigfoot||c.sv32Chupa||c.storyParked)continue;c.maxHp=94;c.hp=Math.min(94,c.hp*.94);if(m.id!==SURV_RANGE&&!m.highwayRoute&&!m.sv32Hunt){const dist=Math.hypot(c.x-player.x,c.y-player.y),radius=m.id===SURV_CITY||c.v33Ambush?50*SV32_M:280;const sep=p=>Math.hypot(p.x-player.x,p.y-player.y)>=radius&&cars.every(v=>v===c||v===player||Math.hypot(p.x-v.x,p.y-v.y)>75);if(m.id===SURV_CITY){if(dist<radius||!v33SpawnClear(c.x,c.y,Math.hypot(c.spec.length,c.spec.width)*.5+4,c)){const p=v33FindSpawn(c.x,c.y,c.spec,radius,c);if(p){c.x=p.x;c.y=p.y;c.ai.homeX=p.x;c.ai.homeY=p.y;}}}else if(dist<radius||g.blocked[v33Cell(g,c.x,c.y)]||cars.some(v=>v!==c&&v!==player&&Math.hypot(c.x-v.x,c.y-v.y)<65)){const i=v33Nearest(g,c.x,c.y,sep);if(i>=0){const p=v33CellPoint(g,i);c.x=p.x;c.y=p.y;c.ai.homeX=p.x;c.ai.homeY=p.y;}}if(c.v33Ambush){c.alert=false;c.factionTarget=null;c.lightsOff=true;}}
 if(m.id===SURV_CITY){c.cargo.fill(null);for(const s of Object.keys(c.equipment))if(['weapon','super','armor'].includes(survGet(c,s)?.cat))c.equipment[s]=null;const gun=iaGameRand()<.55?'pistol':'shotgun',slot=gun==='pistol'?'window':'left';c.equipment[slot]=survItem(gun);if(c.equipment[slot].ammo)c.equipment[slot].ammo=Math.min(c.equipment[slot].ammo,gun==='pistol'?5:3);c.cargo[0]=survItem(survGet(c,slot).ammo);if(c.cargo[0])c.cargo[0].n=gun==='pistol'?7:4;survApplySpec(c);}
 }}
 // Prevent an approach to an entry portal from retaining the ambush state.
 for(const c of cars){if(c!==player){c.v33DetectAt=0;c.v33Nav=null;c.v33Encounter=null;c.v33AmbushWaiting=false;c.v33PanicUntil=0;c.v33BlindUntil=0;if(c.factionTarget===player){c.factionTarget=null;c.alert=false;}}}
}
function v33Tactics(c,dt){
 if(c.sv714Law||c.sv714Former||!c.faction||c.faction==='wander'||customRun.root===SURV_RANGE||c.sv32Bigfoot||c.sv32Chupa)return null;
 const p=player,dist=Math.hypot(c.x-p.x,c.y-p.y),fl=c.v33Flare;
 if(c.v33PanicUntil>clock){const a=c.v33PanicAction;if(a==='freeze')return {gas:0,brake:Math.hypot(c.vx,c.vy)>5?.85:0,steer:0};if(a==='reverse')return {gas:0,brake:.72,steer:c.id%2?.6:-.6,v33Reverse:true};if(a==='mistake')return {gas:.48,brake:0,steer:c.id%2?.9:-.9};}
 if(fl&&fl.age<19&&(!c.factionTarget||dist>140)){c.lightsOff=false;return botSteer(c,fl.x,fl.y,dt,{speed:210,stop:true,avoidCars:true});}
 if(!p.alive||v33EntryProtected(p,c)){c.v33AmbushWaiting=false;return null;}
 if(c.v33Encounter&&clock-c.v33Encounter.last>10){c.v33Encounter=null;c.v33AmbushWaiting=false;}
 if((c.v33DetectAt||0)<=clock){c.v33DetectAt=clock+.18+iaGameRand()*.10;c.v33Detect=svCanSee(c,p);}const detects=c.v33Detect;
 if(detects){if(!c.v33Encounter){const roll=iaGameRand();c.v33Encounter={type:roll<.05?'retreat':roll<.25?'ambush':'attack',last:clock,until:clock+7};}else c.v33Encounter.last=clock;}
 const event=c.v33Encounter;if(!event)return null;
 if(event.type==='retreat'&&clock<event.until){c.iaOffroadUntil=clock+1;c.alert=false;c.lightsOff=false;const a=Math.atan2(c.y-p.y,c.x-p.x);return botSteer(c,c.x+Math.cos(a)*500,c.y+Math.sin(a)*500,dt,{speed:190,avoidCars:true});}
 if(event.type==='ambush'&&clock<event.until&&dist>130&&Math.hypot(c.x-p.spawn.x,c.y-p.spawn.y)>50*SV32_M){
  const allies=cars.filter(v=>v!==p&&v.alive&&v.faction===c.faction).sort((a,b)=>a.id-b.id),bait=allies[0]===c;
  if(!bait&&allies.length>1){c.v33AmbushWaiting=true;c.lightsOff=true;const a=Math.atan2(p.y-c.y,p.x-c.x)+(c.id%2?1:-1)*1.45,g=v33NavGrid();
   if(!event.cover){const target={x:c.x+Math.cos(a)*190,y:c.y+Math.sin(a)*190};const i=v33Nearest(g,target.x,target.y,q=>Math.hypot(q.x-p.spawn.x,q.y-p.spawn.y)>50*SV32_M&&svRayBlocked(p.x,p.y,q.x,q.y,true));event.cover=i>=0?v33CellPoint(g,i):null;}
   if(event.cover){if(Math.hypot(c.x-event.cover.x,c.y-event.cover.y)>38)return botSteer(c,event.cover.x,event.cover.y,dt,{speed:105,avoidCars:true,stop:true});return {gas:0,brake:Math.hypot(c.vx,c.vy)>5?.75:0,steer:0};}
  }else{c.v33AmbushWaiting=false;c.lightsOff=false;if(allies.length>1&&dist<330)return {gas:0,brake:Math.hypot(c.vx,c.vy)>5?.75:0,steer:0};}
 }
 c.v33AmbushWaiting=false;if(event.type==='ambush'&&(clock>=event.until||dist<=130)){event.type='attack';c.factionTarget=p;c.alert=true;c.seenAt=clock;c.lastKnown={x:p.x,y:p.y};}return null;
}
function v33LitByLight(c){
 // Lazy call at the original point of use; earlier bots may fire and mutate the world.
 const lights=sv32Lights();for(let i=0;i<lights.length;i++){const l=lights[i],dx=c.x-l.x,dy=c.y-l.y,d=Math.hypot(dx,dy);
  if(!(d>20&&d<l.r*sv79Detection())||l.owner===c)continue;
  const col=l.color;if(col!=='#eaf5ff'&&col!=='#eefaff'&&col!=='#ffe28a'&&col!=='#e9f7ff'&&col!=='#ffd25a'&&col!=='#ff2724')continue;
  if(Math.abs(angleDiff(Math.atan2(dy,dx),l.a))<l.arc*.8&&v34Clear(l.x,l.y,c.x,c.y,l.owner,c))return true;
 }return false;
}
function v33WorldTick(r,dt){
 const w=svWeather();r.v33WeatherWeights??={[w]:1};let sum=0;for(const k of V33_WEATHERS){const x=lerp(r.v33WeatherWeights[k]||0,k===w?1:0,1-Math.exp(-dt/3));r.v33WeatherWeights[k]=x;sum+=x;}if(sum>0)for(const k of V33_WEATHERS)r.v33WeatherWeights[k]/=sum;
 player.spawnShield=Math.max(0,(r.v33GraceUntil||0)-clock);
 if((r.v33PerceptionAt||0)>clock)return;r.v33PerceptionAt=clock+.13;const dark=v33Darkness(),p=player;
 for(const c of cars){if(c===p||!c.alive||!c.faction||c.bossTank)continue;const last=c.v33Lit||false,dist=Math.hypot(c.x-p.x,c.y-p.y),lit=dark>.55&&(iaOptNav?v33LitByLight(c):sv32Lights().some(l=>{const dx=c.x-l.x,dy=c.y-l.y;return Math.hypot(dx,dy)>20&&Math.hypot(dx,dy)<l.r*sv79Detection()&&l.owner!==c&&['#eaf5ff','#eefaff','#ffe28a','#e9f7ff','#ffd25a','#ff2724'].includes(l.color)&&Math.abs(angleDiff(Math.atan2(dy,dx),l.a))<l.arc*.8&&v34Clear(l.x,l.y,c.x,c.y,l.owner,c);}));
 if(dark>.55&&!lit&&c.lightsOff)c.v33Adapted=(c.v33Adapted||0)+.13;else if(!lit)c.v33Adapted=Math.max(0,(c.v33Adapted||0)-.13);
 if(lit&&!last&&c.v33Adapted>2){c.v33BlindUntil=clock+.5;c.v33Adapted=0;}
 c.v33Lit=lit;const surprise=(lit&&!last&&dist<300*sv79Detection()&&p.sv32RevUntil>clock)||(p.sv32ShotUntil>clock&&dist<260*sv79Detection()&&!c.alert)||(p.sv32RevUntil>clock&&dist<200*sv79Detection()&&!c.alert&&sv32SoundFactor(c.x,c.y,p.x,p.y)>.5);
 if(surprise&&sv714PlayerSeesBot(c)&&!c.alert&&dark>.40&&clock>(c.v33PanicCooldown||0)&&iaGameRand()<.55){c.v33PanicCooldown=clock+9;c.v33PanicUntil=clock+.7+iaGameRand()*.6;c.v33PanicAction=svPick(['freeze','reverse','mistake','shot']);if(c.v33PanicAction==='shot'&&!(c.v33BlindUntil>clock)){const slot=['left','right','window'].find(s=>survGet(c,s)?.range);if(slot){c.v33Accidental=true;survFire(c,slot,.15,true);c.v33Accidental=false;}}}
 }
}
// install only once; script runs after all existing extensions and before the settings tab controller.
v33SettingsUI();

function iaSolarWreck(g,o,sun){
 const a=(o.rot||0)*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
 if(iaCarPack==='new'&&o.sv713Wreck==='ambulance'){const v=VEHICLES.ambulance,L=v.length*.5,B=v.width*.5,m=modelShapes.ambulance,cut=L*m.boxFront,center=(cut-L)/2;iaSolarBox(g,o.x+co*center,o.y+si*center,a,(cut+L)/2,B,m.roofHeight,sun);const cab=(cut+L)/2;iaSolarBox(g,o.x+co*cab,o.y+si*cab,a,(L-cut)/2,B*.86,m.cabRoof,sun);return;}
 if(o.sv713Wreck==='ambulance'){iaSolarBox(g,o.x,o.y,a,64,25,23,sun);return;}
 const i=iaWreckVariant(o),v=VEHICLES[IA_WRECK_MODELS[i>>1]],L=v.length/2,B=v.width/2,world=(x,y,z)=>[o.x+x*co-y*si+sun.dx*z,o.y+x*si+y*co+sun.dy*z],sweep=(p,h)=>iaSolarSweep(g,p.map(([x,y])=>world(x,y,0)),p.map(([x,y])=>world(x,y,h)));
 sweep(modelShapes[v.shape].outline.map(([x,y])=>[x*L,y*B]),12);
 const m=modelShapes[v.shape];sweep([[m.roof[0]*L,-B*.65],[m.roof[1]*L,-B*.65],[m.roof[1]*L,B*.65],[m.roof[0]*L,B*.65]],20);
 const door=(side,rear=false)=>{const x=rear?-L*.25:L*.18,y=side*B,l=v.length*.21;sweep([[x,y],[x-l*.55,y+side*l*.83],[x-l*.78,y+side*l*.77],[x-l*.25,y]],12);};
 if(i%2===0){door(-1);if(i===0||i===8)door(1,true);}else{door(1);if(i===3||i===11)door(-1,true);}
}
