'use strict';
(function(){
 const page=document.getElementById('settings-graphics');if(!page)return;
 const section=document.createElement('div');section.className='setting-section';section.textContent='МОДЕЛИ АВТОМОБИЛЕЙ';page.prepend(section);
 const container=document.createElement('div');container.className='field';section.after(container);
 const status=document.createElement('div');status.style.cssText='font-size:13px;color:#9ab4c5;line-height:1.45';
 const change=document.createElement('button');change.className='small-btn';change.type='button';
 const remove=document.createElement('button');remove.className='small-btn';remove.type='button';remove.textContent='Удалить кэш классических машин';remove.hidden=true;
 container.append(status,change,remove);
 const classicURL=()=>new URL(iaCarPackPath('classic'),location.href).href;
 const swReady=navigator.serviceWorker?.register('./car-pack-sw.js?v='+iaCarPackVersion).catch(()=>null);
 let busy=false,downloaded=false;
 async function refresh(){
  try{downloaded=!!await (await caches.open(iaCarPackCache)).match(classicURL());}catch{downloaded=false;}
  status.textContent='Активный пакет: '+(iaCarPack==='new'?'Новые машины V17+':'Классические машины')+'. '+(downloaded?'Классический пакет сохранён в кэше.':'Классический пакет не скачан.')+' Переключение доступно из главного меню.';
  change.textContent=iaCarPack==='classic'?'Включить новые машины':downloaded?'Включить классические машины':'Скачать и включить классические машины';
  remove.hidden=!downloaded||iaCarPack==='classic';
 }
 async function switchPack(){
  if(busy)return;
  if(state!=='menu'||(typeof coopActive==='function'&&coopActive())||onlineSession){status.textContent='Сначала выйди из заезда или кооператива в главное меню.';return;}
  busy=true;change.disabled=true;remove.disabled=true;
  const next=iaCarPack==='classic'?'new':'classic';
  try{
   const url=new URL(iaCarPackPath(next),location.href).href;
   let cache=null,cached=null;try{cache=await caches.open(iaCarPackCache);cached=await cache.match(url);}catch{}
   if(!cached){status.textContent='Загрузка пакета…';const res=await fetch(url,{cache:'reload'});if(!res.ok||!((await res.clone().text()).startsWith("'use strict';")))throw Error('Пакет недоступен');if(cache)await cache.put(url,res.clone());}
   await swReady;localStorage.setItem(iaCarPackKey,next);location.reload();
  }catch(e){status.textContent='Не удалось загрузить пакет. Текущие машины остаются активными.';busy=false;change.disabled=false;remove.disabled=false;}
 }
 change.onclick=switchPack;remove.onclick=async()=>{if(busy||iaCarPack==='classic')return;try{await (await caches.open(iaCarPackCache)).delete(classicURL());await refresh();}catch{status.textContent='Не удалось удалить кэш.';}};
 refresh();
})();
