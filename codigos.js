/* SAET Bienestar · Códigos de registro y cambio de cargo
   Códigos: los ven Administrador (todos), Director regional, Enlace regional y Monitor (su región),
   Subregional (su subregión) y Enlace municipal (su municipio). Con el código de su municipio o
   subregión la gente se registra sola y queda pendiente de aprobación. */

const puedeGenerarCod=()=>['admin','regional','subregional','encargado'].includes(S.user.rol);
const cajaClaves=()=>S.claves.length?`<button class="acceso-cod" onclick="ir('codigos')">${ic('codigos')}<span class="sp"><b>Códigos de registro</b><small>Para que tu gente cree su usuario</small></span><span>Ver ›</span></button>`:'';

function vCodigos(){
 const f=S.f,q=normT(f.q||''),adm=S.user.rol==='admin',todos=S.claves,regs=[...new Set(todos.map(z=>z.region))].sort((a,b)=>(ORDEN_REG.indexOf(a)+99)%999-(ORDEN_REG.indexOf(b)+99)%999||a.localeCompare(b));
 const l=todos.filter(z=>(!f.reg||z.region===f.reg)&&(!q||normT(z.zona+' '+z.region+' '+z.clave).includes(q)));
 const gente=z=>S.personal.filter(p=>p.rol==='servidor'&&p.zona===z.zona);
 const enl=z=>S.personal.find(p=>p.estatus==='Activo'&&cargosDe(p).some(c=>c.rol==='encargado'&&zonaEn(c.zona,z.zona)));
 const fila=z=>{const g=gente(z),pe=g.filter(p=>p.estatus==='Pendiente').length,e=enl(z);
  return`<div class="cod-fila"><div class="cod-z"><b>${esc(z.zona)}</b>${jefe()?`<small>${g.filter(p=>p.estatus==='Activo').length} registrados${pe?` · <span style="color:var(--warn)">${pe} por aprobar</span>`:''}${e?' · Enlace: '+esc(e.nombre):''}</small>`:''}</div>
  <code class="${z.clave?'':'sin'}">${esc(z.clave||'Sin código')}</code>
  <div class="cod-b">${z.clave?`<button class="btn sec ch" onclick="copiarClave('${esc(z.clave)}','${esc(z.zona)}')">Copiar</button><a class="btn sec ch" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(textoCodigo(z.clave,z.zona))}">WhatsApp</a>`:''}
  ${puedeGenerarCod()?`<button class="btn ${z.clave?'sec':''} ch" onclick="cambiarClave('${esc(z.zona)}',this)">${z.clave?'Generar nuevo':'Generar'}</button>`:''}</div></div>`};
 $('#vista').innerHTML=`<div class="card" style="margin-bottom:16px"><p style="margin:0">Mándale a tu gente el código de <b>su municipio o subregión</b>. Al registrarse con él quedan en ese lugar, por aprobar.</p>
  <p class="sm mute" style="margin:6px 0 0">Al equipo de Bienestar lo aprueba el enlace municipal; al de Salud, el monitor o subregional. El director regional y el administrador pueden aprobar a todos.${puedeGenerarCod()?' Si generas un código nuevo, el anterior deja de servir.':''}</p></div>
 ${todos.length>1?`<div class="filtros"><input placeholder="Buscar municipio, subregión o código…" value="${esc(f.q||'')}" onchange="S.f.q=this.value;vCodigos()">
  ${regs.length>1?`<select onchange="S.f.reg=this.value;vCodigos()" aria-label="Región"><option value="">Todas las regiones</option>${regs.map(r=>`<option ${f.reg===r?'selected':''}>${esc(r)}</option>`).join('')}</select>`:''}<span class="sp"></span>
  <button class="btn sec" onclick="excelCodigos()">${ic('reportes')}Excel</button></div>`:''}
 ${regs.map(r=>{const zs=l.filter(z=>z.region===r).sort((a,b)=>a.zona.localeCompare(b.zona,'es',{numeric:true}));return zs.length?`<div class="card cod-reg"><div class="fila"><h3 class="tit-sec sp" style="margin:0">${esc(r)}</h3><span class="sm mute">${zs.length} ${zs.length===1?'código':'códigos'}</span>${zs.length>1?`<button class="btn sec ch" onclick="copiarRegion('${esc(r)}')">Copiar todos</button>`:''}</div>${zs.map(fila).join('')}</div>`:''}).join('')}
 ${l.length?'':`<div class="card vacio">${todos.length?'Ningún código coincide.':'No tienes códigos a tu cargo.'}</div>`}`;
}
const ligaApp=()=>location.origin+location.pathname;
const textoCodigo=(c,zona)=>`Registro en ${NOMBRE} (${zona})\nEnlace: ${ligaApp()}\nCódigo: ${c}\nEntra al enlace, toca "Regístrate aquí" y escribe el código.`;
function copiarTxt(t,ok){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast(ok),()=>prompt('Copia este texto:',t))}
function copiarClave(c,zona){copiarTxt(textoCodigo(c,zona),'Copiado: enlace y código listos para enviar')}
function copiarRegion(r){copiarTxt(`Códigos de registro · ${r}\nEnlace: ${ligaApp()}\n\n`+S.claves.filter(z=>z.region===r&&z.clave).map(z=>`${z.zona}: ${z.clave}`).join('\n'),'Copiados los códigos de '+r)}
function cambiarClave(zona,b){const z=S.claves.find(x=>x.zona===zona);
 if(z&&z.clave&&!confirm('¿Generar un código nuevo para '+zona+'? El actual dejará de servir para registrarse.'))return;
 ocupado(b,async()=>{const r=await api('nuevaClaveZona',{zona});if(z)z.clave=r.clave;pintar();toast('Código para '+zona+': '+r.clave)})}
function excelCodigos(){const a=document.createElement('a');
 a.href=URL.createObjectURL(libroExcel({'Códigos de registro':S.claves.map(z=>({'Región':z.region,'Municipio':munDe(z.zona),'Subregión':subDe(z.zona),'Código':z.clave}))}));
 a.download=`SAET_Codigos_${hoy()}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Excel descargado')}

/* ── Cambiar de cargo (personas con dos o más) ── */
function barraCargos(){const l=cargosDe(S.user);if(l.length<2)return'';const act=claveCargo(S.user);
 return`<div class="barra-cargos"><small>Estás trabajando como</small><div>${l.map((c,i)=>`<button class="${claveCargo(c)===act?'on':''}" onclick="cambiarCargo(${i})">${esc(txtCargo(c))}</button>`).join('')}</div></div>`}
async function cambiarCargo(i){
 const c=cargosDe(S.user)[i];if(!c||claveCargo(c)===claveCargo(S.user)||S.cambiando)return;
 if(!DEMO&&!navigator.onLine)return toast('Para cambiar de cargo necesitas internet.');
 const antes={cargo:S.cargo,firma:S.firma,user:S.user};S.cambiando=true;toast('Cambiando a '+txtCargo(c)+'…');
 S.cargo=claveCargo(c);S.firma='';if(DEMO)S.user=conCargo(S.user,S.cargo);
 try{await cargar();
  try{localStorage.setItem('saet_cargo',S.cargo);localStorage.removeItem('saet_farm')}catch(e){}
  Object.assign(S,{sup:null,rep:null,ficha:null,farm:null,farmT:0,cargaPers:null,carga:null,evRuta:[],evModo:null,tabSal:null,tabC:null,obj:null,f:{},vista:'inicio'});
  pintar();window.scrollTo(0,0);toast('Ahora estás como '+txtCargo(c));
 }catch(e){S.cargo=antes.cargo;S.firma=antes.firma;S.user=antes.user;toast(e.message)}
 finally{S.cambiando=false}
}

/* ── Cargos adicionales en el formulario de Personal ── */
function zonasCargo(r){const adm=S.user.rol==='admin',zs=S.zonas.filter(z=>(adm||z.region===S.user.region)&&(r!=='subregional'||(z.region==='Región Centro'&&/Subregi/.test(z.zona)))).map(z=>z.zona);
 return r==='encargado'&&zs.some(z=>zonaEn('Centro',z))?['Centro',...zs]:zs}
const porRegion=r=>['regional','monitor','enlacereg'].includes(r);
function pintarCargosX(){const c=$('#pCx');if(!c)return;const adm=S.user.rol==='admin',roles=['regional','subregional','enlacereg','monitor','encargado','admin'].filter(r=>adm||!['regional','admin'].includes(r)).filter(r=>r!=='subregional'||zonasCargo(r).length),regs=adm?[...new Set(S.zonas.map(z=>z.region))]:[S.user.region];
 const op=(v,t,s)=>`<option value="${esc(v)}" ${v===s?'selected':''}>${esc(t)}</option>`;
 c.innerHTML=S.cargosX.map((x,i)=>`<div class="cargo-x"><select aria-label="Cargo adicional" onchange="S.cargosX[${i}]={rol:this.value,region:'',zona:''};pintarCargosX()">${roles.map(r=>op(r,ROL[r],x.rol)).join('')}</select>
  ${x.rol==='admin'?'<span class="sm mute">Todo el estado</span>':porRegion(x.rol)?`<select aria-label="Región" onchange="S.cargosX[${i}].region=this.value">${op('','Elige la región…',x.region)}${regs.map(r=>op(r,r,x.region)).join('')}</select>`
   :`<select aria-label="Municipio o subregión" onchange="S.cargosX[${i}].zona=this.value">${op('','Elige el municipio…',x.zona)}${zonasCargo(x.rol).map(z=>op(z,z==='Centro'?'Centro (todo el municipio)':z,x.zona)).join('')}</select>`}
  <button type="button" class="btn bad ch" aria-label="Quitar cargo" onclick="S.cargosX.splice(${i},1);pintarCargosX()">Quitar</button></div>`).join('')
  +`${S.cargosX.length<6?`<button type="button" class="btn sec ch" onclick="S.cargosX.push({rol:'encargado',region:'',zona:''});pintarCargosX()">${ic('mas')}Agregar otro cargo</button>`:''}`}
function leerCargosX(){S.cargosX.forEach(x=>{if(x.rol!=='admin'&&!(porRegion(x.rol)?x.region:x.zona))throw new Error('Elige '+(porRegion(x.rol)?'la región':'el municipio')+' del cargo adicional: '+ROL[x.rol])});return S.cargosX}
