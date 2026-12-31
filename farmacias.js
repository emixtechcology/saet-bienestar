/* SAET Bienestar · Visitas a farmacias
   Lo usa: Monitor y Subregional (reportan sus visitas) · Director regional (las de su región) · Administrador (todas)
   Reporte: farmacia, municipio, dirección, ubicación (link de Google Maps), horario, encargado de tienda, su teléfono,
   foto de la reunión y foto de la fachada.
   Funciona SIN INTERNET: la pantalla abre con lo último guardado, el reporte queda en el teléfono
   (con sus fotos) y se envía solo cuando vuelve la señal. */

const REPORTAN_FARM=['monitor','subregional'];
const puedeFarmacia=()=>REPORTAN_FARM.includes(S.user.rol)&&S.user.sinFarmacia!=='Sí';
const mapsUrl=(lat,lng)=>`https://www.google.com/maps?q=${encodeURIComponent(lat+','+lng)}`;
/* Link de Google Maps o coordenadas → {mapa,lat,lng} (los links cortos los resuelve el servidor) */
const RE_MAPS=/^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)\S*$/i;
function coordsTxt(t){try{t=decodeURIComponent(String(t||'').replace(/\+/g,' '))}catch(e){t=String(t||'')}
 for(const re of[/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,/@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,/[?&](?:q|query|ll|destination)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/,/search\/(-?\d{1,2}\.\d+),\s*\+?(-?\d{1,3}\.\d+)/]){
  const m=t.match(re);if(m&&Math.abs(+m[1])<=90&&Math.abs(+m[2])<=180)return{lat:(+m[1]).toFixed(6),lng:(+m[2]).toFixed(6)}}return null}
function ubicMapa(v){const t=String(v||'').trim();if(!t)return null;const c=coordsTxt(t);
 if(c&&!/^https?:/i.test(t))return{mapa:mapsUrl(c.lat,c.lng),...c};
 const url=(t.match(/https?:\/\/\S+/)||[''])[0];if(!RE_MAPS.test(url))return null;const c2=coordsTxt(url);return{mapa:url,lat:c2?c2.lat:'',lng:c2?c2.lng:''}}
const ligaMapa=x=>x.mapa||(x.lat?mapsUrl(x.lat,x.lng):'');
const ahoraTxt=()=>hoy()+' '+new Date().toTimeString().slice(0,5);

/* Lo que ya está en el servidor + lo que sigue en el teléfono esperando señal */
function listaFarmacias(){
 const pend=miCola().filter(x=>x.accion==='reportarFarmacia').map(x=>({...x.datos,...(ubicMapa(x.datos.mapa)||{}),monitorId:S.user.id,monitorNombre:S.user.nombre,region:S.user.region,fotoReunion:x.datos.fotoReunion,fotoFachada:x.datos.fotoFachada,porEnviar:true}));
 const ids=new Set((S.farm||[]).map(f=>f.id));
 return[...pend.filter(f=>!ids.has(f.id)),...(S.farm||[])];
}

function vFarmacias(){
 if(!puedeFarmacia()&&!['admin','regional'].includes(S.user.rol))return ir('inicio');      // cuentas que no reportan farmacias
 const nPend=miCola().filter(x=>x.accion==='reportarFarmacia').length;
 if(!S.farm){try{const c=JSON.parse(localStorage.getItem('saet_farm')||'null');if(c&&c.uid===S.user.id){S.farm=c.l;S.farmViejo=c.t}}catch(e){}}   // lo último guardado, para abrir sin internet
 if(!S.farm||Date.now()-(S.farmT||0)>120000||S.farmPend!==nPend){
  if(!S.farm)$('#vista').innerHTML='<div class="vacio"><span class="carga oscura"></span> Cargando visitas a farmacias…</div>';
  S.farmT=Date.now();S.farmPend=nPend;
  api('farmacias').then(l=>{S.farm=l;S.farmViejo=0;try{localStorage.setItem('saet_farm',JSON.stringify({uid:S.user.id,t:Date.now(),l:l.slice(0,400)}))}catch(e){}if(S.vista==='farmacias')vFarmacias()})
   .catch(e=>{S.farmT=0;if(S.vista!=='farmacias')return;if(!S.farm){S.farm=[];S.farmViejo=-1}vFarmacias()});
  if(!S.farm)return;
 }
 if(!puedeFarmacia()) return panelFarmacias();
 const f=S.f,u=S.user,q=normT(f.q||''),todas=listaFarmacias();
 const desde=f.per==='semana'?iso(lunes(new Date())):f.per==='mes'?hoy().slice(0,8)+'01':'';
 const l=todas.filter(x=>(!f.mun||x.municipio===f.mun)&&(!f.mon||x.monitorId===f.mon)&&(!desde||x.fecha.slice(0,10)>=desde)&&(!q||normT(x.farmacia+' '+x.direccion+' '+x.encargado+' '+x.monitorNombre).includes(q)));
 S.farmVis=l;
 const muns=[...new Set(todas.map(x=>x.municipio))].sort(),mons=[...new Map(todas.map(x=>[x.monitorId,x.monitorNombre])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
 const distintas=new Set(l.map(x=>normT(x.farmacia)+'|'+x.municipio)).size,sem=l.filter(x=>x.fecha.slice(0,10)>=iso(lunes(new Date()))).length;
 const quien='Tus visitas · '+esc(u.rol==='subregional'?u.zona:u.region);
 $('#vista').innerHTML=`${avisoFarm()}<div class="card panel-filtros"><div class="pf-cab"><div><h3>${ic('farmacia')} Visitas a farmacias</h3><p class="sm mute">${quien}</p></div>
  <div class="fila wrap"><button class="btn sec" onclick="excelFarmacias()">${ic('reportes')} Excel</button>${puedeFarmacia()?`<button class="btn" onclick="formaFarmacia()">${ic('mas')} Reportar visita</button>`:''}</div></div>
  <div class="filtros" style="margin-top:12px">
   <div class="seg">${[['','Todo'],['mes','Este mes'],['semana','Esta semana']].map(([k,t])=>`<button class="${(f.per||'')===k?'on':''}" onclick="S.f.per='${k}';vFarmacias()">${t}</button>`).join('')}</div>
   <select onchange="S.f.mun=this.value;vFarmacias()" aria-label="Municipio"><option value="">Todos los municipios</option>${muns.map(m=>`<option ${f.mun===m?'selected':''}>${esc(m)}</option>`).join('')}</select>
   ${!puedeFarmacia()?`<select onchange="S.f.mon=this.value;vFarmacias()" aria-label="Monitor"><option value="">Todos los monitores</option>${mons.map(([id,n])=>`<option value="${id}" ${f.mon===id?'selected':''}>${esc(n)}</option>`).join('')}</select>`:''}
   <input placeholder="Buscar farmacia, dirección o encargado…" value="${esc(f.q||'')}" onchange="S.f.q=this.value;vFarmacias()"></div></div>
 <div class="kpis kpis-farm"><div class="kpi"><b>${num(l.length)}</b><span>Visitas</span></div><div class="kpi"><b>${num(distintas)}</b><span>Farmacias distintas</span></div>
  <div class="kpi"><b>${num(new Set(l.map(x=>munDe(x.municipio))).size)}</b><span>Municipios</span></div><div class="kpi"><b>${num(sem)}</b><span>Esta semana</span></div></div>
 ${l.length?`<div class="farm-grid">${l.map(tarjetaFarmacia).join('')}</div>`:`<div class="vacio">${todas.length?'Ninguna visita coincide con los filtros.':puedeFarmacia()?'Aún no reportas visitas a farmacias. Toca <b>Reportar visita</b> cuando estés en una.':'Aún no hay visitas a farmacias reportadas.'}</div>`}`;
}

const avisoFarm=()=>S.farmViejo?`<div class="aviso-farm"><b>⚠</b> Sin conexión: ${S.farmViejo>0?'estás viendo lo último guardado en este teléfono ('+new Date(S.farmViejo).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+')':'no se pudieron cargar los reportes'}. ${puedeFarmacia()?'Puedes reportar visitas normalmente: se envían solas al volver la señal.':''}</div>`:'';
function tarjetaFarmacia(x){
 return`<div class="card farm-card"><button class="farm-foto" onclick="verFarmacia('${x.id}')" aria-label="Ver visita"><img loading="lazy" src="${esc(foto(x.fotoFachada))}" alt="Fachada de ${esc(x.farmacia)}">
  ${x.porEnviar?'<span class="badge b-oro">Por enviar</span>':''}</button>
  <div class="farm-info"><div class="fila"><b class="sp">${esc(x.farmacia)}</b><span class="chip-mun">${esc(x.municipio)}</span></div>
  <p class="sm">${esc(x.direccion)}</p>
  <p class="sm mute">${ic('agenda')} ${esc(x.horario)}</p>
  <p class="sm">${ic('perfil')} ${esc(x.encargado)} · <a href="tel:${esc(x.telefono)}">${esc(telTxt(x.telefono))}</a></p>
  <div class="fila farm-pie"><span class="sm mute sp">${!puedeFarmacia()?esc(x.monitorNombre)+' · ':''}${fechaTxt(x.fecha)} ${esc(x.fecha.slice(11,16))}</span>
  ${ligaMapa(x)?`<a class="btn sec ch" target="_blank" rel="noopener" href="${esc(ligaMapa(x))}">${ic('visitas')} Mapa</a>`:'<span class="sm" style="color:var(--warn)">Sin ubicación</span>'}</div></div></div>`}
const telTxt=t=>String(t||'').replace(/(\d{3})(\d{3})(\d{4})/,'$1 $2 $3');

function verFarmacia(id){const x=listaFarmacias().find(f=>f.id===id);if(!x)return;
 const borra=!x.porEnviar&&(S.user.rol==='admin'||(x.monitorId===S.user.id&&String(x.registrado||'').slice(0,10)===hoy()));
 modal(`<h2>${esc(x.farmacia)}</h2><p class="mute" style="margin:-8px 0 14px">${esc(x.municipio)} · ${esc(x.region)}${x.porEnviar?' · <b style="color:var(--warn)">por enviar</b>':''}</p>
 <div class="farm-fotos"><figure><img src="${esc(foto(x.fotoReunion))}" alt="Reunión" onclick="ampliar(this.src)"><figcaption>Reunión</figcaption></figure>
  <figure><img src="${esc(foto(x.fotoFachada))}" alt="Fachada" onclick="ampliar(this.src)"><figcaption>Fachada</figcaption></figure></div>
 <dl class="farm-datos"><dt>Dirección</dt><dd>${esc(x.direccion)}</dd>
  <dt>Ubicación</dt><dd>${ligaMapa(x)?`<a target="_blank" rel="noopener" href="${esc(ligaMapa(x))}">Abrir en Google Maps</a>${x.lat?` <small class="mute">(${esc(x.lat)}, ${esc(x.lng)})</small>`:''}`:'<span style="color:var(--warn)">No se registró ubicación</span>'}</dd>
  <dt>Horario de atención</dt><dd>${esc(x.horario)}</dd>
  <dt>Encargado de tienda</dt><dd>${esc(x.encargado)}</dd>
  <dt>Teléfono</dt><dd><a href="tel:${esc(x.telefono)}">${esc(telTxt(x.telefono))}</a> · <a target="_blank" rel="noopener" href="https://wa.me/52${esc(x.telefono)}">WhatsApp</a></dd>
  ${x.observaciones?`<dt>Observaciones</dt><dd>${esc(x.observaciones)}</dd>`:''}
  <dt>Reportó</dt><dd>${esc(x.monitorNombre)} · ${fechaTxt(x.fecha)} ${esc(x.fecha.slice(11,16))}</dd></dl>
 ${(()=>{const h=listaFarmacias().filter(v=>!v.porEnviar&&v.id!==x.id&&claveFarm(v)===claveFarm(x));return h.length?`<div class="farm-hist"><b class="sm">Otras visitas a esta farmacia (${h.length})</b>${h.map(v=>`<button onclick="verFarmacia('${v.id}')"><img src="${esc(foto(v.fotoReunion))}" alt=""><span>${fechaTxt(v.fecha)}<br><small class="mute">${esc(v.monitorNombre)}</small></span></button>`).join('')}</div>`:''})()}
 ${borra?`<button class="btn bad" style="margin-top:14px" onclick="borrarFarmacia('${x.id}',this)">Borrar este reporte</button>`:''}`,620)}

function borrarFarmacia(id,b){if(!confirm('¿Borrar este reporte de visita?'))return;
 ocupado(b,async()=>{await api('eliminarFarmacia',{id});S.farm=(S.farm||[]).filter(f=>f.id!==id);cerrar();vFarmacias();toast('Reporte borrado')})}

/* ── Formulario del monitor ── */
function formaFarmacia(){
 const muns=S.zonas.filter(z=>z.region===S.user.region&&(S.user.rol!=='subregional'||z.zona===S.user.zona));S.farmFotos={};S.farmPrec='';
 const slot=(k,t,ayuda)=>`<div class="farm-slot" id="fs_${k}"><div class="fs-vista" id="fv_${k}"><span>${ic('evidencias')}</span><b>${t}</b><small>${ayuda}</small></div>
  <div class="fila wrap"><label class="btn ch" style="margin:0">Tomar foto<input type="file" accept="image/*" capture="environment" class="hide" onchange="fotoFarmacia(this,'${k}')"></label>
  <label class="btn sec ch" style="margin:0">Galería<input type="file" accept="image/*" class="hide" onchange="fotoFarmacia(this,'${k}')"></label></div></div>`;
 modal(`<h2>Reportar visita a farmacia</h2><p class="mute" style="margin:-8px 0 14px">${navigator.onLine||DEMO?'Puedes llenarlo aunque no tengas señal.':'<b style="color:var(--warn)">Estás sin internet:</b> llénalo normal, se guarda en tu teléfono y se envía solo cuando vuelva la señal.'}</p>
 <div class="paso"><i>1</i>Farmacia</div>
 <div class="campo"><label for="fN">Nombre de la farmacia *</label><input id="fN" placeholder="Ej. Farmacia del Bienestar Tamulté"></div>
 <div class="campo"><label for="fM">Municipio *</label><select id="fM">${muns.length===1?'':'<option value="">Elige…</option>'}${muns.map(z=>`<option>${esc(z.zona)}</option>`).join('')}</select></div>
 <div class="campo"><label for="fD">Dirección *</label><textarea id="fD" rows="2" placeholder="Calle, número, colonia o localidad"></textarea></div>
 <div class="paso"><i>2</i>Ubicación de la farmacia</div>
 <div class="campo"><label for="fU">Link de Google Maps *</label><input id="fU" inputmode="url" autocomplete="off" placeholder="https://maps.app.goo.gl/…" oninput="revisarUbic()">
  <small class="mute" id="fUa">En Google Maps: toca la farmacia → <b>Compartir</b> → <b>Copiar enlace</b> y pégalo aquí.</small>
  <div class="fila wrap" style="margin-top:6px;gap:8px"><button type="button" class="btn sec ch" onclick="gpsFarmacia(this)">${ic('visitas')} Sin señal: usar mi ubicación</button><small class="mute">Funciona sin internet: pone tus coordenadas en el campo.</small></div></div>
 <div class="paso"><i>3</i>Atención</div>
 <div class="campo"><label for="fH">Horario de atención *</label><input id="fH" placeholder="Ej. Lunes a sábado de 8:00 a 21:00"></div>
 <div class="dos"><div class="campo"><label for="fE">Nombre del encargado de tienda *</label><input id="fE" autocomplete="off"></div>
  <div class="campo"><label for="fT">Número del encargado *</label><input id="fT" type="tel" inputmode="numeric" maxlength="14" placeholder="10 dígitos"></div></div>
 <div class="paso"><i>4</i>Fotos</div>
 <div class="farm-slots">${slot('reunion','Foto de la reunión','Con el encargado de la tienda')}${slot('fachada','Foto de la fachada','Que se vea el nombre')}</div>
 <div class="campo" style="margin-top:12px"><label for="fO">Observaciones <small class="mute">(opcional)</small></label><textarea id="fO" rows="2" placeholder="Acuerdos, abasto, lo que te comentaron…"></textarea></div>
 <button class="btn grande" onclick="enviarFarmacia(this)">Enviar reporte</button>`,640);
}
function revisarUbic(){const v=val('fU'),a=$('#fUa');if(!a)return;const u=ubicMapa(v);
 a.innerHTML=!v?'En Google Maps: toca la farmacia → <b>Compartir</b> → <b>Copiar enlace</b> y pégalo aquí.':u?`<b style="color:var(--ok)">✓ Ubicación válida</b>${u.lat?` <span class="mute">(${u.lat}, ${u.lng})</span>`:''}`:'<b style="color:var(--bad)">Eso no parece un link de Google Maps.</b> Pega el enlace completo o unas coordenadas (ej. 17.9869, -92.9303).'}
/* El GPS del teléfono funciona aunque no haya datos ni internet: pone las coordenadas en el campo */
function gpsFarmacia(b){if(!navigator.geolocation)return toast('Este teléfono no da ubicación');const t=b.innerHTML;b.disabled=true;b.innerHTML='<span class="carga oscura"></span> Ubicando…';
 navigator.geolocation.getCurrentPosition(p=>{b.disabled=false;b.innerHTML=t;const e=$('#fU');if(e){e.value=p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6);revisarUbic()}S.farmPrec=String(Math.round(p.coords.accuracy||0))},
  ()=>{b.disabled=false;b.innerHTML=t;toast('No se pudo obtener tu ubicación: actívala en el teléfono')},{enableHighAccuracy:true,timeout:20000,maximumAge:60000})}
async function fotoFarmacia(inp,k){const file=inp.files[0];inp.value='';if(!file)return;
 try{S.farmFotos[k]=await comprimir(file);const v=$('#fv_'+k);if(v){v.innerHTML=`<img src="${S.farmFotos[k]}" alt="">`;v.classList.add('lista')}}catch(e){toast(e.message)}}
function enviarFarmacia(b){ocupado(b,async()=>{
 const d={id:idNuevo('F'),farmacia:val('fN'),municipio:val('fM'),direccion:val('fD'),horario:val('fH'),encargado:val('fE'),telefono:val('fT').replace(/\D/g,'').slice(-10),observaciones:val('fO'),fecha:ahoraTxt(),
  mapa:val('fU'),precision:/^\d+,/.test(val('fU').trim())&&S.farmPrec?S.farmPrec:'',fotoReunion:S.farmFotos.reunion||'',fotoFachada:S.farmFotos.fachada||''};
 if(!d.farmacia)throw new Error('Escribe el nombre de la farmacia');
 if(!d.municipio)throw new Error('Elige el municipio');
 if(!d.direccion)throw new Error('Escribe la dirección');
 if(!ubicMapa(d.mapa))throw new Error('Pega el link de Google Maps de la farmacia (o usa tu ubicación)');
 if(!d.horario)throw new Error('Escribe el horario de atención');
 if(!d.encargado)throw new Error('Escribe el nombre del encargado de la tienda');
 if(d.telefono.length!==10)throw new Error('El número del encargado debe tener 10 dígitos');
 if(!d.fotoReunion)throw new Error('Falta la foto de la reunión');
 if(!d.fotoFachada)throw new Error('Falta la foto de la fachada');
 await encolar('reportarFarmacia',d);
 if(DEMO)S.farmT=0;
 cerrar();vFarmacias();toast(DEMO||navigator.onLine?'Visita a farmacia registrada ✓':'Sin señal: el reporte quedó guardado y se enviará solo al volver la conexión.')})}

/* ── Excel con todas las visitas filtradas ── */
function excelFarmacias(){const l=(S.farmVis||listaFarmacias()).filter(x=>!x.porEnviar);if(!l.length)return toast('No hay visitas para descargar');
 const filas=l.map(x=>({'Fecha':x.fecha,'Región':x.region,'Municipio':munDe(x.municipio),'Subregión':subDe(x.municipio),'Farmacia':x.farmacia,'Dirección':x.direccion,'Latitud':x.lat,'Longitud':x.lng,'Mapa':ligaMapa(x),
  'Horario de atención':x.horario,'Encargado de tienda':x.encargado,'Teléfono':x.telefono,'Foto reunión':x.fotoReunion,'Foto fachada':x.fotoFachada,'Observaciones':x.observaciones,'Reportó':x.monitorNombre}));
 const a=document.createElement('a');a.href=URL.createObjectURL(libroExcel({'Visitas a farmacias':filas}));a.download=`SAET_Farmacias_${hoy()}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
 toast('Excel descargado con '+l.length+' visitas')}

/* ═══════════ Panel de farmacias (Administrador: todo el estado · Director regional: su región) ═══════════ */
const DIAS_ALERTA_FARM=7;    // un monitor que no reporta en más de 7 días aparece en rojo
const claveFarm=x=>normT(x.farmacia)+'|'+x.municipio;
const diasDesde=f=>f?Math.floor((new Date(hoy()+'T12:00')-new Date(f.slice(0,10)+'T12:00'))/864e5):null;
function filtrarFarm(){const f=S.f,q=normT(f.q||''),desde=f.per==='semana'?iso(lunes(new Date())):f.per==='mes'?hoy().slice(0,8)+'01':f.per==='30'?iso(mas(new Date(),-29)):'';
 return listaFarmacias().filter(x=>!x.porEnviar&&(!f.reg||x.region===f.reg)&&(!f.mun||munDe(x.municipio)===f.mun)&&(!f.mon||x.monitorId===f.mon)&&(!desde||x.fecha.slice(0,10)>=desde)&&(!q||normT(x.farmacia+' '+x.direccion+' '+x.encargado+' '+x.monitorNombre).includes(q)))}
function directorioFarm(l){const G={};l.forEach(x=>{const k=claveFarm(x),g=G[k]=G[k]||{k,visitas:[],monitores:new Set()};g.visitas.push(x);g.monitores.add(x.monitorNombre)});
 return Object.values(G).map(g=>{g.visitas.sort((a,b)=>a.fecha<b.fecha?1:-1);g.u=g.visitas[0];return g}).sort((a,b)=>a.u.fecha<b.u.fecha?1:-1)}

function panelFarmacias(){
 const f=S.f,u=S.user,tab=S.farmTab||'panel',adm=u.rol==='admin',l=filtrarFarm(),todas=listaFarmacias();
 S.farmVis=l;
 const regs=[...new Set(S.zonas.map(z=>z.region))].sort(),zonasAlc=S.zonas.filter(z=>(adm||z.region===u.region)&&(!f.reg||z.region===f.reg));
 const munsAlc=[...new Map(zonasAlc.map(z=>[munDe(z.zona),{zona:munDe(z.zona),region:z.region}])).values()].sort((a,b)=>a.zona.localeCompare(b.zona));   // 17 municipios: Centro cuenta como uno
 const exentos=S.personal.filter(p=>REPORTAN_FARM.some(r=>tieneCargo(p,r))&&p.estatus==='Activo'&&p.sinFarmacia==='Sí'&&(adm||p.region===u.region));
 const monsAlc=S.personal.filter(p=>REPORTAN_FARM.some(r=>tieneCargo(p,r))&&p.estatus==='Activo'&&p.sinFarmacia!=='Sí'&&(adm||p.region===u.region)&&(!f.reg||p.region===f.reg));
 const tabs=[['panel','Panel'],['mapa','Mapa'],['directorio','Directorio de farmacias'],['visitas','Visitas']];
 $('#vista').innerHTML=`${avisoFarm()}<div class="card panel-filtros"><div class="pf-cab"><div><h3>${ic('farmacia')} Farmacias · ${adm?'Todo el estado':esc(u.region)}</h3><p class="sm mute">Visitas que reportan los monitores: ubicación, encargado de tienda, fotos y cobertura por municipio.</p></div>
  <button class="btn sec" onclick="excelPanelFarm()">${ic('reportes')} Descargar Excel</button></div>
  <div class="filtros" style="margin-top:12px">
   <div class="seg">${[['','Todo'],['30','30 días'],['mes','Este mes'],['semana','Esta semana']].map(([k,t])=>`<button class="${(f.per||'')===k?'on':''}" onclick="S.f.per='${k}';vFarmacias()">${t}</button>`).join('')}</div>
   ${adm?`<select onchange="S.f.reg=this.value;S.f.mun='';S.f.mon='';vFarmacias()" aria-label="Región"><option value="">Todas las regiones</option>${regs.map(r=>`<option ${f.reg===r?'selected':''}>${esc(r)}</option>`).join('')}</select>`:''}
   <select onchange="S.f.mun=this.value;vFarmacias()" aria-label="Municipio"><option value="">Todos los municipios</option>${munsAlc.map(z=>`<option ${f.mun===z.zona?'selected':''}>${esc(z.zona)}</option>`).join('')}</select>
   <select onchange="S.f.mon=this.value;vFarmacias()" aria-label="Monitor"><option value="">Monitores y subregionales</option>${monsAlc.map(p=>`<option value="${p.id}" ${f.mon===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('')}</select>
   <input placeholder="Buscar farmacia, dirección o encargado…" value="${esc(f.q||'')}" onchange="S.f.q=this.value;vFarmacias()"></div></div>
 <div class="filtros"><div class="tabs">${tabs.map(([k,t])=>`<button class="${tab===k?'on':''}" onclick="S.farmTab='${k}';vFarmacias()">${t}</button>`).join('')}</div></div>
 <div id="farmCuerpo">${tab==='panel'?panelFarmResumen(l,f.mun?munsAlc.filter(z=>z.zona===f.mun):munsAlc,monsAlc,adm&&!f.reg,exentos):tab==='mapa'?`<div class="card"><div class="mapa" id="mapaFarm"></div><p class="sm mute" style="margin-top:8px">${num(l.filter(x=>x.lat).length)} de ${num(l.length)} visitas aparecen en el mapa. Toca un punto para ver la farmacia.</p></div>`
  :tab==='directorio'?panelFarmDirectorio(l):l.length?`<div class="farm-grid">${l.map(tarjetaFarmacia).join('')}</div>`:'<div class="vacio">Ninguna visita coincide con los filtros.</div>'}</div>`;
 if(tab==='mapa') mapaFarmacias(l).catch(e=>{const m=$('#mapaFarm');if(m)m.innerHTML=`<div class="vacio">${esc(e.message)}</div>`});
}

function panelFarmResumen(l,zonasAlc,monsAlc,porRegion,exentos){
 const soloCentro=!porRegion&&zonasAlc.length===1&&zonasAlc[0].zona==='Centro';      // dentro de Centro sí se ve por subregión
 const dir=directorioFarm(l),munCub=new Set(l.map(x=>munDe(x.municipio))),conGps=l.filter(x=>ligaMapa(x)).length;
 const porMon={};l.forEach(x=>{const m=porMon[x.monitorId]=porMon[x.monitorId]||{n:0,farm:new Set(),ult:''};m.n++;m.farm.add(claveFarm(x));if(x.fecha>m.ult)m.ult=x.fecha});
 const ultTodo={};listaFarmacias().forEach(x=>{if(!x.porEnviar&&(!ultTodo[x.monitorId]||x.fecha>ultTodo[x.monitorId]))ultTodo[x.monitorId]=x.fecha});
 const filas=monsAlc.map(p=>({p,m:porMon[p.id]||{n:0,farm:new Set(),ult:''},ult:ultTodo[p.id]||''})).sort((a,b)=>b.m.n-a.m.n||a.p.nombre.localeCompare(b.p.nombre));
 const reportando=filas.filter(r=>r.m.n).length,sinRep=filas.filter(r=>!r.ult||diasDesde(r.ult)>DIAS_ALERTA_FARM);
 const conteo={};l.forEach(x=>{const k=porRegion?x.region:soloCentro?x.municipio:munDe(x.municipio);conteo[k]=(conteo[k]||0)+1});
 // últimas 8 semanas
 const sem0=lunes(new Date()),semanas=[...Array(8)].map((_,i)=>{const d=mas(sem0,-7*(7-i));return{d:iso(d),h:iso(mas(d,6)),n:0}});
 listaFarmacias().filter(x=>!x.porEnviar&&(!S.f.reg||x.region===S.f.reg)&&(!S.f.mun||munDe(x.municipio)===S.f.mun)&&(!S.f.mon||x.monitorId===S.f.mon)).forEach(x=>{const f=x.fecha.slice(0,10),s=semanas.find(s=>f>=s.d&&f<=s.h);if(s)s.n++});
 const maxS=Math.max(1,...semanas.map(s=>s.n)),sinVisita=zonasAlc.filter(z=>!munCub.has(z.zona));
 const pct=(a,b)=>b?Math.round(a/b*100):0;
 return`<div class="kpis kpis-farm5">
  <div class="kpi"><b>${num(l.length)}</b><span>Visitas a farmacias</span></div>
  <div class="kpi"><b>${num(dir.length)}</b><span>Farmacias distintas</span></div>
  <div class="kpi"><b>${num(munCub.size)}<small>/${zonasAlc.length}</small></b><span>Municipios cubiertos · ${pct(munCub.size,zonasAlc.length)}%</span></div>
  <div class="kpi"><b>${num(reportando)}<small>/${monsAlc.length}</small></b><span>Monitores que reportaron</span></div>
  <div class="kpi"><b>${pct(conGps,l.length)}%</b><span>Con ubicación en el mapa</span></div></div>
 <div class="dos-col" style="margin-top:16px">
  <div class="card"><h3 class="tit-sec">Visitas por ${porRegion?'región':soloCentro?'subregión':'municipio'}</h3>${barrasConteo(conteo)}</div>
  <div class="card"><h3 class="tit-sec">Visitas por semana</h3><div class="farm-sem">${semanas.map((s,i)=>`<div title="${s.n} visitas · semana del ${fechaTxt(s.d)}"><span>${s.n||''}</span><i style="height:${Math.max(3,s.n/maxS*100)}%;${i===7?'background:var(--oro)':''}"></i><small>${new Date(s.d+'T12:00').toLocaleDateString('es-MX',{day:'numeric',month:'short'})}</small></div>`).join('')}</div>
   <p class="sm mute" style="margin-top:6px">Últimas 8 semanas · la dorada es la semana actual.</p></div></div>
 <div class="card" style="margin-top:16px"><div class="fila wrap"><h3 class="tit-sec sp">Monitores y subregionales</h3>${sinRep.length?`<span class="badge" style="background:var(--badb);color:var(--bad)">${sinRep.length} sin reportar en más de ${DIAS_ALERTA_FARM} días</span>`:`<span class="badge" style="background:var(--okb);color:var(--ok)">Todos al día</span>`}</div>
  ${filas.length?`<div class="tabla"><table class="tr farm-mon"><tr><th>Nombre</th>${porRegion?'<th>Región</th>':''}<th>Visitas</th><th>Farmacias</th><th>Última visita</th><th>Estado</th><th></th></tr>
  ${filas.map(({p,m,ult})=>{const d=diasDesde(ult),est=!ult?['bad','Nunca ha reportado']:d>DIAS_ALERTA_FARM?['bad',`Hace ${d} días`]:['ok',d===0?'Hoy':d===1?'Ayer':`Hace ${d} días`];
   return`<tr><td><a href="#" onclick="S.f.mon='${p.id}';S.farmTab='visitas';vFarmacias();return false"><b>${esc(p.nombre)}</b></a><br><small class="mute">${p.rol==='subregional'?'Subregional · '+esc(String(p.zona||'').replace('Centro · ','')):'Monitor'}</small>${p.telefono?`<br><a class="sm" href="tel:${esc(p.telefono)}">${esc(telTxt(p.telefono))}</a>`:''}</td>${porRegion?`<td class="sm">${esc(p.region)}</td>`:''}<td>${num(m.n)}</td><td>${num(m.farm.size)}</td><td class="sm nowrap">${ult?fechaTxt(ult):'—'}</td>
    <td><span class="estado-farm e-${est[0]}">${est[1]}</span></td><td><button class="btn sec ch nowrap" title="Quitarlo del módulo de farmacias" onclick="marcaFarmacia('${p.id}',true)">No reporta</button></td></tr>`}).join('')}</table></div>`:'<div class="vacio sm">No hay monitores activos en este alcance.</div>'}
  ${exentos.length?`<div class="farm-exentos"><b class="sm">No reportan farmacias (${exentos.length})</b><p class="sm mute">No ven el módulo ni cuentan en estos números. Su agenda y lo demás siguen igual.</p>${exentos.map(p=>`<div class="fila"><span class="sp">${esc(p.nombre)} <small class="mute">${esc(p.region)}</small></span><button class="btn sec ch" onclick="marcaFarmacia('${p.id}',false)">Volver a incluir</button></div>`).join('')}</div>`:''}</div>
 <div class="card" style="margin-top:16px"><h3 class="tit-sec">Municipios sin visitas ${S.f.per?'en el periodo':''} <span class="mute sm">(${sinVisita.length})</span></h3>
  ${sinVisita.length?`<div class="fila wrap" style="gap:6px">${sinVisita.map(z=>`<span class="chip-mun sin">${esc(z.zona)}${porRegion?` <small>· ${esc(z.region.replace('Región ',''))}</small>`:''}</span>`).join('')}</div>`:'<p class="sm" style="color:var(--ok)">✓ Todos los municipios tienen al menos una visita.</p>'}</div>`}

const subDe=z=>munDe(z)==='Centro'&&z!=='Centro'?String(z).replace(/^Centro\s*·\s*/,''):'';
const munCelda=z=>esc(munDe(z))+(subDe(z)?`<br><small class="mute">${esc(subDe(z))}</small>`:'');
/* Quita o regresa a una persona al módulo de farmacias (solo eso: su agenda, evidencias y supervisión no cambian) */
function marcaFarmacia(id,quitar){const p=persona(id);if(!p)return;
 if(quitar&&!confirm(`¿${p.nombre} no reporta farmacias?\n\nDejará de ver ese módulo y ya no contará en este panel. Su agenda y lo demás siguen igual.`))return;
 api('guardarPersona',{id,sinFarmacia:quitar}).then(()=>{p.sinFarmacia=quitar?'Sí':'';if(S.vista==='farmacias')vFarmacias();toast(quitar?'Ya no cuenta en farmacias':'Vuelve a reportar farmacias')}).catch(e=>toast(e.message))}

function panelFarmDirectorio(l){const dir=directorioFarm(l);
 if(!dir.length)return'<div class="vacio">Ninguna farmacia coincide con los filtros.</div>';
 return`<div class="card"><p class="sm mute" style="margin-bottom:10px">${num(dir.length)} farmacias. Cada una aparece una vez con los datos de su visita más reciente.</p><div class="tabla"><table class="tr farm-dir"><tr><th></th><th>Farmacia</th><th>Municipio</th><th>Encargado</th><th>Horario</th><th>Visitas</th><th>Última</th><th></th></tr>
 ${dir.map(g=>{const x=g.u;return`<tr><td><img class="farm-mini" loading="lazy" src="${esc(foto(x.fotoFachada))}" alt="" onclick="verFarmacia('${x.id}')"></td>
  <td><b>${esc(x.farmacia)}</b><br><small class="mute">${esc(x.direccion)}</small></td><td class="sm">${munCelda(x.municipio)}</td>
  <td class="sm">${esc(x.encargado)}<br><a class="nowrap" href="tel:${esc(x.telefono)}">${esc(telTxt(x.telefono))}</a></td><td class="sm">${esc(x.horario)}</td>
  <td><b>${g.visitas.length}</b></td><td class="sm nowrap">${fechaTxt(x.fecha)}<br><small class="mute">${esc([...g.monitores].join(', '))}</small></td>
  <td class="nowrap"><button class="btn sec ch" onclick="verFarmacia('${x.id}')">Ver</button>${ligaMapa(x)?` <a class="btn sec ch" target="_blank" rel="noopener" href="${esc(ligaMapa(x))}">${ic('visitas')}</a>`:''}</td></tr>`}).join('')}</table></div></div>`}

async function mapaFarmacias(l){await cargarLeaflet();const el=$('#mapaFarm');if(!el)return;
 const m=L.map(el,{scrollWheelZoom:false});L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m);
 const capa=directorioFarm(l).map(g=>g.visitas.find(v=>v.lat)).filter(Boolean).map(x=>{const n=l.filter(v=>claveFarm(v)===claveFarm(x)).length;
  return L.circleMarker([+x.lat,+x.lng],{radius:7+Math.min(n,6),color:'#fff',weight:2,fillColor:'#6B1532',fillOpacity:.9}).addTo(m)
   .bindPopup(`<img src="${esc(foto(x.fotoFachada))}" style="width:200px;height:110px;object-fit:cover;border-radius:8px;display:block;margin-bottom:6px"><b>${esc(x.farmacia)}</b><br>${munCelda(x.municipio)}<br>${esc(x.encargado)} · ${esc(telTxt(x.telefono))}<br><small>${n} ${n===1?'visita':'visitas'} · última ${esc(fechaTxt(x.fecha))}</small><br><a href="#" onclick="verFarmacia('${x.id}');return false">Ver detalle</a>`)});
 if(capa.length) m.fitBounds(L.featureGroup(capa).getBounds().pad(.15),{maxZoom:15}); else m.setView([17.99,-92.93],8);
 setTimeout(()=>m.invalidateSize(),150)}

/* Excel del panel: visitas, directorio y monitores */
function excelPanelFarm(){const l=filtrarFarm();if(!l.length)return toast('No hay visitas para descargar');
 const u=S.user,adm=u.rol==='admin',f=S.f,ult={};l.forEach(x=>{if(!ult[x.monitorId]||x.fecha>ult[x.monitorId].fecha)ult[x.monitorId]=x});
 const mons=S.personal.filter(p=>REPORTAN_FARM.some(r=>tieneCargo(p,r))&&p.estatus==='Activo'&&p.sinFarmacia!=='Sí'&&(adm||p.region===u.region)&&(!f.reg||p.region===f.reg));
 const hojas={
  'Visitas':l.map(x=>({'Fecha':x.fecha,'Región':x.region,'Municipio':munDe(x.municipio),'Subregión':subDe(x.municipio),'Farmacia':x.farmacia,'Dirección':x.direccion,'Latitud':x.lat,'Longitud':x.lng,'Mapa':ligaMapa(x),'Horario de atención':x.horario,'Encargado de tienda':x.encargado,'Teléfono':x.telefono,'Foto reunión':x.fotoReunion,'Foto fachada':x.fotoFachada,'Observaciones':x.observaciones,'Reportó':x.monitorNombre})),
  'Directorio':directorioFarm(l).map(g=>{const x=g.u;return{'Farmacia':x.farmacia,'Región':x.region,'Municipio':munDe(x.municipio),'Subregión':subDe(x.municipio),'Dirección':x.direccion,'Mapa':ligaMapa(x),'Horario de atención':x.horario,'Encargado de tienda':x.encargado,'Teléfono':x.telefono,'Visitas':g.visitas.length,'Última visita':x.fecha,'Monitores':[...g.monitores].join(', ')}}),
  'Monitores y subregionales':mons.map(p=>{const v=l.filter(x=>x.monitorId===p.id);return{'Nombre':p.nombre,'Cargo':p.rol==='subregional'?'Subregional':'Monitor','Región':p.region,'Subregión':p.rol==='subregional'?p.zona:'','Teléfono':p.telefono||'','Visitas':v.length,'Farmacias distintas':new Set(v.map(claveFarm)).size,'Última visita':ult[p.id]?ult[p.id].fecha:'Sin visitas'}})};
 const a=document.createElement('a');a.href=URL.createObjectURL(libroExcel(hojas));a.download=`SAET_Farmacias_${adm?(f.reg||'Estado'):u.region}_${hoy()}.xlsx`.replace(/\s+/g,'_');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
 toast('Excel descargado: visitas, directorio y monitores')}
