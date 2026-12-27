'use strict';
let hudEditing=false,hudDraft=null,dragHUD=null,hudOrientation='';
const editor=$('hudEditor'),controlRoot=$('controls');
const hudSide=()=>innerWidth>=innerHeight?'landscape':'portrait';
const hudCopy=x=>JSON.parse(JSON.stringify(x||{landscape:{},portrait:{}}));
const hudLimit=(n,min,max)=>Math.min(max,Math.max(min,n));
const hudButtons=()=>Array.from(document.querySelectorAll('[data-control]'));
const visibleHUD=()=>hudButtons().filter(el=>!el.hidden);
function itemRect(el){let r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};}
function encodeRect(r){let w=innerWidth,h=innerHeight,s=Math.min(w,h),m=settings.size/100;return {x:hudLimit(r.x/Math.max(1,w-r.w),0,1),y:hudLimit(r.y/Math.max(1,h-r.h),0,1),w:r.w/s/m,h:r.h/s/m};}
function decodeRect(v){let w=innerWidth,h=innerHeight,s=Math.min(w,h),m=settings.size/100;
 let ww=hudLimit(v.w*s*m,32,w),hh=hudLimit(v.h*s*m,32,h);
 return {x:hudLimit(v.x,0,1)*(w-ww),y:hudLimit(v.y,0,1)*(h-hh),w:ww,h:hh};}
function positionControl(el,r){el.classList.add('custom-control');Object.assign(el.style,{position:'absolute',left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});el.style.setProperty('--custom-icon',Math.max(12,Math.min(38,r.h*.43,r.w*.48))+'px');el.style.setProperty('--custom-label',Math.max(7,Math.min(12,r.h*.18,r.w*.18))+'px');}
function clearControl(el){el.classList.remove('custom-control');for(let k of ['position','left','top','width','height'])el.style[k]='';el.style.removeProperty('--custom-icon');el.style.removeProperty('--custom-label');}
function applyHUD(){
 if(!settings.hud||typeof settings.hud!=='object')settings.hud={landscape:{},portrait:{}};
 const map=(hudEditing?hudDraft:settings.hud)?.[hudSide()]||{};
 hudButtons().forEach(el=>{const v=map[el.dataset.control];if(v&&[v.x,v.y,v.w,v.h].every(Number.isFinite))positionControl(el,decodeRect(v));else clearControl(el);});
 // Upgrade older custom layouts without moving any of the existing controls.
 if(Object.keys(map).length&&!map.handbrake){
  const hand=document.querySelector('[data-control="handbrake"]');
  const existing=visibleHUD().filter(el=>el!==hand).map(itemRect);
  const natural=itemRect(hand),size=Math.min(Math.max(36,natural.w),innerWidth*.22,innerHeight*.25);
  const fits=(x,y)=>x>=5&&y>=5&&x+size<=innerWidth-5&&y+size<=innerHeight-5&&!existing.some(r=>x<r.x+r.w+5&&x+size+5>r.x&&y<r.y+r.h+5&&y+size+5>r.y);
  const side=settings.layout==='mirror'?1:-1;
  const brake=document.querySelector('[data-control="brake"]'),b=itemRect(brake);
  const options=[[b.x,b.y-size-12],[b.x+side*(size+10),b.y-size-12],[natural.x,natural.y]];
  for(let y=innerHeight-size-15;y>=innerHeight*.30;y-=size+8)for(let x=0;x<=innerWidth-size-5;x+=size+8)options.push([x+5,y]);
  const found=options.find(([x,y])=>fits(x,y));
  if(found)positionControl(hand,{x:found[0],y:found[1],w:size,h:size});
 }

 if(typeof iaInvalidateCameraControls==='function')iaInvalidateCameraControls();
}
function freezeCurrent(){
 let orientation=hudSide();let map=hudDraft[orientation]||={};
 let current=visibleHUD().map(el=>[el,itemRect(el)]);
 for(let [el,r] of current){if(r.w>0&&r.h>0)map[el.dataset.control]=encodeRect(r);}
 applyHUD();
}
function openHUDEditor(){
 if(hudEditing)return;binding=null;clearInput();hudDraft=hudCopy(settings.hud);hudOrientation=hudSide();
 // Capture normal layout before turning on edit mode.
 applyHUD();freezeCurrent();
 hudEditing=true;$('settingsOverlay').hidden=true;editor.hidden=false;
 controlRoot.classList.add('editing');applyHUD();
}
function finishHUD(save){
 if(!hudEditing)return;
 if(save){settings.hud=hudDraft;persistSettings();}
 hudEditing=false;hudDraft=null;dragHUD=null;editor.hidden=true;
 controlRoot.classList.remove('editing');hudButtons().forEach(el=>el.classList.remove('dragging'));
 $('settingsOverlay').hidden=false;applySettings();applyHUD();
}
function resetHUD(){
 if(!hudEditing)return;hudDraft[hudSide()]={};controlRoot.classList.remove('editing');applyHUD();freezeCurrent();controlRoot.classList.add('editing');applyHUD();
}
$('editorOpen').onclick=openHUDEditor;$('editorSave').onclick=()=>finishHUD(true);$('editorCancel').onclick=()=>finishHUD(false);$('editorReset').onclick=resetHUD;
for(let el of hudButtons()){let handle=document.createElement('span');handle.className='resize-handle';handle.setAttribute('aria-hidden','true');handle.textContent='↘';el.append(handle);}
controlRoot.addEventListener('pointerdown',e=>{
 if(!hudEditing)return;let el=e.target.closest('[data-control]');if(!el)return;e.preventDefault();e.stopImmediatePropagation();if(dragHUD)return;
 let r=itemRect(el);dragHUD={el,id:e.pointerId,sx:e.clientX,sy:e.clientY,r,resize:!!e.target.closest('.resize-handle')};
 el.classList.add('dragging');controlRoot.setPointerCapture(e.pointerId);
},true);
controlRoot.addEventListener('pointermove',e=>{
 if(!hudEditing||dragHUD?.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();
 let d=dragHUD,dx=e.clientX-d.sx,dy=e.clientY-d.sy,r={...d.r};
 if(d.resize){r.w=hudLimit(r.w+dx,32,Math.max(32,innerWidth-r.x));r.h=hudLimit(r.h+dy,32,Math.max(32,innerHeight-r.y));}
 else {r.x=hudLimit(r.x+dx,0,Math.max(0,innerWidth-r.w));r.y=hudLimit(r.y+dy,0,Math.max(0,innerHeight-r.h));}
 positionControl(d.el,r);hudDraft[hudSide()]||={};hudDraft[hudSide()][d.el.dataset.control]=encodeRect(r);
},true);
for(let kind of ['pointerup','pointercancel','lostpointercapture'])controlRoot.addEventListener(kind,e=>{if(!hudEditing||dragHUD?.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();dragHUD.el.classList.remove('dragging');dragHUD=null;},true);
addEventListener('resize',()=>{if(hudEditing&&hudOrientation!==hudSide()){hudOrientation=hudSide();dragHUD=null;controlRoot.classList.remove('editing');applyHUD();freezeCurrent();controlRoot.classList.add('editing');}applyHUD();});
applyHUD();
