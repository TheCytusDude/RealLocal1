import { Award, MapPin, Pencil, Trash2, UserPlus, Users, Utensils } from 'lucide-react';
import tuanPortrait from '../assets/images/curator_tuan_1796900378175.jpg';
import lanPortrait from '../assets/images/curator_lan_1796900377304.jpg';
import bachPortrait from '../assets/images/curator_bach_1796900378801.jpg';
import { Contributor, Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { useScrollReveal } from '../utils/motion';

interface ContributorsSectionProps {
  lang: Language;
  contributors: Contributor[];
  isLoading?: boolean;
  currentUserUid?: string | null;
  onOpenAddContributor?: () => void;
  onEditContributor?: (contributor: Contributor) => void;
  onDeleteContributor?: (contributorId: string) => void;
  onSelectCuratorFocus?: (contributor: Contributor) => void;
}

const PORTRAIT_BY_CURATOR_ID: Record<string, string> = {
  'contrib-1': tuanPortrait,
  'contrib-2': lanPortrait,
  'contrib-3': bachPortrait
};

export function ContributorsSection({
  lang,
  contributors,
  isLoading = false,
  currentUserUid,
  onOpenAddContributor,
  onEditContributor,
  onDeleteContributor,
  onSelectCuratorFocus
}: ContributorsSectionProps) {
  const t = getTranslations(lang).curators;
  const reveal = useScrollReveal(0.12);

  return (
    <section
      id="curators-section"
      data-testid="curators-section"
      className="ev-team-section w-full py-14 md:py-20 border-t border-[#1e382c]/10"
    >
      <div
        ref={reveal.ref}
        data-visible={reveal.isVisible ? 'true' : 'false'}
        className="ev-reveal-blur max-w-6xl mx-auto px-4 md:px-6"
      >
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <p className="hz-eyebrow text-[11px] font-semibold uppercase text-[#5a7165] mb-2">
              {t.badge}
            </p>
            <h2 className="font-extrabold text-2xl sm:text-3xl md:text-4xl text-[#1e382c] tracking-tight">
              {t.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#5a7165] mt-2 leading-relaxed">
              {t.subheading}
            </p>
          </div>

          {onOpenAddContributor && (
            <button
              type="button"
              onClick={onOpenAddContributor}
              data-testid="register-contributor-btn"
              className="ev-btn-roll min-h-[42px] px-5 py-2.5 rounded-full bg-[#24483a] hover:bg-[#173529] text-[#f5f4ec] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors"
            >
              <UserPlus aria-hidden="true" className="w-4 h-4" />
              <span className="ev-btn-text-holder">
                <span>{t.registerBtn}</span>
                <span aria-hidden="true">{t.registerBtn}</span>
              </span>
            </button>
          )}
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex flex-col gap-3">
                <div className="w-full aspect-[3/4] rounded-[14px] bg-[#e6e3d5] shimmer-surface" />
                <div className="h-5 w-40 rounded bg-[#e6e3d5] shimmer-surface" />
                <div className="h-3.5 w-56 rounded bg-[#e6e3d5] shimmer-surface" />
              </div>
            ))}
          </div>
        ) : contributors.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white/70 border border-[#1e382c]/12 text-center flex flex-col items-center">
            <Users aria-hidden="true" className="w-10 h-10 text-[#5a7165] mb-3" />
            <h3 className="font-bold text-lg text-[#1e382c] mb-1">{t.emptyTitle}</h3>
            <p className="text-xs text-[#5a7165] max-w-md">{t.emptyBody}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 md:gap-8">
            {contributors.map((contributor, idx) => {
              const isOwner = Boolean(currentUserUid && contributor.uid === currentUserUid);
              const portraitSrc =
                PORTRAIT_BY_CURATOR_ID[contributor.id] ||
                [tuanPortrait, lanPortrait, bachPortrait][idx % 3];

              return (
                <article
                  key={contributor.id}
                  data-testid={`contributor-card-${contributor.id}`}
                  onClick={() => onSelectCuratorFocus?.(contributor)}
                  className="ev-team-card group flex flex-col gap-3.5"
                >
                  {/* Rounded 3:4 Portrait + Floating Corner #24483a Capsule */}
                  <div className="ev-team-img-wrap shadow-sm">
                    <img
                      src={portraitSrc}
                      alt={`${contributor.displayName} — ${contributor.role}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#173529]/30 via-transparent to-transparent pointer-events-none" />

                    {/* Top-Left Pill Expanding on Hover / Focus */}
                    <div className="ev-team-pill absolute top-3.5 left-3.5 inline-flex items-center px-3 py-1.5 text-[11px] font-bold shadow-md">
                      <span className="whitespace-nowrap">{contributor.role}</span>
                      <span className="ev-team-pill-icons" aria-hidden="true">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <Utensils className="w-3.5 h-3.5 shrink-0" />
                        <Award className="w-3.5 h-3.5 shrink-0" />
                      </span>
                    </div>
                  </div>

                  {/* Clean Metadata Underneath */}
                  <div className="flex items-start justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <h3 className="font-bold text-lg text-[#1e382c] leading-snug truncate">
                        {contributor.displayName}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5a7165] mt-0.5 line-clamp-1">
                        {contributor.neighborhood || contributor.badges.slice(0, 2).join(' · ')}
                      </p>
                    </div>

                    <span className="text-xs font-bold text-[#24483a] tabular-nums shrink-0 pt-1">
                      {contributor.verifiedReviewsCount} {t.verifiedReviewsLabel}
                    </span>
                  </div>

                  {isOwner && onEditContributor && onDeleteContributor && (
                    <div
                      className="flex items-center gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onEditContributor(contributor)}
                        className="btn-tactile min-h-[34px] px-3 py-1 rounded-lg bg-white hover:bg-[#eceae0] text-[#24483a] font-bold text-xs flex items-center gap-1 border border-[#1e382c]/15 cursor-pointer"
                      >
                        <Pencil aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>{getTranslations(lang).reviews.edit}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteContributor(contributor.id)}
                        className="btn-tactile min-h-[34px] px-3 py-1 rounded-lg bg-[#ffdad6]/60 hover:bg-[#ffdad6] text-[#ba1a1a] font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>{getTranslations(lang).reviews.delete}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
