/* SAET Bienestar · Entrar y registrarse
   Lo usa: todos (registro: Servidor de la Nación) */

function pantallaAcceso(modo){
 $('#raiz').innerHTML=`<div id="acceso">
 <div class="portada"><svg class="deco" viewBox="0 0 64 64">${CEIBA}</svg>
  <div class="marca"><img src="${LOGO}" alt=""><div><b>${NOMBRE}</b><span>${LEMA}</span></div></div>
  <div class="lema"><h1>El territorio, organizado desde la raíz.</h1><p>Agenda semanal, tareas, evidencias y visitas de las seis regiones en un solo lugar.</p></div>
  <div class="sm lema" style="color:var(--oro2)">${SIGLA}</div></div>
 <div class="forma"><div id="forma"></div></div></div>`;
 modo==='registro'?formaRegistro():formaLogin();
}
function formaLogin(){
 $('#forma').innerHTML=`<h2>Bienvenido</h2><p class="mute" style="margin-bottom:22px">Entra con tu CURP y tu PIN.</p>
 <div class="campo"><label for="lu">CURP o usuario</label><input id="lu" autocomplete="username" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="Tus 18 letras y números" style="text-transform:uppercase"></div>
 <div class="campo"><label for="lp">PIN</label><input id="lp" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="current-password" onkeydown="if(event.key==='Enter')entrar($('#bEntrar'))"></div>
 <button class="btn" id="bEntrar" style="width:100%" onclick="entrar(this)">Entrar</button>
 <p class="sm" style="margin-top:16px;text-align:center">¿Trabajas en campo (Bienestar o Salud) y es tu primera vez?<br><a href="#" onclick="formaRegistro();return false"><b>Regístrate aquí</b></a></p>
 ${DEMO?`<div class="demo"><b class="sm">Modo demo · datos de ejemplo</b><p class="sm mute" style="margin:4px 0 10px">Mira el sistema como cada perfil:</p><div class="fila wrap">${Object.keys(ROL).map(r=>`<button class="btn sec ch" onclick="entrarDemo('${r}')">${ROL[r]}</button>`).join('')}</div></div>`:''}`;
}
function entrar(b){if(!DEMO&&!navigator.onLine)return toast('Para entrar la primera vez necesitas internet. Después la app funciona sin señal.');ocupado(b,async()=>{const d=await api('login',{usuario:val('lu'),pin:val('lp'),...rangoDe(lunes(new Date()))});iniciar(d.token,d.datos)})}
async function entrarDemo(rol){S.cargo='';S.user=DB.personal.find(p=>p.rol===rol&&p.estatus==='Activo');iniciar('demo',await api('datos',rangoDe(lunes(new Date()))))}
function guardarToken(t){S.token=t;try{localStorage.setItem('ceiba_t',t)}catch(e){}}
function iniciar(token,d){S.cargo=d.usuario?claveCargo(d.usuario):'';guardarToken(token);S.sup=null;S.tabSal=null;S.cargaPers=null;S.rep=null;S.ficha=null;S.avIni=null;S.semana=lunes(new Date());S.rango=rangoDe(S.semana);S.firma=d.firma||'';aplicar(d);S.vista='inicio';S.f={};pintar();procesarCola()}
/* Botón "Cerrar sesión": pide confirmar; lo que falte por enviar no se borra, queda en el teléfono */
function cerrarSesion(){const n=miCola().length;cajon(0);
 modal(`<h2>¿Cerrar sesión?</h2><p>${n?`<b>Tienes ${n} ${n===1?'registro':'registros'} por enviar.</b> No se ${n===1?'borra':'borran'}: ${n===1?'queda guardado':'quedan guardados'} en este teléfono y se ${n===1?'envía':'envían'} cuando vuelvas a entrar con tu misma cuenta.`:'Para volver a entrar necesitarás internet, tu CURP y tu PIN.'}</p>
 <div class="fila wrap" style="margin-top:16px"><button class="btn" onclick="salir()">Cerrar sesión</button><button class="btn sec" onclick="cerrar()">Cancelar</button></div>`,420)}
function salir(){S.token=null;S.user=null;S.firma='';S.cargo='';S.farm=null;try{localStorage.removeItem('ceiba_t');localStorage.removeItem('ceiba_c');localStorage.removeItem('saet_farm');localStorage.removeItem('saet_cargo')}catch(e){}cerrar();pantallaAcceso()}

async function formaRegistro(){
 ultimaClave='';
 $('#forma').innerHTML='<p class="mute">Cargando…</p>';
 S.selfie=null;
 $('#forma').innerHTML=`<h2>Registro</h2><p class="mute" style="margin-bottom:16px">Solo se hace una vez.</p>
 <div class="campo"><label>¿En qué equipo trabajas? *</label><div class="equipos-reg" id="rEq"><button type="button" class="on" data-e="" onclick="equipoReg('')"><b>Bienestar</b><small>Servidor de la Nación, Promotor UBA, Capturista, Promotor CAR</small></button><button type="button" data-e="Salud" onclick="equipoReg('Salud')"><b>Salud</b><small>Servidor de la Salud</small></button></div></div>
 <div class="campo"><label for="rk">Código de tu municipio o subregión *</label><input id="rk" style="text-transform:uppercase" placeholder="Te la da tu enlace municipal" autocomplete="off" onchange="revisarClave()" oninput="if(this.value.trim().length>=7)revisarClave()">
  <p class="sm" id="rkz" style="margin:6px 2px 0" aria-live="polite"></p></div>
 <div class="fila" style="margin-bottom:14px"><span class="av g" id="selfiePrev">${ic('perfil')}</span><div><label>Foto tipo selfie *</label>
  <label class="btn sec ch" style="display:inline-flex;margin:0">Tomar foto<input type="file" accept="image/*" capture="user" class="hide" onchange="tomarSelfie(this,'selfiePrev')"></label></div></div>
 <div class="campo" id="rpuC"><label for="rpu">Puesto *</label><select id="rpu">${Object.entries(PUESTOS).filter(([k])=>k!=='Salud').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
 <div class="campo"><label>Nombre completo *</label><input id="rn"></div>
 <div class="campo"><label>CURP *</label><input id="rc" maxlength="18" style="text-transform:uppercase"></div>
 <div class="dos"><div class="campo"><label>Correo</label><input id="re" type="email"></div><div class="campo"><label>Teléfono</label><input id="rt" inputmode="tel"></div></div>
 <div class="dos"><div class="campo"><label>Facebook (enlace o usuario)</label><input id="rf"></div><div class="campo"><label>Instagram</label><input id="ri"></div></div>
 <div class="campo"><label>Crea tu PIN (6 a 8 números) *</label><input id="rp" type="password" inputmode="numeric" maxlength="8"></div>
 <button class="btn" style="width:100%" onclick="registrar(this)">Enviar registro</button>
 <p class="sm" style="margin-top:14px;text-align:center"><a href="#" onclick="formaLogin();return false">Ya tengo cuenta</a></p>`;
}
/* Bienestar elige puesto; Salud tiene uno solo. Cambia también quién da la clave */
function equipoReg(e){document.querySelectorAll('#rEq button').forEach(b=>b.classList.toggle('on',b.dataset.e===e));$('#rpuC').classList.toggle('hide',!!e);$('#rk').placeholder=e?'Te la da tu monitor o subregional':'Te la da tu enlace municipal'}
let ultimaClave='';
async function revisarClave(){const c=val('rk').toUpperCase(),p=$('#rkz');if(!p||c===ultimaClave)return;ultimaClave=c;
 if(c.length<4){p.textContent='';return}
 try{const z=await api('revisarClave',{clave:c});if(val('rk').toUpperCase()!==c)return;p.style.color='var(--ok)';p.textContent='✓ '+z.zona+' · '+z.region}
 catch(e){if(val('rk').toUpperCase()!==c)return;p.style.color='var(--bad)';p.textContent=e.message}}
async function tomarSelfie(inp,prev){if(!inp.files[0])return;S.selfie=await comprimir(inp.files[0],600,.75);$('#'+prev).outerHTML=`<img class="av g" id="${prev}" src="${S.selfie}" alt="">`}
function registrar(b){ocupado(b,async()=>{
 if(!S.selfie) throw new Error('Toma tu foto para continuar');
 const r=await api('registro',{nombre:val('rn'),curp:val('rc'),correo:val('re'),telefono:val('rt'),facebook:val('rf'),instagram:val('ri'),pin:val('rp'),clave:val('rk'),selfie:S.selfie,puesto:($('#rEq .on')||{dataset:{}}).dataset.e||val('rpu')});
 $('#forma').innerHTML=`<h2>¡Listo!</h2><p style="margin:10px 0 20px">${esc(r.mensaje)}</p><button class="btn" onclick="formaLogin()">Ir a entrar</button>`})}
