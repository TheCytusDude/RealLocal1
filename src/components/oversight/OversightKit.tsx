import type { CSSProperties, ReactNode } from 'react';

export type OversightTheme = 'light' | 'dark';

export const KIT = {
  light: {
    bg: '#ffffff',
    sub: '#f2f5f3',
    well: '#eaf0ec',
    fg: '#141a17',
    muted: '#45544c',
    line: '#dde5e0',
    lineStrong: '#cbd6cf',
    shadow:
      '0px 0px 0px 1px rgba(20, 26, 23, 0.055), 0px 1px 1px -0.5px rgba(20, 26, 23, 0.05), 0px 3px 3px -1.5px rgba(20, 26, 23, 0.05), 0px 6px 6px -3px rgba(20, 26, 23, 0.05), 0px 12px 12px -6px rgba(20, 26, 23, 0.05), 0px 24px 24px -12px rgba(20, 26, 23, 0.045)'
  },
  dark: {
    bg: '#14171c',
    sub: '#1b1f26',
    well: '#0e1014',
    fg: '#f5f6f8',
    muted: '#9ca3af',
    line: 'rgba(255, 255, 255, 0.11)',
    lineStrong: 'rgba(255, 255, 255, 0.22)',
    shadow: '0 2px 6px rgba(0, 0, 0, 0.35), 0 12px 28px -12px rgba(0, 0, 0, 0.55)'
  }
} as const;

export const FONT =
  '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export const NUM: CSSProperties = {
  fontVariantNumeric: 'tabular-nums',
  fontFeatureSettings: '"tnum" 1, "cv05" 1'
};

export const LABEL: CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.02em'
};

export function mix(hex: string, pct: number, onto: string = '#ffffff'): string {
  return `color-mix(in oklab, ${hex} ${pct}%, ${onto})`;
}

export function Plate({
  theme = 'light',
  accent = '#007a4b',
  className = '',
  style,
  children,
  testId
}: {
  theme?: OversightTheme;
  accent?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  testId?: string;
}) {
  const k = KIT[theme];
  return (
    <div
      data-testid={testId}
      className={`ow-plate rounded-2xl border p-4 transition-[border-color] duration-150 ${className}`}
      style={{
        fontFamily: FONT,
        backgroundColor: k.bg,
        color: k.fg,
        borderColor: k.line,
        boxShadow: k.shadow,
        backgroundImage: `radial-gradient(240px 120px at 100% 0%, ${mix(accent, theme === 'dark' ? 14 : 7, 'transparent')}, transparent 70%)`,
        ...style
      }}
    >
      {children}
    </div>
  );
}

export function Head({
  theme = 'light',
  accent = '#007a4b',
  icon,
  title,
  chapterIndex,
  right
}: {
  theme?: OversightTheme;
  accent?: string;
  icon?: ReactNode;
  title: string;
  chapterIndex?: string;
  right?: ReactNode;
}) {
  const k = KIT[theme];
  return (
    <div className="flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2 min-w-0">
        {icon && (
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: mix(accent, theme === 'dark' ? 16 : 10, k.sub),
              borderColor: mix(accent, 25, k.line),
              color: theme === 'light' && accent === '#007a4b' ? '#005c36' : accent
            }}
          >
            {icon}
          </span>
        )}
        {chapterIndex && (
          <span aria-hidden="true" className="chapter-index shrink-0">
            {chapterIndex}
          </span>
        )}
        <span
          className="font-extrabold text-xs sm:text-[13px] truncate"
          style={{ color: k.fg }}
        >
          {title}
        </span>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
