// Se ejecuta DENTRO de la web de la federación al pulsar el marcador "Importar Amics".
// Lee calendario, clasificación y plantillas y se los pasa a la ventana de la app.
// Ya NO descarga actas (PDF): eran muchas descargas seguidas y la federación bloqueaba la conexión.
// Para añadir una competición nueva (otra fase, otra categoría): abre en la web la clasificación o el
// calendario de ese grupo (la dirección lleva «id=…») y pulsa el marcador allí.
(async () => {
  const APP = 'https://marcosfdez77-debug.github.io';
  const W = window.amicsW;
  const INICIALES = [['1038562', 'senior'], ['1038770', 'juvenil']];
  const NOMBRES = { senior: 'Senior', juvenil: 'Juvenil', cadete: 'Cadete', infantil: 'Infantil' };
  const TEMP = '2627', T = '17';
  const DIAS_PLANTILLA = 14, MAX_PLANTILLAS = 25;
  const caja = document.createElement('div');
  caja.style.cssText = 'position:fixed;z-index:99999;top:16px;right:16px;background:#0a4fa3;color:#fff;padding:14px 18px;border-radius:12px;font:600 16px system-ui;box-shadow:0 6px 24px #0006;max-width:340px';
  const aviso = t => { caja.textContent = t };
  document.body.appendChild(caja);
  if (!/isquad\.es$/.test(location.hostname)) { aviso('Abre primero la web de resultados de la federación y pulsa otra vez el marcador.'); return }
  if (!W) { aviso('Chrome ha bloqueado la ventana. Permite las ventanas emergentes de esta web y pulsa otra vez.'); return }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const estado = new Promise(res => {
    window.addEventListener('message', ev => {
      if (ev.origin !== APP) return;
      if (ev.data && ev.data.tipo === 'amics-estado') res(ev.data);
    });
    setTimeout(() => res(null), 20000);
  });
  const token = document.querySelector('meta[name="client-token"]')?.content;
  const P = async p => {
    const headers = {}; if (token) headers['X-Client-Token'] = token;
    const r = await fetch('/maqueta/json/beta.php', { method: 'POST', body: new URLSearchParams(p), headers });
    return r.json();
  };
  const esAmics = n => /AMICS/i.test(n || '');
  const norm = s => String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const categoria = txt => {
    const s = norm(txt);
    if (/FEMEN/.test(s)) return null;
    if (/JUVENIL/.test(s)) return 'juvenil';
    if (/CADET/.test(s)) return 'cadete';
    if (/INFANTIL/.test(s)) return 'infantil';
    if (/SENIOR/.test(s)) return 'senior';
    return null;
  };
  try {
    aviso('Conectando con la app…');
    const est = await estado;
    if (!est) { aviso('La ventana de la app no responde. Entra en la app en este navegador y pulsa otra vez el marcador.'); return }
    if (!est.sesion) { aviso('Entra antes en la app con tu usuario en este mismo Chrome y pulsa otra vez el marcador.'); return }
    let comps = (est.comps && est.comps.length ? est.comps : INICIALES).map(c => [String(c[0]), c[1]]);
    const cache = {}; let nuevo = null, nota = '';
    // ¿la página abierta es un grupo que todavía no tenemos?
    const idPag = new URLSearchParams(location.search).get('id');
    if (idPag && /^\d{4,10}$/.test(idPag) && !comps.some(c => c[0] === idPag)) {
      aviso('Mirando el grupo de esta página…');
      const tor = await P({ tipo: 'torneo', id: idPag });
      const ps = tor.partidos || [];
      if (ps.some(p => esAmics(p.l?.n) || esAmics(p.v?.n))) {
        const p0 = ps.find(p => p.competicion) || {};
        let eq = categoria((p0.competicion || '') + ' ' + (p0.grupo || '') + ' ' + document.title);
        if (!eq && !/FEMEN/.test(norm(p0.competicion))) {
          const r = prompt('¿De qué equipo de Amics es este grupo?\n(' + (p0.competicion || 'competición') + ')\nEscribe: senior, juvenil, cadete o infantil');
          eq = Object.keys(NOMBRES).find(k => norm(r).startsWith(norm(k).slice(0, 3))) || null;
        }
        if (eq) {
          cache[idPag] = tor;
          comps = comps.filter(c => c[1] !== eq); // la fase anterior se queda guardada, pero ya no se actualiza
          comps.push([idPag, eq]);
          nuevo = NOMBRES[eq] + ': ' + ((p0.competicion || '') + ' ' + (p0.grupo || '')).trim();
        } else nota = 'Este grupo no es de ningún equipo de la app. ';
      } else nota = 'En el grupo de esta página no juega Amics. ';
      await espera(1000);
    }
    const filas = [], equipos = new Map();
    for (const [id, eq] of comps) {
      aviso(nota + 'Leyendo ' + NOMBRES[eq] + '…');
      const tor = cache[id] || await P({ tipo: 'torneo', id }); tor.equipo = eq;
      filas.push({ id: 'torneo:' + id, data: tor });
      await espera(1000);
      const cla = await P({ tipo: 'clasificacion', id }); cla.equipo = eq;
      filas.push({ id: 'clasif:' + id, data: cla });
      await espera(1000);
      for (const p of tor.partidos || []) { if (p.l?.id) equipos.set(String(p.l.id), id); if (p.v?.id) equipos.set(String(p.v.id), id) }
    }
    // plantillas: solo las que faltan o tienen más de 14 días, y como mucho 25 por vez, con pausa
    const viejas = est.plantillas || {}, ahora = Date.now();
    const toca = [...equipos].map(([team, id]) => team + '|' + id).filter(k => { const u = viejas['plantilla:' + k.split('|')[0]]; return !u || ahora - u > DIAS_PLANTILLA * 864e5 });
    const quedan = Math.max(0, toca.length - MAX_PLANTILLAS); toca.splice(MAX_PLANTILLAS);
    let n = 0;
    for (const k of toca) {
      const [team, id] = k.split('|');
      aviso('Leyendo plantillas… ' + (++n) + '/' + toca.length);
      try { filas.push({ id: 'plantilla:' + team, data: await P({ tipo: 'plantilla', team, id, t: T, temp: TEMP }) }) } catch (e) { }
      await espera(1500);
    }
    filas.push({ id: 'comps:0', data: { lista: comps } });
    aviso('Enviando a la app…');
    window.addEventListener('message', ev => {
      if (ev.origin !== APP) return;
      if (ev.data && ev.data.tipo === 'amics-hecho') { aviso(ev.data.texto); setTimeout(() => caja.remove(), 12000) }
    });
    W.postMessage({ tipo: 'amics-import', filas, quedan, nuevo, nota }, APP);
  } catch (e) { aviso('No se pudo leer la federación: ' + (e.message || e)) }
})();
