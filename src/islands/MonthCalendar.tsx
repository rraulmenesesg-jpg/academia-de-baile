import { ETIQUETAS_ESTADO, type HorarioEvento, type Usuario } from '../lib/demo-db';
import {
  DIAS_SEMANA_CAL,
  MESES_ES,
  buildMonthGrid,
  detectarChoques,
  formatShortDate,
  getCountdownInfo,
  toIsoDate
} from '../lib/schedule';

interface MonthCalendarProps {
  year: number;
  month: number;
  eventos: HorarioEvento[];
  allEventos: HorarioEvento[];
  usuarios: Omit<Usuario, 'password'>[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onSelectEvent?: (ev: HorarioEvento) => void;
}

export default function MonthCalendar({
  year,
  month,
  eventos,
  allEventos,
  usuarios,
  onPrevMonth,
  onNextMonth,
  onToday,
  onSelectEvent
}: MonthCalendarProps) {
  const cells = buildMonthGrid(year, month);
  const todayIso = toIsoDate(new Date());

  const monthEvents = eventos
    .filter((ev) => {
      if (!ev.fecha_evento) return false;
      const [y, m] = ev.fecha_evento.split('-').map(Number);
      return y === year && m - 1 === month;
    })
    .sort((a, b) => a.fecha_evento.localeCompare(b.fecha_evento));

  const formatNames = (emails: string[]) => {
    if (!emails.length) return 'Trae sus propios chambelanes';
    return emails
      .map((em) => usuarios.find((u) => u.email.toLowerCase() === em.toLowerCase())?.nombre || em)
      .join(', ');
  };

  return (
    <div>
      <div class="cal-toolbar">
        <h3 class="cal-month-title">
          {MESES_ES[month]} {year}
        </h3>
        <div class="cal-nav-group">
          <button type="button" class="btn-fda btn-fda-secondary btn-fda-sm" onClick={onPrevMonth}>
            ← Mes anterior
          </button>
          <button type="button" class="btn-fda btn-fda-secondary btn-fda-sm" onClick={onToday}>
            Hoy
          </button>
          <button type="button" class="btn-fda btn-fda-secondary btn-fda-sm" onClick={onNextMonth}>
            Mes siguiente →
          </button>
        </div>
      </div>

      {/* Vista escritorio: cuadrícula mensual */}
      <div class="cal-grid" role="region" aria-label={`Calendario de eventos de ${MESES_ES[month]} ${year}`}>
        {DIAS_SEMANA_CAL.map((d) => (
          <div class="cal-day-head" key={d}>{d}</div>
        ))}

        {cells.map((cell) => {
          const dayEvents = eventos.filter((ev) => ev.fecha_evento === cell.iso);
          return (
            <div
              key={cell.iso}
              class={`cal-cell${cell.inMonth ? '' : ' is-outside'}${cell.iso === todayIso ? ' is-today' : ''}`}
            >
              <span class="cal-day-num">{cell.date.getDate()}</span>
              {dayEvents.map((ev) => {
                const cd = getCountdownInfo(ev.fecha_evento, ev.estado);
                const choques = detectarChoques(ev, allEventos, ev.id);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    class="cal-event-btn"
                    onClick={() => onSelectEvent?.(ev)}
                  >
                    <strong>{ev.quinceanera}</strong>
                    <span>{ev.hora_evento || 'Hora por definir'} · {ETIQUETAS_ESTADO[ev.estado]}</span>
                    <span>{cd.text}</span>
                    {choques.length > 0 && <span class="chip chip-choque">Choque de horario</span>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Vista móvil: agenda del mes */}
      <div class="cal-mobile-agenda">
        {!monthEvents.length ? (
          <div class="profile-card">
            <p class="ayuda">No hay eventos programados en {MESES_ES[month].toLowerCase()} {year}.</p>
          </div>
        ) : (
          monthEvents.map((ev) => {
            const cd = getCountdownInfo(ev.fecha_evento, ev.estado);
            const choques = detectarChoques(ev, allEventos, ev.id);
            return (
              <div class="profile-card" key={ev.id}>
                <div class="section-head-row" style={{ margin: '0 0 8px' }}>
                  <strong>{ev.quinceanera}</strong>
                  <span class={`status-badge status-${ev.estado}`}>{ETIQUETAS_ESTADO[ev.estado]}</span>
                </div>
                <p class="ayuda">
                  {formatShortDate(ev.fecha_evento)} · {ev.hora_evento || 'Sin hora'}
                </p>
                {ev.lugar_evento && <p class="ayuda">Lugar: {ev.lugar_evento}</p>}
                <p class="ayuda">Equipo: {formatNames(ev.chambelanes)}</p>
                <div class="chip-row" style={{ justifyContent: 'flex-start', marginTop: '10px' }}>
                  <span class={`countdown-pill${cd.tone === 'soon' ? ' is-soon' : cd.tone === 'past' ? ' is-past' : ''}`}>
                    {cd.text}
                  </span>
                  {choques.length > 0 && <span class="chip chip-choque">Choque detectado</span>}
                  {onSelectEvent && (
                    <button
                      type="button"
                      class="btn-fda btn-fda-secondary btn-fda-sm"
                      onClick={() => onSelectEvent(ev)}
                    >
                      Ver / Editar
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
