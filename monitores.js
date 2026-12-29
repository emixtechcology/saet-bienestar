/* SAET Bienestar · Seguimiento de mandos de campo (subregionales, enlaces regionales y monitores)
   Lo usa: Administrador */

function vMonitores(){
 const sem=deSemana(),mon=S.personal.filter(p=>MANDOS_CAMPO.includes(p.rol)&&p.estatus==='Activo').sort((a,b)=>(MANDOS_CAMPO.indexOf(a.rol)+a.region+a.nombre).localeCompare(MANDOS_CAMPO.indexOf(b.rol)+b.region+b.nombre));
 $('#vista').innerHTML=`<div class="filtros">${navSemana()}</div><div class="grid tarjetas">${mon.map(m=>{const l=sem.filter(a=>a.asignadoA===m.id).sort((a,b)=>(a.fecha+a.hora).localeCompare(b.fecha+b.hora)),lc=l.filter(a=>!esPermiso(a)),ok=lc.filter(hecha).length,p=lc.length?Math.round(ok/lc.length*100):0;
  return`<div class="card"><div class="fila" style="margin-bottom:12px">${avatar(m)}<div class="sp"><b>${esc(m.nombre)}</b><div class="sm mute">${ROL[m.rol]} · ${esc(m.zona||m.region||'')}</div><div class="sm mute">${l.length} actividades · ${ok} con evidencia · ${l.filter(a=>esSup(a)&&hecha(a)).length} visitas de supervisión</div></div><b class="serif" style="font-size:20px;color:var(--g700)">${p}%</b></div>
  <div class="barra" style="margin-bottom:8px"><i style="width:${p}%"></i></div>${l.slice(0,5).map(a=>`<button class="chip e-${cls(estado(a))}" onclick="detalle('${a.id}')"><b>${esc(a.titulo)}</b><span>${fechaTxt(a.fecha)} ${esc(horarioTxt(a))}</span></button>`).join('')||'<div class="sm mute">Sin actividades cargadas esta semana.</div>'}${l.length>5?`<div class="mas">+ ${l.length-5} más</div>`:''}</div>`}).join('')}</div>
 ${mon.length?'':'<div class="card vacio">Aún no hay subregionales, enlaces regionales ni monitores. Agrégalos en Personal.</div>'}`;
}
