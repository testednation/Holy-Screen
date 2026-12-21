import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Flame,
  Frame,
  Maximize2,
  Minimize2,
  Moon,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  LimudItem,
  LocationConfig,
  ParshaData,
  ShitaOpinion,
  WeatherData,
  ZmanimData,
} from '../../types/dashboard';
import {
  NUSACH_LABELS,
  NusachOption,
  TefillahNoticeItem,
  calculateDailyTefillahGuide,
} from '../../services/tefillahService';
import {
  CurrentWeatherVisual,
  VisualIconStyle,
  ZmanVisualIcon,
  loadVisualIconStyle,
  saveVisualIconStyle,
} from '../CelestialVisuals';
import { DedicationBanner } from '../DedicationPanel';

export type TimeframeFinish = 'walnut' | 'matte_black' | 'warm_ivory';
export type TimeframeOrientation = 'landscape' | 'portrait';

interface HomeNotice {
  id: string;
  text: string;
}

interface TimeframePrefs {
  finish: TimeframeFinish;
  orientation: TimeframeOrientation;
  nusach: NusachOption;
  homeTitle: string;
  use24Hour: boolean;
  tempUnit: 'F' | 'C';
  showWeather: boolean;
  showLimud: boolean;
  notices: HomeNotice[];
}

const STORAGE_KEY = 'orah_timeframe_board_prefs_v1';

const DEFAULT_PREFS: TimeframePrefs = {
  finish: 'walnut',
  orientation: 'landscape',
  nusach: 'ashkenaz',
  homeTitle: 'Home Luach · לוח הבית',
  use24Hour: false,
  tempUnit: 'F',
  showWeather: true,
  showLimud: true,
  notices: [
    { id: 'n-welcome', text: 'Shabbat Shalom · Customize home notices in Display Settings' },
  ],
};

const CORE_ZMAN_IDS = [
  'alot',
  'misheyakir',
  'sunrise',
  'shema_mga',
  'shema_gra',
  'tefillah',
  'chatzot',
  'mincha_gedolah',
  'plag',
  'sunset',
  'tzeit',
];

function loadTimeframePrefs(): TimeframePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TimeframePrefs>;
      return {
        finish:
          parsed.finish === 'walnut' ||
          parsed.finish === 'matte_black' ||
          parsed.finish === 'warm_ivory'
            ? parsed.finish
            : DEFAULT_PREFS.finish,
        orientation:
          parsed.orientation === 'landscape' || parsed.orientation === 'portrait'
            ? parsed.orientation
            : DEFAULT_PREFS.orientation,
        nusach:
          parsed.nusach === 'ashkenaz' ||
          parsed.nusach === 'sefard' ||
          parsed.nusach === 'ari' ||
          parsed.nusach === 'edot_hamizrach'
            ? parsed.nusach
            : DEFAULT_PREFS.nusach,
        homeTitle:
          typeof parsed.homeTitle === 'string' && parsed.homeTitle.trim()
            ? parsed.homeTitle
            : DEFAULT_PREFS.homeTitle,
        use24Hour:
          typeof parsed.use24Hour === 'boolean'
            ? parsed.use24Hour
            : DEFAULT_PREFS.use24Hour,
        tempUnit: parsed.tempUnit === 'C' ? 'C' : 'F',
        showWeather:
          typeof parsed.showWeather === 'boolean'
            ? parsed.showWeather
            : DEFAULT_PREFS.showWeather,
        showLimud:
          typeof parsed.showLimud === 'boolean'
            ? parsed.showLimud
            : DEFAULT_PREFS.showLimud,
        notices: Array.isArray(parsed.notices)
          ? parsed.notices
          : DEFAULT_PREFS.notices,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PREFS;
}

function formatTimeTz(date: Date, tzid: string, use24Hour: boolean): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tzid,
      hour: use24Hour ? '2-digit' : 'numeric',
      minute: '2-digit',
      hour12: !use24Hour,
    }).format(date);
  } catch {
    return date.toLocaleTimeString('en-US', {
      hour: use24Hour ? '2-digit' : 'numeric',
      minute: '2-digit',
      hour12: !use24Hour,
    });
  }
}

function formatCountdownShort(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

interface FinishStyle {
  outerBezel: string;
  innerMat: string;
  boardBg: string;
  surface: string;
  surfaceHighlight: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentText: string;
  omitText: string;
  btnIdle: string;
  btnActive: string;
}

const FINISH_STYLES: Record<TimeframeFinish, FinishStyle> = {
  walnut: {
    outerBezel:
      'bg-gradient-to-br from-[#5B3E28] via-[#432B1A] to-[#2E1C10] p-2.5 sm:p-3.5 rounded-2xl shadow-sm',
    innerMat: 'ring-1 ring-[#C6A16E]/45 rounded-xl overflow-hidden',
    boardBg: 'bg-[#FCF9F2] text-stone-900',
    surface: 'bg-[#F5EFE3]/85',
    surfaceHighlight: 'bg-amber-100/75',
    border: 'border-[#E5DAC7]',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    accentText: 'text-amber-800',
    omitText: 'text-emerald-800',
    btnIdle:
      'bg-white/90 border-[#DFD3BE] text-stone-700 hover:border-amber-700/60 hover:text-stone-950',
    btnActive:
      'bg-[#3E2717] border-[#3E2717] text-amber-50 font-semibold',
  },
  matte_black: {
    outerBezel:
      'bg-[#171A22] p-2.5 sm:p-3.5 rounded-2xl ring-1 ring-stone-700/70',
    innerMat: 'ring-1 ring-stone-700/60 rounded-xl overflow-hidden',
    boardBg: 'bg-[#0D1017] text-stone-100',
    surface: 'bg-[#141925]',
    surfaceHighlight: 'bg-[#E5B862]/14',
    border: 'border-stone-800',
    textPrimary: 'text-stone-50',
    textSecondary: 'text-stone-300',
    textMuted: 'text-stone-400',
    accentText: 'text-[#E5B862]',
    omitText: 'text-emerald-400',
    btnIdle:
      'bg-[#171C29] border-stone-800 text-stone-300 hover:border-stone-600 hover:text-stone-100',
    btnActive:
      'bg-[#E5B862] border-[#E5B862] text-stone-950 font-semibold',
  },
  warm_ivory: {
    outerBezel:
      'bg-[#EFE9DC] p-2 sm:p-2.5 rounded-2xl border border-stone-300/80',
    innerMat: 'rounded-xl overflow-hidden border border-stone-200/90',
    boardBg: 'bg-white text-stone-900',
    surface: 'bg-[#F8F5EE]',
    surfaceHighlight: 'bg-amber-50',
    border: 'border-stone-200',
    textPrimary: 'text-stone-950',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    accentText: 'text-amber-800',
    omitText: 'text-emerald-800',
    btnIdle:
      'bg-white border-stone-200 text-stone-700 hover:border-stone-400 hover:text-stone-950',
    btnActive:
      'bg-stone-900 border-stone-900 text-white font-semibold',
  },
};

export interface TimeframeBoardWidgetProps {
  zmanim: ZmanimData;
  parsha: ParshaData | null;
  weather: WeatherData | null;
  limud: LimudItem[];
  selectedDate: Date;
  onChangeDate: (date: Date) => void;
  shita: ShitaOpinion;
  onChangeShita: (shita: ShitaOpinion) => void;
  location: LocationConfig;
  displaySurface?: 'auto' | 'tablet' | 'tv';
  onChangeDisplaySurface?: (mode: 'auto' | 'tablet' | 'tv') => void;
  onOpenReader: (ref: string, title: string) => void;
  isFullscreen?: boolean;
  fullscreenOnly?: boolean;
  onToggleFullscreen?: (next: boolean) => void;
}

export const TimeframeBoardWidget: React.FC<TimeframeBoardWidgetProps> = ({
  zmanim,
  parsha,
  weather,
  limud,
  selectedDate,
  onChangeDate,
  shita,
  onChangeShita,
  location,
  displaySurface = 'auto',
  onChangeDisplaySurface,
  onOpenReader,
  isFullscreen = false,
  fullscreenOnly = false,
  onToggleFullscreen,
}) => {
  const [prefs, setPrefs] = useState<TimeframePrefs>(loadTimeframePrefs);
  const [visualStyle, setVisualStyle] = useState<VisualIconStyle>(
    loadVisualIconStyle
  );
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(prefs.homeTitle);
  const [newNoticeDraft, setNewNoticeDraft] = useState('');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const onVisualSync = (e: Event) => {
      const next = (e as CustomEvent<VisualIconStyle>).detail;
      if (next === 'illustrated' || next === 'emoji') setVisualStyle(next);
    };
    window.addEventListener('orah-visual-style-change', onVisualSync);
    return () =>
      window.removeEventListener('orah-visual-style-change', onVisualSync);
  }, []);

  const activeFullscreen = fullscreenOnly
    ? true
    : onToggleFullscreen
    ? isFullscreen
    : internalFullscreen;

  const setFullscreenState = (next: boolean) => {
    if (onToggleFullscreen) {
      onToggleFullscreen(next);
    } else {
      setInternalFullscreen(next);
    }
  };

  // Persist & cross-sync preferences between inline card and fullscreen modal
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      window.dispatchEvent(
        new CustomEvent('orah-timeframe-prefs', { detail: prefs })
      );
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<TimeframePrefs>).detail;
      if (!detail) return;
      setPrefs((prev) =>
        JSON.stringify(prev) === JSON.stringify(detail) ? prev : detail
      );
    };
    window.addEventListener('orah-timeframe-prefs', onSync);
    return () => window.removeEventListener('orah-timeframe-prefs', onSync);
  }, []);

  // Live 1-second clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Escape key closes fullscreen display
  useEffect(() => {
    if (!activeFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenState(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFullscreen]);

  // Optional Screen Wake Lock in full-screen wall-frame mode
  useEffect(() => {
    if (!activeFullscreen) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: {
        request: (type: 'screen') => Promise<{ release: () => Promise<void> }>;
      };
    };
    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((s) => {
          sentinel = s;
        })
        .catch(() => {});
    }
    return () => {
      if (sentinel) sentinel.release().catch(() => {});
    };
  }, [activeFullscreen]);

  const updatePref = <K extends keyof TimeframePrefs>(
    key: K,
    value: TimeframePrefs[K]
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed) {
      updatePref('homeTitle', trimmed);
    } else {
      setTitleDraft(prefs.homeTitle);
    }
    setIsEditingTitle(false);
  };

  const handleAddNotice = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newNoticeDraft.trim();
    if (!text) return;
    updatePref('notices', [
      ...prefs.notices,
      { id: `n-${Date.now()}`, text },
    ]);
    setNewNoticeDraft('');
  };

  const handleRemoveNotice = (id: string) => {
    updatePref(
      'notices',
      prefs.notices.filter((n) => n.id !== id)
    );
  };

  const style = FINISH_STYLES[prefs.finish];
  const isIsrael = location.region.toLowerCase().includes('israel');
  const isToday = selectedDate.toDateString() === now.toDateString();

  const tefillahGuide = useMemo(
    () => calculateDailyTefillahGuide(selectedDate, prefs.nusach, isIsrael),
    [selectedDate, prefs.nusach, isIsrael]
  );

  const visibleZmanim = useMemo(() => {
    return zmanim.items.filter((item) => {
      if (item.id === 'shema_mga' && shita !== 'MGA') return false;
      if (item.id === 'shema_gra' && shita === 'MGA') return false;
      return CORE_ZMAN_IDS.includes(item.id);
    });
  }, [zmanim.items, shita]);

  const nextZman = useMemo(() => {
    if (!isToday) return null;
    const nowMs = now.getTime();
    return (
      [...visibleZmanim]
        .sort((a, b) => a.time.getTime() - b.time.getTime())
        .find((it) => it.time.getTime() > nowMs) ?? null
    );
  }, [visibleZmanim, isToday, now]);

  const liveClockStr = useMemo(
    () => formatTimeTz(now, location.tzid, prefs.use24Hour),
    [now, location.tzid, prefs.use24Hour]
  );

  const weekdayAndGreg = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(selectedDate);
  }, [selectedDate]);

  const renderNoticeRow = (notice: TefillahNoticeItem) => {
    const valueColor =
      notice.emphasis === 'omit'
        ? style.omitText
        : notice.emphasis === 'highlight'
        ? style.accentText
        : style.textPrimary;

    return (
      <div
        key={notice.id}
        className={`py-2.5 flex items-start justify-between gap-3 border-b last:border-b-0 ${style.border}`}
      >
        <div className="min-w-0">
          <div className={`text-[11px] font-medium ${style.textMuted}`}>
            {notice.labelEn} · <span className="font-serif">{notice.labelHe}</span>
          </div>
          <div className={`text-sm font-semibold mt-0.5 ${valueColor}`}>
            {notice.valueEn}
          </div>
          <div className={`text-[11px] mt-0.5 ${style.textMuted}`}>
            {notice.detailEn}
          </div>
        </div>
        <div
          className={`font-serif text-sm font-semibold text-right shrink-0 ${valueColor}`}
          dir="rtl"
        >
          {notice.valueHe}
        </div>
      </div>
    );
  };

  const renderFramedBoard = (fullscreenLayout: boolean) => {
    const isPortrait = prefs.orientation === 'portrait';

    return (
      <div
        className={
          fullscreenLayout
            ? 'w-full min-h-screen bg-[#0A0B0E] flex items-center justify-center p-4 sm:p-8 overflow-y-auto'
            : ''
        }
      >
        <div
          className={`${style.outerBezel} ${
            fullscreenLayout
              ? isPortrait
                ? 'w-full max-w-[540px] mx-auto'
                : 'w-full max-w-[1320px] mx-auto'
              : isPortrait
              ? 'max-w-[520px] mx-auto'
              : 'w-full'
          }`}
        >
          <div className={`${style.innerMat} ${style.boardBg} p-4 sm:p-5 lg:p-6`}>
            {/* Top Utility Bar: Household Name, Frame Finish/Orientation, Settings, Full Screen */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b ${style.border}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Frame className={`w-4 h-4 shrink-0 ${style.accentText}`} />
                {isEditingTitle ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveTitle();
                        if (e.key === 'Escape') setIsEditingTitle(false);
                      }}
                      className={`px-2 py-1 text-xs rounded-md border bg-transparent ${style.border} ${style.textPrimary} focus:outline-none`}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleSaveTitle}
                      className={`p-1 rounded-md border ${style.btnActive}`}
                      aria-label="Save Home Luach title"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`font-serif text-sm sm:text-base font-semibold truncate ${style.textPrimary}`}
                    >
                      {prefs.homeTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTitleDraft(prefs.homeTitle);
                        setIsEditingTitle(true);
                      }}
                      className={`p-1 rounded hover:opacity-100 opacity-60 transition-opacity ${style.textMuted}`}
                      title="Customize household title"
                      aria-label="Customize household title"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Landscape / Portrait Frame Orientation */}
                <div
                  className={`inline-flex items-center rounded-lg border p-0.5 ${style.border} ${style.surface}`}
                >
                  <button
                    type="button"
                    onClick={() => updatePref('orientation', 'landscape')}
                    className={`px-2 py-1 text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      !isPortrait ? style.btnActive : style.textSecondary
                    }`}
                  >
                    Landscape
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePref('orientation', 'portrait')}
                    className={`px-2 py-1 text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isPortrait ? style.btnActive : style.textSecondary
                    }`}
                  >
                    Portrait
                  </button>
                </div>

                {/* Settings Drawer Toggle */}
                <button
                  type="button"
                  onClick={() => setShowSettings((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    showSettings ? style.btnActive : style.btnIdle
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Customize</span>
                </button>

                {/* Full-Screen Wall Frame Mode */}
                <button
                  type="button"
                  onClick={() => setFullscreenState(!fullscreenLayout)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    fullscreenLayout ? style.btnActive : style.btnIdle
                  }`}
                >
                  {fullscreenLayout ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Exit Frame</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Wall Mode</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Inline Customization Panel (Frame Finish, Nusach, Minhag, Weather, Household Notices) */}
            {showSettings && (
              <div
                className={`mt-3.5 p-3.5 rounded-xl border space-y-3 text-xs ${style.surface} ${style.border}`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* Frame Finish */}
                  <div className="space-y-1.5">
                    <div className={`text-[11px] font-semibold ${style.textMuted}`}>
                      Frame Finish
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          { id: 'walnut', label: 'Walnut Wood' },
                          { id: 'matte_black', label: 'Matte Black' },
                          { id: 'warm_ivory', label: 'Warm Ivory' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePref('finish', opt.id)}
                          className={`px-2.5 py-1 rounded-md border text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                            prefs.finish === opt.id ? style.btnActive : style.btnIdle
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Nusach for Daily Tefillah Notices */}
                  <div className="space-y-1.5">
                    <div className={`text-[11px] font-semibold ${style.textMuted}`}>
                      Tefillah Nusach
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          { id: 'ashkenaz', label: 'Ashkenaz' },
                          { id: 'sefard', label: 'Sefard' },
                          { id: 'ari', label: 'Ari (Chabad)' },
                          { id: 'edot_hamizrach', label: 'Edot HaMizrach' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePref('nusach', opt.id)}
                          className={`px-2 py-1 rounded-md border text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                            prefs.nusach === opt.id ? style.btnActive : style.btnIdle
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Clock & Display Modules */}
                  <div className="space-y-1.5">
                    <div className={`text-[11px] font-semibold ${style.textMuted}`}>
                      Display & Shita
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          { id: 'GRA', label: 'GRA' },
                          { id: 'MGA', label: 'MGA' },
                          { id: 'BAAL_HATANYA', label: 'Alter Rebbe' },
                        ] as const
                      ).map((op) => (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => onChangeShita(op.id)}
                          className={`px-2 py-1 rounded-md border text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                            shita === op.id ? style.btnActive : style.btnIdle
                          }`}
                        >
                          {op.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => updatePref('use24Hour', !prefs.use24Hour)}
                        className={`px-2 py-1 rounded-md border text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                          prefs.use24Hour ? style.btnActive : style.btnIdle
                        }`}
                      >
                        {prefs.use24Hour ? '24H' : '12H'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updatePref('tempUnit', prefs.tempUnit === 'F' ? 'C' : 'F')
                        }
                        className={`px-2 py-1 rounded-md border text-[11px] whitespace-nowrap shrink-0 transition-colors ${style.btnIdle}`}
                      >
                        °{prefs.tempUnit}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next: VisualIconStyle =
                            visualStyle === 'illustrated' ? 'emoji' : 'illustrated';
                          setVisualStyle(next);
                          saveVisualIconStyle(next);
                        }}
                        className={`px-2 py-1 rounded-md border text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                          visualStyle === 'emoji' ? style.btnActive : style.btnIdle
                        }`}
                      >
                        {visualStyle === 'emoji' ? '🌅 Emoji' : 'Icons'}
                      </button>
                      {onChangeDisplaySurface &&
                        (['auto', 'tablet', 'tv'] as const).map((surf) => (
                          <button
                            key={surf}
                            type="button"
                            onClick={() => onChangeDisplaySurface(surf)}
                            className={`px-2 py-1 rounded-md border text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                              displaySurface === surf ? style.btnActive : style.btnIdle
                            }`}
                          >
                            {surf === 'auto'
                              ? 'Desktop'
                              : surf === 'tablet'
                              ? 'Tablet'
                              : 'TV'}
                          </button>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Add Household Notice */}
                <form
                  onSubmit={handleAddNotice}
                  className={`pt-2.5 border-t flex items-center gap-2 ${style.border}`}
                >
                  <input
                    type="text"
                    value={newNoticeDraft}
                    onChange={(e) => setNewNoticeDraft(e.target.value)}
                    placeholder="Add family notice, Mazal Tov, Yahrzeit, or Minyan reminder..."
                    className={`flex-1 min-w-0 px-3 py-1.5 rounded-lg border text-xs bg-transparent ${style.border} ${style.textPrimary} focus:outline-none`}
                  />
                  <button
                    type="submit"
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs whitespace-nowrap shrink-0 ${style.btnActive}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Pin Notice</span>
                  </button>
                </form>
              </div>
            )}

            {/* Hero Date, Time & Weather Header Strip (All-in-One Glanceable Home Luach) */}
            <div
              className={`mt-4 pb-4 border-b flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${style.border}`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h3
                    className={`font-serif font-semibold tracking-tight ${
                      fullscreenLayout ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                    } ${style.textPrimary}`}
                  >
                    {zmanim.hebrewDateEn}
                  </h3>
                  <span
                    className={`font-serif font-semibold ${
                      fullscreenLayout ? 'text-xl sm:text-2xl' : 'text-lg'
                    } ${style.accentText}`}
                    dir="rtl"
                  >
                    {zmanim.hebrewDateHe}
                  </span>
                </div>
                <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm ${style.textSecondary}`}>
                  <span>{weekdayAndGreg}</span>
                  {parsha && (
                    <>
                      <span className={style.textMuted}>·</span>
                      <span className={`font-medium ${style.textPrimary}`}>
                        Parashat {parsha.nameEn}
                      </span>
                      <span className={`font-serif ${style.accentText}`} dir="rtl">
                        {parsha.nameHe}
                      </span>
                    </>
                  )}
                  {tefillahGuide.specialDayTitleEn && (
                    <>
                      <span className={style.textMuted}>·</span>
                      <span className={`font-semibold ${style.accentText}`}>
                        {tefillahGuide.specialDayTitleEn} · {tefillahGuide.specialDayTitleHe}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Right Cluster: Live Time + Local Weather */}
              <div className="flex items-end sm:items-center gap-4 shrink-0">
                {prefs.showWeather && weather && (
                  <div className="flex items-center gap-2.5 text-right">
                    <CurrentWeatherVisual
                      weatherCode={weather.weatherCode}
                      isDay={weather.isDay}
                      size={fullscreenLayout ? 'lg' : 'md'}
                      styleMode={visualStyle}
                    />
                    <div>
                      <div className="flex items-center justify-end gap-1.5">
                        <span
                          className={`font-semibold tabular-nums ${
                            fullscreenLayout ? 'text-xl' : 'text-base'
                          } ${style.textPrimary}`}
                        >
                          {prefs.tempUnit === 'F'
                            ? `${Math.round(weather.currentTempF)}°F`
                            : `${Math.round(weather.currentTempC)}°C`}
                        </span>
                      </div>
                      <div className={`text-[11px] tabular-nums ${style.textMuted}`}>
                        {weather.conditionText} · H:
                        {prefs.tempUnit === 'F'
                          ? Math.round(weather.highF)
                          : Math.round(weather.highC)}
                        ° L:
                        {prefs.tempUnit === 'F'
                          ? Math.round(weather.lowF)
                          : Math.round(weather.lowC)}
                        °
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className={`pl-4 border-l ${style.border} text-right`}
                  dir="ltr"
                >
                  <div
                    className={`font-semibold tabular-nums leading-none tracking-tight ${
                      fullscreenLayout ? 'text-4xl sm:text-5xl' : 'text-3xl'
                    } ${style.textPrimary}`}
                  >
                    {liveClockStr}
                  </div>
                  <div className={`text-[11px] mt-1 ${style.textMuted}`}>
                    {location.name}
                    {!isToday && (
                      <button
                        type="button"
                        onClick={() => onChangeDate(new Date())}
                        className={`ml-2 underline ${style.accentText}`}
                      >
                        Today
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Primary Luach Body: Portrait stacks vertically, Landscape splits cleanly */}
            <div
              className={`mt-4 grid gap-5 ${
                isPortrait
                  ? 'grid-cols-1'
                  : 'grid-cols-1 lg:grid-cols-[1.1fr_0.9fr]'
              }`}
            >
              {/* Left Column: Today's Tefillah & Liturgical Changes + Daily Limud + Family Notices */}
              <div className="space-y-4 min-w-0">
                {/* Tefillah & Liturgical Notices (Signature Timeframe / Bee Zee JCalendar Board) */}
                <section>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className={`w-3.5 h-3.5 ${style.accentText}`} />
                      <h4 className={`text-xs font-semibold tracking-wide ${style.textPrimary}`}>
                        Today’s Tefillah & Liturgical Changes
                      </h4>
                    </div>
                    <span className={`text-[11px] ${style.textMuted}`}>
                      {NUSACH_LABELS[prefs.nusach].en} · {isIsrael ? 'Eretz Yisrael' : 'Diaspora'}
                    </span>
                  </div>

                  <div className={`rounded-xl border px-3.5 py-1 ${style.surface} ${style.border}`}>
                    {renderNoticeRow(tefillahGuide.gevurot)}
                    {renderNoticeRow(tefillahGuide.barechAleinu)}
                    {renderNoticeRow(tefillahGuide.tachanun)}
                    {tefillahGuide.additionalNotices.map(renderNoticeRow)}
                  </div>
                </section>

                {/* Daily Limud Strip (Clickable to Sefaria Reader) */}
                {prefs.showLimud && limud.length > 0 && (
                  <section>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <BookOpen className={`w-3.5 h-3.5 ${style.accentText}`} />
                        <h4 className={`text-xs font-semibold tracking-wide ${style.textPrimary}`}>
                          Daily Study · לימוד יומי
                        </h4>
                      </div>
                      <span className={`text-[11px] ${style.textMuted}`}>
                        Click to open text
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {limud.slice(0, 4).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onOpenReader(
                              item.ref,
                              `${item.titleEn} · ${item.displayValueEn}`
                            )
                          }
                          className={`text-left rounded-lg border px-3 py-2 transition-colors hover:border-amber-600/60 ${style.surface} ${style.border}`}
                        >
                          <div className={`text-[11px] ${style.textMuted}`}>
                            {item.titleEn}
                          </div>
                          <div className={`text-xs font-semibold truncate mt-0.5 ${style.textPrimary}`}>
                            {item.displayValueEn}
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Custom Household Pinboard Notices */}
                {prefs.notices.length > 0 && (
                  <section>
                    <div className={`text-[11px] font-semibold mb-1.5 ${style.textMuted}`}>
                      Household Board · לוח מודעות
                    </div>
                    <div className={`rounded-xl border divide-y ${style.surface} ${style.border}`}>
                      {prefs.notices.map((notice) => (
                        <div
                          key={notice.id}
                          className={`px-3 py-2 flex items-center justify-between gap-2 text-xs ${style.border}`}
                        >
                          <span className={style.textSecondary}>{notice.text}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveNotice(notice.id)}
                            className={`p-1 rounded opacity-55 hover:opacity-100 transition-opacity shrink-0 ${style.textMuted}`}
                            title="Remove notice"
                            aria-label="Remove notice"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column: Automated Zmanim Schedule + Shabbat Candles & Havdalah */}
              <div className="space-y-4 min-w-0 flex flex-col justify-between">
                <section>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className={`text-xs font-semibold tracking-wide ${style.textPrimary}`}>
                      Daily Zmanim · זמני היום
                    </h4>
                    <span className={`text-[11px] tabular-nums ${style.textMuted}`}>
                      {shita === 'BAAL_HATANYA' ? 'Alter Rebbe' : shita} · Sha’ah Zmanit{' '}
                      {zmanim.shaahZmanitGraMinutes.toFixed(1)}m
                    </span>
                  </div>

                  {/* Next Zman Banner if viewing Today */}
                  {isToday && nextZman && (
                    <div
                      className={`mb-2.5 rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${style.surfaceHighlight} ${style.border}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ZmanVisualIcon
                          zmanId={nextZman.id}
                          category={nextZman.category}
                          size="md"
                          styleMode={visualStyle}
                        />
                        <div className="min-w-0">
                          <div className={`text-[11px] ${style.textMuted}`}>
                            Next Zman
                          </div>
                          <div className={`text-sm font-semibold truncate ${style.accentText}`}>
                            {nextZman.titleEn}{' '}
                            <span className="font-serif font-normal">
                              · {nextZman.titleHe}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className={`text-sm font-semibold ${style.accentText}`}>
                          {formatTimeTz(nextZman.time, location.tzid, prefs.use24Hour)}
                        </div>
                        <div className={`text-[11px] ${style.textMuted}`}>
                          in {formatCountdownShort(nextZman.time.getTime() - now.getTime())}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tabular Zmanim Board */}
                  <div className={`rounded-xl border divide-y ${style.surface} ${style.border}`}>
                    {visibleZmanim.map((item) => {
                      const isNext = nextZman?.id === item.id;
                      const isPast =
                        isToday && item.time.getTime() < now.getTime();

                      return (
                        <div
                          key={item.id}
                          className={`px-3.5 py-2 flex items-center justify-between gap-3 text-xs ${
                            style.border
                          } ${isNext ? style.surfaceHighlight : ''} ${
                            isPast ? 'opacity-55' : ''
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <ZmanVisualIcon
                              zmanId={item.id}
                              category={item.category}
                              size="sm"
                              styleMode={visualStyle}
                            />
                            <span
                              className={`font-medium truncate ${
                                isNext ? style.accentText : style.textPrimary
                              }`}
                            >
                              {item.titleEn}
                            </span>
                            <span
                              className={`font-serif text-[11px] truncate hidden sm:inline ${style.textMuted}`}
                              dir="rtl"
                            >
                              {item.titleHe}
                            </span>
                          </div>
                          <span
                            className={`font-semibold tabular-nums shrink-0 ${
                              isNext ? style.accentText : style.textPrimary
                            }`}
                            dir="ltr"
                          >
                            {formatTimeTz(item.time, location.tzid, prefs.use24Hour)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Upcoming Shabbat Strip inside the Frame */}
                {parsha && (
                  <div
                    className={`rounded-xl border px-3.5 py-3 flex flex-wrap items-center justify-between gap-3 ${style.surface} ${style.border}`}
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <Flame className={`w-4 h-4 shrink-0 ${style.accentText}`} />
                      <div>
                        <div className={`text-[10px] ${style.textMuted}`}>
                          Candle Lighting · הדלקת נרות
                        </div>
                        <div className={`font-semibold tabular-nums ${style.textPrimary}`}>
                          {parsha.candleLighting}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Moon className={`w-4 h-4 shrink-0 ${style.accentText}`} />
                      <div>
                        <div className={`text-[10px] ${style.textMuted}`}>
                          Havdalah · הבדלה
                        </div>
                        <div className={`font-semibold tabular-nums ${style.textPrimary}`}>
                          {parsha.havdalah}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* In Memory / Honor / Dedication Strip inside Frame */}
            <div className="mt-4 empty:hidden">
              <DedicationBanner
                surface={
                  prefs.finish === 'matte_black'
                    ? 'clock_dark'
                    : prefs.finish === 'walnut'
                    ? 'timeframe_walnut'
                    : 'clock_light'
                }
                compact={!fullscreenLayout}
              />
            </div>

            {/* Full-Screen Footer Bar */}
            {fullscreenLayout && (
              <div
                className={`mt-5 pt-3 border-t flex items-center justify-between gap-2 text-xs ${style.border} ${style.textMuted}`}
              >
                <span>
                  {prefs.homeTitle} · {location.name} · {NUSACH_LABELS[prefs.nusach].en}
                </span>
                <button
                  type="button"
                  onClick={() => setFullscreenState(false)}
                  className={`inline-flex items-center gap-1 hover:underline ${style.accentText}`}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close Wall Mode (Esc)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {!fullscreenOnly && renderFramedBoard(false)}

      {activeFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-[#0A0B0E]"
          role="dialog"
          aria-modal="true"
          aria-label="Full-Screen Timeframe Home Luach Display"
        >
          {renderFramedBoard(true)}
        </div>
      )}
    </>
  );
};
