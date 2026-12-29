import { useEffect, useRef, useState } from 'preact/hooks';
import MonthCalendar from './MonthCalendar';
import ProfileSection from './ProfileSection';
import {
  ETIQUETAS_ESTADO,
  ETIQUETAS_ROL,
  fetchMemberData,
  getCurrentSessionUser,
  logoutDemo,
  rutaPorRol,
  type HorarioEvento,
  type Usuario
} from '../lib/demo-db';
import {
  DIAS,
  HORARIOS,
  detectarChoques,
  formatShortDate,
  getCountdownInfo,
  indiceDia,
  indiceHora,
  normDia,
  rangoHora
} from '../lib/schedule';

type MemberTab = 'horario' | 'calendario' | 'perfil';

export default function MemberSchedule() {
  const [user, setUser] = useState<Omit<Usuario, 'password'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<MemberTab>('horario');
  const [eventos, setEventos] = useState<HorarioEvento[]>([]);
  const [todosEventos, setTodosEventos] = useState<HorarioEvento[]>([]);
  const [usuarios, setUsuarios] = useState<Omit<Usuario, 'password'>[]>([]);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [detailEvent, setDetailEvent] = useState<HorarioEvento | null>(null);
  const detailRef = useRef<HTMLDialogElement>(null);

  const showToast = (msg: string, error = false) => {
    setToast({ msg, error });
    window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    const perfil = getCurrentSessionUser();
    if (!perfil) {
      window.location.replace('/socios/login');
      return;
    }
    if (perfil.rol !== 'chambelan' && perfil.rol !== 'super_chambelan') {
      window.location.replace(rutaPorRol(perfil.rol));
      return;
    }
    setUser(perfil);

    fetchMemberData(perfil.email)
      .then((res) => {
        setEventos(res.eventos);
        setTodosEventos(res.todosEventos);
        setUsuarios(res.usuarios);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const sedesUnicas = new Set(eventos.map((e) => e.sede).filter(Boolean)).size;
  const proximos = eventos.filter((e) => e.estado !== 'realizado').length;
  const ordenados = [...eventos].sort(
    (a, b) => indiceDia(a.dia) - indiceDia(b.dia) || indiceHora(a.hora_inicio) - indiceHora(b.hora_inicio)
  );

  const findSlot = (dia: string, hora: string) =>
    eventos.find((e) => normDia(e.dia) === normDia(dia) && e.hora_inicio === hora);

  const misChoques = eventos.filter((ev) => detectarChoques(ev, todosEventos, ev.id).some((c) => c.email === user?.email));

  const formatNames = (emails: string[]) => {
    if (!emails.length) return 'Trae sus propios chambelanes';
    return emails
      .map((em) => usuarios.find((u) => u.email.toLowerCase() === em.toLowerCase())?.nombre || em)
      .join(', ');
  };

  const initials = user ? (user.nombre || user.email).slice(0, 2).toUpperCase() : 'FD';

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  return (
    <>
      <div class="demo-banner">Modo demostración · los datos se guardan solo en este navegador</div>

      <header class="app-header">
        <div class="app-header-user">
          <div class="user-avatar-sm" aria-hidden="true">
            {user?.avatar_url ? <img src={user.avatar_url} alt="" /> : <span>{initials}</span>}
          </div>
          <div>
            <h1>Mi horario</h1>
            <p>
              {user ? `${user.nombre || user.email} · ${ETIQUETAS_ROL[user.rol]}` : 'Verificando sesión…'}
            </p>
          </div>
        </div>
        <div class="acciones">
          <a class="btn-fda btn-fda-outline" href="/">Sitio público</a>
          <button type="button" class="btn-fda btn-fda-outline" onClick={logoutDemo}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <main class="contenedor" aria-busy={loading}>
        <div class="app-tabs" role="tablist" aria-label="Secciones del socio">
          <button
            type="button"
            role="tab"
            class="app-tab-btn"
            aria-selected={tab === 'horario'}
            onClick={() => setTab('horario')}
          >
            Mi horario semanal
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
            aria-selected={tab === 'perfil'}
            onClick={() => setTab('perfil')}
          >
            Mi perfil
          </button>
        </div>

        {tab === 'horario' && (
          <>
            <section class="stats" aria-label="Resumen semanal">
              {[
                { val: eventos.length, label: 'Ensayos asignados' },
                { val: proximos, label: 'Eventos por realizar' },
                { val: sedesUnicas, label: 'Sedes' }
              ].map((s) => (
                <div class="stat" key={s.label}>
                  {loading ? (
                    <>
                      <span class="cb-skeleton cb-skeleton-line cb-skeleton-line-lg" />
                      <span class="cb-skeleton cb-skeleton-line cb-skeleton-line-sm" style={{ marginTop: '10px' }} />
                    </>
                  ) : (
                    <>
                      <b>{s.val}</b>
                      <span>{s.label}</span>
                    </>
                  )}
                </div>
              ))}
            </section>

            {!loading && misChoques.length > 0 && (
              <div class="collision-alert" role="status">
                <strong>Aviso de choque en tu programación</strong>
                <span>
                  Tienes coincidencia de horario o fecha real en: {misChoques.map((x) => x.quinceanera).join(', ')}. Confirma con coordinación.
                </span>
              </div>
            )}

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
                      const ev = findSlot(d, h.inicio);
                      if (!ev) return <div class="celda" key={`${d}-${h.clave}`} />;

                      const cd = getCountdownInfo(ev.fecha_evento, ev.estado);
                      return (
                        <button
                          type="button"
                          class="celda editable has-event"
                          key={`${d}-${h.clave}`}
                          onClick={() => {
                            setDetailEvent(ev);
                            detailRef.current?.showModal();
                          }}
                        >
                          <strong>{ev.quinceanera}</strong>
                          <small>{formatShortDate(ev.fecha_evento)} · {ev.hora_evento}</small>
                          {ev.sede && <small>{ev.sede}</small>}
                          <div class="chip-row">
                            <span class={`status-badge status-${ev.estado}`}>{ETIQUETAS_ESTADO[ev.estado]}</span>
                            <span class={`countdown-pill${cd.tone === 'soon' ? ' is-soon' : cd.tone === 'past' ? ' is-past' : ''}`}>
                              {cd.text}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </>
                ))}
              </div>
            </div>

            <div class="section-head-row">
              <div>
                <h2 class="titulo-seccion">Mis eventos y ensayos</h2>
                <p class="ayuda">Detalle completo de fecha real, lugar, cuenta regresiva y equipo asignado.</p>
              </div>
            </div>

            <ul class="lista-eventos">
              {loading ? (
                [0, 1, 2].map((idx) => (
                  <li key={idx} aria-hidden="true">
                    <div style={{ width: '48%' }}>
                      <span class="cb-skeleton cb-skeleton-line" />
                      <span class="cb-skeleton cb-skeleton-line cb-skeleton-line-sm" style={{ marginTop: '8px' }} />
                    </div>
                    <div style={{ width: '28%' }}>
                      <span class="cb-skeleton cb-skeleton-line" />
                    </div>
                  </li>
                ))
              ) : !ordenados.length ? (
                <li class="vacio">Todavía no tienes ensayos asignados esta semana.</li>
              ) : (
                ordenados.map((e) => {
                  const cd = getCountdownInfo(e.fecha_evento, e.estado);
                  const hasChoque = detectarChoques(e, todosEventos, e.id).some((c) => c.email === user?.email);
                  return (
                    <li key={e.id}>
                      <div>
                        <strong>{e.quinceanera}</strong>
                        <small>Ensayo: {e.dia} · {rangoHora(e.hora_inicio)}{e.sede ? ` · Sede ${e.sede}` : ''}</small>
                        <small>Evento: {formatShortDate(e.fecha_evento)} a las {e.hora_evento || 'Por definir'}{e.lugar_evento ? ` · ${e.lugar_evento}` : ''}</small>
                        {e.telefono_familia && <small>Tel. familia: {e.telefono_familia}</small>}
                        <small>Equipo: {formatNames(e.chambelanes)}</small>
                        {e.notas && <small>Notas: {e.notas}</small>}
                      </div>
                      <div class="cuando">
                        <span class={`status-badge status-${e.estado}`}>{ETIQUETAS_ESTADO[e.estado]}</span>
                        <span class={`countdown-pill${cd.tone === 'soon' ? ' is-soon' : cd.tone === 'past' ? ' is-past' : ''}`}>
                          {cd.text}
                        </span>
                        {hasChoque && <span class="chip chip-choque">Choque de horario</span>}
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </>
        )}

        {tab === 'calendario' && (
          <MonthCalendar
            year={calYear}
            month={calMonth}
            eventos={eventos}
            allEventos={todosEventos}
            usuarios={usuarios}
            onPrevMonth={() => shiftMonth(-1)}
            onNextMonth={() => shiftMonth(1)}
            onToday={() => {
              const d = new Date();
              setCalYear(d.getFullYear());
              setCalMonth(d.getMonth());
            }}
            onSelectEvent={(ev) => {
              setDetailEvent(ev);
              detailRef.current?.showModal();
            }}
          />
        )}

        {tab === 'perfil' && user && (
          <ProfileSection
            user={user}
            onProfileUpdated={(next) => setUser(next)}
            onToast={showToast}
          />
        )}
      </main>

      <dialog ref={detailRef} class="cb-modal" aria-labelledby="memberDetailTitle">
        {detailEvent && (
          <div>
            <div class="cb-modal-header">
              <h2 id="memberDetailTitle">{detailEvent.quinceanera}</h2>
              <button
                type="button"
                class="cb-modal-close"
                aria-label="Cerrar"
                onClick={() => detailRef.current?.close()}
              >
                ×
              </button>
            </div>
            <div class="cb-modal-body">
              <div class="chip-row" style={{ justifyContent: 'flex-start' }}>
                <span class={`status-badge status-${detailEvent.estado}`}>
                  {ETIQUETAS_ESTADO[detailEvent.estado]}
                </span>
                <span class="countdown-pill is-soon">
                  {getCountdownInfo(detailEvent.fecha_evento, detailEvent.estado).text}
                </span>
              </div>
              <p class="ayuda"><strong>Ensayo semanal:</strong> {detailEvent.dia} · {rangoHora(detailEvent.hora_inicio)}</p>
              <p class="ayuda"><strong>Fecha real del evento:</strong> {formatShortDate(detailEvent.fecha_evento)} · {detailEvent.hora_evento}</p>
              <p class="ayuda"><strong>Lugar:</strong> {detailEvent.lugar_evento || detailEvent.sede || 'Por definir'}</p>
              <p class="ayuda"><strong>Teléfono familia:</strong> {detailEvent.telefono_familia || 'No registrado'}</p>
              <p class="ayuda"><strong>Equipo asignado:</strong> {formatNames(detailEvent.chambelanes)}</p>
              {detailEvent.notas && <p class="ayuda"><strong>Notas:</strong> {detailEvent.notas}</p>}
            </div>
            <div class="cb-modal-footer">
              <button
                type="button"
                class="btn-fda btn-fda-primary"
                onClick={() => detailRef.current?.close()}
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </dialog>

      {toast && (
        <div class={`fda-toast${toast.error ? ' error' : ''}`} role="status">
          {toast.msg}
        </div>
      )}
    </>
  );
}
