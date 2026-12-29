/* ==========================================================================
   demo-db.ts — Cliente local en localStorage (v2 con migración desde v1)
   Soporta: gestión de usuarios, roles, múltiples chambelanes, eventos XV
   completos (fecha real, hora, lugar, teléfono, estado), perfil y contraseñas.
   ========================================================================== */

import { addDaysIso } from './schedule';

export type Rol = 'admin' | 'super_chambelan' | 'chambelan';
export type EstadoEvento = 'pendiente' | 'confirmado' | 'realizado';

export interface Usuario {
  id: string;
  email: string;
  password?: string;
  nombre: string;
  rol: Rol;
  telefono: string | null;
  avatar_url: string | null;
  activo: boolean;
  created_at: string;
}

export interface HorarioEvento {
  id: number;
  dia: string;
  hora_inicio: string;
  quinceanera: string;
  sede: string | null;
  notas: string | null;
  chambelanes: string[];
  fecha_evento: string;
  hora_evento: string;
  lugar_evento: string | null;
  telefono_familia: string | null;
  estado: EstadoEvento;
  created_at?: string;
}

export interface ClasePublica {
  id: number;
  dia: string;
  hora_inicio: string;
  nombre_clase: string;
  sede: string | null;
  notas: string | null;
  created_at?: string;
}

export interface CuentaDemo {
  etiqueta: string;
  email: string;
  password: string;
  nombre: string;
}

interface DemoDbV2 {
  version: 2;
  tables: {
    usuarios: Required<Usuario>[];
    horarios: HorarioEvento[];
    clases_publicas: ClasePublica[];
  };
  seq: {
    usuarios: number;
    horarios: number;
    clases_publicas: number;
  };
}

interface LegacyUsuarioV1 {
  id: string;
  email: string;
  password: string;
  nombre: string;
  rol: Rol;
}

interface LegacyHorarioV1 {
  id: number;
  dia: string;
  hora_inicio: string;
  quinceanera: string;
  sede: string | null;
  notas: string | null;
  chambelan_email: string | null;
  created_at?: string;
}

const DB_KEY_V1 = 'fda_demo:db:v1';
const DB_KEY_V2 = 'fda_demo:db:v2';
const SESSION_KEY = 'fda_demo:session';
const SESSION_HORAS = 8;

export const ETIQUETAS_ROL: Record<Rol, string> = {
  admin: 'Administrador',
  super_chambelan: 'Super chambelán',
  chambelan: 'Chambelán'
};

export const ETIQUETAS_ESTADO: Record<EstadoEvento, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  realizado: 'Realizado'
};

function buildUsuariosSeed(nowIso: string): Required<Usuario>[] {
  return [
    { id: 'u-1', email: 'admin@funnydance.mx', password: 'admin123', nombre: 'Administrador', rol: 'admin', telefono: '55 1000 0001', avatar_url: null, activo: true, created_at: nowIso },
    { id: 'u-2', email: 'super@funnydance.mx', password: 'super123', nombre: 'Andrés Maestro', rol: 'super_chambelan', telefono: '55 1000 0002', avatar_url: null, activo: true, created_at: nowIso },
    { id: 'u-3', email: 'carlos@funnydance.mx', password: 'chambelan123', nombre: 'Carlos Ramírez', rol: 'chambelan', telefono: '55 1000 0003', avatar_url: null, activo: true, created_at: nowIso },
    { id: 'u-4', email: 'diego@funnydance.mx', password: 'chambelan123', nombre: 'Diego Hernández', rol: 'chambelan', telefono: '55 1000 0004', avatar_url: null, activo: true, created_at: nowIso },
    { id: 'u-5', email: 'luis@funnydance.mx', password: 'chambelan123', nombre: 'Luis Ortega', rol: 'chambelan', telefono: '55 1000 0005', avatar_url: null, activo: true, created_at: nowIso },
    { id: 'u-6', email: 'mateo@funnydance.mx', password: 'chambelan123', nombre: 'Mateo Flores', rol: 'chambelan', telefono: '55 1000 0006', avatar_url: null, activo: true, created_at: nowIso }
  ];
}

function buildHorariosSeed(nowIso: string): HorarioEvento[] {
  const base: Array<Omit<HorarioEvento, 'id' | 'created_at'>> = [
    { dia: 'Lunes', hora_inicio: '4:00', quinceanera: 'Valeria Sánchez', sede: 'Axapusco', notas: 'Ensayo de vals', chambelanes: ['carlos@funnydance.mx'], fecha_evento: addDaysIso(5), hora_evento: '19:00', lugar_evento: 'Salón Los Arcos, Axapusco', telefono_familia: '55 4120 1101', estado: 'confirmado' },
    { dia: 'Lunes', hora_inicio: '7:00', quinceanera: 'Ximena Torres', sede: 'Santa María Actipac', notas: 'Sorpresa familiar', chambelanes: ['diego@funnydance.mx'], fecha_evento: addDaysIso(12), hora_evento: '18:30', lugar_evento: 'Salón Jardín Actipac', telefono_familia: '55 4120 1102', estado: 'confirmado' },
    { dia: 'Martes', hora_inicio: '5:30', quinceanera: 'Camila Reyes', sede: 'Otumba', notas: 'Coreografía de entrada', chambelanes: ['carlos@funnydance.mx'], fecha_evento: addDaysIso(18), hora_evento: '20:00', lugar_evento: 'Hacienda San Marcos, Otumba', telefono_familia: '55 4120 1103', estado: 'pendiente' },
    { dia: 'Martes', hora_inicio: '8:30', quinceanera: 'Regina Morales', sede: 'Axapusco', notas: 'Prueba de vestuario', chambelanes: ['luis@funnydance.mx'], fecha_evento: addDaysIso(9), hora_evento: '19:30', lugar_evento: 'Salón Mirador Centro', telefono_familia: '55 4120 1104', estado: 'confirmado' },
    { dia: 'Miércoles', hora_inicio: '2:30', quinceanera: 'Sofía Calderón', sede: 'Axapusco', notas: 'Ensayo general', chambelanes: ['mateo@funnydance.mx'], fecha_evento: addDaysIso(2), hora_evento: '17:30', lugar_evento: 'Domicilio Av. Hidalgo #42', telefono_familia: '55 4120 1105', estado: 'confirmado' },
    { dia: 'Miércoles', hora_inicio: '7:00', quinceanera: 'Daniela Cruz', sede: 'Otumba', notas: 'Vals + sorpresa', chambelanes: ['diego@funnydance.mx'], fecha_evento: addDaysIso(25), hora_evento: '19:00', lugar_evento: 'Quinta Las Palmas, Otumba', telefono_familia: '55 4120 1106', estado: 'pendiente' },
    { dia: 'Jueves', hora_inicio: '4:00', quinceanera: 'Fernanda Ibarra', sede: 'Santa María Actipac', notas: 'Primer montaje', chambelanes: ['luis@funnydance.mx'], fecha_evento: addDaysIso(29), hora_evento: '18:00', lugar_evento: 'Salón Real Santa María', telefono_familia: '55 4120 1107', estado: 'pendiente' },
    { dia: 'Jueves', hora_inicio: '5:30', quinceanera: 'Mariana Lozano', sede: 'Axapusco', notas: 'Ensayo con chambelanes', chambelanes: ['carlos@funnydance.mx', 'mateo@funnydance.mx'], fecha_evento: addDaysIso(15), hora_evento: '20:30', lugar_evento: 'Salón Imperial Axapusco', telefono_familia: '55 4120 1108', estado: 'confirmado' },
    { dia: 'Viernes', hora_inicio: '1:00', quinceanera: 'Paola Mendoza', sede: 'Axapusco', notas: 'Repaso de pasos', chambelanes: ['mateo@funnydance.mx'], fecha_evento: addDaysIso(-4), hora_evento: '19:00', lugar_evento: 'Salón Primavera, Axapusco', telefono_familia: '55 4120 1109', estado: 'realizado' },
    { dia: 'Viernes', hora_inicio: '5:30', quinceanera: 'Andrea Navarro', sede: 'Otumba', notas: 'Ensayo de vals', chambelanes: [], fecha_evento: addDaysIso(21), hora_evento: '18:30', lugar_evento: 'Salón Victoria, Otumba', telefono_familia: '55 4120 1110', estado: 'confirmado' },
    { dia: 'Viernes', hora_inicio: '7:00', quinceanera: 'Isabella Vargas', sede: 'Axapusco', notas: 'Montaje', chambelanes: ['carlos@funnydance.mx'], fecha_evento: addDaysIso(34), hora_evento: '19:30', lugar_evento: 'Finca El Cedro, Axapusco', telefono_familia: '55 4120 1111', estado: 'pendiente' }
  ];
  return base.map((item, idx) => ({ ...item, id: idx + 1, created_at: nowIso }));
}

export const CLASES_SEED: Omit<ClasePublica, 'id' | 'created_at'>[] = [
  { dia: 'Lunes', hora_inicio: '4:00', nombre_clase: 'F.D. Kits', sede: 'Axapusco', notas: 'Niños de 5 a 13 años' },
  { dia: 'Martes', hora_inicio: '4:00', nombre_clase: 'F.D. Santa María', sede: 'Santa María Actipac', notas: 'Nivel básico' },
  { dia: 'Miércoles', hora_inicio: '4:00', nombre_clase: 'F.D. Kits', sede: 'Axapusco', notas: 'Niños de 5 a 13 años' },
  { dia: 'Jueves', hora_inicio: '4:00', nombre_clase: 'F.D. Santa María', sede: 'Santa María Actipac', notas: 'Nivel básico' },
  { dia: 'Viernes', hora_inicio: '4:00', nombre_clase: 'F.D. Kits', sede: 'Axapusco', notas: 'Niños de 5 a 13 años' },
  { dia: 'Lunes', hora_inicio: '5:30', nombre_clase: 'F.D. Axapusco', sede: 'Axapusco', notas: 'Rutina / intermedio' },
  { dia: 'Martes', hora_inicio: '5:30', nombre_clase: 'F.D. Otumba', sede: 'Otumba', notas: 'Rutina / intermedio' },
  { dia: 'Miércoles', hora_inicio: '5:30', nombre_clase: 'F.D. Axapusco', sede: 'Axapusco', notas: 'Rutina / intermedio' },
  { dia: 'Jueves', hora_inicio: '5:30', nombre_clase: 'F.D. Otumba', sede: 'Otumba', notas: 'Rutina / intermedio' },
  { dia: 'Viernes', hora_inicio: '5:30', nombre_clase: 'F.D. Axapusco', sede: 'Axapusco', notas: 'Rutina / intermedio' },
  { dia: 'Viernes', hora_inicio: '7:00', nombre_clase: 'Clase de Montaje', sede: 'Axapusco', notas: 'Coreografías para eventos' }
];

const memoryStore: Record<string, string> = {};

function readStore(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return memoryStore[key] ?? null;
  }
}

function writeStore(key: string, val: string): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, val);
  } catch {
    memoryStore[key] = val;
  }
}

function removeStore(key: string): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
  } catch {
    delete memoryStore[key];
  }
}

function crearSeed(): DemoDbV2 {
  const now = new Date().toISOString();
  const usuarios = buildUsuariosSeed(now);
  const horarios = buildHorariosSeed(now);
  const clases = CLASES_SEED.map((c, i) => ({ ...c, id: i + 1, created_at: now }));
  return {
    version: 2,
    tables: { usuarios, horarios, clases_publicas: clases },
    seq: { usuarios: usuarios.length, horarios: horarios.length, clases_publicas: clases.length }
  };
}

/**
 * Migra fda_demo:db:v1 -> v2 preservando cambios del usuario, usuarios creados,
 * eventos modificados/añadidos y relación múltiple de chambelanes.
 */
function migrateV1ToV2(rawV1: string): DemoDbV2 | null {
  try {
    const v1 = JSON.parse(rawV1) as {
      tables?: { usuarios?: LegacyUsuarioV1[]; horarios?: LegacyHorarioV1[]; clases_publicas?: ClasePublica[] };
      seq?: { usuarios?: number; horarios?: number; clases_publicas?: number };
    };
    if (!v1?.tables) return null;

    const now = new Date().toISOString();
    const seedUsers = buildUsuariosSeed(now);
    const seedEvents = buildHorariosSeed(now);

    const usuarios: Required<Usuario>[] = (v1.tables.usuarios ?? []).map((u, idx) => {
      const match = seedUsers.find((s) => s.email.toLowerCase() === u.email.toLowerCase());
      return {
        id: u.id || `u-${idx + 1}`,
        email: u.email,
        password: u.password,
        nombre: u.nombre,
        rol: u.rol,
        telefono: match?.telefono ?? null,
        avatar_url: null,
        activo: true,
        created_at: now
      };
    });

    const horarios: HorarioEvento[] = (v1.tables.horarios ?? []).map((ev, idx) => {
      const seedMatch = seedEvents.find((s) => s.id === ev.id) ?? seedEvents[idx % seedEvents.length];
      return {
        id: ev.id ?? idx + 1,
        dia: ev.dia,
        hora_inicio: ev.hora_inicio,
        quinceanera: ev.quinceanera,
        sede: ev.sede ?? null,
        notas: ev.notas ?? null,
        chambelanes: ev.chambelan_email ? [ev.chambelan_email] : [],
        fecha_evento: seedMatch?.fecha_evento ?? addDaysIso(14 + idx * 3),
        hora_evento: seedMatch?.hora_evento ?? '19:00',
        lugar_evento: seedMatch?.lugar_evento ?? (ev.sede ? `Salón en ${ev.sede}` : null),
        telefono_familia: seedMatch?.telefono_familia ?? null,
        estado: seedMatch?.estado ?? 'pendiente',
        created_at: ev.created_at ?? now
      };
    });

    const clases = (v1.tables.clases_publicas ?? []).map((c, idx) => ({
      ...c,
      id: c.id ?? idx + 1,
      created_at: c.created_at ?? now
    }));

    return {
      version: 2,
      tables: { usuarios, horarios, clases_publicas: clases },
      seq: {
        usuarios: Math.max(v1.seq?.usuarios ?? 0, usuarios.length),
        horarios: Math.max(v1.seq?.horarios ?? 0, horarios.length),
        clases_publicas: Math.max(v1.seq?.clases_publicas ?? 0, clases.length)
      }
    };
  } catch {
    return null;
  }
}

function loadDb(): DemoDbV2 {
  const rawV2 = readStore(DB_KEY_V2);
  if (rawV2) {
    try {
      const parsed = JSON.parse(rawV2) as DemoDbV2;
      if (parsed?.version === 2 && parsed?.tables && parsed?.seq) return parsed;
    } catch {
      /* corrupt v2 -> fallback */
    }
  }

  const rawV1 = readStore(DB_KEY_V1);
  if (rawV1) {
    const migrated = migrateV1ToV2(rawV1);
    if (migrated) {
      writeStore(DB_KEY_V2, JSON.stringify(migrated));
      return migrated;
    }
  }

  const fresh = crearSeed();
  writeStore(DB_KEY_V2, JSON.stringify(fresh));
  return fresh;
}

function saveDb(db: DemoDbV2): void {
  writeStore(DB_KEY_V2, JSON.stringify(db));
}

export function waitTick(ms = 220): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function sanitizeUser(u: Required<Usuario>): Omit<Usuario, 'password'> {
  const { password: _pwd, ...safe } = u;
  return safe;
}

export function rutaPorRol(rol: string): string {
  const clean = String(rol || '').trim().toLowerCase();
  if (clean === 'admin' || clean === 'super_chambelan') return '/socios/admin-horarios';
  if (clean === 'chambelan') return '/socios/mi-horario';
  return '/socios/login';
}

export function getDemoAccounts(): CuentaDemo[] {
  return buildUsuariosSeed(new Date().toISOString())
    .slice(0, 3)
    .map((u) => ({
      etiqueta: ETIQUETAS_ROL[u.rol],
      email: u.email,
      password: u.password,
      nombre: u.nombre
    }));
}

export function getCurrentSessionUser(): Omit<Usuario, 'password'> | null {
  const raw = readStore(SESSION_KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as { user_id: string; exp: number };
    if (!s?.user_id || s.exp <= Date.now()) {
      removeStore(SESSION_KEY);
      return null;
    }
    const db = loadDb();
    const u = db.tables.usuarios.find((x) => x.id === s.user_id);
    if (!u || !u.activo) {
      removeStore(SESSION_KEY);
      return null;
    }
    return sanitizeUser(u);
  } catch {
    removeStore(SESSION_KEY);
    return null;
  }
}

export async function loginDemo(
  email: string,
  password: string
): Promise<{ ok: true; destino: string } | { ok: false; error: string }> {
  await waitTick(170);
  const db = loadDb();
  const cleanEmail = email.trim().toLowerCase();
  const u = db.tables.usuarios.find((x) => x.email.toLowerCase() === cleanEmail);
  if (!u || u.password !== password) {
    return { ok: false, error: 'Correo o contraseña incorrectos' };
  }
  if (!u.activo) {
    return { ok: false, error: 'Tu acceso está desactivado. Contacta al administrador.' };
  }
  const s = { user_id: u.id, exp: Date.now() + SESSION_HORAS * 3600 * 1000 };
  writeStore(SESSION_KEY, JSON.stringify(s));
  return { ok: true, destino: rutaPorRol(u.rol) };
}

export async function registerDemo(
  nombre: string,
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  await waitTick(170);
  const db = loadDb();
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Correo no válido' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres' };
  }
  if (db.tables.usuarios.some((x) => x.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Ese correo ya está registrado' };
  }
  db.seq.usuarios += 1;
  db.tables.usuarios.push({
    id: `u-${db.seq.usuarios}`,
    email: cleanEmail,
    password,
    nombre: nombre.trim() || cleanEmail.split('@')[0],
    rol: 'chambelan',
    telefono: null,
    avatar_url: null,
    activo: true,
    created_at: new Date().toISOString()
  });
  saveDb(db);
  return { ok: true };
}

export function logoutDemo(): void {
  removeStore(SESSION_KEY);
  window.location.href = '/socios/login';
}

export async function fetchPublicClasses(): Promise<ClasePublica[]> {
  await waitTick(220);
  return [...loadDb().tables.clases_publicas];
}

export async function fetchMemberData(email: string): Promise<{
  eventos: HorarioEvento[];
  todosEventos: HorarioEvento[];
  usuarios: Omit<Usuario, 'password'>[];
}> {
  await waitTick(240);
  const db = loadDb();
  const clean = email.toLowerCase();
  return {
    eventos: db.tables.horarios.filter((h) => h.chambelanes.some((c) => c.toLowerCase() === clean)),
    todosEventos: [...db.tables.horarios],
    usuarios: db.tables.usuarios.map(sanitizeUser)
  };
}

export async function fetchAdminData(): Promise<{
  usuarios: Omit<Usuario, 'password'>[];
  chambelanes: Omit<Usuario, 'password'>[];
  horarios: HorarioEvento[];
  clases: ClasePublica[];
}> {
  await waitTick(240);
  const db = loadDb();
  const usuarios = db.tables.usuarios
    .map(sanitizeUser)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  return {
    usuarios,
    chambelanes: usuarios.filter((u) => u.rol !== 'admin'),
    horarios: [...db.tables.horarios],
    clases: [...db.tables.clases_publicas]
  };
}

export async function upsertHorario(
  payload: Omit<HorarioEvento, 'id' | 'created_at'>,
  editId: number | null
): Promise<void> {
  await waitTick(140);
  const db = loadDb();
  const cleanList = [...new Set(payload.chambelanes.filter(Boolean))];
  if (editId != null) {
    db.tables.horarios = db.tables.horarios.map((h) =>
      h.id === editId ? { ...h, ...payload, chambelanes: cleanList } : h
    );
  } else {
    db.seq.horarios += 1;
    db.tables.horarios.push({
      ...payload,
      chambelanes: cleanList,
      id: db.seq.horarios,
      created_at: new Date().toISOString()
    });
  }
  saveDb(db);
}

export async function upsertClasePublica(
  payload: Omit<ClasePublica, 'id' | 'created_at'>,
  editId: number | null
): Promise<void> {
  await waitTick(140);
  const db = loadDb();
  if (editId != null) {
    db.tables.clases_publicas = db.tables.clases_publicas.map((c) => (c.id === editId ? { ...c, ...payload } : c));
  } else {
    db.seq.clases_publicas += 1;
    db.tables.clases_publicas.push({ ...payload, id: db.seq.clases_publicas, created_at: new Date().toISOString() });
  }
  saveDb(db);
}

export async function deleteScheduleItem(tabla: 'horarios' | 'clases_publicas', id: number): Promise<void> {
  await waitTick(140);
  const db = loadDb();
  if (tabla === 'horarios') {
    db.tables.horarios = db.tables.horarios.filter((h) => h.id !== id);
  } else {
    db.tables.clases_publicas = db.tables.clases_publicas.filter((c) => c.id !== id);
  }
  saveDb(db);
}

/* ---------- Gestión de Usuarios (Admin) ---------- */
export async function createUserByAdmin(
  actorId: string,
  input: { nombre: string; email: string; password: string; rol: Rol; telefono: string | null }
): Promise<{ ok: true } | { ok: false; error: string }> {
  await waitTick(160);
  const db = loadDb();
  const actor = db.tables.usuarios.find((u) => u.id === actorId);
  if (!actor || actor.rol !== 'admin') return { ok: false, error: 'Solo el administrador puede crear usuarios.' };

  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Correo no válido.' };
  }
  if (input.password.length < 6) {
    return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
  }
  if (!input.nombre.trim()) {
    return { ok: false, error: 'El nombre es obligatorio.' };
  }
  if (db.tables.usuarios.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Ya existe una cuenta con ese correo.' };
  }

  db.seq.usuarios += 1;
  db.tables.usuarios.push({
    id: `u-${db.seq.usuarios}`,
    email: cleanEmail,
    password: input.password,
    nombre: input.nombre.trim(),
    rol: input.rol,
    telefono: input.telefono?.trim() || null,
    avatar_url: null,
    activo: true,
    created_at: new Date().toISOString()
  });
  saveDb(db);
  return { ok: true };
}

export async function updateUserByAdmin(
  actorId: string,
  targetId: string,
  input: { nombre: string; email: string; rol: Rol; telefono: string | null; newPassword?: string }
): Promise<{ ok: true } | { ok: false; error: string }> {
  await waitTick(160);
  const db = loadDb();
  const actor = db.tables.usuarios.find((u) => u.id === actorId);
  if (!actor || actor.rol !== 'admin') return { ok: false, error: 'Solo el administrador puede editar usuarios.' };

  const target = db.tables.usuarios.find((u) => u.id === targetId);
  if (!target) return { ok: false, error: 'Usuario no encontrado.' };

  // Protección D: El admin no puede quitarse su propio rol admin
  if (target.id === actorId && input.rol !== 'admin') {
    return { ok: false, error: 'No puedes quitarte el rol de administrador a ti mismo.' };
  }

  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Correo no válido.' };
  }
  if (!input.nombre.trim()) {
    return { ok: false, error: 'El nombre es obligatorio.' };
  }
  if (db.tables.usuarios.some((u) => u.id !== targetId && u.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Otro usuario ya usa ese correo.' };
  }
  if (input.newPassword && input.newPassword.length < 6) {
    return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' };
  }

  const oldEmail = target.email;
  target.nombre = input.nombre.trim();
  target.email = cleanEmail;
  target.rol = input.rol;
  target.telefono = input.telefono?.trim() || null;
  if (input.newPassword) {
    target.password = input.newPassword;
  }

  // Mantener referencias en eventos si cambió el correo
  if (oldEmail !== cleanEmail) {
    db.tables.horarios.forEach((ev) => {
      ev.chambelanes = ev.chambelanes.map((c) => (c.toLowerCase() === oldEmail.toLowerCase() ? cleanEmail : c));
    });
  }

  saveDb(db);
  return { ok: true };
}

export async function toggleUserActiveByAdmin(
  actorId: string,
  targetId: string,
  nextActivo: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  await waitTick(150);
  const db = loadDb();
  const actor = db.tables.usuarios.find((u) => u.id === actorId);
  if (!actor || actor.rol !== 'admin') return { ok: false, error: 'Solo el administrador puede cambiar accesos.' };

  // Protección D: El admin no puede desactivarse a sí mismo
  if (targetId === actorId && !nextActivo) {
    return { ok: false, error: 'No puedes desactivar tu propia cuenta.' };
  }

  const target = db.tables.usuarios.find((u) => u.id === targetId);
  if (!target) return { ok: false, error: 'Usuario no encontrado.' };
  target.activo = nextActivo;
  saveDb(db);
  return { ok: true };
}

/* ---------- Mi Perfil (los 3 roles) ---------- */
export async function updateOwnProfile(
  userId: string,
  input: { nombre: string; telefono: string | null; avatar_url: string | null; email?: string }
): Promise<{ ok: true; user: Omit<Usuario, 'password'> } | { ok: false; error: string }> {
  await waitTick(150);
  const db = loadDb();
  const user = db.tables.usuarios.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Sesión no válida.' };
  if (!input.nombre.trim()) return { ok: false, error: 'El nombre es obligatorio.' };

  user.nombre = input.nombre.trim();
  user.telefono = input.telefono?.trim() || null;
  user.avatar_url = input.avatar_url;

  // Regla L: solo admin puede editar su propio correo desde perfil; chambelán y super no
  if (user.rol === 'admin' && input.email) {
    const cleanEmail = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Correo no válido.' };
    }
    if (db.tables.usuarios.some((u) => u.id !== userId && u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Ese correo ya está en uso.' };
    }
    user.email = cleanEmail;
  }

  saveDb(db);
  return { ok: true, user: sanitizeUser(user) };
}

export async function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  await waitTick(160);
  const db = loadDb();
  const user = db.tables.usuarios.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Sesión no válida.' };
  if (user.password !== currentPassword) {
    return { ok: false, error: 'La contraseña actual no coincide.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' };
  }
  user.password = newPassword;
  saveDb(db);
  return { ok: true };
}

export async function resetDemoDb(): Promise<void> {
  await waitTick(160);
  saveDb(crearSeed());
}
