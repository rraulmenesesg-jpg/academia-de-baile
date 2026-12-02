/* =====================================================================
   common.js — constantes y utilidades compartidas del panel de socios
   (antes estaban copiadas en cada archivo)
   ===================================================================== */
var FDA = (function () {
  'use strict';

  var DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

  var HORARIOS = [
    { clave: '1300', inicio: '1:00', fin: '2:30' },
    { clave: '1430', inicio: '2:30', fin: '4:00' },
    { clave: '1600', inicio: '4:00', fin: '5:30' },
    { clave: '1730', inicio: '5:30', fin: '7:00' },
    { clave: '1900', inicio: '7:00', fin: '8:30' },
    { clave: '2030', inicio: '8:30', fin: '9:30' }
  ];

  // "Miércoles" y "miercoles" se tratan igual
  function normDia(d) {
    return String(d == null ? '' : d).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  // Escapa texto antes de meterlo en innerHTML (evita XSS)
  function esc(v) {
    var mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return mapa[c]; });
  }

  function rutaPorRol(rol) {
    rol = String(rol || '').trim().toLowerCase();
    if (rol === 'admin' || rol === 'super_chambelan') return 'admin-horarios.html';
    if (rol === 'chambelan') return 'mi-horario.html';
    return 'login.html';
  }

  function toast(mensaje, tipo) {
    var t = document.createElement('div');
    t.className = 'fda-toast' + (tipo === 'error' ? ' error' : '');
    t.setAttribute('role', 'status');
    t.textContent = mensaje;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2600);
  }

  /**
   * Dibuja la cuadrícula semanal (días × horarios).
   * items:      filas con {dia, hora_inicio, id, ...}
   * renderItem: función(item) → HTML (el contenido ya debe venir escapado)
   * editable:   true en el panel de admin (celdas clicables, con "+")
   */
  function construirGrid(items, renderItem, editable) {
    var html = '<div class="celda-esquina"></div>';
    DIAS.forEach(function (d) { html += '<div class="dia">' + d + '</div>'; });

    HORARIOS.forEach(function (h) {
      html += '<div class="hora">' + h.inicio + ' - ' + h.fin + '</div>';
      DIAS.forEach(function (d) {
        var it = items.filter(function (x) {
          return normDia(x.dia) === normDia(d) && x.hora_inicio === h.inicio;
        })[0];

        var attrs = '';
        if (editable) {
          attrs = ' data-dia="' + d + '" data-hora="' + h.inicio + '" data-id="' + (it ? esc(it.id) : '') + '"' +
                  ' role="button" tabindex="0" aria-label="' + d + ' ' + h.inicio + (it ? ' (editar)' : ' (agregar)') + '"';
        }
        var contenido = it ? renderItem(it) : (editable ? '<span class="celda-add" aria-hidden="true">+</span>' : '');
        html += '<div class="celda' + (it ? ' has-event' : '') + (editable ? ' editable' : '') + '"' + attrs + '>' + contenido + '</div>';
      });
    });

    return '<div class="horario' + (editable ? '' : ' horario-readonly') + '">' + html + '</div>';
  }

  return {
    DIAS: DIAS,
    HORARIOS: HORARIOS,
    normDia: normDia,
    esc: esc,
    rutaPorRol: rutaPorRol,
    toast: toast,
    construirGrid: construirGrid
  };
})();
