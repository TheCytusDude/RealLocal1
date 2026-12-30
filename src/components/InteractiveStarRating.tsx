import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Star } from 'lucide-react';
import { Language } from '../types';
import { formatRating } from '../utils/directory';
import { getTranslations } from '../utils/i18n';

interface InteractiveStarRatingProps {
  value: number;
  onChange: (nextRating: number) => void;
  lang: Language;
  disabled?: boolean;
  size?: 'sm' | 'md';
  testId?: string;
  embedded?: boolean;
  showScore?: boolean;
  sliderId?: string;
}

const WIDTH_PERCENT_CLASSES = [
  'w-0',
  'w-[10%]',
  'w-[20%]',
  'w-[30%]',
  'w-[40%]',
  'w-[50%]',
  'w-[60%]',
  'w-[70%]',
  'w-[80%]',
  'w-[90%]',
  'w-full'
] as const;

function getFillWidthClass(fillRatio: number): string {
  const clamped = Math.max(0, Math.min(1, fillRatio));
  const step = Math.round(clamped * 10);
  return WIDTH_PERCENT_CLASSES[step] || 'w-0';
}

export function InteractiveStarRating({
  value,
  onChange,
  lang,
  disabled = false,
  size = 'md',
  testId = 'interactive-star-rating',
  embedded = false,
  showScore = true,
  sliderId
}: InteractiveStarRatingProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [lastClickedStar, setLastClickedStar] = useState<number | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const t = getTranslations(lang).starRating;

  const displayScore = hoverRating !== null ? hoverRating : value;
  const roundedTier = Math.min(5, Math.max(0, Math.round(displayScore)));
  const tierLabels = [t.tier0, t.tier1, t.tier2, t.tier3, t.tier4, t.tier5];
  const activeTierLabel = tierLabels[roundedTier] || t.tier0;

  const iconDims = size === 'sm' ? 'w-5 h-5' : 'w-7 h-7';
  const sliderIconDims = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const btnDims = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';

  const handleSelectStar = (starIndex: number) => {
    if (disabled) return;
    setLastClickedStar(starIndex);
    onChange(starIndex);
  };

  const handleSliderPointerMove = (e: React.PointerEvent<HTMLInputElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const stepped = Math.round(ratio * 50) / 10;
    setHoverRating(stepped);
  };

  return (
    <div
      data-testid={testId}
      className={
        embedded
          ? 'flex flex-wrap items-center justify-between gap-2'
          : 'cc-capsule-track flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]'
      }
      onMouseLeave={() => setHoverRating(null)}
    >
      {sliderId ? (
        <div
          className={`relative inline-flex items-center gap-1.5 py-1 px-1 rounded-lg focus-within:ring-2 focus-within:ring-[var(--brand-accent)] ${
            disabled ? 'opacity-60' : ''
          }`}
        >
          {[1, 2, 3, 4, 5].map((starIndex) => {
            const fillRatio = Math.max(0, Math.min(1, displayScore - (starIndex - 1)));
            const widthClass = getFillWidthClass(fillRatio);
            const isHoveredOrActive = displayScore >= starIndex - 0.5;
            return (
              <span
                key={starIndex}
                className={`relative inline-block ${sliderIconDims} shrink-0 transition-transform duration-200 ease-[var(--ease-pop)] ${
                  !shouldReduceMotion && isHoveredOrActive ? 'scale-110' : 'scale-100'
                }`}
                aria-hidden="true"
              >
                <Star className={`${sliderIconDims} text-[var(--border-strong)] fill-[var(--bg-muted)] transition-colors duration-150`} />
                {fillRatio > 0 && (
                  <span className={`absolute inset-y-0 left-0 overflow-hidden ${widthClass}`}>
                    <Star
                      className={`${sliderIconDims} shrink-0 transition-colors duration-150 text-[var(--amber-star-stroke)] fill-[var(--amber-star)]`}
                    />
                  </span>
                )}
              </span>
            );
          })}
          <input
            id={sliderId}
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={value}
            disabled={disabled}
            onPointerMove={handleSliderPointerMove}
            onPointerLeave={() => setHoverRating(null)}
            onChange={(e) => {
              setHoverRating(null);
              onChange(Number(e.target.value));
            }}
            aria-label={activeTierLabel}
            aria-valuetext={`${formatRating(value)} / 5.0`}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed z-10"
          />
        </div>
      ) : (
        <div className="flex items-center gap-0.5" role="group" aria-label={activeTierLabel}>
          {[1, 2, 3, 4, 5].map((starIndex) => {
            const fillRatio = Math.max(0, Math.min(1, displayScore - (starIndex - 1)));
            const widthClass = getFillWidthClass(fillRatio);
            const shouldBounce = !shouldReduceMotion && lastClickedStar === starIndex;

            return (
              <motion.button
                key={starIndex}
                type="button"
                disabled={disabled}
                data-testid={`${testId}-star-${starIndex}`}
                aria-label={t.rateStarAria.replace('{n}', String(starIndex))}
                aria-pressed={Math.abs(value - starIndex) < 0.05}
                onMouseEnter={() => {
                  if (!disabled) setHoverRating(starIndex);
                }}
                onFocus={() => {
                  if (!disabled) setHoverRating(starIndex);
                }}
                onBlur={() => setHoverRating(null)}
                onClick={() => handleSelectStar(starIndex)}
                whileHover={disabled || shouldReduceMotion ? undefined : { scale: 1.16 }}
                whileTap={disabled || shouldReduceMotion ? undefined : { scale: 0.88 }}
                animate={shouldBounce ? { scale: [1, 1.24, 1] } : { scale: 1 }}
                transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                className={`${btnDims} relative inline-flex items-center justify-center rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]`}
              >
                <span className={`relative inline-block ${iconDims}`}>
                  <Star
                    aria-hidden="true"
                    className={`${iconDims} text-[var(--border-strong)] fill-[var(--bg-muted)] transition-colors duration-150`}
                  />
                  {fillRatio > 0 && (
                    <span className={`absolute inset-y-0 left-0 overflow-hidden ${widthClass}`}>
                      <Star
                        aria-hidden="true"
                        className={`${iconDims} shrink-0 transition-colors duration-150 text-[var(--amber-star-stroke)] fill-[var(--amber-star)]`}
                      />
                    </span>
                  )}
                </span>
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2 ml-auto">
        <AnimatePresence mode="wait">
          <motion.span
            key={`${roundedTier}-${lang}`}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            data-testid={`${testId}-tier-label`}
            className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${
              !shouldReduceMotion ? 'cc-tier-bump' : ''
            } ${
              roundedTier === 5
                ? 'cc-holo-badge border-transparent text-[#e9f8f1]'
                : roundedTier >= 4
                ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)]'
                : roundedTier === 3
                ? 'bg-[var(--amber-chip-bg)] border-[var(--amber-soft-border)] text-[var(--amber-soft-ink)]'
                : roundedTier > 0
                ? 'bg-[var(--danger-soft-bg)] border-[var(--danger-soft-border)] text-[var(--danger-soft-ink)]'
                : 'bg-[var(--bg-muted)] border-[var(--border-subtle)] text-[var(--ink-muted)]'
            }`}
          >
            {activeTierLabel}
          </motion.span>
        </AnimatePresence>

        {showScore && (
          <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            {formatRating(displayScore)} / 5.0
          </span>
        )}
      </div>
    </div>
  );
}
