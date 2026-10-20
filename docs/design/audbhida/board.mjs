import {tokens} from './tokens.mjs';
const select=document.querySelector('#recipe');
for(const sheet of tokens.sheets){const option=document.createElement('option');option.value=sheet.id;option.textContent=sheet.name;select.append(option);}
document.querySelector('.recipe-picker').hidden=false;
const roles=[['skyTop','Sky'],['wood','Wood'],['leafShadow','Leaf shadow'],['leaf','Leaf body'],['leafLight','Leaf light'],['petal','Petal'],['blush','Blush'],['center','Centre']];
function renderSwatches(){
  const sheet=tokens.sheets.find(s=>s.id===select.value);
  const list=document.querySelector('#swatches');
  list.setAttribute('aria-label',sheet.name+' palette roles');
  list.innerHTML=roles.map(([key,label])=>`<div><i style="background:${sheet.palette[key]}"></i><b>${label}</b><code>${sheet.palette[key]}</code></div>`).join('');
}
select.value='blue-spring';
select.addEventListener('change',renderSwatches);
renderSwatches();
