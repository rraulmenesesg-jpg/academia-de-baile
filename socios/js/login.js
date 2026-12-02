/* =====================================================================
   login.js — lógica de login.html y register.html
   ===================================================================== */
(function () {
  'use strict';

  var formLogin = document.getElementById('loginForm');
  var formRegistro = document.getElementById('registerForm');
  var errorBox = document.getElementById('formError');

  function mostrarError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = !msg;
  }

  function ocupado(form, si) {
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = si; btn.dataset.texto = btn.dataset.texto || btn.textContent; btn.textContent = si ? 'Un momento…' : btn.dataset.texto; }
  }

  /* ----- Login ----- */
  if (formLogin) {
    // Si ya hay sesión válida, ir directo a su panel
    obtenerPerfil().then(function (perfil) {
      if (!perfil) return;
      var destino = FDA.rutaPorRol(perfil.rol);
      if (destino !== 'login.html') window.location.replace(destino);
    });

    // Cuentas de demostración (clic para rellenar)
    var cont = document.getElementById('demoCuentas');
    if (cont && window.supabaseClient.demo) {
      window.supabaseClient.demo.cuentas().forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'demo-cuenta';
        b.innerHTML = '<b></b><span></span>';
        b.querySelector('b').textContent = c.etiqueta;
        b.querySelector('span').textContent = c.email;
        b.addEventListener('click', function () {
          document.getElementById('email').value = c.email;
          document.getElementById('password').value = c.password;
          mostrarError('');
          document.getElementById('password').focus();
        });
        cont.appendChild(b);
      });
    }

    formLogin.addEventListener('submit', async function (e) {
      e.preventDefault();
      mostrarError('');
      ocupado(formLogin, true);
      var r = await login(document.getElementById('email').value, document.getElementById('password').value);
      if (r.ok) {
        window.location.href = r.destino;
      } else {
        ocupado(formLogin, false);
        mostrarError(r.error);
      }
    });
  }

  /* ----- Registro ----- */
  if (formRegistro) {
    formRegistro.addEventListener('submit', async function (e) {
      e.preventDefault();
      mostrarError('');
      ocupado(formRegistro, true);
      var r = await registrar(
        document.getElementById('nombre').value,
        document.getElementById('email').value,
        document.getElementById('password').value
      );
      if (r.ok) {
        window.location.href = 'login.html';
      } else {
        ocupado(formRegistro, false);
        mostrarError(r.error);
      }
    });
  }
})();
