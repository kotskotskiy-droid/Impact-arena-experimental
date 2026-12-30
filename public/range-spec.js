'use strict';
// Local, free loadout presets, available only on the test range.
const IA_RANGE_SPEC_KEY='impact-range-spec-v1';
let iaSpecLastRejected=[],iaSpecDirty=false;
function iaSpecClone(item){if(!item||!SURV_ITEMS[item.id]||['trunkReserved','gordonCylinder'].includes(item.id))return null;return JSON.parse(JSON.stringify(item));}
function iaReadRangeSpec(){try{const p=JSON.parse(coopStorage.getItem(IA_RANGE_SPEC_KEY)||'null');return p?.version===1&&p.equipment&&Array.isArray(p.cargo)?p:null;}catch{return null;}}
function iaSaveRangeSpec(c){if(customRun?.id!==SURV_RANGE)return null;const p={version:1,model:c.spec.model,modelKey:Object.keys(VEHICLES).find(k=>VEHICLES[k].model===c.spec.model),equipment:Object.fromEntries(Object.keys(SURV_SLOTS).map(k=>[k,iaSpecClone(c.equipment[k])])),cargoExact:true,cargo:c.cargo.map(iaSpecClone)};coopStorage.setItem(IA_RANGE_SPEC_KEY,JSON.stringify(p));return p;}
function iaApplyRangeSpec(c,p){
 if(customRun?.id!==SURV_RANGE||!p)return [];
 const rejected=[],reject=(item,reason,kind='incompatible')=>rejected.push({item,reason,kind});
 c.spec={...(c.baseSpec||c.spec)};survEquip(c);
 const order=['trunkFrame','roof','trunkWeapon',...Object.keys(SURV_SLOTS).filter(k=>!['trunkFrame','roof','trunkWeapon'].includes(k))];
 for(const slot of order){
  const item=iaSpecClone(p.equipment[slot]);if(!item)continue;
  if(!svSlotAllowed(c,slot,item)){reject(item,'Не подходит: '+SURV_SLOTS[slot]);continue;}
  if(slot==='trunkWeapon'&&!svExteriorTrunk(c)&&!c.equipment.trunkFrame){reject(item,'Нет совместимой оружейной рамки');continue;}
  if(slot==='trunkFrame'){
   const free=c.cargo.map((x,i)=>x?null:i).filter(i=>i!==null);
   if(free.length<2){reject(item,'Нужны две ячейки багажника','capacity');continue;}
   c.equipment[slot]=item;for(const i of free.slice(0,2))c.cargo[i]=survItem('trunkReserved',iaVfxRand);continue;
  }
  if(svIsRack(item)){delete item.rackCargo;delete item.rackMounts;svInstallRack(c,slot,item);}else c.equipment[slot]=item;
 }
 for(const [idx,orig] of p.cargo.slice(0,64).entries()){
  const item=iaSpecClone(orig);if(!item)continue;
  if(survDef(item)?.noCargo){reject(item,'Нельзя хранить в багажнике');continue;}
  const i=p.cargoExact&&idx<c.cargo.length&&!c.cargo[idx]?idx:c.cargo.indexOf(null);if(i<0){reject(item,'Нет свободной ячейки','capacity');continue;}c.cargo[i]=item;
 }
 c.weaponState={};survApplySpec(c);sv32LightCache.stamp=-1;customRun.fuel=Math.min(customRun.fuel,survCapacity(c));return rejected;
}
function iaSpecEdit(){
 svPointer=null;v34Slot=null;svSource='catalog';svFilter='all';svPage='equipment';svTargetKind='specStation';svCar=player.id;svSelected=null;svCaptureBaseline();svRender();
}
function iaSpecResult(p,rejected=[]){
 csClear('Полигон · станция спека');$('csClose').hidden=false;
 const body=$('csBody');customService.classList.add('sv-inventory');
 const actions=svNode('div','sv-row','',body);csButton(p?'Изменить спек':'Собрать спек',iaSpecEdit,actions);
 if(!p){csText('Собери машину из бесплатного каталога и сохрани спек. Следующая машина получит его автоматически.',body);return;}
 const layout=svNode('div','sv-layout','',body),l=svNode('section','sv-col','',layout),r=svNode('section','sv-col','',layout);
 svNode('h3','',player.spec.model+' · установлено',l);svNode('h3','','Не удалось установить · '+rejected.length,r);
 const ls=svNode('div','sv-scroll','',l),rs=svNode('div','sv-scroll','',r);
 const row=(parent,label,item,kind='')=>{const e=svNode('div','ia-spec-row '+kind,'',parent);if(item){const canvas=document.createElement('canvas');canvas.width=112;canvas.height=82;canvas.getContext('2d').drawImage(svIcon(item.id),0,0);e.appendChild(canvas);}const t=svNode('div','','',e);svNode('strong','',item?svItemText(item):'Свободно',t);svNode('small','',label,t);};
 for(const [slot,label] of Object.entries(SURV_SLOTS)){if(svRackParent(slot)&&!svHasRack(player,svRackParent(slot)))continue;if(slot==='trunkFrame'&&svExteriorTrunk(player))continue;row(ls,label,player.equipment[slot]);}
 for(let i=0;i<player.cargo.length;i++)row(ls,svCargoLabel(player,i),player.cargo[i]);
 if(!rejected.length)csText('Все детали установлены.',rs);
 for(const f of rejected)row(rs,f.reason,f.item,'ia-spec-'+f.kind);
}
function iaSpecStationOpen(){iaSpecDirty=false;iaSpecLastRejected=[];iaSpecEdit();}

function iaSpecInstallSelected(toCargo=false){
 if(svTargetKind!=='specStation'||customRun?.id!==SURV_RANGE||svSelected?.kind!=='catalog')return false;
 const c=svCurrent(),ref=svSelected,item=svResolve(ref,c);if(!item)return false;
 let target=null;
 if(toCargo){const index=c.cargo.indexOf(null);if(index<0){svMessage('Нет свободной ячейки багажника');return false;}target={kind:'cargo',index};}
 else{
  const slots=Object.keys(SURV_SLOTS).filter(k=>svSlotAllowed(c,k,item)&&!(k==='trunkWeapon'&&!svExteriorTrunk(c)&&!c.equipment.trunkFrame));
  if(!slots.length){svMessage(item.id==='searchlight'?'Нужен установленный багажник':'Нет совместимого слота');return false;}
  const slot=slots.includes(v34Slot)?v34Slot:slots.find(k=>!c.equipment[k])||slots[0];target={kind:'equip',slot};
 }
 if(!svMove(ref,target))return false;
 iaSpecDirty=true;svSelected=null;v34Slot=null;svRender();return true;
}

function iaSpecModel(p){return p?.modelKey&&VEHICLES[p.modelKey]?p.modelKey:Object.keys(VEHICLES).find(k=>VEHICLES[k].model===p?.model);}
function iaSpecChangeModel(key,loadout=null){if(!VEHICLES[key]||customRun?.id!==SURV_RANGE)return;const c=player,p=loadout||iaSpecDraft(c);c.baseSpec={...VEHICLES[key]};c.spec={...c.baseSpec};c.suspension=suspensionSetting(key)/100;c.marks=[];c.panels=freshPanels();c.doorHits={};c.damageVersion++;c.vx=c.vy=0;c.hp=c.maxHp||100;iaSpecLastRejected=iaApplyRangeSpec(c,p);sv32LightCache.stamp=-1;iaSpecDirty=true;}
function iaSpecApplySaved(){const p=iaReadRangeSpec();if(!p)return;const key=iaSpecModel(p);if(key)iaSpecChangeModel(key,p);else iaSpecLastRejected=iaApplyRangeSpec(player,p);iaSpecDirty=false;svRender();}
function iaSpecDraft(c){return {version:1,model:c.spec.model,equipment:Object.fromEntries(Object.keys(SURV_SLOTS).map(k=>[k,iaSpecClone(c.equipment[k])])),cargoExact:true,cargo:c.cargo.map(iaSpecClone)};}
