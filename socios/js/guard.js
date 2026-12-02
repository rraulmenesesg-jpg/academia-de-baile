/* =====================================================================
   guard.js — protege una página: exige sesión y (opcional) un rol.

   Uso (en el <head>, después de supabase.js, common.js y auth.js):
     <script src="../js/guard.js" data-roles="admin,super_chambelan"></script>

   Oculta la página hasta verificar. Expone window.fdaReady, una promesa
   que resuelve con el perfil del usuario (o null si fue redirigido).
   ===================================================================== */
(function () {
  'use strict';

  var script = document.currentScript;
  var roles = ((script && script.getAttribute('data-roles')) || '')
    .split(',')
    .map(function (s) { return s.trim(); })
    .filter(Boolean);

  document.documentElement.style.visibility = 'hidden';

  function irALogin() { window.location.replace('login.html'); return null; }

  window.fdaReady = (async function () {
    try {
      if (!window.supabaseClient) {
        console.error('El cliente de datos no está listo (revisa el orden de los scripts).');
        return irALogin();
      }

      var s = await window.supabaseClient.auth.getSession();
      if (!s.data || !s.data.session) return irALogin();

      var perfil = await obtenerPerfil();
      if (!perfil) {
        await window.supabaseClient.auth.signOut();
        return irALogin();
      }

      if (roles.length && roles.indexOf(perfil.rol) === -1) {
        window.location.replace(FDA.rutaPorRol(perfil.rol));
        return null;
      }

      document.documentElement.style.visibility = '';
      return perfil;
    } catch (e) {
      console.error('Error en guard:', e);
      return irALogin();
    }
  })();
})();
