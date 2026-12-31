'use strict';
// User maps: one sector is 5×5 paintable cells; geometry is shared by the
// editor and the playable test. Files are local to this browser; JSON is portable.
const MAP_CELL=64,MAP_SECTOR=5,MAP_DB='impact-custom-maps-v1';
const MAP_SURFACES={asphalt:['Асфальт','#414851'],concrete:['Бетон','#858986'],dirt:['Грунт','#90734c'],grass:['Трава','#42643a'],sand:['Песок','#c3ad7d'],fineSand:['Рыхлый песок','#d6bc88'],gravel:['Гравий','#77746e'],mud:['Грязь','#624b36'],snow:['Снег','#ccd9df'],water:['Вода','#386979']};
const MAP_OBJECTS={streetlamp:['Столб освещения',7],bush:['Густой куст',153],bigGarage:['Большой гараж',86],watchtower:['Сторожевая башня',26],dumpster:['Контейнер',26],sign:['Дорожный знак',8],bench:['Скамейка',14],column:['Колонна',24],dozer:['Бульдозер',45],tow:['Эвакуатор',45],stump:['Пень',22],statue:['Памятник',43],tree:['Дерево',27],wreck:['Разбитая машина',45],cone:['Конус',7],barrier:['Барьер',23],box:['Коробка',13],truckBox:['Тягач с фурой',185],truckTank:['Тягач с цистерной',185],caboverBox:['Бескапотный с фурой',165],caboverTank:['Бескапотный с цистерной',165],goal:['Ворота',36],ball:['Мяч',18],tunnel:['Тоннель',36],house1:['Частный дом 1',92],house2:['Частный дом 2',100],house3:['Частный дом 3',104],house4:['Частный дом 4',96],cactus:['Кактус',14],dryBush:['Сухой куст',20],flat1:['Многоквартирный дом 1',64],flat2:['Многоквартирный дом 2',70],flat3:['Многоквартирный дом 3',72],building:['Здание',48],repair:['Хилка',16],boost:['Нитро',16],armor:['Армор',16],spawn:['Старт игрока',12]};
const MAP_ROLES={specStation:'Станция спека',dealer:'Торговец подержанными машинами',none:'Без роли',shop:'Магазин',fuel:'Заправка',camp:'Лагерь',base:'База',admin:'Административное здание',garage:'Гараж',hospital:'Больница',meteo:'Метеостанция',events:'Испытания событий',police:'Полицейский участок'};
const MAP_MODES={survival:'Выживание',annihilation:'Annihilation',deathmatch:'Deathmatch',race:'Гонка',drift:'Дрифт',football:'Футбол',bomb:'Бомба',free:'Свободная езда'};
const uid=()=>Date.now().toString(36)+'-'+iaGameRand().toString(36).slice(2,8);
const meClone=o=>JSON.parse(JSON.stringify(o));
const meClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mapBuilding=k=>k==='bigGarage'||k==='building'||/^house[1-4]$|^flat[1-3]$/.test(k);
const mapDims=m=>({cols:m.sw*5,rows:m.sh*5,w:m.sw*5*MAP_CELL,h:m.sh*5*MAP_CELL});
function blankMap(name='Новая карта',sw=5,sh=5){
 return {id:uid(),name,sw,sh,cells:Array(sw*sh*25).fill('grass'),mode:'survival',physics:'normal',objects:[],zones:[],spawn:null};
}
function validMap(raw){
 if(!raw||typeof raw!=='object')throw Error('Неверный файл карты');
 const sw=meClamp(Math.round(Number(raw.sw)||5),1,8),sh=meClamp(Math.round(Number(raw.sh)||5),1,8),m=blankMap(String(raw.name||'Карта').slice(0,60),sw,sh),d=mapDims(m);
 m.id=String(raw.id||m.id).slice(0,80);m.mode=MAP_MODES[raw.mode]?raw.mode:'survival';m.physics=raw.physics==='drift'?'drift':'normal';
 m.cells=m.cells.map((_,i)=>MAP_SURFACES[raw.cells?.[i]]?raw.cells[i]:raw.cells?.[i]===''?'':'grass');
 const point=o=>({x:meClamp(Number(o.x)||0,0,d.w),y:meClamp(Number(o.y)||0,0,d.h)});
 m.objects=(Array.isArray(raw.objects)?raw.objects:[]).filter(o=>o&&MAP_OBJECTS[o.type]&&o.type!=='spawn').slice(0,1200).map(o=>({id:String(o.id||uid()).slice(0,80),type:o.type,...point(o),rot:meClamp(Number(o.rot)||0,0,359),role:MAP_ROLES[o.role]?o.role:'none',target:String(o.target||'').slice(0,80),name:String(o.name||'').slice(0,60)}));
 m.zones=(Array.isArray(raw.zones)?raw.zones:[]).filter(Boolean).slice(0,80).map(z=>({id:String(z.id||uid()).slice(0,80),...point(z),w:meClamp(Number(z.w)||64,32,d.w),h:meClamp(Number(z.h)||64,32,d.h),count:meClamp(Math.round(Number(z.count)||3),1,12),strength:meClamp(Number(z.strength)||1,.5,3),vision:meClamp(Number(z.vision)||220,80,600)})).map(z=>({...z,w:Math.min(z.w,d.w-z.x),h:Math.min(z.h,d.h-z.y)})).filter(z=>z.w>0&&z.h>0);
 m.spawn=raw.spawn?point(raw.spawn):null;return m;
}
function loadUserMaps(){try{const arr=JSON.parse(coopStorage.getItem(MAP_DB)||'[]');return Array.isArray(arr)?arr.slice(0,40).map(validMap):[];}catch{return [];}}
let userMaps=loadUserMaps(),mapDraft=null,mapEditorActive=false,meTool='brush',meSurface='asphalt',meType='column',meSelected=null,meUndo=[],mePointer=null,meCamera={x:0,y:0,s:1},meDirty=false,meReturn='settings';
const mapEditor=document.createElement('section');mapEditor.id='mapEditor';mapEditor.hidden=true;
mapEditor.innerHTML=`
<div class="me-top"><strong>РЕДАКТОР КАРТ</strong><button id="meNew">Новая</button><button id="meUndo">Отменить</button><button id="meSave" class="me-good">Сохранить</button><button id="meTest" class="me-good">Тест</button><button id="meClose">Назад</button></div>
<div class="me-work"><div class="me-canvas-wrap"><canvas id="meCanvas"></canvas><div class="me-zoom"><button id="meMinus" aria-label="Отдалить"><span class="magnifier">−</span></button><button id="mePlus" aria-label="Приблизить"><span class="magnifier">+</span></button><button id="mePan" aria-pressed="false" title="Перемещать карту">✥</button><button id="meFit">Вся карта</button></div></div>
<aside class="me-side"><label class="me-field">Сохранённые карты<select id="meMaps"></select></label><div class="me-line"><button id="meExport">Экспорт JSON</button><button id="meImport">Импорт</button><input id="meFile" type="file" accept=".json,application/json" hidden></div><label class="me-field">Название<input id="meName" maxlength="60"></label>
<div class="me-line"><label class="me-field">Секторы X<input type="number" id="meWidth" min="1" max="8"></label><label class="me-field">Секторы Y<input type="number" id="meHeight" min="1" max="8"></label><button id="meResize">Размер</button></div><div class="me-info">В секторе 5 × 5 клеток. Яркие линии — границы секторов.</div>
<div class="me-line"><label class="me-field">Режим<select id="meMode"></select></label><label class="me-field">Физика<select id="mePhysics"><option value="normal">Обычная</option><option value="drift">Дрифт</option></select></label></div>
<div class="me-toolgrid me-divider"><button data-metool="brush">Кисть</button><button data-metool="fill">Заливка</button><button data-metool="erase">Ластик</button><button data-metool="object">Объекты</button><button data-metool="select">Выбор</button><button data-metool="delete">Удалить</button><button data-metool="zone">Зона врагов</button><button data-metool="pan">Двигать</button><button id="meSpawn">Точка старта</button></div>
<label class="me-field" id="meSurfaceField">Покрытие<select id="meSurface"></select></label>
<div id="meObjectOptions" hidden><label class="me-field">Объект<select id="meType"></select></label><label class="me-field">Поворот, °<input id="meRot" type="number" min="0" max="359" step="15" value="0"></label><label class="me-field" id="meRoleField">Роль здания<select id="meRole"></select></label><label class="me-field" id="meTargetField">Тоннель ведёт на<select id="meTarget"></select></label><label class="me-field" id="meObjNameField">Название объекта<input id="meObjName" maxlength="60" placeholder="Необязательно"></label><div class="me-info" id="meObjectHint"></div></div>
<div id="meZoneOptions" hidden><label class="me-field">Противники<input id="meZoneCount" type="number" min="1" max="12" value="3"></label><label class="me-field">Сила (×)<input id="meZoneStrength" type="number" min=".5" max="3" step=".1" value="1"></label><label class="me-field">Дальность обзора<input id="meZoneVision" type="number" min="80" max="600" step="20" value="220"></label><div class="me-info">Протяни палец по карте, чтобы выделить зону. Враги реагируют только при обнаружении машины; более слабые отступают.</div></div>
<button id="meDeleteMap">Удалить карту</button>
</aside></div><div class="me-status"><span id="meStatus"></span><span id="meCoords"></span></div>`;
document.body.appendChild(mapEditor);
function meOptions(id,items,value){const el=$(id);el.replaceChildren(...items.map(([k,label])=>{const o=document.createElement('option');o.value=k;o.textContent=label;return o;}));if(items.some(([k])=>k===value))el.value=value;else if(items.length)el.value=items[0][0];}
meOptions('meSurface',Object.entries(MAP_SURFACES).map(([k,v])=>[k,v[0]]),meSurface);
meOptions('meType',Object.entries(MAP_OBJECTS).map(([k,v])=>[k,v[0]]),meType);
meOptions('meRole',Object.entries(MAP_ROLES),'none');meOptions('meMode',Object.entries(MAP_MODES),'survival');
const meCanvas=$('meCanvas'),meG=meCanvas.getContext('2d');
function meMessage(text){$('meStatus').textContent=text;}
function meTargets(value){meOptions('meTarget',[['','Не назначен'],...userMaps.map(m=>[m.id,m.name]),...[['impact','Impact Arena'],['junkyard','Junkyard'],['forest','Лес'],['city','Городская площадь'],['stadium','Стадион'],['oval','Овал'],['eight','Восьмёрка']].map(([k,n])=>['builtin:'+k,n])],value);}
function meList(){const entries=userMaps.map(m=>[m.id,m.name]);if(mapDraft&&!userMaps.some(m=>m.id===mapDraft.id))entries.unshift([mapDraft.id,mapDraft.name+' (черновик)']);meOptions('meMaps',entries.length?entries:[['','Нет сохранённых карт']],mapDraft?.id);meTargets($('meTarget').value);}
function meStore(){try{coopStorage.setItem(MAP_DB,JSON.stringify(userMaps));return true;}catch{meMessage('Не удалось сохранить: хранилище заполнено. Экспортируй JSON.');return false;}}
function saveUserMap(){
 if(!mapDraft)return false;mapDraft.name=$('meName').value.trim().slice(0,60)||'Новая карта';const i=userMaps.findIndex(m=>m.id===mapDraft.id),prev=userMaps.slice();
 if(i<0&&userMaps.length>=40){meMessage('Лимит 40 карт. Экспортируй и удали одну.');return false;}
 if(i>=0)userMaps[i]=meClone(mapDraft);else userMaps.push(meClone(mapDraft));
 if(!meStore()){userMaps=prev;return false;}meDirty=false;meList();meMessage('Сохранено на этом устройстве');return true;
}
function meHistory(){if(!mapDraft)return;meUndo.push(meClone(mapDraft));if(meUndo.length>25)meUndo.shift();meDirty=true;}
function meLoad(m){mapDraft=meClone(m);meUndo=[];meDirty=false;meSelected=null;$('meName').value=m.name;$('meWidth').value=m.sw;$('meHeight').value=m.sh;$('meMode').value=m.mode;$('mePhysics').value=m.physics;meList();meFit();meToolUpdate();}
function openMapEditor(from='settings'){if(mapEditorActive)return;if(typeof customRun!=='undefined'&&customRun){exitCustomTest();return;}meReturn=from;clearInput();mapEditorActive=true;mapEditor.hidden=false;$('settingsOverlay').hidden=true;$('overlay').hidden=true;if(!mapDraft)meLoad(userMaps[0]||blankMap());else {meList();meFit();meToolUpdate();}meMessage('Выбери инструмент и рисуй пальцем');}
function closeMapEditor(){if(!mapEditorActive)return;if(meDirty&&!saveUserMap())return;mapEditorActive=false;mapEditor.hidden=true;mePointer=null;clearInput();if(meReturn==='settings'&&settingsOpen)$('settingsOverlay').hidden=false;else $('overlay').hidden=false;}
$('mapEditorOpen').onclick=()=>openMapEditor();$('meClose').onclick=closeMapEditor;$('meSave').onclick=saveUserMap;
$('meNew').onclick=()=>{if(meDirty&&!saveUserMap())return;meLoad(blankMap('Карта '+(userMaps.length+1)));meDirty=true;meMessage('Новая карта');};
$('meMaps').onchange=e=>{const m=userMaps.find(m=>m.id===e.target.value);if(m&&(!meDirty||saveUserMap()))meLoad(m);};
$('meUndo').onclick=()=>{if(!meUndo.length){meMessage('Нечего отменять');return;}mapDraft=meUndo.pop();meDirty=true;meSelected=null;$('meName').value=mapDraft.name;$('meWidth').value=mapDraft.sw;$('meHeight').value=mapDraft.sh;$('meMode').value=mapDraft.mode;$('mePhysics').value=mapDraft.physics;meToolUpdate();meDraw();};
$('meName').onchange=e=>{meHistory();mapDraft.name=e.target.value.trim()||'Карта';};
$('meMode').onchange=e=>{meHistory();mapDraft.mode=e.target.value;};$('mePhysics').onchange=e=>{meHistory();mapDraft.physics=e.target.value;};
$('meResize').onclick=()=>{meHistory();const old=mapDims(mapDraft),cells=mapDraft.cells;mapDraft.sw=meClamp(Math.round(Number($('meWidth').value)||1),1,8);mapDraft.sh=meClamp(Math.round(Number($('meHeight').value)||1),1,8);const d=mapDims(mapDraft);mapDraft.cells=Array.from({length:d.cols*d.rows},(_,i)=>{const x=i%d.cols,y=Math.floor(i/d.cols);return x<old.cols&&y<old.rows?cells[y*old.cols+x]:'grass';});mapDraft.objects=mapDraft.objects.filter(o=>o.x<d.w&&o.y<d.h);mapDraft.zones=mapDraft.zones.filter(z=>z.x<d.w&&z.y<d.h).map(z=>({...z,w:Math.min(z.w,d.w-z.x),h:Math.min(z.h,d.h-z.y)}));if(mapDraft.spawn&&(mapDraft.spawn.x>d.w||mapDraft.spawn.y>d.h))mapDraft.spawn=null;$('meWidth').value=mapDraft.sw;$('meHeight').value=mapDraft.sh;meFit();};
$('meDeleteMap').onclick=()=>{if(!mapDraft||!confirm('Удалить карту «'+mapDraft.name+'»?'))return;const prev=userMaps;userMaps=userMaps.filter(m=>m.id!==mapDraft.id);if(!meStore()){userMaps=prev;return;}meLoad(userMaps[0]||blankMap());meMessage('Карта удалена');};
$('meExport').onclick=()=>{if(!mapDraft)return;mapDraft.name=$('meName').value.trim()||'Карта';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(mapDraft,null,2)],{type:'application/json'}));a.download=mapDraft.name.replace(/[^\p{L}\p{N}_-]+/gu,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('meImport').onclick=()=>$('meFile').click();$('meFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>2000000)throw Error('Файл слишком большой');if(meDirty&&!saveUserMap())return;const m=validMap(JSON.parse(await f.text()));m.id=uid();meLoad(m);meDirty=true;saveUserMap();}catch(err){meMessage('Импорт: '+err.message);}finally{e.target.value='';}};
function meSelectedObject(){return meSelected?.kind==='object'?mapDraft.objects.find(o=>o.id===meSelected.id):null;}
function meSelectedZone(){return meSelected?.kind==='zone'?mapDraft.zones.find(z=>z.id===meSelected.id):null;}
function meToolUpdate(){
 $('mePan').classList.toggle('me-active',meTool==='pan');$('mePan').setAttribute('aria-pressed',String(meTool==='pan'));meCanvas.style.cursor=meTool==='pan'?'grab':'crosshair';
 document.querySelectorAll('[data-metool]').forEach(b=>b.classList.toggle('me-active',b.dataset.metool===meTool));
 const o=meSelectedObject(),z=meSelectedZone(),type=o?.type||meType,isObj=meTool==='object'||meTool==='select'&&!!o;
 $('meSurfaceField').hidden=!['brush','fill'].includes(meTool);$('meObjectOptions').hidden=!isObj;$('meZoneOptions').hidden=meTool!=='zone'&&!(meTool==='select'&&z);
 $('meRoleField').hidden=!mapBuilding(type);$('meTargetField').hidden=type!=='tunnel';$('meObjNameField').hidden=!mapBuilding(type)&&type!=='tunnel';
 $('meObjectHint').textContent=type==='spawn'?'Точка старта для тестовой езды.':type==='tunnel'?'Тоннель активируется при въезде.':mapBuilding(type)?'Укажи роль. Маркер появится рядом со зданием.':'Нажми на карту, чтобы разместить.';
 if(o){$('meType').value=o.type;$('meRot').value=o.rot;$('meRole').value=o.role;$('meObjName').value=o.name;meTargets(o.target);}else $('meType').value=meType;
 if(z){$('meZoneCount').value=z.count;$('meZoneStrength').value=z.strength;$('meZoneVision').value=z.vision;}
 meDraw();
}
document.querySelectorAll('[data-metool]').forEach(b=>b.onclick=()=>{meTool=b.dataset.metool;meSelected=null;meToolUpdate();});
$('meSpawn').onclick=()=>{meTool='object';meType='spawn';meSelected=null;meToolUpdate();};$('meSurface').onchange=e=>meSurface=e.target.value;
$('meType').onchange=e=>{const o=meSelectedObject();meType=e.target.value;if(o&&meType!=='spawn'){meHistory();o.type=meType;if(!mapBuilding(o.type))o.role='none';}meToolUpdate();};
for(const [id,key] of [['meRot','rot'],['meRole','role'],['meTarget','target'],['meObjName','name']])$(id).onchange=e=>{const o=meSelectedObject();if(o){meHistory();o[key]=key==='rot'?meClamp(Number(e.target.value)||0,0,359):e.target.value;meDraw();}};
for(const [id,key,min,max] of [['meZoneCount','count',1,12],['meZoneStrength','strength',.5,3],['meZoneVision','vision',80,600]])$(id).onchange=e=>{const z=meSelectedZone();if(z){meHistory();z[key]=meClamp(Number(e.target.value)||min,min,max);if(key==='count')z[key]=Math.round(z[key]);meDraw();}};
function meFit(){if(!mapDraft)return;const r=meCanvas.getBoundingClientRect(),d=mapDims(mapDraft);if(r.width<1||r.height<1)return;meCamera.s=Math.max(.04,Math.min((r.width-24)/d.w,(r.height-24)/d.h));meCamera.x=(r.width-d.w*meCamera.s)/2;meCamera.y=(r.height-d.h*meCamera.s)/2;meDraw();}
function meZoom(f,x,y){const r=meCanvas.getBoundingClientRect();x??=r.width/2;y??=r.height/2;const old=meCamera.s,s=meClamp(old*f,.035,2.5);meCamera.x=x-(x-meCamera.x)*s/old;meCamera.y=y-(y-meCamera.y)*s/old;meCamera.s=s;meDraw();}
let mePreviousTool='brush';$('mePan').onclick=()=>{if(meTool==='pan')meTool=mePreviousTool;else{mePreviousTool=meTool;meTool='pan';}mePointer=null;meToolUpdate();};$('mePlus').onclick=()=>meZoom(1.35);$('meMinus').onclick=()=>meZoom(1/1.35);$('meFit').onclick=meFit;
meCanvas.addEventListener('wheel',e=>{e.preventDefault();const r=meCanvas.getBoundingClientRect();meZoom(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top);},{passive:false});
addEventListener('resize',()=>{if(mapEditorActive)meFit();});
function mePaint(x,y,value){const d=mapDims(mapDraft),cx=Math.floor(x/MAP_CELL),cy=Math.floor(y/MAP_CELL);if(cx>=0&&cy>=0&&cx<d.cols&&cy<d.rows)mapDraft.cells[cy*d.cols+cx]=value;}
function meFill(x,y){const {cols,rows}=mapDims(mapDraft),cx=Math.floor(x/MAP_CELL),cy=Math.floor(y/MAP_CELL);if(cx<0||cy<0||cx>=cols||cy>=rows)return;const i=cy*cols+cx,arr=mapDraft.cells,old=arr[i];if(old===meSurface)return;const stack=[i];arr[i]=meSurface;while(stack.length){const n=stack.pop();for(const q of [n%cols>0?n-1:-1,n%cols<cols-1?n+1:-1,n>=cols?n-cols:-1,n+cols<arr.length?n+cols:-1])if(q>=0&&arr[q]===old){arr[q]=meSurface;stack.push(q);}}}
function meHit(x,y){const o=[...mapDraft.objects].reverse().find(o=>Math.hypot(o.x-x,o.y-y)<MAP_OBJECTS[o.type][1]+10/meCamera.s);if(o)return {kind:'object',id:o.id};if(mapDraft.spawn&&Math.hypot(mapDraft.spawn.x-x,mapDraft.spawn.y-y)<18/meCamera.s)return {kind:'spawn'};const z=[...mapDraft.zones].reverse().find(z=>x>=z.x&&y>=z.y&&x<=z.x+z.w&&y<=z.y+z.h);return z?{kind:'zone',id:z.id}:null;}
function mePosition(e){const r=meCanvas.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;return {px,py,x:(px-meCamera.x)/meCamera.s,y:(py-meCamera.y)/meCamera.s};}
meCanvas.addEventListener('pointerdown',e=>{if(mePointer)return;e.preventDefault();try{meCanvas.setPointerCapture(e.pointerId);}catch{}const p=mePosition(e),d=mapDims(mapDraft);mePointer={...p,id:e.pointerId,startX:p.x,startY:p.y,lastX:p.x,lastY:p.y};if(meTool==='pan')return;if(p.x<0||p.y<0||p.x>=d.w||p.y>=d.h){mePointer=null;return;}
 if(meTool==='select'){meSelected=meHit(p.x,p.y);meToolUpdate();if(meSelectedObject()||meSelected?.kind==='spawn'){meHistory();mePointer.moving=true;}return;}
 meHistory();
 if(meTool==='brush'||meTool==='erase')mePaint(p.x,p.y,meTool==='erase'?'':meSurface);
 else if(meTool==='fill')meFill(p.x,p.y);
 else if(meTool==='object'){if(meType==='spawn')mapDraft.spawn={x:p.x,y:p.y};else mapDraft.objects.push({id:uid(),type:meType,x:p.x,y:p.y,rot:meClamp(Number($('meRot').value)||0,0,359),role:mapBuilding(meType)?$('meRole').value:'none',target:meType==='tunnel'?$('meTarget').value:'',name:$('meObjName').value.trim()});}
 else if(meTool==='delete'){const hit=meHit(p.x,p.y);if(hit?.kind==='object')mapDraft.objects=mapDraft.objects.filter(o=>o.id!==hit.id);else if(hit?.kind==='spawn')mapDraft.spawn=null;else if(hit?.kind==='zone')mapDraft.zones=mapDraft.zones.filter(z=>z.id!==hit.id);}
 meDraw();
});
meCanvas.addEventListener('pointermove',e=>{const p=mePosition(e);$('meCoords').textContent='Сектор '+(Math.floor(p.x/(MAP_CELL*5))+1)+' : '+(Math.floor(p.y/(MAP_CELL*5))+1);if(!mePointer||mePointer.id!==e.pointerId)return;const q=mePointer,d=mapDims(mapDraft);
 if(meTool==='pan'){meCamera.x+=p.px-q.px;meCamera.y+=p.py-q.py;q.px=p.px;q.py=p.py;}
 else if(meTool==='brush'||meTool==='erase'){const steps=Math.max(1,Math.ceil(Math.hypot(p.x-q.lastX,p.y-q.lastY)/(MAP_CELL*.3)));for(let i=0;i<=steps;i++)mePaint(q.lastX+(p.x-q.lastX)*i/steps,q.lastY+(p.y-q.lastY)*i/steps,meTool==='erase'?'':meSurface);}
 else if(meTool==='select'&&q.moving){const o=meSelectedObject()||(meSelected?.kind==='spawn'?mapDraft.spawn:null);if(o){o.x=meClamp(o.x+p.x-q.lastX,0,d.w);o.y=meClamp(o.y+p.y-q.lastY,0,d.h);}}
 q.lastX=p.x;q.lastY=p.y;meDraw();
});
function meEnd(e){if(!mePointer||mePointer.id!==e.pointerId)return;const p=mePointer;mePointer=null;if(meTool==='zone'){const d=mapDims(mapDraft),x=meClamp(Math.min(p.startX,p.lastX),0,d.w-32),y=meClamp(Math.min(p.startY,p.lastY),0,d.h-32),w=meClamp(Math.abs(p.lastX-p.startX),32,d.w-x),h=meClamp(Math.abs(p.lastY-p.startY),32,d.h-y);mapDraft.zones.push({id:uid(),x,y,w,h,count:meClamp(Math.round(Number($('meZoneCount').value)||3),1,12),strength:meClamp(Number($('meZoneStrength').value)||1,.5,3),vision:meClamp(Number($('meZoneVision').value)||220,80,600)});}meDraw();}
meCanvas.addEventListener('pointerup',meEnd);meCanvas.addEventListener('pointercancel',e=>{if(mePointer?.id===e.pointerId){mePointer=null;meDraw();}});
function mapMarker(o){if(o.role==='fuel'&&customRun?.survival)return {x:o.x,y:o.y};const a=(o.rot||0)*Math.PI/180,r=typeof sv711MarkerDistance==='function'?sv711MarkerDistance(o):MAP_OBJECTS[o.type][1]+42,m=mapEditorActive?mapDraft:typeof customRun!=='undefined'?customRun?.map:null,d=m&&!m.builtin?mapDims(m):{w:W,h:H};for(const off of [0,Math.PI,Math.PI/2,-Math.PI/2]){const t=a+off,x=o.x-Math.sin(t)*r,y=o.y+Math.cos(t)*r;if(x>M+16&&y>M+16&&x<d.w-M-16&&y<d.h-M-16)return {x,y};}return {x:clamp(o.x-Math.sin(a)*r,M+16,d.w-M-16),y:clamp(o.y+Math.cos(a)*r,M+16,d.h-M-16)};}
function paintMapCell(g,k,x,y){const col=MAP_SURFACES[k]?.[1];g.fillStyle=col||'#223039';g.fillRect(x,y,MAP_CELL+.2,MAP_CELL+.2);if(k==='grass'&&typeof sv710Grass==='function')sv710Grass(g,x,y,MAP_CELL,MAP_CELL);if(k==='water'||k==='mud'){const seed=(x*7+y*13)%19;g.fillStyle=k==='water'?'#649ca644':'#30281c44';g.beginPath();g.ellipse(x+32+(seed-9),y+33,25,17,seed*.1,0,Math.PI*2);g.fill();g.strokeStyle=k==='water'?'#9bc1c744':'#90725355';g.lineWidth=1.2;g.beginPath();g.moveTo(x+12,y+17);g.lineTo(x+39,y+16);g.stroke();}}
const IA_WRECK_MODELS=['caprice','squire','coupe','206','pickup','van'];
const IA_WRECK_PAINT=['#645a4f','#6e7362','#697183','#765e51','#697373','#82776c','#756b61','#786c59','#7a5652','#636c64','#8a7b57','#777d79'];
const iaWreckSprites=new Map();
function iaWreckVariant(o){
 if(Number.isInteger(o.wreckVariant)&&o.wreckVariant>=0&&o.wreckVariant<12)return o.wreckVariant;
 return ((Math.imul(Math.round(o.x),73856093)^Math.imul(Math.round(o.y),19349663))>>>0)%12;
}
function iaWreckGeometry(o){
 if(o.sv713Wreck==='ambulance')return {hx:64,hy:25};
 const i=iaWreckVariant(o),v=VEHICLES[IA_WRECK_MODELS[i>>1]];
 return {hx:v.length*.5+5,hy:v.width*.5+v.length*.19};
}
function iaDrawWreck(g,o){
 const i=iaWreckVariant(o),v=VEHICLES[IA_WRECK_MODELS[i>>1]],burnt=o.sv713Wreck==='burnt',key=i+':'+burnt;
 let sprite=iaWreckSprites.get(key);
 if(!sprite){
  const L=v.length*.5,B=v.width*.5,co=burnt?'#30312e':IA_WRECK_PAINT[i],rng=seededRandom(829249+i*4709),canvas=document.createElement('canvas'),w=Math.ceil(v.length+18),h=Math.ceil(v.width+v.length*.6+12);
  canvas.width=w*2;canvas.height=h*2;const q=canvas.getContext('2d');q.translate(w,h);q.scale(2,2);
  const marks=[];for(let k=0;k<5;k++){const side=k%2?1:-1,front=k>=3;
   const m={x:front?side*(L-2):(rng()-.5)*L*1.4,y:front?(rng()-.5)*B*1.4:side*(B-1),nx:front?-side:0,ny:front?0:-side,angle:front?Math.PI/2:0,severity:.68+rng()*.32,dent:5+rng()*4,w:28+rng()*15,h:14+rng()*10,seed:Math.floor(rng()*0xffffffff),paint:co};marks.push(m);
  }
  paintVehicle(q,v,co,6,true,false,false,false,marks,false);
  function polygon(pts,color,stroke='#262725'){q.beginPath();pts.forEach(([x,y],j)=>j?q.lineTo(x,y):q.moveTo(x,y));q.closePath();q.fillStyle=color;q.fill();q.strokeStyle=stroke;q.lineWidth=1.2;q.stroke();}
  // Exposed interior and hinged, bent outer panel.
  function lid(front){const s=front?1:-1,x=s*L*.59; q.fillStyle='#23292a';q.fillRect(s>0?x:-L+3,-B*.72,L*.37,B*1.44);
   if(front){q.fillStyle='#575d58';q.fillRect(x+L*.06,-B*.43,L*.19,B*.86);q.fillStyle='#2a3131';for(let j=0;j<3;j++)q.fillRect(x+L*.08+j*L*.047,-B*.4,2,B*.8);}
   else {q.fillStyle='#4d4941';q.fillRect(-L+5,-B*.58,L*.2,B*1.16);}
   polygon([[x,-B*.85],[x+s*L*.16,-B*.69],[x+s*L*.20,B*.58],[x,B*.85]],co);
  }
  function door(side,rear=false){const x=rear?-L*.25:L*.18,y=side*B,a=v.length*.21;
   polygon([[x,y-side*3],[x-a,y-side*3],[x-a*.92,y+side*2],[x,y+side*2]],'#202727');
   polygon([[x,y],[x-a*.55,y+side*a*.83],[x-a*.78,y+side*a*.77],[x-a*.25,y]],co);
   q.strokeStyle='#a0adac';q.lineWidth=1.2;q.beginPath();q.moveTo(x-a*.08,y+side*2);q.lineTo(x-a*.52,y+side*a*.65);q.stroke();
  }
  if(i%2===0){lid(true);door(-1);if(i===0||i===8)door(1,true);}else{lid(false);door(1);if(i===3||i===11)door(-1,true);}
  if(burnt){q.fillStyle='#211e1890';q.beginPath();q.ellipse(0,0,L*.62,B*.78,0,0,Math.PI*2);q.fill();}
  sprite={canvas,w,h};iaWreckSprites.set(key,sprite);
 }
 g.drawImage(sprite.canvas,-sprite.w/2,-sprite.h/2,sprite.w,sprite.h);
}
function paintMapObject(g,o,label=false){
 if(o.sv716Welcome){sv716DrawWelcome(g,o);return;}
 if(o.sv716Rocket){sv716DrawRocket(g,o);return;}
 if(o.sv717Black){g.save();g.translate(o.x,o.y);g.fillStyle='#100f15';g.fillRect(-78,-60,156,120);g.fillStyle='#241e28';g.fillRect(-78,-60,156,60);g.strokeStyle='#48404a';g.strokeRect(-78,-60,156,120);g.fillStyle='#351a22';g.fillRect(-10,40,20,20);g.restore();return;}

 if(o.iaRail){g.save();g.translate(o.x,o.y);g.rotate((o.rot||0)*Math.PI/180);const l=o.iaRail;for(let x=-l/2+6;x<l/2;x+=35){g.fillStyle='#555c60';g.fillRect(x-2,-5,4,10);}g.fillStyle='#757e81';g.fillRect(-l/2,-3,l,6);g.fillStyle='#b4b9b8';g.fillRect(-l/2,-3,l,1.5);g.fillStyle='#414a4e';g.fillRect(-l/2,1,l,1.7);g.restore();return;}
 if(/^(truck|cabover)(Box|Tank)$/.test(o.type)){drawHighwayTruck(g,iaParkedTruckParts(o));return;}
 if(typeof sv25PaintBuilding==='function'&&sv25PaintBuilding(g,o,label))return;
 const kind=o.type,r=MAP_OBJECTS[kind]?.[1]||20,a=(o.rot||0)*Math.PI/180;g.save();g.translate(o.x,o.y);g.rotate(a);
 const box=(x,y,w,h,c,stroke='#19272c')=>{g.fillStyle=c;g.fillRect(x,y,w,h);if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.strokeRect(x,y,w,h);}};
 const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
 if(mapBuilding(kind)){
  const n=Number(kind.slice(-1))||1,w=r*1.58*sv713BuildingScale(o),h=r*1.24*sv713BuildingScale(o);if(settings.gfxShadows!==false&&!(typeof iaSolarEnabled==='function'&&iaSolarEnabled()&&!label))box(-w/2+6,-h/2+7,w,h,'#18242a88',null);box(-w/2,-h/2,w,h,['#8a674c','#a1a39b','#746b60','#778b87'][n-1]||'#827c73');
  if(kind.startsWith('flat')||kind==='building'){box(-w/2+5,-h/2+5,w-10,h-10,'#626a6a');for(let x=-w/2+9;x<w/2-8;x+=17)box(x,-h/2+9,9,7,'#b7ccd0',null);box(-9,-7,18,14,'#a4aca7');}
  else{g.fillStyle=['#a45642','#677b83','#73694a','#605f69'][n-1];g.beginPath();g.moveTo(-w/2,-h/2);g.lineTo(w/2,-h/2);g.lineTo(w/2,0);g.lineTo(-w/2,0);g.closePath();g.fill();g.fillStyle='#212b3255';g.fillRect(-w/2,0,w,h/2);box(w*.19,-h*.29,12,16,'#c2b8ac');g.strokeStyle='#272b2c99';g.lineWidth=3;g.beginPath();g.moveTo(-w/2,0);g.lineTo(w/2,0);g.stroke();box(-w*.14,h*.36,w*.28,h*.19,'#8c8b79');box(-w*.055,h*.40,w*.11,h*.12,'#594e43');for(const x of [-w*.33,w*.22])box(x,h*.39,w*.12,h*.08,'#a8c1c5','#514d45');}
 }else if(kind==='tunnel'){if(customRun?.map?.sv32Hunt||o.target?.startsWith('sv-hunt-')){box(-r,-r*.78,r*2,r*1.56,'#909c9f');box(-r*.78,-r*.56,r*1.56,r*1.12,'#172027');g.strokeStyle='#e6d1a2';g.lineWidth=3;g.strokeRect(-r*.92,-r*.64,r*1.84,r*1.28);for(let y=-r*.45;y<r*.5;y+=14)box(-r*.66,y,7,5,'#e7c366',null);}else sv712TunnelArt(g,o);}
 else if(['repair','boost','armor'].includes(kind)){disc(0,0,r+4,'#1a3433');box(-r,-r,r*2,r*2,kind==='repair'?'#1e6a4a':kind==='boost'?'#876021':'#576d8d');g.fillStyle='#e9f8ec';g.textAlign='center';g.textBaseline='middle';g.font='bold 23px system-ui';g.fillText(kind==='repair'?'+':kind==='boost'?'ϟ':'A',0,0);}
 else if(kind==='cactus'||kind==='dryBush'){g.lineCap='round';g.strokeStyle=kind==='cactus'?'#4c7650':'#776849';g.lineWidth=kind==='cactus'?7:2;g.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.85,Math.sin(a)*r*.85);}g.stroke();disc(0,0,kind==='cactus'?5:3,'#676444');}
 else if(kind==='tree'){if(settings.gfxShadows!==false&&!(typeof iaSolarEnabled==='function'&&iaSolarEnabled()&&!label))disc(5,5,r+4,'#1d3025');disc(0,0,r,'#284a31');for(let n=0;n<5;n++)disc(Math.cos(n*1.25)*r*.38,Math.sin(n*1.25)*r*.38,r*.62,n%2?'#446f3c':'#365e33');}
 else if(kind==='streetlamp'){disc(0,0,5,'#343a39');box(-2,-2,4,4,'#89948b');box(-1,-1,15,2.5,'#616c64');box(11,-3,8,6,'#b5b6a2');box(13,-2,5,4,'#ffdc87',null);}
 else if(kind==='stump'){disc(0,0,r,'#5c462e');disc(0,0,r*.8,'#b99055');g.strokeStyle='#705432';g.lineWidth=2;for(let k=.25;k<.8;k+=.2){g.beginPath();g.arc(0,0,r*k,0,Math.PI*2);g.stroke();}}
 else if(kind==='dozer'||kind==='tow'){box(-r,-r*.45,2*r,r*.9,'#292e2c');box(-r*.87,-r*.6,r*1.74,r*.25,'#242b2d');box(-r*.87,r*.35,r*1.74,r*.25,'#242b2d');box(-r*.7,-r*.34,r*1.4,r*.68,'#c99b36');box(0,-r*.27,r*.57,r*.54,'#42616b');box(r*.78,-r*.7,9,r*1.4,'#a88948');}
 else if(['truckBox','truckTank','caboverBox','caboverTank'].includes(kind)){
 const tank=kind.endsWith('Tank'),cab=kind.startsWith('cabover'),B=26,C=cab?86:112;
 box(r-C-13,-6,18,12,'#566167');box(-r,-B,2*r-C-11,B*2,'#79878d');if(tank){g.fillStyle='#c4d1d4';g.beginPath();g.roundRect(-r+3,-B+3,2*r-C-18,B*2-6,15);g.fill();for(let i=0;i<5;i++)box(-r+25+i*(2*r-C-40)/5,-B+4,3,B*2-8,'#66747b',null);}else box(-r+2,-B+2,2*r-C-15,B*2-4,'#c0c3b9');box(r-C,-B,C,B*2,cab?'#8b6d54':'#78878e');box(r-(cab?22:C*.56),-B+2,14,B*2-4,'#19323d');g.fillStyle='#e3e8dd';g.fillRect(r-3,-B+3,3,6);g.fillRect(r-3,B-9,3,6);
 }
 else if(kind==='wreck'){if(o.sv713Wreck==='ambulance'){if(iaPackParkingAmbulance(g)){}else{box(-r,-r*.55,r*2,r*1.1,'#e2e4df');box(r*.18,-r*.45,r*.35,r*.9,'#34505c');box(-r*.6,-r*.13,r*.6,r*.26,'#c45449',null);box(-r*.42,-r*.30,r*.22,r*.6,'#c45449',null);box(-r-19,-r*.56,19,5,'#e4e7de');box(-r-19,r*.42,19,5,'#e4e7de');}}else{iaDrawWreck(g,o);}}
 else if(kind==='cone'){disc(0,0,r+2,'#343635');disc(0,0,r,'#ee8c35');disc(0,0,r*.55,'#e7e7d9');disc(0,0,r*.25,'#f3943c');}
 else if(kind==='statue'){box(-r*.8,-r*.8,r*1.6,r*1.6,'#8c9c98');box(-r*.45,-r*.45,r*.9,r*.9,'#55736a');disc(0,-r*.27,r*.25,'#79918a');}
 else if(kind==='ball'){disc(0,0,r,'#e7e9e6');disc(0,0,r*.35,'#273238');for(let i=0;i<5;i++)disc(Math.cos(i*1.256)*r*.74,Math.sin(i*1.256)*r*.74,r*.18,'#273238');}
 else if(kind==='goal'){g.strokeStyle='#ecece2';g.lineWidth=3;g.strokeRect(-r,-r*.56,r*2,r*1.12);for(let x=-r+7;x<r;x+=9){g.beginPath();g.moveTo(x,-r*.55);g.lineTo(x,r*.55);g.stroke();}}
 else if(kind==='dumpster'){if(!(typeof iaSolarEnabled==='function'&&iaSolarEnabled()&&!label))box(-r+3,-r*.65+4,r*2,r*1.3,'#0005',null);box(-r,-r*.62,r*2,r*1.24,'#40564b');for(const x of [-r+5,0,r-8])box(x,-r*.52,3,r*1.04,'#293e35',null);box(-r+3,-r*.56,r*2-6,r*.56,'#617469');box(-r+3,3,r*2-6,r*.44,'#52675b');box(-r+3,-1,r*2-6,3,'#283f35',null);for(const x of [-r+5,r-10]){box(x,-r*.62-2,5,4,'#2a3030');box(x,r*.62-2,5,4,'#2a3030');}box(-7,5,14,3,'#a3aaa0',null);}
 else if(kind==='bench'){box(-r,-r*.48,r*2,r*.96,'#79664e');box(-r+3,-r*.38,r*2-6,4,'#9daa98');for(let i=-r+5;i<r-2;i+=7)box(i,-r*.35,2,r*.7,'#304038',null);}
 else if(kind==='sign'&&o.v34ExitSign){box(-18,-13,36,26,'#f8d24a','#26230f');g.strokeStyle='#26230f';g.lineWidth=4;g.beginPath();g.moveTo(11,6);g.lineTo(11,-1);g.lineTo(-10,-1);g.moveTo(-3,-8);g.lineTo(-10,-1);g.lineTo(-3,6);g.stroke();}else if(kind==='sign'){disc(0,0,3,'#3f5055');box(-r,-r*.45,r*2,r*.9,'#b7b8a4');box(-r+2,-r*.32,r*2-4,r*.64,'#59758d');}
 else if(kind==='box'||kind==='barrier'){box(-r,-r*.6,r*2,r*1.2,kind==='box'?'#a77b48':'#8a9292');g.strokeStyle='#343b3e';g.beginPath();g.moveTo(-r,-r*.6);g.lineTo(r,r*.6);g.stroke();}
 else{disc(0,0,r,'#222e35');disc(0,0,r*.8,'#64737c');disc(0,0,r*.44,'#2c3b42');}
 g.restore();
 if(mapBuilding(kind)&&o.role&&o.role!=='none'){const m=mapMarker(o);g.fillStyle='#f7ce54';g.beginPath();g.arc(m.x,m.y,12,0,Math.PI*2);g.fill();g.fillStyle='#152127';g.font='bold 12px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(({fuel:'F',garage:'G',shop:'$',hospital:'+',meteo:'M',specStation:'S'})[o.role]||'•',m.x,m.y);if(o.role==='meteo'){g.fillStyle='#e9f5f8';g.font='bold 13px system-ui';g.fillText('МЕТЕОСТАНЦИЯ',m.x,m.y+23);}}
 if(label){g.fillStyle='#f5faf9';g.font='bold 12px system-ui';g.textAlign='center';g.textBaseline='top';g.fillText(o.name|| (mapBuilding(kind)&&o.role!=='none'?MAP_ROLES[o.role]:MAP_OBJECTS[kind][0]),o.x,o.y+r+25);}
}
function meDraw(){if(!mapDraft||!mapEditorActive)return;const r=meCanvas.getBoundingClientRect();if(!r.width||!r.height)return;const dpr=Math.min(2,devicePixelRatio||1);if(meCanvas.width!==Math.round(r.width*dpr)||meCanvas.height!==Math.round(r.height*dpr)){meCanvas.width=Math.round(r.width*dpr);meCanvas.height=Math.round(r.height*dpr);}
 const g=meG,d=mapDims(mapDraft),s=meCamera.s;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#0d181f';g.fillRect(0,0,r.width,r.height);g.save();g.translate(meCamera.x,meCamera.y);g.scale(s,s);
 for(let y=0;y<d.rows;y++)for(let x=0;x<d.cols;x++)paintMapCell(g,mapDraft.cells[y*d.cols+x],x*MAP_CELL,y*MAP_CELL);
 for(const z of mapDraft.zones){g.fillStyle='#f6835936';g.fillRect(z.x,z.y,z.w,z.h);g.strokeStyle=meSelected?.id===z.id?'#fff':'#ff8e65';g.lineWidth=2/s;g.strokeRect(z.x,z.y,z.w,z.h);g.fillStyle='#ffe9db';g.font='bold '+Math.max(14,13/s)+'px system-ui';g.textAlign='center';g.fillText(z.count+' врагов',z.x+z.w/2,z.y+z.h/2);}
 for(const o of mapDraft.objects){paintMapObject(g,o,s>.32);if(meSelected?.id===o.id){g.strokeStyle='#8df3ff';g.lineWidth=2/s;g.strokeRect(o.x-MAP_OBJECTS[o.type][1],o.y-MAP_OBJECTS[o.type][1],MAP_OBJECTS[o.type][1]*2,MAP_OBJECTS[o.type][1]*2);}}
 if(mapDraft.spawn){g.fillStyle='#73edff';g.beginPath();g.arc(mapDraft.spawn.x,mapDraft.spawn.y,13,0,Math.PI*2);g.fill();g.fillStyle='#0b1820';g.font='bold 17px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('S',mapDraft.spawn.x,mapDraft.spawn.y);}
 if(meTool==='zone'&&mePointer){const q=mePointer;g.fillStyle='#ff975940';g.fillRect(q.startX,q.startY,q.lastX-q.startX,q.lastY-q.startY);g.strokeStyle='#ffd2a8';g.lineWidth=2/s;g.strokeRect(q.startX,q.startY,q.lastX-q.startX,q.lastY-q.startY);}
 for(let x=0;x<=d.cols;x++){g.strokeStyle=x%5===0?'#c6e5efaa':'#dde9ef24';g.lineWidth=(x%5===0?1.8:.65)/s;g.beginPath();g.moveTo(x*MAP_CELL,0);g.lineTo(x*MAP_CELL,d.h);g.stroke();}
 for(let y=0;y<=d.rows;y++){g.strokeStyle=y%5===0?'#c6e5efaa':'#dde9ef24';g.lineWidth=(y%5===0?1.8:.65)/s;g.beginPath();g.moveTo(0,y*MAP_CELL);g.lineTo(d.w,y*MAP_CELL);g.stroke();}
 g.restore();$('meCoords').textContent=mapDraft.sw+' × '+mapDraft.sh+' секторов · '+Math.round(s*100)+'%';}
$('meTest').onclick=()=>{if(typeof onlineSession!=='undefined'&&onlineSession){meMessage('Сначала выйди из онлайн-комнаты.');return;}if(state==='pause'&&!confirm('Тест карты завершит текущий заезд. Продолжить?'))return;if(saveUserMap())startCustomTest(mapDraft.id,mapDraft.mode==='survival',true);};
