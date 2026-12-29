import { useEffect, useState } from 'preact/hooks';
import { fetchPublicClasses, type ClasePublica } from '../lib/demo-db';
import { DIAS, HORARIOS, normDia, sedeAnchorFromText } from '../lib/schedule';

function jumpToSede(id: string) {
  window.dispatchEvent(new CustomEvent('fda:jump-sede', { detail: id }));
}

export default function ScheduleBoard() {
  const [loading, setLoading] = useState(true);
  const [clases, setClases] = useState<ClasePublica[]>([]);

  useEffect(() => {
    let active = true;
    fetchPublicClasses()
      .then((rows) => {
        if (!active) return;
        setClases(rows);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const findSlot = (dia: string, hora: string) =>
    clases.find((c) => normDia(c.dia) === normDia(dia) && c.hora_inicio === hora);

  return (
    <section class="schedule-content" id="horarios">
      <div class="schedule-title">
        <div>
          <span class="schedule-kicker">Programación semanal</span>
          <h2>Horarios de clases</h2>
        </div>
        <p>Toca una clase programada para ir directo a su sede o desliza horizontalmente en pantallas pequeñas.</p>
      </div>

      <div
        class="schedule-scroll"
        role="region"
        aria-label="Tabla de horarios de lunes a viernes"
        aria-busy={loading}
        tabIndex={0}
      >
        <div class="horario">
          <button
            type="button"
            class="celda schedule-corner"
            onClick={() => jumpToSede('sede-info')}
          >
            Más sobre las clases
          </button>
          {DIAS.map((d) => (
            <div class="dia" key={d}>
              {d}
            </div>
          ))}

          {HORARIOS.map((h) => (
            <>
              <div class="hora" key={`h-${h.clave}`}>
                {h.inicio} - {h.fin}
              </div>
              {DIAS.map((d) => {
                if (loading) {
                  return (
                    <div class="celda-skeleton" key={`sk-${d}-${h.clave}`} aria-hidden="true">
                      <span class="cb-skeleton cb-skeleton-line" />
                      <span class="cb-skeleton cb-skeleton-line cb-skeleton-line-sm" />
                    </div>
                  );
                }

                const slot = findSlot(d, h.inicio);
                if (!slot) {
                  return <div class="celda" key={`${d}-${h.clave}`} />;
                }

                const anchor = sedeAnchorFromText(slot.sede, slot.nombre_clase);
                return (
                  <button
                    type="button"
                    class="celda is-clickable"
                    key={`${d}-${h.clave}`}
                    onClick={() => jumpToSede(anchor)}
                  >
                    <span>{slot.nombre_clase}</span>
                    {slot.sede && <small>{slot.sede}</small>}
                  </button>
                );
              })}
            </>
          ))}
        </div>
      </div>

      <p class="schedule-hint">
        {loading
          ? 'Cargando programación actualizada…'
          : 'La programación se actualiza desde el panel correspondiente. Verifica la disponibilidad antes de asistir.'}
      </p>
    </section>
  );
}
