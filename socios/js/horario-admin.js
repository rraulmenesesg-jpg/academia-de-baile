/* =====================================================================
   horario-admin.js — panel de administración de horarios
   Pestañas: Chambelanes (tabla "horarios") y Clases públicas
   ("clases_publicas"). Clic en una celda vacía = nuevo evento ahí;
   clic en una celda con evento = editar / eliminar.
   ===================================================================== */
(function () {
  'use strict';

  var sb = window.supabaseClient;
  var esc = FDA.esc;

  var TABLAS = { chambelanes: 'horarios', clases: 'clases_publicas' };

  var state = {
    tab: 'chambelanes',
    editando: null,        // id del evento que se edita (null = nuevo)
    horarios: [],
    clases: [],
    chambelanes: []
  };

  var modal, modalEl;

  function $(id) { return document.getElementById(id); }

  function nombreChambelan(email) {
    if (!email) return null;
    for (var i = 0; i < state.chambelanes.length; i++) {
      if (state.chambelanes[i].email === email) return state.chambelanes[i].nombre || email;
    }
    return email;
  }

  /* ---------------- carga de datos ---------------- */
  async function recargar() {
    var r = await Promise.all([
      sb.from('usuarios').select('email, nombre, rol').order('nombre'),
      sb.from('horarios').select('id, dia, hora_inicio, quinceanera, sede, notas, chambelan_email'),
      sb.from('clases_publicas').select('id, dia, hora_inicio, nombre_clase, sede, notas')
    ]);

    var fallo = r.filter(function (x) { return x.error; })[0];
    if (fallo) {
      console.error(fallo.error);
      FDA.toast('No se pudieron cargar los datos', 'error');
      return;
    }

    state.chambelanes = r[0].data.filter(function (u) { return u.rol !== 'admin'; });
    state.horarios = r[1].data;
    state.clases = r[2].data;

    pintarSelectChambelanes();
    pintarGrids();
    pintarStats();
  }

  /* ---------------- pintado ---------------- */
  function celdaChambelan(ev) {
    var nombre = nombreChambelan(ev.chambelan_email);
    return '<strong>' + esc(ev.quinceanera) + '</strong>' +
      (ev.sede ? '<small>' + esc(ev.sede) + '</small>' : '') +
      (ev.notas ? '<small>' + esc(ev.notas) + '</small>' : '') +
      (nombre ? '<span class="chip">' + esc(nombre) + '</span>' : '<span class="chip chip-alerta">Sin chambelán</span>');
  }

  function celdaClase(c) {
    return '<strong>' + esc(c.nombre_clase) + '</strong>' +
      (c.sede ? '<small>' + esc(c.sede) + '</small>' : '') +
      (c.notas ? '<small>' + esc(c.notas) + '</small>' : '');
  }

  function pintarGrids() {
    $('grid-chambelanes').innerHTML = FDA.construirGrid(state.horarios, celdaChambelan, true);
    $('grid-clases').innerHTML = FDA.construirGrid(state.clases, celdaClase, true);
  }

  function pintarStats() {
    $('statEventos').textContent = state.horarios.length;
    $('statClases').textContent = state.clases.length;
    $('statChambelanes').textContent = state.chambelanes.length;
    $('statSinAsignar').textContent = state.horarios.filter(function (e) { return !e.chambelan_email; }).length;
  }

  function pintarSelectChambelanes() {
    var sel = $('modalChambelan');
    var actual = sel.value;
    sel.innerHTML = '';
    var vacio = document.createElement('option');
    vacio.value = '';
    vacio.textContent = '-- Sin asignar --';
    sel.appendChild(vacio);
    state.chambelanes.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.email;
      o.textContent = c.nombre || c.email;
      sel.appendChild(o);
    });
    sel.value = actual;
  }

  /* ---------------- modal ---------------- */
  function diaCanonico(d) {
    for (var i = 0; i < FDA.DIAS.length; i++) if (FDA.normDia(FDA.DIAS[i]) === FDA.normDia(d)) return FDA.DIAS[i];
    return FDA.DIAS[0];
  }

  function ajustarModalSegunPestana() {
    var esCh = state.tab === 'chambelanes';
    $('grupoChambelanes').classList.toggle('d-none', !esCh);
    $('grupoChambelanes2').classList.toggle('d-none', !esCh);
    $('grupoClases').classList.toggle('d-none', esCh);
  }

  function mostrarErrorModal(msg) {
    var box = $('modalError');
    box.textContent = msg || '';
    box.classList.toggle('d-none', !msg);
  }

  function abrirModal(opts) {
    var esCh = state.tab === 'chambelanes';
    var lista = esCh ? state.horarios : state.clases;
    var ev = opts.id ? lista.filter(function (x) { return String(x.id) === String(opts.id); })[0] : null;

    state.editando = ev ? ev.id : null;
    mostrarErrorModal('');
    ajustarModalSegunPestana();

    $('modalTitle').textContent = ev ? 'Editar evento' : 'Nuevo evento';
    $('btnEliminar').classList.toggle('d-none', !ev);

    $('modalDia').value = diaCanonico(ev ? ev.dia : (opts.dia || 'Lunes'));
    $('modalHora').value = ev ? ev.hora_inicio : (opts.hora || '1:00');
    $('modalSede').value = ev ? (ev.sede || '') : '';
    $('modalNotas').value = ev ? (ev.notas || '') : '';
    $('modalQuinceanera').value = ev && esCh ? (ev.quinceanera || '') : '';
    $('modalChambelan').value = ev && esCh ? (ev.chambelan_email || '') : '';
    $('modalNombreClase').value = ev && !esCh ? (ev.nombre_clase || '') : '';

    modal.show();
  }

  async function guardar() {
    var esCh = state.tab === 'chambelanes';
    var tabla = TABLAS[state.tab];

    var datos = {
      dia: $('modalDia').value,
      hora_inicio: $('modalHora').value,
      sede: $('modalSede').value.trim() || null,
      notas: $('modalNotas').value.trim() || null
    };

    if (esCh) {
      datos.quinceanera = $('modalQuinceanera').value.trim();
      datos.chambelan_email = $('modalChambelan').value || null;
      if (!datos.quinceanera) return mostrarErrorModal('El nombre de la quinceañera es obligatorio.');
    } else {
      datos.nombre_clase = $('modalNombreClase').value.trim();
      if (!datos.nombre_clase) return mostrarErrorModal('El nombre de la clase es obligatorio.');
    }

    // Una celda solo muestra un evento: evitamos que uno tape a otro
    var lista = esCh ? state.horarios : state.clases;
    var choque = lista.filter(function (x) {
      return FDA.normDia(x.dia) === FDA.normDia(datos.dia) &&
             x.hora_inicio === datos.hora_inicio &&
             String(x.id) !== String(state.editando);
    })[0];
    if (choque) return mostrarErrorModal('Ya hay un evento en ese día y horario. Edítalo o elige otro horario.');

    var res = state.editando != null
      ? await sb.from(tabla).update(datos).eq('id', state.editando)
      : await sb.from(tabla).insert(datos);

    if (res.error) {
      console.error(res.error);
      return mostrarErrorModal('No se pudo guardar. Intenta de nuevo.');
    }

    modal.hide();
    state.editando = null;
    FDA.toast('Guardado');
    await recargar();
  }

  async function eliminar() {
    if (state.editando == null) return;
    if (!window.confirm('¿Eliminar este evento?')) return;

    var res = await sb.from(TABLAS[state.tab]).delete().eq('id', state.editando);
    if (res.error) {
      console.error(res.error);
      return mostrarErrorModal('No se pudo eliminar.');
    }
    modal.hide();
    state.editando = null;
    FDA.toast('Evento eliminado');
    await recargar();
  }

  /* ---------------- eventos ---------------- */
  function alClickCelda(e) {
    var celda = e.target.closest('.celda.editable');
    if (!celda) return;
    abrirModal({ id: celda.getAttribute('data-id'), dia: celda.getAttribute('data-dia'), hora: celda.getAttribute('data-hora') });
  }

  document.addEventListener('DOMContentLoaded', async function () {
    var perfil = await window.fdaReady;
    if (!perfil) return;

    $('nombreUsuario').textContent = perfil.nombre || perfil.email;

    modalEl = $('eventoModal');
    modal = new bootstrap.Modal(modalEl);

    document.querySelectorAll('#adminTabs [data-bs-toggle="tab"]').forEach(function (btn) {
      btn.addEventListener('shown.bs.tab', function (e) {
        state.tab = e.target.getAttribute('data-tab');
      });
    });

    $('adminTabContent').addEventListener('click', alClickCelda);
    $('adminTabContent').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.classList && e.target.classList.contains('editable')) { e.preventDefault(); alClickCelda(e); }
      }
    });

    $('btnNuevo').addEventListener('click', function () { abrirModal({}); });
    $('btnGuardar').addEventListener('click', guardar);
    $('btnEliminar').addEventListener('click', eliminar);

    $('btnReset').addEventListener('click', async function () {
      if (!window.confirm('Esto borra los cambios y vuelve a los datos de ejemplo. ¿Continuar?')) return;
      sb.demo.reset();
      FDA.toast('Datos de ejemplo restaurados');
      await recargar();
    });

    await recargar();
  });
})();
