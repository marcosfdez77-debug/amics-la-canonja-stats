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
    }
    aviso('Enviando a la app…');
    const enviar = () => W.postMessage({ tipo: 'amics-import', filas }, APP);
    window.addEventListener('message', ev => {
      if (ev.origin !== APP) return;
      if (ev.data === 'amics-listo') enviar();
      if (ev.data && ev.data.tipo === 'amics-hecho') { aviso(ev.data.texto); setTimeout(() => caja.remove(), 6000) }
    });
    enviar();
  } catch (e) { aviso('No se pudo leer la federación: ' + (e.message || e)) }
})();
