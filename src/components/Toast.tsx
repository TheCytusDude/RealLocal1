import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Info, Undo2, X } from 'lucide-react';
import { projectMomentum, SPRING_CRITICALLY_DAMPED } from '../utils/motion';

export interface ToastMessage {
  id: string;
  text: string;
  type?: 'success' | 'info';
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  lang?: 'en' | 'vn';
}

const RING_RADIUS = 8;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function UndoCountdownRing({ durationMs }: { durationMs: number }) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    if (shouldReduceMotion || durationMs <= 0) return;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const remaining = Math.max(0, 1 - elapsed / durationMs);
      setProgress(remaining);
      if (remaining > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [durationMs, shouldReduceMotion]);

  const offset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 22 22"
      aria-hidden="true"
      className="-rotate-90 shrink-0"
    >
      <circle
        cx="11"
        cy="11"
        r={RING_RADIUS}
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="2.2"
      />
      <circle
        cx="11"
        cy="11"
        r={RING_RADIUS}
        fill="none"
        stroke="#ffb257"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray={RING_CIRCUMFERENCE}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export function ToastContainer({ toasts, onDismiss, lang = 'en' }: ToastProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  return (
    <div
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] sm:bottom-6 sm:right-6 z-[70] flex flex-col items-end gap-2 pointer-events-none max-w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast, idx) => {
          const depthFromFront = Math.max(0, toasts.length - 1 - idx);
          const scale = shouldReduceMotion ? 1 : Math.max(0.94, 1 - depthFromFront * 0.025);
          const durationMs = toast.durationMs ?? (toast.onAction ? 4500 : 3500);

          return (
            <motion.div
              key={toast.id}
              layout={!shouldReduceMotion}
              drag={shouldReduceMotion ? false : 'x'}
              dragConstraints={{ left: 0 }}
              dragElastic={{ left: 0.14, right: 0.65 }}
              style={{ touchAction: 'pan-y' }}
              onDragEnd={(_e, info) => {
                if (info.offset.x + projectMomentum(info.velocity.x, 0.99) > 96) {
                  onDismiss(toast.id);
                }
              }}
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.95 }}
              transition={shouldReduceMotion ? { duration: 0.12 } : SPRING_CRITICALLY_DAMPED}
              data-testid={toast.onAction ? 'undo-toast-card' : 'toast-card'}
              className={`pointer-events-auto px-5 py-2.5 rounded-xl shadow-layered-lg font-normal text-sm flex items-center gap-2.5 border ${
                shouldReduceMotion ? '' : 'cursor-grab active:cursor-grabbing'
              } ${
                toast.type === 'info'
                  ? 'bg-[#162030] border-[#2c3b54] text-[#e6edf7]'
                  : 'bg-[var(--brand-primary)] border-[var(--brand-soft-ink)]/25 text-[var(--brand-on-primary)]'
              }`}
              role="status"
            >
              {toast.type === 'info' ? (
                <Info aria-hidden="true" className="w-4 h-4 text-[#d9a452] shrink-0" />
              ) : (
                <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#a9e5cc] shrink-0" />
              )}

              <span className="leading-snug">{toast.text}</span>

              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  data-testid="toast-undo-btn"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss(toast.id);
                  }}
                  className="btn-tactile rl-btn-sm ml-1 rounded-lg bg-[#f1f6fb]/15 hover:bg-[#f1f6fb]/25 text-inherit font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <UndoCountdownRing durationMs={durationMs} />
                  <Undo2 aria-hidden="true" className="w-3.5 h-3.5 text-[#d9a452]" />
                  <span>{toast.actionLabel}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="apple-icon-hit btn-tactile ml-1 opacity-80 hover:opacity-100 cursor-pointer shrink-0 p-1 rounded-md"
                aria-label={lang === 'vn' ? 'Đóng thông báo' : 'Dismiss notification'}
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
