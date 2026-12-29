import { useEffect, useRef, useState } from 'preact/hooks';
import HoldButton from './HoldButton';
import MonthCalendar from './MonthCalendar';
import ProfileSection from './ProfileSection';
import {
  ETIQUETAS_ESTADO,
  ETIQUETAS_ROL,
  createUserByAdmin,
  deleteScheduleItem,
  fetchAdminData,
  getCurrentSessionUser,
  logoutDemo,
  resetDemoDb,
  rutaPorRol,
  toggleUserActiveByAdmin,
  updateUserByAdmin,
  upsertClasePublica,
  upsertHorario,
  type ClasePublica,
  type EstadoEvento,
  type HorarioEvento,
  type Rol,
  type Usuario
} from '../lib/demo-db';
import {
  DIAS,
  HORARIOS,
  addDaysIso,
  detectarChoques,
  formatShortDate,
  getCountdownInfo,
  normDia
} from '../lib/schedule';

type ActiveTab = 'chambelanes' | 'calendario' | 'clases' | 'usuarios' | 'perfil';

export default function AdminSchedule() {
  const [user, setUser] = useState<Omit<Usuario, 'password'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ActiveTab>('chambelanes');

  const [usuarios, setUsuarios] = useState<Omit<Usuario, 'password'>[]>([]);
  const [chambelanes, setChambelanes] = useState<Omit<Usuario, 'password'>[]>([]);
  const [horarios, setHorarios] = useState<HorarioEvento[]>([]);
  const [clases, setClases] = useState<ClasePublica[]>([]);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);

  // Calendario mensual
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  // Filtros de usuarios (B)
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'todos' | Rol>('todos');
  const [userStateFilter, setUserStateFilter] = useState<'todos' | 'activos' | 'inactivos'>('todos');

  // Modal de Eventos / Clases
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [modalKind, setModalKind] = useState<'chambelanes' | 'clases'>('chambelanes');
  const [editId, setEditId] = useState<number | null>(null);
  const [modalDia, setModalDia] = useState<string>('Lunes');
  const [modalHora, setModalHora] = useState<string>('1:00');
  const [modalQuince, setModalQuince] = useState('');
  const [modalSelectedChambelanes, setModalSelectedChambelanes] = useState<string[]>([]);
  const [modalFechaEvento, setModalFechaEvento] = useState(addDaysIso(14));
  const [modalHoraEvento, setModalHoraEvento] = useState('19:00');
  const [modalLugarEvento, setModalLugarEvento] = useState('');
  const [modalTelFamilia, setModalTelFamilia] = useState('');
  const [modalEstado, setModalEstado] = useState<EstadoEvento>('pendiente');
  const [modalNombreClase, setModalNombreClase] = useState('');
  const [modalSede, setModalSede] = useState('');
  const [modalNotas, setModalNotas] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal de Usuarios (Admin)
  const userDialogRef = useRef<HTMLDialogElement>(null);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [uNombre, setUNombre] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uTelefono, setUTelefono] = useState('');
  const [uRol, setURol] = useState<Rol>('chambelan');
  const [uPassword, setUPassword] = useState('');
  const [uError, setUError] = useState('');
  const [uSaving, setUSaving] = useState(false);

  const showToast = (msg: string, error = false) => {
    setToast({ msg, error });
    window.setTimeout(() => setToast(null), 2600);
  };

  const reloadData = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminData();
      setUsuarios(data.usuarios);
      setChambelanes(data.chambelanes);
      setHorarios(data.horarios);
      setClases(data.clases);
    } catch {
      showToast('No se pudieron cargar los datos', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const perfil = getCurrentSessionUser();
    if (!perfil) {
      window.location.replace('/socios/login');
      return;
    }
    if (perfil.rol !== 'admin' && perfil.rol !== 'super_chambelan') {
      window.location.replace(rutaPorRol(perfil.rol));
      return;
    }
    setUser(perfil);
    void reloadData();
  }, []);

  const isAdmin = user?.rol === 'admin';

  const nombreUsuarioPorEmail = (email: string) => {
    const found = usuarios.find((u) => u.email.toLowerCase() === email.toLowerCase());
    return found ? `${found.nombre}${found.activo ? '' : ' (Inactivo)'}` : email;
  };

  /* ---------------- Modal Eventos XV / Clases ---------------- */
  const openEventModal = (opts: { kind?: 'chambelanes' | 'clases'; id?: number; dia?: string; hora?: string }) => {
    const kind = opts.kind ?? (tab === 'clases' ? 'clases' : 'chambelanes');
    setModalKind(kind);

    const lista = kind === 'chambelanes' ? horarios : clases;
    const ev = opts.id != null ? lista.find((x) => x.id === opts.id) ?? null : null;

    setEditId(ev ? ev.id : null);
    setModalError('');
    setModalDia(DIAS.find((d) => normDia(d) === normDia(ev ? ev.dia : opts.dia || 'Lunes')) ?? DIAS[0]);
    setModalHora(ev ? ev.hora_inicio : opts.hora || '1:00');
    setModalSede(ev?.sede ?? '');
    setModalNotas(ev?.notas ?? '');

    if (kind === 'chambelanes') {
      const item = ev as HorarioEvento | null;
      setModalQuince(item?.quinceanera ?? '');
      setModalSelectedChambelanes(item?.chambelanes ? [...item.chambelanes] : []);
      setModalFechaEvento(item?.fecha_evento || addDaysIso(14));
      setModalHoraEvento(item?.hora_evento || '19:00');
      setModalLugarEvento(item?.lugar_evento ?? '');
      setModalTelFamilia(item?.telefono_familia ?? '');
      setModalEstado(item?.estado ?? 'pendiente');
      setModalNombreClase('');
    } else {
      const item = ev as ClasePublica | null;
      setModalNombreClase(item?.nombre_clase ?? '');
      setModalQuince('');
      setModalSelectedChambelanes([]);
    }

    dialogRef.current?.showModal();
  };

  const closeEventModal = () => {
    dialogRef.current?.close();
    setEditId(null);
    setModalError('');
  };

  const toggleChambelanSelection = (email: string) => {
    setModalSelectedChambelanes((prev) =>
      prev.includes(email) ? prev.filter((x) => x !== email) : [...prev, email]
    );
  };

  const handleSaveEvent = async (e: Event) => {
    e.preventDefault();
    setModalError('');

    const lista = modalKind === 'chambelanes' ? horarios : clases;
    const choqueCelda = lista.find(
      (x) => normDia(x.dia) === normDia(modalDia) && x.hora_inicio === modalHora && x.id !== editId
    );
    if (choqueCelda) {
      setModalError('Ya hay un registro en ese día y horario semanal. Edítalo o elige otro horario.');
      return;
    }

    if (modalKind === 'chambelanes') {
      if (!modalQuince.trim()) {
        setModalError('El nombre de la quinceañera es obligatorio.');
        return;
      }
      if (!modalFechaEvento) {
        setModalError('La fecha real del evento es obligatoria.');
        return;
      }
    } else if (!modalNombreClase.trim()) {
      setModalError('El nombre de la clase es obligatorio.');
      return;
    }

    setSaving(true);
    try {
      if (modalKind === 'chambelanes') {
        await upsertHorario(
          {
            dia: modalDia,
            hora_inicio: modalHora,
            quinceanera: modalQuince.trim(),
            chambelanes: modalSelectedChambelanes,
            fecha_evento: modalFechaEvento,
            hora_evento: modalHoraEvento || '19:00',
            lugar_evento: modalLugarEvento.trim() || null,
            telefono_familia: modalTelFamilia.trim() || null,
            estado: modalEstado,
            sede: modalSede.trim() || null,
            notas: modalNotas.trim() || null
          },
          editId
        );
      } else {
        await upsertClasePublica(
          {
            dia: modalDia,
            hora_inicio: modalHora,
            nombre_clase: modalNombreClase.trim(),
            sede: modalSede.trim() || null,
            notas: modalNotas.trim() || null
          },
          editId
        );
      }
      closeEventModal();
      showToast('Guardado');
      await reloadData();
    } catch {
      setModalError('No se pudo guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const handleHoldDeleteEvent = async () => {
    if (editId == null) return;
    await deleteScheduleItem(modalKind === 'chambelanes' ? 'horarios' : 'clases_publicas', editId);
    closeEventModal();
    showToast('Evento eliminado');
    await reloadData();
  };

  const handleHoldReset = async () => {
    await resetDemoDb();
    showToast('Datos de ejemplo restaurados');
    await reloadData();
  };

  /* ---------------- Modal Usuarios (Admin) ---------------- */
  const openUserModal = (target?: Omit<Usuario, 'password'>) => {
    setEditUserId(target ? target.id : null);
    setUNombre(target?.nombre ?? '');
    setUEmail(target?.email ?? '');
    setUTelefono(target?.telefono ?? '');
    setURol(target?.rol ?? 'chambelan');
    setUPassword('');
    setUError('');
    userDialogRef.current?.showModal();
  };

  const closeUserModal = () => {
    userDialogRef.current?.close();
    setEditUserId(null);
    setUError('');
  };

  const handleSaveUser = async (e: Event) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setUError('');
    setUSaving(true);

    const res = editUserId
      ? await updateUserByAdmin(user.id, editUserId, {
          nombre: uNombre,
          email: uEmail,
          rol: uRol,
          telefono: uTelefono || null,
          newPassword: uPassword || undefined
        })
      : await createUserByAdmin(user.id, {
          nombre: uNombre,
          email: uEmail,
          password: uPassword,
          rol: uRol,
          telefono: uTelefono || null
        });

    setUSaving(false);
    if (!res.ok) {
      setUError(res.error);
      return;
    }

    closeUserModal();
    showToast(editUserId ? 'Usuario actualizado' : 'Usuario creado');
    await reloadData();
  };

  const handleDeactivateUser = async (target: Omit<Usuario, 'password'>, nextActivo: boolean) => {
    if (!user) return;
    const res = await toggleUserActiveByAdmin(user.id, target.id, nextActivo);
    if (!res.ok) {
      showToast(res.error, true);
      return;
    }
    showToast(nextActivo ? 'Acceso reactivado' : 'Usuario desactivado');
    await reloadData();
  };

  /* ---------------- Datos derivados ---------------- */
  const modalChoques =
    modalKind === 'chambelanes'
      ? detectarChoques(
          {
            dia: modalDia,
            hora_inicio: modalHora,
            fecha_evento: modalFechaEvento,
            chambelanes: modalSelectedChambelanes
          },
          horarios,
          editId
        )
      : [];

  const usuariosFiltrados = usuarios.filter((u) => {
    if (userRoleFilter !== 'todos' && u.rol !== userRoleFilter) return false;
    if (userStateFilter === 'activos' && !u.activo) return false;
    if (userStateFilter === 'inactivos' && u.activo) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      const hit =
        u.nombre.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.telefono ?? '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const pickerCandidates = chambelanes.filter(
    (c) => c.activo || modalSelectedChambelanes.includes(c.email)
  );

  const activosCount = usuarios.filter((u) => u.activo).length;
  const propiosCount = horarios.filter((e) => e.chambelanes.length === 0).length;
  const proximosCount = horarios.filter((e) => e.estado !== 'realizado').length;

  const findSlot = (kind: 'chambelanes' | 'clases', dia: string, hora: string) => {
    const lista = kind === 'chambelanes' ? horarios : clases;
    return lista.find((x) => normDia(x.dia) === normDia(dia) && x.hora_inicio === hora);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  const initials = user ? (user.nombre || user.email).slice(0, 2).toUpperCase() : 'AD';

  return (
    <>
      <div class="demo-banner">Modo demostración · los datos se guardan solo en este navegador</div>

      <header class="app-header">
        <div class="app-header-user">
          <div class="user-avatar-sm" aria-hidden="true">
            {user?.avatar_url ? <img src={user.avatar_url} alt="" /> : <span>{initials}</span>}
          </div>
          <div>
            <h1>Panel de administración</h1>
            <p>
              {user ? `${user.nombre || user.email} · ${ETIQUETAS_ROL[user.rol]}` : 'Verificando sesión…'}
            </p>
          </div>
        </div>
        <div class="acciones">
          <a class="btn-fda btn-fda-outline" href="/">Sitio público</a>
          <HoldButton
            idleLabel="Mantener para restaurar ejemplo"
            holdingLabel="Soltar cancela…"
            doneLabel="Restaurando…"
            darkSurface
            disabled={loading}
            onConfirm={handleHoldReset}
          />
          <button type="button" class="btn-fda btn-fda-outline" onClick={logoutDemo}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <main class="contenedor" aria-busy={loading}>
        <section class="stats" aria-label="Indicadores generales">
          {[
            { val: horarios.length, label: 'Eventos XV registrados' },
            { val: proximosCount, label: `Por realizar (${propiosCount} con equipo propio)` },
            { val: clases.length, label: 'Clases públicas' },
            { val: activosCount, label: `Usuarios activos (${usuarios.length} total)` }
          ].map((item) => (
            <div class="stat" key={item.label}>
              {loading ? (
                <>
                  <span class="cb-skeleton cb-skeleton-line cb-skeleton-line-lg" />
                  <span class="cb-skeleton cb-skeleton-line cb-skeleton-line-sm" style={{ marginTop: '10px' }} />
                </>
              ) : (
                <>
                  <b>{item.val}</b>
                  <span>{item.label}</span>
                </>
              )}
            </div>
          ))}
        </section>

        <div class="app-tabs" role="tablist" aria-label="Módulos del panel">
          <button
            type="button"
            role="tab"
            class="app-tab-btn"
            aria-selected={tab === 'chambelanes'}
            onClick={() => setTab('chambelanes')}
          >
            Ensayos semanales
          </button>
          <button
            type="button"
            role="tab"
            class="app-tab-btn"
            aria-selected={tab === 'calendario'}
            onClick={() => setTab('calendario')}
          >
            Calendario mensual
          </button>
          <button
            type="button"
            role="tab"
            class="app-tab-btn"
            aria-selected={tab === 'clases'}
            onClick={() => setTab('clases')}
          >
            Clases públicas
          </button>
          <button
            type="button"
            role="tab"
            class="app-tab-btn"
            aria-selected={tab === 'usuarios'}
            onClick={() => setTab('usuarios')}
          >
            Usuarios
          </button>
          <button
            type="button"
            role="tab"
            class="app-tab-btn"
            aria-selected={tab === 'perfil'}
            onClick={() => setTab('perfil')}
          >
            Mi perfil
          </button>
        </div>

        {(tab === 'chambelanes' || tab === 'clases') && (
          <div>
            <div class="section-head-row">
              <div>
                <h2 class="titulo-seccion">
                  {tab === 'chambelanes' ? 'Quinceañeras y ensayos semanales' : 'Clases regulares'}
                </h2>
                <p class="ayuda">
                  {tab === 'chambelanes'
                    ? 'Toca una celda para agregar o editar evento, fecha real, chambelanes y estado.'
                    : 'Lo que configures aquí se refleja en la página pública de clases.'}
                </p>
              </div>
            </div>

            <div class="app-schedule-wrap">
              <div class="app-horario">
                <div class="celda-esquina" />
                {DIAS.map((d) => (
                  <div class="dia" key={d}>{d}</div>
                ))}

                {HORARIOS.map((h) => (
                  <>
                    <div class="hora" key={`h-${h.clave}`}>{h.inicio} - {h.fin}</div>
                    {DIAS.map((d) => {
                      if (loading) {
                        return (
                          <div class="celda-skeleton" key={`sk-${d}-${h.clave}`} aria-hidden="true">
                            <span class="cb-skeleton cb-skeleton-line" />
                            <span class="cb-skeleton cb-skeleton-line cb-skeleton-line-sm" />
                          </div>
                        );
                      }

                      const slot = findSlot(tab, d, h.inicio);
                      return (
                        <button
                          type="button"
                          key={`${d}-${h.clave}`}
                          class={`celda editable${slot ? ' has-event' : ''}`}
                          aria-label={`${d} ${h.inicio}${slot ? ' (editar)' : ' (agregar)'}`}
                          onClick={() => openEventModal({ kind: tab, id: slot?.id, dia: d, hora: h.inicio })}
                        >
                          {!slot ? (
                            <span class="celda-add" aria-hidden="true">+</span>
                          ) : tab === 'chambelanes' ? (
                            (() => {
                              const ev = slot as HorarioEvento;
                              const cd = getCountdownInfo(ev.fecha_evento, ev.estado);
                              const choques = detectarChoques(ev, horarios, ev.id);
                              return (
                                <>
                                  <strong>{ev.quinceanera}</strong>
                                  <small>{formatShortDate(ev.fecha_evento)} · {ev.hora_evento}</small>
                                  {ev.sede && <small>{ev.sede}</small>}
                                  <div class="chip-row">
                                    <span class={`status-badge status-${ev.estado}`}>
                                      {ETIQUETAS_ESTADO[ev.estado]}
                                    </span>
                                    <span class={`countdown-pill${cd.tone === 'soon' ? ' is-soon' : cd.tone === 'past' ? ' is-past' : ''}`}>
                                      {cd.text}
                                    </span>
                                  </div>
                                  <div class="chip-row">
                                    {ev.chambelanes.length === 0 ? (
                                      <span class="chip chip-propios">Trae sus propios chambelanes</span>
                                    ) : (
                                      ev.chambelanes.map((em) => (
                                        <span class="chip" key={em}>{nombreUsuarioPorEmail(em)}</span>
                                      ))
                                    )}
                                    {choques.length > 0 && <span class="chip chip-choque">Choque</span>}
                                  </div>
                                </>
                              );
                            })()
                          ) : (
                            (() => {
                              const cl = slot as ClasePublica;
                              return (
                                <>
                                  <strong>{cl.nombre_clase}</strong>
                                  {cl.sede && <small>{cl.sede}</small>}
                                  {cl.notas && <small>{cl.notas}</small>}
                                </>
                              );
                            })()
                          )}
                        </button>
                      );
                    })}
                  </>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'calendario' && (
          <div>
            <div class="section-head-row">
              <div>
                <h2 class="titulo-seccion">Calendario mensual de eventos</h2>
                <p class="ayuda">Fechas reales de cada XV, estado, cuenta regresiva y chambelanes asignados.</p>
              </div>
              <button
                type="button"
                class="btn-fda btn-fda-primary"
                onClick={() => openEventModal({ kind: 'chambelanes' })}
              >
                + Nuevo evento XV
              </button>
            </div>
            <MonthCalendar
              year={calYear}
              month={calMonth}
              eventos={horarios}
              allEventos={horarios}
              usuarios={usuarios}
              onPrevMonth={() => shiftMonth(-1)}
              onNextMonth={() => shiftMonth(1)}
              onToday={() => {
                const d = new Date();
                setCalYear(d.getFullYear());
                setCalMonth(d.getMonth());
              }}
              onSelectEvent={(ev) => openEventModal({ kind: 'chambelanes', id: ev.id })}
            />
          </div>
        )}

        {tab === 'usuarios' && (
          <div>
            <div class="section-head-row">
              <div>
                <h2 class="titulo-seccion">Directorio de usuarios</h2>
                <p class="ayuda">
                  {isAdmin
                    ? 'Administra altas, edición, restablecimiento de contraseña y desactivación de accesos.'
                    : 'Vista de consulta. Solo el administrador puede crear, editar o desactivar cuentas.'}
                </p>
              </div>
              {isAdmin && (
                <button type="button" class="btn-fda btn-fda-primary" onClick={() => openUserModal()}>
                  + Nuevo usuario
                </button>
              )}
            </div>

            <div class="users-toolbar">
              <input
                type="search"
                aria-label="Buscar usuario por nombre, correo o teléfono"
                placeholder="Buscar por nombre, correo o teléfono…"
                value={userSearch}
                onInput={(e) => setUserSearch((e.target as HTMLInputElement).value)}
              />
              <select
                aria-label="Filtrar por rol"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter((e.target as HTMLSelectElement).value as 'todos' | Rol)}
              >
                <option value="todos">Todos los roles</option>
                <option value="admin">Administrador</option>
                <option value="super_chambelan">Super chambelán</option>
                <option value="chambelan">Chambelán</option>
              </select>
              <select
                aria-label="Filtrar por estado"
                value={userStateFilter}
                onChange={(e) =>
                  setUserStateFilter((e.target as HTMLSelectElement).value as 'todos' | 'activos' | 'inactivos')
                }
              >
                <option value="todos">Todos los estados</option>
                <option value="activos">Solo activos</option>
                <option value="inactivos">Solo inactivos</option>
              </select>
              <span class="ayuda">{usuariosFiltrados.length} resultado(s)</span>
            </div>

            {/* Tabla escritorio */}
            <div class="users-table-wrap">
              <table class="users-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Teléfono</th>
                    <th>Alta</th>
                    <th>Estado</th>
                    {isAdmin && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {usuariosFiltrados.map((u) => {
                    const isSelf = u.id === user?.id;
                    const uInit = (u.nombre || u.email).slice(0, 2).toUpperCase();
                    return (
                      <tr key={u.id} class={u.activo ? '' : 'is-inactive'}>
                        <td>
                          <div class="user-cell-id">
                            <div class="user-avatar-sm on-light" aria-hidden="true">
                              {u.avatar_url ? <img src={u.avatar_url} alt="" /> : <span>{uInit}</span>}
                            </div>
                            <div>
                              <strong>{u.nombre}</strong>
                              <div class="ayuda">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{ETIQUETAS_ROL[u.rol]}</td>
                        <td>{u.telefono || '—'}</td>
                        <td>{formatShortDate(u.created_at.slice(0, 10))}</td>
                        <td>
                          <span class={`status-badge ${u.activo ? 'status-confirmado' : 'status-inactivo'}`}>
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        {isAdmin && (
                          <td>
                            <div class="users-actions">
                              <button
                                type="button"
                                class="btn-fda btn-fda-secondary btn-fda-sm"
                                onClick={() => openUserModal(u)}
                              >
                                Editar / Clave
                              </button>
                              {isSelf ? (
                                <span class="ayuda">Tu cuenta (protegida)</span>
                              ) : u.activo ? (
                                <HoldButton
                                  idleLabel="Mantener para desactivar"
                                  holdingLabel="Desactivando…"
                                  doneLabel="Desactivando…"
                                  onConfirm={() => handleDeactivateUser(u, false)}
                                />
                              ) : (
                                <button
                                  type="button"
                                  class="btn-fda btn-fda-primary btn-fda-sm"
                                  onClick={() => void handleDeactivateUser(u, true)}
                                >
                                  Reactivar acceso
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tarjetas móvil */}
            <div class="users-mobile-cards">
              {usuariosFiltrados.map((u) => {
                const isSelf = u.id === user?.id;
                return (
                  <div class={`user-mobile-card${u.activo ? '' : ' is-inactive'}`} key={`mob-${u.id}`}>
                    <div class="section-head-row" style={{ margin: 0 }}>
                      <div>
                        <strong>{u.nombre}</strong>
                        <p class="ayuda">{u.email}</p>
                      </div>
                      <span class={`status-badge ${u.activo ? 'status-confirmado' : 'status-inactivo'}`}>
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <p class="ayuda">
                      {ETIQUETAS_ROL[u.rol]} · Tel: {u.telefono || '—'} · Alta: {formatShortDate(u.created_at.slice(0, 10))}
                    </p>
                    {isAdmin && (
                      <div class="users-actions">
                        <button
                          type="button"
                          class="btn-fda btn-fda-secondary btn-fda-sm"
                          onClick={() => openUserModal(u)}
                        >
                          Editar / Clave
                        </button>
                        {isSelf ? (
                          <span class="ayuda">Tu cuenta (protegida)</span>
                        ) : u.activo ? (
                          <HoldButton
                            idleLabel="Mantener para desactivar"
                            holdingLabel="Desactivando…"
                            doneLabel="Desactivando…"
                            onConfirm={() => handleDeactivateUser(u, false)}
                          />
                        ) : (
                          <button
                            type="button"
                            class="btn-fda btn-fda-primary btn-fda-sm"
                            onClick={() => void handleDeactivateUser(u, true)}
                          >
                            Reactivar acceso
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'perfil' && user && (
          <ProfileSection
            user={user}
            onProfileUpdated={(next) => {
              setUser(next);
              void reloadData();
            }}
            onToast={showToast}
          />
        )}
      </main>

      {(tab === 'chambelanes' || tab === 'clases' || tab === 'calendario') && (
        <button
          type="button"
          class="btn-nuevo"
          aria-label={tab === 'clases' ? 'Nueva clase pública' : 'Nuevo evento XV'}
          onClick={() => openEventModal({ kind: tab === 'clases' ? 'clases' : 'chambelanes' })}
        >
          +
        </button>
      )}

      {/* Modal Eventos XV / Clases */}
      <dialog ref={dialogRef} class="cb-modal" aria-labelledby="modalTitle">
        <form onSubmit={handleSaveEvent}>
          <div class="cb-modal-header">
            <h2 id="modalTitle">
              {editId != null
                ? modalKind === 'chambelanes' ? 'Editar evento XV' : 'Editar clase'
                : modalKind === 'chambelanes' ? 'Nuevo evento XV' : 'Nueva clase'}
            </h2>
            <button type="button" class="cb-modal-close" aria-label="Cerrar" onClick={closeEventModal}>
              ×
            </button>
          </div>

          <div class="cb-modal-body">
            {modalError && (
              <div class="form-error" role="alert" style={{ marginBottom: 0 }}>
                {modalError}
              </div>
            )}

            {modalKind === 'chambelanes' && modalChoques.length > 0 && (
              <div class="collision-alert" role="status" style={{ marginBottom: 0 }}>
                <strong>Aviso de choque detectado (puedes guardar de todos modos)</strong>
                <ul>
                  {modalChoques.map((ch) => (
                    <li key={ch.email}>
                      {nombreUsuarioPorEmail(ch.email)}: {ch.motivos.join(' y ')}.
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div class="cb-field-row">
              <div class="cb-field">
                <label htmlFor="modalDia">Día de ensayo</label>
                <select
                  id="modalDia"
                  value={modalDia}
                  onChange={(e) => setModalDia((e.target as HTMLSelectElement).value)}
                >
                  {DIAS.map((d) => <option value={d} key={d}>{d}</option>)}
                </select>
              </div>
              <div class="cb-field">
                <label htmlFor="modalHora">Horario de ensayo</label>
                <select
                  id="modalHora"
                  value={modalHora}
                  onChange={(e) => setModalHora((e.target as HTMLSelectElement).value)}
                >
                  {HORARIOS.map((h) => (
                    <option value={h.inicio} key={h.clave}>{h.inicio} - {h.fin}</option>
                  ))}
                </select>
              </div>
            </div>

            {modalKind === 'chambelanes' ? (
              <>
                <div class="cb-field-row">
                  <div class="cb-field">
                    <label htmlFor="modalQuince">Quinceañera</label>
                    <input
                      id="modalQuince"
                      type="text"
                      placeholder="Nombre de la quinceañera"
                      maxLength={80}
                      value={modalQuince}
                      onInput={(e) => setModalQuince((e.target as HTMLInputElement).value)}
                    />
                  </div>
                  <div class="cb-field">
                    <label htmlFor="modalEstado">Estado del evento</label>
                    <select
                      id="modalEstado"
                      value={modalEstado}
                      onChange={(e) => setModalEstado((e.target as HTMLSelectElement).value as EstadoEvento)}
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="confirmado">Confirmado</option>
                      <option value="realizado">Realizado</option>
                    </select>
                  </div>
                </div>

                <div class="cb-field-row">
                  <div class="cb-field">
                    <label htmlFor="modalFechaEvento">Fecha real del evento</label>
                    <input
                      id="modalFechaEvento"
                      type="date"
                      value={modalFechaEvento}
                      onInput={(e) => setModalFechaEvento((e.target as HTMLInputElement).value)}
                    />
                  </div>
                  <div class="cb-field">
                    <label htmlFor="modalHoraEvento">Hora del evento</label>
                    <input
                      id="modalHoraEvento"
                      type="time"
                      value={modalHoraEvento}
                      onInput={(e) => setModalHoraEvento((e.target as HTMLInputElement).value)}
                    />
                  </div>
                </div>

                <div class="cb-field-row">
                  <div class="cb-field">
                    <label htmlFor="modalLugarEvento">Lugar (salón o domicilio)</label>
                    <input
                      id="modalLugarEvento"
                      type="text"
                      placeholder="Salón o dirección del evento"
                      maxLength={120}
                      value={modalLugarEvento}
                      onInput={(e) => setModalLugarEvento((e.target as HTMLInputElement).value)}
                    />
                  </div>
                  <div class="cb-field">
                    <label htmlFor="modalTelFamilia">Teléfono de la familia</label>
                    <input
                      id="modalTelFamilia"
                      type="tel"
                      placeholder="55 0000 0000"
                      maxLength={30}
                      value={modalTelFamilia}
                      onInput={(e) => setModalTelFamilia((e.target as HTMLInputElement).value)}
                    />
                  </div>
                </div>

                <div class="cb-field">
                  <label>
                    Chambelanes asignados ({modalSelectedChambelanes.length} seleccionado(s))
                  </label>
                  <div class="chambelan-picker" role="group" aria-label="Seleccionar chambelanes">
                    {pickerCandidates.map((c) => {
                      const checked = modalSelectedChambelanes.includes(c.email);
                      return (
                        <label
                          key={c.email}
                          class={`chambelan-option${checked ? ' is-selected' : ''}`}
                        >
                          <span class="chambelan-option-left">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleChambelanSelection(c.email)}
                            />
                            <span>
                              {c.nombre}
                              {!c.activo ? ' (Inactivo)' : ''}
                            </span>
                          </span>
                          <small class="ayuda">{ETIQUETAS_ROL[c.rol]}</small>
                        </label>
                      );
                    })}
                  </div>
                  <span class="profile-field-note">
                    {modalSelectedChambelanes.length === 0
                      ? 'Sin selección: se guardará como "Trae sus propios chambelanes".'
                      : 'Puedes asignar cualquier cantidad de chambelanes.'}
                  </span>
                </div>
              </>
            ) : (
              <div class="cb-field">
                <label htmlFor="modalClase">Nombre de la clase</label>
                <input
                  id="modalClase"
                  type="text"
                  placeholder="Ej: F.D. Kits, Clase intermedio…"
                  maxLength={80}
                  value={modalNombreClase}
                  onInput={(e) => setModalNombreClase((e.target as HTMLInputElement).value)}
                />
              </div>
            )}

            <div class="cb-field">
              <label htmlFor="modalSede">Sede de ensayo (opcional)</label>
              <input
                id="modalSede"
                type="text"
                placeholder="Axapusco, Santa María, Otumba…"
                maxLength={80}
                value={modalSede}
                onInput={(e) => setModalSede((e.target as HTMLInputElement).value)}
              />
            </div>

            <div class="cb-field">
              <label htmlFor="modalNotas">Notas (opcional)</label>
              <textarea
                id="modalNotas"
                rows={2}
                placeholder="Detalles adicionales…"
                maxLength={200}
                value={modalNotas}
                onInput={(e) => setModalNotas((e.target as HTMLTextAreaElement).value)}
              />
            </div>
          </div>

          <div class="cb-modal-footer">
            {editId != null && (
              <HoldButton
                idleLabel="Mantener para eliminar"
                holdingLabel="Eliminando…"
                doneLabel="Eliminando…"
                disabled={saving}
                onConfirm={handleHoldDeleteEvent}
              />
            )}
            <button type="button" class="btn-fda btn-fda-secondary" onClick={closeEventModal}>
              Cancelar
            </button>
            <button type="submit" class="btn-fda btn-fda-primary" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal Usuarios (Admin) */}
      <dialog ref={userDialogRef} class="cb-modal" aria-labelledby="userModalTitle">
        <form onSubmit={handleSaveUser}>
          <div class="cb-modal-header">
            <h2 id="userModalTitle">{editUserId ? 'Editar usuario' : 'Nuevo usuario'}</h2>
            <button type="button" class="cb-modal-close" aria-label="Cerrar" onClick={closeUserModal}>
              ×
            </button>
          </div>

          <div class="cb-modal-body">
            {uError && (
              <div class="form-error" role="alert" style={{ marginBottom: 0 }}>
                {uError}
              </div>
            )}

            <div class="cb-field">
              <label htmlFor="uNombre">Nombre completo</label>
              <input
                id="uNombre"
                type="text"
                maxLength={80}
                value={uNombre}
                onInput={(e) => setUNombre((e.target as HTMLInputElement).value)}
                required
              />
            </div>

            <div class="cb-field-row">
              <div class="cb-field">
                <label htmlFor="uEmail">Correo electrónico</label>
                <input
                  id="uEmail"
                  type="email"
                  value={uEmail}
                  onInput={(e) => setUEmail((e.target as HTMLInputElement).value)}
                  required
                />
              </div>
              <div class="cb-field">
                <label htmlFor="uTelefono">Teléfono</label>
                <input
                  id="uTelefono"
                  type="tel"
                  placeholder="55 0000 0000"
                  maxLength={30}
                  value={uTelefono}
                  onInput={(e) => setUTelefono((e.target as HTMLInputElement).value)}
                />
              </div>
            </div>

            <div class="cb-field">
              <label htmlFor="uRol">Rol</label>
              <select
                id="uRol"
                value={uRol}
                disabled={editUserId === user?.id}
                onChange={(e) => setURol((e.target as HTMLSelectElement).value as Rol)}
              >
                <option value="chambelan">Chambelán</option>
                <option value="super_chambelan">Super chambelán</option>
                <option value="admin">Administrador</option>
              </select>
              {editUserId === user?.id && (
                <span class="profile-field-note">
                  Protección activa: no puedes quitarte tu propio rol de administrador.
                </span>
              )}
            </div>

            <div class="cb-field">
              <label htmlFor="uPassword">
                {editUserId ? 'Restablecer contraseña (opcional)' : 'Contraseña inicial (mínimo 6)'}
              </label>
              <input
                id="uPassword"
                type="password"
                placeholder={editUserId ? 'Déjalo vacío para mantener la actual' : 'Mínimo 6 caracteres'}
                value={uPassword}
                onInput={(e) => setUPassword((e.target as HTMLInputElement).value)}
                required={!editUserId}
              />
            </div>
          </div>

          <div class="cb-modal-footer">
            <button type="button" class="btn-fda btn-fda-secondary" onClick={closeUserModal}>
              Cancelar
            </button>
            <button type="submit" class="btn-fda btn-fda-primary" disabled={uSaving}>
              {uSaving ? 'Guardando…' : 'Guardar usuario'}
            </button>
          </div>
        </form>
      </dialog>

      {toast && (
        <div class={`fda-toast${toast.error ? ' error' : ''}`} role="status">
          {toast.msg}
        </div>
      )}
    </>
  );
}
