import { useState, useEffect } from 'react';
import { Contributor, ContributorRole } from '../types';

export interface ContributorFormPayload {
  displayName: string;
  role: ContributorRole;
  badges: string[];
  neighborhood: string;
}

interface ContributorModalProps {
  isOpen: boolean;
  editingContributor?: Contributor | null;
  defaultDisplayName?: string;
  onClose: () => void;
  onSave: (payload: ContributorFormPayload, editingId?: string) => Promise<void>;
}

const AVAILABLE_ROLES: ContributorRole[] = [
  'Local Guide',
  'Food Reviewer',
  'Community Admin'
];

const AVAILABLE_CURATOR_BADGES = [
  'Hoàn Kiếm Native',
  'Top Reviewer',
  'Phố Cổ Historian',
  'Broth Connoisseur',
  'Morning Market Scout',
  'Zero-Sponsor Auditor'
];

export function ContributorModal({
  isOpen,
  editingContributor,
  defaultDisplayName = '',
  onClose,
  onSave
}: ContributorModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<ContributorRole>('Local Guide');
  const [badges, setBadges] = useState<string[]>(['Hoàn Kiếm Native', 'Top Reviewer']);
  const [neighborhood, setNeighborhood] = useState('Phố Hàng Bạc • Old Quarter');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (editingContributor) {
      setDisplayName(editingContributor.displayName);
      setRole(editingContributor.role);
      setBadges(editingContributor.badges.length > 0 ? editingContributor.badges : ['Top Reviewer']);
      setNeighborhood(editingContributor.neighborhood || 'Phố Cổ Hoàn Kiếm');
    } else {
      setDisplayName(defaultDisplayName);
      setRole('Local Guide');
      setBadges(['Hoàn Kiếm Native', 'Top Reviewer']);
      setNeighborhood('Phố Hàng Bạc • Old Quarter');
    }
  }, [isOpen, editingContributor, defaultDisplayName]);

  if (!isOpen) return null;

  const toggleBadge = (badge: string) => {
    if (badges.includes(badge)) {
      setBadges(badges.filter((b) => b !== badge));
    } else {
      setBadges([...badges, badge]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setErrorMessage('Please enter your curator display name.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          displayName: trimmedName.slice(0, 80),
          role,
          badges: badges.length > 0 ? badges : ['Hoàn Kiếm Native'],
          neighborhood: neighborhood.trim() || 'Hoàn Kiếm District'
        },
        editingContributor?.id
      );
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to save contributor profile right now. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1e1b19]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contributor-modal-title"
      data-testid="contributor-modal"
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#e9e1dd] my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#f4ece8]">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00aa6c]/15 text-[#006d43] font-bold text-xs mb-1">
              <span className="material-symbols-outlined text-[14px]">workspace_premium</span>
              Curators &amp; Contributors Guild
            </span>
            <h3
              id="contributor-modal-title"
              className="font-extrabold text-xl sm:text-2xl text-[#1e1b19]"
            >
              {editingContributor ? 'Edit Curator Profile' : 'Register as Local Contributor'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contributor modal"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] flex items-center justify-center text-[#1e1b19] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-[#ffdad6] text-[#ba1a1a] text-xs font-bold border border-[#ba1a1a]/20 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contributor-name-input" className="text-xs font-bold text-[#1e1b19]">
              Curator Display Name *
            </label>
            <input
              id="contributor-name-input"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Đỗ Thanh Hương (Hàng Đào)"
              maxLength={80}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#1e1b19]">Community Role *</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {AVAILABLE_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                    role === r
                      ? 'bg-[#00aa6c] text-white border-[#00aa6c] shadow-xs'
                      : 'bg-[#faf2ee] text-[#1e1b19] border-[#e9e1dd] hover:bg-[#f4ece8]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="contributor-neighborhood-input"
              className="text-xs font-bold text-[#1e1b19]"
            >
              Self-Declared Street / Culinary Specialty
            </label>
            <input
              id="contributor-neighborhood-input"
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="e.g. Phố Hàng Bạc • 15 Years Old Quarter Dining"
              maxLength={120}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#1e1b19]">Experience Badges</span>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_CURATOR_BADGES.map((b) => {
                const active = badges.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBadge(b)}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#006d43] text-white shadow-xs'
                        : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[#f4ece8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-sm transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-sm transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  <span>{editingContributor ? 'Update Profile' : 'Join Curators'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
