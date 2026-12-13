/* Lucian UX/UI Prompt #223 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#223 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Place } from '../types';
import { extractCleanFoodName, formatPriceLevel, formatRating } from '../utils/directory';
import {
  computeStickyCardTransforms,
  getStickyCardTopPx,
  selectStickyStackPlaces
} from '../utils/stickyCardStack';
import './StickyCardStack.css';

const CARD_BACKGROUNDS = [
  'linear-gradient(150deg, #005c36, #007a4b)',
  'linear-gradient(150deg, #b45309, #c2410c)',
  'linear-gradient(150deg, #0f766e, #0e7490)',
  'linear-gradient(150deg, #9d174d, #7e22ce)'
] as const;

export interface StickyCardStackProps {
  places: Place[];
  heading: string;
  scrollAriaLabel: string;
  ctaLabel: string;
  onSelectPlace: (place: Place) => void;
  onCtaClick: () => void;
  stage?: 'auto' | 'light' | 'dark';
  dataTestId?: string;
}

export const StickyCardStack: React.FC<StickyCardStackProps> = ({
  places,
  heading,
  scrollAriaLabel,
  ctaLabel,
  onSelectPlace,
  onCtaClick,
  stage = 'auto',
  dataTestId = 'sticky-card-stack'
}) => {
  const stackPlaces = useMemo(() => selectStickyStackPlaces(places, 4), [places]);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const rafRef = useRef<number>(0);

  const draw = useCallback(() => {
    rafRef.current = 0;
    const sc = scrollerRef.current;
    if (!sc) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scRect = sc.getBoundingClientRect();
    const k = sc.offsetHeight / (scRect.height || 1);
    const activeCards = cardRefs.current.slice(0, stackPlaces.length);
    const pos = activeCards.map((cardEl) => {
      if (!cardEl) return 0;
      return (cardEl.getBoundingClientRect().top - scRect.top) * k;
    });

    const transforms = computeStickyCardTransforms(pos, prefersReducedMotion);

    transforms.forEach((tr, i) => {
      const cardEl = activeCards[i];
      const shadeEl = shadeRefs.current[i];
      if (cardEl) {
        cardEl.style.transform = `scale(${tr.scale})`;
      }
      if (shadeEl) {
        shadeEl.style.opacity = String(tr.shadeOpacity);
      }
    });
  }, [stackPlaces.length]);

  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc) return;

    const handleScroll = () => {
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(draw);
      }
    };

    sc.addEventListener('scroll', handleScroll, { passive: true });
    rafRef.current = window.requestAnimationFrame(draw);

    return () => {
      sc.removeEventListener('scroll', handleScroll);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [draw]);

  if (stackPlaces.length === 0) {
    return null;
  }

  const stageAttr = stage === 'auto' ? undefined : stage;

  return (
    <div
      className="u223"
      data-stage={stageAttr}
      data-testid={dataTestId}
    >
      <div
        ref={scrollerRef}
        className="u223-sc"
        tabIndex={0}
        aria-label={scrollAriaLabel}
        data-testid="u223-scroller"
      >
        <p className="u223-k">{heading}</p>

        <div className="u223-list">
          {stackPlaces.map((place, i) => {
            const indexTag = String(i + 1).padStart(2, '0');
            const dish = extractCleanFoodName(place.featuredDish || place.vietnameseDish);
            const priceLabel = place.priceRange || formatPriceLevel(place.priceLevel).symbols;
            const description = `${dish} · ${place.zone} · ★ ${formatRating(place.rating)} (${priceLabel})`;

            return (
              <article
                key={place.id}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                role="button"
                tabIndex={0}
                data-testid={`u223-card-${i}`}
                onClick={() => onSelectPlace(place)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPlace(place);
                  }
                }}
                className="u223-c"
                style={{
                  top: `${getStickyCardTopPx(i)}px`,
                  background: CARD_BACKGROUNDS[i % CARD_BACKGROUNDS.length]
                }}
              >
                <span className="u223-art" aria-hidden="true" />
                <i>{indexTag}</i>
                <b>{place.name}</b>
                <p>{description}</p>
                <span
                  ref={(el) => {
                    shadeRefs.current[i] = el;
                  }}
                  className="u223-sh"
                  aria-hidden="true"
                />
              </article>
            );
          })}
        </div>

        <div className="u223-end">
          <button
            type="button"
            data-testid="u223-cta-btn"
            onClick={onCtaClick}
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
