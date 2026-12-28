{
const KEY='amics-canonja.app.v1';
const CZ=[['ei','Extremo izq.'],['pi','Pivote'],['ed','Extremo der.'],['li','Lateral izq.'],['ce','Central'],['ld','Lateral der.'],['7m','7 metros'],['le','Lejano'],['ca','Contraataque']];
const CZN=Object.fromEntries(CZ);
const GZ=['Arriba izq.','Arriba centro','Arriba der.','Medio izq.','Medio centro','Medio der.','Abajo izq.','Abajo centro','Abajo der.'];
const A={gol:{t:'Gol',c:'g',tiro:1,gz:1,rgk:1},par:{t:'Tiro parado',c:'b',tiro:1,gz:1,rgk:1},fue:{t:'Fuera / poste',c:'',tiro:1},
 rob:{t:'Robo',c:''},per:{t:'Pérdida',c:''},reb:{t:'Rebote',c:'r'},
 ama:{t:'Amarilla',c:'y'},dos:{t:'2 minutos',c:'x'},roj:{t:'Roja',c:'x'},
 p7m:{t:'Provoca 7 m',c:'p'},p2m:{t:"Provoca 2'",c:'p'},pfa:{t:'Provoca falta en ataque',c:'p'},d1g:{t:'1x1 ganado',c:'d'},d1p:{t:'1x1 perdido',c:'d n'}};
const R={rgol:{t:'Gol rival',c:'x',tiro:1,gz:1,gk:1},rpar:{t:'Parada nuestra',c:'g',tiro:1,gz:1,gk:1},rfue:{t:'Fuera / poste',c:'',tiro:1},
 rper:{t:'Pérdida rival',c:''},rreb:{t:'Rebote rival',c:'r'},rpfa:{t:'Provoca falta en ataque',c:'p'},rd1g:{t:'1x1 ganado',c:'d'},rd1p:{t:'1x1 perdido',c:'d n'},rpas:{t:'Pasivo provocado (brazo)',c:'p'},rama:{t:'Amarilla rival',c:'y'},rdos:{t:'2 min rival',c:'y'},rroj:{t:'Roja rival',c:'x'}};
// asi: old loose assist button (kept so old matches still read); tm/rtm: time-outs
const ALL={...A,...R,asi:{t:'Asistencia',c:''},tm:{t:'Tiempo muerto',tm:1},rtm:{t:'Tiempo muerto rival',tm:1}};
const SANC=new Set(['dos','rdos','roj','rroj']);
const durP=m=>(+((S.equipos[m?.eq||S.eq]||{}).dur)||30)*60;
const EQ={juvenil:'Juvenil',senior:'Senior',cadete:'Cadete',infantil:'Infantil'};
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
for(const k in EQ)S.equipos[k]??={nombre:'Amics La Canonja '+EQ[k],jug:[],u:0,...(k==='infantil'?{dur:25}:{})};
if(S.equipos.cadete.dur===25&&!S.equipos.cadete.u)delete S.equipos.cadete.dur; // v42 put 25 by mistake: cadete plays 2x30
const equipo=()=>S.equipos[S.eq];
const cur=()=>{const m=S.partidos[S.actual[S.eq]];return m&&!m.borrado&&m.eq===S.eq?m:null};
const partidosEq=()=>Object.values(S.partidos).filter(p=>p.eq===S.eq&&!p.borrado);
const jugador=id=>equipo().jug.find(j=>j.id===id)||Object.values(S.equipos).flatMap(e=>e.jug).find(j=>j.id===id);
const nomJ=(id,rd)=>{if(id==='T')return equipo().nombre;if(id==='R')return rd?'Rival #'+rd:'Rival';const j=jugador(id);return j?'#'+j.dorsal+' '+j.nombre:'(borrado)'};
const porteros=()=>{const m=cur();const c=m&&m.conv&&m.conv.length?new Set(m.conv):null;return equipo().jug.filter(j=>j.portero&&(!c||c.has(j.id)))};
const corto=n=>{const w=String(n||'').trim().split(/\s+/);return w.length>=3?w[0]+' '+w[w.length-2][0]+'.':n};
const mio=mid=>{const o=S.ev[mid]??={};return o[S.dev]??={ev:[],del:[],u:0}};
function eventos(mid){const o=S.ev[mid]||{};const del=new Set(Object.values(o).flatMap(d=>d.del||[]));const fx=S.partidos[mid]?.gkFix||{},rfx=S.partidos[mid]?.rgkFix||{};
  return Object.values(o).flatMap(d=>d.ev||[]).filter(e=>!del.has(e.id)).map(e=>fx[e.id]?{...e,gk:fx[e.id]}:e).map(e=>rfx[e.id]?{...e,rgk:rfx[e.id]}:e).sort((a,b)=>a.t-b.t||(a.c||0)-(b.c||0))}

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
    listo=true;pedirPlantillas();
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
    <div class="acts" style="margin-top:12px;grid-template-columns:repeat(2,minmax(0,1fr))"><button class="ac x" data-cero>Poner a 00:00</button><button class="ac" data-p2>Inicio 2ª parte (${mmss(durP(m))})</button></div>
    <button class="ac" data-gcomo style="width:100%;margin-top:12px">Guardar como… (copia del partido)</button>
    <button class="ac x" data-reset style="width:100%;margin-top:8px">Reiniciar este partido desde cero</button>
    <p class="note">${m.reloj.ini?'El reloj está en marcha: sigue contando desde la hora que pongas.':'El reloj está parado.'} El marcador de goles no cambia: para quitar un gol, usa "Deshacer" o la ✕ de la acción.</p>
    <button class="skip" data-x>Cerrar</button>`;
    $('fpon').onsubmit=ev=>{ev.preventDefault();const v=$('pon').value.trim();const r=v.match(/^(\d{1,3})(?:[:.,'´ ](\d{1,2}))?$/);if(!r){toast('Escribe la hora como 25:30');return}ponerReloj(m,(+r[1])*60+(+(r[2]||0)));pint();toast('Reloj en '+mmss(tiempoReloj(m)))}};
  pint();abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if(b.dataset.d){ponerReloj(m,tiempoReloj(m)+(+b.dataset.d));$('ajv').textContent=mmss(tiempoReloj(m));return}
    if('cero' in b.dataset){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='¿Seguro? Pulsa otra vez';return}m.parte=1;ponerReloj(m,0);render();pint();toast('Reloj a 00:00');return}
    if('gcomo' in b.dataset){pedirGuardarComo(m);return}
    if('reset' in b.dataset){
      if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Se borrarán TODAS las acciones de este partido (de todos los móviles). ¿Seguro?';return}
      if(b.dataset.ok==='1'){b.dataset.ok=2;b.textContent='Pulsa una última vez para borrarlo todo';return}
      reiniciarPartido(m);cerrar();toast('Partido reiniciado: marcador 0-0 y reloj a 00:00');return}
    if('p2' in b.dataset){m.parte=2;ponerReloj(m,durP(m));render();pint();toast('2ª parte: reloj en '+mmss(durP(m)));return}};
};
// saves a named copy of a match with all its actions; the copy stays in Partidos and Informes
function pedirGuardarComo(m){
  const def=m.rival+' · '+(m.fecha||hoy())+' · copia '+new Date().toTimeString().slice(0,5);
  $('sh').innerHTML=`<h2>Guardar como</h2><p class="note">Guarda una copia de este partido, con todas sus acciones, con el nombre que quieras. La copia sale en Partidos y en Informes, y no cambia aunque sigas apuntando o reinicies este partido.</p>
  <form id="fgc" class="f2"><label>Nombre de la copia<input id="gcn" value="${esc(def)}" autocomplete="off"></label><button class="ora" style="align-self:end">Guardar</button></form><button class="skip" data-x>Cancelar</button>`;
  abrir();
  $('sh').onclick=ev=>{if(ev.target.closest('[data-x]'))cerrar()};
  $('fgc').onsubmit=ev=>{ev.preventDefault();const nom=$('gcn').value.trim();if(!nom)return;
    const c=clone(m);c.id=uid();c.rival=nom;c.reloj={acc:Math.floor(tiempoReloj(m)),ini:null};c.copiaDe=m.id;c.of=null;c.u=0;
    S.partidos[c.id]=c;tocaP(c);
    const evs=clone(eventos(m.id));const my=mio(c.id);my.ev=evs;my.del=[];tocaV(c.id);
    cerrar();toast('Guardado como «'+nom+'» ('+evs.length+' acciones)')};
}
// empties a match: every action from every phone is hidden, clock, half and attacks back to the start
function reiniciarPartido(m){const my=mio(m.id);const ids=eventos(m.id).map(e=>e.id);
  my.ev=[];my.del=[...new Set([...(my.del||[]),...ids])];tocaV(m.id);
  m.reloj={acc:0,ini:null};m.parte=1;m.pos=[];tocaP(m);sel={j:null,rd:null};render()}
$('half').onclick=()=>{const m=cur();if(!m)return;m.parte=m.parte===1?2:1;
  if(m.parte===2&&tiempo(m)<durP(m)&&!m.reloj.ini)m.reloj.acc=durP(m);
  tocaP(m);render();toast(m.parte===2?'Segunda parte (reloj a '+mmss(durP(m))+' si iba por debajo)':'Primera parte')};
const avisados=new Set();
// every 2' / red, in order; a player's 3rd 2' becomes a disqualification. Each one leaves the team a player short for 2 minutes.
function sanciones(evs){const n={},out=[];
  for(const e of evs){if(!SANC.has(e.a))continue;const riv=e.j==='R',k=riv?'R'+(e.rd||'?'):e.j;
    if(e.a==='dos'||e.a==='rdos')n[k]=(n[k]||0)+1;
    out.push({e,k,riv,desc:e.a==='roj'||e.a==='rroj'||(n[k]>=3&&(!riv||!!e.rd)),num:n[k]||0})}
  return out}
function estadoJug(evs){const r={};for(const s of sanciones(evs)){const o=r[s.k]??={dos:0,desc:false};o.dos=s.num;if(s.desc)o.desc=true}return r}
let finAvisado=null;const tmCerr=new Set(),tmFin=new Set();
// ---------- possession: number of attacks and time attacking / defending ----------
const POS_A=new Set(['rob','rgol','rpar','rfue','rper','pfa']); // after these we attack
const POS_R=new Set(['gol','par','fue','per','rpfa']); // after these the rival attacks
function posLista(m,evs){const ids=new Set(evs.map(e=>e.id));return (m.pos||[]).filter(p=>!p.e||ids.has(p.e)).sort((a,b)=>a.t-b.t||(a.c||0)-(b.c||0))}
function posActual(m,evs){const l=posLista(m,evs);return l.length?l[l.length-1]:null}
const finPartido=(m,evs)=>Math.max(m===cur()?tiempo(m):tiempoReloj(m),...evs.map(e=>e.t),...(m.pos||[]).map(p=>p.t),0);
function posStats(m,evs,tEnd){const l=posLista(m,evs);const r={A:{n:0,s:0,g:0,t0:null},R:{n:0,s:0,g:0,t0:null}};let prev=null;
  if(tEnd==null)tEnd=finPartido(m,evs);
  for(let i=0;i<l.length;i++){const p=l[i],fin=i+1<l.length?l[i+1].t:tEnd;if(p.l!==prev){r[p.l].n++;prev=p.l;r[p.l].t0=p.t}r[p.l].s+=Math.max(0,fin-p.t)}
  for(const e of evs){if(e.a==='gol')r.A.g++;if(e.a==='rgol')r.R.g++}
  return r}
function cambiarPos(m,l,t,eid){const a=posActual(m,eventos(m.id));if(a&&a.l===l)return false;(m.pos??=[]).push({t:Math.floor(t),l,c:Date.now(),e:eid||null});tocaP(m);return true}
function pintarPos(m,t){const el=$('posrow');if(!m){el.hidden=true;return}el.hidden=false;
  const evs=eventos(m.id),a=posActual(m,evs),r=posStats(m,evs,t);
  const bA=$('posA'),bR=$('posR');bA.classList.toggle('on',a?.l==='A');bR.classList.toggle('on',a?.l==='R');
  const dur=x=>a&&a.l===x?' '+mmss(t-r[x].t0):'';
  bA.querySelector('b').textContent='Atacamos'+dur('A');bR.querySelector('b').textContent='Defendemos'+dur('R');
  bA.querySelector('small').textContent=r.A.n+' ataques · '+mmss(r.A.s);bR.querySelector('small').textContent=r.R.n+' ataques rival · '+mmss(r.R.s)}
$('posrow').addEventListener('click',ev=>{const b=ev.target.closest('[data-pos]');const m=cur();if(!b||!m)return;
  if(cambiarPos(m,b.dataset.pos,tiempo(m))){tick();toast(b.dataset.pos==='A'?'Empieza nuestro ataque':'Empieza el ataque rival')}});
function tick(){
  const m=cur();
  // end of each half: the clock stops by itself (only with the clock, not while following a video)
  if(m&&m.reloj.ini&&!tiempoVideo(m)){const d=durP(m),lim=m.parte===2?2*d:d,t0=tiempoReloj(m);
    if(t0>=lim&&t0<lim+5){m.reloj.acc=lim;m.reloj.ini=null;
      if(m.parte!==2){m.parte=2;tocaP(m);render();alarma('Final de la 1ª parte','El reloj se ha parado. Tócalo para empezar la 2ª parte. Toca para cerrar.')}
      else{tocaP(m);render();alarma('Final del partido','El reloj se ha parado. Toca para cerrar.')}}}
  const t=tiempo(m);$('clk').textContent=mmss(t);$('clk').classList.toggle('run',!!m?.reloj.ini);
  if(!m){$('excl').innerHTML='';$('tmbox').hidden=true;pintarPos(null);return}
  const evs=eventos(m.id);
  const ch=[];let fa=0,fb=0;
  for(const s of sanciones(evs)){const e=s.e;
    const rest=e.t+120-t,nl=s.riv?nomJ('R',e.rd):nomJ(e.j),n=esc(s.riv?(e.rd?'#'+e.rd:'Rival'):nomJ(e.j).replace(/^(#\S+ \S+).*/,'$1'));
    if(rest>0&&rest<=120){if(s.riv)fb++;else fa++;
      ch.push(`<span class="chip big ${s.riv?'r':''}">${n}${s.desc?' <s>DESC</s>':''} <b>${mmss(rest)}</b></span>`)}
    else if(rest<=0&&rest>-15){ch.push(`<span class="chip big done">${s.desc?'Ya puede entrar otro':n+' puede entrar'}</span>`);
      if(!avisados.has(e.id)){avisados.add(e.id);if(rest>-3){toast((s.desc?'Se acaban los 2 min de '+nl+': ya puede entrar otro jugador':nl+' ya puede volver a pista'));vibrar([300,120,300]);pitar(1,660)}}}
  }
  $('excl').innerHTML=(fa||fb?`<div class="enp">En pista: nosotros <b>${7-fa}</b> · rival <b>${7-fb}</b></div>`:'')+ch.join('');
  // time-out: 1 minute countdown for the last one called from any phone
  const tm=[...evs].reverse().find(e=>ALL[e.a]?.tm);const tb=$('tmbox');
  if(tm&&!tmCerr.has(tm.id)){const r=60-(Date.now()-(tm.c||0))/1000;
    if(r>0){tb.hidden=false;tb.querySelector('b').textContent=(tm.a==='rtm'?'Tiempo muerto rival':'Tiempo muerto nuestro')+' · '+mmss(r)}
    else{tb.hidden=true;if(r>-5&&!tmFin.has(tm.id)){tmFin.add(tm.id);alarma('Fin del tiempo muerto','Toca para cerrar.')}}}
  else tb.hidden=true;
  parciales(m,t);
  pintarPos(m,t);
  porteria(m);
}
$('tmbox').addEventListener('click',()=>{const m=cur();if(!m)return;const tm=[...eventos(m.id)].reverse().find(e=>ALL[e.a]?.tm);if(tm)tmCerr.add(tm.id);$('tmbox').hidden=true});
const vibrar=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function pitar(n=3,f=880){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const c=audioCtx;
    for(let i=0;i<n;i++){const d=i*.35,o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.25,c.currentTime+d);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+d+.3);o.connect(g).connect(c.destination);o.start(c.currentTime+d);o.stop(c.currentTime+d+.3)}}catch(e){}}
// time-outs: 3 per match and 2 per half for each team; stops the clock
function tiempoMuerto(riv,tv){const m=cur();if(!m)return;const a=riv?'rtm':'tm';
  const ya=eventos(m.id).filter(e=>e.a===a),p=tv&&tv.p?tv.p:m.parte;
  if(ya.length>=3){toast((riv?'El rival':'Ya')+' ha gastado los 3 tiempos muertos');return}
  if(ya.filter(e=>(e.p||1)===p).length>=2){toast('Máximo 2 tiempos muertos por parte');return}
  const t=Math.floor(tiempo(m));if(m.reloj.ini){m.reloj.acc=tiempoReloj(m);m.reloj.ini=null;tocaP(m)}
  anotar({id:uid(),t,c:Date.now(),p,vt:tv?Math.round(tv.vt):null,j:riv?'R':'T',rd:null,a,cz:null,gz:null,gk:null})}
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
function alarma(t,sub){
  const a=$('alerta');a.querySelector('b').textContent=t;a.querySelector('span').textContent=sub||'Valorad pedir tiempo muerto. Toca para cerrar.';a.hidden=false;clearTimeout(a._t);a._t=setTimeout(()=>{a.hidden=true},12000);
  vibrar([500,200,500,200,500]);pitar(3);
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
// matches prepared from a hand-typed calendar move to the official one when it appears; an empty rival list fills itself from the federation squad
function ponerAlDia(m){if(!m||m.borrado)return;let c=false;
  if(String(m.of||'').startsWith('m-')){const t=torneosEq(m.eq).find(x=>!x.manual);const p=t&&(t.partidos||[]).find(p=>String(p.fecha||'').slice(0,10)===m.fecha&&(esAmics(p.l?.n)||esAmics(p.v?.n)));
    if(p){const casa=esAmics(p.l.n),r=casa?p.v:p.l;m.of=p.id;m.rteam=r.id;m.rival=String(r.n).trim();m.rescudo=escudoUrl(r.e);m.casa=casa;m.hora=String(p.fecha||'').slice(11,16);c=true}}
  else if(m.of&&String(m.rteam||'').startsWith('m-')){const t=torneosEq(m.eq).find(x=>(x.partidos||[]).some(p=>String(p.id)===String(m.of)));const p=t&&t.partidos.find(p=>String(p.id)===String(m.of));
    if(p){const r=esAmics(p.l.n)?p.v:p.l;if(!String(r.id).startsWith('m-')){m.rteam=r.id;m.rescudo=escudoUrl(r.e);c=true}}}
  if(!(m.rjug||[]).length&&m.rteam){const mem=S.equipos['rival-'+m.rteam];const l=mem&&mem.conv&&mem.conv.length?clone(mem.conv):dorsalesRival(m).map(j=>({d:j.d,n:j.n}));if(l.length){m.rjug=l;c=true}}
  if(c)tocaP(m)}
function renderLive(){ponerAlDia(cur());
  document.querySelectorAll('#teamseg button').forEach(b=>b.classList.toggle('on',b.dataset.eq===S.eq));
  const m=cur(),eq=equipo();const evs=m?eventos(m.id):[];
  const [a,b]=marcador(evs);
  const L=m&&!m.casa;
  const nosH=crestNos(26)+'<span>'+esc(eq.nombre)+'</span>',rivH=(m?crestRival(m):'')+'<span>'+esc(m?m.rival:'Rival')+'</span>';
  $('nA').innerHTML=L?rivH:nosH;$('nB').innerHTML=L?nosH:rivH;
  $('gA').textContent=L?b:a;$('gB').textContent=L?a:b;
  $('half').textContent=(m?.parte||1)+'ª parte';
  const modo=`<div class="seg modo" id="modo"><button data-modo="manual" class="${S.modo!=='voz'?'on':''}">Manual</button><button data-modo="voz" class="${S.modo==='voz'?'on':''}">Por voz</button></div>`;
  // fixed goalkeeper selector: every save and goal conceded goes to the one marked
  {const gks=m?porteros():[];if(m&&gks.length&&!gks.some(g=>g.id===m.gk)){m.gk=gks[0].id;tocaP(m)}$('gkbar').hidden=!gks.length;$('gkbar').innerHTML=gks.length?`<span>Portero en pista</span>${gks.map(g=>`<button data-gk="${esc(g.id)}" class="${m.gk===g.id?'on':''}"><b>${esc(g.dorsal)}</b> ${esc(corto(g.nombre))}</button>`).join('')}<button data-gkfix>Corregir</button>`:''}
  {const el=$('rgkbar');if(!m){el.hidden=true;el.innerHTML=''}else{const rg=rPorteros(m);if(rg.length&&!rg.some(r=>r.d===m.rgk)){m.rgk=rg[0].d;tocaP(m)}if(!rg.length&&m.rgk){m.rgk=null;tocaP(m)}
    el.hidden=false;el.innerHTML=`<span>Portero rival</span>${rg.map(r=>`<button data-rgk="${esc(r.d)}" class="${m.rgk===r.d?'on':''}"><b>${esc(r.d)}</b> ${esc(r.n?corto(r.n):'')}</button>`).join('')}<button data-rgkset>${rg.length?'Cambiar':'Elegir porteros rivales'}</button>${rg.length?'<button data-rgkfix>Corregir</button>':''}`}}
  if(m){const tmb=riv=>{const a=riv?'rtm':'tm',n=evs.filter(e=>e.a===a).length;return `<button data-tm="${riv?1:0}" ${n>=3?'disabled':''}>TM ${riv?'rival':'nuestro'} <small>${n}/3</small></button>`};
    $('tmrow').innerHTML=L?tmb(1)+tmb(0):tmb(0)+tmb(1)}else $('tmrow').innerHTML='';
  if(!m){$('live').innerHTML=modo+`<p class="hint">No hay ningún partido abierto del ${EQ[S.eq]}.</p><button class="ora" id="goNew">Crear partido</button>`;$('goNew').onclick=()=>ver('partidos');return}
  if(S.modo==='voz'){$('live').innerHTML=modo+vozHTML(m)+logHTML(m,evs);return}
  const gks=porteros();
  const ej=estadoJug(evs);
  let h=modo+`<div class="lbl">1. Toca quién hace la acción · ${esc(eq.nombre)}</div><div class="grid">`;
  const conv=m.conv&&m.conv.length?new Set(m.conv):null;
  h+=eq.jug.filter(j=>!conv||conv.has(j.id)).sort((x,y)=>(+x.dorsal||0)-(+y.dorsal||0)).map(j=>`<button class="pl ${j.portero?'gk':''} ${sel.j===j.id?'on':''} ${ej[j.id]?.desc?'desc':''}" data-j="${esc(j.id)}"><b>${esc(j.dorsal)}</b><small>${esc(corto(j.nombre))}</small>${exB(ej[j.id])}</button>`).join('');
  if(eq.jug.length)h+=`<button class="pl n" data-conv><b>${conv?conv.size:'✓'}</b><small>Convocados</small></button>`;
  if(!eq.jug.length)h+=`<button class="pl" data-go="equipo"><b>+</b><small>Añadir</small></button>`;
  h+=`</div><div class="lbl">Rival · ${esc(m.rival)}</div><div class="grid">`;
  h+=(m.rjug||[]).slice().sort((x,y)=>(+x.d||0)-(+y.d||0)).map(r=>`<button class="pl riv ${sel.j==='R'&&sel.rd===r.d?'on':''} ${ej['R'+r.d]?.desc?'desc':''}" data-r="${esc(r.d)}"><b>${esc(r.d)}</b><small>${esc(r.n?corto(r.n):'Rival')}</small>${exB(ej['R'+r.d])}</button>`).join('');
  h+=`<button class="pl riv ${sel.j==='R'&&!sel.rd?'on':''}" data-r=""><b>R</b><small>Sin dorsal</small></button><button class="pl riv n" data-addr><b>+</b><small>Dorsal</small></button><button class="pl riv n" data-rconv><b>${(m.rjug||[]).length||'✓'}</b><small>Convocados</small></button></div>`;
  if(sel.j){
    const set=sel.j==='R'?R:A;
    h+=`<div class="lbl">2. ¿Qué ha hecho ${esc(nomJ(sel.j,sel.rd))}?</div>`;
    h+=`<div class="acts">${Object.entries(set).map(([k,v])=>`<button class="ac ${v.c}" data-a="${k}">${v.t}</button>`).join('')}</div>`;
    // 7 m throw in one tap: scored, saved or missed
    h+=`<div class="lbl">Lanzamiento de 7 m</div><div class="acts">${(sel.j==='R'?[['rgol','Gol de 7 m','x'],['rpar','7 m parado','g'],['rfue','7 m fuera','']]:[['gol','Gol de 7 m','g'],['par','7 m parado','b'],['fue','7 m fuera','']]).map(([k,t,c])=>`<button class="ac ${c} s7" data-a="${k}" data-z7>${t}</button>`).join('')}</div>`;
  }else h+=`<p class="hint"><button data-vid style="float:right;margin-left:8px">${m.video?'Vídeo puesto':'Añadir vídeo'}</button>Los tiros del rival se apuntan tocando su dorsal (o R). Así salen también las paradas de nuestro portero.</p>`;
  $('live').innerHTML=h+logHTML(m,evs);
}
const exB=o=>o?(o.desc?'<i class="ex d">DESC</i>':o.dos?`<i class="ex">2'×${o.dos}</i>`:''):'';
// extra details of an action: assist, who drew the 7 m / the exclusion, disqualification
function extra(e,evs){let t='';
  if(e.man)t+=' · añadida después';
  if((e.a==='rpar'||e.a==='rgol')&&e.gk)t+=' · portero '+nomJ(e.gk);
  if((e.a==='par'||e.a==='gol')&&e.rgk)t+=' · portero rival #'+e.rgk;
  if((e.a==='reb'||e.a==='rreb')&&e.ro!=null)t+=e.ro?' · ofensivo':' · defensivo';
  if(e.as)t+=' · asist. '+nomJ(e.as);
  if(e.p7)t+=' · 7m provocado por '+nomJ(e.p7);
  if(e.pr)t+=" · provocada por "+nomJ(e.pr);
  if(SANC.has(e.a)&&evs){const s=sanciones(evs).find(x=>x.e.id===e.id);if(s&&s.desc&&(e.a==='dos'||e.a==='rdos'))t+=' · 3ª: DESCALIFICADO'}
  return t}
function logHTML(m,evs){
  const mios=new Set(mio(m.id).ev.map(e=>e.id));
  let h=`<div class="row" style="justify-content:space-between;margin-top:18px"><div class="lbl" style="margin:0">Últimas acciones</div><button id="undo" ${mio(m.id).ev.some(e=>!new Set(mio(m.id).del).has(e.id))?'':'disabled'}>Deshacer mi última</button></div><ul class="log">`;
  h+=evs.slice(-8).reverse().map(e=>`<li><span class="m">${mmss(e.t)}</span><span class="tx">${esc(nomJ(e.j,e.rd))} · ${esc(ALL[e.a]?.t||e.a)}${e.cz?' · '+esc(CZN[e.cz]||''):''}${e.gz!=null?' · '+esc(GZ[e.gz]||''):''}${esc(extra(e,evs))}${mios.has(e.id)?'':' <span class="note">(otro móvil)</span>'}</span><button data-del="${esc(e.id)}" aria-label="Borrar">✕</button></li>`).join('')||'<li class="hint">Aún no hay acciones.</li>';
  return h+'</ul><p class="note">Si apuntáis varios a la vez, repartíos el trabajo (por ejemplo, uno nuestro equipo y otro el rival) para no apuntar la misma acción dos veces.</p>'}
$('live').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.go){ver(b.dataset.go);return}
  if(b.dataset.modo){S.modo=b.dataset.modo;guardar();renderLive();return}
  const m=cur();if(!m)return;
  if(vozClick(b,m))return;
  if(b.dataset.j){sel=sel.j===b.dataset.j?{j:null,rd:null}:{j:b.dataset.j,rd:null};renderLive();return}
  if('r' in b.dataset){const rd=b.dataset.r||null;sel=sel.j==='R'&&sel.rd===rd?{j:null,rd:null}:{j:'R',rd};renderLive();return}
  if('addr' in b.dataset){pedirDorsal();return}
  if('rconv' in b.dataset){pedirConvRival(m);return}
  if('conv' in b.dataset){pedirConv();return}
  if('vid' in b.dataset){pedirVideo();return}
  if(b.dataset.gk){m.gk=b.dataset.gk;tocaP(m);renderLive();return}
  if(b.dataset.a){const a=b.dataset.a,def=ALL[a];
    const tv=tiempoVideo(m);
    const e={id:uid(),t:Math.floor(tiempo(m)),c:Date.now(),p:tv&&tv.p?tv.p:m.parte,vt:tv?Math.round(tv.vt):null,j:sel.j,rd:sel.j==='R'?sel.rd:null,a,cz:null,gz:null,gk:def.gk?(m.gk||porteros()[0]?.id||null):null};
    if('z7' in b.dataset){e.cz='7m';def.gz?pedirPorteria(e):despuesTiro(e);return}
    if(def.tiro)pedirZona(e);else if(e.a==='rdos'||e.a==='rroj')pedirQuien(e,'pr');else anotar(e);return}
  if(b.id==='undo'){const my=mio(m.id);const e=my.ev.pop();if(!e)return;tocaV(m.id);render();toast('Borrado: '+nomJ(e.j,e.rd)+' · '+(ALL[e.a]?.t||''));return}
  if(b.dataset.del){const id=b.dataset.del,my=mio(m.id);
    // first tap asks, second tap (within 3 s) deletes
    if(!b.dataset.ok){b.dataset.ok=1;b.textContent='¿Borrar?';b.classList.add('conf');setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent='✕';b.classList.remove('conf')}},3000);return}
    if(my.ev.some(e=>e.id===id))my.ev=my.ev.filter(e=>e.id!==id);else my.del.push(id);tocaV(m.id);render();toast('Acción borrada')}
});
// fix the goalkeeper of shots already noted (works for actions from any phone)
function corregirPorteros(){const m=cur();if(!m)return;const gks=porteros();
  const pint=()=>{const evs=eventos(m.id);let a=0,b=0;const filas=[];
    for(const e of evs){if(e.a==='gol')a++;if(e.a==='rgol')b++;if(ALL[e.a]?.gk)filas.push({e,a,b})}
    const L=!m.casa;
    $('sh').innerHTML=`<h2>Corregir porteros</h2><p class="note">Toca el portero correcto de cada tiro del rival. Para cambiar varios de golpe, usa «hasta aquí».</p>
    <div class="gkfix">${filas.reverse().map(({e,a,b})=>`<div class="gfr"><span class="m">${mmss(e.t)}</span><span>${e.a==='rgol'?'<b>Gol</b>':'Parada'} ${esc(e.rd?'#'+e.rd:'')}<br><span class="note">${L?b+'-'+a:a+'-'+b}</span></span>${gks.map(g=>`<button data-fe="${esc(e.id)}" data-fg="${esc(g.id)}" class="${e.gk===g.id?'on':''}">${esc(g.dorsal)}</button>`).join('')}<button data-hasta="${esc(e.id)}" class="ht">hasta aquí</button></div>`).join('')||'<p class="hint">Aún no hay tiros del rival.</p>'}</div>
    <button class="skip ora" data-x>Hecho</button>`};
  pint();abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();render();return}
    if(b.dataset.fe){(m.gkFix??={})[b.dataset.fe]=b.dataset.fg;tocaP(m);pint();return}
    if(b.dataset.hasta){const evs=eventos(m.id).filter(e=>ALL[e.a]?.gk);const i=evs.findIndex(e=>e.id===b.dataset.hasta);const g=evs[i].gk;
      for(const e of evs.slice(0,i+1))(m.gkFix??={})[e.id]=g;tocaP(m);pint();toast('Todos hasta ese tiro: '+nomJ(g))}};
}
$('gkbar').addEventListener('click',ev=>{if(ev.target.closest('[data-gkfix]')){corregirPorteros();return}const b=ev.target.closest('[data-gk]');const m=cur();if(!b||!m)return;if(m.gk!==b.dataset.gk){m.gk=b.dataset.gk;tocaP(m);renderLive();tick();toast('Portero en pista: '+nomJ(m.gk))}});
// rival goalkeepers: chosen from the rival call-up, remembered for next time
function rPorteros(m){if(!m)return [];if(m.rgks==null){const mem=S.equipos[claveRival(m)]||{};if((mem.gks||[]).length){m.rgks=mem.gks.slice();tocaP(m)}}
  return (m.rgks||[]).map(d=>({d,n:(m.rjug||[]).find(r=>r.d===d)?.n||''}))}
function elegirPorterosRival(m){const k=claveRival(m);const ch=new Set(m.rgks||[]);
  const pint=()=>{const js=(m.rjug||[]).slice().sort((x,y)=>(+x.d||0)-(+y.d||0));
    $('sh').innerHTML=`<h2>Porteros de ${esc(m.rival)}</h2><p class="note">Marca los porteros del rival. Se recuerdan para la próxima vez que juguemos contra ellos.</p>
    <div class="grid">${js.map(r=>`<button class="pl riv ${ch.has(r.d)?'on':''}" data-pr="${esc(r.d)}"><b>${esc(r.d)}</b><small>${esc(r.n?corto(r.n):'')}</small></button>`).join('')}</div>
    ${js.length?'':'<p class="hint">Aún no hay convocatoria del rival. Escribe abajo el dorsal del portero.</p>'}
    <form id="frg" class="row" style="margin-top:10px"><input id="rgd" inputmode="numeric" placeholder="Dorsal del portero" autocomplete="off" style="flex:1"><button>Añadir</button></form>
    <button class="skip ora" data-ok>Guardar</button><button class="skip" data-x>Cancelar</button>`;
    $('frg').onsubmit=ev=>{ev.preventDefault();const d=String(+$('rgd').value.trim()||$('rgd').value.trim());if(!d)return;
      if(!(m.rjug||[]).some(r=>r.d===d)){m.rjug=(m.rjug||[]).concat([{d,n:dorsalesRival(m).find(q=>q.d===d)?.n||''}]);tocaP(m)}ch.add(d);pint()}};
  pint();abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if(b.dataset.pr){ch.has(b.dataset.pr)?ch.delete(b.dataset.pr):ch.add(b.dataset.pr);pint();return}
    if('ok' in b.dataset){m.rgks=[...ch].sort((x,y)=>(+x||0)-(+y||0));if(!m.rgks.includes(m.rgk))m.rgk=m.rgks[0]||null;tocaP(m);
      const r=S.equipos[k]??={nombre:m.rival,jug:[],u:0};r.gks=m.rgks.slice();r.u=Date.now();guardar('e:'+k);cerrar();render();toast(m.rgks.length?'Porteros rivales: '+m.rgks.map(d=>'#'+d).join(', '):'Sin porteros rivales')}};
}
function corregirPorterosRival(){const m=cur();if(!m)return;const gks=rPorteros(m);
  const pint=()=>{const evs=eventos(m.id);let a=0,b=0;const filas=[];
    for(const e of evs){if(e.a==='gol')a++;if(e.a==='rgol')b++;if(ALL[e.a]?.rgk)filas.push({e,a,b})}
    const L=!m.casa;
    $('sh').innerHTML=`<h2>Corregir portero rival</h2><p class="note">Toca el portero rival correcto de cada tiro nuestro. Para cambiar varios de golpe, usa «hasta aquí».</p>
    <div class="gkfix">${filas.reverse().map(({e,a,b})=>`<div class="gfr"><span class="m">${mmss(e.t)}</span><span>${e.a==='gol'?'<b>Gol</b>':'Parada'} ${esc(nomJ(e.j))}<br><span class="note">${L?b+'-'+a:a+'-'+b}</span></span>${gks.map(g=>`<button data-fe="${esc(e.id)}" data-fg="${esc(g.d)}" class="${e.rgk===g.d?'on':''}">${esc(g.d)}</button>`).join('')}<button data-hasta="${esc(e.id)}" class="ht">hasta aquí</button></div>`).join('')||'<p class="hint">Aún no hay tiros nuestros a portería.</p>'}</div>
    <button class="skip ora" data-x>Hecho</button>`};
  pint();abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();render();return}
    if(b.dataset.fe){(m.rgkFix??={})[b.dataset.fe]=b.dataset.fg;tocaP(m);pint();return}
    if(b.dataset.hasta){const evs=eventos(m.id).filter(e=>ALL[e.a]?.rgk);const i=evs.findIndex(e=>e.id===b.dataset.hasta);const g=evs[i].rgk;if(!g)return;
      for(const e of evs.slice(0,i+1))(m.rgkFix??={})[e.id]=g;tocaP(m);pint();toast('Todos hasta ese tiro: portero rival #'+g)}};
}
$('rgkbar').addEventListener('click',ev=>{const m=cur();if(!m)return;
  if(ev.target.closest('[data-rgkfix]')){corregirPorterosRival();return}
  if(ev.target.closest('[data-rgkset]')){elegirPorterosRival(m);return}
  const b=ev.target.closest('[data-rgk]');if(b&&m.rgk!==b.dataset.rgk){m.rgk=b.dataset.rgk;tocaP(m);renderLive();tick();toast('Portero rival en pista: #'+m.rgk)}});
$('tmrow').addEventListener('click',ev=>{const b=ev.target.closest('[data-tm]');if(b)tiempoMuerto(b.dataset.tm==='1',tiempoVideo(cur()))});
function anotar(e){const m=cur();
  const antes=estadoJug(eventos(m.id));
  if(ALL[e.a]?.rgk&&e.rgk==null&&m.rgk)e.rgk=m.rgk;
  if(e.a==='reb'||e.a==='rreb'){const yo=e.a==='reb'?'A':'R',otro=yo==='A'?'R':'A',tiros=yo==='A'?['par','fue']:['rpar','rfue'],suyos=yo==='A'?['rpar','rfue']:['par','fue'];
    const evs0=eventos(m.id),lp=posActual(m,evs0),ue=evs0.filter(x=>!SANC.has(x.a)&&!['ama','rama','tm','rtm','p7m','p2m','asi'].includes(x.a)).pop();
    // offensive: right after our own missed shot -> the same attack goes on (the change of attack made by the shot is undone)
    if(ue&&tiros.includes(ue.a)){e.ro=1;if(lp&&lp.l===otro&&lp.e===ue.id){m.pos=(m.pos||[]).filter(p=>p!==lp);tocaP(m)}}
    else if(ue&&suyos.includes(ue.a))e.ro=0;else e.ro=lp?(lp.l===yo?1:0):0}
  mio(m.id).ev.push(e);tocaV(m.id);
  if(POS_A.has(e.a))cambiarPos(m,'A',e.t,e.id);else if(POS_R.has(e.a))cambiarPos(m,'R',e.t,e.id);else if(e.a==='reb')cambiarPos(m,'A',e.t,e.id);else if(e.a==='rreb')cambiarPos(m,'R',e.t,e.id);sel={j:null,rd:null};cerrar();render();
  const k=e.j==='R'?'R'+(e.rd||'?'):e.j;
  if((e.a==='dos'||e.a==='rdos')&&(antes[k]?.dos||0)>=2&&(e.j!=='R'||e.rd)&&!antes[k]?.desc){alarma('Descalificado: '+nomJ(e.j,e.rd),'Es su 3ª exclusión. El equipo juega 2 minutos con uno menos. Toca para cerrar.');return}
  if(e.a==='roj'||e.a==='rroj'){vibrar(300)}
  toast(nomJ(e.j,e.rd)+' · '+ALL[e.a].t+(e.cz?' · '+CZN[e.cz]:'')+extra(e))}
// who: assist after a goal, who drew a 7 m, who drew a rival exclusion
function pedirQuien(e,campo){
  const m=cur(),eq=equipo();const conv=m.conv&&m.conv.length?new Set(m.conv):null;
  const js=eq.jug.filter(j=>(!conv||conv.has(j.id))&&(campo==='p7'||j.id!==e.j)).sort((x,y)=>(+x.dorsal||0)-(+y.dorsal||0));
  const tit=campo==='as'?'¿Quién dio la asistencia?':campo==='p7'?'¿Quién provocó el 7 m?':'¿Quién de los nuestros la provocó?';
  const no=campo==='as'?'Sin asistencia':'No lo sé';
  $('sh').innerHTML=`<h2>${tit}</h2><div class="grid">${js.map(j=>`<button class="pl ${j.portero?'gk':''} ${j.id===e.j?'on':''}" data-q="${esc(j.id)}"><b>${esc(j.dorsal)}</b><small>${esc(corto(j.nombre))}</small></button>`).join('')}</div><button class="skip ora" data-q="">${no}</button><button class="skip" data-x>Cancelar</button>`;
  abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if('q' in b.dataset){if(b.dataset.q)e[campo]=b.dataset.q;anotar(e)}};
}
// after zone and goal: 7 m -> who drew it; other goals -> assist
// rival shot saved: which of our goalkeepers made the save
function pedirPortero(e){const m=cur(),gks=porteros();
  if(gks.length<2){if(gks[0])e.gk=gks[0].id;anotar(e);return}
  $('sh').innerHTML=`<h2>¿Qué portero ha parado?</h2><div class="grid">${gks.map(j=>`<button class="pl gk ${(e.gk||m.gk)===j.id?'on':''}" data-pg="${esc(j.id)}"><b>${esc(j.dorsal)}</b><small>${esc(corto(j.nombre))}</small></button>`).join('')}</div><p class="note">El marcado en naranja es el que está en pista. Si eliges otro, pasa a ser el portero en pista.</p><button class="skip" data-x>Cancelar</button>`;
  abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if('x' in b.dataset){cerrar();return}
    if(b.dataset.pg){e.gk=b.dataset.pg;if(m.gk!==e.gk){m.gk=e.gk;tocaP(m)}anotar(e)}}}
function despuesTiro(e){if(ALL[e.a]?.gk)e.gk=cur().gk||porteros()[0]?.id||null;
  if(e.j!=='R'&&e.cz==='7m')pedirQuien(e,'p7');else if(e.a==='gol')pedirQuien(e,'as');else anotar(e)}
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
const slugR=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const claveRival=m=>m.rteam?'rival-'+m.rteam:'rival-n-'+slugR(m.rival);
// rival call-up: picked from the official squad + dorsales from the actas + the ones typed by hand; the last one is remembered per rival
function pedirConvRival(m){
  const k=claveRival(m),mem=S.equipos[k]||{};
  const lista=new Map();const add=(n,d)=>{const key=n?'n:'+n:'d:'+d;const o=lista.get(key)||{n:n||'',d:''};if(d)o.d=String(d);lista.set(key,o)};
  for(const j of plantillaRival(m))add(j.n,'');for(const j of dorsalesRival(m))add(j.n,j.d);for(const j of mem.jug||[])add(j.n,j.d);for(const r of m.rjug||[])add(r.n,r.d);
  const elegidos=new Set(((m.rjug||[]).length?m.rjug:(mem.conv||[])).map(r=>r.n?'n:'+r.n:'d:'+r.d));
  const filas=[...lista.entries()].sort((a,b)=>(+a[1].d||999)-(+b[1].d||999)||a[1].n.localeCompare(b[1].n));
  const pint=()=>{
    $('sh').innerHTML=`<h2>Convocados · ${esc(m.rival)}</h2><p class="note">Marca los jugadores del rival que juegan hoy y comprueba su dorsal. Se guarda para este partido y se recuerda para la próxima vez que juguemos contra ellos.</p>
    ${mem.conv&&mem.conv.length?`<button class="skip" data-ult>Usar la última convocatoria (${mem.conv.length} jugadores${mem.convF?', '+esc(mem.convF):''})</button>`:''}
    <div class="rconv">${filas.map(([key,j],i)=>`<div class="rcf"><input type="checkbox" data-i="${i}" aria-label="Convocado" ${elegidos.has(key)?'checked':''}><input class="rcd" data-d="${i}" inputmode="numeric" placeholder="Nº" aria-label="Dorsal" value="${esc(j.d)}"><span data-t="${i}">${esc(j.n||'Sin nombre')}</span></div>`).join('')||'<p class="hint">Aún no hay jugadores de este rival. Añádelos abajo.</p>'}</div>
    <form id="frc" class="f2" style="margin-top:10px"><label>Dorsal<input id="rcd" inputmode="numeric" autocomplete="off"></label><label>Nombre (opcional)<input id="rcn" autocomplete="off"></label><button style="align-self:end">Añadir</button></form>
    <p style="font-weight:700;margin:10px 0 0" id="rcnum"></p>
    <button class="skip ora" data-ok>Guardar convocatoria</button><button class="skip" data-x>Cancelar</button>`;
    const cuenta=()=>{$('rcnum').textContent=$('sh').querySelectorAll('[data-i]:checked').length+' convocados'};cuenta();
    $('sh').onchange=ev=>{const d=ev.target.dataset.d;if(d!=null){filas[d][1].d=ev.target.value.trim();if(filas[d][1].d)$('sh').querySelector(`[data-i="${d}"]`).checked=true}cuenta()};
    $('frc').onsubmit=ev=>{ev.preventDefault();const d=$('rcd').value.trim(),n=$('rcn').value.trim();if(!d)return;guardaMarcas();const key=n?'n:'+n:'d:'+d;filas.push([key,{n,d}]);elegidos.add(key);pint()};
  };
  const guardaMarcas=()=>{elegidos.clear();$('sh').querySelectorAll('[data-i]').forEach(c=>{if(c.checked)elegidos.add(filas[c.dataset.i][0])})};
  pint();abrir();
  $('sh').onclick=ev=>{const t=ev.target.closest('[data-t]');if(t){const c=$('sh').querySelector(`[data-i="${t.dataset.t}"]`);c.checked=!c.checked;$('rcnum').textContent=$('sh').querySelectorAll('[data-i]:checked').length+' convocados';return}
    const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if('ult' in b.dataset){elegidos.clear();for(const r of mem.conv){const key=r.n?'n:'+r.n:'d:'+r.d;if(!filas.some(f=>f[0]===key))filas.push([key,{n:r.n||'',d:r.d||''}]);else if(r.d){const f=filas.find(f=>f[0]===key);if(!f[1].d)f[1].d=r.d}elegidos.add(key)}pint();return}
    if('ok' in b.dataset){guardaMarcas();const sel=filas.filter(f=>elegidos.has(f[0])).map(f=>({d:String(f[1].d||'').trim(),n:f[1].n}));
      const sin=sel.filter(r=>!r.d);if(sin.length){toast('Falta el dorsal de '+sin.map(r=>r.n).join(', '));return}
      const vistos=new Set();m.rjug=sel.filter(r=>!vistos.has(r.d)&&vistos.add(r.d));tocaP(m);
      const r=S.equipos[k]??={nombre:m.rival,jug:[],u:0};r.conv=m.rjug.map(x=>({d:x.d,n:x.n}));r.convF=(m.fecha||hoy()).split('-').reverse().slice(0,2).join('/');
      for(const x of m.rjug)if(x.n){r.jug=(r.jug||[]).filter(j=>j.n!==x.n&&j.d!==x.d);r.jug.push({n:x.n,d:x.d})}
      r.u=Date.now();guardar('e:'+k);cerrar();render();toast(m.rjug.length+' convocados del rival guardados')}};
}
function recordarDorsal(m,d,n){if(!n)return;const k=claveRival(m);const r=S.equipos[k]??={nombre:m.rival,jug:[],u:0};
  r.jug=(r.jug||[]).filter(j=>j.n!==n&&j.d!==d);r.jug.push({n,d});r.u=Date.now();guardar('e:'+k)}
const dorsalesRival=m=>{if(!m||!m.rteam)return [];const of=[...((S.of||{})['plantilla:'+m.rteam]?.jugadores||[]).filter(j=>!j.baja&&j.dorsal!=null&&j.dorsal!=='').map(j=>({n:j.n,d:String(j.dorsal)})),...((S.of||{})['dorsales:'+m.rteam]?.jug||[]).map(j=>({n:j.n,d:String(j.d)}))].filter((x,i,a)=>a.findIndex(y=>y.d===x.d)===i);const man=S.equipos['rival-'+m.rteam]?.jug||[];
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
    if('cz' in b.dataset){e.cz=b.dataset.cz||null;def.gz?pedirPorteria(e):despuesTiro(e)}};
}
function pedirPorteria(e){
  $('sh').innerHTML=`<h2>¿Por dónde iba a portería?</h2><div class="goal"><div class="gz">${GZ.map((t,i)=>`<button data-gz="${i}">${t}</button>`).join('')}</div></div><button class="skip" data-gz="">Saltar</button><button class="skip" data-x>Cancelar</button>`;abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();return}
    if('gz' in b.dataset){e.gz=b.dataset.gz===''?null:+b.dataset.gz;despuesTiro(e)}};
}
function abrir(){$('sheet').classList.add('open')}
function cerrar(){$('sheet').classList.remove('open')}
$('sheet').addEventListener('click',ev=>{if(ev.target.id==='sheet')cerrar()});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')cerrar()});

// ---------- voice entry ----------
const NUMW={cero:0,uno:1,u:1,dos:2,dues:2,tres:3,cuatro:4,quatre:4,cinco:5,cinc:5,seis:6,sis:6,siete:7,set:7,ocho:8,vuit:8,nueve:9,nou:9,diez:10,deu:10,
 once:11,onze:11,doce:12,dotze:12,trece:13,tretze:13,catorce:14,catorze:14,quince:15,quinze:15,dieciseis:16,setze:16,diecisiete:17,disset:17,dieciocho:18,divuit:18,diecinueve:19,dinou:19,
 veinte:20,vint:20,veintiuno:21,veintiun:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,
 treinta:30,trenta:30,cuarenta:40,quaranta:40,cincuenta:50,cinquanta:50,sesenta:60,seixanta:60,setenta:70,setanta:70,ochenta:80,vuitanta:80,noventa:90,noranta:90};
const ACC=[ // [regex, ours, rival]
 [/\b(pasivo|passiu|pasiu)\b/,'rpas','rpas'],
 [/\bD1\b(?=.*\b(ganado|ganada|gana|ganat|guanya|guanyat|guanyada)\b)/,'d1g','rd1g'],[/\bD1\b(?=.*\b(perdido|perdida|pierde|perd|perdut|perduda|pierdo)\b)/,'d1p','rd1p'],
 [/\bEXCL\b/,'dos','rdos'],[/\b(roja|vermella|directa)\b/,'roj','rroj'],[/\b(amarilla|groga|tarjeta|targeta)\b/,'ama','rama'],
 [/\b(gol|gool|golazo|mete|marca|anota|transforma)\b/,'gol','rgol'],[/\b(paradas?|parado|parat|aturada|atura)\b/,'par','rpar'],[/\b(fuera|fora|poste|pal|palo|larguero|travesano|falla|fallado|fallo|falla el|erra|falla)\b/,'fue','rfue'],
 [/\b(perdida|perdidas|perdua|perdue)\b/,'per','rper'],[/\b(robo|roba|robatori|recuperacion|recupera|recuperada|recuperacio)\b/,'rob',null],[/\b(rebote|rebotes|rebot|rechace|rechazo|rebota)\b/,'reb','rreb']];
const ZV=[[/\b(extremo|extrem|ala) (izquierdo|izquierda|esquerre|esquerra)\b/,'ei'],[/\b(extremo|extrem|ala) (derecho|derecha|dret|dreta)\b/,'ed'],
 [/\blateral (izquierdo|izquierda|esquerre|esquerra)\b/,'li'],[/\blateral (derecho|derecha|dret|dreta)\b/,'ld'],[/\b(central|centrals)\b/,'ce'],
 [/\b(pivote|pivot)\b/,'pi'],[/\bZ7M\b/,'7m'],[/\b(lejano|lejos|llunya|lluny|exterior|9 metros|nueve metros)\b/,'le'],[/\b(contraataque|contraatac|contra|contrataque|contragol)\b/,'ca']];
function normVoz(t){
  let s=' '+String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñç ]+/g,' ').replace(/\s+/g,' ')+' ';
  s=s.replace(/ (dos|2|dues) (minutos|minuts|min)\b/g,' EXCL ').replace(/ (exclusion|exclusio|excluido|exclos)\b/g,' EXCL ')
   .replace(/ (7|siete|set) (metros|metres|m)\b/g,' Z7M ').replace(/ (penalti|penalty|penal)\b/g,' Z7M ')
   .replace(/ (tiempo muerto|temps mort|time out|timeout)\b/g,' TM ')
   .replace(/ (1x1|1 x 1|(1|uno|un|u) (contra|x|por|per|vs|a) (1|uno|un|u)|duelo|duel)\b/g,' D1 ');
  // compound numbers: "treinta y uno", "vint i u"
  let w=s.trim().split(' '),o=[];
  for(let i=0;i<w.length;i++){const a=NUMW[w[i]];
    if(a!=null&&a>=20&&a%10===0&&(w[i+1]==='y'||w[i+1]==='i')&&NUMW[w[i+2]]!=null&&NUMW[w[i+2]]<10){o.push(String(a+NUMW[w[i+2]]));i+=2;continue}
    if(a!=null&&a>=30&&a%10===0&&NUMW[w[i+1]]!=null&&NUMW[w[i+1]]>0&&NUMW[w[i+1]]<10){o.push(String(a+NUMW[w[i+1]]));i+=1;continue}
    if(/^(vint|veinti)/.test(w[i])&&a==null){const r=w[i].replace(/^(vint|veinti)/,'');if(NUMW[r]!=null&&NUMW[r]<10){o.push(String(20+NUMW[r]));continue}}
    o.push(a!=null?String(a):w[i])}
  return ' '+o.join(' ')+' ';
}
// returns {ok:true,e:{...},riv,nuevoRival} or {ok:false,err}
function entenderVoz(texto,m){
  let s=normVoz(texto);const r={};
  if(/ TM /.test(s))return {ok:true,tm:/ (rival|contrario|ellos) /.test(s)};
  // possession: who attacks now
  if(/^ (atacamos|ataque nuestro|ataque nuestra|nuestro ataque|ataquem|ataquen nosaltres|atac nostre|ataca amics) $/.test(s))return {ok:true,pos:'A'};
  if(/^ (defendemos|ataque rival|ataca el rival|ataca rival|ataque del rival|defensa|defensamos|defensem|ataca el contrari|atac rival) $/.test(s))return {ok:true,pos:'R'};
  const take=(re)=>{const x=s.match(re);if(!x)return null;s=s.replace(x[0],' ');return x};
  // modifiers with their numbers
  let forzado=null;
  {const pv='(provoca|provocado|provocada|provocat|provoco|forza|forzado|saca|treu)';
   const fa=new RegExp(' '+pv+' (una |la |falta en )?(falta (en |de |d )?(ataque|atac)|falta atacante|carga|cargada|passos de cara|ataque) ');
   if(fa.test(s)){forzado='pfa';s=s.replace(fa,' ')}
   else if(new RegExp(' '+pv+' (un |el |una |la )?Z7M ').test(s)){forzado='p7m';s=s.replace(new RegExp(' '+pv+' (un |el |una |la )?Z7M '),' ')}
   else if(new RegExp(' '+pv+' (un |el |una |la |los )?EXCL ').test(s)){forzado='p2m';s=s.replace(new RegExp(' '+pv+' (un |el |una |la |los )?EXCL '),' ')}}
  let x=take(/ (asistencia|assistencia|asiste|asistida|pase) (del |de |el |de la |pel |per |por )?(\d+) /);if(x)r.as=x[3];
  x=take(/ (provoca|provocado|provocada|provocat|provocada por|provocado por|lo provoca|la provoca|forzado por) (por |el |del |de |pel |per |per el )?(\d+) /);if(x)r.prov=x[3];
  x=take(/ (paradas?|aturada|atura) (del |de |el |de nuestro |del portero )(\d+) /);if(x){r.gk=x[3];r.parGk=1;s=' parada '+s}
  x=take(/ (portero|porter) (\d+) /);if(x)r.gk=x[2];
  const riv=r.parGk||/ (pasivo|passiu|pasiu) /.test(s)||/ (rival|contrario|contrari|ellos) /.test(s);s=s.replace(/ (rival|contrario|contrari|ellos) /g,' ');
  // goal zone
  const V={arriba:0,alto:0,alta:0,dalt:0,escuadra:0,medio:1,media:1,mig:1,mitja:1,abajo:2,bajo:2,baja:2,baix:2,raso:2},H={izquierda:0,izquierdo:0,esquerra:0,esquerre:0,centro:1,centre:1,medio:1,mig:1,derecha:2,derecho:2,dreta:2,dret:2};
  x=s.match(/ (arriba|alto|alta|dalt|escuadra|medio|media|mig|mitja|abajo|bajo|baja|baix|raso) (a la |al )?(izquierda|izquierdo|esquerra|esquerre|centro|centre|medio|mig|derecha|derecho|dreta|dret) /);
  if(x){r.gz=V[x[1]]*3+H[x[3]];s=s.replace(x[0],' ')}
  for(const [re,z] of ZV)if(re.test(s)){r.cz=z;s=s.replace(re,' ');break}
  let a=forzado==='pfa'?(riv?'rpfa':'pfa'):forzado&&!riv?forzado:null;if(!a)for(const [re,o,rv] of ACC)if(re.test(s)){a=riv?rv:o;if(o==='par'&&riv)a='rpar';break}
  if(!a)return {ok:false,err:riv&&/ (robo|roba|recupera)/.test(s)?'Los robos del rival no se apuntan: apunta una pérdida nuestra.':'No he entendido la acción (gol, parada, fuera, pérdida, robo, rebote, amarilla, dos minutos, roja…)'};
  const nums=(s.match(/\b\d+\b/g)||[]);
  const tv=tiempoVideo(m);const def=ALL[a];
  const e={id:uid(),t:Math.floor(tiempo(m)),c:Date.now(),p:tv&&tv.p?tv.p:m.parte,vt:tv?Math.round(tv.vt):null,j:null,rd:null,a,cz:def.tiro?(r.cz||null):null,gz:def.gz&&r.gz!=null?r.gz:null,gk:null};
  const eq=equipo(),conv=m.conv&&m.conv.length?new Set(m.conv):null;
  const nuestro=d=>{const js=eq.jug.filter(j=>String(j.dorsal)===String(+d));return (js.find(j=>!conv||conv.has(j.id))||js[0])?.id||null};
  let nuevoRival=null;
  if(riv){e.j='R';const d=nums[0]?String(+nums[0]):null;e.rd=d;
    if(d&&!(m.rjug||[]).some(q=>q.d===d))nuevoRival={d,n:dorsalesRival(m).find(q=>q.d===d)?.n||''};
    if(def.gk){e.gk=r.gk?nuestro(r.gk):(m.gk||porteros()[0]?.id||null);if(r.gk&&!e.gk)return {ok:false,err:'No encuentro a nuestro portero con el dorsal '+r.gk}}
    if(r.prov&&(a==='rdos'||a==='rroj')){e.pr=nuestro(r.prov);if(!e.pr)return {ok:false,err:'No encuentro nuestro dorsal '+r.prov}}}
  else{const d=nums[0]||r.gk;if(!d)return {ok:false,err:'Di primero el dorsal del jugador (o «rival» y su dorsal)'};
    e.j=nuestro(d);if(!e.j)return {ok:false,err:'No encuentro el dorsal '+d+' en la plantilla'};
    if(r.as&&a==='gol'&&e.cz!=='7m'){e.as=nuestro(r.as);if(!e.as)return {ok:false,err:'No encuentro el dorsal '+r.as+' de la asistencia'}}
    if(r.prov&&e.cz==='7m'&&def.tiro){e.p7=nuestro(r.prov);if(!e.p7)return {ok:false,err:'No encuentro el dorsal '+r.prov+' que provocó el 7 m'}}}
  return {ok:true,e,nuevoRival};
}
function descVoz(r){if(r.pos)return r.pos==='A'?'Empieza nuestro ataque':'Empieza el ataque rival';if(!r.e)return r.tm?'Tiempo muerto rival':'Tiempo muerto nuestro';const e=r.e;
  return nomJ(e.j,e.rd)+(r.nuevoRival?' (nuevo)':'')+' · '+ALL[e.a].t+(e.cz?' · '+CZN[e.cz]:'')+(e.gz!=null?' · '+GZ[e.gz]:'')+(e.gk&&ALL[e.a].gk?' · portero '+nomJ(e.gk):'')+extra(e)}
let vozPend=null,vozMsg='',escuchando=false,recog=null;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const EJV=['7 gol lateral izquierdo arriba derecha','9 gol contraataque asistencia del 5','11 gol 7 metros abajo izquierda provoca el 4','12 pérdida','3 robo','8 dos minutos','rival 10 gol extremo derecho','parada del 1 rival 8 lejano','rival 5 dos minutos provoca el 7','tiempo muerto','tiempo muerto rival','atacamos','defendemos','4 rebote','rival 6 rebote','5 provoca falta en ataque','7 uno contra uno ganado','rival 8 uno contra uno perdido'];
function vozHTML(m){
  let h=`<div class="voz">`;
  h+=SR?`<button class="mic ${escuchando?'on':''}" data-mic>${escuchando?'Escuchando… habla ahora':'🎤 Toca y habla'}</button>`:`<p class="note">Este navegador no deja usar el micrófono desde la app. Usa la casilla de abajo con el micrófono del teclado.</p>`;
  h+=`<form id="fvoz" class="row" style="margin-top:10px"><input id="vtxt" placeholder="O escribe o dicta con el teclado: 7 gol lateral izquierdo" autocomplete="off" style="flex:1"><button class="pri">Entender</button></form>`;
  h+=`<label class="vdir"><input type="checkbox" id="vdir" ${S.vozDirecto?'checked':''}>Apuntar sin confirmar</label>`;
  if(vozMsg)h+=`<p class="verr">${esc(vozMsg)}</p>`;
  if(vozPend)h+=`<div class="vprev"><div class="note">He entendido («${esc(vozPend.txt)}»):</div><b>${esc(descVoz(vozPend))}</b><div class="row" style="margin-top:8px"><button class="ora" data-vok>Apuntar</button><button data-vno>Descartar</button></div></div>`;
  h+=`<details class="qd"><summary>Qué decir</summary><p class="note">Primero el dorsal, luego la acción y, si quieres, la zona y la portería. Para el rival, empieza con «rival». Entiende números en palabra y algunas palabras en catalán.</p><ul>${EJV.map(t=>`<li>«${esc(t)}»</li>`).join('')}</ul>
  <p class="note">Acciones: gol, parada (o tiro parado), fuera, poste, pérdida, robo, rebote, provoca falta en ataque, uno contra uno ganado / perdido, pasivo (del rival), amarilla, dos minutos, roja, tiempo muerto. Ataques: «atacamos» o «defendemos». Zonas: extremo, lateral (izquierdo/derecho), central, pivote, 7 metros, lejano, contraataque. Portería: arriba, medio o abajo + izquierda, centro o derecha.</p></details></div>`;
  return h}
function vozProcesar(txt){const m=cur();if(!m)return;txt=String(txt||'').trim();if(!txt)return;
  const r=entenderVoz(txt,m);vozMsg='';vozPend=null;
  if(!r.ok){vozMsg='«'+txt+'»: '+r.err;renderLive();vibrar(200);return}
  r.txt=txt;if(S.vozDirecto)vozApuntar(r);else{vozPend=r;renderLive()}}
function vozApuntar(r){const m=cur();if(!m)return;vozPend=null;vozMsg='';
  if(r.pos){if(cambiarPos(m,r.pos,tiempo(m)))toast(descVoz(r));tick();renderLive();return}
  if(r.tm!=null&&!r.e){tiempoMuerto(r.tm,tiempoVideo(m));renderLive();return}
  if(r.nuevoRival&&!(m.rjug||[]).some(q=>q.d===r.nuevoRival.d)){m.rjug=(m.rjug||[]).concat([r.nuevoRival]);tocaP(m)}
  anotar(r.e)}
function vozClick(b,m){
  if('mic' in b.dataset){if(escuchando&&recog){try{recog.stop()}catch(e){}return true}
    try{recog=new SR();recog.lang='es-ES';recog.interimResults=false;recog.maxAlternatives=3;recog.continuous=false}catch(e){vozMsg='No se pudo abrir el micrófono. Usa la casilla de texto.';renderLive();return true}
    recog.onresult=ev=>{const alts=[...ev.results[0]].map(a=>a.transcript);const ok=alts.find(t=>entenderVoz(t,m).ok);vozProcesar(ok||alts[0])};
    recog.onerror=ev=>{vozMsg=ev.error==='not-allowed'?'No hay permiso para el micrófono. Usa la casilla de texto con el micro del teclado.':ev.error==='no-speech'?'No te he oído. Vuelve a tocar y habla.':'El micrófono ha fallado ('+ev.error+'). Usa la casilla de texto.'};
    recog.onend=()=>{escuchando=false;renderLive()};
    try{recog.start();escuchando=true;vozMsg='';renderLive()}catch(e){vozMsg='No se pudo abrir el micrófono. Usa la casilla de texto.';renderLive()}
    return true}
  if('vok' in b.dataset){if(vozPend)vozApuntar(vozPend);return true}
  if('vno' in b.dataset){vozPend=null;renderLive();toast('Descartado');return true}
  return false}
$('live').addEventListener('submit',ev=>{if(ev.target.id!=='fvoz')return;ev.preventDefault();const t=$('vtxt').value;$('vtxt').value='';vozProcesar(t)});
$('live').addEventListener('change',ev=>{if(ev.target.id==='vdir'){S.vozDirecto=ev.target.checked;guardar()}});
// ---------- stats ----------
let ambito='uno';
const resM=()=>{const id=(S.resSel||{})[S.eq];const m=id&&S.partidos[id];return m&&!m.borrado&&m.eq===S.eq?m:cur()};
function stats(evs){
  const pj={},rv={};const z=()=>({g:0,t:0});
  const T={g:0,t:0,rg:0,rt:0,per:0,rob:0,rper:0,cz:{},rcz:{},gz:Array.from({length:9},z),gkz:Array.from({length:9},()=>({p:0,t:0})),gk:{},rgk:{},reb:0,rebo:0,rreb:0,rrebo:0};
  for(const e of evs){
    const d=ALL[e.a];if(!d||d.tm)continue;
    const nuevo=()=>({g:0,t:0,g7:0,t7:0,asi:0,p7:0,p2:0,pfa:0,d1g:0,d1p:0,rob:0,reb:0,rebo:0,per:0,ama:0,dos:0,roj:0});
    if(e.as&&e.a==='gol')(pj[e.as]??=nuevo()).asi++;
    if(e.p7)(pj[e.p7]??=nuevo()).p7++;
    if(e.pr&&(e.a==='rdos'||e.a==='rroj'))(pj[e.pr]??=nuevo()).p2++;
    if(e.j!=='R'){const s=pj[e.j]??=nuevo();
      if(e.a==='p7m')s.p7++;if(e.a==='p2m')s.p2++;if(e.a==='reb'){T.reb++;if(e.ro){s.rebo++;T.rebo++}}
      if(d.rgk){const g=T.rgk[e.rgk||'?']??={p:0,t:0,p7:0,t7:0};g.t++;if(e.cz==='7m')g.t7++;if(e.a==='par'){g.p++;if(e.cz==='7m')g.p7++}}
      if(d.tiro){s.t++;T.t++;if(e.cz==='7m')s.t7++;const c=T.cz[e.cz||'?']??=z();c.t++;if(e.gz!=null)T.gz[e.gz].t++;
        if(e.a==='gol'){s.g++;T.g++;c.g++;if(e.cz==='7m')s.g7++;if(e.gz!=null)T.gz[e.gz].g++}}
      else if(e.a in s)s[e.a]++;
      if(e.a==='per')T.per++;if(e.a==='rob')T.rob++;
    }else{
      const r=rv[e.rd||'?']??={g:0,t:0,g7:0,t7:0,per:0,reb:0,rebo:0,pfa:0,d1g:0,d1p:0,ama:0,dos:0,roj:0};
      if(e.a==='rpfa')r.pfa++;if(e.a==='rd1g')r.d1g++;if(e.a==='rd1p')r.d1p++;
      if(e.a==='rreb'){r.reb++;T.rreb++;if(e.ro){r.rebo++;T.rrebo++}}
      if(d.tiro){T.rt++;r.t++;if(e.cz==='7m')r.t7++;const c=T.rcz[e.cz||'?']??=z();c.t++;if(e.a==='rgol'){T.rg++;c.g++;r.g++;if(e.cz==='7m')r.g7++}}
      if(e.a==='rper'){T.rper++;r.per++}if(e.a==='rama')r.ama++;if(e.a==='rdos')r.dos++;if(e.a==='rroj')r.roj++;
      if(d.gk){const g=T.gk[e.gk||'?']??={p:0,t:0,p7:0,t7:0};g.t++;if(e.cz==='7m')g.t7++;
        if(e.a==='rpar'){g.p++;if(e.cz==='7m')g.p7++}
        if(e.gz!=null){T.gkz[e.gz].t++;if(e.a==='rpar')T.gkz[e.gz].p++}}
    }
  }
  return {pj,rv,T};
}
// player rating (Marcos's 2nd scale): 7 m goal +0.25, drawn 7 m +1, drawn offensive foul +0.5, drawn 2' +1, assist +0.25, 1x1 won +0.5 / lost -0.5,
// steal +1, rebound +0.5, turnover -0.5, each 2' -1, direct red -5; shooting: >80% +2, 71-80% +1.5, 51-70% +1, 26-50% +0.5, <=25% 0 (no shots: nothing). Season = sum of each match.
function efiPts(s){if(!s.t)return 0;const p=s.g*100/s.t;return p>80?2:p>70?1.5:p>50?1:p>25?0.5:0}
function valor(s){return Math.round((0.25*s.g7+efiPts(s)+s.p7+0.5*s.pfa+s.p2+0.25*s.asi+0.5*(s.d1g||0)-0.5*(s.d1p||0)+s.rob+0.5*s.reb-0.5*s.per-s.dos-5*s.roj)*100)/100}
function valores(lista){const r={};for(const p of lista){const {pj}=stats(eventos(p.id));for(const [id,s] of Object.entries(pj))r[id]=Math.round(((r[id]||0)+valor(s))*100)/100}return r}
const nfmt=v=>String(Math.round(v*100)/100).replace('.',',');
const vfmt=v=>(v>0?'+':'')+nfmt(v);
// goals in numerical superiority / inferiority: each 2' or red leaves that team one short for 2 minutes (per match, then summed)
function numerico(lista){const r={sup:{f:0,c:0},inf:{f:0,c:0},pas:0};
  for(const p of lista){const act=[];for(const e of eventos(p.id)){
    if(SANC.has(e.a)){act.push({t:e.t,riv:e.j==='R'});continue}
    if(e.a==='rpas'){r.pas++;continue}
    if(e.a!=='gol'&&e.a!=='rgol')continue;
    const n=act.filter(x=>e.t>=x.t&&e.t<x.t+120),a=n.filter(x=>!x.riv).length,b=n.length-a;
    const k=a<b?'sup':a>b?'inf':null;if(k)r[k][e.a==='gol'?'f':'c']++}}
  return r}
function listaRes(){const m=resM();return ambito==='uno'?(m?[m]:[]):partidosEq().filter(p=>!p.copiaDe)} // copies don't count twice in the season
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
  <div class="kpi"><b>${T.per} / ${T.rob}</b><span>Pérdidas / robos</span></div>${T.reb||T.rreb?`<div class="kpi"><b>${T.reb} / ${T.rreb}</b><span>Rebotes nuestros / del rival (ofensivos: ${T.rebo} / ${T.rrebo})</span></div>`:''}</div>`;
  {const P=posTotal(lista);if(P.A.n||P.R.n){const tt=P.A.s+P.R.s;
    h+=`<h3>Ataques y posesión</h3><div class="kpis"><div class="kpi"><b>${P.A.n} / ${P.R.n}</b><span>Ataques nuestros / del rival</span></div>
    <div class="kpi"><b>${mmss(P.A.s)}</b><span>Tiempo atacando (${pct(P.A.s,tt)})</span></div>
    <div class="kpi"><b>${mmss(P.R.s)}</b><span>Tiempo defendiendo (${pct(P.R.s,tt)})</span></div>
    <div class="kpi"><b>${P.A.n?Math.round(P.A.s/P.A.n):0}" / ${P.R.n?Math.round(P.R.s/P.R.n):0}"</b><span>Duración media del ataque: nuestro / rival</span></div>
    <div class="kpi"><b>${pct(P.A.g,P.A.n)}</b><span>Ataques nuestros acabados en gol (${P.A.g}/${P.A.n})</span></div>
    <div class="kpi"><b>${pct(P.R.g,P.R.n)}</b><span>Ataques del rival acabados en gol (${P.R.g}/${P.R.n})</span></div></div>`}}
  {const N=numerico(lista);if(N.sup.f+N.sup.c+N.inf.f+N.inf.c||N.pas){
    h+=`<h3>Superioridad, inferioridad y pasivos</h3><div class="kpis"><div class="kpi"><b>${N.sup.f} – ${N.sup.c}</b><span>Parcial en superioridad (marcados – encajados con un jugador más)</span></div>
    <div class="kpi"><b>${N.inf.f} – ${N.inf.c}</b><span>Parcial en inferioridad (marcados – encajados con un jugador menos)</span></div>
    <div class="kpi"><b>${N.pas}</b><span>Pasivos provocados al rival (brazo levantado)${ambito==='todos'&&lista.length?' · '+nfmt(N.pas/lista.length)+' por partido':''}</span></div></div>`}}
  const tem=ambito==='todos',pjs=tem?jugados(lista):{},vals=valores(lista);
  const filas=Object.entries(pj).sort((a,b)=>(vals[b[0]]||0)-(vals[a[0]]||0)||b[1].g-a[1].g||b[1].t-a[1].t);
  h+=`<h3>Jugadores</h3><div class="scroll"><table><thead><tr><th>Jugador</th><th>Valor.</th>${tem?'<th>PJ</th>':''}<th>Goles</th>${tem?'<th>Goles/PJ</th>':''}<th>Tiros</th><th>%</th><th>7m</th><th>Asist.</th><th>7m prov.</th><th>2' prov.</th><th>F. ataque prov.</th><th>1x1 G/P</th><th>Robos</th><th>Reb. (of.)</th><th>Pérd.</th><th>Am.</th><th>2'</th><th>Roja</th></tr></thead><tbody>`+
    filas.map(([id,s])=>`<tr><td>${esc(nomJ(id))}<div class="bar"><i style="width:${s.t?Math.round(s.g*100/s.t):0}%"></i></div></td><td class="val ${(vals[id]||0)>0?'pos':(vals[id]||0)<0?'neg':''}"><b>${vfmt(vals[id]||0)}</b></td>${tem?`<td>${pjs[id]||0}</td>`:''}<td>${s.g}</td>${tem?`<td>${pjs[id]?(s.g/pjs[id]).toFixed(1).replace('.',','):'–'}</td>`:''}<td>${s.t}</td><td>${pct(s.g,s.t)}</td><td>${s.g7}/${s.t7}</td><td>${s.asi}</td><td>${s.p7}</td><td>${s.p2}</td><td>${s.pfa}</td><td>${s.d1g}/${s.d1p}</td><td>${s.rob}</td><td>${s.reb}${s.rebo?' ('+s.rebo+')':''}</td><td>${s.per}</td><td>${s.ama}</td><td>${s.dos}</td><td>${s.roj}</td></tr>`).join('')+'</tbody></table></div>';
  h+=`<p class="note">Valoración: gol de 7 m +0,25, provoca 7 m +1, provoca falta en ataque +0,5, provoca 2' +1, asistencia +0,25, 1x1 ganado +0,5, 1x1 perdido −0,5, robo +1, rebote +0,5, pérdida −0,5, cada exclusión de 2' −1, roja directa −5; eficiencia de tiro: del 81 al 100% +2, del 71 al 80% +1,5, del 51 al 70% +1, del 26 al 50% +0,5, 25% o menos 0.${tem?' En la temporada es la suma de cada partido.':''}</p>`;
  if(!tem&&m)h+=tramosHTML(m,evs);
  const gk=Object.entries(T.gk);
  if(gk.length)h+=`<h3>Nuestros porteros</h3><div class="scroll"><table><thead><tr><th>Portero</th><th>Paradas</th><th>Tiros</th><th>%</th><th>7m parados</th></tr></thead><tbody>`+
    gk.map(([id,g])=>`<tr><td>${esc(id==='?'?'Sin indicar':nomJ(id))}</td><td>${g.p}</td><td>${g.t}</td><td>${pct(g.p,g.t)}</td><td>${g.p7}/${g.t7}</td></tr>`).join('')+'</tbody></table></div>';
  const rgk=Object.entries(T.rgk).filter(([d])=>d!=='?'||Object.keys(T.rgk).length>1||!tem);
  if(!tem&&rgk.length&&rgk.some(([d])=>d!=='?'))h+=`<h3>Porteros rivales</h3><div class="scroll"><table><thead><tr><th>Portero</th><th>Paradas</th><th>Tiros</th><th>%</th><th>7m parados</th></tr></thead><tbody>`+
    rgk.map(([d,g])=>{const n=(m.rjug||[]).find(r=>r.d===d)?.n;return `<tr><td>${d==='?'?'Sin indicar':'#'+esc(d)+(n?' '+esc(n):'')}</td><td>${g.p}</td><td>${g.t}</td><td>${pct(g.p,g.t)}</td><td>${g.p7}/${g.t7}</td></tr>`}).join('')+'</tbody></table></div>';
  const rf=Object.entries(rv).sort((a,b)=>b[1].g-a[1].g||b[1].t-a[1].t);
  if(rf.length)h+=`<h3>Rival${ambito==='uno'?' · '+esc(m.rival):'es (por dorsal)'}</h3><div class="scroll"><table><thead><tr><th>Jugador</th><th>Goles</th><th>Tiros</th><th>%</th><th>7m</th><th>Pérd.</th><th>Reb. (of.)</th><th>F. ataque prov.</th><th>1x1 G/P</th><th>Am.</th><th>2'</th><th>Roja</th></tr></thead><tbody>`+
    rf.map(([d,s])=>{const n=ambito==='uno'?(m.rjug||[]).find(r=>r.d===d)?.n:'';return `<tr><td>${d==='?'?'Sin dorsal':'#'+esc(d)+(n?' '+esc(n):'')}</td><td>${s.g}</td><td>${s.t}</td><td>${pct(s.g,s.t)}</td><td>${s.g7}/${s.t7}</td><td>${s.per}</td><td>${s.reb}${s.rebo?' ('+s.rebo+')':''}</td><td>${s.pfa}</td><td>${s.d1g}/${s.d1p}</td><td>${s.ama}</td><td>${s.dos}</td><td>${s.roj}</td></tr>`}).join('')+'</tbody></table></div>';
  const mapaC=(o,tit)=>`<div class="hm"><div class="lbl">${tit}</div><div class="court">${courtSVG}<div class="cz">${CZ.map(([k,t])=>{const c=o[k]||{g:0,t:0};return `<button tabindex="-1" style="background:rgba(255,106,19,${c.t?.15+.6*c.g/c.t:0})"><b>${c.g}/${c.t}</b>${t}</button>`}).join('')}</div></div></div>`;
  h+=`<h3>Mapa de tiro (goles / tiros)</h3><div class="maps">${mapaC(T.cz,'Nuestro equipo')}${mapaC(T.rcz,'Rival')}</div>`;
  const mapaG=(arr,tit,f)=>`<div class="hm"><div class="lbl">${tit}</div><div class="goal"><div class="gz">${arr.map(f).join('')}</div></div></div>`;
  const mx=Math.max(1,...T.gz.map(c=>c.g));
  h+=`<h3>Portería</h3><div class="maps">${mapaG(T.gz,'Dónde marcamos (goles / tiros)',c=>`<button tabindex="-1" style="background:rgba(19,160,95,${c.g/mx*.7})"><b>${c.g}/${c.t}</b></button>`)}
  ${mapaG(T.gkz,'Nuestro portero (paradas / tiros)',c=>`<button tabindex="-1" style="background:rgba(${c.t&&c.p/c.t<.3?'215,38,61':'10,79,163'},${c.t?.15+.5*(c.t-c.p)/c.t:0})"><b>${c.p}/${c.t}</b>${c.t?pct(c.p,c.t):''}</button>`)}</div>`;
  if(ambito==='uno'){let a=0,b=0;
    h+=`<h3>Cronología</h3><ul class="log">`+evs.map(e=>{if(e.a==='gol')a++;if(e.a==='rgol')b++;return `<li><span class="m">${mmss(e.t)}</span><span class="tx">${esc(nomJ(e.j,e.rd))} · ${esc(ALL[e.a]?.t||'')}${e.cz?' · '+esc(CZN[e.cz]):''}${esc(extra(e,evs))}</span><span class="s">${a}-${b}</span>${e.vt!=null&&m.video?`<button data-vt="${e.vt}" aria-label="Ver en el vídeo">▶</button>`:''}</li>`}).join('')+'</ul>';}
  h+=`<h3>Compartir</h3><div class="row">${ambito==='uno'?'<button class="ora" id="pdfjug">Informe para jugadores (PDF)</button><button id="addact">Añadir acciones a este partido</button>':''}<button class="ora" id="pdfrep">PDF del informe (enviar o guardar)</button><button class="pri" id="csvst">Excel de estadísticas</button><button id="csv">Excel jugada a jugada</button><button id="cp">Copiar resumen</button><a class="chip" style="background:#25d366;color:#fff;padding:12px 16px;text-decoration:none" href="https://wa.me/?text=${encodeURIComponent(texto(lista,pj,T))}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>`;
  $('res').innerHTML=h;
}
// matches played: called up, or with any action of the player
function jugados(lista){const r={};for(const p of lista){const ids=new Set(p.conv||[]);for(const e of eventos(p.id))for(const k of [e.j,e.as,e.p7,e.pr])if(k&&k!=='R'&&k!=='T')ids.add(k);for(const id of ids)r[id]=(r[id]||0)+1}return r}
// goals by half and by 10-minute stretches
function tramosHTML(m,evs){
  const d=durP(m),n=Math.ceil(2*d/600),T=Array.from({length:n},()=>[0,0]),P=[[0,0],[0,0]];
  for(const e of evs){if(e.a!=='gol'&&e.a!=='rgol')continue;const i=e.a==='gol'?0:1;
    const half=(e.p||(e.t>=d?2:1))===2?1:0;P[half][i]++;
    let k=Math.floor(e.t/600);if(half===0&&e.t>=d)k=Math.floor((d-1)/600);if(half===1&&e.t<d)k=Math.floor(d/600);T[Math.max(0,Math.min(n-1,k))][i]++}
  const c=(a,b)=>`<td class="${a>b?'pos':a<b?'neg':''}">${a>b?'+':''}${a-b}</td>`;
  const lim=k=>Math.min(2*d,(k+1)*600)/60;
  return `<h3>Parciales</h3><div class="scroll"><table class="tramos"><thead><tr><th>Tramo</th><th>Nosotros</th><th>Rival</th><th>Parcial</th></tr></thead><tbody>`+
    P.map((x,i)=>`<tr><td><b>${i+1}ª parte</b></td><td>${x[0]}</td><td>${x[1]}</td>${c(x[0],x[1])}</tr>`).join('')+
    T.map((x,k)=>`<tr><td>${k*10}'–${lim(k)}'</td><td>${x[0]}</td><td>${x[1]}</td>${c(x[0],x[1])}</tr>`).join('')+'</tbody></table></div>'}
function posTotal(lista){const r={A:{n:0,s:0,g:0},R:{n:0,s:0,g:0}};for(const p of lista){const x=posStats(p,eventos(p.id));for(const k of ['A','R'])for(const f of ['n','s','g'])r[k][f]+=x[k][f]}return r}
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
  const tem=ambito==='todos',pjs=tem?jugados(lista):{},vals=valores(lista);
  fila(['Dorsal','Nombre','Valoración',...(tem?['PJ']:[]),'Goles',...(tem?['Goles/PJ']:[]),'Tiros','% acierto','Goles 7m','Tiros 7m','Tiros parados','Fuera/poste','Asistencias','7m prov.',"2' prov.",'Faltas en ataque provocadas','1x1 ganados','1x1 perdidos','Robos','Rebotes','Rebotes ofensivos','Pérdidas','Amarillas','2 minutos','Rojas']);
  const pf={};for(const e of evs){if(e.j==='R')continue;const o=pf[e.j]??={par:0,fue:0};if(e.a==='par')o.par++;if(e.a==='fue')o.fue++}
  const js=Object.keys(pj).map(id=>({id,j:jugador(id),s:pj[id]})).sort((a,b)=>(+(a.j?.dorsal)||999)-(+(b.j?.dorsal)||999));
  for(const {id,j,s} of js)fila([j?+j.dorsal||j.dorsal:'',j?j.nombre:'(borrado)',vals[id]||0,...(tem?[pjs[id]||0]:[]),s.g,...(tem?[pjs[id]?Math.round(s.g*10/pjs[id])/10:'']:[]),s.t,P(s.g,s.t),s.g7,s.t7,pf[id]?.par||0,pf[id]?.fue||0,s.asi,s.p7,s.p2,s.pfa,s.d1g,s.d1p,s.rob,s.reb,s.rebo,s.per,s.ama,s.dos,s.roj]);
  fila(['','TOTAL','',...(tem?['']:[]),T.g,...(tem?['']:[]),T.t,P(T.g,T.t),'','','','','','','','','','',T.rob,T.reb,T.rebo,T.per]);
  if(!tem&&m){fila([]);fila(['PARCIALES','Nosotros','Rival','Parcial']);const d=durP(m);const tr={};
    for(const e of evs){if(e.a!=='gol'&&e.a!=='rgol')continue;const half=(e.p||(e.t>=d?2:1));const k1=half+'ª parte';let k=Math.floor(e.t/600);
      if(half===1&&e.t>=d)k=Math.floor((d-1)/600);if(half===2&&e.t<d)k=Math.floor(d/600);const k2=(k*10)+"'-"+Math.min(2*d/60,(k+1)*10)+"'";
      for(const kk of [k1,k2]){const o=tr[kk]??=[0,0];o[e.a==='gol'?0:1]++}}
    const ks=['1ª parte','2ª parte'];for(let k=0;k<Math.ceil(2*d/600);k++)ks.push((k*10)+"'-"+Math.min(2*d/60,(k+1)*10)+"'");
    for(const k of ks){const o=tr[k]||[0,0];fila([k,o[0],o[1],o[0]-o[1]])}}
  {const N=numerico(lista);fila([]);fila(['SUPERIORIDAD / INFERIORIDAD','Marcados','Encajados','Parcial']);
    fila(['Con un jugador más',N.sup.f,N.sup.c,N.sup.f-N.sup.c]);fila(['Con un jugador menos',N.inf.f,N.inf.c,N.inf.f-N.inf.c]);
    fila([]);fila(['Pasivos provocados al rival',N.pas])}
  fila([]);fila(['PORTEROS']);fila(['Dorsal','Nombre','Paradas','Tiros recibidos','% paradas','Paradas 7m','7m recibidos']);
  for(const [id,g] of Object.entries(T.gk)){const j=jugador(id);fila([j?+j.dorsal||j.dorsal:'',j?j.nombre:'Sin indicar',g.p,g.t,P(g.p,g.t),g.p7,g.t7])}
  if(ambito==='uno'&&m&&Object.keys(T.rgk).some(d=>d!=='?')){fila([]);fila(['PORTEROS RIVALES']);fila(['Dorsal','Nombre','Paradas','Tiros recibidos','% paradas','Paradas 7m','7m recibidos']);
    for(const [d,g] of Object.entries(T.rgk))fila([d==='?'?'':+d||d,d==='?'?'Sin indicar':(m.rjug||[]).find(x=>x.d===d)?.n||'',g.p,g.t,P(g.p,g.t),g.p7,g.t7])}
  fila([]);fila(['RIVAL']);fila(['Dorsal','Nombre','Goles','Tiros','% acierto','Goles 7m','Tiros 7m','Pérdidas','Rebotes','Rebotes ofensivos','Faltas en ataque provocadas','1x1 ganados','1x1 perdidos','Amarillas','2 minutos','Rojas']);
  for(const [d,r] of Object.entries(rv).sort((a,b)=>(+a[0]||999)-(+b[0]||999))){const n=ambito==='uno'&&m?(m.rjug||[]).find(x=>x.d===d)?.n:'';fila([d==='?'?'Sin dorsal':+d||d,n||'',r.g,r.t,P(r.g,r.t),r.g7,r.t7,r.per,r.reb,r.rebo,r.pfa,r.d1g,r.d1p,r.ama,r.dos,r.roj])}
  {const PO=posTotal(lista),tt=PO.A.s+PO.R.s;fila([]);fila(['ATAQUES','Ataques','Tiempo (min:seg)','% del tiempo','Duración media (seg)','Goles','% ataques con gol']);
    for(const [k,n] of [['A','Nosotros (atacando)'],['R','Rival (defendiendo)']]){const x=PO[k];fila([n,x.n,mmss(x.s),P(x.s,tt),x.n?Math.round(x.s/x.n):'',x.g,P(x.g,x.n)])}}
  fila([]);fila(['ZONAS DE TIRO','Nuestros goles','Nuestros tiros','% nuestro','Goles rival','Tiros rival','% rival']);
  for(const [k,t] of CZ){const a=T.cz[k]||{g:0,t:0},b=T.rcz[k]||{g:0,t:0};fila([t,a.g,a.t,P(a.g,a.t),b.g,b.t,P(b.g,b.t)])}
  return '﻿'+R.join('\n');
}
function csv(lista){
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const rows=[['equipo','partido','fecha','parte','minuto','lado','dorsal','jugador','accion','zona_campo','zona_porteria','portero','asistencia','7m provocado por',"2' provocada por"]];
  for(const p of lista)for(const e of eventos(p.id)){const j=e.j==='R'?null:jugador(e.j);
    rows.push([equipo().nombre,p.rival,p.fecha,e.p,mmss(e.t),e.j==='R'?'Rival':'Nosotros',j?j.dorsal:(e.rd||''),j?j.nombre:((p.rjug||[]).find(r=>r.d===e.rd)?.n||''),ALL[e.a]?.t||e.a,CZN[e.cz]||'',e.gz!=null?GZ[e.gz]:'',e.gk?nomJ(e.gk):'',e.as?nomJ(e.as):'',e.p7?nomJ(e.p7):'',e.pr?nomJ(e.pr):''])}
  return '﻿'+rows.map(r=>r.map(q).join(';')).join('\n');
}
$('res').addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.vt){vidIr(+b.dataset.vt-5);return}
  const m=resM();const lista=listaRes();
  if(b.id==='pdfrep'){pdfInforme();return}
  if(b.id==='pdfjug'){pdfJugadores();return}
  if(b.id==='addact'){sumarAcciones(m);return}
  if(b.id==='csv'||b.id==='csvst'){const data=b.id==='csv'?csv(lista):csvStats(lista);const name=(ambito==='uno'&&m?EQ[S.eq]+'_'+m.rival.replace(/[^\wÀ-ÿ]+/g,'_')+'_'+m.fecha:'temporada_'+EQ[S.eq])+(b.id==='csv'?'_jugadas':'_estadisticas')+'.csv';
    try{const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
    catch(e){try{await navigator.clipboard.writeText(data);toast('No se pudo descargar: copiado al portapapeles')}catch(_){toast('No se pudo descargar en este navegador')}}}
  if(b.id==='cp'){const {pj,T}=stats(lista.flatMap(p=>eventos(p.id)));try{await navigator.clipboard.writeText(texto(lista,pj,T));toast('Resumen copiado')}catch(e){toast('No se pudo copiar')}}
});

$('res').addEventListener('change',ev=>{if(ev.target.id!=='rsel')return;const v=ev.target.value;
  if(v==='todos')ambito='todos';else{ambito='uno';(S.resSel??={})[S.eq]=v;guardar()}render()});
// ---------- matches ----------
let borrarId=null,borrarTodo=0,tBorrarTodo=null;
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
  if(ps.length)h+=`<h3>Empezar de cero</h3><p class="note">Borra todos los partidos del ${EQ[S.eq]} con sus acciones y estadísticas. La plantilla y los datos de la federación se quedan.</p><button id="bdelall" class="ac x" style="width:100%">${borrarTodo===1?'¿Seguro? Se borrarán los '+ps.length+' partidos. Pulsa otra vez':borrarTodo===2?'Pulsa una última vez para borrarlo todo':'Borrar todos los partidos del '+EQ[S.eq]}</button>`;
  $('par').innerHTML=h;
  $('fnew').onsubmit=ev=>{ev.preventDefault();const rival=$('nr').value.trim();if(!rival)return;
    const m={id:uid(),eq:S.eq,rival,fecha:$('nf').value||hoy(),casa:$('nc').value==='1',reloj:{acc:0,ini:null},parte:1,gk:porteros()[0]?.id||null,rjug:[],conv:[],u:0};
    S.partidos[m.id]=m;S.actual[S.eq]=m.id;tocaP(m);ver('partido');if(equipo().jug.length)pedirConv();else toast('Partido creado. Toca el reloj para empezar.')};
}
$('par').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.of){prepararOficial(b.dataset.of);return}
  if(b.dataset.open){S.actual[S.eq]=b.dataset.open;guardar();ver('partido');return}
  if(b.id==='bdelall'){if(borrarTodo<2){borrarTodo++;renderPar();clearTimeout(tBorrarTodo);tBorrarTodo=setTimeout(()=>{borrarTodo=0;if(vista==='partidos')renderPar()},8000);return}
    clearTimeout(tBorrarTodo);borrarTodo=0;const ps=partidosEq();for(const m of ps){m.borrado=true;tocaP(m)}S.actual[S.eq]=null;guardar();renderPar();toast(ps.length+' partidos borrados');return}
  if(b.id==='bdel'){const id=$('bsel').value;
    if(borrarId!==id){borrarId=id;renderPar();return}
    const m=S.partidos[id];m.borrado=true;tocaP(m);borrarId=null;renderPar();toast('Partido borrado')}
});

// ---------- team ----------
function renderEq(){
  const eq=equipo(),js=eq.jug.slice().sort((x,y)=>(+x.dorsal||0)-(+y.dorsal||0));
  $('eq').innerHTML=`<h2>Plantilla · ${EQ[S.eq]}</h2><label class="lbl" style="display:block">Nombre que sale en el marcador<input id="en" value="${esc(eq.nombre)}"></label>
  <label class="lbl" style="display:block">Duración de cada parte (minutos)<input id="edur" type="number" inputmode="numeric" min="5" max="45" value="${esc(eq.dur||30)}"></label>
  <h3>Jugadores (${js.length})</h3><p class="note">Marca "Portero" en los porteros: así salen en las paradas.</p>
  ${js.map(j=>`<div class="prow" data-id="${esc(j.id)}"><input aria-label="Dorsal" inputmode="numeric" data-f="dorsal" value="${esc(j.dorsal)}"><input aria-label="Nombre" data-f="nombre" value="${esc(j.nombre)}"><label><input type="checkbox" data-f="portero" ${j.portero?'checked':''}>Portero</label><button data-rm aria-label="Quitar">✕</button></div>`).join('')}
  ${fedNuevos().length?`<button id="bfed" class="ac" style="width:100%;margin-top:12px">Añadir ${fedNuevos().length} jugadores de la federación</button>`:''}
  <form id="fadd" class="prow" style="margin-top:14px"><input id="ad" placeholder="Dorsal" inputmode="numeric" required><input id="an" placeholder="Nombre" required><label><input type="checkbox" id="ag">Portero</label><button class="pri">Añadir</button></form><h3>Sesión</h3><p class="note">Has entrado como ${esc(sesion?.user?.email||'')}</p><button id="salir">Cerrar sesión</button><p class="note">Versión ${VER}</p><button id="buscaract" class="ora">Buscar actualización de la app</button> <button id="recargar">Actualizar datos del servidor</button><p class="note" id="diag"></p>`;
  $('salir').onclick=salir;
  if($('bfed'))$('bfed').onclick=()=>{const ns=fedNuevos();for(const x of ns)eq.jug.push({id:uid(),dorsal:x.d,nombre:x.n,portero:false});tocaE();renderEq();toast(ns.length+' jugadores añadidos: marca los porteros',5000)};
  $('recargar').onclick=async()=>{$('diag').textContent='Cargando…';let ok=false;
    if(!sb){$('diag').textContent='No se ha cargado la conexión (supabase.js).';return}
    if(!sesion){$('diag').textContent='No hay sesión: cierra sesión y vuelve a entrar.';return}
    try{ok=await Promise.race([descargar(),new Promise(r=>setTimeout(()=>{ultimoError='el servidor no responde (15 s)';r(false)},15000))])}catch(e){ultimoError=String(e&&e.message||e)}
    render();
    $('diag').textContent=ok?'Datos actualizados. '+Object.keys(EQ).map(k=>EQ[k]+': '+(S.equipos[k]?.jug||[]).length).join(', ')+' jugadores.':'No se pudo cargar: '+ultimoError+' · Estado: '+$('st').textContent};
  $('edur').onchange=e=>{const v=Math.round(+e.target.value);if(!(v>=5&&v<=45)){toast('Pon entre 5 y 45 minutos');e.target.value=eq.dur||30;return}eq.dur=v;tocaE();toast('Cada parte dura '+v+' minutos')};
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
const ultFecha=t=>(t.partidos||[]).reduce((a,p)=>String(p.fecha||'')>a?String(p.fecha||''):a,'');
// provisional calendars typed in from the club's own documents, until the federation publishes the group (then the federation one wins)
const MANUAL=[{id:'m-inf2',equipo:'infantil',competicion:'PRIMERA CATALANA INFANTIL MASCULINA · SÈRIE A-1',grupo:'Grup B',nota:'Calendario provisional sacado del informe del club: faltan día, hora y pista. Cuando la federación publique el grupo, impórtalo y se usará el oficial.',
  p:[[1,1,"2027-01-17","Amics HC","Palautordera Blanc"],[2,1,"2027-01-17","Tortosa","Esplugues Coras"],[3,1,"2027-01-17","La Roca 1953","Virolai Voramar"],[4,1,"2027-01-17","GEiEG","Sant Andreu A"],[5,2,"2027-01-24","Palautordera Blanc","GEiEG"],[6,2,"2027-01-24","Esplugues Coras","Amics HC"],[7,2,"2027-01-24","Virolai Voramar","Tortosa"],[8,2,"2027-01-24","Sant Andreu A","La Roca 1953"],[9,3,"2027-01-31","Palautordera Blanc","Esplugues Coras"],[10,3,"2027-01-31","Amics HC","Virolai Voramar"],[11,3,"2027-01-31","Tortosa","Sant Andreu A"],[12,3,"2027-01-31","GEiEG","La Roca 1953"],[13,4,"2027-02-07","Esplugues Coras","GEiEG"],[14,4,"2027-02-07","Virolai Voramar","Palautordera Blanc"],[15,4,"2027-02-07","Sant Andreu A","Amics HC"],[16,4,"2027-02-07","La Roca 1953","Tortosa"],[17,5,"2027-02-14","Esplugues Coras","Virolai Voramar"],[18,5,"2027-02-14","Palautordera Blanc","Sant Andreu A"],[19,5,"2027-02-14","Amics HC","La Roca 1953"],[20,5,"2027-02-14","GEiEG","Tortosa"],[21,6,"2027-02-21","GEiEG","Virolai Voramar"],[22,6,"2027-02-21","Sant Andreu A","Esplugues Coras"],[23,6,"2027-02-21","La Roca 1953","Palautordera Blanc"],[24,6,"2027-02-21","Tortosa","Amics HC"],[25,7,"2027-02-28","Virolai Voramar","Sant Andreu A"],[26,7,"2027-02-28","Esplugues Coras","La Roca 1953"],[27,7,"2027-02-28","Palautordera Blanc","Tortosa"],[28,7,"2027-02-28","Amics HC","GEiEG"],[29,8,"2027-03-07","Palautordera Blanc","Amics HC"],[30,8,"2027-03-07","Esplugues Coras","Tortosa"],[31,8,"2027-03-07","Virolai Voramar","La Roca 1953"],[32,8,"2027-03-07","Sant Andreu A","GEiEG"],[33,9,"2027-03-14","GEiEG","Palautordera Blanc"],[34,9,"2027-03-14","Amics HC","Esplugues Coras"],[35,9,"2027-03-14","Tortosa","Virolai Voramar"],[36,9,"2027-03-14","La Roca 1953","Sant Andreu A"],[37,10,"2027-04-04","Esplugues Coras","Palautordera Blanc"],[38,10,"2027-04-04","Virolai Voramar","Amics HC"],[39,10,"2027-04-04","Sant Andreu A","Tortosa"],[40,10,"2027-04-04","La Roca 1953","GEiEG"],[41,11,"2027-04-11","GEiEG","Esplugues Coras"],[42,11,"2027-04-11","Palautordera Blanc","Virolai Voramar"],[43,11,"2027-04-11","Amics HC","Sant Andreu A"],[44,11,"2027-04-11","Tortosa","La Roca 1953"],[45,12,"2027-04-18","Virolai Voramar","Esplugues Coras"],[46,12,"2027-04-18","Sant Andreu A","Palautordera Blanc"],[47,12,"2027-04-18","La Roca 1953","Amics HC"],[48,12,"2027-04-18","Tortosa","GEiEG"],[49,13,"2027-04-25","Virolai Voramar","GEiEG"],[50,13,"2027-04-25","Esplugues Coras","Sant Andreu A"],[51,13,"2027-04-25","Palautordera Blanc","La Roca 1953"],[52,13,"2027-04-25","Amics HC","Tortosa"],[53,14,"2027-05-09","Sant Andreu A","Virolai Voramar"],[54,14,"2027-05-09","La Roca 1953","Esplugues Coras"],[55,14,"2027-05-09","Tortosa","Palautordera Blanc"],[56,14,"2027-05-09","GEiEG","Amics HC"]]},
 {id:'m-cad2',equipo:'cadete',competicion:'PRIMERA CATALANA CADET MASCULINA · SÈRIE A-2',grupo:'Nivell A',nota:'Calendario provisional sacado del informe del club: faltan día, hora y pista. Cuando la federación publique el grupo, impórtalo y se usará el oficial.',
  p:[[1,1,"2027-01-17","Safa Gavà-Ràpid Cornellà","Amics HC"],[2,1,"2027-01-17","Sant Joan Despí B","Santpedor Taronja"],[3,1,"2027-01-17","El Vendrell","Granollers Gimnàstic"],[4,1,"2027-01-17","La Salle Bonanova","Virolai Voramar"],[5,2,"2027-01-24","Amics HC","La Salle Bonanova"],[6,2,"2027-01-24","Santpedor Taronja","Safa Gavà-Ràpid Cornellà"],[7,2,"2027-01-24","Granollers Gimnàstic","Sant Joan Despí B"],[8,2,"2027-01-24","Virolai Voramar","El Vendrell"],[9,3,"2027-01-31","Amics HC","Santpedor Taronja"],[10,3,"2027-01-31","Safa Gavà-Ràpid Cornellà","Granollers Gimnàstic"],[11,3,"2027-01-31","Sant Joan Despí B","Virolai Voramar"],[12,3,"2027-01-31","La Salle Bonanova","El Vendrell"],[13,4,"2027-02-07","Santpedor Taronja","La Salle Bonanova"],[14,4,"2027-02-07","Granollers Gimnàstic","Amics HC"],[15,4,"2027-02-07","Virolai Voramar","Safa Gavà-Ràpid Cornellà"],[16,4,"2027-02-07","El Vendrell","Sant Joan Despí B"],[17,5,"2027-02-14","Santpedor Taronja","Granollers Gimnàstic"],[18,5,"2027-02-14","Amics HC","Virolai Voramar"],[19,5,"2027-02-14","Safa Gavà-Ràpid Cornellà","El Vendrell"],[20,5,"2027-02-14","La Salle Bonanova","Sant Joan Despí B"],[21,6,"2027-02-21","La Salle Bonanova","Granollers Gimnàstic"],[22,6,"2027-02-21","Virolai Voramar","Santpedor Taronja"],[23,6,"2027-02-21","El Vendrell","Amics HC"],[24,6,"2027-02-21","Sant Joan Despí B","Safa Gavà-Ràpid Cornellà"],[25,7,"2027-02-28","Granollers Gimnàstic","Virolai Voramar"],[26,7,"2027-02-28","Santpedor Taronja","El Vendrell"],[27,7,"2027-02-28","Amics HC","Sant Joan Despí B"],[28,7,"2027-02-28","Safa Gavà-Ràpid Cornellà","La Salle Bonanova"],[29,8,"2027-03-07","Amics HC","Safa Gavà-Ràpid Cornellà"],[30,8,"2027-03-07","Santpedor Taronja","Sant Joan Despí B"],[31,8,"2027-03-07","Granollers Gimnàstic","El Vendrell"],[32,8,"2027-03-07","Virolai Voramar","La Salle Bonanova"],[33,9,"2027-03-14","La Salle Bonanova","Amics HC"],[34,9,"2027-03-14","Safa Gavà-Ràpid Cornellà","Santpedor Taronja"],[35,9,"2027-03-14","Sant Joan Despí B","Granollers Gimnàstic"],[36,9,"2027-03-14","El Vendrell","Virolai Voramar"],[37,10,"2027-04-04","Santpedor Taronja","Amics HC"],[38,10,"2027-04-04","Granollers Gimnàstic","Safa Gavà-Ràpid Cornellà"],[39,10,"2027-04-04","Virolai Voramar","Sant Joan Despí B"],[40,10,"2027-04-04","El Vendrell","La Salle Bonanova"],[41,11,"2027-04-11","La Salle Bonanova","Santpedor Taronja"],[42,11,"2027-04-11","Amics HC","Granollers Gimnàstic"],[43,11,"2027-04-11","Safa Gavà-Ràpid Cornellà","Virolai Voramar"],[44,11,"2027-04-11","Sant Joan Despí B","El Vendrell"],[45,12,"2027-04-18","Granollers Gimnàstic","Santpedor Taronja"],[46,12,"2027-04-18","Virolai Voramar","Amics HC"],[47,12,"2027-04-18","El Vendrell","Safa Gavà-Ràpid Cornellà"],[48,12,"2027-04-18","Sant Joan Despí B","La Salle Bonanova"],[49,13,"2027-04-25","Granollers Gimnàstic","La Salle Bonanova"],[50,13,"2027-04-25","Santpedor Taronja","Virolai Voramar"],[51,13,"2027-04-25","Amics HC","El Vendrell"],[52,13,"2027-04-25","Safa Gavà-Ràpid Cornellà","Sant Joan Despí B"],[53,14,"2027-05-09","Virolai Voramar","Granollers Gimnàstic"],[54,14,"2027-05-09","El Vendrell","Santpedor Taronja"],[55,14,"2027-05-09","Sant Joan Despí B","Amics HC"],[56,14,"2027-05-09","La Salle Bonanova","Safa Gavà-Ràpid Cornellà"]]},
 {id:'m-juv2',equipo:'juvenil',competicion:'PRIMERA CATALANA JUVENIL MASCULINA · SÈRIE A-1',grupo:'Grup B',nota:'Calendario provisional sacado del informe del club: faltan día, hora y pista. Cuando la federación publique el grupo, impórtalo y se usará el oficial.',
  p:[[1,1,"2027-01-17","Sant Joan Despí B","Sabadell"],[2,1,"2027-01-17","Igualada","Sant Esteve Sesrovires B"],[3,1,"2027-01-17","Claret-Gràcia","Berga"],[4,1,"2027-01-17","Amics HC","Terrassa"],[5,2,"2027-01-24","Sabadell","Amics HC"],[6,2,"2027-01-24","Sant Esteve Sesrovires B","Sant Joan Despí B"],[7,2,"2027-01-24","Berga","Igualada"],[8,2,"2027-01-24","Terrassa","Claret-Gràcia"],[9,3,"2027-01-31","Sabadell","Sant Esteve Sesrovires B"],[10,3,"2027-01-31","Sant Joan Despí B","Berga"],[11,3,"2027-01-31","Igualada","Terrassa"],[12,3,"2027-01-31","Amics HC","Claret-Gràcia"],[13,4,"2027-02-07","Sant Esteve Sesrovires B","Amics HC"],[14,4,"2027-02-07","Berga","Sabadell"],[15,4,"2027-02-07","Terrassa","Sant Joan Despí B"],[16,4,"2027-02-07","Claret-Gràcia","Igualada"],[17,5,"2027-02-14","Sant Esteve Sesrovires B","Berga"],[18,5,"2027-02-14","Sabadell","Terrassa"],[19,5,"2027-02-14","Sant Joan Despí B","Claret-Gràcia"],[20,5,"2027-02-14","Amics HC","Igualada"],[21,6,"2027-02-21","Amics HC","Berga"],[22,6,"2027-02-21","Terrassa","Sant Esteve Sesrovires B"],[23,6,"2027-02-21","Claret-Gràcia","Sabadell"],[24,6,"2027-02-21","Igualada","Sant Joan Despí B"],[25,7,"2027-02-28","Berga","Terrassa"],[26,7,"2027-02-28","Sant Esteve Sesrovires B","Claret-Gràcia"],[27,7,"2027-02-28","Sabadell","Igualada"],[28,7,"2027-02-28","Sant Joan Despí B","Amics HC"],[29,8,"2027-03-07","Sabadell","Sant Joan Despí B"],[30,8,"2027-03-07","Sant Esteve Sesrovires B","Igualada"],[31,8,"2027-03-07","Berga","Claret-Gràcia"],[32,8,"2027-03-07","Terrassa","Amics HC"],[33,9,"2027-03-14","Amics HC","Sabadell"],[34,9,"2027-03-14","Sant Joan Despí B","Sant Esteve Sesrovires B"],[35,9,"2027-03-14","Igualada","Berga"],[36,9,"2027-03-14","Claret-Gràcia","Terrassa"],[37,10,"2027-04-04","Sant Esteve Sesrovires B","Sabadell"],[38,10,"2027-04-04","Berga","Sant Joan Despí B"],[39,10,"2027-04-04","Terrassa","Igualada"],[40,10,"2027-04-04","Claret-Gràcia","Amics HC"],[41,11,"2027-04-11","Amics HC","Sant Esteve Sesrovires B"],[42,11,"2027-04-11","Sabadell","Berga"],[43,11,"2027-04-11","Sant Joan Despí B","Terrassa"],[44,11,"2027-04-11","Igualada","Claret-Gràcia"],[45,12,"2027-04-18","Berga","Sant Esteve Sesrovires B"],[46,12,"2027-04-18","Terrassa","Sabadell"],[47,12,"2027-04-18","Claret-Gràcia","Sant Joan Despí B"],[48,12,"2027-04-18","Igualada","Amics HC"],[49,13,"2027-04-25","Berga","Amics HC"],[50,13,"2027-04-25","Sant Esteve Sesrovires B","Terrassa"],[51,13,"2027-04-25","Sabadell","Claret-Gràcia"],[52,13,"2027-04-25","Sant Joan Despí B","Igualada"],[53,14,"2027-05-09","Terrassa","Berga"],[54,14,"2027-05-09","Claret-Gràcia","Sant Esteve Sesrovires B"],[55,14,"2027-05-09","Igualada","Sabadell"],[56,14,"2027-05-09","Amics HC","Sant Joan Despí B"]]}].map(t=>({id:t.id,equipo:t.equipo,manual:1,nota:t.nota,u:0,actual:1,partidos:t.p.map(([k,j,f,l,v])=>({id:t.id+'-'+k,j,fecha:f+' 00:00:00',competicion:t.competicion,grupo:t.grupo,gl:null,gv:null,l:{id:'m-'+l,n:l},v:{id:'m-'+v,n:v}}))}));
const normEq=n=>String(n||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9 ]+/g,' ').split(/\s+/).filter(w=>w&&!['H','HC','CH','BM','CB','CLUB','HANDBOL','BALONMANO','DE','LA','EL','I','Y','AE','UE','CE','AEH'].includes(w));
// best federation team for a short name ("Sant Andreu A" -> "BM SANT ANDREU A"): every word must appear
function equipoFed(n,todos){const w=normEq(n);if(!w.length)return null;let best=null;
  for(const t of todos){const f=normEq(t.n);if(w.every(x=>f.includes(x))&&(!best||f.length<best.f.length))best={...t,f}}return best}
function equiposFed(eq){const r=new Map();for(const [k,v] of Object.entries(S.of||{}))if(k.startsWith('torneo:')&&(!eq||v.equipo===eq||v.equipo==='otro-'+eq))for(const p of v.partidos||[])for(const t of [p.l,p.v])if(t&&t.id&&t.n&&!r.has(t.id))r.set(t.id,{id:t.id,n:String(t.n).trim(),e:t.e,tor:k.slice(7)});return [...r.values()]}
function torneosEq(eq=S.eq){const of=S.of||{};const fed=Object.entries(of).filter(([k,v])=>k.startsWith('torneo:')&&v.equipo===eq).map(([k,v])=>({id:k.slice(7),...v}));
  const todos=equiposFed(eq);
  // hand-typed calendars: each team takes the federation id, crest and group of the same club in this category (for its squad and crest)
  const man=MANUAL.filter(t=>t.equipo===eq&&!fed.some(f=>ultFecha(f)>=t.partidos[0].fecha)).map(t=>{const e={};const q=n=>e[n]??=(esAmics(n)?{...(todos.find(x=>esAmics(x.n))||{}),e:'escudo.png'}:equipoFed(n,todos)||{});
    const w=x=>({...x,id:q(x.n).id||x.id,e:q(x.n).e,tor:q(x.n).tor});return {...t,partidos:t.partidos.map(p=>({...p,l:w(p.l),v:w(p.v)}))}});
  return [...fed,...man].sort((a,b)=>ultFecha(b).localeCompare(ultFecha(a)))}
function plantillasPedidas(){const r=new Set();for(const eq in EQ)for(const t of torneosEq(eq))if(t.manual)for(const p of t.partidos)for(const x of [p.l,p.v])if(x.tor&&!String(x.id).startsWith('m-'))r.add(x.id+'|'+x.tor);return [...r].sort()}
async function pedirPlantillas(){if(!sb||!sesion)return;const teams=plantillasPedidas();if(JSON.stringify(teams)===JSON.stringify(S.of?.['pedir:0']?.teams||[]))return;
  try{const u=Date.now();const {error}=await sb.from('oficial').upsert({id:'pedir:0',data:{teams},u});if(!error)(S.of??={})['pedir:0']={teams,u}}catch(e){}}
function torneoEq(){const ts=torneosEq(),f=(S.fase||{})[S.eq];return ts.find(t=>t.id===f)||ts[0]||null}
const nomTorneo=t=>{const p=(t.partidos||[]).find(p=>p.competicion)||{};return ((p.competicion||'')+' · '+(p.grupo||'')).replace(/^ · | · $/g,'')||'Competición '+t.id};
function fedNuevos(){let pl=null;for(const t of torneosEq()){if(t.manual)continue;const p=(t.partidos||[]).find(p=>esAmics(p.l?.n)||esAmics(p.v?.n));if(!p)continue;
  pl=(S.of||{})['plantilla:'+(esAmics(p.l.n)?p.l.id:p.v.id)];if(pl)break}if(!pl)return [];const k=n=>String(n||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
  const ya=new Set(equipo().jug.map(j=>k(j.nombre)));const vistos=new Set();return (pl?.jugadores||[]).filter(j=>!j.baja&&j.n).map(j=>({n:String(j.n).replace(/\s+/g,' ').trim(),d:j.dorsal!=null?String(j.dorsal):''})).filter(x=>!ya.has(k(x.n))&&!vistos.has(k(x.n))&&vistos.add(k(x.n)))}
// a team's squad from the federation (name, shirt number, goals), opened by tapping it in the standings or in Rivales
function verPlantilla(id,n){const p=(S.of||{})['plantilla:'+id];const js=(p?.jugadores||[]).filter(j=>!j.baja).slice().sort((a,b)=>(+a.dorsal||999)-(+b.dorsal||999));
  $('sh').innerHTML=`<h2>${esc(n||'Plantilla')}</h2>${js.length?`<p class="note">${js.length} jugadores según la federación${js.some(j=>j.rol==='INVITADO')?' (con «inv.» los invitados de otra categoría)':''}.</p><div class="scroll"><table><thead><tr><th>Nº</th><th>Jugador</th><th>Goles</th></tr></thead><tbody>${js.map(j=>`<tr><td><b>${esc(j.dorsal??'')}</b></td><td>${esc(j.n)}${j.rol==='INVITADO'?' <span class="note">inv.</span>':''}</td><td>${j.goles??0}</td></tr>`).join('')}</tbody></table></div>`:`<p class="hint">Todavía no está la plantilla de este equipo. Pulsa el marcador «Importar Amics» en la web de la federación y se cargará.</p>`}<button class="skip" data-x>Cerrar</button>`;
  $('sh').onclick=ev=>{if(ev.target.closest('[data-x]'))cerrar()};abrir()}
function clasifEq(t){if(!t)return null;const c=(S.of||{})['clasif:'+t.id];if(c&&(c.filas||[]).length)return c;return clasifCalc(t)}
// standings worked out from the results (2nd phase not yet on the federation website: everyone starts at 0)
function clasifCalc(t){const r={};const fila=id=>r[id]??={id_equipo:id,puntos:0,jugados:0,ganados:0,empatados:0,perdidos:0,goles_a_favor:0,goles_en_contra:0,diferencia_goles:0,posicion:99};
  for(const p of t.partidos||[]){const a=fila(p.l.id),b=fila(p.v.id);if(p.gl==null||p.gv==null)continue;const gl=+p.gl,gv=+p.gv;
    for(const [x,f,c] of [[a,gl,gv],[b,gv,gl]]){x.jugados++;x.goles_a_favor+=f;x.goles_en_contra+=c;x.diferencia_goles+=f-c;if(f>c){x.ganados++;x.puntos+=2}else if(f===c){x.empatados++;x.puntos++}else x.perdidos++}}
  return {filas:Object.values(r),calc:1}}
// how each team of this group did in the previous phase (from the groups the importer read once: no match reports)
function rivalesFase(t){const ini=(t.partidos||[]).reduce((a,p)=>!a||String(p.fecha)<a?String(p.fecha):a,'');const nom=nombresEq(t),esc_=escudosEq(t);
  const prev=Object.entries(S.of||{}).filter(([k,v])=>k.startsWith('torneo:')&&k.slice(7)!==t.id&&(v.equipo===S.eq||v.equipo==='otro-'+S.eq)&&ultFecha(v)<ini).map(([k,v])=>({id:k.slice(7),...v}));
  const todos=prev.flatMap(x=>{const g=(x.partidos||[]).find(p=>p.grupo)?.grupo||'';const ids=new Set();for(const p of x.partidos||[])for(const q of [p.l,p.v])if(q&&q.id&&!ids.has(q.id)){ids.add(q.id)}
    return [...ids].map(id=>{const p=(x.partidos||[]).find(p=>p.l.id===id||p.v.id===id);return {id,n:String(p.l.id===id?p.l.n:p.v.n).trim(),tor:x,g}})});
  return Object.keys(nom).map(id=>{const n=nom[id];const f=esAmics(n)?todos.find(q=>esAmics(q.n)):equipoFed(n,todos);if(!f)return {id,n,e:esc_[id]};
    const c=clasifEq(f.tor);const fs=(c?.filas||[]).slice().sort((a,b)=>(b.puntos||0)-(a.puntos||0)||(b.diferencia_goles||0)-(a.diferencia_goles||0)||(b.goles_a_favor||0)-(a.goles_a_favor||0));
    const i=fs.findIndex(r=>String(r.id_equipo)===String(f.id));return {id,n,e:esc_[id]||escudoUrl(f.e),r:fs[i],pos:i+1,de:fs.length,g:f.g}}).sort((a,b)=>{const pa=a.r&&a.r.jugados?a.r.puntos/(2*a.r.jugados):-1,pb=b.r&&b.r.jugados?b.r.puntos/(2*b.r.jugados):-1;return pb-pa||((b.r?.diferencia_goles||0)/(b.r?.jugados||1))-((a.r?.diferencia_goles||0)/(a.r?.jugados||1))})}
const escudoUrl=e=>{e=String(e||'');if(e==='escudo.png')return e;if(!/^(https?:)?\/\/([\w-]+\.)*isquad\.es\//.test(e))return '';return e.startsWith('//')?'https:'+e:e};
const crest=(u,n=22)=>u?`<img class="cr" src="${esc(u)}" alt="" loading="lazy" width="${n}" height="${n}" onerror="this.remove()">`:'';
function escudosEq(t){const r={};for(const p of t?.partidos||[]){r[p.l.id]=escudoUrl(p.l.e);r[p.v.id]=escudoUrl(p.v.e)}return r}
const crestRival=m=>m&&m.rescudo?crest(m.rescudo,26):'';
const crestNos=n=>`<img class="cr" src="escudo.png" alt="" width="${n||22}" height="${n||22}" style="object-fit:contain">`;
function nombresEq(t){const n={};for(const p of t?.partidos||[]){n[p.l.id]=p.l.n.trim();n[p.v.id]=p.v.n.trim()}return n}
function plantillaRival(m){if(!m||!m.rteam)return [];const p=(S.of||{})['plantilla:'+m.rteam];return (p?.jugadores||[]).filter(j=>!j.baja).map(j=>({n:j.n,goles:j.goles}))}
const fechaTxt=f=>{if(!f)return '';const [d,h]=String(f).split(' ');const [y,mo,da]=d.split('-');const dias=['dom','lun','mar','mié','jue','vie','sáb'];const dt=new Date(+y,+mo-1,+da);return dias[dt.getDay()]+' '+da+'/'+mo+(h&&h!=='00:00:00'?' '+h.slice(0,5):'')};
// The marker carries the whole importer inside (no external script): the new federation website blocks scripts from other sites.
let BOOKMARK='#';const IMP_WIN="window.amicsW=window.open('https://marcosfdez77-debug.github.io/amics-la-canonja-stats/importar.html','amicsimp','width=440,height=560');";
fetch('importador.js?v='+(document.querySelector('script[src*="app.js"]')?.src.match(/v=(\w+)/)||[])[1]).then(r=>r.ok?r.text():Promise.reject()).then(t=>{BOOKMARK='javascript:'+encodeURIComponent('(()=>{'+IMP_WIN+'\n'+t+'\n})();void 0');document.querySelectorAll('a.bmk').forEach(a=>a.href=BOOKMARK)}).catch(()=>{});
const importadorHTML=()=>`<h3>Traer datos de la federación</h3><p class="note">Se hace desde el ordenador, con Chrome. La primera vez: muestra la barra de marcadores (Ctrl+Mayús+B) y arrastra este botón hasta ella. <b>Si ya tenías un marcador «Importar Amics» de antes de enero de 2027, bórralo</b> (clic derecho → Eliminar) y arrastra este nuevo.</p><p><a class="chip bmk" style="display:inline-block;background:var(--or);color:#fff;padding:12px 16px;text-decoration:none" href="${esc(BOOKMARK)}" onclick="toast('Este botón no se pulsa aquí: arrástralo a la barra de marcadores de Chrome y púlsalo allí estando en la web de la federación',7000);return false">Importar Amics</a></p><p class="note">Cada vez que quieras actualizar: abre <a href="https://resultadosbalonmano.isquad.es/maqueta/" target="_blank" rel="noopener">la web de resultados</a> y pulsa el marcador "Importar Amics". Se abre una ventanita que guarda todo. Tienes que haber entrado antes en esta app en ese mismo Chrome. Ya no descarga actas: solo calendario, clasificación y las plantillas que falten.</p><p class="note"><b>Para añadir una competición nueva</b> (otra fase u otro equipo): en la web de la federación abre la clasificación de ese grupo y pulsa el marcador estando en esa página. Desde entonces se actualiza sola con las demás.</p>`;
let ligaTab='clasif',ligaJ=null;
function renderLiga(){
  const t=torneoEq();
  let h=`<h2>Liga · ${EQ[S.eq]}</h2>`;
  if(!t){$('liga').innerHTML=h+`<p class="hint">Todavía no hay datos de la federación.</p>`+importadorHTML()+`<button id="lsync2">Ya lo he importado: recargar</button>`;return}
  const p0=t.partidos.find(p=>p.competicion);
  {const ts=torneosEq();if(ts.length>1)h+=`<label class="lbl" style="display:block">Fase / grupo<select id="lfase">${ts.map(x=>`<option value="${esc(x.id)}" ${x.id===t.id?'selected':''}>${esc(nomTorneo(x))}</option>`).join('')}</select></label>`}
  h+=`<p class="note">${esc(p0?.competicion||'')} · ${esc(p0?.grupo||'')}${t.manual?'':' · actualizado '+new Date(t.u).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}</p>${t.manual?`<p class="hint">${esc(t.nota)}</p>`:''}
  <div class="seg ${rivalesFase(t).some(x=>x.r)?'s4':''}"><button data-lt="clasif" class="${ligaTab==='clasif'?'on':''}">Clasificación</button><button data-lt="cal" class="${ligaTab==='cal'?'on':''}">Nuestros partidos</button><button data-lt="res" class="${ligaTab==='res'?'on':''}">Jornadas</button>${rivalesFase(t).some(x=>x.r)?`<button data-lt="riv" class="${ligaTab==='riv'?'on':''}">Rivales</button>`:''}</div>`;
  if(ligaTab==='riv'){const rs=rivalesFase(t);const g1=x=>x.r&&x.r.jugados?(v=>(v>0?'+':'')+v.toFixed(1).replace('.',','))(x.r.diferencia_goles/x.r.jugados):'–';
    h+=`<p class="note" style="margin-top:10px">Cómo llega cada equipo: sus datos de la fase anterior, ordenados por porcentaje de puntos. Toca un equipo para ver su plantilla con dorsales.</p><div class="scroll"><table><thead><tr><th>Equipo</th><th>Fase anterior</th><th>Pts</th><th>PJ</th><th>G-E-P</th><th>GF</th><th>GC</th><th>% pts</th><th>Dif/p</th></tr></thead><tbody>${rs.map(x=>`<tr class="${esAmics(x.n)?'me':''}" data-team="${esc(x.id)}" data-tn="${esc(x.n)}" style="cursor:pointer"><td><span class="tm">${crest(x.e)}${esc(x.n)}</span></td>${x.r?`<td>${x.pos}.º de ${x.de}${x.g?' · '+esc(x.g):''}</td><td>${x.r.puntos}</td><td>${x.r.jugados}</td><td>${x.r.ganados}-${x.r.empatados}-${x.r.perdidos}</td><td>${x.r.goles_a_favor}</td><td>${x.r.goles_en_contra}</td><td>${x.r.jugados?Math.round(x.r.puntos*50/x.r.jugados)+'%':'–'}</td><td>${g1(x)}</td>`:'<td colspan="8" class="note">Sin datos de la fase anterior</td>'}</tr>`).join('')}</tbody></table></div>`}
  const nom=nombresEq(t),esc_=escudosEq(t);
  if(ligaTab==='clasif'){const c=clasifEq(t);// same order as the federation website: points, then goal difference, then goals for (the API's «posicion» field lags behind)
    const f=(c?.filas||[]).slice().sort((a,b)=>(b.puntos||0)-(a.puntos||0)||(b.diferencia_goles||0)-(a.diferencia_goles||0)||(b.goles_a_favor||0)-(a.goles_a_favor||0)||a.posicion-b.posicion);
    h+=f.length?`<p class="note" style="margin-top:10px">Toca un equipo para ver su plantilla con dorsales.</p><div class="scroll"><table><thead><tr><th>Equipo</th><th>Pts</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>Dif</th></tr></thead><tbody>${f.map((r,i)=>`<tr class="${esAmics(nom[r.id_equipo])?'me':''}" data-team="${esc(r.id_equipo)}" data-tn="${esc(nom[r.id_equipo]||'')}" style="cursor:pointer"><td><span class="tm">${i+1}. ${crest(esc_[r.id_equipo])}${esc(nom[r.id_equipo]||'Equipo '+r.id_equipo)}</span></td><td>${r.puntos}</td><td>${r.jugados}</td><td>${r.ganados}</td><td>${r.empatados}</td><td>${r.perdidos}</td><td>${r.goles_a_favor}</td><td>${r.goles_en_contra}</td><td>${r.diferencia_goles>0?'+':''}${r.diferencia_goles}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Sin clasificación todavía.</p>';}
  if(ligaTab==='cal'){const ps=t.partidos.filter(p=>esAmics(p.l.n)||esAmics(p.v.n)).sort((a,b)=>a.j-b.j);
    h+=`<p class="note" style="margin-top:10px">Toca un partido para prepararlo en la app: se crea con la fecha, el rival y su plantilla.</p><div class="cal">${ps.map(p=>{const casa=esAmics(p.l.n);const riv=(casa?p.v:p.l).n.trim();const ya=S.partidos['of'+p.id]||Object.values(S.partidos).find(x=>!x.borrado&&x.eq===S.eq&&String(x.of)===String(p.id));
      return `<button data-of="${p.id}"><span class="d">J${p.j}<br>${esc(fechaTxt(p.fecha))}</span><span><b class="tm">${crest(escudoUrl((casa?p.v:p.l).e),26)}${casa?'vs ':'en '}${esc(riv)}</b><br><span class="note">${casa?'En casa':'Fuera'}${ya&&!ya.borrado?' · preparado en la app':''}</span></span><span class="r">${p.gl!=null?(casa?p.gl+'-'+p.gv:p.gv+'-'+p.gl):''}</span></button>`}).join('')}</div>`;}
  if(ligaTab==='res'){const js=[...new Set(t.partidos.map(p=>p.j))].sort((a,b)=>a-b);const j=ligaJ??Math.max(1,(t.actual||1));
    h+=`<label class="lbl" style="display:block;margin-top:10px">Jornada<select id="ljor">${js.map(x=>`<option value="${x}" ${x===j?'selected':''}>Jornada ${x}</option>`).join('')}</select></label>`+
      t.partidos.filter(p=>p.j===j).map(p=>`<div class="jor"><span class="l ${esAmics(p.l.n)?'me':''}">${esc(p.l.n.trim())} ${crest(escudoUrl(p.l.e))}</span><span class="r">${p.gl!=null?p.gl+' - '+p.gv:'<span class="note">'+esc(fechaTxt(p.fecha))+'</span>'}</span><span class="${esAmics(p.v.n)?'me':''}">${crest(escudoUrl(p.v.e))} ${esc(p.v.n.trim())}</span></div>`).join('');}
  h+=importadorHTML()+`<button id="lsync2">Recargar datos</button>`;
  $('liga').innerHTML=h;
}
$('liga').addEventListener('change',e=>{if(e.target.id==='ljor'){ligaJ=+e.target.value;renderLiga()}if(e.target.id==='lfase'){(S.fase??={})[S.eq]=e.target.value;ligaJ=null;guardar();renderLiga()}});
$('liga').addEventListener('click',async e=>{const tr=e.target.closest('[data-team]');if(tr){verPlantilla(tr.dataset.team,tr.dataset.tn);return}const b=e.target.closest('button');if(!b)return;
  if(b.dataset.lt){ligaTab=b.dataset.lt;renderLiga();return}
  if(b.id==='lsync2'){await descargar();renderLiga();toast('Datos recargados');return}
  if(b.id==='lsync'){if(!sb||!sesion){toast('Necesitas conexión');return}$('lmsg').textContent='Leyendo la web de la federación… (puede tardar un minuto)';
    try{const {data,error}=await sb.rpc('sync_isquad');if(error)throw error;await descargar();renderLiga();toast(String(data||'Actualizado'))}
    catch(err){$('lmsg').textContent='No se pudo: '+(err.message||err)}return}
  if(b.dataset.of){prepararOficial(b.dataset.of)}
});
function prepararOficial(pid){{const t=torneoEq();const p=t&&t.partidos.find(x=>String(x.id)===String(pid));if(!p)return;const id='of'+p.id;const casa=esAmics(p.l.n);let m=S.partidos[id];if(!m||m.borrado)m=Object.values(S.partidos).find(x=>!x.borrado&&x.eq===S.eq&&String(x.of)===String(p.id))||m;
    if(!m||m.borrado){m={id,eq:S.eq,rival:(casa?p.v:p.l).n.trim(),fecha:String(p.fecha||'').slice(0,10)||hoy(),hora:String(p.fecha||'').slice(11,16),casa,reloj:{acc:0,ini:null},parte:1,gk:null,rjug:[],conv:[],of:p.id,rteam:(casa?p.v:p.l).id,rescudo:escudoUrl((casa?p.v:p.l).e),u:0};S.partidos[id]=m;m.gk=porteros()[0]?.id||null;{const mem=S.equipos['rival-'+m.rteam];m.rjug=mem&&mem.conv&&mem.conv.length?clone(mem.conv):dorsalesRival(m).map(j=>({d:j.d,n:j.n}))}}
    else{m.rteam=(casa?p.v:p.l).id;m.rescudo=escudoUrl((casa?p.v:p.l).e);m.fecha=String(p.fecha||'').slice(0,10)||m.fecha}
    S.actual[S.eq]=m.id;tocaP(m);ver('partido');if(!(m.conv||[]).length&&equipo().jug.length)pedirConv()}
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
  if(v.i2!=null&&vt>=v.i2)return {t:durP(m)+vt-v.i2,p:2,vt};if(v.i1!=null)return {t:Math.max(0,vt-v.i1),p:1,vt};return {t:null,p:null,vt}}

// ---------- nav ----------
let vista='partido';
function ver(v){vista=v;$('mini').hidden=true;document.querySelectorAll('.v').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));render();scrollTo(0,0)}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>ver(b.dataset.v));
$('teamseg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.eq=b.dataset.eq;sel={j:null,rd:null};guardar();render()});
function render(){escucharEv();renderLive();tick();if(vista==='resumen')renderRes();if(vista==='partidos')renderPar();if(vista==='equipo')renderEq();if(vista==='liga')renderLiga();vidRender()}
let tt;function toast(t,ms){const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),ms||2200)}
render();
entrar();
// report as PDF: copy the report into a print-only area and open the print dialog (on iPhone: Share -> Save to Files / WhatsApp)
function cargarJS(src){return new Promise((ok,ko)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const x=document.createElement('script');x.src=src;x.onload=ok;x.onerror=()=>ko(new Error('No se pudo cargar '+src));document.head.appendChild(x)})}
function informeClon(){const res=$('res').cloneNode(true);res.removeAttribute('id');res.querySelectorAll('select,button:not([tabindex="-1"]),a.chip,input,label.lbl,video,iframe,.note').forEach(x=>x.remove());
  res.querySelectorAll('h3').forEach(h=>{if(h.textContent.trim()==='Compartir'){h.nextElementSibling?.remove();h.remove()}});
  res.querySelectorAll('h2').forEach(h=>{if(/^Informes/.test(h.textContent))h.remove()});
  const d=new Date(),w=document.createElement('div');w.innerHTML=`<div class="phead"><img src="escudo.png" alt=""><div><b>Amics La Canonja · ${EQ[S.eq]}</b><br><small>Informe generado el ${d.toLocaleDateString('es-ES')} a las ${d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</small></div></div>`;w.appendChild(res);return w}
const nombreInf=()=>{const m=resM();return 'Informe_'+EQ[S.eq]+(ambito==='uno'&&m?'_'+m.rival.replace(/[^\wÀ-ÿ]+/g,'_')+'_'+m.fecha:'_temporada')};
// real PDF file: draw the report with html2canvas, cut it into A4 pages at block edges, then share it (WhatsApp, Files) or download it
// ---------- «Informe para jugadores»: designed 3-page PDF of one match ----------
function ijDatos(m){const evs=eventos(m.id),{pj,rv,T}=stats(evs),d=durP(m),n=Math.ceil(2*d/600);
  const tr=Array.from({length:n},()=>[0,0]),P=[[0,0],[0,0]];
  for(const e of evs){if(e.a!=='gol'&&e.a!=='rgol')continue;const i=e.a==='gol'?0:1;const half=(e.p||(e.t>=d?2:1))===2?1:0;P[half][i]++;
    let k=Math.floor(e.t/600);if(half===0&&e.t>=d)k=Math.floor((d-1)/600);if(half===1&&e.t<d)k=Math.floor(d/600);tr[Math.max(0,Math.min(n-1,k))][i]++}
  const cnt=a=>evs.filter(e=>e.a===a).length;const sum=(o,f)=>Object.values(o).reduce((x,s)=>x+(s[f]||0),0);
  const ps=posStats(m,evs);const vals={};for(const [id,s] of Object.entries(pj))vals[id]=valor(s);
  return {evs,pj,rv,T,d,tr,P,cnt,sum,ps,vals}}
// data for the players' report, ready to draw (lib/informe-pdf.js draws it as a vector PDF)
function ijModelo(m){const D=ijDatos(m),{pj,rv,T,tr,P,cnt,sum,ps,vals}=D;const eq=equipo(),nos=eq.nombre||'Amics La Canonja',riv=m.rival;
  const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];const [yy,mm,dd]=(m.fecha||'').split('-');
  const rn=d=>(m.rjug||[]).find(r=>r.d===d)?.n;const pf={};for(const e of D.evs){if(e.j==='R')continue;const o=pf[e.j]??={par:0,fue:0};if(e.a==='par')o.par++;if(e.a==='fue')o.fue++}
  const svOur=cnt('rpar'),svRiv=cnt('par'),tt=ps.A.s+ps.R.s;
  const gol=Object.entries(pj).sort((a,b)=>b[1].g-a[1].g)[0];const mvp=Object.entries(vals).sort((a,b)=>b[1]-a[1])[0];
  return {equipo:EQ[S.eq],fecha:dd?`${+dd} ${MES[+mm-1]} ${yy}`:'',nos,riv,casa:m.casa!==false,g:T.g,rg:T.rg,P,tr,min:2*D.d/60,
    goleador:gol&&gol[1].g?{n:nomCompleto(gol[0]),v:gol[1].g}:null,mvp:mvp?{n:nomCompleto(mvp[0]),v:mvp[1]}:null,
    t:T.t,rt:T.rt,svOur,svRiv,g7:sum(pj,'g7'),t7:sum(pj,'t7'),rg7:sum(rv,'g7'),per:T.per,rper:T.rper,reb:T.reb,rreb:T.rreb,
    d1g:sum(pj,'d1g'),rd1g:sum(rv,'d1g'),pfa:sum(pj,'pfa'),rpfa:sum(rv,'pfa'),dos:cnt('dos'),rdos:cnt('rdos'),num:numerico([m]),pos:{A:ps.A,R:ps.R,tt},
    zonas:CZ.map(([k,t])=>({k,t,a:T.cz[k]||{g:0,t:0},r:T.rcz[k]||{g:0,t:0}})),
    tir:Object.entries(pj).filter(([,s])=>s.t).sort((a,b)=>b[1].g-a[1].g||b[1].t-a[1].t).map(([id,s])=>{const j=jugador(id);return {d:j?.dorsal??'',n:j?nomCorto2(j.nombre):'?',g:s.g,par:pf[id]?.par||0,fue:pf[id]?.fue||0,t:s.t}}),
    rtir:Object.entries(rv).filter(([,r])=>r.t).sort((a,b)=>b[1].g-a[1].g||b[1].t-a[1].t).map(([d,r])=>({d:d==='?'?'':d,n:d==='?'?'Sin dorsal':rn(d)?nomCorto2(rn(d)):'',g:r.g,t:r.t})),
    gks:Object.entries(T.gk).map(([id,g])=>({n:id==='?'?'Sin indicar':nomCompleto(id),...g})),
    rgks:Object.entries(T.rgk).filter(([d])=>d!=='?'||Object.keys(T.rgk).length>1).map(([d,g])=>({n:d==='?'?'Sin indicar':'#'+d+(rn(d)?' '+nomCorto2(rn(d)):''),...g})),
    jug:Object.entries(pj).map(([id,s])=>{const j=jugador(id);return {d:j?.dorsal??'',n:j?nomCorto2(j.nombre):'(borrado)',v:vals[id]||0,...s}}).sort((a,b)=>b.v-a.v||b.g-a.g),
    rjug:Object.entries(rv).sort((a,b)=>b[1].g-a[1].g||b[1].t-a[1].t).map(([d,r])=>({d:d==='?'?'':d,n:d==='?'?'Sin dorsal':rn(d)?nomCorto2(rn(d)):'',...r}))}}
// add actions to a match already played (assists, steals…): no shots, so the score and the timeline stay as they were
function sumarAcciones(m){if(!m)return;const eq=equipo();const conv=m.conv&&m.conv.length?new Set(m.conv):null;
  const js=eq.jug.filter(j=>!conv||conv.has(j.id)).sort((a,b)=>(+a.dorsal||0)-(+b.dorsal||0));
  const AC=[['asi','Asistencia'],['rob','Robo'],['reb','Rebote'],['per','Pérdida'],['d1g','1x1 ganado'],['d1p','1x1 perdido'],['p7m','Provoca 7 m'],['p2m',"Provoca 2'"],['pfa','Provoca falta en ataque']];
  let jsel=null,asel='asi',n=1;
  const pint=()=>{$('sh').innerHTML=`<h2>Añadir acciones · ${esc(m.rival)}</h2><p class="note">Para lo que no se apuntó en directo. Se suma a la estadística del partido sin cambiar el marcador.</p>
    <div class="lbl">1. Jugador</div><div class="grid">${js.map(j=>`<button class="pl ${j.portero?'gk':''} ${jsel===j.id?'on':''}" data-sj="${esc(j.id)}"><b>${esc(j.dorsal)}</b><small>${esc(corto(j.nombre))}</small></button>`).join('')}</div>
    <div class="lbl">2. Acción</div><div class="acts">${AC.map(([k,t])=>`<button class="ac ${asel===k?'b':''}" data-sa="${k}">${t}</button>`).join('')}</div>
    <div class="lbl">3. Cuántas</div><div class="row" style="align-items:center;gap:12px"><button data-n="-1" style="min-width:52px">−</button><b style="font-size:28px;min-width:40px;text-align:center">${n}</b><button data-n="1" style="min-width:52px">+</button></div>
    <button class="skip ora" data-ok ${jsel?'':'disabled'}>${jsel?`Añadir ${n} × ${AC.find(a=>a[0]===asel)[1]} a ${esc(nomJ(jsel))}`:'Elige un jugador'}</button><button class="skip" data-x>Cerrar</button>`};
  pint();abrir();
  $('sh').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;
    if('x' in b.dataset){cerrar();render();return}
    if(b.dataset.sj){jsel=b.dataset.sj;pint();return}if(b.dataset.sa){asel=b.dataset.sa;pint();return}
    if(b.dataset.n){n=Math.max(1,Math.min(30,n+(+b.dataset.n)));pint();return}
    if('ok' in b.dataset&&jsel){const evs=eventos(m.id);const t=Math.floor(finPartido(m,evs));const my=mio(m.id);
      for(let i=0;i<n;i++)my.ev.push({id:uid(),t,c:Date.now()+i,p:2,vt:null,j:jsel,rd:null,a:asel,cz:null,gz:null,gk:null,man:1});
      tocaV(m.id);toast(`Añadido: ${n} × ${AC.find(a=>a[0]===asel)[1]} · ${nomJ(jsel)}`);n=1;pint()}};
}
const nomCompleto=id=>{const j=jugador(id);return j?nomCorto2(j.nombre):'?'};
const nomCorto2=n=>{const w=String(n||'').trim().split(/\s+/);return w.length>=3?w[0]+' '+w[w.length-2]:String(n||'')};
async function pdfJugadores(){const m=resM();if(ambito!=='uno'||!m){toast('Elige primero un partido');return}
  toast('Preparando el informe…');
  try{await cargarJS('lib/jspdf.umd.min.js');await cargarJS('lib/informe-pdf.js?v='+VER);
    const doc=await window.informePDF(ijModelo(m),{fonts:'lib/fonts/',crest:'escudo.png'});
    const nom='Informe_jugadores_'+EQ[S.eq]+'_'+m.rival.replace(/[^\wÀ-ÿ]+/g,'_')+'_'+m.fecha+'.pdf';const blob=doc.output('blob');
    compartirPDF(new File([blob],nom,{type:'application/pdf'}),blob,nom)}
  catch(e){console.error(e);toast('No se pudo hacer el informe: '+e.message)}}
async function pdfInforme(){toast('Preparando el PDF…');let w;
  try{await cargarJS('lib/html2canvas.min.js');await cargarJS('lib/jspdf.umd.min.js');
    w=informeClon();w.id='pdfwrap';document.body.appendChild(w);
    await Promise.all([...w.querySelectorAll('img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
    const sc=2,cv=await html2canvas(w,{scale:sc,backgroundColor:'#ffffff',useCORS:true,logging:false});
    const top0=w.getBoundingClientRect().top;const cortes=[...new Set([...w.querySelectorAll('h3,.kpis,tr,.maps,.phead,li,.log>div,.lr')].map(e=>Math.round((e.getBoundingClientRect().top-top0)*sc)))].sort((a,b)=>a-b);
    const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:'a4'});const PW=210,PH=297,MG=8,anchoMM=PW-2*MG,altoPag=Math.floor((PH-2*MG)*cv.width/anchoMM);
    let y=0,n=0;while(y<cv.height-4){let fin=Math.min(y+altoPag,cv.height);if(fin<cv.height){const c=cortes.filter(t=>t>y+altoPag*0.4&&t<=fin).pop();if(c)fin=c}
      const pc=document.createElement('canvas');pc.width=cv.width;pc.height=fin-y;const g=pc.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,pc.width,pc.height);g.drawImage(cv,0,y,cv.width,fin-y,0,0,cv.width,fin-y);
      if(n++)pdf.addPage();pdf.addImage(pc.toDataURL('image/jpeg',0.92),'JPEG',MG,MG,anchoMM,(fin-y)*anchoMM/cv.width);y=fin}
    const blob=pdf.output('blob'),nom=nombreInf()+'.pdf',file=new File([blob],nom,{type:'application/pdf'});
    w.remove();w=null;compartirPDF(file,blob,nom)}
  catch(e){w?.remove();toast('No se pudo hacer el PDF: '+e.message)}}
function compartirPDF(file,blob,nom){const url=URL.createObjectURL(blob);
  if(!matchMedia('(pointer:coarse)').matches){const l=document.createElement('a');l.href=url;l.download=nom;document.body.appendChild(l);l.click();l.remove();toast('PDF descargado: '+nom);return}
  const puede=navigator.canShare&&navigator.canShare({files:[file]});
  $('sh').innerHTML=`<h2>PDF listo</h2><p class="note">${esc(nom)}</p>${puede?'<button class="skip ora" data-sh>Enviar o guardar (WhatsApp, Archivos…)</button>':''}<a class="skip ${puede?'':'ora'}" style="display:block;text-align:center;text-decoration:none;padding:14px" href="${url}" download="${esc(nom)}" target="_blank">Abrir / descargar el PDF</a><button class="skip" data-x>Cerrar</button>`;
  abrir();$('sh').onclick=async ev=>{const b=ev.target.closest('button');if(!b)return;if('x' in b.dataset){cerrar();return}
    if('sh' in b.dataset){try{await navigator.share({files:[file],title:nom})}catch(e){if(e.name!=='AbortError')toast('No se pudo compartir: usa «Abrir / descargar»')}}}}
// ---------- app updates: detect a new version and reload ----------
const VER=(document.querySelector('script[src*="app.js"]')?.src.match(/v=(\w+)/)||[])[1]||'?';
async function verRemota(){const r=await fetch('./index.html?nc='+Date.now(),{cache:'no-store'});const t=await r.text();return (t.match(/app\.js\?v=(\w+)/)||[])[1]||null}
async function forzarAct(){try{const rs=await navigator.serviceWorker?.getRegistrations?.()||[];for(const r of rs)await r.unregister();for(const k of await caches.keys())await caches.delete(k)}catch(e){}
  location.replace(location.pathname+'?act='+Date.now())}
async function buscarAct(manual){let v=null;try{v=await verRemota()}catch(e){if(manual)toast('Sin conexión: no se puede comprobar');return}
  if(v&&v!==VER){if(manual){toast('Actualizando a la versión '+v+'…');setTimeout(forzarAct,600)}else avisoAct(v)}
  else if(manual)toast('Ya tienes la última versión ('+VER+')')}
function avisoAct(v){let b=document.getElementById('avact');if(!b){b=document.createElement('button');b.id='avact';b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:99;background:#ff6a13;color:#fff;border:0;border-radius:12px;padding:12px 18px;font:700 16px system-ui;box-shadow:0 4px 16px #0006';b.onclick=forzarAct;document.body.appendChild(b)}b.textContent='Hay versión nueva ('+v+'): toca para actualizar'}
document.addEventListener('click',e=>{if(e.target.closest('#buscaract'))buscarAct(true)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){buscarAct(false);navigator.serviceWorker?.getRegistration?.().then(r=>r&&r.update()).catch(()=>{})}});
setTimeout(()=>buscarAct(false),3000);setInterval(()=>buscarAct(false),120000);
if(location.search.includes('act='))history.replaceState(null,'',location.pathname);
if('serviceWorker' in navigator){let rec=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rec)return;rec=true;location.reload()});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
}
