/* =====================================================================
   auth.js — login, registro, logout y perfil del usuario actual
   Requiere: supabase.js y common.js cargados antes.
   ===================================================================== */

// Devuelve {id, email, nombre, rol} del usuario con sesión, o null
async function obtenerPerfil() {
  var sb = window.supabaseClient;
  var r = await sb.auth.getUser();
  var user = r.data && r.data.user;
  if (!user) return null;

  var p = await sb.from('usuarios').select('id, email, nombre, rol').eq('id', user.id).single();
  if (p.error || !p.data) return null;

  p.data.rol = String(p.data.rol || '').trim().toLowerCase();
  return p.data;
}

// Devuelve {ok:true, destino} o {ok:false, error}
async function login(email, password) {
  var sb = window.supabaseClient;
  var r = await sb.auth.signInWithPassword({ email: email, password: password });
  if (r.error) return { ok: false, error: 'Correo o contraseña incorrectos' };

  var perfil = await obtenerPerfil();
  if (!perfil) {
    await sb.auth.signOut();
    return { ok: false, error: 'No se encontró tu perfil. Contacta al administrador.' };
  }

  var destino = FDA.rutaPorRol(perfil.rol);
  if (destino === 'login.html') {
    await sb.auth.signOut();
    return { ok: false, error: 'Rol no reconocido: ' + perfil.rol };
  }
  return { ok: true, destino: destino };
}

// Devuelve {ok:true} o {ok:false, error}
async function registrar(nombre, email, password) {
  var r = await window.supabaseClient.auth.signUp({
    email: email,
    password: password,
    options: { data: { nombre: nombre } }
  });
  if (r.error) return { ok: false, error: r.error.message };
  return { ok: true };
}

async function logout() {
  await window.supabaseClient.auth.signOut();
  window.location.href = 'login.html';
}
