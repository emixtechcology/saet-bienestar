/* SAET Bienestar · Personal: altas, aprobaciones, bajas y PIN
   Lo usa: Administrador, Regional y Encargado */

const enlace=(v,base)=>/^https?:\/\//.test(v)?v:base+String(v).replace(/^@/,'');
function tarjetaPersona(p){const yo=S.user,gest=yo.rol==='admin'||(yo.rol==='regional'&&cargosDe(p).every(c=>c.region===yo.region&&['subregional','enlacereg','monitor','encargado','servidor'].includes(c.rol)))||(['encargado','monitor','subregional'].includes(yo.rol)&&cargosDe(p).every(c=>c.rol==='servidor')),edita=gest&&['admin','regional'].includes(yo.rol);
 return`<div class="card persona">${avatar(p,'g')}<h4>${esc(p.nombre)}</h4><div class="fila wrap" style="justify-content:center"><span class="badge">${rolTxt(p)}</span>${p.estatus!=='Activo'?badge(p.estatus):''}</div>${cargosDe(p).slice(1).map(c=>`<div class="cargo-mas">+ ${esc(txtCargo(c))}</div>`).join('')}
 <div class="sm mute">${esc(p.zona||p.region||'Estatal')}</div>${yo.rol!=='encargado'||gest?`<div class="sm mute">${esc(p.curp)}</div>`:''}
 <div class="redes">${p.telefono?`<a href="tel:${esc(p.telefono)}" title="Llamar">${ic('tel')}</a>`:''}${p.facebook?`<a target="_blank" rel="noopener" href="${esc(enlace(p.facebook,'https://facebook.com/'))}" title="Facebook">${ic('fb')}</a>`:''}${p.instagram?`<a target="_blank" rel="noopener" href="${esc(enlace(p.instagram,'https://instagram.com/'))}" title="Instagram">${ic('ig')}</a>`:''}</div>
 ${gest&&p.id!==yo.id?`<div class="fila wrap" style="justify-content:center;margin-top:4px">${p.estatus==='Pendiente'?`<button class="btn ok ch" onclick="estatusPersona('${p.id}','Activo',this)">Aprobar</button>`:''}
  ${edita?`<button class="btn sec ch" onclick="formaPersona('${p.id}')">Editar</button>`:''}${p.estatus==='Activo'?`<button class="btn sec ch" onclick="nuevoPin('${p.id}',this)">Nuevo PIN</button><button class="btn bad ch" onclick="estatusPersona('${p.id}','Baja',this)">Baja</button>`:''}${p.estatus==='Baja'?`<button class="btn sec ch" onclick="estatusPersona('${p.id}','Activo',this)">Reactivar</button>`:''}</div>`:''}</div>`}
function vPersonal(){
 const f=S.f,q=(f.q||'').toLowerCase(),cuenta=r=>S.personal.filter(p=>tieneCargo(p,r)&&p.estatus==='Activo').length;
 const l=S.personal.filter(p=>p.rol!=='admin'&&(!f.rol||tieneCargo(p,f.rol))&&(!f.eq||(p.rol==='servidor'&&(f.eq==='Salud')===esSaludP(p)))&&(!f.zona||p.zona===f.zona)&&(!f.est||p.estatus===f.est)&&(!q||(p.nombre+p.curp).toLowerCase().includes(q)))
  .sort((a,b)=>(a.estatus==='Pendiente'?0:1)-(b.estatus==='Pendiente'?0:1)||a.nombre.localeCompare(b.nombre));
 $('#vista').innerHTML=`<div class="grid tiles">${[['regional','Direcciones regionales'],['subregional','Subregionales'],['enlacereg','Enlaces regionales'],['monitor','Monitores'],['encargado','Enlaces municipales'],['servidor','Servidores de Bienestar y Salud']].map(([r,t])=>`<div class="tile"><i>${ic('personal')}</i><div><b>${cuenta(r)}</b><span>${t}</span></div></div>`).join('')}</div>
 ${cajaClaves()}
 <div class="filtros"><input placeholder="Buscar nombre o CURP…" value="${esc(f.q||'')}" onchange="S.f.q=this.value;vPersonal()">
  <select onchange="S.f.rol=this.value;vPersonal()"><option value="">Todos los roles</option>${Object.keys(ROL).slice(1).map(r=>`<option value="${r}" ${f.rol===r?'selected':''}>${ROL[r]}</option>`).join('')}</select>
  ${S.user.rol!=='encargado'?`<select onchange="S.f.eq=this.value;vPersonal()" aria-label="Equipo"><option value="">Bienestar y Salud</option>${[['Bienestar','Solo equipo Bienestar'],['Salud','Solo equipo Salud']].map(([k,t])=>`<option value="${k}" ${f.eq===k?'selected':''}>${t}</option>`).join('')}</select>`:''}
  ${!soloZona()?`<select onchange="S.f.zona=this.value;vPersonal()"><option value="">Todas las zonas</option>${zonasVisibles().map(z=>`<option ${f.zona===z?'selected':''}>${esc(z)}</option>`).join('')}</select>`:''}
  <select onchange="S.f.est=this.value;vPersonal()"><option value="">Todo estatus</option>${['Activo','Pendiente','Baja'].map(e=>`<option ${f.est===e?'selected':''}>${e}</option>`).join('')}</select><span class="sp"></span>
  <button class="btn sec" onclick="excel('Personal',this)">${ic('reportes')}Excel</button>${S.user.rol!=='encargado'?`<button class="btn" onclick="formaPersona()">${ic('mas')}Agregar</button>`:''}</div>
 <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${l.slice(0,200).map(tarjetaPersona).join('')}</div>${l.length?'':'<div class="card vacio">Sin resultados.</div>'}`;
}
function estatusPersona(id,estatus){const p=persona(id);if(!p)return;p.estatus=estatus;pintar();toast(estatus==='Activo'?'Persona activada':'Persona dada de baja');fondo(api('guardarPersona',{id,estatus}))}
function mostrarPin(r){modal(`<h2>Acceso generado</h2><p>Comparte estos datos con la persona. Podrá cambiar su PIN en “Mi perfil”.</p>
 <div class="ia" style="margin-top:14px;text-align:center"><div class="sm mute">Usuario</div><b style="font-size:18px">${esc(r.usuario)}</b><div class="sm mute" style="margin-top:8px">PIN</div><b class="serif" style="font-size:34px;letter-spacing:.2em;color:var(--g700)">${esc(r.pin)}</b></div>`,400)}
function nuevoPin(id,b){ocupado(b,async()=>mostrarPin(await api('resetPin',{id})))}
function formaPersona(id){
 const ed=id?persona(id):null;S.editP=ed?ed.id:'';
 const adm=S.user.rol==='admin',roles=(adm?['regional','subregional','enlacereg','monitor','encargado','servidor','admin']:['subregional','enlacereg','monitor','encargado','servidor']).filter(r=>r!=='subregional'||adm||S.user.region==='Región Centro'),regiones=[...new Set(S.zonas.map(z=>z.region))];
 const zonas=S.zonas.filter(z=>adm||z.region===S.user.region);
 modal(`<h2>${ed?'Editar a '+esc(ed.nombre):'Agregar persona'}</h2>${ed?'<p class="mute sm" style="margin:-8px 0 14px">Puedes corregir su cargo, territorio y datos. Su PIN no cambia y conserva su historial.</p>':''}<div class="dos"><div class="campo"><label>Cargo *</label><select id="pR" onchange="rolForma(this.value)">${roles.map(r=>`<option value="${r}">${ROL[r]}</option>`).join('')}</select></div>
 <div class="campo hide" id="pGc"><label>Región *</label><select id="pG">${regiones.map(r=>`<option>${esc(r)}</option>`).join('')}</select></div>
 <div class="campo" id="pZc"><label>Municipio o subregión *</label><select id="pZ"><option value="">—</option>${zonas.map(z=>`<option>${esc(z.zona)}</option>`).join('')}</select></div></div>
 <div class="campo hide" id="pPc"><label>Puesto</label><select id="pP">${Object.entries(PUESTOS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
 <div class="campo cargos-x"><label>Otros cargos <span class="mute">(opcional)</span></label><p class="sm mute" style="margin:0 0 8px">Si la persona tiene dos o más cargos, agrégalos aquí. Al entrar podrá cambiar de uno a otro y ver las funciones de cada uno.</p><div id="pCx"></div></div>
 <div class="campo"><label>Nombre completo *</label><input id="pN"></div><div class="dos"><div class="campo"><label>CURP (será su usuario) *</label><input id="pC" maxlength="18" style="text-transform:uppercase"></div><div class="campo"><label>Teléfono</label><input id="pT"></div></div>
 <div class="campo"><label>Correo</label><input id="pE"></div><p class="sm mute" style="margin-bottom:12px" id="pAy">El sistema genera un PIN para entregárselo. Los servidores de la nación también pueden registrarse solos desde la pantalla de acceso.</p>
 <button class="btn" style="width:100%" onclick="guardarPersona(this)">Guardar</button>`);
 if(ed){if(![...$('#pR').options].some(o=>o.value===ed.rol)){cerrar();return toast('Ese cargo lo edita el administrador')}$('#pR').value=ed.rol;rolForma(ed.rol);$('#pG').value=ed.region||$('#pG').value;$('#pZ').value=ed.zona||'';$('#pP').value=ed.puesto||'';$('#pN').value=ed.nombre;$('#pC').value=ed.curp;$('#pT').value=ed.telefono||'';$('#pE').value=ed.correo||''}
 else rolForma(roles[0]);
 S.cargosX=ed?cargosDe(ed).slice(1):[];pintarCargosX();
}
/* Qué datos pide cada cargo: regional y monitor → región; enlace, servidor y UBA → municipio */
function rolForma(r){const adm=S.user.rol==='admin';
 $('#pGc').classList.toggle('hide',!(adm&&['regional','monitor','enlacereg'].includes(r)));$('#pZc').classList.toggle('hide',!['encargado','servidor','subregional'].includes(r));$('#pPc').classList.toggle('hide',r!=='servidor');
 const zs=S.zonas.filter(z=>(adm||z.region===S.user.region)&&(r!=='subregional'||(z.region==='Región Centro'&&/Subregi/.test(z.zona))));
 const zAnt=val('pZ');$('#pZ').innerHTML='<option value="">—</option>'+(r==='encargado'&&zs.some(z=>zonaEn('Centro',z.zona))?'<option value="Centro">Centro (todo el municipio)</option>':'')+zs.map(z=>`<option>${esc(z.zona)}</option>`).join('');$('#pZ').value=zAnt;if(!$('#pZ').value)$('#pZ').value='';$('#pZc label').textContent=r==='subregional'?'Subregión a su cargo *':'Municipio o subregión *';
 $('#pAy').textContent={monitor:'El monitor supervisa a los servidores de su región y registra sus visitas de supervisión.',enlacereg:'El enlace regional supervisa a los servidores de su región y registra sus visitas de supervisión.',encargado:'El enlace municipal ve y valida al equipo de Bienestar de su municipio. Con "Centro (todo el municipio)" tiene las seis subregiones.',subregional:'El subregional (solo Región Centro) supervisa a los servidores de su subregión y registra sus visitas de supervisión.'}[r]||'El sistema genera un PIN para entregárselo. Los servidores de la nación también pueden registrarse solos desde la pantalla de acceso.'}
function guardarPersona(b){ocupado(b,async()=>{if(!val('pN')) throw new Error('Escribe el nombre');
 const rol=val('pR'),r=await api('guardarPersona',{...(S.editP?{id:S.editP,editar:true}:{}),rol,region:S.user.rol==='admin'?val('pG'):S.user.region,zona:['encargado','servidor','subregional'].includes(rol)?val('pZ'):'',puesto:val('pP'),nombre:val('pN'),curp:val('pC'),telefono:val('pT'),correo:val('pE'),cargos:leerCargosX()});if(S.editP){Object.assign(persona(S.editP)||{},r.persona);cerrar();pintar();return toast('Cambios guardados. Al volver a abrir la app ya entra con su nuevo cargo')}S.personal.push(r.persona);pintar();mostrarPin(r)})}
