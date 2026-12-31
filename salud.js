/* SAET Bienestar · Mi equipo de Salud
   Lo usan: Monitores (su región) y Subregionales (su subregión).
   Los Servidores de la Salud reportan a ellos, no a los enlaces: aquí los aprueban, les asignan
   actividades y les validan evidencias. El director regional y el administrador también los ven. */

function vSalud(){
 const gente=S.personal.filter(p=>p.id!==S.user.id&&esSaludP(p)).sort((a,b)=>(a.estatus==='Pendiente'?0:1)-(b.estatus==='Pendiente'?0:1)||a.nombre.localeCompare(b.nombre)),ids=new Set(gente.map(p=>p.id));
 const acts=deSemana().filter(a=>ids.has(a.asignadoA)).sort((a,b)=>(a.fecha+(a.hora||'')).localeCompare(b.fecha+(b.hora||'')));
 const evs=S.evs.filter(e=>ids.has(e.usuarioId)),pv=evs.filter(e=>e.validacion==='Por validar'),nPend=gente.filter(p=>p.estatus==='Pendiente').length;
 const t=S.tabSal||(nPend?'gente':'evidencias');
 const tabs=[['gente',`Personas (${gente.length})`],['actividades',`Actividades (${acts.length})`],['evidencias',`Por validar (${pv.length})`]];
 const cuerpo=t==='gente'?cajaClaves()+(gente.length?`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${gente.map(tarjetaPersona).join('')}</div>`:'<div class="card vacio">Aún no hay Servidores de la Salud en tu territorio.<br>Compárteles la clave de su municipio: al registrarse eligen <b>Salud</b> y te aparecen aquí para aprobarlos.</div>')
  :t==='actividades'?(acts.length?`<div class="card">${acts.map(itemAct).join('')}</div>`:'<div class="card vacio">Tu equipo de Salud no tiene actividades esta semana.</div>')
  :pv.length?`<div class="grid tarjetas">${pv.map(tarjetaEv).join('')}</div>`:'<div class="card vacio">No hay evidencias por validar.</div>';
 $('#vista').innerHTML=`<div class="filtros">${navSemana()}<span class="sp"></span><button class="btn" onclick="nuevaActividad()">${ic('mas')}Nueva actividad</button></div>
 <div class="filtros"><div class="tabs">${tabs.map(([k,x])=>`<button class="${t===k?'on':''}" onclick="S.tabSal='${k}';vSalud()">${x}</button>`).join('')}</div></div>${cuerpo}`;
}
