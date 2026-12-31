'use strict';
// Page reload is the isolation boundary: no old renderer survives the switch.
const iaCarPackKey='impact-arena-car-pack-v1';
const iaCarPackCache='impact-arena-car-packs-8.1.23';
const iaCarPackVersion='8.1.23';
const iaCarPack=(()=>{try{return localStorage.getItem(iaCarPackKey)==='classic'?'classic':'new';}catch{return 'new';}})();
const iaCarPackPath=mode=>'car-packs/'+(mode==='classic'?'classic':'new')+'.js?v='+iaCarPackVersion;
function iaCarPackLoadError(){
 const msg=document.createElement('div');msg.style.cssText='position:fixed;inset:0;z-index:999999;background:#14212b;color:white;display:grid;place-content:center;padding:20px;text-align:center';
 const title=document.createElement('p');title.textContent='Не удалось загрузить пакет автомобилей. Проверь подключение.';
 const retry=document.createElement('button');retry.textContent='Повторить';retry.onclick=()=>location.reload();
 const reset=document.createElement('button');reset.textContent='Запустить с новыми машинами';reset.onclick=()=>{try{localStorage.removeItem(iaCarPackKey)}catch{}location.reload();};
 msg.append(title,retry,reset);document.body.append(msg);
}
document.write('<script src="'+iaCarPackPath(iaCarPack)+'" onerror="iaCarPackLoadError()"><\/script>');

// The host owns HP/physics; translate only visual state for an unlike client pack.
function iaAdaptCarSnapshot(p){
 if(!p||p.carPack===iaCarPack)return p;
 const q={...p,carPack:iaCarPack};
 if(p.spec&&typeof VEHICLES!=='undefined'){
  const local=VEHICLES[p.spec.key];
  if(local&&(p.spec.shape===local.shape||p.spec.key==='granada'&&['granada','d21'].includes(p.spec.shape))){
   q.spec={...p.spec,shape:local.shape,model:local.model};
   for(const k of ['axleOffset','wheelLength','wheelWidth']){if(k in local)q.spec[k]=local[k];else delete q.spec[k];}
  }
 }
 if(p.panels){
  q.panels={...p.panels};
  if(iaCarPack==='new'){q.panels.hoodOpen=(p.panels.hood||0)>=3;q.panels.hoodDetached=(p.panels.hood||0)>=5;}
  else if(p.panels.hoodDetached)q.panels.hood=5;else if(p.panels.hoodOpen)q.panels.hood=3;else q.panels.hood=Math.min(2,p.panels.hood||0);
 }
 if(Array.isArray(p.marks))q.marks=p.marks.filter(m=>!m.geometryOnly&&!m.scratch).map(m=>({...m,dent:Math.min(3.6,Number(m.dent)||0)}));
 return q;
}
