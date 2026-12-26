'use strict';
const modeMaps={football:'stadium',race:'oval',drift:'eight',highway:'highway'};
function syncModeOptions(){
 const mode=settings.matchMode,only=modeMaps[mode],maps=only?[only]:['impact','junkyard','forest','city'],sel=$('arenaSelect');if(!sel)return;if(typeof menuScreen!=='undefined'&&menuScreen==='play'&&state==='menu')$('onlinePlay').hidden=mode==='survival';
 if(mode==='survival'){const entries=typeof survivalOptions==='function'?survivalOptions():[['survival-town-01','Посёлок · карта 1'],['survival-range-01','Полигон выживания']];sel.replaceChildren(...entries.map(([id,name])=>{const o=document.createElement('option');o.value=id;o.textContent=name;return o;}));sel.value=entries.some(([id])=>id===settings.survivalMap)?settings.survivalMap:entries[0]?.[0];for(const k of ['lapField','timeField','playerField','bombVariantField','bombTimeField'])$(k).hidden=true;return;}
 sel.replaceChildren(...maps.map(k=>{const o=document.createElement('option');o.value=k;o.textContent=ARENAS[k].name;return o;}));sel.value=only||(maps.includes(settings.arena)?settings.arena:'impact');$('lapField').hidden=!['race','drift'].includes(mode);$('timeField').hidden=!!only||mode==='bomb';$('playerField').hidden=mode==='football'||mode==='highway';$('bombVariantField').hidden=mode!=='bomb';$('bombTimeField').hidden=mode!=='bomb'||settings.bombVariant!=='timer';$('bombVariant').value=settings.bombVariant;$('bombSeconds').value=settings.bombSeconds;$('laps').value=settings.laps||3;$('players').value=settings.players||6;
}
$('arenaSelect').onchange=e=>{if(settings.matchMode==='survival'){settings.survivalMap=e.target.value;persistSettings();return;}if(['impact','junkyard','forest','city'].includes(e.target.value)){settings.arena=e.target.value;persistSettings();}};
$('bombVariant').onchange=e=>{settings.bombVariant=e.target.value==='timer'?'timer':'last';persistSettings();updateMatchHint();};
$('bombSeconds').onchange=e=>{settings.bombSeconds=clamp(Math.round(Number(e.target.value)||60),10,600);e.target.value=settings.bombSeconds;persistSettings();};
$('laps').onchange=e=>{settings.laps=clamp(Number(e.target.value)||3,1,30);e.target.value=settings.laps;persistSettings();};
$('players').onchange=e=>{settings.players=clamp(Number(e.target.value)||6,2,12);e.target.value=settings.players;persistSettings();};
$('damageScale').onchange=e=>{settings.damageScale=Number(e.target.value);persistSettings();};
function updateHomePreview(){const el=$('homePreview');el.hidden=state!=='menu'||menuScreen!=='home';if(el.hidden)return;const spec=VEHICLES[settings.vehicle],g=$('homeCar').getContext('2d');g.clearRect(0,0,240,140);g.save();g.translate(120,70);g.rotate(-Math.PI/8);const s=Math.min(1.9,180/spec.length);g.scale(s,s);paintVehicle(g,spec,settings.color);g.restore();$('homeCarName').textContent=spec.model;}

syncModeOptions();
