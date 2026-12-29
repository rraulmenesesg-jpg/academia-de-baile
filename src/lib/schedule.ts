export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'] as const;

export const DIAS_SEMANA_CAL = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

export const MESES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
] as const;

export const HORARIOS = [
  { clave: '1300', inicio: '1:00', fin: '2:30' },
  { clave: '1430', inicio: '2:30', fin: '4:00' },
  { clave: '1600', inicio: '4:00', fin: '5:30' },
  { clave: '1730', inicio: '5:30', fin: '7:00' },
  { clave: '1900', inicio: '7:00', fin: '8:30' },
  { clave: '2030', inicio: '8:30', fin: '9:30' }
] as const;

export function normDia(d: string | null | undefined): string {
  return String(d ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function indiceDia(d: string): number {
  const idx = DIAS.findIndex((x) => normDia(x) === normDia(d));
  return idx === -1 ? 99 : idx;
}

export function indiceHora(h: string): number {
  const idx = HORARIOS.findIndex((x) => x.inicio === h);
  return idx === -1 ? 99 : idx;
}

export function rangoHora(h: string): string {
  const found = HORARIOS.find((x) => x.inicio === h);
  return found ? `${found.inicio} - ${found.fin}` : h;
}

export function sedeAnchorFromText(sede?: string | null, nombreClase?: string | null): string {
  const raw = `${sede ?? ''} ${nombreClase ?? ''}`.toLowerCase();
  if (raw.includes('santa') || raw.includes('sma')) return 'sede-sma';
  if (raw.includes('otumba') || raw.includes('otm')) return 'sede-otm';
  return 'sede-axa';
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysIso(offsetDays: number): string {
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  now.setDate(now.getDate() + offsetDays);
  return toIsoDate(now);
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return 'Sin fecha';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const [y, m, d] = parts;
  return `${d} ${MESES_ES[m - 1]?.slice(0, 3) ?? m} ${y}`;
}

export function getCountdownInfo(
  fechaEvento?: string | null,
  estado?: 'pendiente' | 'confirmado' | 'realizado'
): { text: string; tone: 'soon' | 'normal' | 'past' } {
  if (estado === 'realizado') {
    return { text: 'Realizado', tone: 'past' };
  }
  if (!fechaEvento) {
    return { text: 'Sin fecha', tone: 'normal' };
  }
  const parts = fechaEvento.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { text: fechaEvento, tone: 'normal' };
  }

  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays === 0) return { text: 'Hoy es el evento', tone: 'soon' };
  if (diffDays === 1) return { text: 'Falta 1 día', tone: 'soon' };
  if (diffDays > 1 && diffDays <= 7) return { text: `Faltan ${diffDays} días`, tone: 'soon' };
  if (diffDays > 7) return { text: `Faltan ${diffDays} días`, tone: 'normal' };
  const abs = Math.abs(diffDays);
  return { text: abs === 1 ? 'Hace 1 día' : `Hace ${abs} días`, tone: 'past' };
}

export interface ChoqueInfo {
  email: string;
  motivos: string[];
}

export interface EventoComparable {
  id: number;
  dia: string;
  hora_inicio: string;
  quinceanera: string;
  fecha_evento?: string | null;
  chambelanes: string[];
}

/**
 * Detecta choques (no bloqueantes) cuando un chambelán está asignado a:
 * - 2+ eventos en la misma fecha real (`fecha_evento`), o
 * - 2+ ensayos en el mismo día de la semana y horario (`dia` + `hora_inicio`).
 */
export function detectarChoques(
  candidato: Pick<EventoComparable, 'dia' | 'hora_inicio' | 'fecha_evento' | 'chambelanes'>,
  todos: EventoComparable[],
  ignoreId: number | null = null
): ChoqueInfo[] {
  if (!candidato.chambelanes.length) return [];

  const choques: ChoqueInfo[] = [];
  for (const email of candidato.chambelanes) {
    const motivos: string[] = [];
    const otros = todos.filter((ev) => ev.id !== ignoreId && ev.chambelanes.includes(email));

    if (candidato.fecha_evento) {
      const mismaFecha = otros.filter((ev) => ev.fecha_evento && ev.fecha_evento === candidato.fecha_evento);
      if (mismaFecha.length > 0) {
        motivos.push(
          `mismo día de evento (${formatShortDate(candidato.fecha_evento)}) con ${mismaFecha.map((x) => x.quinceanera).join(', ')}`
        );
      }
    }

    const mismoEnsayo = otros.filter(
      (ev) => normDia(ev.dia) === normDia(candidato.dia) && ev.hora_inicio === candidato.hora_inicio
    );
    if (mismoEnsayo.length > 0) {
      motivos.push(
        `mismo horario de ensayo (${candidato.dia} ${rangoHora(candidato.hora_inicio)}) con ${mismoEnsayo.map((x) => x.quinceanera).join(', ')}`
      );
    }

    if (motivos.length > 0) {
      choques.push({ email, motivos });
    }
  }
  return choques;
}

export function buildMonthGrid(year: number, monthIndex: number): Array<{ date: Date; iso: string; inMonth: boolean }> {
  const first = new Date(year, monthIndex, 1);
  // Lunes = 0 .. Domingo = 6
  const startOffset = (first.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - startOffset);

  const cells: Array<{ date: Date; iso: string; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      date: d,
      iso: toIsoDate(d),
      inMonth: d.getMonth() === monthIndex
    });
  }
  return cells;
}

/**
 * Redimensiona una imagen en el navegador a <= 200px para guardarla ligera en localStorage.
 */
export function resizeAvatarFile(file: File, maxSize = 200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen no válida'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
