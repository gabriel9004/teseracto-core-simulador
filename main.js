import {install,remove,move,slots,initial,label,faces,bounds,catalog,manufacture,serialize,deserialize,watts,flux,simulate} from './model.mjs';
import {build} from './view.js';
(async()=>{
const $=id=>document.getElementById(id), on=(id,fn)=>$(id).onclick=fn;
const stateKey='teseracto:layout:2',names={patch:'Panel',switch:'Switch',pack:'3 Mini',mini:'Mini',nas:'NAS',custom:'Otro'};
let a=initial(),pct=75,selected='S2',last=75,ref=null,foreign=false,timeout;
let stage;
function flash(message){
 $('toast').textContent=message;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').textContent='',2400)
}
try{
 const data=location.hash.startsWith('#v2=')?location.hash.slice(4):'';
 const value=data||localStorage.getItem(stateKey);
 if(value){({a,pct}=deserialize(value));last=pct||75; foreign=!!data;}
}catch{flash('Montaje no válido. Se muestra el ejemplo.')}
function save(){
 const data=serialize(a,pct);
 try{localStorage.setItem(stateKey,data);$('local').textContent='Guardado en este navegador.'}catch{$('local').textContent='Solo en esta pestaña. Copia el enlace para guardarlo.'}
 if(foreign)try{history.replaceState(null,'','#v2='+data)}catch{}
}
$('local').textContent=foreign?'Enlace abierto · sin cambios locales.':'Los cambios se guardan en este navegador.';
let baseline=simulate({}),traces=simulate(a);
const read=()=>flux(traces,pct,baseline);
function update(){
 $('total').textContent=watts(a)+' W';
 $('capacity').textContent=`${Object.keys(a).length} de 13 posiciones · 520 / 300 mm`;
 $('flow').textContent=read().toFixed(1)+' %';
 $('fill').style.width=read()+'%';
 $('rate').textContent=pct+' %';
 $('power').value=pct;
 $('fan').setAttribute('aria-pressed',String(!!pct));
 let delta=ref===null?0:read()-ref;
 $('diff').textContent=ref===null?'':`${delta>0?'+':''}${delta.toFixed(2)} pts`;
 $('compare').textContent=ref===null?'Fijar referencia':`Quitar ref. ${ref.toFixed(1)} %`;
 stage?.speed(pct,read());
}
function pick(k){selected=k; render();stage?.select(k)}
function mutate(b,k){
 a=b;selected=k;traces=simulate(a);
 save();render();update();stage?.rack(a,k,traces.paths)
}
function render(){
 $('error').textContent='';
 const button=k=>`<button data-slot="${k}" aria-label="${label(k)}: ${a[k]?catalog[a[k].id][0]:'libre'}" class="${a[k]?'':'empty'}" aria-pressed="${k===selected}">${k==='C'?`<span>Núcleo</span><span>${a.C?catalog[a.C.id][0]:'+ Asignar'}</span>`:a[k]?names[a[k].id]:'+'}</button>`;
 $('core').innerHTML=button('C');
 let grid='<span></span>';
 for(let k of ['S','E','N','W'])grid+=`<span>${faces[k]}</span>`;
 for(let y=1;y<=3;y++){grid+=`<span class="lvl">${['','Alto','Medio','Bajo'][y]}</span>`;for(let k of ['S','E','N','W'])grid+=button(k+y)}
 $('matrix').innerHTML=grid;
 document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{pick(b.dataset.slot);document.querySelector(`[data-slot="${selected}"]`).focus({preventScroll:true})});
 const e=a[selected],limits=bounds(selected), form=$('picker');
 const options=Object.keys(catalog).map(id=>`<option value="${id}" ${id==='nas'&&selected!=='C'?'disabled':''}>${catalog[id][0]}${id==='nas'&&selected!=='C'?' · solo núcleo':''}</option>`).join('');
 form.innerHTML=`<h3>${label(selected)}${e?'':' · Libre'}</h3><p class="muted">Espacio: ${limits.join(' × ')} mm</p>
 <label>Equipo<select id="type" ${e?'disabled':''}>${options}</select></label>
 <div class="fields">${['Ancho','Alto','Fondo','Vatios'].map((name,i)=>`<label>${name}<input type="number" min="${i===3?0:10}" max="${i===3?5000:limits[i]}" step="1" inputmode="numeric" id="${['w','h','d','watts'][i]}"></label>`).join('')}</div>
 <div class="row"><button class="primary" id="apply">${e?'Guardar cambios':'Asignar equipo'}</button>${e?'<button class="remove" id="del">Quitar</button>':''}</div>
 ${e?'<div class="line transfer"><label class="move">Mover a<select id="to"></select></label><button id="move">Mover</button></div>':''}`;
 const fields=['w','h','d','watts'];
 function preset(v){
  $('type').value=v.id;
  fields.forEach(p=>$(p).value=v[p]);$('error').textContent=''
 }
 preset(e||manufacture(selected==='C'?'nas':'mini'));
 $('type').onchange=()=>preset(manufacture($('type').value));
 on('apply',()=>{
  try{
   let item={id:$('type').value};
   fields.forEach(p=>item[p]=$(p).valueAsNumber);
   mutate(install(remove(a,selected),selected,item),selected);
   flash(e?'Cambios guardados':'Equipo asignado')
  }catch(ex){$('error').textContent=ex.message}
 });
 if(!e)return;
 on('del',()=>{mutate(remove(a,selected),selected);flash('Equipo retirado')});
 const dest=$('to');
 for(let k of slots)if(k!==selected){
  let why='';
  try{move(a,selected,k)}catch{why=a[k]?'ocupado':'no cabe'}
  const op=new Option(label(k)+(why?' · '+why:''),k); op.disabled=!!why; dest.add(op)
 }
 const available=[...dest.options].filter(opt=>!opt.disabled);
 if(available.length)dest.value=(available.find(opt=>opt.value[0]!==selected[0]&&opt.value[1]===selected[1])||available[0]).value;
 else {dest.innerHTML='<option>Sin espacio compatible</option>';dest.disabled=$('move').disabled=true}
 on('move',()=>{let k=dest.value;try{mutate(move(a,selected,k),k);flash('Movido a '+label(k))}catch(ex){$('error').textContent=ex.message}})
}
function fan(p){pct=p;last=p||last;update();save()}
$('power').oninput=ev=>fan(+ev.target.value);
on('fan',()=>fan(pct?0:last));
on('compare',()=>{ref=ref===null?read():null;update()});
on('explain',()=>$('info').showModal());
on('restore',()=>$('ask').showModal());
on('confirm',()=>{pct=last=75;ref=null;mutate(initial(),'S2');stage?.home()});
on('share',async()=>{
 let url=new URL(location.href);url.search='';url.hash='v2='+serialize(a,pct);
 try{await navigator.clipboard.writeText(url.href);flash('Enlace copiado con el montaje actual')}
 catch{$('url').value=url.href;$('manual').showModal();$('url').select()}
});
render();update();
try{
 stage=await build(pick);
 stage.rack(a,selected,traces.paths);update();
 $('loading').hidden=true;
}catch(e){
 console.warn('Escena 3D:',e.message);
 $('loading').textContent='3D no disponible. Abre el enlace en Chrome o Safari con WebGL 2 habilitado. Puedes seguir probando el montaje y el índice.';
 $('motionStatus').textContent='Visualización 3D no disponible';
 ['camera','home','minus','plus','shell','air','pause'].forEach(id=>$(id).disabled=true);
 $('helper').textContent='Vista no disponible'
}
})()
