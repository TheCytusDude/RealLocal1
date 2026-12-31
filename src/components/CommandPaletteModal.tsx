import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Command,
  Dices,
  Languages,
  MapPin,
  MessageSquarePlus,
  PlusCircle,
  Search,
  Star,
  X
} from 'lucide-react';
import { Language, Place } from '../types';
import {
  extractCleanFoodName,
  formatRating,
  pickRandomActivePlace,
  searchCommandPaletteSpots
} from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { MOTION_CURVE_OUT_EXPO } from '../utils/motion';

interface CommandPaletteModalProps {
  isOpen: boolean;
  lang: Language;
  places: Place[];
  selectedPlaceId: string;
  onClose: () => void;
  onSelectPlace: (place: Place) => void;
  onWriteReview: (placeId: string) => void;
  onOpenAddPlace: () => void;
  onToggleLang: () => void;
}

interface PaletteActionItem {
  id: 'random' | 'review' | 'add' | 'lang';
  label: string;
  keywords: string;
  run: () => void;
}

export function CommandPaletteModal({
  isOpen,
  lang,
  places,
  selectedPlaceId,
  onClose,
  onSelectPlace,
  onWriteReview,
  onOpenAddPlace,
  onToggleLang
}: CommandPaletteModalProps) {
  const t = getTranslations(lang).commandPalette;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIdx(0);
    const frameId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [isOpen]);

  const matchingSpots = useMemo(
    () => searchCommandPaletteSpots(places, query, 7),
    [places, query]
  );

  const actions: PaletteActionItem[] = useMemo(() => {
    const allActions: PaletteActionItem[] = [
      {
        id: 'random',
        label: t.actionRandom,
        keywords: 'random dice surprise me chon ngau nhien',
        run: () => {
          const chosen = pickRandomActivePlace(places, selectedPlaceId);
          onClose();
          if (chosen) {
            onSelectPlace(chosen);
          }
        }
      },
      {
        id: 'review',
        label: t.actionReview,
        keywords: 'write review taste note viet danh gia',
        run: () => {
          const fallback = selectedPlaceId || places.find((p) => !p.isPlaceholder)?.id || 'place-1';
          onClose();
          onWriteReview(fallback);
        }
      },
      {
        id: 'add',
        label: t.actionAddSpot,
        keywords: 'add spot missing place them quan moi',
        run: () => {
          onClose();
          onOpenAddPlace();
        }
      },
      {
        id: 'lang',
        label: t.actionLang,
        keywords: 'language english vietnamese ngon ngu tieng viet anh',
        run: () => {
          onToggleLang();
          onClose();
        }
      }
    ];

    const q = query.trim().toLowerCase();
    if (!q) return allActions;
    return allActions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.keywords.includes(q)
    );
  }, [t, places, selectedPlaceId, query, onClose, onSelectPlace, onWriteReview, onOpenAddPlace, onToggleLang]);

  const flatEntries = useMemo(() => {
    const list: Array<
      | { kind: 'spot'; place: Place }
      | { kind: 'action'; action: PaletteActionItem }
    > = [];
    for (const place of matchingSpots) {
      list.push({ kind: 'spot', place });
    }
    for (const action of actions) {
      list.push({ kind: 'action', action });
    }
    return list;
  }, [matchingSpots, actions]);

  useEffect(() => {
    if (activeIdx >= flatEntries.length) {
      setActiveIdx(0);
    }
  }, [flatEntries.length, activeIdx]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (flatEntries.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % flatEntries.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatEntries[activeIdx] || flatEntries[0];
      if (!target) return;
      if (target.kind === 'spot') {
        onClose();
        onSelectPlace(target.place);
      } else {
        target.action.run();
      }
    }
  };

  const renderActionIcon = (id: PaletteActionItem['id']) => {
    switch (id) {
      case 'random':
        return <Dices aria-hidden="true" className="w-4 h-4 text-[var(--brand-accent)]" />;
      case 'review':
        return <MessageSquarePlus aria-hidden="true" className="w-4 h-4 text-[var(--brand-accent)]" />;
      case 'add':
        return <PlusCircle aria-hidden="true" className="w-4 h-4 text-[var(--brand-accent)]" />;
      case 'lang':
        return <Languages aria-hidden="true" className="w-4 h-4 text-[var(--brand-accent)]" />;
    }
  };

  const searchLabelText = lang === 'vn' ? 'Tìm quán hoặc lệnh nhanh' : 'Search spots or quick actions';
  const clearSearchText = lang === 'vn' ? 'Xóa tìm kiếm' : 'Clear search';
  const addSpotText = lang === 'vn' ? 'Thêm quán ăn mới' : 'Add a food spot';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="command-palette-backdrop"
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
          data-testid="command-palette-modal"
          className="touch-none fixed inset-0 z-50 bg-[#0b1018]/65 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-[6dvh] sm:pt-[12dvh]"
        >
          <motion.div
            key="command-palette-panel"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: MOTION_CURVE_OUT_EXPO }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            className="w-full max-w-xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-layered-lg overflow-hidden"
          >
            {/* Top Search Bar with Visible Label Above Input */}
            <div className="px-4 pt-3.5 pb-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="command-palette-search-input"
                  className="text-xs font-medium text-[var(--ink-muted)]"
                >
                  {searchLabelText}
                </label>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.hintEsc}
                  data-testid="command-palette-close"
                  className="w-8 h-8 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] focus-within:ring-2 focus-within:ring-[var(--brand-accent)]">
                <Search aria-hidden="true" className="w-4 h-4 text-[var(--brand-accent)] shrink-0" />
                <input
                  ref={inputRef}
                  id="command-palette-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIdx(0);
                  }}
                  placeholder={t.placeholder}
                  data-testid="command-palette-input"
                  className="flex-1 min-w-0 bg-transparent text-sm font-normal text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] focus:outline-none"
                />
              </div>
            </div>

            {/* Results & Quick Actions */}
            <div className="max-h-[48dvh] sm:max-h-[60dvh] overflow-y-auto overscroll-contain p-3 space-y-4">
              {flatEntries.length === 0 ? (
                <div className="py-6 px-3 flex flex-col items-start text-left gap-3.5">
                  <p className="text-sm font-normal text-[var(--ink-muted)] leading-relaxed max-w-md">
                    {t.empty}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setActiveIdx(0);
                        inputRef.current?.focus();
                      }}
                      className="btn-tactile rl-btn-sm rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                    >
                      {clearSearchText}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAddPlace();
                      }}
                      className="btn-tactile rl-btn-sm rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>{addSpotText}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {matchingSpots.length > 0 && (
                    <div>
                      <div className="px-2.5 pb-1.5 text-xs font-medium text-[var(--ink-muted)]">
                        {t.spotsLabel}
                      </div>
                      <div className="space-y-1">
                        {matchingSpots.map((spot, idx) => {
                          const isHighlighted = idx === activeIdx;
                          return (
                            <button
                              key={spot.id}
                              type="button"
                              data-testid={`command-palette-spot-${spot.id}`}
                              onMouseEnter={() => setActiveIdx(idx)}
                              onClick={() => {
                                onClose();
                                onSelectPlace(spot);
                              }}
                              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                                isHighlighted
                                  ? 'bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)]'
                                  : 'hover:bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                              }`}
                            >
                              <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                                <div className="text-sm font-bold truncate">{spot.name}</div>
                                <div
                                  className={`text-xs font-normal flex items-center gap-1.5 truncate ${
                                    isHighlighted ? 'text-[var(--brand-soft-ink)] opacity-90' : 'text-[var(--ink-muted)]'
                                  }`}
                                >
                                  <span className={`truncate ${isHighlighted ? '' : 'text-[var(--brand-accent)]'}`}>
                                    {extractCleanFoodName(spot.featuredDish || spot.vietnameseDish)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-0.5 shrink-0">
                                    <MapPin aria-hidden="true" className="w-3 h-3" />
                                    {spot.zone}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="inline-flex items-baseline gap-1 text-xs font-normal tabular-nums">
                                  <Star
                                    aria-hidden="true"
                                    className="w-3 h-3 self-center fill-[var(--amber-star)] text-[var(--amber-star-stroke)]"
                                  />
                                  {formatRating(spot.rating)}
                                </span>
                                <ArrowUpRight
                                  aria-hidden="true"
                                  className={`w-3.5 h-3.5 ${
                                    isHighlighted ? 'text-[var(--brand-soft-ink)]' : 'text-[var(--ink-muted)]'
                                  }`}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {actions.length > 0 && (
                    <div>
                      <div className="px-2.5 pb-1.5 text-xs font-medium text-[var(--ink-muted)]">
                        {t.quickActionsLabel}
                      </div>
                      <div className="space-y-1">
                        {actions.map((action, aIdx) => {
                          const flatIndex = matchingSpots.length + aIdx;
                          const isHighlighted = flatIndex === activeIdx;
                          return (
                            <button
                              key={action.id}
                              type="button"
                              data-testid={`command-palette-action-${action.id}`}
                              onMouseEnter={() => setActiveIdx(flatIndex)}
                              onClick={action.run}
                              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer ${
                                isHighlighted
                                  ? 'bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)]'
                                  : 'hover:bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2.5">
                                {renderActionIcon(action.id)}
                                <span>{action.label}</span>
                              </span>
                              <ArrowUpRight
                                aria-hidden="true"
                                className={`w-3.5 h-3.5 ${
                                  isHighlighted ? 'text-[var(--brand-soft-ink)]' : 'text-[var(--ink-muted)]'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Shortcuts Hint */}
            <div className="px-4 py-2.5 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs font-normal text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Command aria-hidden="true" className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                <span>{t.hintNav}</span>
              </span>
              <span>{t.hintEsc}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
