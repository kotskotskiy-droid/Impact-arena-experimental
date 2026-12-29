'use strict';
const SV_HEROES={
 mike:{name:'Майк',role:'Механик',color:'#6787a3',equipment:{left:'shotgun'},cargo:['repairkit'],traits:['Ремкомплект +37 HP','Ремонт дешевле на 30% (после введения цен)','Ремонт повреждённых деталей в гараже: предел прочности −20%']},
 stephen:{name:'Стивен',role:'Охотник',color:'#867a46',equipment:{right:'sniper',roof:'fogBar'},cargo:['sniperAmmo'],traits:['Силуэты противников дальше на 20 м','Брут +10, шум −5%','Осмотр разбитых машин: кто и чем уничтожил']},
 lucy:{name:'Люси',role:'Предприниматель',color:'#a65242',equipment:{left:'rifle',front:'hardhead',rear:'ironass'},cargo:[],money:10,traits:['Скидка 30% (50% при $200) после введения цен','Противники раньше прекращают погоню','При HP ≤5: откуп за половину денег (минимум $20 на противника)']},
 gordon:{name:'Гордон',role:'Сумасшедший',color:'#bc8e49',equipment:{left:'flame',right:'flame'},cargo:['gordonCylinder'],traits:['Два огнемёта, урон каждого −70%','Заправляемый несъёмный баллон; без огнемётов — доп. бак','Перегрев −20%, урон от огня −30%; при HP <3 огненный след на 5 секунд']},
 celeste:{name:'Селеста',role:'Спецагент полиции',color:'#43566e',equipment:{window:'pistol',left:'sawn',sight:'sight2',engine:'spitEngine'},cargo:['shell'],traits:['Урон по Лав +15%','Дополнительная ячейка добычи','Бегущие противники видны на миникарте ещё 10 секунд']}
};
si('gordonCylinder','Баллон Гордона','other',[],'Уникальный несъёмный баллон · заправляется на АЗС',{rare:true,internal:true});
let svHeroPending=null,svHeroChoice='mike';
const svHeroMenu=document.createElement('section');svHeroMenu.id='svHeroMenu';svHeroMenu.hidden=true;document.body.appendChild(svHeroMenu);
function svHeroChoose(id){
 svHeroChoice='mike';svHeroMenu.hidden=false;svHeroMenu.replaceChildren();
 const panel=document.createElement('div');panel.className='hero-panel';svHeroMenu.appendChild(panel);
 const title=document.createElement('h2');title.textContent='ВЫБЕРИ ГЕРОЯ';panel.appendChild(title);
 const list=document.createElement('div');list.className='hero-list';panel.appendChild(list);const cards=[];
 const desc=document.createElement('div');desc.className='hero-desc';
 function select(key){svHeroChoice=key;const h=SV_HEROES[key];cards.forEach(([k,b])=>{b.classList.toggle('selected',k===key);b.setAttribute('aria-pressed',String(k===key));});desc.replaceChildren();const head=document.createElement('strong');head.textContent=h.name+' · '+h.role;desc.appendChild(head);const gear=document.createElement('p');gear.textContent='Оснащение: '+Object.values(h.equipment).map(i=>SURV_ITEMS[i]?.name).join(', ')+(h.cargo.length?' · '+h.cargo.map(i=>SURV_ITEMS[i]?.name).join(', '):'');desc.appendChild(gear);for(const line of h.traits){const p=document.createElement('p');p.textContent=line;desc.appendChild(p);}}
 Object.entries(SV_HEROES).forEach(([key,h],i)=>{const b=document.createElement('button');b.className='hero-card';b.style.setProperty('--portrait',String(i*25)+'%');const pic=document.createElement('span');pic.className='hero-pic';b.appendChild(pic);const n=document.createElement('strong');n.textContent=h.name;b.appendChild(n);const role=document.createElement('small');role.textContent=h.role;b.appendChild(role);b.onclick=()=>select(key);cards.push([key,b]);list.appendChild(b);});
 panel.appendChild(desc);const buttons=document.createElement('div');buttons.className='hero-actions';panel.appendChild(buttons);csButton('Назад',()=>{svHeroMenu.hidden=true;},buttons);csButton('Начать выживание',()=>{svHeroMenu.hidden=true;svHeroPending=svHeroChoice;svBegin(id,false);},buttons);select(svHeroChoice);
}
function svHeroIs(c,key){return !!customRun?.survival&&c===player&&customRun.hero===key;}
function svHeroRepair(){return customRun?.hero==='mike'?37:32;}
function svHeroPrice(price,repair=false){return price*(repair&&customRun?.hero==='mike'?.7:!repair&&customRun?.hero==='lucy'?(customRun.money>=200?.5:.7):1);}
function svHeroInit(r,c){
 const h=SV_HEROES[r.hero];if(!h)return;
 c.cargo.fill(null);for(const [slot,id] of Object.entries(h.equipment))c.equipment[slot]=survItem(id);
 h.cargo.forEach((id,i)=>{c.cargo[i]=survItem(id);if(id==='gordonCylinder')c.cargo[i].fuel=100;});r.money=h.money||0;svWeapon=r.hero==='stephen'?'right':'left';survApplySpec(c);
}
function svHeroSpawn(r,m){
 if(!r.hero||m.id===SURV_RANGE)return null;const o=m.objects.find(v=>v.role==='garage'&&sv25Shape(v)?.kind==='garage');if(!o)return null;
 const a=(o.rot||0)*Math.PI/180;const p={x:o.x,y:o.y,a:a+Math.PI/2};r.heroGarage=o;return p;
}
function svHeroBeginIntro(r){
 if(!r.heroGarage)return;const h=SV_HEROES[r.hero],slots=Object.keys(h.equipment).filter(k=>['left','right','window'].includes(k));r.heroIntro={t:0,garage:r.heroGarage,slots,items:slots.map(k=>player.equipment[k]),installed:0};for(const s of slots)player.equipment[s]=null;player.lightsOff=true;player.spawnShield=8;r.heroLeaving=r.heroGarage.id;document.body.classList.add('hero-intro');clearInput();
}
function svHeroIntroTick(r,dt){
 const i=r.heroIntro;if(!i)return false;i.t+=dt;player.vx=player.vy=0;clearInput();survClearFire();const place=2.65,step=.80;
 while(i.installed<i.slots.length&&i.t>=place+i.installed*step){const n=i.installed++;player.equipment[i.slots[n]]=i.items[n];survApplySpec(player);}
 const end=4.9+(i.slots.length-1)*step;if(i.t>=end){r.heroIntro=null;player.spawnShield=1;player.lightsOff=false;r.cool=2;document.body.classList.remove('hero-intro');sv717Checkpoint(r);notify('ВЫЕЗЖАЙ ИЗ ГАРАЖА');}return true;
}
function svHeroRoof(o,fade){const i=customRun?.heroIntro;if(i?.garage===o)return 1-.84*clamp((i.t-.65)/1.15,0,1);return fade?(o.role==='fuel'?.08:.22):1;}
function svHeroDrawIntro(g){const i=customRun?.heroIntro;if(!i||i.t<.75)return;const p=player,t=i.t,n=i.slots.length,walkEnd=2.65+(n-1)*.8,slot=i.slots[Math.min(i.installed,n-1)],side=slot==='right'?1:-1,doorY=-p.spec.width*.60;
 g.save();g.translate(p.x,p.y);g.rotate(p.a);let x,y;
 if(t<2.65){const k=clamp((t-1)/1.65,0,1);x=-p.spec.length*.65+k*p.spec.length*.95;y=side*(p.spec.width*.9-k*p.spec.width*.26);}
 else if(t<walkEnd+.25){x=p.spec.length*.28;y=side*p.spec.width*.68;}
 else{const k=clamp((t-walkEnd-.25)/.65,0,1);x=p.spec.length*.28-k*p.spec.length*.21;y=(side*p.spec.width*.68)*(1-k)+doorY*k;}
 const sit=clamp((t-walkEnd-1.05)/.65,0,1);if(t>walkEnd+.65){const angle=Math.sin(Math.PI*clamp((t-walkEnd-.65)/1.35,0,1))*.95;g.save();g.translate(p.spec.length*.17,-p.spec.width*.47);g.rotate(angle);g.fillStyle=p.color;g.fillRect(-p.spec.length*.26,-4,p.spec.length*.26,8);g.fillStyle='#263f4b';g.fillRect(-p.spec.length*.23,-7,p.spec.length*.15,4);g.restore();}
 if(sit<1){y*=1-sit;g.globalAlpha=1-sit;g.translate(x,y);const swing=Math.sin(t*14)*3;g.fillStyle='#252b2e';g.fillRect(-5,-4,10,4);g.fillRect(-4+swing,3,4,8);g.fillRect(1-swing,3,4,8);g.fillStyle=SV_HEROES[customRun.hero].color;g.beginPath();g.ellipse(0,0,6,8,0,0,TAU);g.fill();g.fillStyle='#c78e64';g.beginPath();g.arc(0,-4,4,0,TAU);g.fill();if(i.installed<n){g.save();g.translate(3,4);g.scale(.46,.46);svArt(g,i.items[i.installed].id);g.restore();}}
 g.restore();
}
function svHeroCylinder(c){return c?.cargo?.find(i=>i?.id==='gordonCylinder');}
function svHeroHasFlame(c){return c?.equipment?.left?.id==='flame'||c?.equipment?.right?.id==='flame';}
function svHeroAuxCapacity(c){return svHeroCylinder(c)&&!svHeroHasFlame(c)?20:0;}
function svHeroFuelMode(c,hadFlame){const b=svHeroCylinder(c);if(!b||c!==player)return;const has=svHeroHasFlame(c);if(hadFlame&&!has)customRun.fuel=Math.min(survCapacity(c),customRun.fuel+20*(b.fuel||0)/100);else if(!hadFlame&&has){const base=survCapacity(c);b.fuel=clamp((customRun.fuel-base)/20*100,0,100);customRun.fuel=Math.min(customRun.fuel,base);}}
function svHeroFlameReload(c){const b=svHeroCylinder(c);if(!b||b.fuel<10)return false;b.fuel-=10;return true;}
function svHeroRefuel(c){const b=svHeroCylinder(c);if(b){b.fuel=100;if(!svHeroHasFlame(c))customRun.fuel=Math.min(survCapacity(c),customRun.fuel+20);notify('БАЛЛОН ЗАПРАВЛЕН');}}
function svHeroTransfer(old,c){if(customRun.hero!=='gordon')return;const i=old.cargo.findIndex(v=>v?.id==='gordonCylinder');if(i<0)return;const b=old.cargo[i];old.cargo[i]=null;const j=c.cargo.indexOf(null);if(j>=0)c.cargo[j]=b;else c.cargo.push(b);}
function svHeroFlameFactor(c){return svHeroIs(c,'gordon')?.3:1;}
function svHeroBurnFactor(c){return svHeroIs(c,'gordon')?.7:1;}
function svHeroKillInfo(c,attacker,impact){if(!c)return;if(!attacker||attacker===c){c.heroLastDamage={who:'Окружающая среда',weapon:impact?.fire?'Огонь':'Столкновение'};return;}c.heroLastDamage={who:attacker===player?SV_HEROES[customRun?.hero]?.name||'Игрок':({law:'Лав',snp:'СНП',scav:'Падальщик',wander:'Бродяга',highway:'Банда'}[attacker.faction]||attacker.spec?.model||'Неизвестный'),weapon:impact?.sourceWeapon|| (impact?.fire?'Огонь':impact?.weapon?'Неустановленное оружие':'Таран')};}
function svHeroForensics(p){const f=p?.car?.heroLastDamage;return f?'Уничтожил: '+f.who+' · '+f.weapon:'Причина уничтожения не установлена';}
function svHeroOutline(c){
 if(!svHeroIs(player,'stephen')||c===player||!c.alive||!svHostile(player,c))return false;
 const dx=c.x-player.x,dy=c.y-player.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);let b=sv29ScreenRay(player,a,sv29WeatherVision());
 if(v33Darkness()>.15){let lit=0;for(const l of sv32Emitters(player))if(Math.abs(angleDiff(a,l.a))<l.arc)lit=Math.max(lit,l.r);b=Math.min(b,lit);}
 return d<=b+20*SV32_M&&!svVisibility(player,c)&&!sv711DustBlocked(player.x,player.y,c.x,c.y)&&v34Clear(player.x,player.y,c.x,c.y,player,c,true);
}
function svHeroSilhouettePos(c){
 if(!svHeroIs(player,'stephen'))return c;const b=sv29ScreenRayBasis(player),dx=c.x-player.x,dy=c.y-player.y,co=Math.cos(b.rotation),si=Math.sin(b.rotation),x=(dx*co-dy*si)*b.s,y=(dx*si+dy*co)*b.s;
 const margin=25,tx=x>0?(b.w-margin-b.x)/x:x<0?(margin-b.x)/x:Infinity,ty=y>0?(b.h-margin-b.y)/y:y<0?(margin-b.y)/y:Infinity,k=clamp(Math.min(1,tx,ty),0,1);
 return {x:player.x+dx*k,y:player.y+dy*k,a:c.a};
}
function svHeroTruce(a,b){return (a===player&&b?.heroTruceMap===customRun?.id&&b.heroTruceUntil>clock)||(b===player&&a?.heroTruceMap===customRun?.id&&a.heroTruceUntil>clock);}
function svHeroPursuers(c,attacker){return cars.filter(v=>v!==c&&v.alive&&svHostile(v,c)&&(v===attacker||v.factionTarget===c||v.targetedBy===c&&v.alert||v.alert&&Math.hypot(v.x-c.x,v.y-c.y)<250));}
function svHeroBargain(c,n,attacker){
 if(!svHeroIs(c,'lucy'))return n;const r=customRun;if(r.heroOffer)return Math.min(n,Math.max(0,c.hp-5));if(r.heroOfferUsed||c.hp-n>5||!attacker)return n;
 const enemies=svHeroPursuers(c,attacker),fee=Math.floor(r.money/2);if(!enemies.length||fee<20*enemies.length)return n;
 r.heroOffer={enemies,fee};r.heroOfferUsed=true;return Math.min(n,Math.max(0,c.hp-5));
}
function svHeroBargainUI(r){const q=r.heroOffer;if(!q||q.open)return;q.open=true;customServiceObject=null;customServiceOpen=true;customService.hidden=false;state='custom-service';clearInput();survClearFire();gameAudioQuiet();csClear('Предложение Люси');csText('Отдать половину денег — $'+q.fee+' — '+q.enemies.length+' противникам, чтобы прекратить бой?');$('csBack').hidden=true;csButton('Заплатить $'+q.fee,()=>svHeroBargainEnd(true));csButton('Отказаться',()=>svHeroBargainEnd(false));}
function svHeroBargainEnd(pay){const r=customRun,q=r.heroOffer;if(!q)return;if(pay&&r.money>=q.fee){r.money-=q.fee;for(const c of q.enemies){c.heroTruceUntil=Infinity;c.heroTruceMap=r.id;c.alert=false;c.factionTarget=null;c.v33Encounter=null;c.provoked=false;c.seenAt=-999;}player.burn=0;survShots=survShots.filter(s=>!q.enemies.includes(s.c));notify('ЛЮСИ · СДЕЛКА СОСТОЯЛАСЬ');}r.heroOffer=null;$('csBack').hidden=false;closeCustomService();}
function svHeroTick(r,dt){
 if(r.heroLeaving){const o=r.map.objects.find(o=>o.id===r.heroLeaving);if(!o||Math.hypot(player.x-o.x,player.y-o.y)>sv711ObjectRadius(o)+70)r.heroLeaving=null;}
 if(r.hero==='lucy'){if(r.heroOffer){svHeroBargainUI(r);return;}if(player.hp>5&&!svHeroPursuers(player,null).length)r.heroOfferUsed=false;}
 if(r.hero==='gordon'){if(player.hp<3&&player.alive&&!r.heroFireTriggered){r.heroFireTriggered=true;r.heroFireEnd=clock+5;}if(player.hp>=3)r.heroFireTriggered=false;
  r.heroTrail=(r.heroTrail||[]).filter(f=>f.until>clock);if(r.heroFireEnd>clock&&clock>=(r.heroFireAt||0)){r.heroFireAt=clock+.18;const d=player.spec.length*.55;r.heroTrail.push({x:player.x-Math.cos(player.a)*d,y:player.y-Math.sin(player.a)*d,until:clock+1.4});}
  for(const c of cars){if(c===player||!c.alive||c.heroTrailAt>clock)continue;if(r.heroTrail.some(f=>Math.hypot(c.x-f.x,c.y-f.y)<28)){c.heroTrailAt=clock+.5;c.burn=10;c.burnSource=player;c.heroBurnScale=1;c.heroLastDamage={who:'Гордон',weapon:'Огненный след'};}}
 }
}
function svHeroDrawTrail(g){for(const f of customRun?.heroTrail||[]){g.save();g.translate(f.x,f.y);g.globalAlpha=clamp((f.until-clock)/1.4,0,1);const q=g.createRadialGradient(0,0,0,0,0,28);q.addColorStop(0,'#ffdb8c');q.addColorStop(.4,'#ff7718c0');q.addColorStop(1,'#e4450000');g.fillStyle=q;g.fillRect(-28,-28,56,56);g.restore();}}
function svHeroMap(g,s,ox,oy){if(customRun?.hero!=='celeste')return;for(const c of cars){if(c===player||!c.alive||!svHostile(player,c))continue;const running=c.sv32Scared||c.svFearTunnelId||c.encounterFlee||c.hp<24&&c.alert;if(running&&svVisibility(player,c))c.heroTrackUntil=clock+10;if((c.heroTrackUntil||0)>clock){g.fillStyle='#ffbd5a';g.beginPath();g.arc(ox+c.x*s,oy+c.y*s,3,0,TAU);g.fill();}}}
function svHeroRepairParts(){csClear('Ремонт оснащения · Майк');let count=0;for(const [slot,item] of Object.entries(player.equipment)){const d=survDef(item);if(!d?.dur||item.hp>=(item.heroDur??d.dur)-.01)continue;count++;csButton(d.name+' · '+Math.ceil(item.hp)+' / '+Math.ceil(item.heroDur??d.dur),()=>{item.heroDur=(item.heroDur??d.dur)*.8;item.hp=item.heroDur;svHeroRepairParts();});}if(!count)csText('Нет повреждённых ремонтируемых деталей.');csButton('Назад',showCustomService);}

const svHeroInspect=document.createElement('button');svHeroInspect.id='svHeroInspect';svHeroInspect.hidden=true;svHeroInspect.textContent='Осмотреть машину';document.body.appendChild(svHeroInspect);
svHeroInspect.onclick=()=>{const c=svHeroInspect.wreck;if(c&&!c.alive&&Math.hypot(c.x-player.x,c.y-player.y)<157.5)notify(svHeroForensics({car:c}),4000);};
function svHeroInspectHUD(){const active=state==='playing'&&svHeroIs(player,'stephen')&&!customRun.heroIntro;if(!active){svHeroInspect.hidden=true;return;}if(performance.now()<(customRun.heroInspectAt||0))return;customRun.heroInspectAt=performance.now()+150;const c=cars.filter(c=>!c.alive&&Math.hypot(c.x-player.x,c.y-player.y)<157.5&&!svRayBlocked(player.x,player.y,c.x,c.y,false)).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];svHeroInspect.wreck=c;svHeroInspect.hidden=!c;}

function svHostileForLoot(c){return c.faction!=='wander'||c.provoked||c.lastHit===player.id;}
