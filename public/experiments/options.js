'use strict';
// Each module remains independently removable; absence of a script leaves stock functions intact.
(function(){
 const pane=$('settings-game'),section=document.createElement('div');section.className='field';const title=document.createElement('label');title.textContent='Экспериментальные материалы и поверхности';section.appendChild(title);
 const defs=[['expReflections','Отражения кузова и стёкол'],['expHouses','Фактура крыш домов'],['expAsphalt','Натуральный асфальт'],['expSnowGlass','Снег на лобовом стекле'],['expSnowTracks','Колея и тени на снегу'],['expWaterWaves','Волны в обычных лужах'],['expWaterPool','Водный участок полигона (физика + волны)']];
 for(const [key,name] of defs){const label=document.createElement('label'),input=document.createElement('input');label.className='toggle';input.type='checkbox';input.id=key;input.checked=settings[key]!==false;input.onchange=()=>{settings[key]=input.checked;persistSettings();};label.append(input,document.createTextNode(' '+name));section.appendChild(label);}
 const hint=document.createElement('small');hint.textContent='Асфальт применяется при следующей загрузке карты. Водный участок — только локальный полигон. Остальные эффекты переключаются без перезапуска.';section.appendChild(hint);pane.appendChild(section);
})();
