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
const tiempo=m=>m?m.reloj.acc+(m.reloj.ini?Math.max(0,Date.now()-m.reloj.ini)/1000:0):0;
$('clk').onclick=()=>{const m=cur();if(!m)return;
  if(m.reloj.ini){m.reloj.acc=tiempo(m);m.reloj.ini=null}else m.reloj.ini=Date.now();tocaP(m);tick()};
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
  $('nA').textContent=L?m.rival:eq.nombre;$('nB').textContent=L?eq.nombre:(m?m.rival:'Rival');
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
  h+=(m.rjug||[]).slice().sort((x,y)=>(+x.d||0)-(+y.d||0)).map(r=>`<button class="pl riv ${sel.j==='R'&&sel.rd===r.d?'on':''}" data-r="${esc(r.d)}"><b>${esc(r.d)}</b><small>${esc(r.n||'Rival')}</small></button>`).join('');
  h+=`<button class="pl riv ${sel.j==='R'&&!sel.rd?'on':''}" data-r=""><b>R</b><small>Sin dorsal</small></button><button class="pl riv n" data-addr><b>+</b><small>Dorsal</small></button></div>`;
  if(sel.j){
    const set=sel.j==='R'?R:A;
    h+=`<div class="lbl">2. ¿Qué ha hecho ${esc(nomJ(sel.j,sel.rd))}?</div>`;
    if(sel.j==='R'&&gks.length)h+=`<div class="gkpick" style="margin-bottom:8px">Nuestro portero: ${gks.map(g=>`<button data-gk="${esc(g.id)}" class="${m.gk===g.id?'on':''}">#${esc(g.dorsal)} ${esc(g.nombre)}</button>`).join('')}</div>`;
    h+=`<div class="acts">${Object.entries(set).map(([k,v])=>`<button class="ac ${v.c}" data-a="${k}">${v.t}</button>`).join('')}</div>`;
  }else h+=`<p class="hint">Los tiros del rival se apuntan tocando su dorsal (o R). Así salen también las paradas de nuestro portero.</p>`;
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
  if(b.dataset.gk){m.gk=b.dataset.gk;tocaP(m);renderLive();return}
  if(b.dataset.a){const a=b.dataset.a,def=ALL[a];
    const e={id:uid(),t:Math.floor(tiempo(m)),c:Date.now(),p:m.parte,j:sel.j,rd:sel.j==='R'?sel.rd:null,a,cz:null,gz:null,gk:def.gk?(m.gk||porteros()[0]?.id||null):null};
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
function pedirDorsal(){
  $('sh').innerHTML=`<h2>Añadir jugador rival</h2><form id="fr" class="f2"><label>Dorsal<input id="rd" inputmode="numeric" required autocomplete="off"></label><label>Nombre (opcional)<input id="rn" autocomplete="off"></label><button class="ora" style="align-self:end">Añadir</button></form><button class="skip" data-x>Cancelar</button>`;
  abrir();$('rd').focus();
  $('sh').onclick=ev=>{if(ev.target.closest('[data-x]'))cerrar()};
  $('fr').onsubmit=ev=>{ev.preventDefault();const m=cur();const d=$('rd').value.trim();if(!d)return;
    m.rjug=(m.rjug||[]).filter(r=>r.d!==d);m.rjug.push({d,n:$('rn').value.trim()});tocaP(m);sel={j:'R',rd:d};cerrar();renderLive()};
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
function listaRes(){const m=cur();return ambito==='uno'?(m?[m]:[]):partidosEq()}
function renderRes(){
  const m=cur();const lista=listaRes();
  if(ambito==='todos')cargarTodos();
  const evs=lista.flatMap(p=>eventos(p.id));
  const {pj,rv,T}=stats(evs);
  let h=`<div class="seg"><button data-amb="uno" class="${ambito==='uno'?'on':''}">Este partido</button><button data-amb="todos" class="${ambito==='todos'?'on':''}">Temporada ${EQ[S.eq]} (${partidosEq().length})</button></div>`;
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
    h+=`<h3>Cronología</h3><ul class="log">`+evs.map(e=>{if(e.a==='gol')a++;if(e.a==='rgol')b++;return `<li><span class="m">${mmss(e.t)}</span><span class="tx">${esc(nomJ(e.j,e.rd))} · ${esc(ALL[e.a]?.t||'')}${e.cz?' · '+esc(CZN[e.cz]):''}</span><span class="s">${a}-${b}</span></li>`}).join('')+'</ul>';}
  h+=`<h3>Compartir</h3><div class="row"><button class="pri" id="csv">Descargar Excel (CSV)</button><button id="cp">Copiar resumen</button><a class="chip" style="background:#25d366;color:#fff;padding:12px 16px;text-decoration:none" href="https://wa.me/?text=${encodeURIComponent(texto(lista,pj,T))}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>`;
  $('res').innerHTML=h;
}
function texto(lista,pj,T){
  const m=cur(),n=equipo().nombre;let t=ambito==='uno'&&m?`${n} ${T.g}-${T.rg} ${m.rival} (${m.fecha})\n`:`${n}: ${lista.length} partidos\n`;
  t+=`Tiro ${pct(T.g,T.t)} (${T.g}/${T.t}) · Rival ${pct(T.rg,T.rt)}\n`;
  const sv=Object.values(T.gk).reduce((a,g)=>({p:a.p+g.p,t:a.t+g.t}),{p:0,t:0});t+=`Portería: ${sv.p} paradas de ${sv.t} (${pct(sv.p,sv.t)})\nGoleadores:\n`;
  return t+Object.entries(pj).filter(([,s])=>s.t).sort((a,b)=>b[1].g-a[1].g).map(([id,s])=>`${nomJ(id)}: ${s.g}/${s.t}`).join('\n');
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
  if(b.dataset.amb){ambito=b.dataset.amb;renderRes();return}
  const m=cur();const lista=listaRes();
  if(b.id==='csv'){const data=csv(lista);const name=(ambito==='uno'&&m?EQ[S.eq]+'_'+m.rival.replace(/[^\wÀ-ÿ]+/g,'_')+'_'+m.fecha:'temporada_'+EQ[S.eq])+'.csv';
    try{const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
    catch(e){try{await navigator.clipboard.writeText(data);toast('No se pudo descargar: copiado al portapapeles')}catch(_){toast('No se pudo descargar en este navegador')}}}
  if(b.id==='cp'){const {pj,T}=stats(lista.flatMap(p=>eventos(p.id)));try{await navigator.clipboard.writeText(texto(lista,pj,T));toast('Resumen copiado')}catch(e){toast('No se pudo copiar')}}
});

// ---------- matches ----------
let borrarId=null;
function renderPar(){
  const ps=partidosEq().sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));const n=equipo().nombre;
  let h=`<h2>Partidos · ${EQ[S.eq]}</h2><div class="card"><h3 style="margin-top:0">Nuevo partido</h3><form id="fnew" class="f2">
  <label>Rival<input id="nr" required placeholder="Nombre del rival" autocomplete="off"></label>
  <label>Fecha<input id="nf" type="date" value="${hoy()}"></label>
  <label>Jugamos<select id="nc"><option value="1">En casa</option><option value="0">Fuera</option></select></label>
  <button class="ora" style="align-self:end">Empezar partido</button></form></div><div class="mlist">`;
  h+=ps.map(p=>{const [a,b]=marcador(eventos(p.id));const ab=S.actual[S.eq]===p.id;return `<button data-open="${esc(p.id)}" class="${ab?'on':''}"><span><b>${esc(p.casa?n+' – '+p.rival:p.rival+' – '+n)}</b><br><span class="note">${esc(p.fecha)}${ab?' · abierto':''}</span></span><span class="r">${p.casa?a+'-'+b:b+'-'+a}</span></button>`}).join('')||'<p class="hint">Aún no hay partidos de este equipo.</p>';
  h+='</div>';
  if(ps.length)h+=`<h3>Borrar un partido</h3><div class="row"><select id="bsel" style="flex:1">${ps.map(p=>`<option value="${esc(p.id)}" ${p.id===borrarId?'selected':''}>${esc(p.rival)} · ${esc(p.fecha)}</option>`).join('')}</select><button id="bdel">${borrarId?'Pulsa otra vez para confirmar':'Borrar'}</button></div>`;
  $('par').innerHTML=h;
  $('fnew').onsubmit=ev=>{ev.preventDefault();const rival=$('nr').value.trim();if(!rival)return;
    const m={id:uid(),eq:S.eq,rival,fecha:$('nf').value||hoy(),casa:$('nc').value==='1',reloj:{acc:0,ini:null},parte:1,gk:porteros()[0]?.id||null,rjug:[],conv:[],u:0};
    S.partidos[m.id]=m;S.actual[S.eq]=m.id;tocaP(m);ver('partido');if(equipo().jug.length)pedirConv();else toast('Partido creado. Toca el reloj para empezar.')};
}
$('par').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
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
  <form id="fadd" class="prow" style="margin-top:14px"><input id="ad" placeholder="Dorsal" inputmode="numeric" required><input id="an" placeholder="Nombre" required><label><input type="checkbox" id="ag">Portero</label><button class="pri">Añadir</button></form><h3>Sesión</h3><p class="note">Has entrado como ${esc(sesion?.user?.email||'')}</p><button id="salir">Cerrar sesión</button><p class="note">Versión 5</p><button id="recargar">Actualizar datos del servidor</button><p class="note" id="diag"></p>`;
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

// ---------- nav ----------
let vista='partido';
function ver(v){vista=v;document.querySelectorAll('.v').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));render();scrollTo(0,0)}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>ver(b.dataset.v));
$('teamseg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.eq=b.dataset.eq;sel={j:null,rd:null};guardar();render()});
function render(){escucharEv();renderLive();tick();if(vista==='resumen')renderRes();if(vista==='partidos')renderPar();if(vista==='equipo')renderEq()}
let tt;function toast(t){const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2200)}
render();
entrar();
if('serviceWorker' in navigator){let rec=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rec)return;rec=true;location.reload()});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
}
