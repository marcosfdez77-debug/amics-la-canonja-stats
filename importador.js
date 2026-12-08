// Se ejecuta DENTRO de la web de la federación al pulsar el marcador "Importar Amics".
// Lee calendario, clasificación y plantillas y se los pasa a la ventana de la app.
(async () => {
  const APP = 'https://marcosfdez77-debug.github.io';
  const W = window.amicsW;
  const COMPETICIONES = [['1038562', 'senior'], ['1038770', 'juvenil']];
  const TEMP = '2627', T = '17';
  const caja = document.createElement('div');
  caja.style.cssText = 'position:fixed;z-index:99999;top:16px;right:16px;background:#0a4fa3;color:#fff;padding:14px 18px;border-radius:12px;font:600 16px system-ui;box-shadow:0 6px 24px #0006;max-width:320px';
  const aviso = t => { caja.textContent = t };
  document.body.appendChild(caja);
  if (!/isquad\.es$/.test(location.hostname)) { aviso('Abre primero la web de resultados de la federación y pulsa otra vez el marcador.'); return }
  if (!W) { aviso('Chrome ha bloqueado la ventana. Permite las ventanas emergentes de esta web y pulsa otra vez.'); return }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  // la app nos dice qué actas ya están leídas, para no volver a descargarlas
  let listoApp = false;
  const estado = new Promise(res => {
    window.addEventListener('message', ev => {
      if (ev.origin !== APP) return;
      if (ev.data === 'amics-listo') listoApp = true;
      if (ev.data && ev.data.tipo === 'amics-estado') res(ev.data);
    });
    setTimeout(() => res(null), 20000);
  });
  const P = async p => {
    const r = await fetch('/maqueta/json/beta.php', { method: 'POST', body: new URLSearchParams(p) });
    return r.json();
  };
  try {
    const filas = [], equipos = new Set();
    for (const [id, eq] of COMPETICIONES) {
      aviso('Leyendo ' + eq + '…');
      const tor = await P({ tipo: 'torneo', id }); tor.equipo = eq;
      filas.push({ id: 'torneo:' + id, data: tor });
      const cla = await P({ tipo: 'clasificacion', id }); cla.equipo = eq;
      filas.push({ id: 'clasif:' + id, data: cla });
      for (const p of tor.partidos || []) { equipos.add(p.l.id + '|' + id); equipos.add(p.v.id + '|' + id) }
    }
    let n = 0;
    for (const k of equipos) {
      const [team, id] = k.split('|');
      aviso('Leyendo plantillas… ' + (++n) + '/' + equipos.size);
      try { filas.push({ id: 'plantilla:' + team, data: await P({ tipo: 'plantilla', team, id, t: T, temp: TEMP }) }) } catch (e) { }
      await espera(400);
    }
    // dorsales de todos los equipos, sacados de las actas (PDF) de los partidos ya jugados
    aviso('Preguntando a la app qué actas ya tiene…');
    const est = await estado;
    if (!est) { aviso('La ventana de la app no responde. Entra en la app en este navegador y pulsa otra vez el marcador.'); return }
    const leidas = new Set((est.leidas || []).map(String));
    // primera vez con este sistema: las actas hasta la fecha de los dorsales ya guardados cuentan como leídas
    if (!leidas.size && est.ultima) for (const f of filas) if (f.id.startsWith('torneo:')) for (const p of f.data.partidos || []) if (p.gl != null && p.acta && String(p.fecha) <= est.ultima) leidas.add(String(p.id));
    let quedan = 0;
    try {
      const pdfjs = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.worker.min.mjs';
      const jugados = filas.filter(f => f.id.startsWith('torneo:')).flatMap(f => f.data.partidos || [])
        .filter(p => p.gl != null && p.acta && !leidas.has(String(p.id))).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
      // como mucho 20 actas por vez, una a una y con pausa, para que la federación no bloquee la conexión
      const MAX = 20; quedan = Math.max(0, jugados.length - MAX); jugados.splice(MAX);
      const dors = {}; let hechos = 0, fallos = 0;
      const uno = async p => {
        try {
          const lados = await leerActa(pdfjs, p.acta);
          leidas.add(String(p.id));
          for (const [lado, eqp] of [[0, p.l], [1, p.v]]) {
            const d = dors[eqp.id] ??= { nombre: String(eqp.n).trim(), jug: {} };
            for (const j of lados[lado]) d.jug[j.n] = { n: j.n, d: j.d, f: p.fecha };
          }
        } catch (e) { fallos++ }
        aviso('Leyendo actas… ' + (++hechos) + '/' + jugados.length);
      };
      if (!jugados.length) aviso('No hay actas nuevas.');
      for (const p of jugados) { await uno(p); await espera(2500) }
      for (const [id, d] of Object.entries(dors)) filas.push({ id: 'dorsales:' + id, data: { nombre: d.nombre, jug: Object.values(d.jug) } });
      filas.push({ id: 'leidas:0', data: { ids: [...leidas] } });
    } catch (e) { console.warn('actas', e) }
    aviso('Enviando a la app…');
    const enviar = () => W.postMessage({ tipo: 'amics-import', filas, quedan }, APP);
    window.addEventListener('message', ev => {
      if (ev.origin !== APP) return;
      if (ev.data && ev.data.tipo === 'amics-hecho') { aviso(ev.data.texto); setTimeout(() => caja.remove(), 9000) }
    });
    enviar();
  } catch (e) { aviso('No se pudo leer la federación: ' + (e.message || e)) }
})();

// Lee un acta en PDF y devuelve [local, visitante] con {d: dorsal, n: nombre}
async function leerActa(pdfjs, url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const page = await doc.getPage(1);
  const mitad = page.getViewport({ scale: 1 }).width / 2;
  const items = (await page.getTextContent()).items.filter(i => i.str && i.str.trim())
    .map(i => ({ x: i.transform[4], y: i.transform[5], s: i.str.trim() }));
  const yIni = Math.max(...items.filter(i => /^Jugadores/i.test(i.s)).map(i => i.y));
  const fin = items.filter(i => /^Staff/i.test(i.s) && i.y < yIni).map(i => i.y);
  const yFin = fin.length ? Math.max(...fin) : -1;
  const filas = {};
  for (const i of items) if (i.y < yIni && i.y > yFin) (filas[Math.round(i.y)] ??= []).push(i);
  const lados = [[], []];
  for (const fila of Object.values(filas)) {
    for (const [k, parte] of [[0, fila.filter(i => i.x < mitad)], [1, fila.filter(i => i.x >= mitad)]]) {
      parte.sort((a, b) => a.x - b.x);
      let d = null, n = null;
      const m0 = parte[0] && parte[0].s.match(/^(\d{1,3})\s*\*?\s*(.*)$/);
      if (!m0) continue;
      d = m0[1];
      if (m0[2] && /[A-ZÁÉÍÓÚÑÇ]{2}/i.test(m0[2])) n = m0[2];
      else { const sig = parte.slice(1).find(i => i.s !== '*' && /[A-Za-zÁÉÍÓÚÑÇáéíóúñç]{2}/.test(i.s)); n = sig && sig.s }
      if (d && n) lados[k].push({ d, n: n.replace(/\s+/g, ' ').trim() });
    }
  }
  return lados;
}
