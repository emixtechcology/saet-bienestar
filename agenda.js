/* SAET Bienestar · Agenda semanal, nueva actividad y planear con IA
   Lo usa: Regional, Encargado (y Monitor al crear sus actividades) */

async function moverSemana(n){S.semana=n?mas(S.semana,7*n):lunes(new Date());const a=iso(S.semana),b=iso(mas(S.semana,6));
 if(a<S.rango.desde||b>S.rango.hasta){try{await cargar(S.semana)}catch(e){toast(e.message)}}pintar()}
const navSemana=()=>`<div class="fila"><button class="btn sec ch" onclick="moverSemana(-1)" aria-label="Semana anterior">${ic('izq')}</button><button class="btn sec ch" onclick="moverSemana(0)">Hoy</button><button class="btn sec ch" onclick="moverSemana(1)" aria-label="Semana siguiente">${ic('der')}</button><b class="serif" style="font-size:16px">${fechaTxt(iso(S.semana))} – ${fechaTxt(iso(mas(S.semana,6)))}</b></div>`;
const zonasVisibles=()=>[...new Set(S.personal.map(p=>p.zona).filter(Boolean))].sort();
const rolDe=id=>(S.personal.find(p=>p.id===id)||(id===S.user.id?S.user:{})).rol||'servidor';
function vAgenda(){
 const f=S.f,q=(f.q||'').toLowerCase(),vista=S.agVista||'general';
 const sem=deSemana().filter(a=>(!f.zona||a.zona===f.zona)&&(!f.est||estado(a)===f.est)&&(!f.cargo||rolDe(a.asignadoA)===f.cargo)&&(!q||(a.titulo+a.asignadoNombre+a.lugar).toLowerCase().includes(q)));
 const cargos=CARGOS_EV.filter(([k])=>RANGO[k]>=RANGO[S.user.rol]||S.user.rol==='admin');
 $('#vista').innerHTML=`<div class="filtros">${navSemana()}<span class="sp"></span><div class="seg"><button class="${vista==='general'?'on':''}" onclick="S.agVista='general';vAgenda()">General</button><button class="${vista==='cargo'?'on':''}" onclick="S.agVista='cargo';vAgenda()">${ic('perfil')}Por cargo</button></div></div>
 <div class="filtros">
  <select onchange="S.f.cargo=this.value;vAgenda()" aria-label="Cargo"><option value="">Todos los cargos</option>${cargos.map(([k,t])=>`<option value="${k}" ${f.cargo===k?'selected':''}>${t}</option>`).join('')}</select>
  <input placeholder="Buscar…" value="${esc(f.q||'')}" onchange="S.f.q=this.value;vAgenda()">
  ${!soloZona()?`<select onchange="S.f.zona=this.value;vAgenda()"><option value="">Todas las zonas</option>${zonasVisibles().map(z=>`<option ${f.zona===z?'selected':''}>${esc(z)}</option>`).join('')}</select>`:''}
  <select onchange="S.f.est=this.value;vAgenda()"><option value="">Todo estatus</option>${['Pendiente','Vencida','Con evidencia','Validada','Rechazada','Permiso'].map(e=>`<option ${f.est===e?'selected':''}>${e}</option>`).join('')}</select>
  <button class="btn sec" onclick="ir('carga')">${ic('carga')}Carga masiva</button><button class="btn oro" onclick="planearIA()">${ic('ia')}Planear con IA</button><button class="btn" onclick="nuevaActividad()">${ic('mas')}Nueva actividad</button></div>
 ${vista==='cargo'?agendaPorCargo(sem,cargos):`<div class="semana">${dias7().map(d=>{const k=iso(d),l=agruparEquipo(sem.filter(a=>a.fecha===k)).sort((a,b)=>a.hora.localeCompare(b.hora)),ab=S.f.abierto===k;
  return`<div class="col ${k===hoy()?'hoy':''}"><header><span>${d.toLocaleDateString('es-MX',{weekday:'long'})}</span><b>${d.getDate()}</b></header>
  ${(ab?l:l.slice(0,6)).map(a=>`<button class="chip e-${cls(estado(a))}" onclick="detalle('${a.id}')"><b>${horarioTxt(a)?esc(horarioTxt(a))+' · ':''}${esc(a.titulo)}</b><span>${a.n>1?`${ic('perfil')} Equipo de ${a.n} personas`:esc(a.asignadoNombre)}</span></button>`).join('')}
  ${l.length>6&&!ab?`<button class="mas" onclick="S.f.abierto='${k}';vAgenda()">+ ${l.length-6} más</button>`:''}${l.length?'':'<div class="mute sm" style="padding:4px">Sin actividades</div>'}</div>`}).join('')}</div>`}`;
}
/* Agenda por cargo: cada cargo como carpeta, con una fila por persona y sus actividades de la semana día por día */
function agendaPorCargo(sem,cargos){
 const dias=dias7().map(iso);
 const html=cargos.map(([k,t])=>{const l=sem.filter(a=>rolDe(a.asignadoA)===k);if(!l.length)return'';
  const per={};l.forEach(a=>(per[a.asignadoA]=per[a.asignadoA]||{nombre:a.asignadoNombre,zona:a.zona||a.region,acts:[]}).acts.push(a));
  const lc=l.filter(a=>!esPermiso(a)),ok=lc.filter(hecha).length,ex=lc.filter(a=>a.fecha<=hoy()).length,pc=ex?Math.round(lc.filter(a=>a.fecha<=hoy()&&hecha(a)).length/ex*100):null;
  return`<details class="card cargo-ag" ${S.agAbierto===k||cargos.length<3?'open':''} ontoggle="if(this.open)S.agAbierto='${k}'"><summary>${svgCarpeta}<div class="sp"><b>${t}</b><div class="sm mute">${Object.keys(per).length} personas · ${l.length} actividades · ${ok} con evidencia</div></div>${pc!=null?`<b class="serif" style="font-size:20px;color:var(--${pc>=80?'ok':pc>=50?'warn':'bad'})">${pc}%</b>`:''}</summary>
  <div class="tabla"><table class="tr ag-cargo"><tr><th>Persona</th>${dias.map(d=>`<th class="${d===hoy()?'hoy':''}">${new Date(d+'T12:00').toLocaleDateString('es-MX',{weekday:'short',day:'numeric'})}</th>`).join('')}</tr>
  ${Object.values(per).sort((a,b)=>(a.zona+a.nombre).localeCompare(b.zona+b.nombre)).map(p=>`<tr><td class="persona-c"><b>${esc(p.nombre)}</b><div class="sm mute">${esc(p.zona||'')}</div></td>${dias.map(d=>`<td class="${d===hoy()?'hoy':''}">${p.acts.filter(a=>a.fecha===d).sort((a,b)=>(a.hora||'').localeCompare(b.hora||'')).map(a=>`<button class="mini-act e-${cls(estado(a))}" onclick="detalle('${a.id}')" title="${esc(a.titulo)}">${horarioTxt(a)?`<small>${esc(bloquesDe(a)[0].inicio)}</small> `:''}${esc(a.titulo)}</button>`).join('')}</td>`).join('')}</tr>`).join('')}</table></div></details>`}).join('');
 return html||'<div class="card vacio">No hay actividades con estos filtros esta semana.</div>';
}

/* En la semana, una tarjeta por actividad en equipo ("Equipo de 7 personas") en lugar de una por persona */
const PEOR=['Vencida','Rechazada','Pendiente','Con evidencia','Validada','Permiso'];
function agruparEquipo(l){const g={};l.forEach(a=>{const k=a.grupo&&companeros(a).length?a.grupo+'|'+a.fecha:a.id;(g[k]=g[k]||[]).push(a)});
 return Object.values(g).map(x=>{if(x.length===1)return x[0];const peor=x.slice().sort((a,b)=>PEOR.indexOf(estado(a))-PEOR.indexOf(estado(b)))[0];return{...peor,n:x.length}})}
function selector(){
 const u=S.user,gente=S.personal.filter(p=>p.estatus==='Activo'&&p.id!==u.id&&RANGO[p.rol]>RANGO[u.rol]);
 if(esCampo()&&!gente.length) return '<p class="sm mute">La actividad se registra a tu nombre.</p>';
 return `<label>Asignar a *</label><div class="fila" style="margin-bottom:8px"><input id="selQ" placeholder="Buscar persona o zona…" oninput="filtrarSel()">
  <button class="btn sec ch" onclick="document.querySelectorAll('#selL label:not(.hide) input').forEach(i=>i.checked=true)">Todos</button></div>
  <div class="lista" id="selL"><label data-t="yo ${esc(u.nombre.toLowerCase())}" class="yo"><input type="checkbox" value="${u.id}" ${esCampo()&&S.vista!=='salud'?'checked':''}>${avatar(u)}<span class="sp"><b>Yo también participo</b><br><small class="mute">${esc(u.nombre)} · ${ROL[u.rol]}</small></span></label>${gente.sort((a,b)=>(a.zona+a.nombre).localeCompare(b.zona+b.nombre)).map(p=>`<label data-t="${esc((p.nombre+' '+p.zona+' '+p.region+' '+ROL[p.rol]).toLowerCase())}"><input type="checkbox" value="${p.id}">${avatar(p)}<span class="sp">${esc(p.nombre)}<br><small class="mute">${rolTxt(p)} · ${esc(p.zona||p.region||'')}</small></span></label>`).join('')||'<div class="vacio">Aún no hay personal activo.</div>'}</div>`;
}
function filtrarSel(){const q=val('selQ').toLowerCase();document.querySelectorAll('#selL label').forEach(l=>l.classList.toggle('hide',!l.dataset.t.includes(q)))}
const elegidos=()=>[...document.querySelectorAll('#selL input:checked')].map(i=>i.value);
function nuevaActividad(){
 modal(`<h2>Nueva actividad</h2>
 <div class="campo"><label>Título *</label><input id="aT" placeholder="Ej. Visitas de seguimiento en Villa Aldama"></div>
 <div class="dos"><div class="campo"><label for="aTipo">Tipo de actividad</label>${selectConOtra('aTipo',TIPOS,'','¿Qué actividad es?','Ej. Entrega de tarjetas, recorrido con el delegado…')}<p class="sm mute hide" id="aTn" style="margin:6px 2px 0"></p></div><div class="campo"><label>Lugar</label><input id="aL"></div></div>
 <div class="dos"><div class="campo"><label>Fecha *</label><input id="aF" type="date" value="${hoy()}"></div><div class="campo"><label for="aR">Repetir</label><select id="aR"><option value="">Solo ese día</option><option value="lv">Hasta el viernes de esa semana</option><option value="semana">Hasta el domingo de esa semana</option></select></div></div>
 <div class="campo"><label>Horario <span class="mute">(inicio y fin; puedes agregar más de uno)</span></label>${editorHorarios('aHor')}</div>
 <div class="campo"><label>Indicaciones</label><textarea id="aD" rows="2"></textarea></div>
 <div class="campo">${selector()}</div>
 ${!esCampo()||S.personal.some(esSaludP)?`<div class="campo"><label for="aM">Si la asignas a varias personas, ¿cómo se entrega la evidencia?</label><select id="aM"><option value="">Cada participante sube su propia evidencia</option><option value="equipo">Una sola evidencia por todo el equipo</option></select>
  <p class="sm mute" style="margin:6px 2px 0">Con "una por equipo", la primera persona que suba la evidencia la entrega por todos, y al validarla o rechazarla aplica para todo el equipo.</p></div>`:''}
 <button class="btn" style="width:100%" onclick="try{const base={titulo:val('aT'),tipo:valOtra('aTipo','Escribe qué actividad es'),lugar:val('aL'),horarios:leerHorarios('aHor'),descripcion:val('aD')};if(!val('aF'))throw new Error('Falta la fecha');guardarActs(this,fechasRepetir(val('aF'),val('aR')).map(f=>({...base,fecha:f})))}catch(e){toast(e.message)}">Guardar actividad</button>`);
 $('#aTipo').addEventListener('change',notaTipo);
}
function notaTipo(){const t=val('aTipo'),n=$('#aTn');if(!n)return;n.classList.toggle('hide',![TIPO_PERMISO,TIPO_INCAPACIDAD].includes(t));
 n.textContent=t===TIPO_PERMISO?'No pide evidencia y no afecta el cumplimiento de la persona.':'Sí pide evidencia: la foto de la hoja de incapacidad. Si dura varios días, regístrala una sola vez, en el primer día, y anota las fechas en Indicaciones.'}
function guardarActs(b,lista){ocupado(b,async()=>{
 if(lista.some(x=>!x.titulo||!x.fecha)) throw new Error('Falta el título o la fecha');
 const r=await api('guardarActividad',{actividades:lista,asignados:elegidos(),modo:($('#aM')||{}).value||''});
 S.acts.push(...r.nuevas);S.equipo.push(...r.nuevas.map(({id,grupo,fecha,asignadoA,asignadoNombre,zona,region,estatus,modo})=>({id,grupo,fecha,asignadoA,asignadoNombre,zona,region,estatus,modo})));cerrar();toast(r.nuevas.length===1?'Se creó 1 actividad':'Se crearon '+r.nuevas.length+' actividades');pintar()})}
function planearIA(){
 S.borr=[];
 modal(`<h2>${ic('ia')} Planear la semana con IA</h2><div class="ia"><label>Escribe o dicta tu plan tal como lo dirías</label>
 <textarea id="iaT" rows="4" placeholder="Ej. El martes a las 9 asamblea informativa en el parque de Tamulté; miércoles y jueves visitas domiciliarias en la colonia Gaviotas; viernes 10 am reunión de trabajo en la Delegación."></textarea>
 <button class="btn oro" style="margin-top:10px" onclick="pedirPlan(this)">${ic('ia')}Convertir en actividades</button></div>
 <div id="iaR" style="margin:14px 0"></div><div class="campo">${selector()}</div>
 <button class="btn" style="width:100%" onclick="guardarActs(this,S.borr)">Crear actividades</button>`,640);
}
function pedirPlan(b){ocupado(b,async()=>{S.borr=await api('ia',{tipo:'agenda',texto:val('iaT')},120000);pintarPlan()})}
function pintarPlan(){$('#iaR').innerHTML=S.borr.map((x,i)=>`<div class="item"><div class="sp"><div class="t">${esc(x.titulo)}</div><div class="s">${esc(x.tipo)} · ${fechaTxt(x.fecha)} ${esc(x.hora||'')} · ${esc(x.lugar||'')}</div></div><button class="btn bad ch" onclick="S.borr.splice(${i},1);pintarPlan()">Quitar</button></div>`).join('')||'<p class="mute sm">Sin actividades propuestas.</p>'}
