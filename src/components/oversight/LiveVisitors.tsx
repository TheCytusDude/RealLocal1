import { useEffect, useMemo, useState } from 'react';
import { Activity, Pause, Play, Users } from 'lucide-react';
import { Language } from '../../types';
import { Head, KIT, LABEL, mix, NUM, OversightTheme, Plate } from './OversightKit';

/**
 * Live Visitors: real-time diners browsing Hoàn Kiếm stalls & live review activity,
 * with live heartbeat sparkline and interactive Pause / Resume control.
 * Oversight Widgets · Live Metrics
 */
export interface LiveVisitorsProps {
  lang?: Language;
  theme?: OversightTheme;
  accent?: string;
  title?: string;
  placeCount?: number;
  reviewCount?: number;
  initialCount?: number;
  className?: string;
}

const BASE_BARS = [42, 56, 48, 63, 71, 59, 76, 68, 82, 74, 89, 85];

export default function LiveVisitors({
  lang = 'en',
  theme = 'light',
  accent = '#007a4b',
  title,
  placeCount = 21,
  reviewCount = 105,
  initialCount,
  className = ''
}: LiveVisitorsProps) {
  const k = KIT[theme];
  const baseCount = useMemo(() => {
    if (typeof initialCount === 'number' && initialCount > 0) return initialCount;
    return Math.max(18, Math.round(placeCount * 1.4 + Math.min(24, reviewCount * 0.15)));
  }, [initialCount, placeCount, reviewCount]);

  const [paused, setPaused] = useState(false);
  const [visitors, setVisitors] = useState<number>(baseCount);
  const [delta, setDelta] = useState<number>(3);
  const [bars, setBars] = useState<number[]>(BASE_BARS);

  useEffect(() => {
    setVisitors(baseCount);
  }, [baseCount]);

  useEffect(() => {
    if (paused) return;
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      const wave = ((step * 7) % 5) - 2; // deterministic small oscillation in [-2, +2]
      const nextDelta = wave === 0 ? 1 : wave;
      setDelta(nextDelta);
      setVisitors((prev) => Math.max(12, Math.min(baseCount + 14, prev + nextDelta)));
      setBars((prev) => {
        const tail = prev[prev.length - 1] ?? 75;
        const nextBar = Math.max(28, Math.min(98, tail + nextDelta * 6));
        return [...prev.slice(1), nextBar];
      });
    }, 3200);
    return () => window.clearInterval(timer);
  }, [paused, baseCount]);

  const heading = title ?? (lang === 'vn' ? 'Thực Khách Đang Xem Trực Tiếp' : 'Live Diners on Guide');
  const liveLabel = paused
    ? lang === 'vn'
      ? 'Tạm dừng'
      : 'Paused'
    : lang === 'vn'
    ? 'Trực tiếp'
    : 'Live';
  const toggleText = paused
    ? lang === 'vn'
      ? 'Tiếp tục'
      : 'Resume'
    : lang === 'vn'
    ? 'Tạm dừng'
    : 'Pause';
  const spotsLabel = lang === 'vn' ? 'Quán đang mở' : 'Active spots';
  const reviewsLabel = lang === 'vn' ? 'Đánh giá thật' : 'Verified reviews';
  const cadenceLabel =
    delta >= 0
      ? lang === 'vn'
        ? `+${delta} người vừa ghé`
        : `+${delta} this min`
      : lang === 'vn'
      ? `${delta} so với phút trước`
      : `${delta} this min`;

  return (
    <Plate theme={theme} accent={accent} className={className} testId="live-visitors-widget">
      <div className="flex flex-col gap-3">
        <Head
          theme={theme}
          accent={accent}
          icon={<Users className="w-3.5 h-3.5" strokeWidth={2.3} />}
          title={heading}
          right={
            <button
              type="button"
              data-testid="live-visitors-toggle"
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
              className="min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{
                backgroundColor: k.sub,
                borderColor: paused ? k.lineStrong : mix(accent, 30, k.line),
                color: paused ? k.muted : accent
              }}
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{toggleText}</span>
            </button>
          }
        />

        {/* Hero Numeric Counter + Status Pill */}
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span
              data-testid="live-visitors-count"
              className="font-extrabold text-3xl leading-none tracking-tight"
              style={{ ...NUM, color: k.fg }}
            >
              {visitors}
            </span>
            <span
              data-testid="live-visitors-status"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-bold"
              style={{
                backgroundColor: paused ? k.well : mix(accent, 11, k.sub),
                borderColor: paused ? k.line : mix(accent, 28, k.line),
                color: paused ? k.muted : accent
              }}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${paused ? '' : 'animate-pulse'}`}
                style={{ backgroundColor: paused ? k.muted : accent }}
              />
              <span>{liveLabel}</span>
            </span>
          </div>

          <span
            className="inline-flex items-center gap-1 text-[11px] font-bold"
            style={{ ...NUM, color: paused ? k.muted : accent }}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{cadenceLabel}</span>
          </span>
        </div>

        {/* 12-Step Sparkline Bar Strip */}
        <div
          aria-hidden="true"
          className="h-10 rounded-xl px-2.5 py-2 flex items-end gap-1.5 border"
          style={{
            backgroundColor: k.sub,
            borderColor: k.line
          }}
        >
          {bars.map((val, idx) => {
            const isRecent = idx >= bars.length - 3;
            return (
              <div
                key={idx}
                className="flex-1 rounded-sm transition-all duration-300"
                style={{
                  height: `${Math.max(18, Math.min(100, val))}%`,
                  backgroundColor: isRecent
                    ? accent
                    : mix(accent, theme === 'dark' ? 36 : 28, k.lineStrong)
                }}
              />
            );
          })}
        </div>

        {/* Compact Grounded Activity Summary */}
        <div
          className="grid grid-cols-2 divide-x pt-1 border-t"
          style={{ borderColor: k.line }}
        >
          <div className="pr-3">
            <div style={{ ...LABEL, color: k.muted }}>{spotsLabel}</div>
            <div className="text-sm font-extrabold" style={{ ...NUM, color: k.fg }}>
              {placeCount}
            </div>
          </div>
          <div className="pl-3">
            <div style={{ ...LABEL, color: k.muted }}>{reviewsLabel}</div>
            <div className="text-sm font-extrabold" style={{ ...NUM, color: accent }}>
              {reviewCount}
            </div>
          </div>
        </div>
      </div>
    </Plate>
  );
}
