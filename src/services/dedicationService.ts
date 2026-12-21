export type DedicationKind = 'memory' | 'honor' | 'refuah' | 'dedication';

export interface DedicationEntry {
  id: string;
  kind: DedicationKind;
  nameEn: string;
  nameHe: string;
  subtitle?: string; // e.g., Yahrzeit date "14 Kislev" or occasion "Bar Mitzvah"
  sponsor?: string; // e.g., "Dedicated by the Cohen Family"
  active: boolean;
  createdAt: number;
}

export interface DedicationSettings {
  enabled: boolean;
  showOnDashboardBanner: boolean;
  showOnClockDisplays: boolean;
  entries: DedicationEntry[];
}

export const DEDICATION_STORAGE_KEY = 'orah_dedications_v1';
export const DEDICATION_UPDATED_EVENT = 'orah-dedications-updated';

export const DEDICATION_META: Record<
  DedicationKind,
  {
    prefixEn: string;
    prefixHe: string;
    shortLabel: string;
    closingHe?: string;
    placeholderNameEn: string;
    placeholderNameHe: string;
    placeholderSubtitle: string;
  }
> = {
  memory: {
    prefixEn: 'In Loving Memory of',
    prefixHe: 'לעילוי נשמת',
    shortLabel: 'In Memory',
    closingHe: 'ת.נ.צ.ב.ה.',
    placeholderNameEn: 'e.g., Avraham ben Yitzchak',
    placeholderNameHe: 'לדוגמה: אברהם בן יצחק ע״ה',
    placeholderSubtitle: 'Optional Yahrzeit date or note (e.g., 14 Kislev)',
  },
  honor: {
    prefixEn: 'In Honor of',
    prefixHe: 'לכבוד · לזכות',
    shortLabel: 'In Honor',
    placeholderNameEn: 'e.g., The Bar Mitzvah of Daniel',
    placeholderNameHe: 'לדוגמה: שמחת בר המצווה',
    placeholderSubtitle: 'Optional occasion or blessing (e.g., Mazal Tov!)',
  },
  refuah: {
    prefixEn: 'For a Refuah Sheleimah for',
    prefixHe: 'לרפואה שלמה',
    shortLabel: 'Refuah Sheleimah',
    closingHe: 'בתוך שאר חולי ישראל',
    placeholderNameEn: 'e.g., Sarah bat Rivkah',
    placeholderNameHe: 'לדוגמה: שרה בת רבקה',
    placeholderSubtitle: 'Optional note (e.g., Complete & speedy recovery)',
  },
  dedication: {
    prefixEn: 'Dedicated by',
    prefixHe: 'נתרם ע״י · הקדשה',
    shortLabel: 'Dedication',
    placeholderNameEn: 'e.g., The Goldstein Family',
    placeholderNameHe: 'לדוגמה: משפחת גולדשטיין',
    placeholderSubtitle: 'Optional dedication note (e.g., Today’s Torah & Zmanim)',
  },
};

const DEFAULT_SETTINGS: DedicationSettings = {
  enabled: true,
  showOnDashboardBanner: true,
  showOnClockDisplays: true,
  entries: [],
};

export function loadDedicationSettings(): DedicationSettings {
  try {
    const raw = localStorage.getItem(DEDICATION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DedicationSettings>;
      return {
        enabled:
          typeof parsed.enabled === 'boolean'
            ? parsed.enabled
            : DEFAULT_SETTINGS.enabled,
        showOnDashboardBanner:
          typeof parsed.showOnDashboardBanner === 'boolean'
            ? parsed.showOnDashboardBanner
            : DEFAULT_SETTINGS.showOnDashboardBanner,
        showOnClockDisplays:
          typeof parsed.showOnClockDisplays === 'boolean'
            ? parsed.showOnClockDisplays
            : DEFAULT_SETTINGS.showOnClockDisplays,
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SETTINGS;
}

export function saveDedicationSettings(settings: DedicationSettings): void {
  try {
    localStorage.setItem(DEDICATION_STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(
      new CustomEvent(DEDICATION_UPDATED_EVENT, { detail: settings })
    );
  } catch {
    // ignore storage errors
  }
}
