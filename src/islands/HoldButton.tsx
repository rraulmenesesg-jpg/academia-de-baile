import { useEffect, useRef, useState } from 'preact/hooks';

interface HoldButtonProps {
  idleLabel: string;
  holdingLabel?: string;
  doneLabel?: string;
  durationMs?: number;
  disabled?: boolean;
  darkSurface?: boolean;
  onConfirm: () => void | Promise<void>;
}

/**
 * Botón de confirmación por presión sostenida ("Mantener para eliminar").
 * Si se suelta o pierde foco antes de completarse, el progreso se vacía a 0.
 */
export default function HoldButton({
  idleLabel,
  holdingLabel = 'Mantén presionado…',
  doneLabel = 'Procesando…',
  durationMs = 1200,
  disabled = false,
  darkSurface = false,
  onConfirm
}: HoldButtonProps) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [completing, setCompleting] = useState(false);

  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const startTimeRef = useRef(0);
  const activeRef = useRef(false);

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => () => stopRaf(), []);

  const drainToZero = () => {
    stopRaf();
    activeRef.current = false;
    setHolding(false);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || progressRef.current <= 0) {
      progressRef.current = 0;
      setProgress(0);
      return;
    }

    const startVal = progressRef.current;
    const drainStart = performance.now();
    const drainDuration = Math.max(120, Math.round(startVal * 260));

    const stepDrain = (now: number) => {
      if (activeRef.current) return;
      const elapsed = now - drainStart;
      const ratio = Math.min(1, elapsed / drainDuration);
      const next = startVal * (1 - ratio);
      progressRef.current = next;
      setProgress(next);

      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(stepDrain);
      } else {
        progressRef.current = 0;
        setProgress(0);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(stepDrain);
  };

  const beginHold = () => {
    if (disabled || completing || activeRef.current) return;
    stopRaf();
    activeRef.current = true;
    setHolding(true);

    const initial = progressRef.current;
    startTimeRef.current = performance.now() - initial * durationMs;

    const tick = async (now: number) => {
      if (!activeRef.current) return;
      const elapsed = now - startTimeRef.current;
      const next = Math.min(1, elapsed / durationMs);
      progressRef.current = next;
      setProgress(next);

      if (next < 1) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      activeRef.current = false;
      setHolding(false);
      setCompleting(true);
      try {
        await onConfirm();
      } finally {
        progressRef.current = 0;
        setProgress(0);
        setCompleting(false);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const cancelHold = () => {
    if (!activeRef.current) return;
    drainToZero();
  };

  const pct = Math.round(progress * 100);
  const label = completing
    ? doneLabel
    : holding
      ? `${holdingLabel} ${pct}%`
      : idleLabel;

  return (
    <button
      type="button"
      class={`cb-hold-btn${holding ? ' is-holding' : ''}${darkSurface ? ' is-dark-surface' : ''}`}
      style={{ '--hold-progress': String(progress) } as Record<string, string>}
      data-hold-high={progress > 0.45 ? 'true' : 'false'}
      disabled={disabled || completing}
      aria-label={`${idleLabel} (mantén presionado ${(durationMs / 1000).toFixed(1)} segundos para confirmar)`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        beginHold();
      }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onLostPointerCapture={cancelHold}
      onBlur={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          beginHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cancelHold();
        }
      }}
    >
      <span class="cb-hold-fill" aria-hidden="true" />
      <span class="cb-hold-label">{label}</span>
    </button>
  );
}
