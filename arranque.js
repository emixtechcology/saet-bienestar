/* SAET Bienestar · Arranque de la app (va al final)
   Lo usa: todas las pantallas */

(async()=>{
 if(DEMO){sembrarDemo();return pantallaAcceso()}
 let t=null,c=null;try{t=localStorage.getItem('ceiba_t');c=JSON.parse(localStorage.getItem('ceiba_c'))}catch(e){}
 if(!t) return pantallaAcceso();
 try{S.cargo=localStorage.getItem('saet_cargo')||''}catch(e){}
 S.token=t;S.semana=lunes(new Date());S.rango=rangoDe(S.semana);
 if(c&&c.d&&c.d.usuario){S.rango=c.r||S.rango;S.firma=c.f||'';aplicar(c.d);pintar();procesarCola();sync();return}   // abre al instante con la copia local y actualiza detrás
 const intentar=async()=>{
  $('#raiz').innerHTML='<div class="vacio" style="padding-top:30vh"><span class="carga" style="border-color:var(--g200);border-top-color:var(--g700);width:28px;height:28px"></span><p style="margin-top:14px">Cargando…</p></div>';
  try{await cargar();pintar();procesarCola()}
  catch(e){if(!e.red) return salir();
   $('#raiz').innerHTML='<div class="vacio" style="padding-top:30vh"><p style="margin-bottom:14px">Sin conexión con el servidor.</p><button class="btn" id="reint">Reintentar</button></div>';$('#reint').onclick=intentar}};
 intentar();
})();
window.addEventListener('online',()=>{procesarCola();sync()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;revisarVersion();if(S.user&&!DEMO){procesarCola();sync()}});

/* ── Actualización automática ─────────────────────────────────────────────
   Cada vez que se sube una versión nueva a GitHub, version.json cambia. La app lo revisa al abrir,
   al volver a la pantalla y cada pocos minutos; si hay versión nueva se actualiza sola
   (sin perder lo que esté pendiente de enviar, que vive en el teléfono). */
const APP_V='26';
async function revisarVersion(){
 if(DEMO||location.protocol==='file:')return;
 try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=String((await r.json()).version||'');
  if(v&&v!==APP_V)actualizarApp(v)}catch(e){}
}
async function actualizarApp(v){
 let intento='';try{intento=sessionStorage.getItem('saet_upd')||''}catch(e){}
 const ocupadoAhora=$('#modal')&&!$('#modal').classList.contains('hide')||['INPUT','TEXTAREA','SELECT'].includes((document.activeElement||{}).tagName);
 if(intento===v||ocupadoAhora){bannerActualizar(v);return}            // ya se intentó o está capturando: que decida la persona
 try{sessionStorage.setItem('saet_upd',v)}catch(e){}
 recargarNueva(v)
}
async function recargarNueva(v){
 toast('Actualizando el sistema…');
 try{if('caches' in window)for(const k of await caches.keys())await caches.delete(k)}catch(e){}
 try{const r=await navigator.serviceWorker?.getRegistration();if(r)await r.update()}catch(e){}
 location.replace(location.pathname+'?v='+encodeURIComponent(v)+'&t='+Date.now())
}
function bannerActualizar(v){if($('#bannerAct'))return;const b=document.createElement('div');b.id='bannerAct';b.className='banner-act';
 b.innerHTML=`<span><b>Hay una actualización del sistema.</b> Guarda lo que estés capturando y toca Actualizar.</span><button class="btn ch" onclick="recargarNueva('${esc(v)}')">Actualizar</button>`;document.body.appendChild(b)}
setTimeout(revisarVersion,2500);
/* Actualización en segundo plano cada 2.5 a 4 min (al azar, para que 800 teléfonos no consulten en el mismo segundo) */
(function latido(){setTimeout(async()=>{revisarVersion();try{if(S.user&&!DEMO&&!document.hidden){if(miCola().length)await procesarCola();else await sync()}}catch(e){}latido()},150000+Math.random()*90000)})();
window.addEventListener('error',e=>console.error(e.message));
/* Copia de la app en el teléfono para que abra sin internet (sw.js) */
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
