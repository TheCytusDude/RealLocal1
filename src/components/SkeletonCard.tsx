/* Lucian UX/UI Prompt #439 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#439 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { Language, Place, Review } from '../types';
import {
  buildSpotlightDispatches,
  getSkeletonLoadDelayMs,
  pickNextSpotlightIndex
} from '../utils/skeletonCard';
import './SkeletonCard.css';

export interface SkeletonCardProps {
  lang?: Language;
  places: Place[];
  reviews: Review[];
  stage?: 'auto' | 'light' | 'dark';
  onSelectSpot?: (place: Place) => void;
  className?: string;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  lang = 'en',
  places,
  reviews,
  stage = 'auto',
  onSelectSpot,
  className
}) => {
  const t =
    lang === 'vn'
      ? {
          curatorFallback: 'Cộng đồng Hoàn Kiếm',
          loading: 'Đang tải thẻ nổi bật…',
          done: 'Đã tải thẻ nổi bật',
          openSpotAria: 'Xem chi tiết {spot}',
          reloadAria: 'Tải thẻ nổi bật khác'
        }
      : {
          curatorFallback: 'Hoàn Kiếm Community',
          loading: 'Loading spotlight card…',
          done: 'Spotlight card loaded',
          openSpotAria: 'View details for {spot}',
          reloadAria: 'Load another spotlight card'
        };
  const items = useMemo(
    () => buildSpotlightDispatches(places, reviews, lang, t.curatorFallback),
    [places, reviews, lang, t.curatorFallback]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [liveMessage, setLiveMessage] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const timerRef = useRef<number>(0);
  const mountedRef = useRef(true);
  const hasInitializedRef = useRef(false);
  const labelsRef = useRef({ loading: t.loading, done: t.done });
  labelsRef.current = { loading: t.loading, done: t.done };

  const startLoadCycle = useCallback(
    (advanceItem: boolean, currentCount: number) => {
      window.clearTimeout(timerRef.current);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const delayMs = getSkeletonLoadDelayMs(prefersReducedMotion);

      setIsLoading(true);
      setLiveMessage(labelsRef.current.loading);

      if (advanceItem && currentCount > 1) {
        setActiveIndex((prev) => pickNextSpotlightIndex(prev, currentCount));
        setImgFailed(false);
      }

      timerRef.current = window.setTimeout(() => {
        if (!mountedRef.current) return;
        setIsLoading(false);
        setLiveMessage(labelsRef.current.done);
      }, delayMs);
    },
    []
  );

  useEffect(() => {
    mountedRef.current = true;
    if (!hasInitializedRef.current && items.length > 0) {
      hasInitializedRef.current = true;
      startLoadCycle(false, items.length);
    }

    return () => {
      mountedRef.current = false;
      window.clearTimeout(timerRef.current);
    };
  }, [startLoadCycle, items.length]);

  if (items.length === 0) return null;

  const safeIndex = activeIndex % items.length;
  const activeItem = items[safeIndex];
  const openAria = t.openSpotAria.replace('{spot}', activeItem.place.name);
  const stageAttr = stage === 'auto' ? undefined : stage;

  return (
    <div
      className={['u439', isLoading ? 'is-loading' : '', className ?? '']
        .filter(Boolean)
        .join(' ')}
      data-stage={stageAttr}
      data-testid="skeleton-spotlight-card-root"
    >
      <article
        className="u439-c"
        aria-busy={isLoading}
        data-testid="skeleton-spotlight-card"
      >
        <div className="u439-real">
          <div className="u439-im" style={{ '--d': '0s' } as React.CSSProperties}>
            {activeItem.imageUrl && !imgFailed ? (
              <img
                src={activeItem.imageUrl}
                alt={activeItem.place.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <div className="u439-art" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
            )}
          </div>

          <div className="u439-tx" style={{ '--d': '.12s' } as React.CSSProperties}>
            <div className="u439-tg">{activeItem.zoneTag}</div>
            <div className="u439-tt">
              {onSelectSpot ? (
                <button
                  type="button"
                  className="u439-tt-btn"
                  aria-label={openAria}
                  onClick={() => onSelectSpot(activeItem.place)}
                  tabIndex={isLoading ? -1 : 0}
                >
                  {activeItem.title}
                </button>
              ) : (
                activeItem.title
              )}
            </div>
          </div>

          <div
            className="u439-mt"
            style={
              {
                '--d': '.22s',
                padding: '0 6px 4px',
                marginTop: 0
              } as React.CSSProperties
            }
          >
            <span className="u439-av" aria-hidden="true">
              {activeItem.authorInitial}
            </span>
            <span className="u439-mt-txt">{activeItem.authorMeta}</span>
          </div>
        </div>

        <div className="u439-sk" aria-hidden="true">
          <i className="u439-im" style={{ '--d': '0s' } as React.CSSProperties} />
          <div className="u439-tx" style={{ '--d': '.12s' } as React.CSSProperties}>
            <i className="a" />
            <i className="b" />
            <i className="c" />
          </div>
          <div
            className="u439-mt"
            style={
              {
                '--d': '.22s',
                padding: '0 6px 4px',
                marginTop: 0
              } as React.CSSProperties
            }
          >
            <i />
            <i />
          </div>
        </div>
      </article>

      <button
        type="button"
        className="u439-rl"
        data-testid="skeleton-spotlight-reload-btn"
        aria-label={t.reloadAria}
        onClick={() => startLoadCycle(true, items.length)}
      >
        <RotateCw aria-hidden="true" />
      </button>

      <p className="u439-live" role="status" aria-live="polite">
        {liveMessage}
      </p>
    </div>
  );
};
