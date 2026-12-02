# Socios · modo demo (sin base de datos)

El panel de socios funciona **sin Supabase**. Todo vive en el `localStorage`
del navegador y se carga con datos de ejemplo la primera vez.

## Cuentas de ejemplo

| Rol             | Correo                 | Contraseña     | Va a                  |
|-----------------|------------------------|----------------|-----------------------|
| Administrador   | admin@funnydance.mx    | admin123       | admin-horarios.html   |
| Super chambelán | super@funnydance.mx    | super123       | admin-horarios.html   |
| Chambelán       | carlos@funnydance.mx   | chambelan123   | mi-horario.html       |

También existen diego@, luis@ y mateo@funnydance.mx (misma contraseña de chambelán).
En el login hay botones para rellenar las cuentas con un toque.

## Estructura

```
socios/
├── index.html              → redirige al login
├── css/styles.css
├── js/
│   ├── supabase.js         → cliente LOCAL (mismo nombre y misma interfaz que el real)
│   ├── common.js           → días, horarios, escape de HTML, grid, avisos
│   ├── auth.js             → login / registro / logout / perfil
│   ├── guard.js            → exige sesión y rol por página (data-roles)
│   ├── login.js            → formularios de login y registro
│   ├── horario-admin.js    → panel admin (crear, editar, eliminar)
│   ├── horario-chambelan.js→ vista "Mi horario" (solo lectura)
│   └── clases-publico.js   → página pública de clases (sin cambios)
└── pages/  login · register · admin-horarios · mi-horario
```

`clases.html` (sitio público) lee `clases_publicas`, así que lo que se edita en
el panel admin aparece ahí. No hace falta tocar `clases.html`.

## Cosas útiles

- Restaurar datos de ejemplo: botón en el panel admin, o `supabaseClient.demo.reset()` en consola.
- Borrar todo: limpiar los datos del sitio en el navegador.
- Cada navegador/dispositivo tiene sus **propios** datos (no se comparten).

## Límites de la demo

- Las contraseñas están en texto plano en el navegador: **solo para demo**.
- No hay sincronización entre dispositivos ni usuarios reales.

## Cuando se venda

Volver a un backend real: restaurar el `supabase.js` original desde git, activar
**RLS** en las tablas `usuarios`, `horarios` y `clases_publicas`, y rotar la
anon key (estaba publicada en el repositorio). El resto del código no cambia,
porque usa la misma interfaz (`from().select().eq()`, `auth.*`).
