{
const KEY='amics-canonja.app.v1';
const CZ=[['ei','Extremo izq.'],['pi','Pivote'],['ed','Extremo der.'],['li','Lateral izq.'],['ce','Central'],['ld','Lateral der.'],['7m','7 metros'],['le','Lejano'],['ca','Contraataque']];
const CZN=Object.fromEntries(CZ);
const GZ=['Arriba izq.','Arriba centro','Arriba der.','Medio izq.','Medio centro','Medio der.','Abajo izq.','Abajo centro','Abajo der.'];
const A={gol:{t:'Gol',c:'g',tiro:1,gz:1},par:{t:'Tiro parado',c:'b',tiro:1,gz:1},fue:{t:'Fuera / poste',c:'',tiro:1},
 asi:{t:'Asistencia',c:''},rob:{t:'Robo',c:''},per:{t:'Pérdida',c:''},
 ama:{t:'Amarilla',c:'y'},dos:{t:'2 minutos',c:'x'},roj:{t:'Roja',c:'x'}};
const R={rgol:{t:'Gol rival',c:'x',tiro:1,gz:1,gk:1},rpar:{t:'Parada nuestra',c:'g',tiro:1,gz:1,gk:1},rfue:{t:'Fuera / poste',c:'',tiro:1},
 rper:{t:'Pérdida rival',c:''},rama:{t:'Amarilla rival',c:'y'},rdos:{t:'2 min rival',c:'y'},rroj:{t:'Roja rival',c:'x'}};
const ALL={...A,...R};
const EQ={juvenil:'Juvenil',senior:'Senior'};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const hoy=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const pct=(a,b)=>b?Math.round(a*100/b)+'%':'–';
const clone=x=>JSON.parse(JSON.stringify(x));

// S.equipos[id]={nombre,jug,u}; S.partidos[id]={id,eq,rival,fecha,casa,reloj,parte,gk,rjug,u,borrado}
// S.ev[mid][device]={ev:[],del:[],u}: each device writes only its own document, so several people can note at once
let S;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){S=null}
if(!S||!S.dev)S={dev:'d'+uid(),eq:'juvenil',equipos:{},partidos:{},ev:{},actual:{}};
for(const k in EQ)S.equipos[k]??={nombre:'Amics La Canonja '+EQ[k],jug:[],u:0};
const equipo=()=>S.equipos[S.eq];
const cur=()=>{const m=S.partidos[S.actual[S.eq]];return m&&!m.borrado&&m.eq===S.eq?m:null};
const partidosEq=()=>Object.values(S.partidos).filter(p=>p.eq===S.eq&&!p.borrado);
const jugador=id=>equipo().jug.find(j=>j.id===id)||Object.values(S.equipos).flatMap(e=>e.jug).find(j=>j.id===id);
const nomJ=(id,rd)=>{if(id==='R')return rd?'Rival #'+rd:'Rival';const j=jugador(id);return j?'#'+j.dorsal+' '+j.nombre:'(borrado)'};
const porteros=()=>{const m=cur();const c=m&&m.conv&&m.conv.length?new Set(m.conv):null;return equipo().jug.filter(j=>j.portero&&(!c||c.has(j.id)))};
const corto=n=>{const w=String(n||'').trim().split(/\s+/);return w.length>=3?w[0]+' '+w[w.length-2][0]+'.':n};
const mio=mid=>{const o=S.ev[mid]??={};return o[S.dev]??={ev:[],del:[],u:0}};
function eventos(mid){const o=S.ev[mid]||{};const del=new Set(Object.values(o).flatMap(d=>d.del||[]));
  return Object.values(o).flatMap(d=>d.ev||[]).filter(e=>!del.has(e.id)).sort((a,b)=>a.t-b.t||(a.c||0)-(b.c||0))}

// ---------- persistence: phone first, Supabase when online ----------
const CFG=window.AMICS_CONFIG||{};
let sb=null,sesion=null,listo=false;const dirty=new Set(),busy=new Set();let tSync=null;
try{sb=supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true}})}catch(e){sb=null}
const estado=t=>{$('st').textContent=t};
function guardar(k){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(k)dirty.add(k);try{localStorage.setItem(KEY+'.pend',JSON.stringify([...dirty]))}catch(e){}clearTimeout(tSync);tSync=setTimeout(subir,800)}
try{for(const k of JSON.parse(localStorage.getItem(KEY+'.pend')||'[]'))dirty.add(k)}catch(e){}
const tocaP=m=>{m.u=Date.now();guardar('p:'+m.id)};
const tocaE=()=>{equipo().u=Date.now();guardar('e:'+S.eq)};
const tocaV=mid=>{mio(mid).u=Date.now();guardar('v:'+mid)};
async function subir(){
  if(!sb||!sesion||!listo)return;
  let fallo=false;
  for(const k of [...dirty]){
    if(busy.has(k))continue;dirty.delete(k);busy.add(k);
    const i=k.indexOf(':'),t=k.slice(0,i),id=k.slice(i+1);
    let r;
    try{
      if(t==='e')r=await sb.from('equipos').upsert({id,data:S.equipos[id],u:S.equipos[id].u||0});
      if(t==='p')r=await sb.from('partidos').upsert({id,data:S.partidos[id],u:S.partidos[id].u||0});
      if(t==='v'){const d=mio(id);r=await sb.from('eventos').upsert({partido:id,dispositivo:S.dev,data:d,u:d.u||0})}
      if(r&&r.error)throw r.error;
    }catch(e){dirty.add(k);fallo=true}
    busy.delete(k);
  }
  try{localStorage.setItem(KEY+'.pend',JSON.stringify([...dirty]))}catch(e){}
  if(fallo){estado(navigator.onLine?'Error al guardar, reintentando…':'Sin conexión: guardado en el móvil');setTimeout(subir,8000)}
  else if(!dirty.size)estado('Guardado y compartido');
}
function mezclar(tabla,row){
  if(tabla==='equipos'){const l=S.equipos[row.id];const vacioL=!l||!(l.jug||[]).length,llenoS=(row.data?.jug||[]).length>0;
    if((l?.u||0)<row.u||(vacioL&&llenoS)){S.equipos[row.id]={...row.data,u:Math.max(row.u,l?.u||0)};return true}}
  else if(tabla==='partidos'){if((S.partidos[row.id]?.u||0)<row.u){S.partidos[row.id]=row.data;return true}}
  else if(tabla==='eventos'){const o=S.ev[row.partido]??={};
    if(row.dispositivo===S.dev&&(o[row.dispositivo]?.u||0)>=row.u)return false;
    if((o[row.dispositivo]?.u??-1)!==row.u){o[row.dispositivo]=row.data;return true}}
  return false;
}
async function descargar(){
  if(!sb||!sesion)return;
  try{
    let c=false;
    for(const t of ['equipos','partidos','eventos']){
      const {data,error}=await sb.from(t).select('*');if(error)throw error;
      for(const row of data)c=mezclar(t,row)||c;
    }
    try{const {data,error}=await sb.from('oficial').select('*');if(!error&&data){S.of=S.of||{};for(const r of data)if((S.of[r.id]?.u||0)<r.u){S.of[r.id]={...r.data,u:r.u};c=true}}}catch(e){}
    listo=true;
    // anything local that the server lacks or has older gets sent
    for(const id in S.equipos)if(S.equipos[id].u)dirty.add('e:'+id);
    for(const id in S.partidos)if(S.partidos[id].u)dirty.add('p:'+id);
    for(const mid in S.ev)if(S.ev[mid][S.dev]?.u)dirty.add('v:'+mid);
    if(c){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}render()}
    subir();
    return true;
  }catch(e){
    const msg=String(e&&(e.message||e.code)||e);ultimoError=msg;
    if(/does not exist|relation|schema cache/i.test(msg))estado('Falta instalar la base de datos (instalar.sql)');
    else if(/JWT|auth|permission|policy/i.test(msg))estado('Error de permisos: vuelve a entrar');
    else estado(navigator.onLine?'Error: '+msg.slice(0,60):'Sin conexión: guardado en el móvil');
    setTimeout(descargar,15000);return false}
}
let ultimoError='';
let canal=null;
function escuchar(){
  if(!sb||canal)return;
  canal=sb.channel('club');
  for(const t of ['equipos','partidos','eventos'])canal.on('postgres_changes',{event:'*',schema:'public',table:t},p=>{
    if(p.new&&mezclar(t,p.new)){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}render()}});
  canal.subscribe();
}
const cargarTodos=()=>{};
const escucharEv=()=>{};
window.addEventListener('online',()=>{descargar()});
async function entrar(){
  if(!sb){mostrarLogin('Falta configurar la base de datos (config.js).');return}
  const {data}=await sb.auth.getSession();sesion=data.session;
  if(!sesion){mostrarLogin();return}
  ocultarLogin();estado(navigator.onLine?'Conectando…':'Sin conexión: guardado en el móvil');
  descargar();escuchar();
}
function mostrarLogin(msg){$('login').hidden=false;$('lerr').textContent=msg||''}
function ocultarLogin(){$('login').hidden=true}
$('flogin').addEventListener('submit',async ev=>{ev.preventDefault();$('lerr').textContent='';$('lbtn').disabled=true;
  try{const {data,error}=await sb.auth.signInWithPassword({email:$('lmail').value.trim(),password:$('lpass').value});
    if(error)throw error;sesion=data.session;ocultarLogin();descargar();escuchar()}
  catch(e){$('lerr').textContent=navigator.onLine?'Email o contraseña incorrectos.':'Necesitas internet para entrar la primera vez.'}
  $('lbtn').disabled=false});
async function salir(){if(dirty.size&&!confirmarSalir){confirmarSalir=true;toast('Hay datos sin subir. Pulsa otra vez para salir igualmente.');return}
  try{await sb.auth.signOut()}catch(e){}sesion=null;listo=false;mostrarLogin()}
let confirmarSalir=false;
if(sb)sb.auth.onAuthStateChange((ev,s)=>{if(s)sesion=s});

// ---------- clock ----------
const tiempoReloj=m=>m?m.reloj.acc+(m.reloj.ini?Math.max(0,Date.now()-m.reloj.ini)/1000:0):0;
const tiempo=m=>{const v=typeof tiempoVideo==='function'?tiempoVideo(m):null;return v&&v.t!=null?v.t:tiempoReloj(m)};
$('clk').onclick=()=>{const m=cur();if(!m)return;
  if(m.reloj.ini){m.reloj.acc=tiempo(m);m.reloj.ini=null}else m.reloj.ini=Date.now();tocaP(m);tick()};
function ponerReloj(m,seg){seg=Math.max(0,Math.round(seg));m.reloj.acc=seg;if(m.reloj.ini)m.reloj.ini=Date.now();tocaP(m);tick()}
$('ajrel').onclick=()=>{const m=cur();if(!m)return;
  const pint=()=>{const t=tiempoReloj(m);
    $('sh').innerHTML=`<h2>Ajustar el reloj</h2><p style="font:800 44px/1 'Barlow Condensed',sans-serif;text-align:center;margin:6px 0 12px" id="ajv">${mmss(t)}</p>
    <div class="acts">${[[-60,'−1 min'],[-10,'−10 s'],[-1,'−1 s'],[1,'+1 s'],[10,'+10 s'],[60,'+1 min']].map(([d,l])=>`<button class="ac" data-d="${d}">${l}</button>`).join('')}</div>
    <form id="fpon" class="f2" style="margin-top:12px"><label>Poner en (minutos:segundos)<input id="pon" inputmode="numeric" placeholder="25:30" autocomplete="off"></label><button class="pri" style="align-self:end">Poner</button></form>
    <div class="acts" style="margin-top:12px;grid-template-columns:repeat(2,minmax(0,1fr))"><button class="ac x" data-cero>Poner a 00:00</button><button class="ac" data-p2>Inicio 2ª parte (30:00)</button></div>
    <p class="note">${m.reloj.ini?'El reloj está en marcha: sigue contando desde la hora que pongas.':'El reloj está parado.'} El marcador de goles no cambia: para quitar un gol, usa "Deshacer" o la ✕ de la acción.</p>
    <button class="skip" data-x>Cerrar</button>`;
    $('fpon').onsubmit=ev=>{ev.preventDefault();const v=$('pon').value.trim();const r=v.match(/^(\d{1,3})(?:[:.,'´ ](\d{1,2}))?$/);if(!r){toast('Escribe la hora como 25:30');return}ponerReloj(m,(+r[1])*60+(+(r[2]||0)));pint();toast('Reloj en '+mmss(tiempoReloj(m)))}};
  pint();abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if(b.dataset.d){ponerReloj(m,tiempoReloj(m)+(+b.dataset.d));$('ajv').textContent=mmss(tiempoReloj(m));return}
    if('cero' in b.dataset){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='¿Seguro? Pulsa otra vez';return}m.parte=1;ponerReloj(m,0);render();pint();toast('Reloj a 00:00');return}
    if('p2' in b.dataset){m.parte=2;ponerReloj(m,1800);render();pint();toast('2ª parte: reloj en 30:00');return}};
};
$('half').onclick=()=>{const m=cur();if(!m)return;m.parte=m.parte===1?2:1;
  if(m.parte===2&&tiempo(m)<1800&&!m.reloj.ini)m.reloj.acc=1800;
  tocaP(m);render();toast(m.parte===2?'Segunda parte (reloj a 30:00 si iba por debajo)':'Primera parte')};
const avisados=new Set();
function tick(){
  const m=cur();const t=tiempo(m);$('clk').textContent=mmss(t);$('clk').classList.toggle('run',!!m?.reloj.ini);
  if(!m){$('excl').innerHTML='';return}
  const ch=[];
  for(const e of eventos(m.id))if(e.a==='dos'||e.a==='rdos'){
    const rest=e.t+120-t,n=esc(e.a==='rdos'?nomJ('R',e.rd):nomJ(e.j).split(' ')[0]);
    if(rest>0)ch.push(`<span class="chip ${e.a==='rdos'?'r':''}">${n} ${mmss(rest)}</span>`);
    else if(rest>-15){ch.push(`<span class="chip done">${n} puede entrar</span>`);
      if(!avisados.has(e.id)){avisados.add(e.id);toast((e.a==='rdos'?nomJ('R',e.rd):nomJ(e.j))+' ya puede volver a pista')}}
  }
  $('excl').innerHTML=ch.join('');
  parciales(m,t);
  porteria(m);
}
function porteria(m){
  const el=$('gkp');if(!m){el.innerHTML='';return}
  const evs=eventos(m.id);let p=0,g=0;const por={};let rp=0,rt=0;
  for(const e of evs){if(e.a==='rpar'||e.a==='rgol'){const k=e.gk||'?';const o=por[k]??={p:0,t:0};o.t++;if(e.a==='rpar'){o.p++;p++}else g++}
    if(e.a==='par'||e.a==='gol'){rt++;if(e.a==='par')rp++}}
  const act=m.gk&&por[m.gk]?por[m.gk]:null;const j=m.gk?jugador(m.gk):null;
  el.innerHTML=`<span class="gkc"><small>Nuestro portero</small><b>${pct(p,p+g)}</b><small>${p} paradas de ${p+g}</small></span>`+
    (j?`<span class="gkc"><small>En pista: #${esc(j.dorsal)} ${esc(corto(j.nombre))}</small><b>${act?pct(act.p,act.t):'–'}</b><small>${act?act.p+' de '+act.t:'sin tiros'}</small></span>`:'')+
    `<span class="gkc"><small>Portero rival</small><b>${pct(rp,rt)}</b><small>${rp} paradas de ${rt}</small></span>`;
  const [a,b]=marcador(evs);const L=!m.casa;
  $('mini').innerHTML=`<span><b>${L?b:a}-${L?a:b}</b> ${esc(mmss(tiempo(m)))}</span><span>Portero <b>${pct(p,p+g)}</b> (${p}/${p+g})</span><span>Rival <b>${pct(rp,rt)}</b></span>`;
}
const boardEl=document.querySelector('.board');
try{new IntersectionObserver(([en])=>{$('mini').hidden=en.isIntersecting||vista!=='partido'||!cur()}).observe(boardEl)}catch(e){}
// ---------- scoring runs and alarm ----------
const ALD={on:true,n:4,min:5};
const alarmaCfg=()=>({...ALD,...(S.alarma||{})});
let alertado=null,audioCtx=null;
function parciales(m,t){
  const el=$('parc');if(!m){el.innerHTML='';return}
  const gs=eventos(m.id).filter(e=>e.a==='gol'||e.a==='rgol');const cfg=alarmaCfg();
  if(!gs.length){el.innerHTML=`<button class="pchip" data-alcfg>Parciales: aún sin goles · alarma ${cfg.on?'+'+cfg.n:'apagada'}</button>`;return}
  // current run: goals since the last goal of the side that is not on the run, counted as "a-b"
  let ra=0,rb=0;const last=gs[gs.length-1].a;
  for(let i=gs.length-1;i>=0;i--){if(gs[i].a==='gol')ra++;else rb++;
    // a run ends when the other side has scored more than once in a row backwards
    const o=last==='gol'?rb:ra;if(o>1){if(last==='gol')rb--;else ra--;break}}
  const desde=t-cfg.min*60;let wa=0,wb=0;for(const e of gs)if(e.t>desde&&e.t<=t+1){if(e.a==='gol')wa++;else wb++}
  const nos=equipo().nombre.replace(/^Amics La Canonja\s*/i,'')||'Nosotros';
  const txt=(a,b)=>`<b>${a}-${b}</b> ${a>b?'para nosotros':a<b?'para el rival':''}`;
  el.innerHTML=`<button class="pchip ${rb-ra>=cfg.n||wb-wa>=cfg.n?'mal':ra-rb>=cfg.n||wa-wb>=cfg.n?'bien':''}" data-alcfg>Parcial actual ${txt(ra,rb)} · Últimos ${cfg.min}' ${txt(wa,wb)}</button>`;
  const adv=Math.max(rb-ra,wb-wa);const ult=[...gs].reverse().find(e=>e.a==='rgol');
  if(cfg.on&&adv>=cfg.n&&ult&&alertado!==ult.id&&gs[gs.length-1].a==='rgol'){alertado=ult.id;alarma(`Parcial del rival: ${rb>ra&&rb-ra>=wb-wa?ra+'-'+rb:wa+'-'+wb+' en '+cfg.min+"'"}`)}
}
function alarma(t){
  const a=$('alerta');a.querySelector('b').textContent=t;a.hidden=false;clearTimeout(a._t);a._t=setTimeout(()=>{a.hidden=true},12000);
  try{navigator.vibrate&&navigator.vibrate([500,200,500,200,500])}catch(e){}
  try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const c=audioCtx;
    [0,.35,.7].forEach(d=>{const o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=880;g.gain.setValueAtTime(.25,c.currentTime+d);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+d+.3);o.connect(g).connect(c.destination);o.start(c.currentTime+d);o.stop(c.currentTime+d+.3)})}catch(e){}
}
$('alerta').addEventListener('click',()=>{$('alerta').hidden=true});
$('parc').addEventListener('click',e=>{if(e.target.closest('[data-alcfg]'))pedirAlarma()});
function pedirAlarma(){
  const c=alarmaCfg();
  $('sh').innerHTML=`<h2>Alarma de parciales</h2><p class="note">Avisa con un cartel, vibración y pitido cuando el rival nos hace un parcial. Se guarda en este móvil.</p>
  <form id="fal" class="f2"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="alon" ${c.on?'checked':''} style="width:24px;min-height:24px">Alarma encendida</label>
  <label>Avisar con parcial rival de<select id="aln">${[3,4,5,6,7].map(n=>`<option value="${n}" ${n===c.n?'selected':''}>+${n} goles</option>`).join('')}</select></label>
  <label>Contar los últimos<select id="almin">${[3,5,8,10].map(n=>`<option value="${n}" ${n===c.min?'selected':''}>${n} minutos</option>`).join('')}</select></label>
  <button class="ora" style="align-self:end">Guardar</button></form><button class="skip" data-prueba>Probar el aviso</button><button class="skip" data-x>Cerrar</button>`;
  abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if('x' in b.dataset)cerrar();if('prueba' in b.dataset)alarma('Prueba: parcial del rival 0-4')};
  $('fal').onsubmit=ev=>{ev.preventDefault();S.alarma={on:$('alon').checked,n:+$('aln').value,min:+$('almin').value};guardar();cerrar();tick();toast('Alarma guardada')};
}
setInterval(tick,500);

// ---------- live entry ----------
let sel={j:null,rd:null};
function marcador(evs){let a=0,b=0;for(const e of evs){if(e.a==='gol')a++;if(e.a==='rgol')b++}return [a,b]}
function renderLive(){
  document.querySelectorAll('#teamseg button').forEach(b=>b.classList.toggle('on',b.dataset.eq===S.eq));
  const m=cur(),eq=equipo();const evs=m?eventos(m.id):[];
  const [a,b]=marcador(evs);
  const L=m&&!m.casa;
  const nosH=crestNos(26)+'<span>'+esc(eq.nombre)+'</span>',rivH=(m?crestRival(m):'')+'<span>'+esc(m?m.rival:'Rival')+'</span>';
  $('nA').innerHTML=L?rivH:nosH;$('nB').innerHTML=L?nosH:rivH;
  $('gA').textContent=L?b:a;$('gB').textContent=L?a:b;
  $('half').textContent=(m?.parte||1)+'ª parte';
  if(!m){$('live').innerHTML=`<p class="hint">No hay ningún partido abierto del ${EQ[S.eq]}.</p><button class="ora" id="goNew">Crear partido</button>`;$('goNew').onclick=()=>ver('partidos');return}
  const gks=porteros();
  let h=`<div class="lbl">1. Toca quién hace la acción · ${esc(eq.nombre)}</div><div class="grid">`;
  const conv=m.conv&&m.conv.length?new Set(m.conv):null;
  h+=eq.jug.filter(j=>!conv||conv.has(j.id)).sort((x,y)=>(+x.dorsal||0)-(+y.dorsal||0)).map(j=>`<button class="pl ${j.portero?'gk':''} ${sel.j===j.id?'on':''}" data-j="${esc(j.id)}"><b>${esc(j.dorsal)}</b><small>${esc(corto(j.nombre))}</small></button>`).join('');
  if(eq.jug.length)h+=`<button class="pl n" data-conv><b>${conv?conv.size:'✓'}</b><small>Convocados</small></button>`;
  if(!eq.jug.length)h+=`<button class="pl" data-go="equipo"><b>+</b><small>Añadir</small></button>`;
  h+=`</div><div class="lbl">Rival · ${esc(m.rival)}</div><div class="grid">`;
  h+=(m.rjug||[]).slice().sort((x,y)=>(+x.d||0)-(+y.d||0)).map(r=>`<button class="pl riv ${sel.j==='R'&&sel.rd===r.d?'on':''}" data-r="${esc(r.d)}"><b>${esc(r.d)}</b><small>${esc(r.n?corto(r.n):'Rival')}</small></button>`).join('');
  h+=`<button class="pl riv ${sel.j==='R'&&!sel.rd?'on':''}" data-r=""><b>R</b><small>Sin dorsal</small></button><button class="pl riv n" data-addr><b>+</b><small>Dorsal</small></button></div>`;
  if(sel.j){
    const set=sel.j==='R'?R:A;
    h+=`<div class="lbl">2. ¿Qué ha hecho ${esc(nomJ(sel.j,sel.rd))}?</div>`;
    if(sel.j==='R'&&gks.length)h+=`<div class="gkpick" style="margin-bottom:8px">Nuestro portero: ${gks.map(g=>`<button data-gk="${esc(g.id)}" class="${m.gk===g.id?'on':''}">#${esc(g.dorsal)} ${esc(g.nombre)}</button>`).join('')}</div>`;
    h+=`<div class="acts">${Object.entries(set).map(([k,v])=>`<button class="ac ${v.c}" data-a="${k}">${v.t}</button>`).join('')}</div>`;
  }else h+=`<p class="hint"><button data-vid style="float:right;margin-left:8px">${m.video?'Vídeo puesto':'Añadir vídeo'}</button>Los tiros del rival se apuntan tocando su dorsal (o R). Así salen también las paradas de nuestro portero.</p>`;
  const mios=new Set(mio(m.id).ev.map(e=>e.id));
  h+=`<div class="row" style="justify-content:space-between;margin-top:18px"><div class="lbl" style="margin:0">Últimas acciones</div><button id="undo" ${mio(m.id).ev.some(e=>!new Set(mio(m.id).del).has(e.id))?'':'disabled'}>Deshacer mi última</button></div><ul class="log">`;
  h+=evs.slice(-8).reverse().map(e=>`<li><span class="m">${mmss(e.t)}</span><span class="tx">${esc(nomJ(e.j,e.rd))} · ${esc(ALL[e.a]?.t||e.a)}${e.cz?' · '+esc(CZN[e.cz]||''):''}${e.gz!=null?' · '+esc(GZ[e.gz]||''):''}${mios.has(e.id)?'':' <span class="note">(otro móvil)</span>'}</span><button data-del="${esc(e.id)}" aria-label="Borrar">✕</button></li>`).join('')||'<li class="hint">Aún no hay acciones.</li>';
  $('live').innerHTML=h+'</ul><p class="note">Si apuntáis varios a la vez, repartíos el trabajo (por ejemplo, uno nuestro equipo y otro el rival) para no apuntar la misma acción dos veces.</p>';
}
$('live').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.go){ver(b.dataset.go);return}
  const m=cur();if(!m)return;
  if(b.dataset.j){sel=sel.j===b.dataset.j?{j:null,rd:null}:{j:b.dataset.j,rd:null};renderLive();return}
  if('r' in b.dataset){const rd=b.dataset.r||null;sel=sel.j==='R'&&sel.rd===rd?{j:null,rd:null}:{j:'R',rd};renderLive();return}
  if('addr' in b.dataset){pedirDorsal();return}
  if('conv' in b.dataset){pedirConv();return}
  if('vid' in b.dataset){pedirVideo();return}
  if(b.dataset.gk){m.gk=b.dataset.gk;tocaP(m);renderLive();return}
  if(b.dataset.a){const a=b.dataset.a,def=ALL[a];
    const tv=tiempoVideo(m);
    const e={id:uid(),t:Math.floor(tiempo(m)),c:Date.now(),p:tv&&tv.p?tv.p:m.parte,vt:tv?Math.round(tv.vt):null,j:sel.j,rd:sel.j==='R'?sel.rd:null,a,cz:null,gz:null,gk:def.gk?(m.gk||porteros()[0]?.id||null):null};
    if(def.tiro)pedirZona(e);else anotar(e);return}
  if(b.id==='undo'){const my=mio(m.id);const e=my.ev.pop();if(!e)return;tocaV(m.id);render();toast('Borrado: '+nomJ(e.j,e.rd)+' · '+(ALL[e.a]?.t||''));return}
  if(b.dataset.del){const id=b.dataset.del,my=mio(m.id);
    if(my.ev.some(e=>e.id===id))my.ev=my.ev.filter(e=>e.id!==id);else my.del.push(id);tocaV(m.id);render()}
});
function anotar(e){const m=cur();mio(m.id).ev.push(e);tocaV(m.id);sel={j:null,rd:null};cerrar();render();
  toast(nomJ(e.j,e.rd)+' · '+ALL[e.a].t+(e.cz?' · '+CZN[e.cz]:''))}
const MAXC=16;
function pedirConv(){
  const m=cur();if(!m)return;const eq=equipo();
  let c=new Set(m.conv&&m.conv.length?m.conv:[]);
  const pint=()=>{
    $('sh').innerHTML=`<h2>Convocados · ${esc(m.rival)}</h2><p class="note">Marca los ${MAXC} que juegan este partido. Solo saldrán ellos en la pantalla de apuntar.</p>
    <div class="grid">${eq.jug.slice().sort((x,y)=>(+x.dorsal||0)-(+y.dorsal||0)).map(j=>`<button class="pl ${j.portero?'gk':''} ${c.has(j.id)?'on':''}" data-cj="${esc(j.id)}" aria-pressed="${c.has(j.id)}"><b>${esc(j.dorsal)}</b><small>${esc(corto(j.nombre))}</small></button>`).join('')}</div>
    <p style="font-weight:700;margin:12px 0 0">${c.size} de ${MAXC} convocados</p>
    <button class="skip ora" data-ok>Guardar convocatoria</button><button class="skip" data-todos>Mostrar a toda la plantilla</button><button class="skip" data-x>Cancelar</button>`};
  pint();abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if(b.dataset.cj){const id=b.dataset.cj;if(c.has(id))c.delete(id);else if(c.size>=MAXC){toast('Ya hay '+MAXC+' convocados. Quita uno primero.');return}else c.add(id);pint();return}
    if('todos' in b.dataset){m.conv=[];tocaP(m);cerrar();render();return}
    if('ok' in b.dataset){m.conv=[...c];if(m.gk&&!c.has(m.gk))m.gk=null;if(!m.gk)m.gk=porteros()[0]?.id||null;tocaP(m);cerrar();render();toast(c.size+' convocados guardados')}};
}
function recordarDorsal(m,d,n){if(!m.rteam||!n)return;const k='rival-'+m.rteam;const r=S.equipos[k]??={nombre:m.rival,jug:[],u:0};
  r.jug=(r.jug||[]).filter(j=>j.n!==n&&j.d!==d);r.jug.push({n,d});r.u=Date.now();guardar('e:'+k)}
const dorsalesRival=m=>{if(!m||!m.rteam)return [];const of=((S.of||{})['dorsales:'+m.rteam]?.jug||[]).map(j=>({n:j.n,d:String(j.d)}));const man=S.equipos['rival-'+m.rteam]?.jug||[];
  const r=new Map();for(const j of of)r.set(j.n,j);for(const j of man)r.set(j.n,j);const usados=new Map();for(const j of r.values())usados.set(j.d,j);return [...usados.values()]};
function pedirDorsal(){
  const m=cur();const pl=plantillaRival(m);const ya=new Set((m.rjug||[]).map(r=>r.n));
  $('sh').innerHTML=`<h2>Añadir jugador rival</h2>${pl.length?`<p class="note">Toca un jugador de la plantilla oficial y pon su dorsal, o escribe uno nuevo abajo.</p><div class="mlist">${pl.filter(j=>!ya.has(j.n)).map(j=>{const g=dorsalesRival(m).find(x=>x.n===j.n);return `<button data-pn="${esc(j.n)}" data-pd="${esc(g?.d||'')}"><span>${g?'<b>#'+esc(g.d)+'</b> ':''}${esc(j.n)}</span><span class="note">${j.goles||0} goles</span></button>`}).join('')}</div>`:''}
  <form id="fr" class="f2" style="margin-top:12px"><label>Dorsal<input id="rd" inputmode="numeric" required autocomplete="off"></label><label>Nombre (opcional)<input id="rn" autocomplete="off"></label><button class="ora" style="align-self:end">Añadir</button></form><button class="skip" data-x>Cancelar</button>`;
  abrir();if(!pl.length)$('rd').focus();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if('x' in b.dataset)cerrar();
    if(b.dataset.pn){$('rn').value=b.dataset.pn;if(b.dataset.pd){$('rd').value=b.dataset.pd;$('fr').requestSubmit();return}$('rd').focus();$('fr').scrollIntoView({block:'center'})}};
  $('fr').onsubmit=ev=>{ev.preventDefault();const d=$('rd').value.trim();if(!d)return;
    const nn=$('rn').value.trim();m.rjug=(m.rjug||[]).filter(r=>r.d!==d&&(!nn||r.n!==nn));m.rjug.push({d,n:nn});tocaP(m);recordarDorsal(m,d,nn);sel={j:'R',rd:d};cerrar();renderLive()};
}
const courtSVG=`<svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="3"><path d="M0 2H400"/><rect x="170" y="-2" width="60" height="10" fill="#fff"/><path d="M40 2 Q40 120 200 120 Q360 120 360 2" stroke="#ff6a13" stroke-width="4"/><path d="M-10 2 Q-10 200 200 200 Q410 200 410 2" stroke-dasharray="10 8"/><path d="M190 165H210"/></g></svg>`;
function pedirZona(e){
  const def=ALL[e.a];
  $('sh').innerHTML=`<h2>¿Desde dónde ha tirado?</h2><div class="court">${courtSVG}<div class="cz">${CZ.map(([k,t])=>`<button data-cz="${k}">${t}</button>`).join('')}</div></div><button class="skip" data-cz="">Saltar zona</button><button class="skip" data-x>Cancelar</button>`;
  abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if('cz' in b.dataset){e.cz=b.dataset.cz||null;def.gz?pedirPorteria(e):anotar(e)}};
}
function pedirPorteria(e){
  $('sh').innerHTML=`<h2>¿Por dónde iba a portería?</h2><div class="goal"><div class="gz">${GZ.map((t,i)=>`<button data-gz="${i}">${t}</button>`).join('')}</div></div><button class="skip" data-gz="">Saltar</button><button class="skip" data-x>Cancelar</button>`;
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if('gz' in b.dataset){e.gz=b.dataset.gz===''?null:+b.dataset.gz;anotar(e)}};
}
function abrir(){$('sheet').classList.add('open')}
function cerrar(){$('sheet').classList.remove('open')}
$('sheet').addEventListener('click',ev=>{if(ev.target.id==='sheet')cerrar()});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')cerrar()});

// ---------- stats ----------
let ambito='uno';
const resM=()=>{const id=(S.resSel||{})[S.eq];const m=id&&S.partidos[id];return m&&!m.borrado&&m.eq===S.eq?m:cur()};
function stats(evs){
  const pj={},rv={};const z=()=>({g:0,t:0});
  const T={g:0,t:0,rg:0,rt:0,per:0,rob:0,rper:0,cz:{},rcz:{},gz:Array.from({length:9},z),gkz:Array.from({length:9},()=>({p:0,t:0})),gk:{}};
  for(const e of evs){
    const d=ALL[e.a];if(!d)continue;
    if(e.j!=='R'){const s=pj[e.j]??={g:0,t:0,g7:0,t7:0,asi:0,rob:0,per:0,ama:0,dos:0,roj:0};
      if(d.tiro){s.t++;T.t++;if(e.cz==='7m')s.t7++;const c=T.cz[e.cz||'?']??=z();c.t++;if(e.gz!=null)T.gz[e.gz].t++;
        if(e.a==='gol'){s.g++;T.g++;c.g++;if(e.cz==='7m')s.g7++;if(e.gz!=null)T.gz[e.gz].g++}}
      else if(e.a in s)s[e.a]++;
      if(e.a==='per')T.per++;if(e.a==='rob')T.rob++;
    }else{
      const r=rv[e.rd||'?']??={g:0,t:0,g7:0,t7:0,per:0,ama:0,dos:0,roj:0};
      if(d.tiro){T.rt++;r.t++;if(e.cz==='7m')r.t7++;const c=T.rcz[e.cz||'?']??=z();c.t++;if(e.a==='rgol'){T.rg++;c.g++;r.g++;if(e.cz==='7m')r.g7++}}
      if(e.a==='rper'){T.rper++;r.per++}if(e.a==='rama')r.ama++;if(e.a==='rdos')r.dos++;if(e.a==='rroj')r.roj++;
      if(d.gk){const g=T.gk[e.gk||'?']??={p:0,t:0,p7:0,t7:0};g.t++;if(e.cz==='7m')g.t7++;
        if(e.a==='rpar'){g.p++;if(e.cz==='7m')g.p7++}
        if(e.gz!=null){T.gkz[e.gz].t++;if(e.a==='rpar')T.gkz[e.gz].p++}}
    }
  }
  return {pj,rv,T};
}
function listaRes(){const m=resM();return ambito==='uno'?(m?[m]:[]):partidosEq()}
function renderRes(){
  const m=resM();const lista=listaRes();
  if(ambito==='todos')cargarTodos();
  const evs=lista.flatMap(p=>eventos(p.id));
  const {pj,rv,T}=stats(evs);
  const ps=partidosEq().sort((x,y)=>(y.fecha||'').localeCompare(x.fecha||''));
  let h=`<h2>Informes · ${EQ[S.eq]}</h2><label class="lbl" style="display:block">Elige partido<select id="rsel"><option value="todos" ${ambito==='todos'?'selected':''}>Toda la temporada (${ps.length} partidos)</option>${ps.map(p=>{const [x,y]=marcador(eventos(p.id));return `<option value="${esc(p.id)}" ${ambito==='uno'&&m&&m.id===p.id?'selected':''}>${esc(p.fecha)} · ${esc(p.rival)} · ${x}-${y}${p.video?' · vídeo':''}</option>`}).join('')}</select></label>`;
  if(ambito==='uno'&&m&&m.video)h+=`<p class="note">Toca ▶ en la cronología para ver cada jugada en el vídeo (arriba).</p>`;
  if(!evs.length){$('res').innerHTML=h+'<p class="hint">Todavía no hay acciones apuntadas.</p>';return}
  const sv=Object.values(T.gk).reduce((a,g)=>({p:a.p+g.p,t:a.t+g.t}),{p:0,t:0});
  h+=`<h2 style="margin-top:16px">${ambito==='uno'?esc(equipo().nombre)+' '+T.g+' – '+T.rg+' '+esc(m.rival):esc(equipo().nombre)+': '+lista.length+' partidos'}</h2>
  <div class="kpis"><div class="kpi"><b>${pct(T.g,T.t)}</b><span>Acierto en tiro (${T.g}/${T.t})</span></div>
  <div class="kpi"><b>${pct(sv.p,sv.t)}</b><span>Paradas del portero (${sv.p}/${sv.t})</span></div>
  <div class="kpi"><b>${pct(T.rg,T.rt)}</b><span>Acierto del rival (${T.rg}/${T.rt})</span></div>
  <div class="kpi"><b>${T.per} / ${T.rob}</b><span>Pérdidas / robos</span></div></div>`;
  const filas=Object.entries(pj).sort((a,b)=>b[1].g-a[1].g||b[1].t-a[1].t);
  h+=`<h3>Jugadores</h3><div class="scroll"><table><thead><tr><th>Jugador</th><th>Goles</th><th>Tiros</th><th>%</th><th>7m</th><th>Asist.</th><th>Robos</th><th>Pérd.</th><th>Am.</th><th>2'</th><th>Roja</th></tr></thead><tbody>`+
    filas.map(([id,s])=>`<tr><td>${esc(nomJ(id))}<div class="bar"><i style="width:${s.t?Math.round(s.g*100/s.t):0}%"></i></div></td><td>${s.g}</td><td>${s.t}</td><td>${pct(s.g,s.t)}</td><td>${s.g7}/${s.t7}</td><td>${s.asi}</td><td>${s.rob}</td><td>${s.per}</td><td>${s.ama}</td><td>${s.dos}</td><td>${s.roj}</td></tr>`).join('')+'</tbody></table></div>';
  const gk=Object.entries(T.gk);
  if(gk.length)h+=`<h3>Nuestros porteros</h3><div class="scroll"><table><thead><tr><th>Portero</th><th>Paradas</th><th>Tiros</th><th>%</th><th>7m parados</th></tr></thead><tbody>`+
    gk.map(([id,g])=>`<tr><td>${esc(id==='?'?'Sin indicar':nomJ(id))}</td><td>${g.p}</td><td>${g.t}</td><td>${pct(g.p,g.t)}</td><td>${g.p7}/${g.t7}</td></tr>`).join('')+'</tbody></table></div>';
  const rf=Object.entries(rv).sort((a,b)=>b[1].g-a[1].g||b[1].t-a[1].t);
  if(rf.length)h+=`<h3>Rival${ambito==='uno'?' · '+esc(m.rival):'es (por dorsal)'}</h3><div class="scroll"><table><thead><tr><th>Jugador</th><th>Goles</th><th>Tiros</th><th>%</th><th>7m</th><th>Pérd.</th><th>Am.</th><th>2'</th><th>Roja</th></tr></thead><tbody>`+
    rf.map(([d,s])=>{const n=ambito==='uno'?(m.rjug||[]).find(r=>r.d===d)?.n:'';return `<tr><td>${d==='?'?'Sin dorsal':'#'+esc(d)+(n?' '+esc(n):'')}</td><td>${s.g}</td><td>${s.t}</td><td>${pct(s.g,s.t)}</td><td>${s.g7}/${s.t7}</td><td>${s.per}</td><td>${s.ama}</td><td>${s.dos}</td><td>${s.roj}</td></tr>`}).join('')+'</tbody></table></div>';
  const mapaC=(o,tit)=>`<div class="hm"><div class="lbl">${tit}</div><div class="court">${courtSVG}<div class="cz">${CZ.map(([k,t])=>{const c=o[k]||{g:0,t:0};return `<button tabindex="-1" style="background:rgba(255,106,19,${c.t?.15+.6*c.g/c.t:0})"><b>${c.g}/${c.t}</b>${t}</button>`}).join('')}</div></div></div>`;
  h+=`<h3>Mapa de tiro (goles / tiros)</h3><div class="maps">${mapaC(T.cz,'Nuestro equipo')}${mapaC(T.rcz,'Rival')}</div>`;
  const mapaG=(arr,tit,f)=>`<div class="hm"><div class="lbl">${tit}</div><div class="goal"><div class="gz">${arr.map(f).join('')}</div></div></div>`;
  const mx=Math.max(1,...T.gz.map(c=>c.g));
  h+=`<h3>Portería</h3><div class="maps">${mapaG(T.gz,'Dónde marcamos (goles / tiros)',c=>`<button tabindex="-1" style="background:rgba(19,160,95,${c.g/mx*.7})"><b>${c.g}/${c.t}</b></button>`)}
  ${mapaG(T.gkz,'Nuestro portero (paradas / tiros)',c=>`<button tabindex="-1" style="background:rgba(${c.t&&c.p/c.t<.3?'215,38,61':'10,79,163'},${c.t?.15+.5*(c.t-c.p)/c.t:0})"><b>${c.p}/${c.t}</b>${c.t?pct(c.p,c.t):''}</button>`)}</div>`;
  if(ambito==='uno'){let a=0,b=0;
    h+=`<h3>Cronología</h3><ul class="log">`+evs.map(e=>{if(e.a==='gol')a++;if(e.a==='rgol')b++;return `<li><span class="m">${mmss(e.t)}</span><span class="tx">${esc(nomJ(e.j,e.rd))} · ${esc(ALL[e.a]?.t||'')}${e.cz?' · '+esc(CZN[e.cz]):''}</span><span class="s">${a}-${b}</span>${e.vt!=null&&m.video?`<button data-vt="${e.vt}" aria-label="Ver en el vídeo">▶</button>`:''}</li>`}).join('')+'</ul>';}
  h+=`<h3>Compartir</h3><div class="row"><button class="pri" id="csvst">Excel de estadísticas</button><button id="csv">Excel jugada a jugada</button><button id="cp">Copiar resumen</button><a class="chip" style="background:#25d366;color:#fff;padding:12px 16px;text-decoration:none" href="https://wa.me/?text=${encodeURIComponent(texto(lista,pj,T))}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>`;
  $('res').innerHTML=h;
}
function texto(lista,pj,T){
  const m=resM(),n=equipo().nombre;let t=ambito==='uno'&&m?`${n} ${T.g}-${T.rg} ${m.rival} (${m.fecha})\n`:`${n}: ${lista.length} partidos\n`;
  t+=`Tiro ${pct(T.g,T.t)} (${T.g}/${T.t}) · Rival ${pct(T.rg,T.rt)}\n`;
  const sv=Object.values(T.gk).reduce((a,g)=>({p:a.p+g.p,t:a.t+g.t}),{p:0,t:0});t+=`Portería: ${sv.p} paradas de ${sv.t} (${pct(sv.p,sv.t)})\nGoleadores:\n`;
  return t+Object.entries(pj).filter(([,s])=>s.t).sort((a,b)=>b[1].g-a[1].g).map(([id,s])=>`${nomJ(id)}: ${s.g}/${s.t}`).join('\n');
}
function csvStats(lista){
  const q=v=>typeof v==='number'?String(v).replace('.',','):'"'+String(v??'').replace(/"/g,'""')+'"';
  const P=(a,b)=>b?Math.round(a*1000/b)/10:'';
  const evs=lista.flatMap(p=>eventos(p.id));const {pj,rv,T}=stats(evs);const m=resM();
  const R=[];const fila=a=>R.push(a.map(q).join(';'));
  fila([ambito==='uno'&&m?equipo().nombre+' '+T.g+'-'+T.rg+' '+m.rival+' ('+m.fecha+')':equipo().nombre+' · temporada ('+lista.length+' partidos)']);
  fila([]);
  fila(['JUGADORES']);
  fila(['Dorsal','Nombre','Goles','Tiros','% acierto','Goles 7m','Tiros 7m','Tiros parados','Fuera/poste','Asistencias','Robos','Pérdidas','Amarillas','2 minutos','Rojas']);
  const pf={};for(const e of evs){if(e.j==='R')continue;const o=pf[e.j]??={par:0,fue:0};if(e.a==='par')o.par++;if(e.a==='fue')o.fue++}
  const js=Object.keys(pj).map(id=>({id,j:jugador(id),s:pj[id]})).sort((a,b)=>(+(a.j?.dorsal)||999)-(+(b.j?.dorsal)||999));
  for(const {id,j,s} of js)fila([j?+j.dorsal||j.dorsal:'',j?j.nombre:'(borrado)',s.g,s.t,P(s.g,s.t),s.g7,s.t7,pf[id]?.par||0,pf[id]?.fue||0,s.asi,s.rob,s.per,s.ama,s.dos,s.roj]);
  fila(['','TOTAL',T.g,T.t,P(T.g,T.t),'','','','','',T.rob,T.per]);
  fila([]);fila(['PORTEROS']);fila(['Dorsal','Nombre','Paradas','Tiros recibidos','% paradas','Paradas 7m','7m recibidos']);
  for(const [id,g] of Object.entries(T.gk)){const j=jugador(id);fila([j?+j.dorsal||j.dorsal:'',j?j.nombre:'Sin indicar',g.p,g.t,P(g.p,g.t),g.p7,g.t7])}
  fila([]);fila(['RIVAL']);fila(['Dorsal','Nombre','Goles','Tiros','% acierto','Goles 7m','Tiros 7m','Pérdidas','Amarillas','2 minutos','Rojas']);
  for(const [d,r] of Object.entries(rv).sort((a,b)=>(+a[0]||999)-(+b[0]||999))){const n=ambito==='uno'&&m?(m.rjug||[]).find(x=>x.d===d)?.n:'';fila([d==='?'?'Sin dorsal':+d||d,n||'',r.g,r.t,P(r.g,r.t),r.g7,r.t7,r.per,r.ama,r.dos,r.roj])}
  fila([]);fila(['ZONAS DE TIRO','Nuestros goles','Nuestros tiros','% nuestro','Goles rival','Tiros rival','% rival']);
  for(const [k,t] of CZ){const a=T.cz[k]||{g:0,t:0},b=T.rcz[k]||{g:0,t:0};fila([t,a.g,a.t,P(a.g,a.t),b.g,b.t,P(b.g,b.t)])}
  return '﻿'+R.join('\n');
}
function csv(lista){
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const rows=[['equipo','partido','fecha','parte','minuto','lado','dorsal','jugador','accion','zona_campo','zona_porteria','portero']];
  for(const p of lista)for(const e of eventos(p.id)){const j=e.j==='R'?null:jugador(e.j);
    rows.push([equipo().nombre,p.rival,p.fecha,e.p,mmss(e.t),e.j==='R'?'Rival':'Nosotros',j?j.dorsal:(e.rd||''),j?j.nombre:((p.rjug||[]).find(r=>r.d===e.rd)?.n||''),ALL[e.a]?.t||e.a,CZN[e.cz]||'',e.gz!=null?GZ[e.gz]:'',e.gk?nomJ(e.gk):''])}
  return '﻿'+rows.map(r=>r.map(q).join(';')).join('\n');
}
$('res').addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.vt){vidIr(+b.dataset.vt-5);return}
  const m=resM();const lista=listaRes();
  if(b.id==='csv'||b.id==='csvst'){const data=b.id==='csv'?csv(lista):csvStats(lista);const name=(ambito==='uno'&&m?EQ[S.eq]+'_'+m.rival.replace(/[^\wÀ-ÿ]+/g,'_')+'_'+m.fecha:'temporada_'+EQ[S.eq])+(b.id==='csv'?'_jugadas':'_estadisticas')+'.csv';
    try{const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
    catch(e){try{await navigator.clipboard.writeText(data);toast('No se pudo descargar: copiado al portapapeles')}catch(_){toast('No se pudo descargar en este navegador')}}}
  if(b.id==='cp'){const {pj,T}=stats(lista.flatMap(p=>eventos(p.id)));try{await navigator.clipboard.writeText(texto(lista,pj,T));toast('Resumen copiado')}catch(e){toast('No se pudo copiar')}}
});

$('res').addEventListener('change',ev=>{if(ev.target.id!=='rsel')return;const v=ev.target.value;
  if(v==='todos')ambito='todos';else{ambito='uno';(S.resSel??={})[S.eq]=v;guardar()}render()});
// ---------- matches ----------
let borrarId=null;
function renderPar(){
  const ps=partidosEq().sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));const n=equipo().nombre;
  let h=`<h2>Partidos · ${EQ[S.eq]}</h2><div class="card"><h3 style="margin-top:0">Nuevo partido</h3><form id="fnew" class="f2">
  <label>Rival<input id="nr" required placeholder="Nombre del rival" autocomplete="off"></label>
  <label>Fecha<input id="nf" type="date" value="${hoy()}"></label>
  <label>Jugamos<select id="nc"><option value="1">En casa</option><option value="0">Fuera</option></select></label>
  <button class="ora" style="align-self:end">Empezar partido</button></form></div><div class="mlist">`;
  h+=ps.map(p=>{const [a,b]=marcador(eventos(p.id));const ab=S.actual[S.eq]===p.id;return `<button data-open="${esc(p.id)}" class="${ab?'on':''}"><span><b class="tm">${crestRival(p)}${esc(p.casa?n+' – '+p.rival:p.rival+' – '+n)}</b><br><span class="note">${esc(p.fecha)}${ab?' · abierto':''}</span></span><span class="r">${p.casa?a+'-'+b:b+'-'+a}</span></button>`}).join('')||'<p class="hint">Aún no hay partidos de este equipo.</p>';
  h+='</div>';
  {const t=torneoEq();if(t){const ya=new Set(ps.map(p=>p.of).filter(Boolean));const prox=t.partidos.filter(p=>(esAmics(p.l.n)||esAmics(p.v.n))&&!ya.has(p.id)).sort((a,b)=>a.j-b.j);
    h+=`<h3>Calendario oficial</h3><p class="note">Toca un partido para prepararlo con su rival, plantilla y dorsales.</p><div class="cal">${prox.map(p=>{const casa=esAmics(p.l.n);const r=casa?p.v:p.l;
      return `<button data-of="${p.id}"><span class="d">J${p.j}<br>${esc(fechaTxt(p.fecha))}</span><span><b class="tm">${crest(escudoUrl(r.e),26)}${casa?'vs ':'en '}${esc(r.n.trim())}</b><br><span class="note">${casa?'En casa':'Fuera'}</span></span><span class="r">${p.gl!=null?(casa?p.gl+'-'+p.gv:p.gv+'-'+p.gl):''}</span></button>`}).join('')}</div>`}
   else h+=`<p class="note" style="margin-top:14px">El calendario oficial aparecerá aquí cuando importes los datos de la federación (pestaña Liga).</p>`}
  if(ps.length)h+=`<h3>Borrar un partido</h3><div class="row"><select id="bsel" style="flex:1">${ps.map(p=>`<option value="${esc(p.id)}" ${p.id===borrarId?'selected':''}>${esc(p.rival)} · ${esc(p.fecha)}</option>`).join('')}</select><button id="bdel">${borrarId?'Pulsa otra vez para confirmar':'Borrar'}</button></div>`;
  $('par').innerHTML=h;
  $('fnew').onsubmit=ev=>{ev.preventDefault();const rival=$('nr').value.trim();if(!rival)return;
    const m={id:uid(),eq:S.eq,rival,fecha:$('nf').value||hoy(),casa:$('nc').value==='1',reloj:{acc:0,ini:null},parte:1,gk:porteros()[0]?.id||null,rjug:[],conv:[],u:0};
    S.partidos[m.id]=m;S.actual[S.eq]=m.id;tocaP(m);ver('partido');if(equipo().jug.length)pedirConv();else toast('Partido creado. Toca el reloj para empezar.')};
}
$('par').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.of){prepararOficial(b.dataset.of);return}
  if(b.dataset.open){S.actual[S.eq]=b.dataset.open;guardar();ver('partido');return}
  if(b.id==='bdel'){const id=$('bsel').value;
    if(borrarId!==id){borrarId=id;renderPar();return}
    const m=S.partidos[id];m.borrado=true;tocaP(m);borrarId=null;renderPar();toast('Partido borrado')}
});

// ---------- team ----------
function renderEq(){
  const eq=equipo(),js=eq.jug.slice().sort((x,y)=>(+x.dorsal||0)-(+y.dorsal||0));
  $('eq').innerHTML=`<h2>Plantilla · ${EQ[S.eq]}</h2><label class="lbl" style="display:block">Nombre que sale en el marcador<input id="en" value="${esc(eq.nombre)}"></label>
  <h3>Jugadores (${js.length})</h3><p class="note">Marca "Portero" en los porteros: así salen en las paradas.</p>
  ${js.map(j=>`<div class="prow" data-id="${esc(j.id)}"><input aria-label="Dorsal" inputmode="numeric" data-f="dorsal" value="${esc(j.dorsal)}"><input aria-label="Nombre" data-f="nombre" value="${esc(j.nombre)}"><label><input type="checkbox" data-f="portero" ${j.portero?'checked':''}>Portero</label><button data-rm aria-label="Quitar">✕</button></div>`).join('')}
  <form id="fadd" class="prow" style="margin-top:14px"><input id="ad" placeholder="Dorsal" inputmode="numeric" required><input id="an" placeholder="Nombre" required><label><input type="checkbox" id="ag">Portero</label><button class="pri">Añadir</button></form><h3>Sesión</h3><p class="note">Has entrado como ${esc(sesion?.user?.email||'')}</p><button id="salir">Cerrar sesión</button><p class="note">Versión 14</p><button id="recargar">Actualizar datos del servidor</button><p class="note" id="diag"></p>`;
  $('salir').onclick=salir;
  $('recargar').onclick=async()=>{$('diag').textContent='Cargando…';let ok=false;
    if(!sb){$('diag').textContent='No se ha cargado la conexión (supabase.js).';return}
    if(!sesion){$('diag').textContent='No hay sesión: cierra sesión y vuelve a entrar.';return}
    try{ok=await Promise.race([descargar(),new Promise(r=>setTimeout(()=>{ultimoError='el servidor no responde (15 s)';r(false)},15000))])}catch(e){ultimoError=String(e&&e.message||e)}
    render();
    $('diag').textContent=ok?'Datos actualizados. Senior: '+(S.equipos.senior?.jug||[]).length+' jugadores, Juvenil: '+(S.equipos.juvenil?.jug||[]).length+' jugadores.':'No se pudo cargar: '+ultimoError+' · Estado: '+$('st').textContent};
  $('en').onchange=e=>{eq.nombre=e.target.value.trim()||'Amics La Canonja '+EQ[S.eq];tocaE();renderLive()};
  $('fadd').onsubmit=e=>{e.preventDefault();eq.jug.push({id:uid(),dorsal:$('ad').value.trim(),nombre:$('an').value.trim(),portero:$('ag').checked});tocaE();renderEq();$('ad').focus()};
}
$('eq').addEventListener('change',e=>{const r=e.target.closest('.prow[data-id]');if(!r)return;const j=equipo().jug.find(x=>x.id===r.dataset.id);const f=e.target.dataset.f;if(!j||!f)return;
  j[f]=f==='portero'?e.target.checked:e.target.value.trim();tocaE()});
let quitar=null;
$('eq').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;const id=b.closest('.prow').dataset.id;
  if(quitar!==id){quitar=id;b.textContent='¿Seguro?';return}
  equipo().jug=equipo().jug.filter(j=>j.id!==id);quitar=null;tocaE();renderEq();toast('Jugador quitado')});

// ---------- official league data (federation) ----------
const esAmics=n=>/AMICS/i.test(n||'');
function torneoEq(){const of=S.of||{};return Object.entries(of).filter(([k,v])=>k.startsWith('torneo:')&&v.equipo===S.eq).map(([k,v])=>({id:k.slice(7),...v}))[0]||null}
function clasifEq(t){return t?(S.of||{})['clasif:'+t.id]:null}
const escudoUrl=e=>{e=String(e||'');if(!/^(https?:)?\/\/([\w-]+\.)*isquad\.es\//.test(e))return '';return e.startsWith('//')?'https:'+e:e};
const crest=(u,n=22)=>u?`<img class="cr" src="${esc(u)}" alt="" loading="lazy" width="${n}" height="${n}" onerror="this.remove()">`:'';
function escudosEq(t){const r={};for(const p of t?.partidos||[]){r[p.l.id]=escudoUrl(p.l.e);r[p.v.id]=escudoUrl(p.v.e)}return r}
const crestRival=m=>m&&m.rescudo?crest(m.rescudo,26):'';
const crestNos=n=>`<img class="cr" src="escudo.png" alt="" width="${n||22}" height="${n||22}" style="object-fit:contain">`;
function nombresEq(t){const n={};for(const p of t?.partidos||[]){n[p.l.id]=p.l.n.trim();n[p.v.id]=p.v.n.trim()}return n}
function plantillaRival(m){if(!m||!m.rteam)return [];const p=(S.of||{})['plantilla:'+m.rteam];return (p?.jugadores||[]).filter(j=>!j.baja).map(j=>({n:j.n,goles:j.goles}))}
const fechaTxt=f=>{if(!f)return '';const [d,h]=String(f).split(' ');const [y,mo,da]=d.split('-');const dias=['dom','lun','mar','mié','jue','vie','sáb'];const dt=new Date(+y,+mo-1,+da);return dias[dt.getDay()]+' '+da+'/'+mo+(h&&h!=='00:00:00'?' '+h.slice(0,5):'')};
const BOOKMARK="javascript:(()=>{window.amicsW=window.open('https://marcosfdez77-debug.github.io/amics-la-canonja-stats/importar.html','amicsimp','width=440,height=560');const s=document.createElement('script');s.src='https://marcosfdez77-debug.github.io/amics-la-canonja-stats/importador.js?'+Date.now();document.body.appendChild(s)})()";
const importadorHTML=()=>`<h3>Traer datos de la federación</h3><p class="note">Se hace desde el ordenador, con Chrome. La primera vez: muestra la barra de marcadores (Ctrl+Mayús+B) y arrastra este botón hasta ella.</p><p><a class="chip" style="display:inline-block;background:var(--or);color:#fff;padding:12px 16px;text-decoration:none" href="${esc(BOOKMARK)}" onclick="return false">Importar Amics</a></p><p class="note">Cada vez que quieras actualizar: abre <a href="https://resultadosbalonmano.isquad.es/maqueta/" target="_blank" rel="noopener">la web de resultados</a> y pulsa el marcador "Importar Amics". Se abre una ventanita que guarda todo. Tienes que haber entrado antes en esta app en ese mismo Chrome.</p>`;
let ligaTab='clasif',ligaJ=null;
function renderLiga(){
  const t=torneoEq();
  let h=`<h2>Liga · ${EQ[S.eq]}</h2>`;
  if(!t){$('liga').innerHTML=h+`<p class="hint">Todavía no hay datos de la federación.</p>`+importadorHTML()+`<button id="lsync2">Ya lo he importado: recargar</button>`;return}
  const p0=t.partidos.find(p=>p.competicion);
  h+=`<p class="note">${esc(p0?.competicion||'')} · ${esc(p0?.grupo||'')} · actualizado ${new Date(t.u).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}</p>
  <div class="seg"><button data-lt="clasif" class="${ligaTab==='clasif'?'on':''}">Clasificación</button><button data-lt="cal" class="${ligaTab==='cal'?'on':''}">Nuestros partidos</button><button data-lt="res" class="${ligaTab==='res'?'on':''}">Jornadas</button></div>`;
  const nom=nombresEq(t),esc_=escudosEq(t);
  if(ligaTab==='clasif'){const c=clasifEq(t);const f=(c?.filas||[]).slice().sort((a,b)=>a.posicion-b.posicion);
    h+=f.length?`<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Equipo</th><th>Pts</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>Dif</th></tr></thead><tbody>${f.map(r=>`<tr class="${esAmics(nom[r.id_equipo])?'me':''}"><td><span class="tm">${r.posicion}. ${crest(esc_[r.id_equipo])}${esc(nom[r.id_equipo]||'Equipo '+r.id_equipo)}</span></td><td>${r.puntos}</td><td>${r.jugados}</td><td>${r.ganados}</td><td>${r.empatados}</td><td>${r.perdidos}</td><td>${r.goles_a_favor}</td><td>${r.goles_en_contra}</td><td>${r.diferencia_goles>0?'+':''}${r.diferencia_goles}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Sin clasificación todavía.</p>';}
  if(ligaTab==='cal'){const ps=t.partidos.filter(p=>esAmics(p.l.n)||esAmics(p.v.n)).sort((a,b)=>a.j-b.j);
    h+=`<p class="note" style="margin-top:10px">Toca un partido para prepararlo en la app: se crea con la fecha, el rival y su plantilla.</p><div class="cal">${ps.map(p=>{const casa=esAmics(p.l.n);const riv=(casa?p.v:p.l).n.trim();const ya=S.partidos['of'+p.id];
      return `<button data-of="${p.id}"><span class="d">J${p.j}<br>${esc(fechaTxt(p.fecha))}</span><span><b class="tm">${crest(escudoUrl((casa?p.v:p.l).e),26)}${casa?'vs ':'en '}${esc(riv)}</b><br><span class="note">${casa?'En casa':'Fuera'}${ya&&!ya.borrado?' · preparado en la app':''}</span></span><span class="r">${p.gl!=null?(casa?p.gl+'-'+p.gv:p.gv+'-'+p.gl):''}</span></button>`}).join('')}</div>`;}
  if(ligaTab==='res'){const js=[...new Set(t.partidos.map(p=>p.j))].sort((a,b)=>a-b);const j=ligaJ??Math.max(1,(t.actual||1));
    h+=`<label class="lbl" style="display:block;margin-top:10px">Jornada<select id="ljor">${js.map(x=>`<option value="${x}" ${x===j?'selected':''}>Jornada ${x}</option>`).join('')}</select></label>`+
      t.partidos.filter(p=>p.j===j).map(p=>`<div class="jor"><span class="l ${esAmics(p.l.n)?'me':''}">${esc(p.l.n.trim())} ${crest(escudoUrl(p.l.e))}</span><span class="r">${p.gl!=null?p.gl+' - '+p.gv:'<span class="note">'+esc(fechaTxt(p.fecha))+'</span>'}</span><span class="${esAmics(p.v.n)?'me':''}">${crest(escudoUrl(p.v.e))} ${esc(p.v.n.trim())}</span></div>`).join('');}
  h+=importadorHTML()+`<button id="lsync2">Recargar datos</button>`;
  $('liga').innerHTML=h;
}
$('liga').addEventListener('change',e=>{if(e.target.id==='ljor'){ligaJ=+e.target.value;renderLiga()}});
$('liga').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.lt){ligaTab=b.dataset.lt;renderLiga();return}
  if(b.id==='lsync2'){await descargar();renderLiga();toast('Datos recargados');return}
  if(b.id==='lsync'){if(!sb||!sesion){toast('Necesitas conexión');return}$('lmsg').textContent='Leyendo la web de la federación… (puede tardar un minuto)';
    try{const {data,error}=await sb.rpc('sync_isquad');if(error)throw error;await descargar();renderLiga();toast(String(data||'Actualizado'))}
    catch(err){$('lmsg').textContent='No se pudo: '+(err.message||err)}return}
  if(b.dataset.of){prepararOficial(b.dataset.of)}
});
function prepararOficial(pid){{const t=torneoEq();const p=t&&t.partidos.find(x=>String(x.id)===String(pid));if(!p)return;const id='of'+p.id;const casa=esAmics(p.l.n);let m=S.partidos[id];
    if(!m||m.borrado){m={id,eq:S.eq,rival:(casa?p.v:p.l).n.trim(),fecha:String(p.fecha||'').slice(0,10)||hoy(),hora:String(p.fecha||'').slice(11,16),casa,reloj:{acc:0,ini:null},parte:1,gk:null,rjug:[],conv:[],of:p.id,rteam:(casa?p.v:p.l).id,rescudo:escudoUrl((casa?p.v:p.l).e),u:0};S.partidos[id]=m;m.gk=porteros()[0]?.id||null;m.rjug=dorsalesRival(m).map(j=>({d:j.d,n:j.n}))}
    else{m.rteam=(casa?p.v:p.l).id;m.rescudo=escudoUrl((casa?p.v:p.l).e);m.fecha=String(p.fecha||'').slice(0,10)||m.fecha}
    S.actual[S.eq]=id;tocaP(m);ver('partido');if(!(m.conv||[]).length&&equipo().jug.length)pedirConv()}
}

// ---------- match video ----------
const vidLocal={};let V={key:null,yt:null,el:null,ready:false};let ytCarga=null;
const ytId=u=>{const r=String(u||'').match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/);return r?r[1]:(/^[\w-]{11}$/.test(u)?u:null)};
function vidM(){if(vista==='partido')return cur();if(vista==='resumen'&&ambito==='uno')return resM();return null}
function cargarYT(){return ytCarga??=new Promise(res=>{window.onYouTubeIframeAPIReady=()=>res();const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)})}
function vidTiempo(){try{if(V.yt&&V.ready)return V.yt.getCurrentTime();if(V.el)return V.el.currentTime}catch(e){}return null}
function vidIr(t){t=Math.max(0,t);try{if(V.yt&&V.ready){V.yt.seekTo(t,true);V.yt.playVideo()}else if(V.el){V.el.currentTime=t;V.el.play()}}catch(e){}scrollTo(0,0)}
function vidPausa(){try{V.yt?.pauseVideo?.();V.el?.pause()}catch(e){}}
function vidRender(){
  const m=vidM();const box=$('vidbox');const hay=m&&(m.video?.yt||vidLocal[m.id]||m.video?.local);
  if(!hay){if(!box.hidden)vidPausa();box.hidden=true;return}
  box.hidden=false;
  const key=m.id+'|'+(vidLocal[m.id]||m.video?.yt||'');
  if(V.key!==key){V.key=key;V.ready=false;V.yt=null;V.el=null;const w=$('vidwrap');w.innerHTML='';
    if(vidLocal[m.id]){const v=document.createElement('video');v.controls=true;v.playsInline=true;v.src=vidLocal[m.id];w.appendChild(v);V.el=v}
    else if(m.video?.yt){const d=document.createElement('div');d.id='ytp';w.appendChild(d);const k=key;
      cargarYT().then(()=>{if(V.key!==k)return;V.yt=new YT.Player('ytp',{videoId:m.video.yt,playerVars:{playsinline:1,rel:0},events:{onReady:()=>{V.ready=true}}})})}
    else w.innerHTML=`<div style="display:flex;align-items:center;justify-content:center;color:#fff;padding:20px;text-align:center">El vídeo de este partido está en otro dispositivo. Elige el archivo para verlo aquí.</div>`;
  }
  const v=m.video||{};let c='';
  if(vista==='partido'){c+=`<button data-vs="1" class="${v.i1!=null?'ok':''}">${v.i1!=null?'1ª parte empieza en '+mmss(v.i1):'Marcar inicio 1ª parte'}</button><button data-vs="2" class="${v.i2!=null?'ok':''}">${v.i2!=null?'2ª parte empieza en '+mmss(v.i2):'Marcar inicio 2ª parte'}</button>`}
  if(!vidLocal[m.id]&&m.video?.local)c+=`<label class="chip" style="background:#ffffff22;color:#fff;padding:8px 10px">Elegir archivo<input type="file" accept="video/*" data-vf hidden></label>`;
  c+=`<button data-vq>Quitar vídeo</button>`;
  $('vctl').innerHTML=c;
}
$('vctl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const m=vidM();if(!m)return;
  if(b.dataset.vs){const t=vidTiempo();if(t==null){toast('Dale al play al vídeo primero');return}m.video=m.video||{};m.video['i'+b.dataset.vs]=Math.round(t);tocaP(m);vidRender();toast('Guardado: la '+b.dataset.vs+'ª parte empieza en el minuto '+mmss(t)+' del vídeo');return}
  if('vq' in b.dataset){if(V.quitar!==m.id){V.quitar=m.id;b.textContent='¿Seguro? Pulsa otra vez';return}delete vidLocal[m.id];m.video=null;V.quitar=null;tocaP(m);V.key=null;vidRender();renderLive()}});
$('vctl').addEventListener('change',e=>{if(!('vf' in e.target.dataset))return;const f=e.target.files[0];const m=vidM();if(!f||!m)return;vidLocal[m.id]=URL.createObjectURL(f);V.key=null;vidRender()});
function pedirVideo(){
  const m=cur();if(!m)return;
  $('sh').innerHTML=`<h2>Vídeo del partido</h2><p class="note">Con el vídeo puesto, lo que apuntes queda enlazado al momento exacto. Después, desde Informes, saltas a cada jugada.</p>
  <form id="fyt" class="f2"><label>Enlace de YouTube<input id="yturl" inputmode="url" placeholder="https://youtu.be/…" autocomplete="off"></label><button class="ora" style="align-self:end">Usar este vídeo</button></form>
  <p class="note" style="margin-top:14px">O un archivo de vídeo de este móvil u ordenador (solo se verá en este dispositivo):</p>
  <label class="chip" style="display:inline-block;background:var(--blue);color:#fff;padding:12px 16px;cursor:pointer">Elegir archivo<input type="file" accept="video/*" id="vfile" hidden></label>
  <button class="skip" data-x>Cancelar</button>`;
  abrir();
  $('sh').onclick=ev=>{if(ev.target.closest('[data-x]'))cerrar()};
  $('fyt').onsubmit=ev=>{ev.preventDefault();const id=ytId($('yturl').value.trim());if(!id){toast('Ese enlace de YouTube no es válido');return}
    m.video={yt:id,i1:m.video?.i1??null,i2:m.video?.i2??null};tocaP(m);cerrar();V.key=null;render();toast('Vídeo puesto. Dale al play y marca el inicio de la 1ª parte.')};
  $('vfile').onchange=ev=>{const f=ev.target.files[0];if(!f)return;vidLocal[m.id]=URL.createObjectURL(f);m.video={local:f.name,i1:m.video?.i1??null,i2:m.video?.i2??null};tocaP(m);cerrar();V.key=null;render();toast('Vídeo puesto. Dale al play y marca el inicio de la 1ª parte.')};
}
// when a video is active, the match clock follows the video
function tiempoVideo(m){if(!m||!m.video||vista!=='partido'||!V.key||!V.key.startsWith(m.id+'|'))return null;const vt=vidTiempo();if(vt==null)return null;const v=m.video;
  if(v.i2!=null&&vt>=v.i2)return {t:1800+vt-v.i2,p:2,vt};if(v.i1!=null)return {t:Math.max(0,vt-v.i1),p:1,vt};return {t:null,p:null,vt}}

// ---------- nav ----------
let vista='partido';
function ver(v){vista=v;$('mini').hidden=true;document.querySelectorAll('.v').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));render();scrollTo(0,0)}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>ver(b.dataset.v));
$('teamseg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.eq=b.dataset.eq;sel={j:null,rd:null};guardar();render()});
function render(){escucharEv();renderLive();tick();if(vista==='resumen')renderRes();if(vista==='partidos')renderPar();if(vista==='equipo')renderEq();if(vista==='liga')renderLiga();vidRender()}
let tt;function toast(t){const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2200)}
render();
entrar();
if('serviceWorker' in navigator){let rec=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rec)return;rec=true;location.reload()});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
}
