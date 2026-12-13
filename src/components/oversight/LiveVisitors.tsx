import { Eye, Pause, Play, Users } from 'lucide-react';
import { Language } from '../../types';
import { formatViewCount } from '../../utils/views';
import { Head, KIT, LABEL, mix, NUM, OversightTheme, Plate } from './OversightKit';

export interface LiveVisitorsProps {
  lang?: Language;
  theme?: OversightTheme;
  accent?: string;
  title?: string;
  placeCount?: number;
  reviewCount?: number;
  totalViews?: number;
  activeViewers?: number;
  paused?: boolean;
  onTogglePause?: () => void;
  className?: string;
}

export default function LiveVisitors({
  lang = 'en',
  theme = 'light',
  accent = '#007a4b',
  title,
  placeCount = 0,
  reviewCount = 0,
  totalViews = 0,
  activeViewers = 1,
  paused = false,
  onTogglePause,
  className = ''
}: LiveVisitorsProps) {
  const k = KIT[theme];
  const inkAccent = theme === 'light' && accent === '#007a4b' ? '#005c36' : accent;

  const heading =
    title ?? (lang === 'vn' ? 'Thống Kê Trực Tiếp' : 'Live Guide Pulse');
  const liveLabel = paused
    ? lang === 'vn'
      ? 'Tạm dừng'
      : 'Paused'
    : lang === 'vn'
    ? 'Đồng bộ thực'
    : 'Real-time';
  const toggleText = paused
    ? lang === 'vn'
      ? 'Tiếp tục'
      : 'Resume'
    : lang === 'vn'
    ? 'Tạm dừng'
    : 'Pause';
  const totalViewsLabel = lang === 'vn' ? 'Tổng lượt xem' : 'Total views';
  const spotsLabel = lang === 'vn' ? 'Quán ăn' : 'Places';
  const reviewsLabel = lang === 'vn' ? 'Bình luận' : 'Comments';
  const dinersOnlineLabel = lang === 'vn' ? 'đang xem' : 'viewing now';

  return (
    <Plate theme={theme} accent={accent} className={className} testId="live-visitors-widget">
      <div className="flex flex-col gap-3">
        <Head
          theme={theme}
          accent={accent}
          icon={<Users className="w-3.5 h-3.5" strokeWidth={2.3} />}
          chapterIndex="03"
          title={heading}
          right={
            onTogglePause ? (
              <button
                type="button"
                data-testid="live-visitors-toggle"
                aria-pressed={paused}
                onClick={onTogglePause}
                className="min-h-[28px] px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                style={{
                  backgroundColor: k.sub,
                  borderColor: paused ? k.lineStrong : mix(accent, 30, k.line),
                  color: paused ? k.muted : inkAccent
                }}
              >
                {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{toggleText}</span>
              </button>
            ) : undefined
          }
        />

        {/* Real-time Active Viewers + Total Views */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span
              data-testid="live-visitors-count"
              className="font-extrabold text-2xl leading-none tracking-tight"
              style={{ ...NUM, color: k.fg }}
            >
              {activeViewers}
            </span>
            <span className="text-xs font-semibold" style={{ color: k.muted }}>
              {dinersOnlineLabel}
            </span>
          </div>

          <span
            data-testid="live-visitors-status"
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold"
            style={{
              backgroundColor: paused ? k.well : mix(accent, 11, k.sub),
              borderColor: paused ? k.line : mix(accent, 28, k.line),
              color: paused ? k.muted : inkAccent
            }}
          >
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: paused ? k.muted : inkAccent }}
            />
            <span>{liveLabel}</span>
          </span>
        </div>

        {/* Grounded 3-Stat Row: Views · Places · Comments */}
        <div
          className="grid grid-cols-3 divide-x pt-2 border-t"
          style={{ borderColor: k.line }}
        >
          <div className="pr-2">
            <div className="flex items-center gap-1" style={{ ...LABEL, color: k.muted }}>
              <Eye className="w-3 h-3" />
              <span>{totalViewsLabel}</span>
            </div>
            <div
              data-testid="live-total-views-stat"
              className="text-sm font-extrabold"
              style={{ ...NUM, color: k.fg }}
            >
              {formatViewCount(totalViews)}
            </div>
          </div>
          <div className="px-2">
            <div style={{ ...LABEL, color: k.muted }}>{spotsLabel}</div>
            <div className="text-sm font-extrabold" style={{ ...NUM, color: k.fg }}>
              {placeCount}
            </div>
          </div>
          <div className="pl-2">
            <div style={{ ...LABEL, color: k.muted }}>{reviewsLabel}</div>
            <div className="text-sm font-extrabold" style={{ ...NUM, color: inkAccent }}>
              {reviewCount}
            </div>
          </div>
        </div>
      </div>
    </Plate>
  );
}
