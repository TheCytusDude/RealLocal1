import { Contributor } from '../types';

interface ContributorsSectionProps {
  contributors: Contributor[];
  isLoading?: boolean;
  currentUserUid?: string | null;
  onOpenAddContributor: () => void;
  onEditContributor: (contributor: Contributor) => void;
  onDeleteContributor: (contributorId: string) => void;
}

export function ContributorsSection({
  contributors,
  isLoading = false,
  currentUserUid,
  onOpenAddContributor,
  onEditContributor,
  onDeleteContributor
}: ContributorsSectionProps) {
  return (
    <section
      id="curators-section"
      data-testid="curators-section"
      className="w-full py-12 md:py-16 bg-white border-t border-[#eee7e3]"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-1.5 text-[#006d43] font-bold text-xs uppercase tracking-wider mb-1">
              <span className="material-symbols-outlined text-[16px]">verified_user</span>
              Neighborhood Steward Guild
            </div>
            <h2 className="font-extrabold text-2xl md:text-3xl text-[#1e1b19] tracking-tight">
              Curators &amp; Contributors
            </h2>
            <p className="text-sm text-[#3d4a41] mt-1 max-w-xl">
              Verified Hoàn Kiếm locals, culinary archivists, and seasoned diners keeping the directory independent and unsponsored.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAddContributor}
            data-testid="register-contributor-btn"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            <span>Register as Contributor</span>
          </button>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-6 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] animate-pulse flex flex-col gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#e9e1dd]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-[#e9e1dd] rounded" />
                    <div className="h-3 w-24 bg-[#e9e1dd] rounded" />
                  </div>
                </div>
                <div className="h-3 w-full bg-[#e9e1dd] rounded" />
              </div>
            ))}
          </div>
        ) : contributors.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] text-center flex flex-col items-center">
            <span className="material-symbols-outlined text-[44px] text-[#6d7a70] mb-2">
              groups
            </span>
            <h3 className="font-bold text-lg text-[#1e1b19] mb-1">
              No registered contributors yet
            </h3>
            <p className="text-xs text-[#3d4a41] mb-4 max-w-md">
              Join the Hoàn Kiếm community guild as a Local Guide or Food Reviewer to verify neighborhood stalls.
            </p>
            <button
              type="button"
              onClick={onOpenAddContributor}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#006d43] hover:bg-[#00aa6c] text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Add First Member
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {contributors.map((contributor) => {
              const isOwner = Boolean(currentUserUid && contributor.uid === currentUserUid);
              const roleBadgeStyle =
                contributor.role === 'Community Admin'
                  ? 'bg-[#ffddb8] text-[#2a1700]'
                  : contributor.role === 'Local Guide'
                  ? 'bg-[#00aa6c]/15 text-[#006d43]'
                  : 'bg-[#f4ece8] text-[#3d4a41]';

              return (
                <div
                  key={contributor.id}
                  data-testid={`contributor-card-${contributor.id}`}
                  className="p-5 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] hover:shadow-sm transition-all flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-[#006d43] text-white font-extrabold text-base flex items-center justify-center shrink-0 shadow-xs">
                          {contributor.displayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-bold text-base text-[#1e1b19] leading-snug">
                            {contributor.displayName}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold mt-0.5 ${roleBadgeStyle}`}
                          >
                            <span className="material-symbols-outlined text-[13px]">verified</span>
                            {contributor.role}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-base text-[#006d43]">
                          {contributor.verifiedReviewsCount}
                        </div>
                        <div className="text-[10px] font-semibold text-[#6d7a70] uppercase">
                          Reviews
                        </div>
                      </div>
                    </div>

                    {contributor.neighborhood && (
                      <p className="text-xs text-[#3d4a41] flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-[#006d43]">
                          location_city
                        </span>
                        <span>{contributor.neighborhood}</span>
                      </p>
                    )}

                    {/* Badges */}
                    <div className="flex flex-wrap gap-1.5">
                      {contributor.badges.map((badge) => (
                        <span
                          key={badge}
                          className="px-2.5 py-1 rounded-full bg-white border border-[#e9e1dd] text-[#1e1b19] font-semibold text-[11px]"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>

                  {isOwner && (
                    <div className="pt-3 border-t border-[#e9e1dd] flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEditContributor(contributor)}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#f4ece8] text-[#006d43] font-bold text-xs flex items-center gap-1 border border-[#e9e1dd] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">edit</span>
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteContributor(contributor.id)}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#ffdad6] text-[#ba1a1a] font-bold text-xs flex items-center gap-1 border border-[#e9e1dd] cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">delete</span>
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
