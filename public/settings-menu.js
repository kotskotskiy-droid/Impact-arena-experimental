'use strict';
function selectSettingsTab(name,focus=false){
 const tabs=[...document.querySelectorAll('[data-settings-tab]')],pages=[...document.querySelectorAll('[data-settings-page]')];
 if(!tabs.some(tab=>tab.dataset.settingsTab===name))name='controls';
 for(const tab of tabs){const active=tab.dataset.settingsTab===name;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;if(active&&focus)tab.focus();}
 for(const page of pages)page.hidden=page.dataset.settingsPage!==name;
 $('settingsContent').scrollTop=0;
 if(binding!==null&&name!=='gamepad'){binding=null;applySettings();}
 if(name!=='sound'&&typeof stopSkidPreview==='function')stopSkidPreview();
}
document.querySelectorAll('[data-settings-tab]').forEach(tab=>{
 tab.onclick=()=>selectSettingsTab(tab.dataset.settingsTab);
 tab.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...document.querySelectorAll('[data-settings-tab]')],i=tabs.indexOf(tab);selectSettingsTab(tabs[e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:tabs.length-1))%tabs.length].dataset.settingsTab,true);});
});
selectSettingsTab('controls');
