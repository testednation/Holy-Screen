import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Flame,
  Maximize2,
  Minimize2,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  LocationConfig,
  ParshaData,
  ShitaOpinion,
  WeatherData,
  ZmanItem,
  ZmanimData,
} from '../../types/dashboard';
import {
  buildZmanimFromAstronomy,
  getHebrewDateStrings,
  getSolarPositionMetrics,
} from '../../services/halachaService';
import {
  CurrentWeatherVisual,
  VisualIconStyle,
  ZmanVisualIcon,
  loadVisualIconStyle,
  saveVisualIconStyle,
} from '../CelestialVisuals';
import { DedicationBanner } from '../DedicationPanel';

export type ClockLanguageMode = 'bilingual' | 'en' | 'he';
export type ClockDisplayTheme = 'obsidian' | 'daylight' | 'night_dim';
export type ClockViewTab = 'daily' | 'weekly';

interface JewishDayClockPrefs {
  showSeconds: boolean;
  use24Hour: boolean;
  langMode: ClockLanguageMode;
  displayTheme: ClockDisplayTheme;
  viewTab: ClockViewTab;
  showDial: boolean;
  essentialOnly: boolean;
}

const PREFS_STORAGE_KEY = 'orah_jewish_day_clock_prefs_v1';

const DEFAULT_PREFS: JewishDayClockPrefs = {
  showSeconds: true,
  use24Hour: false,
  langMode: 'bilingual',
  displayTheme: 'obsidian',
  viewTab: 'daily',
  showDial: true,
  essentialOnly: true,
};

const ESSENTIAL_ZMAN_IDS = new Set([
  'alot',
  'sunrise',
  'shema_mga',
  'shema_gra',
  'tefillah',
  'chatzot',
  'mincha_gedolah',
  'plag',
  'sunset',
  'tzeit',
]);

const HEBREW_WEEKDAYS = [
  'יום ראשון',
  'יום שני',
  'יום שלישי',
  'יום רביעי',
  'יום חמישי',
  'יום שישי',
  'שבת קודש',
];

const ENGLISH_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Shabbat',
];

function loadClockPrefs(): JewishDayClockPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<JewishDayClockPrefs>;
      return {
        showSeconds:
          typeof parsed.showSeconds === 'boolean'
            ? parsed.showSeconds
            : DEFAULT_PREFS.showSeconds,
        use24Hour:
          typeof parsed.use24Hour === 'boolean'
            ? parsed.use24Hour
            : DEFAULT_PREFS.use24Hour,
        langMode:
          parsed.langMode === 'en' ||
          parsed.langMode === 'he' ||
          parsed.langMode === 'bilingual'
            ? parsed.langMode
            : DEFAULT_PREFS.langMode,
        displayTheme:
          parsed.displayTheme === 'obsidian' ||
          parsed.displayTheme === 'daylight' ||
          parsed.displayTheme === 'night_dim'
            ? parsed.displayTheme
            : DEFAULT_PREFS.displayTheme,
        viewTab:
          parsed.viewTab === 'daily' || parsed.viewTab === 'weekly'
            ? parsed.viewTab
            : DEFAULT_PREFS.viewTab,
        showDial:
          typeof parsed.showDial === 'boolean'
            ? parsed.showDial
            : DEFAULT_PREFS.showDial,
        essentialOnly:
          typeof parsed.essentialOnly === 'boolean'
            ? parsed.essentialOnly
            : DEFAULT_PREFS.essentialOnly,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PREFS;
}

function formatClockParts(
  date: Date,
  tzid: string,
  use24Hour: boolean,
  showSeconds: boolean
): { main: string; seconds: string; period: string } {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tzid,
      hour: use24Hour ? '2-digit' : 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: !use24Hour,
    });
    const parts = fmt.formatToParts(date);
    const hour = parts.find((p) => p.type === 'hour')?.value ?? '12';
    const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const second = parts.find((p) => p.type === 'second')?.value ?? '00';
    const period = parts.find((p) => p.type === 'dayPeriod')?.value ?? '';
    return {
      main: `${hour}:${minute}`,
      seconds: showSeconds ? second : '',
      period: use24Hour ? '' : period,
    };
  } catch {
    const h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    if (use24Hour) {
      return {
        main: `${String(h).padStart(2, '0')}:${m}`,
        seconds: showSeconds ? s : '',
        period: '',
      };
    }
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return {
      main: `${h12}:${m}`,
      seconds: showSeconds ? s : '',
      period: h >= 12 ? 'PM' : 'AM',
    };
  }
}

function formatZmanTime(
  date: Date,
  tzid: string,
  use24Hour: boolean
): string {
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

function formatCountdown(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')}`;
}

function getTzMinutesFromMidnight(date: Date, tzid: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tzid,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const h = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10) % 24;
    const m = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    return h * 60 + m;
  } catch {
    return date.getHours() * 60 + date.getMinutes();
  }
}

interface ThemeTokens {
  shell: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  buttonIdle: string;
  buttonActive: string;
  dialTrack: string;
  dialDayArc: string;
  dialNeedle: string;
}

const THEME_TOKENS: Record<ClockDisplayTheme, ThemeTokens> = {
  obsidian: {
    shell: 'bg-[#0C0F17] text-stone-100 border-stone-800',
    surface: 'bg-[#131824]',
    surfaceMuted: 'bg-[#101420]/80',
    border: 'border-stone-800/90',
    textPrimary: 'text-stone-50',
    textSecondary: 'text-stone-300',
    textMuted: 'text-stone-400',
    accentText: 'text-[#E8BC68]',
    accentBg: 'bg-[#E8BC68]/12',
    accentBorder: 'border-[#E8BC68]/50',
    buttonIdle:
      'bg-[#161B28] border-stone-800 text-stone-300 hover:border-stone-600 hover:text-stone-100',
    buttonActive:
      'bg-[#E8BC68] border-[#E8BC68] text-stone-950 font-semibold',
    dialTrack: '#1F2636',
    dialDayArc: '#E8BC68',
    dialNeedle: '#F8D489',
  },
  daylight: {
    shell: 'bg-[#FAF7F0] text-stone-900 border-stone-200/90',
    surface: 'bg-white',
    surfaceMuted: 'bg-[#F3EDE2]/75',
    border: 'border-stone-200/90',
    textPrimary: 'text-stone-950',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    accentText: 'text-amber-800',
    accentBg: 'bg-amber-50/90',
    accentBorder: 'border-amber-500/50',
    buttonIdle:
      'bg-white border-stone-200 text-stone-700 hover:border-stone-400 hover:text-stone-950',
    buttonActive:
      'bg-stone-900 border-stone-900 text-amber-50 font-semibold',
    dialTrack: '#E6DFD1',
    dialDayArc: '#B45309',
    dialNeedle: '#92400E',
  },
  night_dim: {
    shell: 'bg-[#070709] text-amber-100/85 border-amber-950/50',
    surface: 'bg-[#0E0D10]',
    surfaceMuted: 'bg-[#0B0A0D]',
    border: 'border-amber-950/40',
    textPrimary: 'text-amber-100/90',
    textSecondary: 'text-amber-200/65',
    textMuted: 'text-amber-200/45',
    accentText: 'text-amber-400/85',
    accentBg: 'bg-amber-950/35',
    accentBorder: 'border-amber-700/40',
    buttonIdle:
      'bg-[#131116] border-amber-950/50 text-amber-200/65 hover:border-amber-800/60',
    buttonActive:
      'bg-amber-800/80 border-amber-600/70 text-amber-50 font-semibold',
    dialTrack: '#1E1A16',
    dialDayArc: '#B45309',
    dialNeedle: '#D97706',
  },
};

export interface JewishDayClockWidgetProps {
  zmanim: ZmanimData;
  parsha: ParshaData | null;
  weather?: WeatherData | null;
  selectedDate: Date;
  onChangeDate: (date: Date) => void;
  shita: ShitaOpinion;
  onChangeShita: (shita: ShitaOpinion) => void;
  location: LocationConfig;
  displaySurface?: 'auto' | 'tablet' | 'tv';
  onChangeDisplaySurface?: (mode: 'auto' | 'tablet' | 'tv') => void;
  isFullscreen?: boolean;
  fullscreenOnly?: boolean;
  onToggleFullscreen?: (next: boolean) => void;
}

interface HalachicDialProps {
  zmanim: ZmanimData;
  now: Date;
  tzid: string;
  latitude: number;
  longitude: number;
  isToday: boolean;
  tokens: ThemeTokens;
  compact?: boolean;
  isHebrewOnly: boolean;
}

const HalachicProportionalDial: React.FC<HalachicDialProps> = ({
  zmanim,
  now,
  tzid,
  latitude,
  longitude,
  isToday,
  tokens,
  compact = false,
  isHebrewOnly,
}) => {
  const size = compact ? 168 : 220;
  const cx = size / 2;
  const cy = size / 2;
  const r = compact ? 64 : 84;

  const sunriseMin = getTzMinutesFromMidnight(zmanim.sunrise, tzid);
  const sunsetMin = getTzMinutesFromMidnight(zmanim.sunset, tzid);
  const nowMin = getTzMinutesFromMidnight(now, tzid);

  // Map 24h day onto a clock face where 12:00 noon (Chatzot) is at the top (-90 deg)
  // and midnight is at the bottom (+90 deg).
  const minuteToAngleDeg = (minutes: number) => (minutes / 1440) * 360 + 90;

  const polar = (deg: number, radius: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (startMin: number, endMin: number, radius: number) => {
    const startDeg = minuteToAngleDeg(startMin);
    const endDeg = minuteToAngleDeg(endMin);
    const startPt = polar(startDeg, radius);
    const endPt = polar(endDeg, radius);
    const span = (endDeg - startDeg + 360) % 360;
    const largeArc = span > 180 ? 1 : 0;
    return `M ${startPt.x.toFixed(2)} ${startPt.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${endPt.x.toFixed(
      2
    )} ${endPt.y.toFixed(2)}`;
  };

  const markers = useMemo(() => {
    const targetIds = ['sunrise', 'shema_gra', 'chatzot', 'plag', 'sunset', 'tzeit'];
    return targetIds
      .map((id) => zmanim.items.find((it) => it.id === id))
      .filter((it): it is ZmanItem => Boolean(it))
      .map((it) => {
        const mins = getTzMinutesFromMidnight(it.time, tzid);
        const deg = minuteToAngleDeg(mins);
        const pt = polar(deg, r);
        return { item: it, pt };
      });
  }, [zmanim, tzid, r]);

  const solarMetrics = useMemo(
    () =>
      getSolarPositionMetrics(
        now,
        latitude,
        longitude,
        zmanim.sunrise,
        zmanim.sunset
      ),
    [now, latitude, longitude, zmanim.sunrise, zmanim.sunset]
  );

  const nowAngle = minuteToAngleDeg(nowMin);
  const nowPt = polar(nowAngle, r);
  const innerNeedle = polar(nowAngle, r - 12);

  return (
    <div className="flex flex-col items-center justify-center shrink-0">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible select-none"
        role="img"
        aria-label="Halachic Proportional Hours Solar Dial"
      >
        {/* Outer 24-hour night track */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={tokens.dialTrack}
          strokeWidth={compact ? 8 : 10}
        />

        {/* Subtle 12-hour tick marks */}
        {[0, 3, 6, 9, 12, 15, 18, 21].map((hr) => {
          const deg = minuteToAngleDeg(hr * 60);
          const p1 = polar(deg, r - (compact ? 9 : 11));
          const p2 = polar(deg, r - (compact ? 13 : 16));
          return (
            <line
              key={hr}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={tokens.dialTrack}
              strokeWidth={hr % 6 === 0 ? 2 : 1.2}
              strokeLinecap="round"
            />
          );
        })}

        {/* Active Daylight Arc (Sunrise to Sunset) */}
        <path
          d={describeArc(sunriseMin, sunsetMin, r)}
          fill="none"
          stroke={tokens.dialDayArc}
          strokeWidth={compact ? 8 : 10}
          strokeLinecap="round"
          opacity={0.92}
        />

        {/* Elapsed portion of daylight if currently daytime */}
        {isToday && nowMin > sunriseMin && nowMin < sunsetMin && (
          <path
            d={describeArc(sunriseMin, nowMin, r)}
            fill="none"
            stroke={tokens.dialNeedle}
            strokeWidth={compact ? 8 : 10}
            strokeLinecap="round"
          />
        )}

        {/* Key Zman milestones on the ring */}
        {markers.map(({ item, pt }) => (
          <circle
            key={item.id}
            cx={pt.x}
            cy={pt.y}
            r={item.id === 'sunrise' || item.id === 'sunset' ? 4 : 2.6}
            fill={
              item.id === 'sunrise' || item.id === 'sunset'
                ? tokens.dialNeedle
                : tokens.dialDayArc
            }
          />
        ))}

        {/* Current time pointer when viewing Today */}
        {isToday && (
          <g>
            <line
              x1={innerNeedle.x}
              y1={innerNeedle.y}
              x2={nowPt.x}
              y2={nowPt.y}
              stroke={tokens.dialNeedle}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <circle
              cx={nowPt.x}
              cy={nowPt.y}
              r={5}
              fill={tokens.dialNeedle}
            />
          </g>
        )}

        {/* Center Readout */}
        <text
          x={cx}
          y={cy - (compact ? 10 : 14)}
          textAnchor="middle"
          className="fill-current opacity-65"
          style={{ fontSize: compact ? 9 : 10, letterSpacing: '0.1em' }}
        >
          {isHebrewOnly ? 'שעה זמנית' : 'SHAAH ZMANIT'}
        </text>
        <text
          x={cx}
          y={cy + (compact ? 8 : 10)}
          textAnchor="middle"
          className="fill-current font-semibold tabular-nums"
          style={{ fontSize: compact ? 18 : 22 }}
        >
          {zmanim.shaahZmanitGraMinutes.toFixed(1)}m
        </text>
        <text
          x={cx}
          y={cy + (compact ? 24 : 30)}
          textAnchor="middle"
          className="fill-current opacity-65 tabular-nums"
          style={{ fontSize: compact ? 9.5 : 11 }}
        >
          {isToday
            ? isHebrewOnly
              ? `${Math.round(solarMetrics.daylightProgressPct)}% מהיום`
              : `${Math.round(solarMetrics.daylightProgressPct)}% Daylight`
            : isHebrewOnly
            ? 'שעון זמני היום'
            : '12 Solar Hours'}
        </text>
      </svg>
    </div>
  );
};

export const JewishDayClockWidget: React.FC<JewishDayClockWidgetProps> = ({
  zmanim,
  parsha,
  weather = null,
  selectedDate,
  onChangeDate,
  shita,
  onChangeShita,
  location,
  displaySurface = 'auto',
  onChangeDisplaySurface,
  isFullscreen = false,
  fullscreenOnly = false,
  onToggleFullscreen,
}) => {
  const [prefs, setPrefs] = useState<JewishDayClockPrefs>(loadClockPrefs);
  const [visualStyle, setVisualStyle] = useState<VisualIconStyle>(
    loadVisualIconStyle
  );
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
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

  // Persist clock preferences and notify sibling instances (e.g. inline + fullscreen)
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
      window.dispatchEvent(
        new CustomEvent('orah-day-clock-prefs', { detail: prefs })
      );
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<JewishDayClockPrefs>).detail;
      if (!detail) return;
      setPrefs((prev) =>
        JSON.stringify(prev) === JSON.stringify(detail) ? prev : detail
      );
    };
    window.addEventListener('orah-day-clock-prefs', onSync);
    return () => window.removeEventListener('orah-day-clock-prefs', onSync);
  }, []);

  // 1-second live tick for clock & countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Escape key exits full-screen display mode
  useEffect(() => {
    if (!activeFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenState(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFullscreen]);

  // Optional Screen Wake Lock while in full-screen tabletop display mode
  useEffect(() => {
    if (!activeFullscreen) return;
    let wakeLockSentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLockSentinel = sentinel;
        })
        .catch(() => {
          // ignore if blocked by iframe policy
        });
    }
    return () => {
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {});
      }
    };
  }, [activeFullscreen]);

  const updatePref = <K extends keyof JewishDayClockPrefs>(
    key: K,
    value: JewishDayClockPrefs[K]
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const tokens = THEME_TOKENS[prefs.displayTheme];
  const isHebrewOnly = prefs.langMode === 'he';
  const isEnglishOnly = prefs.langMode === 'en';
  const isBilingual = prefs.langMode === 'bilingual';

  const isSelectedToday =
    selectedDate.toDateString() === now.toDateString();

  const clockParts = useMemo(
    () =>
      formatClockParts(now, location.tzid, prefs.use24Hour, prefs.showSeconds),
    [now, location.tzid, prefs.use24Hour, prefs.showSeconds]
  );

  const selectedDayOfWeek = selectedDate.getDay();
  const weekdayEn = ENGLISH_WEEKDAYS[selectedDayOfWeek];
  const weekdayHe = HEBREW_WEEKDAYS[selectedDayOfWeek];

  const gregorianDateFormatted = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(selectedDate);
  }, [selectedDate]);

  // Determine the next upcoming Zman and the previous Zman for live countdown
  const { nextZman, prevZman, remainingMs, segmentProgressPct } = useMemo(() => {
    const sorted = [...zmanim.items].sort(
      (a, b) => a.time.getTime() - b.time.getTime()
    );
    const nowMs = now.getTime();
    const nextIdx = sorted.findIndex((item) => item.time.getTime() > nowMs);
    if (nextIdx === -1) {
      return {
        nextZman: null,
        prevZman: sorted[sorted.length - 1] ?? null,
        remainingMs: 0,
        segmentProgressPct: 100,
      };
    }
    const next = sorted[nextIdx];
    const prev = nextIdx > 0 ? sorted[nextIdx - 1] : null;
    const rem = Math.max(0, next.time.getTime() - nowMs);
    let pct = 0;
    if (prev) {
      const span = Math.max(1, next.time.getTime() - prev.time.getTime());
      pct = Math.min(100, Math.max(0, ((nowMs - prev.time.getTime()) / span) * 100));
    }
    return {
      nextZman: next,
      prevZman: prev,
      remainingMs: rem,
      segmentProgressPct: pct,
    };
  }, [zmanim.items, now]);

  // Filtered daily Zmanim items
  const dailyItems = useMemo(() => {
    return zmanim.items.filter((item) => {
      if (!prefs.essentialOnly) return true;
      if (item.id === 'shema_mga' && shita !== 'MGA') return false;
      if (item.id === 'shema_gra' && shita === 'MGA') return false;
      return ESSENTIAL_ZMAN_IDS.has(item.id);
    });
  }, [zmanim.items, prefs.essentialOnly, shita]);

  // Weekly View (Sunday through Shabbat around selectedDate) computed offline synchronously
  const weeklyRows = useMemo(() => {
    const startOfWeek = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate() - selectedDate.getDay(),
      12,
      0,
      0
    );
    const todayStr = now.toDateString();
    const selectedStr = selectedDate.toDateString();

    return Array.from({ length: 7 }, (_, idx) => {
      const dayDate = new Date(startOfWeek);
      dayDate.setDate(startOfWeek.getDate() + idx);
      const dayZmanim = buildZmanimFromAstronomy(dayDate, location, shita);
      const heb = getHebrewDateStrings(dayDate);

      const findTime = (id: string) =>
        dayZmanim.items.find((it) => it.id === id)?.time;

      const sunrise = findTime('sunrise');
      const shema = findTime(shita === 'MGA' ? 'shema_mga' : 'shema_gra');
      const chatzot = findTime('chatzot');
      const sunset = findTime('sunset');
      const tzeit = findTime('tzeit');

      // Friday candle lighting = sunset minus candleLightingMinutes
      const candleLightingDate =
        idx === 5 && sunset
          ? new Date(sunset.getTime() - location.candleLightingMinutes * 60000)
          : null;
      // Shabbat Havdalah = sunset + 42 minutes (or Tzeit)
      const havdalahDate =
        idx === 6 && sunset
          ? new Date(sunset.getTime() + 42 * 60000)
          : null;

      return {
        idx,
        date: dayDate,
        dayEn: ENGLISH_WEEKDAYS[idx],
        dayHe: HEBREW_WEEKDAYS[idx],
        gregShort: new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
        }).format(dayDate),
        hebrewEn: heb.en.replace(/\s+\d{4}$/, ''),
        hebrewHe: heb.he.replace(/\s+תש[\u0590-\u05FF״׳]+$/, ''),
        isToday: dayDate.toDateString() === todayStr,
        isSelected: dayDate.toDateString() === selectedStr,
        isShabbat: idx === 6,
        isErevShabbat: idx === 5,
        sunriseStr: sunrise
          ? formatZmanTime(sunrise, location.tzid, prefs.use24Hour)
          : '—',
        shemaStr: shema
          ? formatZmanTime(shema, location.tzid, prefs.use24Hour)
          : '—',
        chatzotStr: chatzot
          ? formatZmanTime(chatzot, location.tzid, prefs.use24Hour)
          : '—',
        sunsetStr: sunset
          ? formatZmanTime(sunset, location.tzid, prefs.use24Hour)
          : '—',
        tzeitStr: tzeit
          ? formatZmanTime(tzeit, location.tzid, prefs.use24Hour)
          : '—',
        candleLightingStr: candleLightingDate
          ? formatZmanTime(candleLightingDate, location.tzid, prefs.use24Hour)
          : null,
        havdalahStr: havdalahDate
          ? formatZmanTime(havdalahDate, location.tzid, prefs.use24Hour)
          : null,
      };
    });
  }, [selectedDate, location, shita, prefs.use24Hour, now]);

  const renderZmanLabel = (item: ZmanItem) => {
    if (isHebrewOnly) return item.titleHe;
    if (isEnglishOnly) return item.titleEn;
    return item.titleEn;
  };

  const renderClockBody = (fullscreenLayout: boolean) => (
    <div
      dir={isHebrewOnly ? 'rtl' : 'ltr'}
      className={`rounded-2xl border transition-colors ${tokens.shell} ${
        fullscreenLayout
          ? 'w-full h-full min-h-screen rounded-none border-0 flex flex-col justify-between p-5 sm:p-8 lg:p-10 overflow-y-auto'
          : 'p-4 sm:p-5'
      }`}
    >
      {/* Top Bar: Location, View Switcher, Language Switcher, Settings, Full-Screen */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b ${tokens.border}`}
      >
        {/* Left: Brand & Location */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Clock className={`w-4 h-4 shrink-0 ${tokens.accentText}`} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-sm font-semibold tracking-tight ${tokens.textPrimary}`}>
                {isHebrewOnly
                  ? 'שעון זמני היום'
                  : isEnglishOnly
                  ? 'Jewish Day Clock'
                  : 'Jewish Day Clock · שעון זמני היום'}
              </span>
              <span className={`text-xs ${tokens.textMuted}`}>·</span>
              <span className={`text-xs truncate ${tokens.textSecondary}`}>
                {isHebrewOnly && location.hebrewName
                  ? location.hebrewName
                  : location.name}
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls: Daily/Weekly, Language, Settings, Fullscreen */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Daily / Weekly View Switcher */}
          <div
            className={`inline-flex items-center rounded-lg border p-0.5 ${tokens.border} ${tokens.surfaceMuted}`}
            role="tablist"
            aria-label="Clock view mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={prefs.viewTab === 'daily'}
              onClick={() => updatePref('viewTab', 'daily')}
              className={`px-2.5 py-1 text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 ${
                prefs.viewTab === 'daily'
                  ? tokens.buttonActive
                  : `${tokens.textSecondary} hover:opacity-100`
              }`}
            >
              {isHebrewOnly ? 'יומי' : 'Daily'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={prefs.viewTab === 'weekly'}
              onClick={() => updatePref('viewTab', 'weekly')}
              className={`px-2.5 py-1 text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 ${
                prefs.viewTab === 'weekly'
                  ? tokens.buttonActive
                  : `${tokens.textSecondary} hover:opacity-100`
              }`}
            >
              {isHebrewOnly ? 'שבועי' : 'Weekly'}
            </button>
          </div>

          {/* Language Switcher: Bilingual / EN / עב */}
          <div
            className={`inline-flex items-center rounded-lg border p-0.5 ${tokens.border} ${tokens.surfaceMuted}`}
            aria-label="Clock display language"
          >
            {(
              [
                { id: 'bilingual', label: 'EN·עב' },
                { id: 'en', label: 'EN' },
                { id: 'he', label: 'עברית' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updatePref('langMode', opt.id)}
                className={`px-2 py-1 text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  prefs.langMode === opt.id
                    ? tokens.buttonActive
                    : `${tokens.textSecondary} hover:opacity-100`
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Display Settings Toggle */}
          <button
            type="button"
            onClick={() => setShowSettingsDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showSettingsDrawer ? tokens.buttonActive : tokens.buttonIdle
            }`}
            title="Clock Display Settings"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isHebrewOnly ? 'הגדרות' : 'Display'}</span>
          </button>

          {/* Full-Screen Wall/Tabletop Toggle */}
          <button
            type="button"
            onClick={() => setFullscreenState(!fullscreenLayout)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              fullscreenLayout ? tokens.buttonActive : tokens.buttonIdle
            }`}
            title={
              fullscreenLayout
                ? 'Exit Full-Screen Clock Display (Esc)'
                : 'Open Full-Screen Wall / Desk Clock Display'
            }
          >
            {fullscreenLayout ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{isHebrewOnly ? 'יציאה' : 'Exit Full Screen'}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{isHebrewOnly ? 'מסך מלא' : 'Full Screen'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Clock Display Settings Panel (mirrors jewishdayclock.com Settings -> Display) */}
      {showSettingsDrawer && (
        <div
          className={`mt-3.5 p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs ${tokens.surface} ${tokens.border}`}
        >
          {/* Seconds & 12H/24H */}
          <div className="space-y-1.5">
            <div className={`text-[10px] uppercase tracking-wider font-semibold ${tokens.textMuted}`}>
              {isHebrewOnly ? 'תצוגת שעון' : 'Clock Readout'}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => updatePref('showSeconds', !prefs.showSeconds)}
                className={`px-2.5 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                  prefs.showSeconds ? tokens.buttonActive : tokens.buttonIdle
                }`}
              >
                {isHebrewOnly
                  ? `שניות: ${prefs.showSeconds ? 'פעיל' : 'כבוי'}`
                  : `Seconds: ${prefs.showSeconds ? 'ON' : 'OFF'}`}
              </button>
              <button
                type="button"
                onClick={() => updatePref('use24Hour', !prefs.use24Hour)}
                className={`px-2.5 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                  prefs.use24Hour ? tokens.buttonActive : tokens.buttonIdle
                }`}
              >
                {prefs.use24Hour ? '24-Hour' : '12-Hour'}
              </button>
            </div>
          </div>

          {/* Display Finish */}
          <div className="space-y-1.5">
            <div className={`text-[10px] uppercase tracking-wider font-semibold ${tokens.textMuted}`}>
              {isHebrewOnly ? 'ערכת תצוגה' : 'Display Finish'}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'obsidian', label: isHebrewOnly ? 'כהה' : 'Obsidian', icon: Moon },
                  { id: 'daylight', label: isHebrewOnly ? 'בהיר' : 'Daylight', icon: Sun },
                  { id: 'night_dim', label: isHebrewOnly ? 'לילה עמום' : 'Night Dim', icon: Sparkles },
                ] as const
              ).map((themeOpt) => {
                const Icon = themeOpt.icon;
                return (
                  <button
                    key={themeOpt.id}
                    type="button"
                    onClick={() => updatePref('displayTheme', themeOpt.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                      prefs.displayTheme === themeOpt.id
                        ? tokens.buttonActive
                        : tokens.buttonIdle
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{themeOpt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Halachic Opinion & Schedule Density */}
          <div className="space-y-1.5">
            <div className={`text-[10px] uppercase tracking-wider font-semibold ${tokens.textMuted}`}>
              {isHebrewOnly ? 'שיטה ופירוט' : 'Minhag & Layout'}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'GRA', label: isHebrewOnly ? 'גר״א' : 'GRA' },
                  { id: 'MGA', label: isHebrewOnly ? 'מג״א' : 'MGA' },
                  { id: 'BAAL_HATANYA', label: isHebrewOnly ? 'אדה״ז' : 'Alter Rebbe' },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => onChangeShita(op.id)}
                  className={`px-2 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                    shita === op.id ? tokens.buttonActive : tokens.buttonIdle
                  }`}
                >
                  {op.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => updatePref('showDial', !prefs.showDial)}
                className={`px-2 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                  prefs.showDial ? tokens.buttonActive : tokens.buttonIdle
                }`}
              >
                {isHebrewOnly ? 'חוגה' : 'Dial'}
              </button>
              <button
                type="button"
                onClick={() => updatePref('essentialOnly', !prefs.essentialOnly)}
                className={`px-2 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                  !prefs.essentialOnly ? tokens.buttonActive : tokens.buttonIdle
                }`}
              >
                {prefs.essentialOnly
                  ? isHebrewOnly
                    ? 'זמנים עיקריים'
                    : 'Essential'
                  : isHebrewOnly
                  ? 'כל הזמנים'
                  : 'All Zmanim'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: VisualIconStyle =
                    visualStyle === 'illustrated' ? 'emoji' : 'illustrated';
                  setVisualStyle(next);
                  saveVisualIconStyle(next);
                }}
                className={`px-2 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                  visualStyle === 'emoji' ? tokens.buttonActive : tokens.buttonIdle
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
                    className={`px-2 py-1 rounded-md border text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                      displaySurface === surf ? tokens.buttonActive : tokens.buttonIdle
                    }`}
                  >
                    {surf === 'auto' ? 'Desktop' : surf === 'tablet' ? 'Tablet' : 'TV'}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Hero Tabletop Clock Section */}
      <div
        className={`mt-4 grid grid-cols-1 ${
          prefs.showDial
            ? fullscreenLayout
              ? 'lg:grid-cols-[1fr_auto] items-center gap-8'
              : 'md:grid-cols-[1fr_auto] items-center gap-5'
            : ''
        }`}
      >
        <div className="min-w-0 space-y-3">
          {/* Date & Parsha Banner */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <div
                className={`font-serif tracking-tight ${
                  fullscreenLayout ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
                } font-semibold ${tokens.textPrimary}`}
              >
                {isHebrewOnly
                  ? `${weekdayHe} · ${zmanim.hebrewDateHe}`
                  : isEnglishOnly
                  ? `${weekdayEn} · ${zmanim.hebrewDateEn}`
                  : `${weekdayEn} · ${zmanim.hebrewDateEn}`}
              </div>
              <div className={`mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs sm:text-sm ${tokens.textSecondary}`}>
                {isBilingual && (
                  <>
                    <span className="font-serif" dir="rtl">
                      {weekdayHe} · {zmanim.hebrewDateHe}
                    </span>
                    <span className={tokens.textMuted}>·</span>
                  </>
                )}
                <span>{gregorianDateFormatted}</span>
                {parsha && (
                  <>
                    <span className={tokens.textMuted}>·</span>
                    <span className={`font-medium ${tokens.accentText}`}>
                      {isHebrewOnly
                        ? parsha.nameHe
                        : isEnglishOnly
                        ? `Parashat ${parsha.nameEn}`
                        : `Parashat ${parsha.nameEn} · ${parsha.nameHe}`}
                    </span>
                  </>
                )}
              </div>
            </div>

            {!isSelectedToday && (
              <button
                type="button"
                onClick={() => onChangeDate(new Date())}
                className={`px-2.5 py-1 text-[11px] rounded-md border transition-colors whitespace-nowrap shrink-0 ${tokens.buttonIdle}`}
              >
                {isHebrewOnly ? 'חזור להיום' : 'Return to Today'}
              </button>
            )}
          </div>

          {/* Primary Large Room-Readable Digital Clock + Next Zman Countdown */}
          <div
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${tokens.surface} ${tokens.border}`}
          >
            {/* Big Tabular Digital Clock */}
            <div className="flex items-baseline gap-1.5 select-none" dir="ltr">
              <span
                className={`font-semibold tracking-tight tabular-nums leading-none ${
                  fullscreenLayout
                    ? 'text-6xl sm:text-7xl lg:text-8xl'
                    : 'text-4xl sm:text-5xl'
                } ${tokens.textPrimary}`}
              >
                {clockParts.main}
              </span>
              {prefs.showSeconds && (
                <span
                  className={`font-medium tabular-nums leading-none ${
                    fullscreenLayout
                      ? 'text-2xl sm:text-3xl lg:text-4xl'
                      : 'text-xl sm:text-2xl'
                  } ${tokens.accentText}`}
                >
                  :{clockParts.seconds}
                </span>
              )}
              {clockParts.period && (
                <span
                  className={`ml-1 font-medium uppercase tracking-wider ${
                    fullscreenLayout ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'
                  } ${tokens.textMuted}`}
                >
                  {clockParts.period}
                </span>
              )}
            </div>

            {/* Live Next Zman Spotlight & Countdown */}
            <div className="sm:text-right min-w-0 flex-1 sm:max-w-xs">
              {isSelectedToday && nextZman ? (
                <div className="space-y-1.5">
                  <div className={`text-[10px] uppercase tracking-widest font-semibold ${tokens.textMuted}`}>
                    {isHebrewOnly ? 'הזמן הבא' : 'Next Upcoming Zman'}
                  </div>
                  <div
                    className={`font-semibold truncate flex items-center sm:justify-end gap-1.5 ${
                      fullscreenLayout ? 'text-lg' : 'text-sm'
                    } ${tokens.textPrimary}`}
                  >
                    <ZmanVisualIcon
                      zmanId={nextZman.id}
                      category={nextZman.category}
                      size="sm"
                      styleMode={visualStyle}
                    />
                    <span className="truncate">
                      {renderZmanLabel(nextZman)}
                      {isBilingual && (
                        <span className={`ml-1.5 font-serif font-normal ${tokens.textSecondary}`}>
                          {nextZman.titleHe}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-baseline sm:justify-end gap-2.5 tabular-nums">
                    <span className={`font-semibold ${fullscreenLayout ? 'text-2xl' : 'text-lg'} ${tokens.accentText}`}>
                      {formatCountdown(remainingMs)}
                    </span>
                    <span className={`text-xs ${tokens.textMuted}`}>
                      @ {formatZmanTime(nextZman.time, location.tzid, prefs.use24Hour)}
                    </span>
                  </div>
                  {/* Clean thin progress bar from previous Zman to next Zman */}
                  {prevZman && (
                    <div className="w-full h-1 rounded-full overflow-hidden bg-stone-500/20">
                      <div
                        className="h-full rounded-full transition-all duration-1000"
                        style={{
                          width: `${segmentProgressPct}%`,
                          backgroundColor: tokens.dialDayArc,
                        }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <div className={`text-[10px] uppercase tracking-widest font-semibold ${tokens.textMuted}`}>
                    {isSelectedToday
                      ? isHebrewOnly
                        ? 'לילה טוב'
                        : 'Evening Schedule Complete'
                      : isHebrewOnly
                      ? 'תצוגת תאריך נבחר'
                      : 'Viewing Selected Date'}
                  </div>
                  <div className={`text-sm font-medium ${tokens.textSecondary}`}>
                    {isHebrewOnly
                      ? `שעה זמנית: ${zmanim.shaahZmanitGraMinutes.toFixed(1)} דק׳`
                      : `Sha’ah Zmanit: ${zmanim.shaahZmanitGraMinutes.toFixed(1)} min`}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Shabbat Candle Lighting, Havdalah & Live Weather Strip */}
          {(parsha || weather) && (
            <div
              className={`flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-2.5 rounded-xl border text-xs ${tokens.surfaceMuted} ${tokens.border}`}
            >
              {weather && (
                <div className="flex items-center gap-2">
                  <CurrentWeatherVisual
                    weatherCode={weather.weatherCode}
                    isDay={weather.isDay}
                    size="sm"
                    styleMode={visualStyle}
                  />
                  <span className={`font-semibold tabular-nums ${tokens.textPrimary}`}>
                    {Math.round(weather.currentTempF)}°F
                  </span>
                  <span className={tokens.textMuted}>{weather.conditionText}</span>
                </div>
              )}
              {parsha && (
                <>
                  <div className="flex items-center gap-2">
                    <Flame className={`w-3.5 h-3.5 shrink-0 ${tokens.accentText}`} />
                    <span className={tokens.textMuted}>
                      {isHebrewOnly ? 'הדלקת נרות:' : 'Candle Lighting:'}
                    </span>
                    <span className={`font-semibold tabular-nums ${tokens.textPrimary}`}>
                      {parsha.candleLighting}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Moon className={`w-3.5 h-3.5 shrink-0 ${tokens.accentText}`} />
                    <span className={tokens.textMuted}>
                      {isHebrewOnly ? 'הבדלה:' : 'Havdalah:'}
                    </span>
                    <span className={`font-semibold tabular-nums ${tokens.textPrimary}`}>
                      {parsha.havdalah}
                    </span>
                  </div>
                  <div className={`hidden sm:flex items-center gap-1.5 ${tokens.textMuted}`}>
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{parsha.shabbatDateStr}</span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Halachic Proportional Hours Circular Dial */}
        {prefs.showDial && (
          <div
            className={`rounded-2xl border p-3.5 flex flex-col items-center justify-center ${tokens.surface} ${tokens.border}`}
          >
            <HalachicProportionalDial
              zmanim={zmanim}
              now={now}
              tzid={location.tzid}
              latitude={location.latitude}
              longitude={location.longitude}
              isToday={isSelectedToday}
              tokens={tokens}
              compact={!fullscreenLayout}
              isHebrewOnly={isHebrewOnly}
            />
          </div>
        )}
      </div>

      {/* Main Content Area: Daily Zmanim Board OR 7-Day Weekly Overview */}
      <div className="mt-4 flex-1">
        {prefs.viewTab === 'daily' ? (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className={`text-[11px] uppercase tracking-wider font-semibold ${tokens.textMuted}`}>
                {isHebrewOnly
                  ? `לוח זמני היום (${shita === 'MGA' ? 'מג״א' : shita === 'BAAL_HATANYA' ? 'אדה״ז' : 'גר״א'})`
                  : `Daily Zmanim Schedule · ${
                      shita === 'BAAL_HATANYA' ? 'Baal HaTanya' : shita
                    }`}
              </div>
              <button
                type="button"
                onClick={() => updatePref('essentialOnly', !prefs.essentialOnly)}
                className={`text-[11px] font-medium hover:underline ${tokens.accentText}`}
              >
                {prefs.essentialOnly
                  ? isHebrewOnly
                    ? `הצג את כל ${zmanim.items.length} הזמנים`
                    : `Show all ${zmanim.items.length} times`
                  : isHebrewOnly
                  ? 'הצג זמנים עיקריים'
                  : 'Show essential times'}
              </button>
            </div>

            <div
              className={`grid gap-2 ${
                fullscreenLayout
                  ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
              }`}
            >
              {dailyItems.map((item) => {
                const isNext = isSelectedToday && nextZman?.id === item.id;
                const isPast =
                  isSelectedToday && item.time.getTime() < now.getTime();
                const displayTime = formatZmanTime(
                  item.time,
                  location.tzid,
                  prefs.use24Hour
                );

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border px-3 py-2.5 transition-colors ${
                      isNext
                        ? `${tokens.accentBg} ${tokens.accentBorder}`
                        : `${tokens.surface} ${tokens.border}`
                    } ${isPast ? 'opacity-55' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <ZmanVisualIcon
                          zmanId={item.id}
                          category={item.category}
                          size={fullscreenLayout && displaySurface === 'tv' ? 'lg' : 'sm'}
                          styleMode={visualStyle}
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-medium truncate ${
                              isNext ? tokens.accentText : tokens.textPrimary
                            }`}
                          >
                            {renderZmanLabel(item)}
                          </div>
                          {isBilingual && (
                            <div
                              className={`text-[11px] font-serif truncate ${tokens.textMuted}`}
                              dir="rtl"
                            >
                              {item.titleHe}
                            </div>
                          )}
                        </div>
                      </div>
                      {isNext && (
                        <span
                          className={`text-[9px] uppercase tracking-wider font-semibold shrink-0 ${tokens.accentText}`}
                        >
                          {isHebrewOnly ? 'הבא' : 'Next'}
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-1.5 font-semibold tabular-nums ${
                        fullscreenLayout
                          ? displaySurface === 'tv'
                            ? 'text-2xl'
                            : 'text-xl'
                          : 'text-base'
                      } ${isNext ? tokens.accentText : tokens.textPrimary}`}
                      dir="ltr"
                    >
                      {displayTime}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* 7-Day Weekly View (Signature jewishdayclock.com Weekly Luach Table) */
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className={`text-[11px] uppercase tracking-wider font-semibold ${tokens.textMuted}`}>
                {isHebrewOnly
                  ? 'תצוגה שבועית · זמני היום לכל השבוע'
                  : 'Weekly Zmanim Overview · Sunday to Shabbat (Click any day to sync)'}
              </div>
              <span className={`text-[11px] ${tokens.textMuted}`}>
                {isHebrewOnly
                  ? `נרות: ${location.candleLightingMinutes} דק׳ לפני שקיעה`
                  : `Candles: ${location.candleLightingMinutes}m before sunset`}
              </span>
            </div>

            <div className={`rounded-xl border overflow-x-auto ${tokens.surface} ${tokens.border}`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b ${tokens.border} ${tokens.surfaceMuted}`}>
                    <th className={`py-2.5 px-3 font-semibold ${tokens.textMuted}`}>
                      {isHebrewOnly ? 'יום ותאריך' : 'Day & Date'}
                    </th>
                    <th className={`py-2.5 px-2.5 font-semibold tabular-nums ${tokens.textMuted}`}>
                      <span className="inline-flex items-center gap-1">
                        <ZmanVisualIcon zmanId="sunrise" size="sm" styleMode={visualStyle} />
                        <span>{isHebrewOnly ? 'נץ החמה' : 'Sunrise'}</span>
                      </span>
                    </th>
                    <th className={`py-2.5 px-2.5 font-semibold tabular-nums ${tokens.textMuted}`}>
                      {isHebrewOnly ? 'סו״ז ק״ש' : 'Shema'}
                    </th>
                    <th className={`py-2.5 px-2.5 font-semibold tabular-nums ${tokens.textMuted}`}>
                      {isHebrewOnly ? 'חצות' : 'Chatzot'}
                    </th>
                    <th className={`py-2.5 px-2.5 font-semibold tabular-nums ${tokens.textMuted}`}>
                      <span className="inline-flex items-center gap-1">
                        <ZmanVisualIcon zmanId="sunset" size="sm" styleMode={visualStyle} />
                        <span>{isHebrewOnly ? 'שקיעה' : 'Sunset'}</span>
                      </span>
                    </th>
                    <th className={`py-2.5 px-3 font-semibold tabular-nums ${tokens.textMuted}`}>
                      {isHebrewOnly ? 'צאת / שבת' : 'Tzeit / Shabbat'}
                    </th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${tokens.border}`}>
                  {weeklyRows.map((row) => (
                    <tr
                      key={row.idx}
                      onClick={() => onChangeDate(row.date)}
                      className={`cursor-pointer transition-colors ${
                        row.isSelected
                          ? tokens.accentBg
                          : row.isShabbat
                          ? tokens.surfaceMuted
                          : 'hover:bg-stone-500/10'
                      }`}
                    >
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${
                              row.isShabbat || row.isSelected
                                ? tokens.accentText
                                : tokens.textPrimary
                            }`}
                          >
                            {isHebrewOnly ? row.dayHe : row.dayEn}
                          </span>
                          {row.isToday && (
                            <span
                              className={`text-[10px] uppercase tracking-wider font-semibold ${tokens.accentText}`}
                            >
                              · {isHebrewOnly ? 'היום' : 'Today'}
                            </span>
                          )}
                        </div>
                        <div className={`text-[11px] ${tokens.textMuted}`}>
                          {isHebrewOnly
                            ? `${row.hebrewHe} · ${row.gregShort}`
                            : isEnglishOnly
                            ? `${row.hebrewEn} · ${row.gregShort}`
                            : `${row.hebrewEn} · ${row.hebrewHe} · ${row.gregShort}`}
                        </div>
                      </td>
                      <td className={`py-2.5 px-2.5 tabular-nums whitespace-nowrap ${tokens.textSecondary}`}>
                        {row.sunriseStr}
                      </td>
                      <td className={`py-2.5 px-2.5 tabular-nums whitespace-nowrap ${tokens.textSecondary}`}>
                        {row.shemaStr}
                      </td>
                      <td className={`py-2.5 px-2.5 tabular-nums whitespace-nowrap ${tokens.textSecondary}`}>
                        {row.chatzotStr}
                      </td>
                      <td className={`py-2.5 px-2.5 tabular-nums whitespace-nowrap font-medium ${tokens.textPrimary}`}>
                        {row.sunsetStr}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                        {row.candleLightingStr ? (
                          <span className={`font-semibold ${tokens.accentText}`}>
                            {isHebrewOnly ? 'נרות ' : 'Candles '}
                            {row.candleLightingStr}
                          </span>
                        ) : row.havdalahStr ? (
                          <span className={`font-semibold ${tokens.accentText}`}>
                            {isHebrewOnly ? 'הבדלה ' : 'Havdalah '}
                            {row.havdalahStr}
                          </span>
                        ) : (
                          <span className={tokens.textSecondary}>{row.tzeitStr}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* In Memory / Honor / Dedication Footer Strip (shown when active) */}
      <div className="mt-4 empty:hidden">
        <DedicationBanner
          surface={prefs.displayTheme === 'daylight' ? 'clock_light' : 'clock_dark'}
          compact={!fullscreenLayout}
        />
      </div>

      {/* Full-Screen Footer Status Bar */}
      {fullscreenLayout && (
        <div
          className={`mt-6 pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${tokens.border} ${tokens.textMuted}`}
        >
          <div>
            {isHebrewOnly
              ? `מיקום: ${location.hebrewName || location.name} · אזור זמן: ${location.tzid}`
              : `${location.name} (${location.tzid}) · Astronomical Halachic Clock`}
          </div>
          <button
            type="button"
            onClick={() => setFullscreenState(false)}
            className={`inline-flex items-center gap-1 hover:underline ${tokens.accentText}`}
          >
            <X className="w-3.5 h-3.5" />
            <span>{isHebrewOnly ? 'סגור מצב מסך מלא (Esc)' : 'Close Full-Screen Mode (Esc)'}</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {!fullscreenOnly && renderClockBody(false)}

      {/* Full-Screen Tabletop / Wall Display Overlay */}
      {activeFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-black"
          role="dialog"
          aria-modal="true"
          aria-label="Full-Screen Jewish Day Clock Display"
        >
          {renderClockBody(true)}
        </div>
      )}
    </>
  );
};
