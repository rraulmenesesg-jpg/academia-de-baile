import { useState } from 'preact/hooks';

interface Discipline {
  id: string;
  label: string;
  shortTitle: string;
  shortDesc: string;
  detailText: string;
  href: string;
  cta: string;
}

const DISCIPLINES: Discipline[] = [
  {
    id: 'dept-kits',
    label: 'Kits',
    shortTitle: '5 a 13 años',
    shortDesc: 'Primer acercamiento al ritmo, coordinación y trabajo en grupo.',
    detailText: 'Un espacio para niñas, niños y jóvenes que quieren comenzar a descubrir el movimiento y aprender en grupo.',
    href: '/clases#sede-info',
    cta: 'Consultar costos y horarios →'
  },
  {
    id: 'dept-basico',
    label: 'Básico',
    shortTitle: 'Fundamentos',
    shortDesc: 'Coordinación, pulso musical y confianza al pisar la pista.',
    detailText: 'Para quienes comienzan. Permite trabajar los fundamentos, la coordinación y la confianza al bailar.',
    href: '/clases#horarios',
    cta: 'Ver programación semanal →'
  },
  {
    id: 'dept-intermedio',
    label: 'Intermedio',
    shortTitle: 'Técnica',
    shortDesc: 'Memoria coreográfica, precisión y ejecución de rutinas.',
    detailText: 'Para personas que ya tienen experiencia y buscan continuar desarrollando su técnica y sus rutinas.',
    href: '/clases#sedes',
    cta: 'Explorar sedes →'
  },
  {
    id: 'dept-rutinas',
    label: 'Rutinas',
    shortTitle: 'Entrenamiento',
    shortDesc: 'Secuencias dinámicas para mantenerse en movimiento grupal.',
    detailText: 'Sesiones enfocadas en practicar secuencias, mantenerse en movimiento y entrenar en grupo.',
    href: '/clases#sede-info',
    cta: 'Detalles de clase →'
  },
  {
    id: 'dept-montajes',
    label: 'Montajes',
    shortTitle: 'Eventos',
    shortDesc: 'Coreografías para XV años, bodas y exhibiciones escénicas.',
    detailText: 'Ideas de coreografía para celebraciones, presentaciones y experiencias especiales.',
    href: '/servicios',
    cta: 'Explorar servicios →'
  }
];

export default function DisciplineIndex() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section class="cb-departments" aria-label="Líneas de trabajo en la academia">
      <ul class="cb-dept-list">
        {DISCIPLINES.map((d) => {
          const isOpen = openId === d.id;
          return (
            <li key={d.id}>
              <button
                type="button"
                class="cb-dept-trigger"
                aria-expanded={isOpen}
                aria-controls={d.id}
                onClick={() => setOpenId(isOpen ? null : d.id)}
              >
                {d.label} <sup>(+)</sup>
              </button>
              <div class="cb-dept-card" aria-hidden="true">
                <strong>{d.shortTitle}</strong>
                <span>{d.shortDesc}</span>
              </div>
              <div class="cb-dept-detail" id={d.id} hidden={!isOpen}>
                <p>{d.detailText}</p>
                <a href={d.href}>{d.cta}</a>
              </div>
            </li>
          );
        })}
      </ul>
      <p>Da tu primer paso. Selecciona una disciplina para consultar su enfoque o revisa las tres sedes disponibles.</p>
    </section>
  );
}
