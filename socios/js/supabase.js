/* =====================================================================
   supabase.js  ·  MODO DEMO (sin base de datos real, sin costos)
   ---------------------------------------------------------------------
   Este archivo REEMPLAZA la conexión a Supabase mientras el proyecto
   está en pausa. Expone `window.supabaseClient` con la misma forma que
   el cliente real (from().select().eq()..., auth.signInWithPassword...),
   así que el resto del código no sabe que no hay servidor.

   - Los datos viven en localStorage del navegador ("cache").
   - Se cargan datos de ejemplo la primera vez (usuarios, horarios, clases).
   - Para volver a los datos de ejemplo: supabaseClient.demo.reset()
     (el panel de admin tiene un botón para eso).

   ⚠ SOLO DEMO: las contraseñas de ejemplo están en texto plano en el
   navegador. Cuando se venda el sistema, volver al cliente real de
   Supabase (con RLS activado) o a un backend propio.
   ===================================================================== */
(function () {
  'use strict';

  var SEED_VERSION = 1;
  var DB_KEY = 'fda_demo:db:v' + SEED_VERSION;
  var SESSION_KEY = 'fda_demo:session';
  var SESSION_HORAS = 8;

  /* ---------- almacenamiento: localStorage con respaldo en memoria ---------- */
  var memoria = {};
  var store = {
    get: function (k) {
      try { return window.localStorage.getItem(k); }
      catch (e) { return Object.prototype.hasOwnProperty.call(memoria, k) ? memoria[k] : null; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem(k, v); } catch (e) { memoria[k] = v; }
    },
    del: function (k) {
      try { window.localStorage.removeItem(k); } catch (e) { delete memoria[k]; }
    }
  };

  /* ---------- datos de ejemplo ---------- */
  var ETIQUETAS_ROL = { admin: 'Administrador', super_chambelan: 'Super chambelán', chambelan: 'Chambelán' };

  var USUARIOS_SEED = [
    { id: 'u-1', email: 'admin@funnydance.mx',  password: 'admin123',     nombre: 'Administrador',    rol: 'admin' },
    { id: 'u-2', email: 'super@funnydance.mx',  password: 'super123',     nombre: 'Andrés Maestro',   rol: 'super_chambelan' },
    { id: 'u-3', email: 'carlos@funnydance.mx', password: 'chambelan123', nombre: 'Carlos Ramírez',   rol: 'chambelan' },
    { id: 'u-4', email: 'diego@funnydance.mx',  password: 'chambelan123', nombre: 'Diego Hernández',  rol: 'chambelan' },
    { id: 'u-5', email: 'luis@funnydance.mx',   password: 'chambelan123', nombre: 'Luis Ortega',      rol: 'chambelan' },
    { id: 'u-6', email: 'mateo@funnydance.mx',  password: 'chambelan123', nombre: 'Mateo Flores',     rol: 'chambelan' }
  ];

  var CUENTAS_DEMO = USUARIOS_SEED.slice(0, 3).map(function (u) {
    return { etiqueta: ETIQUETAS_ROL[u.rol], email: u.email, password: u.password, nombre: u.nombre };
  });

  function ev(dia, hora, quince, sede, notas, chambelan) {
    return { dia: dia, hora_inicio: hora, quinceanera: quince, sede: sede, notas: notas, chambelan_email: chambelan };
  }
  function cl(dia, hora, nombre, sede, notas) {
    return { dia: dia, hora_inicio: hora, nombre_clase: nombre, sede: sede, notas: notas };
  }

  var HORARIOS_SEED = [
    ev('Lunes',     '4:00', 'Valeria Sánchez',   'Axapusco',            'Ensayo de vals',          'carlos@funnydance.mx'),
    ev('Lunes',     '7:00', 'Ximena Torres',     'Santa María Actipac', 'Sorpresa familiar',       'diego@funnydance.mx'),
    ev('Martes',    '5:30', 'Camila Reyes',      'Otumba',              'Coreografía de entrada',  'carlos@funnydance.mx'),
    ev('Martes',    '8:30', 'Regina Morales',    'Axapusco',            'Prueba de vestuario',     'luis@funnydance.mx'),
    ev('Miércoles', '2:30', 'Sofía Calderón',    'Axapusco',            'Ensayo general',          'mateo@funnydance.mx'),
    ev('Miércoles', '7:00', 'Daniela Cruz',      'Otumba',              'Vals + sorpresa',         'diego@funnydance.mx'),
    ev('Jueves',    '4:00', 'Fernanda Ibarra',   'Santa María Actipac', 'Primer montaje',          'luis@funnydance.mx'),
    ev('Jueves',    '5:30', 'Mariana Lozano',    'Axapusco',            'Ensayo con chambelanes',  'carlos@funnydance.mx'),
    ev('Viernes',   '1:00', 'Paola Mendoza',     'Axapusco',            'Repaso de pasos',         'mateo@funnydance.mx'),
    ev('Viernes',   '5:30', 'Andrea Navarro',    'Otumba',              'Ensayo de vals',          null),
    ev('Viernes',   '7:00', 'Isabella Vargas',   'Axapusco',            'Montaje',                 'carlos@funnydance.mx')
  ];

  // Coincide con la tabla estática de clases.html
  var CLASES_SEED = [
    cl('Lunes',     '4:00', 'F.D. Kits',            'Axapusco',            'Niños de 5 a 13 años'),
    cl('Martes',    '4:00', 'F.D. Santa María',     'Santa María Actipac', 'Nivel básico'),
    cl('Miércoles', '4:00', 'F.D. Kits',            'Axapusco',            'Niños de 5 a 13 años'),
    cl('Jueves',    '4:00', 'F.D. Santa María',     'Santa María Actipac', 'Nivel básico'),
    cl('Viernes',   '4:00', 'F.D. Kits',            'Axapusco',            'Niños de 5 a 13 años'),
    cl('Lunes',     '5:30', 'F.D. Axapusco',        'Axapusco',            'Rutina / intermedio'),
    cl('Martes',    '5:30', 'F.D. Otumba',          'Otumba',              'Rutina / intermedio'),
    cl('Miércoles', '5:30', 'F.D. Axapusco',        'Axapusco',            'Rutina / intermedio'),
    cl('Jueves',    '5:30', 'F.D. Otumba',          'Otumba',              'Rutina / intermedio'),
    cl('Viernes',   '5:30', 'F.D. Axapusco',        'Axapusco',            'Rutina / intermedio'),
    cl('Viernes',   '7:00', 'Clase de Montaje',     'Axapusco',            'Coreografías para eventos')
  ];

  function conIds(lista) {
    return lista.map(function (r, i) {
      var o = {}; for (var k in r) o[k] = r[k];
      o.id = i + 1;
      o.created_at = new Date().toISOString();
      return o;
    });
  }

  function crearSeed() {
    return {
      tables: {
        usuarios: USUARIOS_SEED.map(function (u) { var o = {}; for (var k in u) o[k] = u[k]; return o; }),
        horarios: conIds(HORARIOS_SEED),
        clases_publicas: conIds(CLASES_SEED)
      },
      seq: { usuarios: USUARIOS_SEED.length, horarios: HORARIOS_SEED.length, clases_publicas: CLASES_SEED.length }
    };
  }

  /* ---------- carga / guardado ---------- */
  function guardar(db) { store.set(DB_KEY, JSON.stringify(db)); }

  function cargar() {
    var raw = store.get(DB_KEY);
    if (raw) {
      try {
        var db = JSON.parse(raw);
        if (db && db.tables && db.seq) return db;
      } catch (e) { /* datos corruptos → se vuelve a sembrar */ }
    }
    var fresco = crearSeed();
    guardar(fresco);
    return fresco;
  }

  function siguienteId(db, tabla) {
    db.seq[tabla] = (db.seq[tabla] || 0) + 1;
    return tabla === 'usuarios' ? 'u-' + db.seq[tabla] : db.seq[tabla];
  }

  /* ---------- constructor de consultas (imita a supabase-js) ---------- */
  function Query(tabla) {
    this._tabla = tabla;
    this._op = 'select';
    this._cols = '*';
    this._filtros = [];
    this._orden = null;
    this._limite = null;
    this._single = false;
    this._maybe = false;
    this._payload = null;
    this._devuelve = false;
  }

  Query.prototype.select = function (cols) {
    this._cols = cols || '*';
    if (this._op !== 'select') this._devuelve = true;
    return this;
  };
  Query.prototype.insert = function (filas) { this._op = 'insert'; this._payload = filas; return this; };
  Query.prototype.update = function (cambios) { this._op = 'update'; this._payload = cambios; return this; };
  Query.prototype.delete = function () { this._op = 'delete'; return this; };
  Query.prototype.eq = function (col, val) {
    this._filtros.push(function (r) { return String(r[col]) === String(val); });
    return this;
  };
  Query.prototype.order = function (col, opts) {
    this._orden = { col: col, asc: !(opts && opts.ascending === false) };
    return this;
  };
  Query.prototype.limit = function (n) { this._limite = n; return this; };
  Query.prototype.single = function () { this._single = true; return this; };
  Query.prototype.maybeSingle = function () { this._single = true; this._maybe = true; return this; };

  Query.prototype.then = function (ok, fail) {
    var self = this;
    return Promise.resolve().then(function () { return self._ejecutar(); }).then(ok, fail);
  };

  Query.prototype._proyectar = function (fila) {
    var salida = {};
    var esUsuarios = this._tabla === 'usuarios';
    if (this._cols === '*') {
      Object.keys(fila).forEach(function (k) {
        if (!(esUsuarios && k === 'password')) salida[k] = fila[k];
      });
    } else {
      this._cols.split(',').forEach(function (c) {
        c = c.trim();
        if (!c || (esUsuarios && c === 'password')) return;
        if (Object.prototype.hasOwnProperty.call(fila, c)) salida[c] = fila[c];
      });
    }
    return salida;
  };

  Query.prototype._ejecutar = function () {
    var self = this;
    try {
      var db = cargar();
      var filas = db.tables[this._tabla];
      if (!filas) return { data: null, error: { message: 'La tabla "' + this._tabla + '" no existe', code: '42P01' } };

      if (this._tabla === 'usuarios' && this._op !== 'select') {
        return { data: null, error: { message: 'usuarios solo se modifica mediante auth', code: '42501' } };
      }

      var coincide = function (r) { return self._filtros.every(function (f) { return f(r); }); };
      var resultado;

      if (this._op === 'select') {
        resultado = filas.filter(coincide);
        if (this._orden) {
          var col = this._orden.col, asc = this._orden.asc;
          resultado.sort(function (a, b) {
            var x = a[col], y = b[col];
            if (x == null) return 1;
            if (y == null) return -1;
            var c = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x).localeCompare(String(y), 'es');
            return asc ? c : -c;
          });
        }
        if (this._limite != null) resultado = resultado.slice(0, this._limite);

      } else if (this._op === 'insert') {
        var lista = Array.isArray(this._payload) ? this._payload : [this._payload];
        resultado = lista.map(function (item) {
          var fila = {};
          for (var k in item) fila[k] = item[k];
          fila.id = siguienteId(db, self._tabla);
          fila.created_at = new Date().toISOString();
          filas.push(fila);
          return fila;
        });
        guardar(db);

      } else if (this._op === 'update') {
        if (!this._filtros.length) return { data: null, error: { message: 'update requiere un filtro', code: '21000' } };
        resultado = filas.filter(coincide);
        resultado.forEach(function (r) {
          var id = r.id;
          for (var k in self._payload) r[k] = self._payload[k];
          r.id = id;
        });
        guardar(db);

      } else { // delete
        if (!this._filtros.length) return { data: null, error: { message: 'delete requiere un filtro', code: '21000' } };
        resultado = filas.filter(coincide);
        db.tables[this._tabla] = filas.filter(function (r) { return !coincide(r); });
        guardar(db);
      }

      if (this._op !== 'select' && !this._devuelve) return { data: null, error: null };

      var data = resultado.map(function (r) { return self._proyectar(r); });

      if (this._single) {
        if (data.length === 1) return { data: data[0], error: null };
        if (data.length === 0 && this._maybe) return { data: null, error: null };
        return { data: null, error: { message: 'Se esperaba exactamente una fila y se obtuvieron ' + data.length, code: 'PGRST116' } };
      }
      return { data: data, error: null };

    } catch (e) {
      return { data: null, error: { message: String(e && e.message || e) } };
    }
  };

  /* ---------- autenticación local ---------- */
  function usuarioPublico(u) {
    return { id: u.id, email: u.email, user_metadata: { nombre: u.nombre } };
  }

  function leerSesion() {
    var raw = store.get(SESSION_KEY);
    if (!raw) return null;
    try {
      var s = JSON.parse(raw);
      if (s && s.user_id && s.exp > Date.now()) return s;
    } catch (e) { /* sesión inválida */ }
    store.del(SESSION_KEY);
    return null;
  }

  function buscarUsuarioPorId(db, id) {
    return db.tables.usuarios.filter(function (u) { return u.id === id; })[0] || null;
  }

  var auth = {
    signInWithPassword: function (cred) {
      return Promise.resolve().then(function () {
        var db = cargar();
        var email = String((cred && cred.email) || '').trim().toLowerCase();
        var u = db.tables.usuarios.filter(function (x) { return x.email.toLowerCase() === email; })[0];
        if (!u || u.password !== (cred && cred.password)) {
          return { data: { user: null, session: null }, error: { message: 'Invalid login credentials', status: 400 } };
        }
        var s = { user_id: u.id, exp: Date.now() + SESSION_HORAS * 3600 * 1000 };
        store.set(SESSION_KEY, JSON.stringify(s));
        return { data: { user: usuarioPublico(u), session: { user: usuarioPublico(u), expires_at: s.exp } }, error: null };
      });
    },

    signUp: function (cred) {
      return Promise.resolve().then(function () {
        var db = cargar();
        var email = String((cred && cred.email) || '').trim().toLowerCase();
        var password = String((cred && cred.password) || '');
        var nombre = String((cred && cred.options && cred.options.data && cred.options.data.nombre) || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return { data: { user: null }, error: { message: 'Correo no válido' } };
        }
        if (password.length < 6) {
          return { data: { user: null }, error: { message: 'La contraseña debe tener al menos 6 caracteres' } };
        }
        var existe = db.tables.usuarios.some(function (x) { return x.email.toLowerCase() === email; });
        if (existe) return { data: { user: null }, error: { message: 'Ese correo ya está registrado' } };

        var u = {
          id: siguienteId(db, 'usuarios'),
          email: email,
          password: password,
          nombre: nombre || email.split('@')[0],
          rol: 'chambelan'
        };
        db.tables.usuarios.push(u);
        guardar(db);
        return { data: { user: usuarioPublico(u) }, error: null };
      });
    },

    getSession: function () {
      return Promise.resolve().then(function () {
        var s = leerSesion();
        if (!s) return { data: { session: null }, error: null };
        var u = buscarUsuarioPorId(cargar(), s.user_id);
        if (!u) { store.del(SESSION_KEY); return { data: { session: null }, error: null }; }
        return { data: { session: { user: usuarioPublico(u), expires_at: s.exp } }, error: null };
      });
    },

    getUser: function () {
      return Promise.resolve().then(function () {
        var s = leerSesion();
        var u = s ? buscarUsuarioPorId(cargar(), s.user_id) : null;
        return { data: { user: u ? usuarioPublico(u) : null }, error: null };
      });
    },

    signOut: function () {
      return Promise.resolve().then(function () { store.del(SESSION_KEY); return { error: null }; });
    }
  };

  /* ---------- utilidades de demo ---------- */
  var demo = {
    reset: function () { guardar(crearSeed()); },
    cuentas: function () { return CUENTAS_DEMO.map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; return o; }); }
  };

  window.supabaseClient = {
    from: function (tabla) { return new Query(tabla); },
    auth: auth,
    demo: demo
  };
  window.FDA_DEMO = true;

  cargar(); // siembra los datos la primera vez
  if (window.console) console.log('[FDA] Modo demo: datos locales, sin Supabase.');
})();
