import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Bookmark,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  TzedakahEntry,
  RefuahEntry,
  WidgetInstance,
  ParshaData,
} from '../../types/dashboard';
import {
  PRESET_LOCATIONS,
  formatTimeInTz,
  buildZmanimFromAstronomy,
  getHebrewDateStrings,
  buildHebrewMonthGrid,
} from '../../services/halachaService';
import { useLanguage } from '../LanguageControl';

// 1. EREV SHABBAT PREPARATION CHECKLIST WIDGET
interface PrepCheckItem {
  id: string;
  label: string;
  hebrewHint?: string;
  done: boolean;
}

const DEFAULT_PREP_ITEMS: PrepCheckItem[] = [
  {
    id: 'mikra',
    label: 'Complete Shnayim Mikra VeEchad Targum',
    hebrewHint: 'שניים מקרא ואחד תרגום',
    done: false,
  },
  {
    id: 'candles',
    label: 'Prepare Shabbat Nerot &olive oil / wicks',
    hebrewHint: 'הכנת נרות שבת',
    done: true,
  },
  {
    id: 'blech',
    label: 'Set hot water urn, Blech & Shabbat lamps',
    hebrewHint: 'פלטה ומיחם',
    done: false,
  },
  {
    id: 'clothes',
    label: 'Press Shabbat garments & polish shoes',
    hebrewHint: 'בגדי שבת לכבוד שבת',
    done: true,
  },
  {
    id: 'tzedakah',
    label: 'Give Erev Shabbat Tzedakah before candle lighting',
    hebrewHint: 'צדקה בערב שבת',
    done: false,
  },
  {
    id: 'pockets',
    label: 'Check pockets for muktzeh before Shkiah',
    hebrewHint: 'בדיקת כיסים',
    done: false,
  },
];

export const ShabbatPrepWidget: React.FC<{ parsha: ParshaData }> = ({ parsha }) => {
  const [items, setItems] = useState<PrepCheckItem[]>(() => {
    try {
      const saved = localStorage.getItem('orah_shabbat_prep_items');
      return saved ? JSON.parse(saved) : DEFAULT_PREP_ITEMS;
    } catch {
      return DEFAULT_PREP_ITEMS;
    }
  });
  const [newTask, setNewTask] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('orah_shabbat_prep_items', JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i))
    );
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    setItems((prev) => [
      ...prev,
      { id: `prep-${Date.now()}`, label: newTask.trim(), done: false },
    ]);
    setNewTask('');
  };

  const resetAll = () => {
    setItems((prev) => prev.map((i) => ({ ...i, done: false })));
  };

  const doneCount = items.filter((i) => i.done).length;

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-200/80 dark:border-stone-800">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              <span>Kavod Shabbat</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Candles {parsha.candleLighting}
              </span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100 mt-0.5">
              Erev Shabbat Checklist · הכנות לשבת
            </h2>
          </div>

          <button
            type="button"
            onClick={resetAll}
            title="Reset checklist for new week"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        <div className="divide-y divide-stone-200/60 dark:divide-stone-800/80 mt-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="py-2 flex items-center justify-between gap-2 text-xs"
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex items-center gap-2.5 text-left flex-1 min-w-0 group"
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                    item.done
                      ? 'bg-amber-700 border-amber-700 text-white dark:bg-amber-500 dark:border-amber-500 dark:text-stone-950'
                      : 'border-stone-300 dark:border-stone-700 group-hover:border-amber-600'
                  }`}
                >
                  {item.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
                <span
                  className={`truncate font-medium ${
                    item.done
                      ? 'line-through text-stone-400 dark:text-stone-500'
                      : 'text-stone-800 dark:text-stone-200'
                  }`}
                >
                  {item.label}
                </span>
              </button>
              {item.hebrewHint && (
                <span className="text-[11px] text-stone-400 dark:text-stone-500 shrink-0">
                  {item.hebrewHint}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={addItem}
        className="mt-3 pt-3 border-t border-stone-200/80 dark:border-stone-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          placeholder="Add Erev Shabbat task..."
          className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-amber-600"
        />
        <button
          type="submit"
          className="px-3 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0"
        >
          Add ({doneCount}/{items.length})
        </button>
      </form>
    </div>
  );
};

// 2. MAASER & TZEDAKAH LEDGER WIDGET
const INITIAL_TZEDAKAH: TzedakahEntry[] = [
  {
    id: 'tz-1',
    date: 'Nov 1',
    description: 'Monthly Net Income Deposit',
    type: 'income',
    amount: 5400,
  },
  {
    id: 'tz-2',
    date: 'Nov 1',
    description: 'Hachnasat Orchim & Chesed Fund',
    type: 'donation',
    amount: 180,
  },
  {
    id: 'tz-3',
    date: 'Nov 1',
    description: 'Kupat Ha’ir / Local Beit Midrash',
    type: 'donation',
    amount: 120,
  },
];

export const TzedakahWidget: React.FC = () => {
  const [entries, setEntries] = useState<TzedakahEntry[]>(() => {
    try {
      const saved = localStorage.getItem('orah_tzedakah_ledger');
      return saved ? JSON.parse(saved) : INITIAL_TZEDAKAH;
    } catch {
      return INITIAL_TZEDAKAH;
    }
  });
  const [ratePct, setRatePct] = useState<10 | 20>(10);
  const [desc, setDesc] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [entryType, setEntryType] = useState<'donation' | 'income'>('donation');

  useEffect(() => {
    try {
      localStorage.setItem('orah_tzedakah_ledger', JSON.stringify(entries));
    } catch {
      // ignore
    }
  }, [entries]);

  const stats = useMemo(() => {
    const totalIncome = entries
      .filter((e) => e.type === 'income')
      .reduce((acc, e) => acc + e.amount, 0);
    const totalDonated = entries
      .filter((e) => e.type === 'donation')
      .reduce((acc, e) => acc + e.amount, 0);
    const obligation = (totalIncome * ratePct) / 100;
    const remaining = Math.max(0, obligation - totalDonated);
    return { totalIncome, totalDonated, obligation, remaining };
  }, [entries, ratePct]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amountStr);
    if (!desc.trim() || isNaN(num) || num <= 0) return;
    const todayShort = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    setEntries((prev) => [
      {
        id: `tz-${Date.now()}`,
        date: todayShort,
        description: desc.trim(),
        type: entryType,
        amount: num,
      },
      ...prev,
    ]);
    setDesc('');
    setAmountStr('');
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-200/80 dark:border-stone-800">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              <span>Maaser Kesafim</span>
              <span aria-hidden="true">·</span>
              <span>{ratePct === 10 ? '10% Maaser' : '20% Chomesh'}</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100 mt-0.5">
              Maaser & Tzedakah · מעשר כספים
            </h2>
          </div>

          <div className="flex items-center p-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700">
            <button
              type="button"
              onClick={() => setRatePct(10)}
              className={`px-2 py-0.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                ratePct === 10
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              10%
            </button>
            <button
              type="button"
              onClick={() => setRatePct(20)}
              className={`px-2 py-0.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                ratePct === 20
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              20%
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2 py-3 border-b border-stone-200/80 dark:border-stone-800 text-xs">
          <div>
            <span className="text-stone-500 dark:text-stone-400 block">
              {ratePct}% Obligation
            </span>
            <span className="text-base font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
              ${stats.obligation.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-stone-500 dark:text-stone-400 block">
              Given Tzedakah
            </span>
            <span className="text-base font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
              ${stats.totalDonated.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-stone-500 dark:text-stone-400 block">
              Maaser Balance
            </span>
            <span className="text-base font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
              ${stats.remaining.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Ledger Rows */}
        <div className="divide-y divide-stone-200/60 dark:divide-stone-800/80 mt-1 max-h-40 overflow-y-auto">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-medium text-stone-800 dark:text-stone-200 truncate">
                  {entry.description}
                </div>
                <div className="text-[11px] text-stone-400 dark:text-stone-500">
                  {entry.date} · {entry.type === 'income' ? 'Income' : 'Tzedakah'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    entry.type === 'income'
                      ? 'text-stone-600 dark:text-stone-300'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {entry.type === 'income' ? '+' : '-'}${entry.amount.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => removeEntry(entry.id)}
                  className="text-stone-400 hover:text-rose-600 transition-colors"
                  title="Remove entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Log Entry Form */}
      <form
        onSubmit={handleAddEntry}
        className="mt-3 pt-3 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center gap-1.5"
      >
        <select
          value={entryType}
          onChange={(e) => setEntryType(e.target.value as 'donation' | 'income')}
          className="text-xs px-2 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200"
        >
          <option value="donation">Tzedakah</option>
          <option value="income">Income</option>
        </select>
        <input
          type="text"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Cause or source..."
          className="flex-1 min-w-[110px] text-xs px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
        />
        <input
          type="number"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          placeholder="$"
          className="w-18 text-xs font-mono tabular-nums px-2 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
        />
        <button
          type="submit"
          className="px-2.5 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
        >
          Log
        </button>
      </form>
    </div>
  );
};

// 3. KAVANOT, DATE-SPECIFIC NOTES & REFUAH SHELEIMAH TEFILLAH LIST WIDGET
const INITIAL_REFUAH: RefuahEntry[] = [
  {
    id: 'ref-1',
    nameHe: 'יוסף חי בן רחל',
    nameEn: 'Yosef Chai ben Rachel',
    note: 'Refuah Sheleimah b’toch sh’ar cholei Yisrael',
  },
  {
    id: 'ref-2',
    nameHe: 'חנה בת שרה',
    nameEn: 'Chana bat Sarah',
    note: 'Tefillah during Refaeinu',
  },
];

export type NoteTopicCategory =
  | 'tefillah'
  | 'personal'
  | 'ideas'
  | 'dvar_torah'
  | 'chesed'
  | 'simcha'
  | 'kavanah'
  | 'reminder';

export const PRIMARY_NOTE_TOPICS: NoteTopicCategory[] = [
  'tefillah',
  'personal',
  'ideas',
  'dvar_torah',
  'chesed',
  'simcha',
];

export interface DateKavanahItem {
  id: string;
  text: string;
  category: NoteTopicCategory;
  completed: boolean;
}

export interface DateNoteRecord {
  dateKey: string; // YYYY-MM-DD
  scratchpad: string;
  scratchpadTopic?: NoteTopicCategory;
  items: DateKavanahItem[];
  updatedAt: string;
}

export const DATE_NOTES_STORAGE_KEY = 'orah_date_notes_v1';

function toDateKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKey(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
}

function getUpcomingFridayKey(from: Date): string {
  const d = new Date(from);
  const day = d.getDay();
  const diff = (5 - day + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return toDateKey(d);
}

export interface TopicColorMeta {
  canonical: NoteTopicCategory;
  label: string;
  hebrew: string;
  dotClass: string;
  cardClass: string;
  badgeClass: string;
  activeChipClass: string;
}

const CATEGORY_META: Record<NoteTopicCategory, TopicColorMeta> = {
  tefillah: {
    canonical: 'tefillah',
    label: 'Tefillah',
    hebrew: 'תפילה',
    dotClass: 'bg-amber-500',
    cardClass:
      'bg-amber-50/75 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/60 border-l-4 border-l-amber-500 dark:border-l-amber-400',
    badgeClass:
      'bg-amber-100/90 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700',
    activeChipClass:
      'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:text-stone-950',
  },
  personal: {
    canonical: 'personal',
    label: 'Personal',
    hebrew: 'אישי',
    dotClass: 'bg-sky-500',
    cardClass:
      'bg-sky-50/75 dark:bg-sky-950/25 border-sky-200/80 dark:border-sky-800/60 border-l-4 border-l-sky-500 dark:border-l-sky-400',
    badgeClass:
      'bg-sky-100/90 text-sky-900 border-sky-300 dark:bg-sky-950/80 dark:text-sky-200 dark:border-sky-700',
    activeChipClass:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-stone-950',
  },
  ideas: {
    canonical: 'ideas',
    label: 'Ideas',
    hebrew: 'רעיונות',
    dotClass: 'bg-violet-500',
    cardClass:
      'bg-violet-50/75 dark:bg-violet-950/25 border-violet-200/80 dark:border-violet-800/60 border-l-4 border-l-violet-500 dark:border-l-violet-400',
    badgeClass:
      'bg-violet-100/90 text-violet-900 border-violet-300 dark:bg-violet-950/80 dark:text-violet-200 dark:border-violet-700',
    activeChipClass:
      'bg-violet-600 text-white border-violet-600 dark:bg-violet-500 dark:text-stone-950',
  },
  dvar_torah: {
    canonical: 'dvar_torah',
    label: 'Dvar Torah',
    hebrew: 'דבר תורה',
    dotClass: 'bg-emerald-500',
    cardClass:
      'bg-emerald-50/75 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/60 border-l-4 border-l-emerald-500 dark:border-l-emerald-400',
    badgeClass:
      'bg-emerald-100/90 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-700',
    activeChipClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-stone-950',
  },
  chesed: {
    canonical: 'chesed',
    label: 'Chesed',
    hebrew: 'חסד',
    dotClass: 'bg-rose-500',
    cardClass:
      'bg-rose-50/75 dark:bg-rose-950/25 border-rose-200/80 dark:border-rose-800/60 border-l-4 border-l-rose-500 dark:border-l-rose-400',
    badgeClass:
      'bg-rose-100/90 text-rose-900 border-rose-300 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-700',
    activeChipClass:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:text-stone-950',
  },
  simcha: {
    canonical: 'simcha',
    label: 'Simcha / Yahrtzeit',
    hebrew: 'שמחה / יארצייט',
    dotClass: 'bg-purple-500',
    cardClass:
      'bg-purple-50/75 dark:bg-purple-950/25 border-purple-200/80 dark:border-purple-800/60 border-l-4 border-l-purple-500 dark:border-l-purple-400',
    badgeClass:
      'bg-purple-100/90 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-200 dark:border-purple-700',
    activeChipClass:
      'bg-purple-600 text-white border-purple-600 dark:bg-purple-500 dark:text-stone-950',
  },
  // Legacy aliases map cleanly to Tefillah & Personal color schemes
  kavanah: {
    canonical: 'tefillah',
    label: 'Tefillah',
    hebrew: 'תפילה · כוונה',
    dotClass: 'bg-amber-500',
    cardClass:
      'bg-amber-50/75 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/60 border-l-4 border-l-amber-500 dark:border-l-amber-400',
    badgeClass:
      'bg-amber-100/90 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700',
    activeChipClass:
      'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:text-stone-950',
  },
  reminder: {
    canonical: 'personal',
    label: 'Personal',
    hebrew: 'אישי · תזכורת',
    dotClass: 'bg-sky-500',
    cardClass:
      'bg-sky-50/75 dark:bg-sky-950/25 border-sky-200/80 dark:border-sky-800/60 border-l-4 border-l-sky-500 dark:border-l-sky-400',
    badgeClass:
      'bg-sky-100/90 text-sky-900 border-sky-300 dark:bg-sky-950/80 dark:text-sky-200 dark:border-sky-700',
    activeChipClass:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-stone-950',
  },
};

function getTopicMeta(cat?: NoteTopicCategory): TopicColorMeta {
  if (!cat) return CATEGORY_META.tefillah;
  return CATEGORY_META[cat] || CATEGORY_META.tefillah;
}

export type VoiceDictationLocale =
  | 'en-US'
  | 'he-IL'
  | 'fr-FR'
  | 'es-ES'
  | 'ru-RU'
  | 'pt-BR'
  | 'de-DE';

export const VOICE_LANGUAGE_OPTIONS: {
  code: VoiceDictationLocale;
  shortLabel: string;
  badgeLabel: string;
  listeningPrompt: string;
  placeholderPrompt: string;
}[] = [
  {
    code: 'en-US',
    shortLabel: 'EN · English',
    badgeLabel: 'EN',
    listeningPrompt:
      'Listening in English... Speak your kavanah or reminder (auto-saves hands-free)',
    placeholderPrompt: 'Listening (English)... speak your kavanah or reminder...',
  },
  {
    code: 'he-IL',
    shortLabel: 'עב · עברית (Hebrew)',
    badgeLabel: 'עב',
    listeningPrompt: 'מקשיב בעברית... הכתיבו כוונה או תזכורת',
    placeholderPrompt: 'מקשיב בעברית... הכתיבו כוונה או תזכורת...',
  },
  {
    code: 'fr-FR',
    shortLabel: 'FR · Français (French)',
    badgeLabel: 'FR',
    listeningPrompt:
      'Écoute en français... Dictez votre kavana ou rappel (enregistrement auto)',
    placeholderPrompt: 'Écoute (Français)... dictez votre kavana ou rappel...',
  },
  {
    code: 'es-ES',
    shortLabel: 'ES · Español (Spanish)',
    badgeLabel: 'ES',
    listeningPrompt:
      'Escuchando en español... Dicte su kavaná o recordatorio (guardado auto)',
    placeholderPrompt: 'Escuchando (Español)... dicte su kavaná o recordatorio...',
  },
  {
    code: 'ru-RU',
    shortLabel: 'RU · Русский (Russian)',
    badgeLabel: 'RU',
    listeningPrompt:
      'Слушаю на русском... Продиктуйте кавану или напоминание',
    placeholderPrompt: 'Слушаю (Русский)... продиктуйте кавану или напоминание...',
  },
  {
    code: 'pt-BR',
    shortLabel: 'PT · Português (Portuguese)',
    badgeLabel: 'PT',
    listeningPrompt:
      'Ouvindo em português... Dite sua kavaná ou lembrete',
    placeholderPrompt: 'Ouvindo (Português)... dite sua kavaná ou lembrete...',
  },
  {
    code: 'de-DE',
    shortLabel: 'DE · Deutsch / ייִדיש',
    badgeLabel: 'DE',
    listeningPrompt:
      'Hört zu... Sprechen Sie Ihre Kawana oder Erinnerung',
    placeholderPrompt: 'Hört zu... sprechen Sie Ihre Kawana oder Erinnerung...',
  },
];

const NOTES_UI_COPY = {
  en: {
    subtitle: 'Date-Synced Sanctuary',
    title: 'Kavanot & Date Reminders · רשימות ותזכורות',
    tabEntry: 'Entry',
    tabDates: 'Dates',
    tabNames: 'Names',
    searchPlaceholder:
      'Search saved kavanot, reminders, or notes by keyword...',
    matchSingular: 'match',
    matchPlural: 'matches',
    notesFor: 'Notes for',
    scratchpadLabel: 'Daily Kavanot, Thoughts & Notes',
    dictateNote: 'Dictate Note',
    stopDictation: 'Stop',
    inputPlaceholderPrefix: 'Add or dictate kavanah for',
    saveBtn: 'Save',
    targetDate: 'Target Date:',
    handsFreeSave: 'Hands-free save:',
    voiceLangTitle: 'Select voice dictation language (English & other languages)',
  },
  fr: {
    subtitle: 'Sanctuaire Synchronisé par Date',
    title: 'Kavanot & Rappels · רשימות ותזכורות',
    tabEntry: 'Note',
    tabDates: 'Dates',
    tabNames: 'Noms',
    searchPlaceholder:
      'Rechercher dans vos kavanot, rappels ou notes par mot-clé...',
    matchSingular: 'résultat',
    matchPlural: 'résultats',
    notesFor: 'Notes pour',
    scratchpadLabel: 'Kavanot Quotidiennes, Pensées & Notes',
    dictateNote: 'Dicter',
    stopDictation: 'Arrêter',
    inputPlaceholderPrefix: 'Ajouter ou dicter une kavana pour le',
    saveBtn: 'Enregistrer',
    targetDate: 'Date cible :',
    handsFreeSave: 'Sauvegarde vocale :',
    voiceLangTitle: 'Choisir la langue de dictée vocale (Anglais, Hébreu, Français...)',
  },
  es: {
    subtitle: 'Santuario Sincronizado por Fecha',
    title: 'Kavanot y Recordatorios · רשימות ותזכורות',
    tabEntry: 'Entrada',
    tabDates: 'Fechas',
    tabNames: 'Nombres',
    searchPlaceholder:
      'Buscar kavanot, recordatorios o notas guardadas por palabra clave...',
    matchSingular: 'coincidencia',
    matchPlural: 'coincidencias',
    notesFor: 'Notas para',
    scratchpadLabel: 'Kavanot Diarias, Pensamientos y Notas',
    dictateNote: 'Dictar Nota',
    stopDictation: 'Detener',
    inputPlaceholderPrefix: 'Añadir o dictar kavaná para',
    saveBtn: 'Guardar',
    targetDate: 'Fecha destino:',
    handsFreeSave: 'Guardado manos libres:',
    voiceLangTitle: 'Seleccionar idioma de dictado por voz (Inglés, Hebreo, Español...)',
  },
  ru: {
    subtitle: 'Календарь заметок и каванот',
    title: 'Каванот и напоминания · רשימות ותזכורות',
    tabEntry: 'Запись',
    tabDates: 'Даты',
    tabNames: 'Имена',
    searchPlaceholder:
      'Поиск по сохраненным каванот, напоминаниям и заметкам...',
    matchSingular: 'совпадение',
    matchPlural: 'совпадений',
    notesFor: 'Заметки на',
    scratchpadLabel: 'Ежедневные каванот, мысли и заметки',
    dictateNote: 'Диктовать',
    stopDictation: 'Стоп',
    inputPlaceholderPrefix: 'Добавить или надиктовать кавану на',
    saveBtn: 'Сохранить',
    targetDate: 'Дата:',
    handsFreeSave: 'Автосохранение голоса:',
    voiceLangTitle: 'Язык голосового ввода (Английский, Иврит, Русский и др.)',
  },
};

interface NotesWidgetProps {
  selectedDate?: Date;
  onChangeDate?: (next: Date) => void;
}

export const NotesWidget: React.FC<NotesWidgetProps> = ({
  selectedDate: propSelectedDate,
  onChangeDate,
}) => {
  const { lang } = useLanguage();
  const ui = NOTES_UI_COPY[lang] || NOTES_UI_COPY.en;
  const [internalDate, setInternalDate] = useState<Date>(() => new Date());
  const activeDate = propSelectedDate || internalDate;
  const activeDateKey = useMemo(() => toDateKey(activeDate), [activeDate]);
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const isToday = activeDateKey === todayKey;
  const isFuture = activeDateKey > todayKey;

  const hebrewDateStrings = useMemo(
    () => getHebrewDateStrings(activeDate),
    [activeDate]
  );

  const [activeTab, setActiveTab] = useState<'notes' | 'dates' | 'refuah'>(
    'notes'
  );
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
  const [calendarMonthAnchor, setCalendarMonthAnchor] = useState<Date>(
    () => activeDate
  );

  // Sync calendarMonthAnchor whenever activeDate changes
  useEffect(() => {
    setCalendarMonthAnchor(activeDate);
  }, [activeDate]);

  // Dictionary of date-specific notes keyed by YYYY-MM-DD
  const [dateNotesMap, setDateNotesMap] = useState<
    Record<string, DateNoteRecord>
  >(() => {
    const nowKey = toDateKey(new Date());
    const fridayKey = getUpcomingFridayKey(new Date());
    const legacyScratchpad =
      localStorage.getItem('orah_daily_scratchpad') ||
      localStorage.getItem('orah_kavanot_text') ||
      '• Dedicate 20 minutes before Mincha to review today’s Halakhah Yomit.\n• Focus on Kavanah during Modim Anachnu Lach.\n• Prepare Dvar Torah insight from Chayenu for the family table.';

    try {
      const saved = localStorage.getItem(DATE_NOTES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch {
      // ignore
    }

    return {
      [nowKey]: {
        dateKey: nowKey,
        scratchpad: legacyScratchpad,
        scratchpadTopic: 'tefillah',
        items: [
          {
            id: 'kav-init-1',
            text: 'Recite Tehillim chapter for today after Shacharit',
            category: 'tefillah',
            completed: false,
          },
          {
            id: 'kav-init-2',
            text: 'Review daily Rambam & Chayenu portion before Maariv',
            category: 'personal',
            completed: false,
          },
          {
            id: 'kav-init-3',
            text: 'Prepare a short Chassidus insight on this week’s Parsha',
            category: 'ideas',
            completed: false,
          },
        ],
        updatedAt: new Date().toISOString(),
      },
      [fridayKey]: {
        dateKey: fridayKey,
        scratchpad:
          '• Erev Shabbat Kavanot: Give extra Tzedakah before candle lighting.\n• Share weekly Parsha gem at the Friday night Seudah.',
        scratchpadTopic: 'dvar_torah',
        items: [
          {
            id: 'kav-fri-1',
            text: 'Complete Shnayim Mikra & prepare Shabbat table Dvar Torah',
            category: 'dvar_torah',
            completed: false,
          },
        ],
        updatedAt: new Date().toISOString(),
      },
    };
  });

  // Month grid for the calendar date selector
  const gridData = useMemo(
    () => buildHebrewMonthGrid(calendarMonthAnchor, activeDate),
    [calendarMonthAnchor, activeDate]
  );

  const goToPrevHebrewMonth = () => {
    const prev = new Date(
      gridData.firstDayOfHebrewMonth.getTime() - 2 * 86400000
    );
    setCalendarMonthAnchor(prev);
  };

  const goToNextHebrewMonth = () => {
    const next = new Date(
      gridData.lastDayOfHebrewMonth.getTime() + 2 * 86400000
    );
    setCalendarMonthAnchor(next);
  };

  // New reminder / kavanah item form state
  const [newItemText, setNewItemText] = useState('');
  const [newItemCategory, setNewItemCategory] =
    useState<NoteTopicCategory>('tefillah');
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<
    'all' | NoteTopicCategory
  >('all');
  const [targetDateInput, setTargetDateInput] = useState<string>(activeDateKey);

  // Sync targetDateInput when dashboard selectedDate changes
  useEffect(() => {
    setTargetDateInput(activeDateKey);
  }, [activeDateKey]);

  // Listen for external updates (e.g. "Save to Kavanot" buttons in HaYomYom / Chayenu / DailyThought)
  useEffect(() => {
    const syncExternalKavanot = () => {
      try {
        const saved = localStorage.getItem(DATE_NOTES_STORAGE_KEY);
        if (saved) {
          setDateNotesMap(JSON.parse(saved));
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('storage', syncExternalKavanot);
    return () => window.removeEventListener('storage', syncExternalKavanot);
  }, []);

  // Persist dateNotesMap to localStorage and keep legacy scratchpad synced for today
  useEffect(() => {
    try {
      localStorage.setItem(DATE_NOTES_STORAGE_KEY, JSON.stringify(dateNotesMap));
      const todayRec = dateNotesMap[todayKey];
      if (todayRec) {
        localStorage.setItem('orah_daily_scratchpad', todayRec.scratchpad);
        localStorage.setItem('orah_kavanot_text', todayRec.scratchpad);
      }
    } catch {
      // ignore
    }
  }, [dateNotesMap, todayKey]);

  // Refuah Sheleimah list
  const [refuahList, setRefuahList] = useState<RefuahEntry[]>(() => {
    try {
      const saved = localStorage.getItem('orah_refuah_list');
      return saved ? JSON.parse(saved) : INITIAL_REFUAH;
    } catch {
      return INITIAL_REFUAH;
    }
  });
  const [nameEn, setNameEn] = useState('');
  const [nameHe, setNameHe] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('orah_refuah_list', JSON.stringify(refuahList));
    } catch {
      // ignore
    }
  }, [refuahList]);

  const currentRecord: DateNoteRecord = useMemo(() => {
    return (
      dateNotesMap[activeDateKey] || {
        dateKey: activeDateKey,
        scratchpad: '',
        items: [],
        updatedAt: new Date().toISOString(),
      }
    );
  }, [dateNotesMap, activeDateKey]);

  const currentDayNotesCount = useMemo(() => {
    let count = 0;
    if (currentRecord.scratchpad && currentRecord.scratchpad.trim().length > 0)
      count++;
    if (currentRecord.items && currentRecord.items.length > 0)
      count += currentRecord.items.length;
    return count;
  }, [currentRecord]);

  const handleDateChange = (nextDate: Date) => {
    if (onChangeDate) {
      onChangeDate(nextDate);
    } else {
      setInternalDate(nextDate);
    }
  };

  const shiftDateByDays = (deltaDays: number) => {
    const d = new Date(activeDate);
    d.setDate(d.getDate() + deltaDays);
    handleDateChange(d);
  };

  const updateCurrentScratchpad = (nextText: string) => {
    setDateNotesMap((prev) => ({
      ...prev,
      [activeDateKey]: {
        dateKey: activeDateKey,
        scratchpad: nextText,
        scratchpadTopic: prev[activeDateKey]?.scratchpadTopic || 'tefillah',
        items: prev[activeDateKey]?.items || [],
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const updateCurrentScratchpadTopic = (nextTopic: NoteTopicCategory) => {
    setDateNotesMap((prev) => ({
      ...prev,
      [activeDateKey]: {
        dateKey: activeDateKey,
        scratchpad: prev[activeDateKey]?.scratchpad || '',
        scratchpadTopic: nextTopic,
        items: prev[activeDateKey]?.items || [],
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const copyCurrentNoteToDate = (targetYmd: string) => {
    if (!currentRecord.scratchpad && currentRecord.items.length === 0) return;
    setDateNotesMap((prev) => {
      const existing = prev[targetYmd] || {
        dateKey: targetYmd,
        scratchpad: '',
        items: [],
        updatedAt: new Date().toISOString(),
      };
      const appendedScratchpad = existing.scratchpad
        ? `${existing.scratchpad}\n\n[Copied from ${activeDateKey}]:\n${currentRecord.scratchpad}`
        : currentRecord.scratchpad;
      const copiedItems = currentRecord.items.map((it) => ({
        ...it,
        id: `kav-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        completed: false,
      }));
      return {
        ...prev,
        [targetYmd]: {
          ...existing,
          scratchpad: appendedScratchpad,
          items: [...existing.items, ...copiedItems],
          updatedAt: new Date().toISOString(),
        },
      };
    });
    handleDateChange(parseDateKey(targetYmd));
  };

  const clearCurrentNote = () => {
    setDateNotesMap((prev) => {
      const copy = { ...prev };
      delete copy[activeDateKey];
      return copy;
    });
  };

  // Search filter state for filtering displayed notes & kavanot by keyword
  const [searchQuery, setSearchQuery] = useState<string>('');
  const normalizedQuery = useMemo(
    () => searchQuery.trim().toLowerCase(),
    [searchQuery]
  );

  // Voice-to-text (Web Speech API) state supporting English, Hebrew, French, Spanish, Russian, Portuguese, German/Yiddish
  const [isDictating, setIsDictating] = useState<boolean>(false);
  const [dictateTarget, setDictateTarget] = useState<'item' | 'scratchpad'>('item');
  const [voiceLang, setVoiceLang] = useState<VoiceDictationLocale>(() => {
    if (lang === 'fr') return 'fr-FR';
    if (lang === 'es') return 'es-ES';
    if (lang === 'ru') return 'ru-RU';
    return 'en-US';
  });
  const [autoSaveDictation, setAutoSaveDictation] = useState<boolean>(true);
  const [voiceStatusMsg, setVoiceStatusMsg] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Sync default voice recognition language when global app language changes
  useEffect(() => {
    if (lang === 'fr') setVoiceLang('fr-FR');
    else if (lang === 'es') setVoiceLang('es-ES');
    else if (lang === 'ru') setVoiceLang('ru-RU');
    else setVoiceLang('en-US');
  }, [lang]);

  const currentVoiceLangMeta = useMemo(
    () =>
      VOICE_LANGUAGE_OPTIONS.find((opt) => opt.code === voiceLang) ||
      VOICE_LANGUAGE_OPTIONS[0],
    [voiceLang]
  );

  const saveKavanahItemDirect = useCallback(
    (rawText: string, categoryOverride?: DateKavanahItem['category']) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      const saveKey = targetDateInput || activeDateKey;
      const newItem: DateKavanahItem = {
        id: `kav-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        text: cleaned,
        category: categoryOverride || newItemCategory,
        completed: false,
      };

      setDateNotesMap((prev) => {
        const existing = prev[saveKey] || {
          dateKey: saveKey,
          scratchpad: '',
          items: [],
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          [saveKey]: {
            ...existing,
            items: [...existing.items, newItem],
            updatedAt: new Date().toISOString(),
          },
        };
      });

      setNewItemText('');

      if (saveKey !== activeDateKey) {
        if (onChangeDate) {
          onChangeDate(parseDateKey(saveKey));
        } else {
          setInternalDate(parseDateKey(saveKey));
        }
      }
    },
    [targetDateInput, activeDateKey, newItemCategory, onChangeDate]
  );

  const stopVoiceDictation = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsDictating(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const startVoiceDictation = useCallback(
    (target: 'item' | 'scratchpad' = 'item') => {
      const SpeechRec =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (!SpeechRec) {
        setVoiceStatusMsg(
          'Web Speech API is not supported in this browser. Please type your kavanah or reminder directly.'
        );
        return;
      }

      if (isDictating) {
        stopVoiceDictation();
        setVoiceStatusMsg(null);
        return;
      }

      stopVoiceDictation();
      setDictateTarget(target);

      try {
        const recognition = new SpeechRec();
        recognition.lang = voiceLang;
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        const baseItemText = target === 'item' ? newItemText.trim() : '';
        const baseScratchpad =
          target === 'scratchpad' ? currentRecord.scratchpad : '';

        recognition.onstart = () => {
          setIsDictating(true);
          setVoiceStatusMsg(currentVoiceLangMeta.listeningPrompt);
        };

        recognition.onresult = (event: any) => {
          let interim = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const piece = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += piece;
            } else {
              interim += piece;
            }
          }

          const spoken = (finalTranscript || interim).trim();
          if (!spoken) return;

          if (target === 'item') {
            const combined = baseItemText ? `${baseItemText} ${spoken}` : spoken;
            setNewItemText(combined);

            if (finalTranscript.trim()) {
              // Strip optional trailing voice save commands across languages
              const cleanedFinal = combined
                .replace(
                  /\b(save note|save kavanah|save reminder|enregistrer|guardar|сохранить|שמור)\s*$/i,
                  ''
                )
                .trim();

              if (autoSaveDictation && cleanedFinal) {
                saveKavanahItemDirect(cleanedFinal);
                setVoiceStatusMsg(
                  `✓ [${currentVoiceLangMeta.badgeLabel}] "${cleanedFinal}"`
                );
              } else {
                setNewItemText(cleanedFinal || combined);
                setVoiceStatusMsg(
                  `Dictated (${currentVoiceLangMeta.badgeLabel}): "${
                    cleanedFinal || combined
                  }"`
                );
              }
            }
          } else {
            const separator =
              baseScratchpad && !baseScratchpad.endsWith('\n') ? '\n• ' : '• ';
            const nextScratch = baseScratchpad
              ? `${baseScratchpad}${separator}${spoken}`
              : `• ${spoken}`;
            updateCurrentScratchpad(nextScratch);
            if (finalTranscript.trim()) {
              setVoiceStatusMsg(
                `✓ Added dictated thought (${currentVoiceLangMeta.badgeLabel}) to scratchpad.`
              );
            }
          }
        };

        recognition.onerror = (event: any) => {
          setIsDictating(false);
          if (event?.error === 'not-allowed') {
            setVoiceStatusMsg(
              'Microphone permission was denied. Allow microphone access to dictate hands-free.'
            );
          } else if (event?.error === 'no-speech') {
            setVoiceStatusMsg('No speech detected. Click the mic to try again.');
          } else {
            setVoiceStatusMsg('Voice dictation paused. Click the mic to retry.');
          }
        };

        recognition.onend = () => {
          setIsDictating(false);
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setIsDictating(false);
        setVoiceStatusMsg('Unable to start Web Speech API in this context.');
      }
    },
    [
      isDictating,
      stopVoiceDictation,
      voiceLang,
      currentVoiceLangMeta,
      newItemText,
      currentRecord.scratchpad,
      autoSaveDictation,
      saveKavanahItemDirect,
    ]
  );

  const handleAddKavanahItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    saveKavanahItemDirect(newItemText);
    setVoiceStatusMsg(null);
  };

  const toggleKavanahItem = (itemId: string, dateKeyOverride?: string) => {
    const key = dateKeyOverride || activeDateKey;
    setDateNotesMap((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return {
        ...prev,
        [key]: {
          ...existing,
          items: existing.items.map((it) =>
            it.id === itemId ? { ...it, completed: !it.completed } : it
          ),
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const cycleKavanahItemCategory = (
    itemId: string,
    dateKeyOverride?: string
  ) => {
    const key = dateKeyOverride || activeDateKey;
    setDateNotesMap((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return {
        ...prev,
        [key]: {
          ...existing,
          items: existing.items.map((it) => {
            if (it.id !== itemId) return it;
            const currentCanonical = getTopicMeta(it.category).canonical;
            const idx = PRIMARY_NOTE_TOPICS.indexOf(currentCanonical);
            const nextCat =
              PRIMARY_NOTE_TOPICS[(idx + 1) % PRIMARY_NOTE_TOPICS.length];
            return { ...it, category: nextCat };
          }),
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const deleteKavanahItem = (itemId: string, dateKeyOverride?: string) => {
    const key = dateKeyOverride || activeDateKey;
    setDateNotesMap((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return {
        ...prev,
        [key]: {
          ...existing,
          items: existing.items.filter((it) => it.id !== itemId),
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  // All dates that have non-empty scratchpad or at least 1 reminder item, sorted chronologically
  const savedDateEntries = useMemo(() => {
    return (Object.values(dateNotesMap) as DateNoteRecord[])
      .filter(
        (rec) =>
          (rec.scratchpad && rec.scratchpad.trim().length > 0) ||
          (rec.items && rec.items.length > 0)
      )
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [dateNotesMap]);

  // Filtered reminders for the currently active date (by keyword AND by selected color-coded topic)
  const filteredCurrentItems = useMemo(() => {
    return currentRecord.items.filter((item) => {
      const meta = getTopicMeta(item.category);
      if (
        selectedTopicFilter !== 'all' &&
        meta.canonical !== selectedTopicFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.text.toLowerCase().includes(normalizedQuery) ||
        meta.label.toLowerCase().includes(normalizedQuery) ||
        meta.hebrew.includes(normalizedQuery)
      );
    });
  }, [currentRecord.items, normalizedQuery, selectedTopicFilter]);

  // Does current date's scratchpad match the search query and topic filter?
  const currentScratchpadMatches = useMemo(() => {
    const scratchTopic = getTopicMeta(
      currentRecord.scratchpadTopic || 'tefillah'
    ).canonical;
    if (
      selectedTopicFilter !== 'all' &&
      scratchTopic !== selectedTopicFilter
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    return currentRecord.scratchpad.toLowerCase().includes(normalizedQuery);
  }, [
    currentRecord.scratchpad,
    currentRecord.scratchpadTopic,
    normalizedQuery,
    selectedTopicFilter,
  ]);

  // Filtered saved date entries across all dates when searching by keyword
  const filteredSavedDateEntries = useMemo(() => {
    if (!normalizedQuery) return savedDateEntries;
    return savedDateEntries.filter((entry) => {
      const entryDate = parseDateKey(entry.dateKey);
      const heb = getHebrewDateStrings(entryDate);
      const gregLabel = entryDate
        .toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
        .toLowerCase();

      const matchesDate =
        entry.dateKey.includes(normalizedQuery) ||
        gregLabel.includes(normalizedQuery) ||
        heb.he.includes(normalizedQuery) ||
        heb.en.toLowerCase().includes(normalizedQuery);

      const matchesScratchpad =
        entry.scratchpad &&
        entry.scratchpad.toLowerCase().includes(normalizedQuery);

      const matchesItems =
        entry.items &&
        entry.items.some((it) => {
          const meta = CATEGORY_META[it.category] || CATEGORY_META.kavanah;
          return (
            it.text.toLowerCase().includes(normalizedQuery) ||
            meta.label.toLowerCase().includes(normalizedQuery) ||
            meta.hebrew.includes(normalizedQuery)
          );
        });

      return Boolean(matchesDate || matchesScratchpad || matchesItems);
    });
  }, [savedDateEntries, normalizedQuery]);

  // Cross-date item & scratchpad matches (from dates other than activeDateKey) to surface when searching on the Entry tab
  const otherDatesSearchMatches = useMemo(() => {
    if (!normalizedQuery) return [];
    return filteredSavedDateEntries.filter((e) => e.dateKey !== activeDateKey);
  }, [filteredSavedDateEntries, normalizedQuery, activeDateKey]);

  // Filtered Refuah list when searching by keyword
  const filteredRefuahList = useMemo(() => {
    if (!normalizedQuery) return refuahList;
    return refuahList.filter(
      (r) =>
        r.nameEn.toLowerCase().includes(normalizedQuery) ||
        r.nameHe.toLowerCase().includes(normalizedQuery) ||
        (r.note && r.note.toLowerCase().includes(normalizedQuery))
    );
  }, [refuahList, normalizedQuery]);

  // Total match count for search badge
  const totalSearchMatchesCount = useMemo(() => {
    if (!normalizedQuery) return 0;
    if (activeTab === 'refuah') return filteredRefuahList.length;
    if (activeTab === 'dates') return filteredSavedDateEntries.length;
    let count = filteredCurrentItems.length;
    if (
      currentRecord.scratchpad.trim() &&
      currentRecord.scratchpad.toLowerCase().includes(normalizedQuery)
    ) {
      count += 1;
    }
    count += otherDatesSearchMatches.length;
    return count;
  }, [
    normalizedQuery,
    activeTab,
    filteredRefuahList.length,
    filteredSavedDateEntries.length,
    filteredCurrentItems.length,
    currentRecord.scratchpad,
    otherDatesSearchMatches.length,
  ]);

  const futureSavedCount = useMemo(
    () => savedDateEntries.filter((e) => e.dateKey > todayKey).length,
    [savedDateEntries, todayKey]
  );

  const addRefuahName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameHe.trim()) return;
    setRefuahList((prev) => [
      ...prev,
      {
        id: `ref-${Date.now()}`,
        nameEn: nameEn.trim() || nameHe.trim(),
        nameHe: nameHe.trim() || nameEn.trim(),
        note: 'Refuah Sheleimah',
      },
    ]);
    setNameEn('');
    setNameHe('');
  };

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Header & Tab Switcher */}
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-stone-200/80 dark:border-stone-800">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              <span>{ui.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 dark:text-amber-400 font-medium">
                {hebrewDateStrings.he}
              </span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100 mt-0.5">
              {ui.title}
            </h2>
          </div>

          <div className="flex items-center p-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200/70 dark:border-stone-700 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'notes'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              {ui.tabEntry}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dates')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                activeTab === 'dates'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              <span>{ui.tabDates}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                {savedDateEntries.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('refuah')}
              className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'refuah'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              {ui.tabNames} ({refuahList.length})
            </button>
          </div>
        </div>

        {/* PROMINENT CALENDAR DATE SELECTOR AT THE TOP OF NOTES WIDGET */}
        <div className="mt-2.5 p-2 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-800 space-y-2">
          {/* Main Date Selector Bar */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => shiftDateByDays(-1)}
                title="Previous day"
                className="p-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Clickable Date Selector Trigger Button */}
              <button
                type="button"
                onClick={() => setIsCalendarOpen((v) => !v)}
                title="Open calendar date picker to view or associate notes with another date"
                className={`flex-1 min-w-0 inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors border text-left ${
                  isCalendarOpen
                    ? 'bg-amber-100/80 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 shadow-xs'
                    : 'bg-white dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:border-amber-500'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <CalendarDays className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                  <span className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {activeDate.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="text-amber-800 dark:text-amber-400 font-medium shrink-0">
                    · {hebrewDateStrings.he}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isToday ? (
                    <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      Today
                    </span>
                  ) : isFuture ? (
                    <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                      Future
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-stone-200/70 dark:bg-stone-800 text-stone-600 dark:text-stone-400">
                      Archive
                    </span>
                  )}
                  {currentDayNotesCount > 0 ? (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold">
                      ● {currentDayNotesCount}
                    </span>
                  ) : null}
                  {isCalendarOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-stone-500" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={() => shiftDateByDays(1)}
                title="Next day"
                className="p-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              {!isToday && (
                <button
                  type="button"
                  onClick={() => handleDateChange(new Date())}
                  className="px-2 py-1 text-[11px] font-medium rounded-lg bg-amber-700 text-white dark:bg-amber-500 dark:text-stone-950 hover:bg-amber-800 transition-colors shadow-xs"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsCalendarOpen((v) => !v)}
                className="px-2 py-1 text-[11px] font-medium rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:border-amber-500 transition-colors inline-flex items-center gap-1"
                title={isCalendarOpen ? 'Hide calendar grid' : 'Expand full month calendar selector'}
              >
                <Calendar className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>{isCalendarOpen ? 'Close Calendar' : 'Calendar Grid'}</span>
              </button>
            </div>
          </div>

          {/* EXPANDABLE FULL HEBREW & GREGORIAN MONTH CALENDAR GRID */}
          {isCalendarOpen && (
            <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 space-y-2.5 animate-fadeIn">
              {/* Month Header & Stepper */}
              <div className="flex items-center justify-between gap-2 px-1">
                <div>
                  <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 block">
                    {gridData.hebrewMonthNameEn} {gridData.hebrewYearEn} · חודש{' '}
                    <span className="text-amber-700 dark:text-amber-400 font-bold">
                      {gridData.hebrewMonthNameHe}
                    </span>
                  </span>
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono">
                    {gridData.gregorianRangeLabel}
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-white dark:bg-stone-800/90 border border-stone-200/80 dark:border-stone-700 rounded-lg p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={goToPrevHebrewMonth}
                    title="Previous Hebrew Month"
                    className="p-1 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white rounded transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const today = new Date();
                      setCalendarMonthAnchor(today);
                      handleDateChange(today);
                    }}
                    className="px-1.5 py-0.5 text-[10px] font-medium text-stone-700 dark:text-stone-200 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={goToNextHebrewMonth}
                    title="Next Hebrew Month"
                    className="p-1 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white rounded transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Weekday Columns */}
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-stone-400 dark:text-stone-500 font-medium">
                {['Su · א׳', 'Mo · ב׳', 'Tu · ג׳', 'We · ד׳', 'Th · ה׳', 'Fr · ו׳', 'Sh · ש׳'].map(
                  (d) => (
                    <div key={d} className="truncate">
                      {d}
                    </div>
                  )
                )}
              </div>

              {/* Day Cells Grid */}
              <div className="grid grid-cols-7 gap-1">
                {gridData.cells.map((cell) => {
                  const cellHasNotes = Boolean(
                    dateNotesMap[cell.ymd] &&
                      ((dateNotesMap[cell.ymd].scratchpad &&
                        dateNotesMap[cell.ymd].scratchpad.trim().length > 0) ||
                        (dateNotesMap[cell.ymd].items &&
                          dateNotesMap[cell.ymd].items.length > 0))
                  );
                  return (
                    <button
                      key={cell.ymd}
                      type="button"
                      onClick={() => {
                        handleDateChange(cell.date);
                      }}
                      title={`${cell.ymd} (${cell.hebrewDayGematria}) ${
                        cellHasNotes ? '• Has saved note or reminder' : ''
                      }`}
                      className={`p-1 rounded-lg flex flex-col items-center justify-center transition-all relative border min-h-[38px] ${
                        cell.isSelected
                          ? 'bg-amber-700 text-white border-amber-700 dark:bg-amber-500 dark:text-stone-950 dark:border-amber-500 font-semibold shadow-xs'
                          : cell.isToday
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                          : cell.isCurrentHebrewMonth
                          ? 'border-transparent hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200'
                          : 'border-transparent opacity-35 hover:opacity-75 text-stone-500'
                      }`}
                    >
                      <span className="text-[10px] leading-tight font-medium">
                        {cell.hebrewDayGematria}
                      </span>
                      <span className="text-[9px] font-mono tabular-nums opacity-75 leading-tight">
                        {cell.gregorianDayNum}
                      </span>
                      {cellHasNotes && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full absolute bottom-0.5 ${
                            cell.isSelected
                              ? 'bg-white dark:bg-stone-950'
                              : 'bg-amber-600 dark:bg-amber-400'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quick Jump Shortcuts & Direct Picker */}
              <div className="flex items-center justify-between gap-1.5 flex-wrap pt-1.5 border-t border-stone-200/60 dark:border-stone-800 text-[10px]">
                <div className="flex items-center gap-1 overflow-x-auto">
                  <span className="text-stone-400 dark:text-stone-500 shrink-0">
                    Quick Jump:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      d.setDate(d.getDate() + 1);
                      handleDateChange(d);
                    }}
                    className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-500 whitespace-nowrap"
                  >
                    Tomorrow
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDateChange(
                        parseDateKey(getUpcomingFridayKey(new Date()))
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-500 whitespace-nowrap"
                  >
                    Erev Shabbat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(activeDate);
                      d.setDate(d.getDate() + 7);
                      handleDateChange(d);
                    }}
                    className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-500 whitespace-nowrap font-mono"
                  >
                    +7 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(activeDate);
                      d.setDate(d.getDate() + 30);
                      handleDateChange(d);
                    }}
                    className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-500 whitespace-nowrap font-mono"
                  >
                    +30 Days
                  </button>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="date"
                    value={activeDateKey}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleDateChange(parseDateKey(e.target.value));
                      }
                    }}
                    aria-label="Direct date input"
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 focus:outline-none focus:border-amber-600"
                  />
                  <button
                    type="button"
                    onClick={() => setIsCalendarOpen(false)}
                    className="px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-300 text-[10px] font-medium"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* KEYWORD SEARCH INPUT FIELD TO FILTER DISPLAYED NOTES & KAVANOT */}
        <div className="mt-2 relative flex items-center">
          <Search className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500 absolute left-2.5 pointer-events-none" />
          <input
            id="notes-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={ui.searchPlaceholder}
            aria-label={ui.searchPlaceholder}
            className="w-full text-xs pl-8 pr-24 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800/80 border border-stone-200/80 dark:border-stone-700/80 text-stone-800 dark:text-stone-200 placeholder:text-stone-400 focus:outline-none focus:border-amber-600 transition-colors"
          />
          {searchQuery && (
            <div className="absolute right-1.5 flex items-center gap-1">
              <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-amber-100/90 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300">
                {totalSearchMatchesCount}{' '}
                {totalSearchMatchesCount === 1
                  ? ui.matchSingular
                  : ui.matchPlural}
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                title="Clear search filter"
                aria-label="Clear search filter"
                className="p-0.5 rounded text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: DATE-SPECIFIC NOTES & REMINDERS */}
        {activeTab === 'notes' && (
          <div className="mt-2.5 space-y-2.5">
            {/* Active Date Association Banner */}
            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <Bookmark className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5 flex-wrap">
                    <span>
                      {ui.notesFor}{' '}
                      {activeDate.toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <span className="text-amber-800 dark:text-amber-400 font-medium">
                      · {hebrewDateStrings.he}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                    Specifically associated with dashboard date{' '}
                    <span className="font-mono text-stone-700 dark:text-stone-300 font-semibold">
                      {activeDateKey}
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right">
                {currentRecord.scratchpad.trim() ||
                currentRecord.items.length > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/60">
                    <Check className="w-3 h-3" /> Auto-saved
                  </span>
                ) : (
                  <span className="text-[10px] text-stone-400 dark:text-stone-500">
                    Draft
                  </span>
                )}
              </div>
            </div>

            {/* Color-Coded Topic Filter Bar (Tefillah, Personal, Ideas, Dvar Torah, Chesed, Simcha) */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 pt-0.5">
              <button
                type="button"
                onClick={() => setSelectedTopicFilter('all')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors shrink-0 ${
                  selectedTopicFilter === 'all'
                    ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900 dark:border-stone-100'
                    : 'bg-stone-100 dark:bg-stone-800/80 text-stone-600 dark:text-stone-400 border-stone-200/80 dark:border-stone-700 hover:border-stone-400'
                }`}
              >
                All Topics ({currentRecord.items.length})
              </button>
              {PRIMARY_NOTE_TOPICS.map((topicKey) => {
                const meta = getTopicMeta(topicKey);
                const topicCount = currentRecord.items.filter(
                  (it) => getTopicMeta(it.category).canonical === topicKey
                ).length;
                const isSelected = selectedTopicFilter === topicKey;
                return (
                  <button
                    key={topicKey}
                    type="button"
                    onClick={() =>
                      setSelectedTopicFilter((prev) =>
                        prev === topicKey ? 'all' : topicKey
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors shrink-0 ${
                      isSelected ? meta.activeChipClass : meta.badgeClass
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isSelected ? 'bg-current' : meta.dotClass
                      }`}
                    />
                    <span>{meta.label}</span>
                    {topicCount > 0 && (
                      <span className="font-mono opacity-80">
                        ({topicCount})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Structured Color-Coded Notes / Kavanot for activeDate */}
            {currentRecord.items.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400 flex items-center justify-between">
                  <span>
                    {normalizedQuery || selectedTopicFilter !== 'all'
                      ? `Filtered notes for this date (${filteredCurrentItems.length}/${currentRecord.items.length})`
                      : `Color-coded notes for this date (${currentRecord.items.length})`}
                  </span>
                  <span className="text-[10px] font-mono text-stone-400">
                    {currentRecord.items.filter((i) => i.completed).length}/
                    {currentRecord.items.length} done
                  </span>
                </div>

                {filteredCurrentItems.length === 0 ? (
                  <div className="p-2 rounded-lg bg-stone-50/70 dark:bg-stone-800/30 border border-dashed border-stone-200 dark:border-stone-800 text-[11px] text-stone-500 dark:text-stone-400 text-center">
                    No notes on {activeDateKey} match the current filter.
                  </div>
                ) : (
                  filteredCurrentItems.map((item) => {
                    const meta = getTopicMeta(item.category);
                    return (
                      <div
                        key={item.id}
                        className={`p-2 rounded-lg border flex items-start justify-between gap-2 text-xs transition-colors ${meta.cardClass}`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleKavanahItem(item.id)}
                          className="flex items-start gap-2 text-left flex-1 min-w-0 group"
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                              item.completed
                                ? 'bg-stone-800 border-stone-800 text-white dark:bg-stone-200 dark:border-stone-200 dark:text-stone-950'
                                : 'bg-white/80 dark:bg-stone-900/80 border-stone-300 dark:border-stone-700 group-hover:border-amber-600'
                            }`}
                          >
                            {item.completed && (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <span
                              className={`block leading-snug ${
                                item.completed
                                  ? 'line-through text-stone-400 dark:text-stone-500'
                                  : 'text-stone-900 dark:text-stone-100 font-medium'
                              }`}
                            >
                              {item.text}
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => cycleKavanahItemCategory(item.id)}
                            title="Click to cycle note topic & color (Tefillah, Personal, Ideas, Dvar Torah, Chesed, Simcha)"
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded border transition-transform hover:scale-105 ${meta.badgeClass}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                            />
                            <span>{meta.label}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteKavanahItem(item.id)}
                            title="Delete note"
                            className="text-stone-400 hover:text-rose-600 transition-colors p-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Cross-Date Search Results when filtering by keyword */}
            {normalizedQuery && otherDatesSearchMatches.length > 0 && (
              <div className="p-2 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/50 space-y-1.5 max-h-36 overflow-y-auto">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center justify-between">
                  <span>
                    Matches Across Other Saved Dates ({otherDatesSearchMatches.length})
                  </span>
                  <span>Click to open date</span>
                </div>
                {otherDatesSearchMatches.map((entry) => {
                  const entryDate = parseDateKey(entry.dateKey);
                  const heb = getHebrewDateStrings(entryDate);
                  const matchingItems = entry.items.filter((it) => {
                    const meta = getTopicMeta(it.category);
                    return (
                      it.text.toLowerCase().includes(normalizedQuery) ||
                      meta.label.toLowerCase().includes(normalizedQuery) ||
                      meta.hebrew.includes(normalizedQuery)
                    );
                  });

                  return (
                    <button
                      key={entry.dateKey}
                      type="button"
                      onClick={() => handleDateChange(entryDate)}
                      className="w-full text-left p-2 rounded-lg bg-white dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-800 hover:border-amber-500 transition-colors text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-stone-900 dark:text-stone-100 text-[11px]">
                          {entry.dateKey} · {heb.he}
                        </span>
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                          Jump →
                        </span>
                      </div>
                      {matchingItems.map((m) => {
                        const mMeta = getTopicMeta(m.category);
                        return (
                          <div
                            key={m.id}
                            className="text-[11px] text-stone-700 dark:text-stone-300 mt-0.5 truncate flex items-center gap-1.5"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${mMeta.dotClass}`}
                            />
                            <span className="font-medium">[{mMeta.label}]</span>
                            <span className="truncate">{m.text}</span>
                          </div>
                        );
                      })}
                      {entry.scratchpad &&
                        entry.scratchpad
                          .toLowerCase()
                          .includes(normalizedQuery) && (
                          <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1">
                            {entry.scratchpad.replace(/\n/g, ' ')}
                          </div>
                        )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Date-Specific Freeform Kavanot & Scratchpad with Topic Color Tag */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1 flex-wrap text-[11px] text-stone-500 dark:text-stone-400">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <label htmlFor="notes-scratchpad-input" className="font-medium">
                    {ui.scratchpadLabel}
                  </label>
                  <select
                    value={
                      getTopicMeta(currentRecord.scratchpadTopic || 'tefillah')
                        .canonical
                    }
                    onChange={(e) =>
                      updateCurrentScratchpadTopic(
                        e.target.value as NoteTopicCategory
                      )
                    }
                    aria-label="Scratchpad topic color"
                    title="Color-code daily scratchpad note by topic"
                    className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border focus:outline-none ${
                      getTopicMeta(currentRecord.scratchpadTopic || 'tefillah')
                        .badgeClass
                    }`}
                  >
                    {PRIMARY_NOTE_TOPICS.map((tKey) => {
                      const tMeta = getTopicMeta(tKey);
                      return (
                        <option key={tKey} value={tKey}>
                          ● {tMeta.label} ({tMeta.hebrew})
                        </option>
                      );
                    })}
                  </select>
                  {normalizedQuery &&
                    currentRecord.scratchpad.trim().length > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-medium ${
                          currentScratchpadMatches
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-stone-200/70 dark:bg-stone-800 text-stone-500'
                        }`}
                      >
                        {currentScratchpadMatches
                          ? 'Matches search'
                          : 'No keyword match'}
                      </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startVoiceDictation('scratchpad')}
                    title="Dictate thought directly into scratchpad (Web Speech API)"
                    aria-label="Dictate thought into scratchpad"
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors border ${
                      isDictating && dictateTarget === 'scratchpad'
                        ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                        : 'bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-500'
                    }`}
                  >
                    {isDictating && dictateTarget === 'scratchpad' ? (
                      <>
                        <MicOff className="w-2.5 h-2.5" />
                        <span>{ui.stopDictation}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-2.5 h-2.5 text-amber-700 dark:text-amber-400" />
                        <span>
                          {ui.dictateNote} ({currentVoiceLangMeta.badgeLabel})
                        </span>
                      </>
                    )}
                  </button>
                  <span className="text-[10px] font-mono text-stone-400">
                    {currentRecord.scratchpad.length} chars
                  </span>
                </div>
              </div>
              <textarea
                id="notes-scratchpad-input"
                value={currentRecord.scratchpad}
                onChange={(e) => updateCurrentScratchpad(e.target.value)}
                rows={4}
                placeholder={`Write Kavanot, Divrei Torah notes, or personal reminders specifically for ${activeDate.toLocaleDateString(
                  'en-US',
                  { weekday: 'short', month: 'short', day: 'numeric' }
                )} (${hebrewDateStrings.he})...`}
                className={`w-full text-xs leading-relaxed p-2.5 rounded-lg border text-stone-800 dark:text-stone-200 focus:outline-none focus:border-amber-600 resize-none transition-opacity ${
                  getTopicMeta(currentRecord.scratchpadTopic || 'tefillah')
                    .cardClass
                } ${
                  (normalizedQuery || selectedTopicFilter !== 'all') &&
                  !currentScratchpadMatches &&
                  currentRecord.scratchpad.trim().length > 0
                    ? 'opacity-45'
                    : ''
                }`}
              />

              {/* Quick Note Utility Actions */}
              <div className="flex items-center justify-between text-[10px] text-stone-500 pt-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(activeDate);
                      d.setDate(d.getDate() + 1);
                      copyCurrentNoteToDate(toDateKey(d));
                    }}
                    disabled={
                      !currentRecord.scratchpad &&
                      currentRecord.items.length === 0
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 disabled:opacity-40 transition-colors"
                    title="Copy note to tomorrow's date entry"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy to Tomorrow</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const friKey = getUpcomingFridayKey(activeDate);
                      copyCurrentNoteToDate(friKey);
                    }}
                    disabled={
                      !currentRecord.scratchpad &&
                      currentRecord.items.length === 0
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 disabled:opacity-40 transition-colors"
                    title="Copy note to upcoming Shabbat's date entry"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy to Erev Shabbat</span>
                  </button>
                </div>
                {(currentRecord.scratchpad ||
                  currentRecord.items.length > 0) && (
                  <button
                    type="button"
                    onClick={clearCurrentNote}
                    className="text-stone-400 hover:text-rose-600 transition-colors"
                    title="Clear all notes for this date"
                  >
                    Clear date note
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SAVED & UPCOMING DATES INDEX */}
        {activeTab === 'dates' && (
          <div className="mt-2.5 space-y-2 max-h-56 overflow-y-auto pr-0.5">
            {savedDateEntries.length === 0 ? (
              <div className="p-4 text-center text-xs text-stone-500 dark:text-stone-400">
                No date-specific notes saved yet. Select any date from the
                calendar selector above to add an entry!
              </div>
            ) : filteredSavedDateEntries.length === 0 ? (
              <div className="p-4 text-center text-xs text-stone-500 dark:text-stone-400">
                No saved notes or reminders match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredSavedDateEntries.map((entry) => {
                const entryDate = parseDateKey(entry.dateKey);
                const heb = getHebrewDateStrings(entryDate);
                const isSelected = entry.dateKey === activeDateKey;
                const isEntryFuture = entry.dateKey > todayKey;
                const isEntryToday = entry.dateKey === todayKey;

                const matchingEntryItems = normalizedQuery
                  ? entry.items.filter((it) => {
                      const meta =
                        CATEGORY_META[it.category] || CATEGORY_META.kavanah;
                      return (
                        it.text.toLowerCase().includes(normalizedQuery) ||
                        meta.label.toLowerCase().includes(normalizedQuery) ||
                        meta.hebrew.includes(normalizedQuery)
                      );
                    })
                  : entry.items;

                const displayItems =
                  matchingEntryItems.length > 0
                    ? matchingEntryItems
                    : entry.items;

                return (
                  <button
                    key={entry.dateKey}
                    type="button"
                    onClick={() => {
                      handleDateChange(entryDate);
                      setActiveTab('notes');
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700'
                        : 'bg-white dark:bg-stone-900/60 border-stone-200/80 dark:border-stone-800 hover:border-amber-500/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 font-mono">
                          {entryDate.toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="text-[11px] text-amber-800 dark:text-amber-400 font-medium">
                          · {heb.he}
                        </span>
                        {isEntryToday && (
                          <span className="px-1.5 py-0.2 text-[10px] font-semibold rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                            Today
                          </span>
                        )}
                        {isEntryFuture && (
                          <span className="px-1.5 py-0.2 text-[10px] font-semibold rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300">
                            Upcoming
                          </span>
                        )}
                      </div>
                      {displayItems.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          <div className="flex items-center gap-1 flex-wrap">
                            {displayItems.slice(0, 3).map((dItem) => {
                              const dMeta = getTopicMeta(dItem.category);
                              return (
                                <span
                                  key={dItem.id}
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-semibold border ${dMeta.badgeClass}`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${dMeta.dotClass}`}
                                  />
                                  <span>{dMeta.label}</span>
                                </span>
                              );
                            })}
                          </div>
                          <div className="text-[11px] text-stone-600 dark:text-stone-300 truncate">
                            • {displayItems[0].text}
                            {displayItems.length > 1
                              ? ` (+${displayItems.length - 1} more)`
                              : ''}
                          </div>
                        </div>
                      )}
                      {entry.scratchpad.trim() && (
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1 flex items-center gap-1">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              getTopicMeta(entry.scratchpadTopic || 'tefillah')
                                .dotClass
                            }`}
                          />
                          <span className="truncate">
                            {entry.scratchpad.replace(/\n/g, ' ')}
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
                      Open →
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: REFUAH SHELEIMAH TEFILLAH LIST */}
        {activeTab === 'refuah' && (
          <div className="mt-2 divide-y divide-stone-200/60 dark:divide-stone-800/80 max-h-56 overflow-y-auto">
            {filteredRefuahList.length === 0 ? (
              <div className="p-4 text-center text-xs text-stone-500 dark:text-stone-400">
                No prayer names match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredRefuahList.map((r) => (
                <div
                  key={r.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-stone-900 dark:text-stone-100">
                      {r.nameEn} · <span className="font-normal">{r.nameHe}</span>
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      {r.note}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setRefuahList((prev) =>
                        prev.filter((item) => item.id !== r.id)
                      )
                    }
                    className="text-stone-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer Action Bar */}
      {activeTab === 'refuah' ? (
        <form
          onSubmit={addRefuahName}
          className="mt-3 pt-3 border-t border-stone-200/80 dark:border-stone-800 flex items-center gap-1.5"
        >
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Name (e.g. David ben Sarah)"
            className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
          />
          <input
            type="text"
            value={nameHe}
            onChange={(e) => setNameHe(e.target.value)}
            placeholder="שם בעברית"
            dir="rtl"
            className="w-28 text-xs px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
          />
          <button
            type="submit"
            className="px-2.5 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg whitespace-nowrap shrink-0"
          >
            Add
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleAddKavanahItem}
          className="mt-3 pt-2.5 border-t border-stone-200/80 dark:border-stone-800 space-y-1.5"
        >
          {/* Voice-to-Text Status Banner when active or after dictation */}
          {(isDictating || voiceStatusMsg) && (
            <div
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                isDictating
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                  : 'bg-stone-50 dark:bg-stone-800/70 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isDictating ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'
                  }`}
                />
                <span className="truncate">{voiceStatusMsg}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <select
                  value={voiceLang}
                  onChange={(e) =>
                    setVoiceLang(e.target.value as VoiceDictationLocale)
                  }
                  aria-label={ui.voiceLangTitle}
                  title={ui.voiceLangTitle}
                  className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 focus:outline-none focus:border-amber-600"
                >
                  {VOICE_LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.shortLabel}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    stopVoiceDictation();
                    setVoiceStatusMsg(null);
                  }}
                  aria-label="Dismiss voice message"
                  className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Color-Coded Topic Swatch Selector for New Note */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <span className="text-[10px] font-medium text-stone-400 dark:text-stone-500 shrink-0 mr-0.5">
              Topic Color:
            </span>
            {PRIMARY_NOTE_TOPICS.map((topicKey) => {
              const meta = getTopicMeta(topicKey);
              const isSelected =
                getTopicMeta(newItemCategory).canonical === topicKey;
              return (
                <button
                  key={topicKey}
                  type="button"
                  onClick={() => setNewItemCategory(topicKey)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-all shrink-0 ${
                    isSelected
                      ? `${meta.activeChipClass} shadow-xs scale-[1.02]`
                      : `${meta.badgeClass} opacity-80 hover:opacity-100`
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-current' : meta.dotClass
                    }`}
                  />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={getTopicMeta(newItemCategory).canonical}
              onChange={(e) =>
                setNewItemCategory(e.target.value as NoteTopicCategory)
              }
              aria-label="Entry topic category"
              className={`text-[11px] font-semibold px-2 py-1.5 rounded-lg border ${
                getTopicMeta(newItemCategory).badgeClass
              }`}
            >
              <option value="tefillah">● Tefillah · תפילה</option>
              <option value="personal">● Personal · אישי</option>
              <option value="ideas">● Ideas · רעיונות</option>
              <option value="dvar_torah">● Dvar Torah · דבר תורה</option>
              <option value="chesed">● Chesed · חסד</option>
              <option value="simcha">● Simcha / Yahrtzeit</option>
            </select>

            {/* Input Field with Integrated Voice-to-Text Microphone Button */}
            <div className="relative flex-1 min-w-0 flex items-center">
              <input
                type="text"
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                placeholder={
                  isDictating && dictateTarget === 'item'
                    ? currentVoiceLangMeta.placeholderPrompt
                    : `${ui.inputPlaceholderPrefix} ${activeDate.toLocaleDateString(
                        'en-US',
                        { month: 'short', day: 'numeric' }
                      )}...`
                }
                className={`w-full text-xs pl-2.5 pr-8 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none transition-colors ${
                  isDictating && dictateTarget === 'item'
                    ? 'border-amber-500 ring-1 ring-amber-500/30 bg-amber-50/30 dark:bg-amber-950/20'
                    : 'border-stone-200 dark:border-stone-700 focus:border-amber-600'
                }`}
              />
              <button
                type="button"
                onClick={() => startVoiceDictation('item')}
                title={
                  isDictating && dictateTarget === 'item'
                    ? 'Stop voice dictation'
                    : `Dictate kavanah or thought with voice-to-text (${currentVoiceLangMeta.shortLabel})`
                }
                aria-label={
                  isDictating && dictateTarget === 'item'
                    ? 'Stop voice dictation'
                    : 'Voice-to-text dictation'
                }
                className={`absolute right-1.5 p-1 rounded-md transition-colors ${
                  isDictating && dictateTarget === 'item'
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'text-stone-500 dark:text-stone-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-stone-200/60 dark:hover:bg-stone-700/60'
                }`}
              >
                {isDictating && dictateTarget === 'item' ? (
                  <MicOff className="w-3.5 h-3.5" />
                ) : (
                  <Mic className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <button
              type="submit"
              className="px-2.5 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>{ui.saveBtn}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-stone-500 dark:text-stone-400">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span>{ui.targetDate}</span>
              <input
                type="date"
                value={targetDateInput}
                onChange={(e) => setTargetDateInput(e.target.value)}
                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300"
              />
              {targetDateInput !== activeDateKey && (
                <span className="text-[10px] text-amber-700 dark:text-amber-400">
                  (will save to {targetDateInput})
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Always-Accessible Multi-Language Voice Dictation Selector (English & Other Languages) */}
              <select
                value={voiceLang}
                onChange={(e) =>
                  setVoiceLang(e.target.value as VoiceDictationLocale)
                }
                aria-label={ui.voiceLangTitle}
                title={ui.voiceLangTitle}
                className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 focus:outline-none focus:border-amber-600"
              >
                {VOICE_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    🎤 {opt.shortLabel}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setAutoSaveDictation((v) => !v)}
                title="When active, voice-to-text automatically saves dictated kavanot hands-free as soon as you finish speaking"
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium border transition-colors inline-flex items-center gap-1 ${
                  autoSaveDictation
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300/80 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                    : 'bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400'
                }`}
              >
                <Mic className="w-2.5 h-2.5" />
                <span>
                  {ui.handsFreeSave} {autoSaveDictation ? 'ON' : 'OFF'}
                </span>
              </button>

              {futureSavedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('dates')}
                  className="text-amber-700 dark:text-amber-400 hover:underline font-medium"
                >
                  {futureSavedCount} upcoming date
                  {futureSavedCount > 1 ? 's' : ''} scheduled
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

// 4. WORLD HALACHIC CLOCKS WIDGET
export const WorldClocksWidget: React.FC<{ onSelectCity: (locId: string) => void }> = ({
  onSelectCity,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  const worldCities = useMemo(() => {
    const ids = ['jerusalem', 'brooklyn-ch', 'bnei-brak', 'london'];
    return ids
      .map((id) => PRESET_LOCATIONS.find((l) => l.id === id)!)
      .filter(Boolean)
      .map((loc) => {
        const z = buildZmanimFromAstronomy(now, loc, 'GRA');
        const shkiah = z.items.find((i) => i.id === 'sunset')?.formattedTime || '';
        const netz = z.items.find((i) => i.id === 'sunrise')?.formattedTime || '';
        return {
          loc,
          localTime: formatTimeInTz(now, loc.tzid),
          netz,
          shkiah,
        };
      });
  }, [now]);

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-200/80 dark:border-stone-800">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              <span>Global Kehillot</span>
              <span aria-hidden="true">·</span>
              <span>Click any city to switch active horizon</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100 mt-0.5">
              World Halachic Clocks · שעון עולמי
            </h2>
          </div>
          <Globe className="w-4 h-4 text-stone-400 shrink-0 mt-1" />
        </div>

        <div className="divide-y divide-stone-200/60 dark:divide-stone-800/80 mt-2">
          {worldCities.map(({ loc, localTime, netz, shkiah }) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => onSelectCity(loc.id)}
              className="w-full py-2.5 px-2 rounded-lg hover:bg-stone-100/70 dark:hover:bg-stone-800/50 transition-colors flex items-center justify-between text-left"
            >
              <div>
                <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                  {loc.name} ·{' '}
                  <span className="font-normal text-stone-500 dark:text-stone-400">
                    {loc.hebrewName}
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-stone-500 dark:text-stone-400 mt-0.5">
                  Netz {netz} · Shkiah {shkiah}
                </div>
              </div>
              <div className="text-sm font-mono tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                {localTime}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-stone-200/80 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400">
        Synchronized with astronomical horizon calculations
      </div>
    </div>
  );
};

// 5. CUSTOM USER-CREATED WIDGET
export const CustomUserWidget: React.FC<{
  widget: WidgetInstance;
  onUpdateWidget: (updated: WidgetInstance) => void;
}> = ({ widget, onUpdateWidget }) => {
  const payload = widget.customData || {
    subType: 'checklist',
    items: [
      { id: 'c1', text: 'Morning Modeh Ani & Netilat Yadayim', done: true },
      { id: 'c2', text: 'Recite Asher Yatzar with Kavanah', done: false },
    ],
  };

  const [newItemText, setNewItemText] = useState('');

  const toggleCheck = (itemId: string) => {
    const nextItems = (payload.items || []).map((it) =>
      it.id === itemId ? { ...it, done: !it.done } : it
    );
    onUpdateWidget({
      ...widget,
      customData: { ...payload, items: nextItems },
    });
  };

  const addCustomCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    const nextItems = [
      ...(payload.items || []),
      { id: `item-${Date.now()}`, text: newItemText.trim(), done: false },
    ];
    onUpdateWidget({
      ...widget,
      customData: { ...payload, items: nextItems },
    });
    setNewItemText('');
  };

  // Calculate days left if countdown
  const daysRemaining = useMemo(() => {
    if (payload.subType !== 'countdown' || !payload.targetDate) return 0;
    const target = new Date(payload.targetDate + 'T00:00:00');
    const diff = target.getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / 86400000));
  }, [payload]);

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="pb-3 border-b border-stone-200/80 dark:border-stone-800">
          <div className="text-xs text-stone-500 dark:text-stone-400">
            Custom Personal Widget · {widget.subtitle || 'User Created'}
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100 mt-0.5">
            {widget.title}
          </h2>
        </div>

        {payload.subType === 'countdown' ? (
          <div className="py-6 text-center">
            <div className="text-4xl font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
              {daysRemaining}
            </div>
            <div className="text-xs font-medium text-stone-600 dark:text-stone-300 mt-1">
              Days Remaining until {widget.title}
            </div>
            {payload.targetDate && (
              <div className="text-[11px] font-mono tabular-nums text-stone-400 mt-1">
                Target Date: {payload.targetDate}
              </div>
            )}
          </div>
        ) : payload.subType === 'links' ? (
          <div className="divide-y divide-stone-200/60 dark:divide-stone-800/80 mt-2">
            {(payload.links || []).map((lnk) => (
              <a
                key={lnk.id}
                href={lnk.url}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 flex items-center justify-between text-xs font-medium text-stone-800 dark:text-stone-200 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
              >
                <span>{lnk.label}</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
              </a>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-stone-200/60 dark:divide-stone-800/80 mt-2">
            {(payload.items || []).map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => toggleCheck(it.id)}
                className="w-full py-2 flex items-center gap-2.5 text-left text-xs"
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                    it.done
                      ? 'bg-amber-700 border-amber-700 text-white dark:bg-amber-500 dark:border-amber-500 dark:text-stone-950'
                      : 'border-stone-300 dark:border-stone-700'
                  }`}
                >
                  {it.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
                <span
                  className={
                    it.done
                      ? 'line-through text-stone-400 dark:text-stone-500'
                      : 'text-stone-800 dark:text-stone-200 font-medium'
                  }
                >
                  {it.text}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {payload.subType === 'checklist' && (
        <form
          onSubmit={addCustomCheck}
          className="mt-3 pt-3 border-t border-stone-200/80 dark:border-stone-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add item..."
            className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
          />
          <button
            type="submit"
            className="px-2.5 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg whitespace-nowrap shrink-0"
          >
            Add
          </button>
        </form>
      )}
    </div>
  );
};
