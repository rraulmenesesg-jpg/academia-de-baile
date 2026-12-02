/* =====================================================================
   horario-chambelan.js — vista "Mi horario" (solo lectura)
   ===================================================================== */
(function () {
  'use strict';

  var esc = FDA.esc;

  function renderCelda(ev) {
    return '<strong>' + esc(ev.quinceanera) + '</strong>' +
      (ev.sede ? '<small>' + esc(ev.sede) + '</small>' : '') +
      (ev.notas ? '<small>' + esc(ev.notas) + '</small>' : '');
  }

  function indiceDia(d) {
    for (var i = 0; i < FDA.DIAS.length; i++) if (FDA.normDia(FDA.DIAS[i]) === FDA.normDia(d)) return i;
    return 99;
  }
  function indiceHora(h) {
    for (var i = 0; i < FDA.HORARIOS.length; i++) if (FDA.HORARIOS[i].inicio === h) return i;
    return 99;
  }
  function rangoHora(h) {
    for (var i = 0; i < FDA.HORARIOS.length; i++) {
      if (FDA.HORARIOS[i].inicio === h) return FDA.HORARIOS[i].inicio + ' - ' + FDA.HORARIOS[i].fin;
    }
    return h;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    var perfil = await window.fdaReady;
    if (!perfil) return;

    var contenedor = document.getElementById('horario-container');
    document.getElementById('saludo').textContent = 'Hola, ' + (perfil.nombre || perfil.email);
    contenedor.innerHTML = '<p class="cargando">Cargando tu horario…</p>';

    var r = await window.supabaseClient
      .from('horarios')
      .select('id, dia, hora_inicio, quinceanera, sede, notas')
      .eq('chambelan_email', perfil.email);

    if (r.error) {
      contenedor.innerHTML = '<p class="cargando error">No se pudo cargar tu horario.</p>';
      return;
    }

    var eventos = r.data;
    document.getElementById('statTotal').textContent = eventos.length;

    var sedes = {};
    eventos.forEach(function (e) { if (e.sede) sedes[e.sede] = true; });
    document.getElementById('statSedes').textContent = Object.keys(sedes).length;

    contenedor.innerHTML = FDA.construirGrid(eventos, renderCelda, false);

    var lista = document.getElementById('lista-eventos');
    if (!eventos.length) {
      lista.innerHTML = '<li class="vacio">Todavía no tienes ensayos asignados esta semana.</li>';
      return;
    }
    lista.innerHTML = eventos.slice().sort(function (a, b) {
      return indiceDia(a.dia) - indiceDia(b.dia) || indiceHora(a.hora_inicio) - indiceHora(b.hora_inicio);
    }).map(function (e) {
      return '<li><div><strong>' + esc(e.quinceanera) + '</strong>' +
        (e.notas ? '<small>' + esc(e.notas) + '</small>' : '') + '</div>' +
        '<div class="cuando"><span>' + esc(e.dia) + ' · ' + esc(rangoHora(e.hora_inicio)) + '</span>' +
        (e.sede ? '<small>' + esc(e.sede) + '</small>' : '') + '</div></li>';
    }).join('');
  });
})();
