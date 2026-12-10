import {
  useState,
  useEffect,
  useRef,
  useId,
  type KeyboardEvent
} from 'react';
import { Check, Crop, MoreHorizontal } from 'lucide-react';
import { Head, KIT, LABEL, mix, NUM, OversightTheme, Plate } from './OversightKit';

/**
 * Aspect Ratio Picker: choose a crop ratio from shape buttons or a menu of
 * extra presets, and watch the crop frame morph to fit.
 * Oversight Widgets · Interactive Controls
 */
export interface AspectRatioPickerProps {
  theme?: OversightTheme;
  accent?: string;
  title?: string;
  value?: string;
  options?: string[];
  more?: string[];
  longEdge?: number;
  image?: string;
  onChange?: (ratio: string) => void;
  className?: string;
}

export function parseAspectRatio(ratioStr: string): number {
  const parts = ratioStr.split(':').map(Number);
  const w = parts[0];
  const h = parts[1];
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0 ? w / h : 16 / 10;
}

export function computeCropDimensions(
  ratioStr: string,
  longEdge: number = 1920
): { width: number; height: number } {
  const r = parseAspectRatio(ratioStr);
  const safeLong = Math.max(120, Math.round(longEdge));
  if (r >= 1) {
    return { width: safeLong, height: Math.max(1, Math.round(safeLong / r)) };
  }
  return { width: Math.max(1, Math.round(safeLong * r)), height: safeLong };
}

function RatioShape({ ratio }: { ratio: string }) {
  const r = parseAspectRatio(ratio);
  const w = r >= 1 ? 18 : 18 * r;
  const h = r >= 1 ? 18 / r : 18;
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <rect
        x={(24 - w) / 2}
        y={(24 - h) / 2}
        width={Math.max(3, w)}
        height={Math.max(3, h)}
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function AspectRatioPicker({
  theme = 'light',
  accent = '#007a4b',
  title = 'Aspect ratio',
  value = '16:10',
  options = ['16:10', '1:1', '16:9'],
  more = ['9:16', '4:5', '3:2', '21:9'],
  longEdge = 1920,
  image,
  onChange,
  className = ''
}: AspectRatioPickerProps) {
  const k = KIT[theme];
  const uid = useId().replace(/:/g, '');
  const [sel, setSel] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setSel(value);
  }
  const [menu, setMenu] = useState(false);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const menuEl = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 280, h: 140 });

  const pick = (v: string) => {
    setSel(v);
    setMenu(false);
    if (v !== sel) onChange?.(v);
  };

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) {
        setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!menu) return;
    const items = menuEl.current?.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]');
    const on = [...(items ?? [])].find((b) => b.getAttribute('aria-checked') === 'true') ?? items?.[0];
    on?.focus({ preventScroll: true });
    const away = (e: Event) => {
      if (!menuEl.current?.contains(e.target as Node) && !moreBtn.current?.contains(e.target as Node)) {
        setMenu(false);
      }
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [menu]);

  const menuKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menuEl.current?.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]') ?? [])];
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setMenu(false);
      moreBtn.current?.focus();
    }
  };

  const r = parseAspectRatio(sel);
  const pad = 16;
  const maxW = Math.max(40, size.w - pad * 2);
  const maxH = Math.max(40, size.h - pad * 2);
  let frameW = maxW;
  let frameH = frameW / r;
  if (frameH > maxH) {
    frameH = maxH;
    frameW = frameH * r;
  }

  const outDims = computeCropDimensions(sel, longEdge);
  const isMoreActive = more.includes(sel);

  return (
    <Plate theme={theme} accent={accent} className={className} testId="aspect-ratio-picker">
      <div className="flex flex-col gap-3">
        <Head
          theme={theme}
          accent={accent}
          icon={<Crop className="w-3.5 h-3.5" strokeWidth={2.3} />}
          title={title}
          right={
            <span
              data-testid="aspect-ratio-readout"
              className="text-[11px] font-bold px-2 py-0.5 rounded-md border"
              style={{
                ...NUM,
                color: accent,
                backgroundColor: mix(accent, theme === 'dark' ? 14 : 9, k.sub),
                borderColor: mix(accent, 25, k.line)
              }}
            >
              {sel} · {outDims.width}×{outDims.height}px
            </span>
          }
        />

        {/* Shape Options + More Menu */}
        <div className="relative flex items-center gap-1.5 flex-wrap" role="group" aria-label={title}>
          {options.map((opt) => {
            const active = sel === opt;
            return (
              <button
                key={opt}
                type="button"
                data-testid={`aspect-ratio-option-${opt}`}
                aria-pressed={active}
                onClick={() => pick(opt)}
                className="min-h-[34px] px-2.5 py-1 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                style={{
                  ...NUM,
                  backgroundColor: active ? mix(accent, theme === 'dark' ? 20 : 12, k.bg) : k.sub,
                  borderColor: active ? accent : k.line,
                  color: active ? (theme === 'dark' ? k.fg : accent) : k.muted
                }}
              >
                <RatioShape ratio={opt} />
                <span>{opt}</span>
              </button>
            );
          })}

          {more.length > 0 && (
            <div className="relative">
              <button
                ref={moreBtn}
                type="button"
                data-testid="aspect-ratio-more-btn"
                aria-haspopup="menu"
                aria-expanded={menu}
                aria-controls={`aspect-menu-${uid}`}
                onClick={() => setMenu((m) => !m)}
                className="min-h-[34px] px-2.5 py-1 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition-colors duration-150 cursor-pointer"
                style={{
                  ...NUM,
                  backgroundColor: isMoreActive
                    ? mix(accent, theme === 'dark' ? 20 : 12, k.bg)
                    : k.sub,
                  borderColor: isMoreActive || menu ? accent : k.line,
                  color: isMoreActive ? accent : k.muted
                }}
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
                <span>{isMoreActive ? sel : 'More'}</span>
              </button>

              {menu && (
                <div
                  ref={menuEl}
                  id={`aspect-menu-${uid}`}
                  role="menu"
                  aria-label="More aspect ratios"
                  onKeyDown={menuKeys}
                  className="absolute left-0 top-[calc(100%+6px)] z-30 min-w-[148px] rounded-xl border p-1.5 shadow-xl flex flex-col gap-0.5"
                  style={{
                    backgroundColor: k.bg,
                    borderColor: k.lineStrong
                  }}
                >
                  {more.map((opt) => {
                    const checked = sel === opt;
                    const dims = computeCropDimensions(opt, longEdge);
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="menuitemradio"
                        aria-checked={checked}
                        data-testid={`aspect-ratio-option-${opt}`}
                        onClick={() => pick(opt)}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                        style={{
                          ...NUM,
                          backgroundColor: checked ? mix(accent, 12, k.sub) : 'transparent',
                          color: checked ? accent : k.fg
                        }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <RatioShape ratio={opt} />
                          <span>{opt}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px]" style={{ color: k.muted }}>
                          {dims.width}×{dims.height}
                          {checked && <Check className="w-3 h-3" style={{ color: accent }} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Morphing Crop Frame Preview */}
        <div
          ref={box}
          className="relative w-full h-[136px] rounded-xl overflow-hidden border flex items-center justify-center"
          style={{
            backgroundColor: k.well,
            borderColor: k.line
          }}
        >
          {image && (
            <img
              src={image}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-30 blur-[1px] pointer-events-none"
            />
          )}

          {/* Animated Morphing Crop Frame */}
          <div
            data-testid="aspect-ratio-morph-frame"
            className="relative rounded-lg overflow-hidden border-2 transition-[width,height,border-color] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-md flex items-center justify-center"
            style={{
              width: Math.round(frameW),
              height: Math.round(frameH),
              borderColor: accent,
              boxShadow: `0 0 0 9999px rgba(30, 27, 25, 0.28), 0 0 18px ${mix(accent, 35, 'transparent')}`
            }}
          >
            {image && (
              <img
                src={image}
                alt={`Crop preview (${sel})`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pointer-events-none"
              />
            )}
            <span
              className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold pointer-events-none"
              style={LABEL}
            >
              {sel}
            </span>
          </div>
        </div>
      </div>
    </Plate>
  );
}
