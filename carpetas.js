/* SAET Bienestar · Evidencias en carpetas
   Tres formas de ver las evidencias:
   · Por territorio: Región → Subregión o Municipio → (Por revisar · Revisadas por fecha y actividad)
   · Por cargo:      Cargo → Región → (Por revisar · Revisadas por fecha y actividad)
   · General:        la lista completa con filtros
   Al validar o rechazar, la evidencia pasa de "Por revisar" a la carpeta "fecha · actividad" de Revisadas
   (y en Google Drive sus fotos se mueven a esa misma carpeta). */

const ORDEN_REG=['Región Centro','Región Cárdenas','Región Nacajuca','Región Teapa','Región Macuspana','Región Tenosique'];
const CARGOS_EV=[['regional','Directores regionales'],['subregional','Subregionales'],['enlacereg','Enlaces regionales'],['monitor','Monitores'],['encargado','Enlaces municipales'],['servidor','Servidores de Bienestar y Salud']];
const SIN_ZONA='Mandos de la región';
function infoEv(e){const a=S.acts.find(x=>x.id===e.actividadId)||{},p=S.personal.find(x=>x.id===e.usuarioId)||(e.usuarioId===S.user.id?S.user:{});
 return{a,rol:p.rol||'servidor',region:e.region||p.region||'Sin región',zona:e.zona||'',fecha:(a.fecha||String(e.fecha).slice(0,10)),titulo:a.titulo||'Actividad'}}
const revisada=e=>e.validacion==='Validada'||e.validacion==='Rechazada';
const svgCarpeta='<svg viewBox="0 0 48 40" class="ico-carpeta"><path d="M3 8a4 4 0 0 1 4-4h11l5 5h18a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="var(--oro)"/><path d="M3 14h42v18a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="var(--oro2,#E2C27A)"/></svg>';

function vEvidencias(){
 const modo=S.evModo||(jefe()?'territorio':'general'),R=S.evRuta=S.evRuta||[];
 const cab=`<div class="filtros">${navSemana()}<span class="sp"></span><div class="seg">${[['territorio','Por territorio'],['cargo','Por cargo'],['general','General']].map(([k,t])=>`<button class="${modo===k?'on':''}" onclick="S.evModo='${k}';S.evRuta=[];vEvidencias()">${k==='general'?'':ic('carpeta')}${t}</button>`).join('')}</div></div>`;
 if(modo==='general'){$('#vista').innerHTML=cab+htmlEvGeneral();return}
 const evs=S.evs.map(e=>({e,...infoEv(e)}));
 const u=S.user,base=modo==='territorio'?(soloZona()?[u.region,u.zona]:['regional','encargado'].includes(u.rol)?[u.region]:[]):(u.rol==='regional'?[]:[]);
 const ruta=[...(modo==='territorio'?base:[]),...R];
 // filtrar por la ruta
 let l=evs;const niveles=modo==='territorio'?['region','zona']:['rol','region'];
 ruta.slice(0,2).forEach((v,i)=>{const k=niveles[i];l=l.filter(x=>k==='zona'?(x.zona||SIN_ZONA)===v:x[k]===v)});
 const migas=[[modo==='territorio'?'Todas las regiones':'Todos los cargos',0],...ruta.map((v,i)=>[i===0&&modo==='cargo'?(CARGOS_EV.find(c=>c[0]===v)||[,v])[1]:v.startsWith('F:')?fechaTxt(v.slice(2,12))+' · '+v.slice(13):v,i+1])];
 const bc=`<div class="migas carpeta-migas">${migas.map(([t,i],k)=>k<migas.length-1&&i>=base.length?`<a onclick="S.evRuta=S.evRuta.slice(0,${Math.max(0,i-(modo==='territorio'?base.length:0))});vEvidencias()">${esc(t)}</a><span>›</span>`:k<migas.length-1?`<span class="mute">${esc(t)}</span><span>›</span>`:`<b>${esc(t)}</b>`).join('')}</div>`;
 let cuerpo;
 if(ruta.length<2){
  const k=niveles[ruta.length];const g={};
  l.forEach(x=>{const v=k==='zona'?(x.zona||SIN_ZONA):x[k];(g[v]=g[v]||[]).push(x)});
  let claves=Object.keys(g);
  if(k==='rol')claves=CARGOS_EV.map(c=>c[0]).filter(c=>g[c]);
  else if(k==='region')claves.sort((a,b)=>(ORDEN_REG.indexOf(a)+99)%999-(ORDEN_REG.indexOf(b)+99)%999||a.localeCompare(b));
  else claves.sort((a,b)=>(a===SIN_ZONA)-(b===SIN_ZONA)||a.localeCompare(b,'es',{numeric:true}));
  cuerpo=claves.length?`<div class="grid carpetas">${claves.map(c=>tarjetaCarpeta(k==='rol'?(CARGOS_EV.find(x=>x[0]===c)||[,c])[1]:c,g[c].map(x=>x.e),`S.evRuta.push(${JSON.stringify(c).replace(/"/g,'&quot;')});vEvidencias()`)).join('')}</div>`:'<div class="card vacio">No hay evidencias en esta semana.</div>';
 } else if(!ruta[2]){
  cuerpo=interiorCarpeta(l);
 } else {
  const [fe,ti]=ruta[2].slice(2).split('|');const sel=l.filter(x=>x.fecha===fe&&x.titulo===ti&&revisada(x.e));
  cuerpo=`<div class="fila wrap" style="margin-bottom:10px"><span class="badge b-oro">${fechaTxt(fe)}</span><b>${esc(ti)}</b><span class="mute sm">${sel.length} evidencias revisadas · ${sel.filter(x=>x.e.validacion==='Validada').length} validadas</span></div>
   <div class="grid tarjetas">${sel.map(x=>tarjetaEv(x.e)).join('')}</div>`;
 }
 $('#vista').innerHTML=cab+bc+cuerpo;
}
function tarjetaCarpeta(nombre,evs,accion){
 const pv=evs.filter(e=>e.validacion==='Por validar').length,va=evs.filter(e=>e.validacion==='Validada').length,rc=evs.filter(e=>e.validacion==='Rechazada').length,sos=evs.filter(e=>e.verificacion==='Sospechosa').length;
 const p=evs.length?Math.round(va/evs.length*100):0;
 return`<button class="card carpeta" onclick="${accion}">${svgCarpeta}${pv?`<span class="pv" title="Por revisar">${pv}</span>`:''}
  <b>${esc(nombre)}</b><span class="sm mute">${evs.length} ${evs.length===1?'evidencia':'evidencias'} · ${va} validadas${rc?` · ${rc} rechazadas`:''}</span>
  <div class="barra"><i style="width:${p}%"></i></div>${sos?`<span class="sm" style="color:var(--bad)">! ${sos} sospechosa${sos>1?'s':''}</span>`:''}</button>`;
}
/* Dentro de una carpeta: lo que falta revisar y las revisadas en carpetas "fecha · actividad" */
function interiorCarpeta(l){
 const pend=l.filter(x=>!revisada(x.e)).sort((a,b)=>Number(a.e.puntaje||101)-Number(b.e.puntaje||101)),rev=l.filter(x=>revisada(x.e));
 const porFecha={};rev.forEach(x=>{const f=porFecha[x.fecha]=porFecha[x.fecha]||{};(f[x.titulo]=f[x.titulo]||[]).push(x.e)});
 const n=k=>l.filter(x=>x.e.validacion===k).length;
 return`<div class="tiles2"><div class="tile2"><b>${l.length}</b><span>Evidencias</span></div><div class="tile2" style="--c:var(--warn)"><b>${pend.length}</b><span>Por revisar</span></div>
  <div class="tile2" style="--c:var(--ok)"><b>${n('Validada')}</b><span>Validadas</span></div><div class="tile2" style="--c:var(--bad)"><b>${n('Rechazada')}</b><span>Rechazadas</span></div>
  <div class="tile2" style="--c:var(--bad)"><b>${l.filter(x=>x.e.verificacion==='Sospechosa').length}</b><span>Sospechosas</span></div></div>
 <div class="seccion-carpeta"><h3>${ic('evidencias')} Por revisar <span class="badge">${pend.length}</span></h3><p class="sm mute">Primero las más sospechosas. Al validarlas o rechazarlas pasan a su carpeta de revisadas.</p>
  ${pend.length?`<div class="grid tarjetas">${pend.map(x=>tarjetaEv(x.e)).join('')}</div>`:'<div class="card vacio sm">Todo revisado en esta carpeta. ✓</div>'}</div>
 <div class="seccion-carpeta"><h3>${ic('carpeta')} Revisadas <span class="badge">${rev.length}</span></h3><p class="sm mute">Organizadas por fecha y actividad.</p>
  ${Object.keys(porFecha).sort().reverse().map(f=>`<div class="dia-carpeta"><div class="dia-cab">${fechaTxt(f)}</div><div class="grid carpetas mini">${Object.entries(porFecha[f]).map(([t,es])=>tarjetaCarpeta(t,es,`S.evRuta.push(${JSON.stringify('F:'+f+'|'+t).replace(/"/g,'&quot;')});vEvidencias()`)).join('')}</div></div>`).join('')||'<div class="card vacio sm">Aún no hay evidencias revisadas en esta carpeta.</div>'}</div>`;
}
