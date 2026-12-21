import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEDICATION_META,
  DEDICATION_UPDATED_EVENT,
  DedicationEntry,
  DedicationKind,
  DedicationSettings,
  loadDedicationSettings,
  saveDedicationSettings,
} from '../services/dedicationService';

export function useDedicationSettings(): [
  DedicationSettings,
  (updater: (prev: DedicationSettings) => DedicationSettings) => void
] {
  const [settings, setSettings] = useState<DedicationSettings>(
    loadDedicationSettings
  );

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<DedicationSettings>).detail;
      if (detail) {
        setSettings(detail);
      } else {
        setSettings(loadDedicationSettings());
      }
    };
    window.addEventListener(DEDICATION_UPDATED_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(DEDICATION_UPDATED_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const updateSettings = (
    updater: (prev: DedicationSettings) => DedicationSettings
  ) => {
    setSettings((prev) => {
      const next = updater(prev);
      saveDedicationSettings(next);
      return next;
    });
  };

  return [settings, updateSettings];
}

export const YahrzeitCandleIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    {/* Warm candle flame */}
    <path
      d="M12 2.5C12 2.5 9.2 5.9 9.2 8.2a2.8 2.8 0 0 0 5.6 0C14.8 5.9 12 2.5 12 2.5Z"
      fill="#F59E0B"
    />
    <path
      d="M12 5.2c0 0-1.3 1.7-1.3 2.9a1.3 1.3 0 0 0 2.6 0c0-1.2-1.3-2.9-1.3-2.9Z"
      fill="#FEF08A"
    />
    {/* Wick */}
    <line x1="12" y1="10.8" x2="12" y2="12.2" stroke="#78716C" strokeWidth="1.2" />
    {/* Memorial glass vessel */}
    <rect
      x="7.5"
      y="12.2"
      width="9"
      height="9.3"
      rx="1.5"
      stroke="currentColor"
      strokeWidth="1.4"
      fill="currentColor"
      fillOpacity="0.08"
    />
    <path d="M8.5 15.2h7" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
  </svg>
);

const DedicationKindIcon: React.FC<{
  kind: DedicationKind;
  className?: string;
}> = ({ kind, className = 'w-4 h-4' }) => {
  if (kind === 'memory') {
    return <YahrzeitCandleIcon className={className} />;
  }
  if (kind === 'refuah') {
    return <Heart className={`shrink-0 ${className}`} />;
  }
  return <Sparkles className={`shrink-0 ${className}`} />;
};

interface DedicationBannerProps {
  surface: 'dashboard' | 'clock_dark' | 'clock_light' | 'timeframe_walnut';
  onEditClick?: () => void;
  compact?: boolean;
}

export const DedicationBanner: React.FC<DedicationBannerProps> = ({
  surface,
  onEditClick,
  compact = false,
}) => {
  const [settings] = useDedicationSettings();
  const [activeIndex, setActiveIndex] = useState(0);

  const activeEntries = settings.entries.filter((e) => e.active);
  const shouldShow =
    settings.enabled &&
    activeEntries.length > 0 &&
    (surface === 'dashboard'
      ? settings.showOnDashboardBanner
      : settings.showOnClockDisplays);

  useEffect(() => {
    if (!shouldShow || activeEntries.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % activeEntries.length);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [shouldShow, activeEntries.length]);

  if (!shouldShow) return null;

  const entry = activeEntries[activeIndex % activeEntries.length];
  const meta = DEDICATION_META[entry.kind];

  const surfaceClass =
    surface === 'clock_dark'
      ? 'bg-[#141925]/90 border-stone-800 text-stone-100'
      : surface === 'timeframe_walnut'
      ? 'bg-[#F5EFE3]/90 border-[#E5DAC7] text-stone-900'
      : surface === 'clock_light'
      ? 'bg-white border-stone-200 text-stone-900'
      : 'bg-white dark:bg-[#14161F] border-stone-200/90 dark:border-stone-800 text-stone-900 dark:text-stone-100';

  const mutedClass =
    surface === 'clock_dark'
      ? 'text-stone-400'
      : surface === 'timeframe_walnut' || surface === 'clock_light'
      ? 'text-stone-500'
      : 'text-stone-500 dark:text-stone-400';

  const accentClass =
    surface === 'clock_dark'
      ? 'text-[#E8BC68]'
      : surface === 'timeframe_walnut' || surface === 'clock_light'
      ? 'text-amber-800'
      : 'text-amber-700 dark:text-amber-400';

  return (
    <div
      className={`rounded-xl border transition-colors ${surfaceClass} ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className={accentClass}>
            <DedicationKindIcon
              kind={entry.kind}
              className={compact ? 'w-4 h-4' : 'w-5 h-5'}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs ${mutedClass}`}>
              <span className={`font-semibold ${accentClass}`}>
                {meta.prefixEn}
              </span>
              <span className="font-serif" dir="rtl">
                {meta.prefixHe}
              </span>
              {entry.subtitle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{entry.subtitle}</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 mt-0.5">
              {entry.nameEn && (
                <span
                  className={`font-serif font-semibold ${
                    compact ? 'text-sm' : 'text-base'
                  }`}
                >
                  {entry.nameEn}
                </span>
              )}
              {entry.nameHe && (
                <span
                  className={`font-serif font-semibold ${accentClass} ${
                    compact ? 'text-sm' : 'text-base'
                  }`}
                  dir="rtl"
                >
                  {entry.nameHe}
                </span>
              )}
              {meta.closingHe && (
                <span className={`font-serif text-xs ${mutedClass}`} dir="rtl">
                  {meta.closingHe}
                </span>
              )}
            </div>

            {entry.sponsor && (
              <div className={`text-[11px] mt-0.5 ${mutedClass}`}>
                {entry.sponsor}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {activeEntries.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (i) => (i - 1 + activeEntries.length) % activeEntries.length
                  )
                }
                className={`p-1 rounded-md hover:bg-stone-500/15 transition-colors ${mutedClass}`}
                aria-label="Previous dedication"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className={`text-[11px] tabular-nums px-1 ${mutedClass}`}>
                {(activeIndex % activeEntries.length) + 1}/{activeEntries.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((i) => (i + 1) % activeEntries.length)
                }
                className={`p-1 rounded-md hover:bg-stone-500/15 transition-colors ${mutedClass}`}
                aria-label="Next dedication"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {onEditClick && (
            <button
              type="button"
              onClick={onEditClick}
              className={`ml-1 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] hover:bg-stone-500/15 transition-colors whitespace-nowrap shrink-0 ${mutedClass}`}
              title="Edit or add dedications"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface DedicationEditorBodyProps {
  compact?: boolean;
}

const DedicationEditorBody: React.FC<DedicationEditorBodyProps> = ({
  compact = false,
}) => {
  const [settings, updateSettings] = useDedicationSettings();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<DedicationKind>('memory');
  const [nameEn, setNameEn] = useState('');
  const [nameHe, setNameHe] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [sponsor, setSponsor] = useState('');
  const [showForm, setShowForm] = useState<boolean>(
    () => loadDedicationSettings().entries.length === 0
  );

  const meta = DEDICATION_META[kind];

  const resetForm = () => {
    setEditingId(null);
    setKind('memory');
    setNameEn('');
    setNameHe('');
    setSubtitle('');
    setSponsor('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameHe.trim()) return;

    if (editingId) {
      updateSettings((prev) => ({
        ...prev,
        enabled: true,
        entries: prev.entries.map((entry) =>
          entry.id === editingId
            ? {
                ...entry,
                kind,
                nameEn: nameEn.trim(),
                nameHe: nameHe.trim(),
                subtitle: subtitle.trim() || undefined,
                sponsor: sponsor.trim() || undefined,
              }
            : entry
        ),
      }));
    } else {
      const nextEntry: DedicationEntry = {
        id: `ded-${Date.now()}`,
        kind,
        nameEn: nameEn.trim(),
        nameHe: nameHe.trim(),
        subtitle: subtitle.trim() || undefined,
        sponsor: sponsor.trim() || undefined,
        active: true,
        createdAt: Date.now(),
      };
      updateSettings((prev) => ({
        ...prev,
        enabled: true,
        entries: [nextEntry, ...prev.entries],
      }));
    }
    resetForm();
    setShowForm(false);
  };

  const handleStartEdit = (entry: DedicationEntry) => {
    setEditingId(entry.id);
    setKind(entry.kind);
    setNameEn(entry.nameEn);
    setNameHe(entry.nameHe);
    setSubtitle(entry.subtitle || '');
    setSponsor(entry.sponsor || '');
    setShowForm(true);
  };

  const handleToggleActive = (id: string) => {
    updateSettings((prev) => ({
      ...prev,
      entries: prev.entries.map((e) =>
        e.id === id ? { ...e, active: !e.active } : e
      ),
    }));
  };

  const handleDelete = (id: string) => {
    updateSettings((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== id),
    }));
    if (editingId === id) {
      resetForm();
    }
  };

  return (
    <div className="space-y-4">
      {/* Visibility Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200/80 dark:border-stone-800 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              updateSettings((prev) => ({
                ...prev,
                showOnDashboardBanner: !prev.showOnDashboardBanner,
              }))
            }
            className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              settings.showOnDashboardBanner
                ? 'bg-stone-900 text-white border-stone-900 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500'
                : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
            }`}
          >
            Dashboard Banner: {settings.showOnDashboardBanner ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() =>
              updateSettings((prev) => ({
                ...prev,
                showOnClockDisplays: !prev.showOnClockDisplays,
              }))
            }
            className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              settings.showOnClockDisplays
                ? 'bg-stone-900 text-white border-stone-900 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500'
                : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
            }`}
          >
            Day Clock & Timeframe: {settings.showOnClockDisplays ? 'ON' : 'OFF'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm && editingId) {
              resetForm();
            } else {
              setShowForm((v) => !v);
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-700 hover:bg-amber-800 text-white dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showForm ? 'Close Form' : 'Add Dedication'}</span>
        </button>
      </div>

      {/* Add / Edit Dedication Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-3.5 rounded-xl bg-stone-50/90 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 space-y-3"
        >
          {/* Dedication Kind Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              ['memory', 'honor', 'refuah', 'dedication'] as DedicationKind[]
            ).map((k) => {
              const active = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-stone-900 text-white border-stone-900 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500'
                      : 'bg-white dark:bg-[#14161F] border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-600/60'
                  }`}
                >
                  <DedicationKindIcon kind={k} className="w-3.5 h-3.5" />
                  <span>{DEDICATION_META[k].shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-400 mb-1">
                Name / Title (English)
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder={meta.placeholderNameEn}
                className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#14161F] border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-400 mb-1">
                Hebrew Name · שם בעברית
              </label>
              <input
                type="text"
                dir="rtl"
                value={nameHe}
                onChange={(e) => setNameHe(e.target.value)}
                placeholder={meta.placeholderNameHe}
                className="w-full px-3 py-2 text-xs font-serif rounded-lg bg-white dark:bg-[#14161F] border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-400 mb-1">
                Yahrzeit Date / Occasion (Optional)
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder={meta.placeholderSubtitle}
                className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#14161F] border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-400 mb-1">
                Sponsor / Family Line (Optional)
              </label>
              <input
                type="text"
                value={sponsor}
                onChange={(e) => setSponsor(e.target.value)}
                placeholder="e.g., Dedicated by the family"
                className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#14161F] border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          {/* Live Preview */}
          {(nameEn.trim() || nameHe.trim()) && (
            <div className="px-3 py-2 rounded-lg bg-white dark:bg-[#14161F] border border-stone-200/80 dark:border-stone-800 text-xs">
              <div className="text-[10px] text-stone-400 mb-0.5">Preview</div>
              <div className="flex items-center gap-2">
                <span className="text-amber-700 dark:text-amber-400">
                  <DedicationKindIcon kind={kind} className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <span className="font-semibold text-amber-800 dark:text-amber-400">
                    {meta.prefixEn}
                  </span>{' '}
                  <span className="font-serif font-semibold text-stone-900 dark:text-stone-100">
                    {nameEn.trim()}
                  </span>
                  {nameHe.trim() && (
                    <span
                      className="ml-2 font-serif font-semibold text-amber-800 dark:text-amber-400"
                      dir="rtl"
                    >
                      {nameHe.trim()}
                    </span>
                  )}
                  {meta.closingHe && (
                    <span
                      className="ml-1.5 font-serif text-stone-500 dark:text-stone-400"
                      dir="rtl"
                    >
                      {meta.closingHe}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={!nameEn.trim() && !nameHe.trim()}
              className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-amber-700 hover:bg-amber-800 disabled:opacity-45 text-white dark:bg-amber-500 dark:text-stone-950 transition-colors"
            >
              {editingId ? 'Save Changes' : 'Save Dedication'}
            </button>
          </div>
        </form>
      )}

      {/* Saved Dedications List */}
      {settings.entries.length === 0 ? (
        <div className="py-6 text-center text-xs text-stone-500 dark:text-stone-400">
          No dedications added yet. Add an In Memory (לעילוי נשמת), In Honor (לכבוד), Refuah Sheleimah, or Family Dedication above to display it on your dashboard, Day Clock, and Timeframe board.
        </div>
      ) : (
        <div
          className={`divide-y divide-stone-200/80 dark:divide-stone-800 border border-stone-200/80 dark:border-stone-800 rounded-xl overflow-hidden ${
            compact ? 'max-h-72 overflow-y-auto' : ''
          }`}
        >
          {settings.entries.map((entry) => {
            const entryMeta = DEDICATION_META[entry.kind];
            return (
              <div
                key={entry.id}
                className={`px-3.5 py-2.5 flex items-start justify-between gap-3 bg-white dark:bg-[#14161F] ${
                  !entry.active ? 'opacity-55' : ''
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="mt-0.5 text-amber-700 dark:text-amber-400">
                    <DedicationKindIcon kind={entry.kind} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-amber-800 dark:text-amber-400">
                        {entryMeta.prefixEn}
                      </span>
                      <span className="font-serif" dir="rtl">
                        {entryMeta.prefixHe}
                      </span>
                      {entry.subtitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{entry.subtitle}</span>
                        </>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm font-serif font-semibold text-stone-900 dark:text-stone-100">
                      {entry.nameEn && <span>{entry.nameEn}</span>}
                      {entry.nameHe && (
                        <span
                          className="text-amber-800 dark:text-amber-400"
                          dir="rtl"
                        >
                          {entry.nameHe}
                        </span>
                      )}
                      {entryMeta.closingHe && (
                        <span
                          className="text-xs font-normal text-stone-500 dark:text-stone-400"
                          dir="rtl"
                        >
                          {entryMeta.closingHe}
                        </span>
                      )}
                    </div>
                    {entry.sponsor && (
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                        {entry.sponsor}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(entry.id)}
                    title={
                      entry.active
                        ? 'Currently shown (click to pause)'
                        : 'Paused (click to show)'
                    }
                    className="p-1.5 rounded-md text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    {entry.active ? (
                      <Eye className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(entry)}
                    title="Edit dedication"
                    className="p-1.5 rounded-md text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    title="Delete dedication"
                    className="p-1.5 rounded-md text-stone-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const DedicationWidget: React.FC = () => {
  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="pb-3 mb-3 border-b border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <YahrzeitCandleIcon className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span>לעילוי נשמת · לכבוד · לרפואה שלמה · הקדשה</span>
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100 mt-0.5">
            In Memory, Honor & Dedication
          </h2>
        </div>

        <DedicationEditorBody compact />
      </div>
    </div>
  );
};

interface DedicationManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DedicationManagerModal: React.FC<DedicationManagerModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="In Memory, Honor & Dedication Settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#14161F] border border-stone-200 dark:border-stone-800 p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-stone-200/80 dark:border-stone-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <YahrzeitCandleIcon className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>לעילוי נשמת · לכבוד · לרפואה שלמה · הקדשה</span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 mt-0.5">
              In Memory, Honor & Dedication
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Display a Yahrzeit memorial, Simcha honor, Refuah Sheleimah, or family dedication on your dashboard, Day Clock, and Timeframe board.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dedication manager"
            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <DedicationEditorBody />
      </div>
    </div>
  );
};
