import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Bell,
  BellRing,
  BellOff,
  Volume2,
  VolumeX,
  X,
  Clock,
  Check,
  Sparkles,
  Play,
  Plus,
  Trash2,
  Repeat,
  Radio,
  AlarmClock,
  ShieldAlert,
} from 'lucide-react';
import { ZmanimData, ZmanItem } from '../types/dashboard';
import { AppLanguage } from './LanguageControl';

export type AlarmDeliveryMode =
  | 'chime_and_push'
  | 'silent_recurring'
  | 'browser_push';

export type DaveningCategory =
  | 'shacharit'
  | 'mincha'
  | 'maariv'
  | 'shema'
  | 'custom';

export interface CustomDaveningReminder {
  id: string;
  label: string;
  category: DaveningCategory;
  scheduleType: 'zman_offset' | 'fixed_time';
  /** ID of the ZmanItem when scheduleType === 'zman_offset' */
  zmanId?: string;
  /** Minutes relative to Zman: negative = before (e.g. -15 = 15m before), 0 = at Zman, positive = after */
  offsetMinutes?: number;
  /** 24-hour "HH:MM" string when scheduleType === 'fixed_time' */
  fixedTime?: string;
  /** Delivery mode: Recurring Silent Alarm, Browser Push, or Chime + Push */
  mode: AlarmDeliveryMode;
  /** For recurring silent alarms, how often (in minutes) the silent visual/push pulse repeats until acknowledged */
  repeatPulseMinutes: number;
  /** Days of week active: 0=Sun .. 6=Sat */
  recurrenceDays: number[];
  enabled: boolean;
}

export interface ProximityAlertSettings {
  enabled: boolean;
  soundEnabled: boolean;
  browserPushEnabled: boolean;
  silentAlarmMode: boolean;
  recurringSilentIntervalMin: number; // e.g., 2, 5, 10 minutes
  leadMinutes: number; // default 15 minutes
  watchedIds: string[];
  perZmanMode: Record<string, AlarmDeliveryMode>;
  customReminders: CustomDaveningReminder[];
}

const DEFAULT_WATCHED_IDS = [
  'sunrise',
  'shema_gra',
  'shema_mga',
  'tefillah',
  'mincha_ketanah',
  'plag',
  'sunset',
  'tzeit',
];

const DEFAULT_CUSTOM_REMINDERS: CustomDaveningReminder[] = [
  {
    id: 'daven-shacharit-shema',
    label: 'Morning Kriyat Shema & Shacharit',
    category: 'shacharit',
    scheduleType: 'zman_offset',
    zmanId: 'shema_gra',
    offsetMinutes: -20,
    mode: 'chime_and_push',
    repeatPulseMinutes: 5,
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
  },
  {
    id: 'daven-mincha-shkiah',
    label: 'Mincha Before Shkiah (Silent Pulse)',
    category: 'mincha',
    scheduleType: 'zman_offset',
    zmanId: 'sunset',
    offsetMinutes: -25,
    mode: 'silent_recurring',
    repeatPulseMinutes: 3,
    recurrenceDays: [0, 1, 2, 3, 4, 5],
    enabled: true,
  },
  {
    id: 'daven-maariv-tzeit',
    label: 'Maariv & Nightfall Shema',
    category: 'maariv',
    scheduleType: 'zman_offset',
    zmanId: 'tzeit',
    offsetMinutes: 0,
    mode: 'browser_push',
    repeatPulseMinutes: 5,
    recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
    enabled: true,
  },
];

export const STORAGE_KEY = 'orah_zmanim_proximity_alerts_v1';
export const LEGACY_STORAGE_KEY = 'orah_proximity_alerts_v1';
export const PROXIMITY_ALERTS_UPDATED_EVENT = 'orah:proximity-alerts-updated';

export function loadProximityAlertSettings(): ProximityAlertSettings {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
        soundEnabled:
          typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
        browserPushEnabled:
          typeof parsed.browserPushEnabled === 'boolean'
            ? parsed.browserPushEnabled
            : false,
        silentAlarmMode:
          typeof parsed.silentAlarmMode === 'boolean'
            ? parsed.silentAlarmMode
            : false,
        recurringSilentIntervalMin:
          typeof parsed.recurringSilentIntervalMin === 'number'
            ? parsed.recurringSilentIntervalMin
            : 3,
        leadMinutes:
          typeof parsed.leadMinutes === 'number' ? parsed.leadMinutes : 15,
        watchedIds: Array.isArray(parsed.watchedIds)
          ? parsed.watchedIds
          : DEFAULT_WATCHED_IDS,
        perZmanMode:
          parsed.perZmanMode && typeof parsed.perZmanMode === 'object'
            ? parsed.perZmanMode
            : {},
        customReminders: Array.isArray(parsed.customReminders)
          ? parsed.customReminders
          : DEFAULT_CUSTOM_REMINDERS,
      };
    }
  } catch {
    // ignore
  }
  return {
    enabled: true,
    soundEnabled: true,
    browserPushEnabled: false,
    silentAlarmMode: false,
    recurringSilentIntervalMin: 3,
    leadMinutes: 15,
    watchedIds: DEFAULT_WATCHED_IDS,
    perZmanMode: {},
    customReminders: DEFAULT_CUSTOM_REMINDERS,
  };
}

export function saveProximityAlertSettings(
  next: ProximityAlertSettings,
  notifyListeners = true
): void {
  try {
    const serialized = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, serialized);
    localStorage.setItem(LEGACY_STORAGE_KEY, serialized);
    if (notifyListeners && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PROXIMITY_ALERTS_UPDATED_EVENT));
    }
  } catch {
    // ignore
  }
}

/**
 * Synthesizes a warm, subtle two-note sanctuary chime using the Web Audio API.
 * Uses pure sine + soft triangle overtones at 528 Hz (C5) -> 660 Hz (E5) with gentle exponential decay.
 */
export function playSubtleSanctuaryChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (
      freq: number,
      startOffset: number,
      duration: number,
      peakGain: number
    ) => {
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(freq * 1.5, now + startOffset);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.12, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.04);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + startOffset + duration
      );

      osc.connect(gain);
      subOsc.connect(subGain);
      subGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + startOffset);
      subOsc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.05);
      subOsc.stop(now + startOffset + duration + 0.05);
    };

    // Gentle ascending fifth/third interval chime
    playNote(528, 0, 1.4, 0.14);
    playNote(660, 0.28, 1.8, 0.12);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2400);
  } catch {
    // AudioContext blocked or unsupported
  }
}

/**
 * Triggers a non-auditory tactile pulse on supported mobile/tablet browsers
 * for Recurring Silent Alarms.
 */
export function triggerSilentTactilePulse(): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([120, 70, 120]);
    }
  } catch {
    // ignore
  }
}

/**
 * Dispatches a Browser Push / Desktop Notification via ServiceWorker registration
 * (if available) or the standard Web Notification API.
 */
export async function sendBrowserZmanNotification(options: {
  title: string;
  body: string;
  tag: string;
  silent?: boolean;
}): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }
    if (Notification.permission !== 'granted') {
      return false;
    }

    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && 'showNotification' in reg) {
          await reg.showNotification(options.title, {
            body: options.body,
            tag: options.tag,
            silent: Boolean(options.silent),
            icon: '/icon-192.svg',
            badge: '/icon-192.svg',
          });
          return true;
        }
      } catch {
        // Fallback to standard Notification constructor
      }
    }

    new Notification(options.title, {
      body: options.body,
      tag: options.tag,
      silent: Boolean(options.silent),
    });
    return true;
  } catch {
    return false;
  }
}

const ALERT_LABELS: Record<
  AppLanguage,
  {
    buttonLabel: string;
    activeAlertBadge: string;
    popoverTitle: string;
    popoverSubtitle: string;
    tabThresholds: string;
    tabDavening: string;
    enableAlerts: string;
    browserPushLabel: string;
    silentAlarmLabel: string;
    subtleChime: string;
    leadTimeLabel: string;
    minutesBefore: string;
    watchedThresholds: string;
    testAlertBtn: string;
    approachingBadge: string;
    silentAlarmBadge: string;
    daveningReminderBadge: string;
    inMinutes: string;
    dismiss: string;
    snooze5m: string;
    nextWatchedLabel: string;
    simulatedPreviewTag: string;
    customScheduleTitle: string;
    addReminderBtn: string;
  }
> = {
  en: {
    buttonLabel: 'Zman Alerts',
    activeAlertBadge: 'Approaching',
    popoverTitle: 'Zmanim Proximity, Push & Silent Alarms · התראת זמנים',
    popoverSubtitle:
      'Browser push notifications, recurring silent alarms & custom davening schedules',
    tabThresholds: 'Zmanim & Push',
    tabDavening: 'Davening Schedule',
    enableAlerts: 'Proximity Alert System',
    browserPushLabel: 'Browser Push Notifications',
    silentAlarmLabel: 'Recurring Silent Alarm Mode',
    subtleChime: 'Subtle Acoustic Chime',
    leadTimeLabel: 'Alert Lead Time',
    minutesBefore: 'min before',
    watchedThresholds: 'Monitored Zmanim (Click mode icon to cycle Chime / Silent / Push)',
    testAlertBtn: 'Test Notification & Silent/Audio Alarm',
    approachingBadge: 'Halachic Threshold Approaching',
    silentAlarmBadge: 'Recurring Silent Alarm · התראה שקטה',
    daveningReminderBadge: 'Scheduled Davening Reminder',
    inMinutes: 'remaining',
    dismiss: 'Acknowledge',
    snooze5m: 'Snooze 5m',
    nextWatchedLabel: 'Next monitored threshold',
    simulatedPreviewTag: 'Preview Mode',
    customScheduleTitle: 'Custom Davening Reminders (Shacharit, Mincha, Maariv)',
    addReminderBtn: 'Add Davening Reminder',
  },
  fr: {
    buttonLabel: 'Alertes Zmanim',
    activeAlertBadge: 'Proche',
    popoverTitle: 'Alertes Zmanim, Push & Alarmes Silencieuses · התראת זמנים',
    popoverSubtitle:
      'Notifications push du navigateur, alarmes silencieuses récurrentes et rappels de Téfila',
    tabThresholds: 'Zmanim & Push',
    tabDavening: 'Rappels Téfila',
    enableAlerts: 'Alertes de proximité',
    browserPushLabel: 'Notifications Push Navigateur',
    silentAlarmLabel: 'Alarme silencieuse récurrente',
    subtleChime: 'Carillon acoustique subtil',
    leadTimeLabel: 'Délai d’alerte',
    minutesBefore: 'min avant',
    watchedThresholds: 'Zmanim surveillés (Cliquez pour changer le mode)',
    testAlertBtn: 'Tester la notification et l’alarme',
    approachingBadge: 'Seuil Halakhique Imminent',
    silentAlarmBadge: 'Alarme Silencieuse Récurrente · התראה שקטה',
    daveningReminderBadge: 'Rappel de Téfila Programmé',
    inMinutes: 'restantes',
    dismiss: 'Compris',
    snooze5m: 'Répéter 5m',
    nextWatchedLabel: 'Prochain seuil surveillé',
    simulatedPreviewTag: 'Aperçu',
    customScheduleTitle: 'Rappels de Téfila (Cha’harit, Min’ha, Maariv)',
    addReminderBtn: 'Ajouter un rappel',
  },
  es: {
    buttonLabel: 'Alertas Zmanim',
    activeAlertBadge: 'Próximo',
    popoverTitle: 'Alertas Zmanim, Push y Alarmas Silenciosas · התראת זמנים',
    popoverSubtitle:
      'Notificaciones push del navegador, alarmas silenciosas recurrentes y horarios de Tefilá',
    tabThresholds: 'Zmanim y Push',
    tabDavening: 'Horario Tefilá',
    enableAlerts: 'Alertas de proximidad',
    browserPushLabel: 'Notificaciones Push del Navegador',
    silentAlarmLabel: 'Alarma silenciosa recurrente',
    subtleChime: 'Campanilla acústica sutil',
    leadTimeLabel: 'Tiempo de anticipación',
    minutesBefore: 'min antes',
    watchedThresholds: 'Zmanim Monitoreados',
    testAlertBtn: 'Probar notificación y alarma',
    approachingBadge: 'Umbral Halájico Próximo',
    silentAlarmBadge: 'Alarma Silenciosa Recurrente · התראה שקטה',
    daveningReminderBadge: 'Recordatorio de Tefilá Programado',
    inMinutes: 'restantes',
    dismiss: 'Entendido',
    snooze5m: 'Posponer 5m',
    nextWatchedLabel: 'Próximo umbral monitoreado',
    simulatedPreviewTag: 'Vista previa',
    customScheduleTitle: 'Recordatorios de Tefilá (Shajarit, Minjá, Maariv)',
    addReminderBtn: 'Añadir recordatorio',
  },
  ru: {
    buttonLabel: 'Оповещения',
    activeAlertBadge: 'Скоро',
    popoverTitle: 'Push-уведомления и тихие будильники Зманим · התראת זמנים',
    popoverSubtitle:
      'Браузерные push-уведомления, повторяющиеся беззвучные сигналы и расписание молитв',
    tabThresholds: 'Зманим и Push',
    tabDavening: 'Молитвы',
    enableAlerts: 'Система оповещений',
    browserPushLabel: 'Push-уведомления браузера',
    silentAlarmLabel: 'Повторяющийся тихий сигнал',
    subtleChime: 'Мягкий звуковой сигнал',
    leadTimeLabel: 'Время предупреждения',
    minutesBefore: 'мин до',
    watchedThresholds: 'Отслеживаемые галахические времена',
    testAlertBtn: 'Проверить уведомление и сигнал',
    approachingBadge: 'Приближается галахическое время',
    silentAlarmBadge: 'Повторяющийся тихий сигнал · התראה שקטה',
    daveningReminderBadge: 'Напоминание о молитве',
    inMinutes: 'осталось',
    dismiss: 'Понятно',
    snooze5m: 'Отложить 5м',
    nextWatchedLabel: 'Следующее отслеживаемое время',
    simulatedPreviewTag: 'Предпросмотр',
    customScheduleTitle: 'Расписание напоминаний (Шахарит, Минха, Маарив)',
    addReminderBtn: 'Добавить напоминание',
  },
};

const DAVENING_CATEGORY_META: Record<
  DaveningCategory,
  { labelEn: string; labelHe: string; badgeClass: string }
> = {
  shacharit: {
    labelEn: 'Shacharit',
    labelHe: 'שחרית',
    badgeClass:
      'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300/70 dark:border-amber-800',
  },
  shema: {
    labelEn: 'Kriyat Shema',
    labelHe: 'קריאת שמע',
    badgeClass:
      'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300/70 dark:border-emerald-800',
  },
  mincha: {
    labelEn: 'Mincha',
    labelHe: 'מנחה',
    badgeClass:
      'bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300 border-orange-300/70 dark:border-orange-800',
  },
  maariv: {
    labelEn: 'Maariv',
    labelHe: 'מעריב',
    badgeClass:
      'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 border-indigo-300/70 dark:border-indigo-800',
  },
  custom: {
    labelEn: 'Custom Tefillah',
    labelHe: 'תפילה / לימוד',
    badgeClass:
      'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700',
  },
};

interface ActiveProximityAlert {
  alertKey: string;
  item: ZmanItem;
  secondsRemaining: number;
  deliveryMode: AlarmDeliveryMode;
  customReminder?: CustomDaveningReminder;
  pulseCount: number;
  isPreview?: boolean;
}

interface ZmanimProximityAlertProps {
  zmanim: ZmanimData;
  isSelectedToday: boolean;
  lang?: AppLanguage;
}

/**
 * Computes the exact Date trigger timestamp for a CustomDaveningReminder on the current Zmanim date.
 */
export function resolveCustomReminderTriggerTime(
  reminder: CustomDaveningReminder,
  zmanim: ZmanimData,
  referenceNow: Date
): { triggerTime: Date; targetZmanItem: ZmanItem } | null {
  if (reminder.scheduleType === 'zman_offset') {
    const found =
      zmanim.items.find((i) => i.id === reminder.zmanId) ||
      zmanim.items.find((i) => i.id === 'sunset') ||
      zmanim.items[0];
    if (!found) return null;
    const offsetMs = (reminder.offsetMinutes ?? -15) * 60 * 1000;
    return {
      triggerTime: new Date(found.time.getTime() + offsetMs),
      targetZmanItem: found,
    };
  }

  // Fixed daily clock time "HH:MM"
  if (reminder.fixedTime) {
    const [hhStr, mmStr] = reminder.fixedTime.split(':');
    const hh = parseInt(hhStr, 10);
    const mm = parseInt(mmStr, 10);
    if (!isNaN(hh) && !isNaN(mm)) {
      const target = new Date(referenceNow);
      target.setHours(hh, mm, 0, 0);
      const syntheticItem: ZmanItem = {
        id: `custom-${reminder.id}`,
        titleEn: reminder.label,
        titleHe: DAVENING_CATEGORY_META[reminder.category].labelHe,
        time: target,
        formattedTime: reminder.fixedTime,
        description: `Scheduled daily ${DAVENING_CATEGORY_META[reminder.category].labelEn} reminder at ${reminder.fixedTime}`,
        halachicNote:
          reminder.mode === 'silent_recurring'
            ? `Recurring silent alarm pulses every ${reminder.repeatPulseMinutes}m until acknowledged.`
            : 'Custom scheduled davening reminder.',
        category:
          reminder.category === 'maariv'
            ? 'evening'
            : reminder.category === 'mincha'
            ? 'afternoon'
            : 'morning',
        isPrimary: true,
      };
      return {
        triggerTime: target,
        targetZmanItem: syntheticItem,
      };
    }
  }
  return null;
}

export const ZmanimProximityAlertControl: React.FC<ZmanimProximityAlertProps> = ({
  zmanim,
  isSelectedToday,
  lang = 'en',
}) => {
  const [settings, setSettings] = useState<ProximityAlertSettings>(
    loadProximityAlertSettings
  );
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'thresholds' | 'davening'>(
    'thresholds'
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [dismissedKeys, setDismissedKeys] = useState<Record<string, boolean>>(
    {}
  );
  const [snoozedUntilMap, setSnoozedUntilMap] = useState<
    Record<string, number>
  >({});
  const [previewAlert, setPreviewAlert] = useState<ActiveProximityAlert | null>(
    null
  );
  const [silentVisualFlash, setSilentVisualFlash] = useState(false);

  // Browser Notification Permission State
  const [pushPermission, setPushPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });
  const [pushStatusBanner, setPushStatusBanner] = useState<string | null>(null);

  // New Custom Davening Reminder Form State
  const [newLabel, setNewLabel] = useState('');
  const [newCategory, setNewCategory] = useState<DaveningCategory>('mincha');
  const [newScheduleType, setNewScheduleType] = useState<
    'zman_offset' | 'fixed_time'
  >('zman_offset');
  const [newZmanId, setNewZmanId] = useState<string>('sunset');
  const [newOffsetMin, setNewOffsetMin] = useState<number>(-15);
  const [newFixedTime, setNewFixedTime] = useState<string>('13:30');
  const [newMode, setNewMode] = useState<AlarmDeliveryMode>('silent_recurring');
  const [newRepeatMin, setNewRepeatMin] = useState<number>(3);

  // Track last trigger timestamp per alert key so recurring silent alarms can re-pulse every N minutes
  const lastTriggeredAtRef = useRef<Record<string, number>>({});
  const pulseCountRef = useRef<Record<string, number>>({});
  const labels = ALERT_LABELS[lang] || ALERT_LABELS.en;

  // Sync settings to localStorage
  useEffect(() => {
    saveProximityAlertSettings(settings, false);
  }, [settings]);

  // Listen for external updates from ZmanimWidget quick-schedule actions
  useEffect(() => {
    const handleSync = () => {
      setSettings(loadProximityAlertSettings());
    };
    window.addEventListener(PROXIMITY_ALERTS_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(PROXIMITY_ALERTS_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRequestBrowserPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushPermission('unsupported');
      setPushStatusBanner(
        'Browser Push API is not supported in this browser environment; using in-app visual & silent alarms.'
      );
      setSettings((prev) => ({ ...prev, browserPushEnabled: true }));
      return;
    }

    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      if (perm === 'granted') {
        setSettings((prev) => ({ ...prev, browserPushEnabled: true }));
        setPushStatusBanner(
          'Browser Push Notifications active! You will receive desktop/mobile alerts for Zmanim & Davening.'
        );
        await sendBrowserZmanNotification({
          title: 'Orah Zmanim Push Notifications Enabled',
          body: 'Custom davening reminders and Halachic thresholds will notify you here.',
          tag: 'orah-push-enabled',
          silent: settings.silentAlarmMode,
        });
      } else {
        // Still allow toggling browserPushEnabled so in-app push cards & silent alarms work inside sandboxed iframes
        setSettings((prev) => ({
          ...prev,
          browserPushEnabled: !prev.browserPushEnabled,
        }));
        setPushStatusBanner(
          perm === 'denied'
            ? 'Browser permission blocked by iframe/browser settings — fallback In-App Push & Recurring Silent Alarms active.'
            : 'In-App Push & Recurring Silent Alarms active.'
        );
      }
    } catch {
      setSettings((prev) => ({
        ...prev,
        browserPushEnabled: !prev.browserPushEnabled,
      }));
      setPushStatusBanner(
        'In-App Push & Recurring Silent Alarms active for this session.'
      );
    }
  };

  // Determine the next watched Zman
  const watchedItems = useMemo(() => {
    return zmanim.items
      .filter((item) => settings.watchedIds.includes(item.id))
      .sort((a, b) => a.time.getTime() - b.time.getTime());
  }, [zmanim.items, settings.watchedIds]);

  const nextWatchedItem = useMemo(() => {
    return (
      watchedItems.find((item) => item.time.getTime() > now.getTime()) ||
      watchedItems.find((item) => item.id === 'plag' || item.id === 'sunset') ||
      watchedItems[0] ||
      null
    );
  }, [watchedItems, now]);

  // Evaluate both:
  // 1) Custom scheduled Davening reminders (within a 15-minute active window after their trigger time)
  // 2) Standard watched Zmanim proximity thresholds (within settings.leadMinutes before the Zman)
  const liveProximityAlert = useMemo((): ActiveProximityAlert | null => {
    if (!settings.enabled || !isSelectedToday) return null;
    const nowMs = now.getTime();
    const todayDow = now.getDay();

    // 1. Check Custom Scheduled Davening Reminders first
    for (const reminder of settings.customReminders) {
      if (!reminder.enabled) continue;
      if (
        Array.isArray(reminder.recurrenceDays) &&
        reminder.recurrenceDays.length > 0 &&
        !reminder.recurrenceDays.includes(todayDow)
      ) {
        continue;
      }

      const resolved = resolveCustomReminderTriggerTime(reminder, zmanim, now);
      if (!resolved) continue;

      const alertKey = `custom:${zmanim.dateStr}:${reminder.id}`;
      if (dismissedKeys[alertKey]) continue;
      if (snoozedUntilMap[alertKey] && nowMs < snoozedUntilMap[alertKey]) {
        continue;
      }

      // Active window: from triggerTime up to targetZmanItem.time (or 20 minutes after triggerTime for fixed-time reminders)
      const windowEndMs =
        reminder.scheduleType === 'zman_offset' &&
        (reminder.offsetMinutes ?? 0) < 0
          ? resolved.targetZmanItem.time.getTime()
          : resolved.triggerTime.getTime() + 20 * 60 * 1000;

      if (nowMs >= resolved.triggerTime.getTime() && nowMs <= windowEndMs) {
        const remainingSec = Math.max(
          1,
          Math.floor((windowEndMs - nowMs) / 1000)
        );
        return {
          alertKey,
          item: {
            ...resolved.targetZmanItem,
            titleEn: reminder.label,
          },
          secondsRemaining: remainingSec,
          deliveryMode: settings.silentAlarmMode
            ? 'silent_recurring'
            : reminder.mode,
          customReminder: reminder,
          pulseCount: pulseCountRef.current[alertKey] || 1,
          isPreview: false,
        };
      }
    }

    // 2. Check Monitored Zmanim Proximity Window
    const leadMs = settings.leadMinutes * 60 * 1000;
    for (const item of watchedItems) {
      const diffMs = item.time.getTime() - nowMs;
      if (diffMs > 0 && diffMs <= leadMs) {
        const alertKey = `zman:${zmanim.dateStr}:${item.id}`;
        if (dismissedKeys[alertKey]) continue;
        if (snoozedUntilMap[alertKey] && nowMs < snoozedUntilMap[alertKey]) {
          continue;
        }
        const effectiveMode: AlarmDeliveryMode = settings.silentAlarmMode
          ? 'silent_recurring'
          : settings.perZmanMode[item.id] ||
            (settings.browserPushEnabled ? 'chime_and_push' : 'chime_and_push');

        return {
          alertKey,
          item,
          secondsRemaining: Math.max(1, Math.floor(diffMs / 1000)),
          deliveryMode: effectiveMode,
          pulseCount: pulseCountRef.current[alertKey] || 1,
          isPreview: false,
        };
      }
    }

    return null;
  }, [
    settings,
    isSelectedToday,
    watchedItems,
    now,
    zmanim,
    dismissedKeys,
    snoozedUntilMap,
  ]);

  // Execute delivery (Browser Push, Recurring Silent Alarm Pulse, or Subtle Sanctuary Chime)
  useEffect(() => {
    if (!liveProximityAlert || liveProximityAlert.isPreview) return;

    const { alertKey, item, deliveryMode, customReminder } = liveProximityAlert;
    const nowMs = Date.now();
    const lastFired = lastTriggeredAtRef.current[alertKey] || 0;

    const repeatIntervalMin =
      deliveryMode === 'silent_recurring'
        ? customReminder?.repeatPulseMinutes ||
          settings.recurringSilentIntervalMin ||
          3
        : 999; // Non-recurring alerts fire once per window unless snoozed
    const repeatIntervalMs = repeatIntervalMin * 60 * 1000;

    if (lastFired === 0 || nowMs - lastFired >= repeatIntervalMs) {
      lastTriggeredAtRef.current[alertKey] = nowMs;
      pulseCountRef.current[alertKey] =
        (pulseCountRef.current[alertKey] || 0) + 1;

      const isSilent =
        deliveryMode === 'silent_recurring' || settings.silentAlarmMode;

      if (isSilent) {
        triggerSilentTactilePulse();
        setSilentVisualFlash(true);
        setTimeout(() => setSilentVisualFlash(false), 1800);
      } else if (settings.soundEnabled && deliveryMode === 'chime_and_push') {
        playSubtleSanctuaryChime();
      }

      if (
        settings.browserPushEnabled ||
        deliveryMode === 'browser_push' ||
        deliveryMode === 'silent_recurring'
      ) {
        sendBrowserZmanNotification({
          title: `${item.titleEn} · ${item.titleHe} (${item.formattedTime})`,
          body: isSilent
            ? `[Silent Alarm Pulse #${pulseCountRef.current[alertKey]}] ${item.description}`
            : item.description,
          tag: alertKey,
          silent: isSilent,
        });
      }
    }
  }, [
    liveProximityAlert,
    settings.soundEnabled,
    settings.silentAlarmMode,
    settings.browserPushEnabled,
    settings.recurringSilentIntervalMin,
  ]);

  const activeAlert = previewAlert || liveProximityAlert;

  const handleToggleWatched = (id: string) => {
    setSettings((prev) => {
      const exists = prev.watchedIds.includes(id);
      const nextIds = exists
        ? prev.watchedIds.filter((x) => x !== id)
        : [...prev.watchedIds, id];
      const updated = {
        ...prev,
        watchedIds: nextIds,
      };
      saveProximityAlertSettings(updated, true);
      return updated;
    });
  };

  const handleCycleZmanMode = (
    e: React.MouseEvent,
    id: string
  ) => {
    e.stopPropagation();
    const order: AlarmDeliveryMode[] = [
      'chime_and_push',
      'silent_recurring',
      'browser_push',
    ];
    setSettings((prev) => {
      const current = prev.perZmanMode[id] || 'chime_and_push';
      const nextMode = order[(order.indexOf(current) + 1) % order.length];
      const nextWatched = prev.watchedIds.includes(id)
        ? prev.watchedIds
        : [...prev.watchedIds, id];
      const updated = {
        ...prev,
        watchedIds: nextWatched,
        perZmanMode: {
          ...prev.perZmanMode,
          [id]: nextMode,
        },
      };
      saveProximityAlertSettings(updated, true);
      return updated;
    });
  };

  const handleAddCustomReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const targetZman = zmanim.items.find((i) => i.id === newZmanId);
    const defaultLabel =
      newLabel.trim() ||
      (newScheduleType === 'zman_offset'
        ? `${DAVENING_CATEGORY_META[newCategory].labelEn} (${
            newOffsetMin === 0
              ? `At ${targetZman?.titleEn || 'Zman'}`
              : newOffsetMin < 0
              ? `${Math.abs(newOffsetMin)}m before ${
                  targetZman?.titleEn || 'Zman'
                }`
              : `${newOffsetMin}m after ${targetZman?.titleEn || 'Zman'}`
          })`
        : `${DAVENING_CATEGORY_META[newCategory].labelEn} at ${newFixedTime}`);

    const created: CustomDaveningReminder = {
      id: `daven-${Date.now()}`,
      label: defaultLabel,
      category: newCategory,
      scheduleType: newScheduleType,
      zmanId: newScheduleType === 'zman_offset' ? newZmanId : undefined,
      offsetMinutes:
        newScheduleType === 'zman_offset' ? newOffsetMin : undefined,
      fixedTime: newScheduleType === 'fixed_time' ? newFixedTime : undefined,
      mode: newMode,
      repeatPulseMinutes: newRepeatMin,
      recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
    };

    setSettings((prev) => {
      const updated = {
        ...prev,
        customReminders: [created, ...prev.customReminders],
      };
      saveProximityAlertSettings(updated, true);
      return updated;
    });
    setNewLabel('');
  };

  const handleToggleCustomReminder = (id: string) => {
    setSettings((prev) => {
      const updated = {
        ...prev,
        customReminders: prev.customReminders.map((r) =>
          r.id === id ? { ...r, enabled: !r.enabled } : r
        ),
      };
      saveProximityAlertSettings(updated, true);
      return updated;
    });
  };

  const handleDeleteCustomReminder = (id: string) => {
    setSettings((prev) => {
      const updated = {
        ...prev,
        customReminders: prev.customReminders.filter((r) => r.id !== id),
      };
      saveProximityAlertSettings(updated, true);
      return updated;
    });
  };

  const handleTriggerPreview = useCallback(() => {
    const sampleItem =
      zmanim.items.find(
        (i) =>
          (i.id === 'plag' || i.id === 'sunset') &&
          i.time.getTime() > now.getTime()
      ) ||
      zmanim.items.find((i) => i.id === 'plag') ||
      zmanim.items.find((i) => i.id === 'sunset') ||
      zmanim.items[0];

    const mode: AlarmDeliveryMode = settings.silentAlarmMode
      ? 'silent_recurring'
      : settings.browserPushEnabled
      ? 'browser_push'
      : 'chime_and_push';

    if (mode === 'silent_recurring') {
      triggerSilentTactilePulse();
      setSilentVisualFlash(true);
      setTimeout(() => setSilentVisualFlash(false), 1800);
    } else if (settings.soundEnabled) {
      playSubtleSanctuaryChime();
    }

    if (sampleItem) {
      sendBrowserZmanNotification({
        title: `${sampleItem.titleEn} · ${sampleItem.titleHe}`,
        body:
          mode === 'silent_recurring'
            ? `[Recurring Silent Alarm] ${sampleItem.description}`
            : sampleItem.description,
        tag: 'orah-preview-alert',
        silent: mode === 'silent_recurring',
      });

      setPreviewAlert({
        alertKey: 'preview',
        item: sampleItem,
        secondsRemaining: settings.leadMinutes * 60,
        deliveryMode: mode,
        pulseCount: 1,
        isPreview: true,
      });
    }
    setIsOpen(false);
  }, [
    zmanim.items,
    now,
    settings.soundEnabled,
    settings.silentAlarmMode,
    settings.browserPushEnabled,
    settings.leadMinutes,
  ]);

  // Tick down preview alert if active
  useEffect(() => {
    if (!previewAlert) return;
    const timer = setInterval(() => {
      setPreviewAlert((prev) => {
        if (!prev || prev.secondsRemaining <= 1) return null;
        return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [previewAlert]);

  const formatCountdown = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleDismissActive = () => {
    if (previewAlert) {
      setPreviewAlert(null);
      return;
    }
    if (liveProximityAlert) {
      setDismissedKeys((prev) => ({
        ...prev,
        [liveProximityAlert.alertKey]: true,
      }));
    }
  };

  const handleSnoozeActive = (minutes = 5) => {
    const snoozeUntil = Date.now() + minutes * 60 * 1000;
    if (previewAlert) {
      setPreviewAlert(null);
      return;
    }
    if (liveProximityAlert) {
      setSnoozedUntilMap((prev) => ({
        ...prev,
        [liveProximityAlert.alertKey]: snoozeUntil,
      }));
    }
  };

  const activeRemindersCount = useMemo(
    () => settings.customReminders.filter((r) => r.enabled).length,
    [settings.customReminders]
  );

  return (
    <div className="relative">
      {/* Control Button in Header */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
          activeAlert
            ? activeAlert.deliveryMode === 'silent_recurring'
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm ring-2 ring-indigo-400/50 animate-pulse'
              : 'bg-amber-600 text-white border-amber-600 shadow-sm animate-pulse'
            : settings.enabled
            ? 'bg-white dark:bg-[#14161F] border-stone-200/90 dark:border-stone-800 text-stone-800 dark:text-stone-200 hover:border-amber-600/60'
            : 'bg-stone-100/80 dark:bg-stone-900 border-stone-200/60 dark:border-stone-800 text-stone-400 dark:text-stone-500'
        }`}
        title={labels.popoverTitle}
      >
        {activeAlert ? (
          <BellRing className="w-3.5 h-3.5 text-amber-100" />
        ) : settings.silentAlarmMode ? (
          <Repeat className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
        ) : (
          <Bell
            className={`w-3.5 h-3.5 ${
              settings.enabled
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-stone-400'
            }`}
          />
        )}
        <span>{labels.buttonLabel}</span>
        <span
          className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
            activeAlert
              ? 'bg-black/25 text-white'
              : settings.enabled
              ? settings.silentAlarmMode
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
              : 'bg-stone-200/60 dark:bg-stone-800 text-stone-500'
          }`}
        >
          {settings.enabled
            ? `${settings.leadMinutes}m · ${activeRemindersCount} תפילה`
            : 'OFF'}
        </span>
      </button>

      {/* Configuration Popover */}
      {isOpen && (
        <div className="absolute right-0 top-11 z-40 w-[22rem] sm:w-[27rem] p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                {labels.popoverTitle}
              </h4>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                {labels.popoverSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
              aria-label="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tab Switcher: Zmanim & Push vs. Custom Davening Schedule */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-800/90 border border-stone-200/70 dark:border-stone-700 mb-3">
            <button
              type="button"
              onClick={() => setActiveTab('thresholds')}
              className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                activeTab === 'thresholds'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-800'
              }`}
            >
              <Bell className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>{labels.tabThresholds}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('davening')}
              className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                activeTab === 'davening'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-800'
              }`}
            >
              <AlarmClock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>
                {labels.tabDavening} ({activeRemindersCount})
              </span>
            </button>
          </div>

          {activeTab === 'thresholds' ? (
            <>
              {/* Master Toggles: Proximity, Browser Push Notifications, Recurring Silent Alarm, Acoustic Chime */}
              <div className="space-y-2 pb-3 border-b border-stone-200/80 dark:border-stone-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                    {labels.enableAlerts}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        enabled: !prev.enabled,
                      }))
                    }
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                      settings.enabled
                        ? 'bg-amber-700 text-white'
                        : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {settings.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Browser Push Notification Toggle & Permission Status */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate">{labels.browserPushLabel}</span>
                    </span>
                    <span className="text-[10px] text-stone-400 dark:text-stone-500 block">
                      {pushPermission === 'granted'
                        ? 'System Push Permission: Granted'
                        : pushPermission === 'denied'
                        ? 'In-App Push Active (Browser permission blocked)'
                        : 'Desktop / Mobile push alerts for Zmanim'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestBrowserPush}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors shrink-0 ${
                      settings.browserPushEnabled
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-300'
                    }`}
                  >
                    {settings.browserPushEnabled ? 'Push ON' : 'Enable Push'}
                  </button>
                </div>

                {pushStatusBanner && (
                  <div className="p-2 rounded-lg bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-[10px] text-stone-600 dark:text-stone-300 flex items-start justify-between gap-2">
                    <span>{pushStatusBanner}</span>
                    <button
                      type="button"
                      onClick={() => setPushStatusBanner(null)}
                      className="text-stone-400 hover:text-stone-600 shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Recurring Silent Alarm Mode (For study / quiet sanctuary hours) */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                      <Repeat className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>{labels.silentAlarmLabel}</span>
                    </span>
                    <span className="text-[10px] text-stone-400 dark:text-stone-500 block">
                      Pulses silent visual & tactile beacon every{' '}
                      {settings.recurringSilentIntervalMin}m without audio
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {settings.silentAlarmMode && (
                      <select
                        value={settings.recurringSilentIntervalMin}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            recurringSilentIntervalMin: Number(e.target.value),
                          }))
                        }
                        aria-label="Silent alarm repeat interval"
                        className="text-[10px] font-mono px-1.5 py-1 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300"
                      >
                        <option value={2}>2m</option>
                        <option value={3}>3m</option>
                        <option value={5}>5m</option>
                        <option value={10}>10m</option>
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          silentAlarmMode: !prev.silentAlarmMode,
                        }))
                      }
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        settings.silentAlarmMode
                          ? 'bg-indigo-600 text-white'
                          : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {settings.silentAlarmMode ? 'Silent ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                {/* Subtle Acoustic Chime Toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                    {settings.soundEnabled && !settings.silentAlarmMode ? (
                      <Volume2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-stone-400" />
                    )}
                    {labels.subtleChime}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSound = !settings.soundEnabled;
                      setSettings((prev) => ({
                        ...prev,
                        soundEnabled: nextSound,
                        silentAlarmMode: nextSound
                          ? false
                          : prev.silentAlarmMode,
                      }));
                      if (nextSound) {
                        playSubtleSanctuaryChime();
                      }
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                      settings.soundEnabled && !settings.silentAlarmMode
                        ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300/60 dark:border-amber-800'
                        : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {settings.soundEnabled && !settings.silentAlarmMode
                      ? 'Chime ON'
                      : 'Muted'}
                  </button>
                </div>

                {/* Lead Time Selector (5m / 10m / 15m / 30m) */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                    {labels.leadTimeLabel}
                  </span>
                  <div className="flex items-center gap-1">
                    {[5, 10, 15, 30].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            leadMinutes: mins,
                          }))
                        }
                        className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                          settings.leadMinutes === mins
                            ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950 font-semibold'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Monitored Zmanim Checklist with Per-Zman Delivery Mode Badge */}
              <div className="py-3 border-b border-stone-200/80 dark:border-stone-800">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500 mb-2">
                  {labels.watchedThresholds}
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {zmanim.items.map((item) => {
                    const isWatched = settings.watchedIds.includes(item.id);
                    const zmanMode =
                      settings.perZmanMode[item.id] || 'chime_and_push';
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleToggleWatched(item.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggleWatched(item.id);
                          }
                        }}
                        className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-left text-[11px] border transition-colors cursor-pointer ${
                          isWatched
                            ? zmanMode === 'silent_recurring'
                              ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300/70 dark:border-indigo-800/70 text-stone-900 dark:text-stone-100'
                              : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300/70 dark:border-amber-800/70 text-stone-900 dark:text-stone-100'
                            : 'bg-stone-50 dark:bg-stone-800/40 border-stone-200/60 dark:border-stone-800 text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        <div className="truncate pr-1 min-w-0">
                          <div className="font-medium truncate">
                            {item.titleEn}
                          </div>
                          <div className="text-[10px] font-mono text-stone-400 flex items-center gap-1">
                            <span>{item.formattedTime}</span>
                            {isWatched && (
                              <span className="text-[9px] uppercase px-1 rounded bg-black/5 dark:bg-white/10">
                                {zmanMode === 'silent_recurring'
                                  ? 'Silent'
                                  : zmanMode === 'browser_push'
                                  ? 'Push'
                                  : 'Chime'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {isWatched && (
                            <button
                              type="button"
                              onClick={(e) => handleCycleZmanMode(e, item.id)}
                              title="Cycle alarm mode for this Zman: Chime+Push / Recurring Silent Alarm / Browser Push Only"
                              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 text-stone-600 dark:text-stone-300"
                            >
                              {zmanMode === 'silent_recurring' ? (
                                <Repeat className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                              ) : zmanMode === 'browser_push' ? (
                                <Radio className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Volume2 className="w-3 h-3 text-amber-700 dark:text-amber-400" />
                              )}
                            </button>
                          )}
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                              isWatched
                                ? zmanMode === 'silent_recurring'
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-amber-700 text-white'
                                : 'border border-stone-300 dark:border-stone-700'
                            }`}
                          >
                            {isWatched && <Check className="w-2.5 h-2.5" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* TAB 2: CUSTOM SCHEDULED DAVENING REMINDERS */
            <div className="space-y-3 pb-3 border-b border-stone-200/80 dark:border-stone-800">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                {labels.customScheduleTitle}
              </div>

              {/* Add Custom Reminder Form */}
              <form
                onSubmit={handleAddCustomReminder}
                className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/80 space-y-2"
              >
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as DaveningCategory)
                    }
                    aria-label="Davening category"
                    className="text-[11px] px-2 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                  >
                    <option value="shacharit">Shacharit · שחרית</option>
                    <option value="shema">Shema · קריאת שמע</option>
                    <option value="mincha">Mincha · מנחה</option>
                    <option value="maariv">Maariv · מעריב</option>
                    <option value="custom">Custom · מותאם</option>
                  </select>

                  <select
                    value={newScheduleType}
                    onChange={(e) =>
                      setNewScheduleType(
                        e.target.value as 'zman_offset' | 'fixed_time'
                      )
                    }
                    aria-label="Schedule timing type"
                    className="text-[11px] px-2 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                  >
                    <option value="zman_offset">Relative to Zman</option>
                    <option value="fixed_time">Fixed Clock Time</option>
                  </select>

                  <select
                    value={newMode}
                    onChange={(e) =>
                      setNewMode(e.target.value as AlarmDeliveryMode)
                    }
                    aria-label="Alarm mode"
                    className="text-[11px] px-2 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                  >
                    <option value="silent_recurring">
                      Silent Alarm (Recurring)
                    </option>
                    <option value="browser_push">Browser Push</option>
                    <option value="chime_and_push">Chime + Push</option>
                  </select>
                </div>

                {newScheduleType === 'zman_offset' ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={newZmanId}
                      onChange={(e) => setNewZmanId(e.target.value)}
                      aria-label="Target Zman"
                      className="text-[11px] px-2 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                    >
                      {zmanim.items.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.titleEn} ({z.formattedTime})
                        </option>
                      ))}
                    </select>

                    <select
                      value={newOffsetMin}
                      onChange={(e) => setNewOffsetMin(Number(e.target.value))}
                      aria-label="Minutes offset"
                      className="text-[11px] px-2 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 font-mono"
                    >
                      <option value={-30}>30m before Zman</option>
                      <option value={-20}>20m before Zman</option>
                      <option value={-15}>15m before Zman</option>
                      <option value={-10}>10m before Zman</option>
                      <option value={-5}>5m before Zman</option>
                      <option value={0}>Exact Zman (0m)</option>
                      <option value={10}>10m after Zman</option>
                    </select>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-stone-600 dark:text-stone-400">
                      Daily Time:
                    </span>
                    <input
                      type="time"
                      value={newFixedTime}
                      onChange={(e) => setNewFixedTime(e.target.value)}
                      className="text-xs font-mono px-2 py-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200"
                    />
                    {newMode === 'silent_recurring' && (
                      <div className="flex items-center gap-1 ml-auto">
                        <span className="text-[10px] text-stone-500">
                          Pulse every:
                        </span>
                        <select
                          value={newRepeatMin}
                          onChange={(e) =>
                            setNewRepeatMin(Number(e.target.value))
                          }
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700"
                        >
                          <option value={2}>2m</option>
                          <option value={3}>3m</option>
                          <option value={5}>5m</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="Custom label (e.g. Afternoon Mincha Minyan)..."
                    className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 placeholder:text-stone-400"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              {/* Saved Custom Davening Reminders List */}
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {settings.customReminders.map((rem) => {
                  const resolved = resolveCustomReminderTriggerTime(
                    rem,
                    zmanim,
                    now
                  );
                  const catMeta =
                    DAVENING_CATEGORY_META[rem.category] ||
                    DAVENING_CATEGORY_META.custom;
                  const triggerFormatted = resolved
                    ? resolved.triggerTime.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })
                    : rem.fixedTime || '';

                  return (
                    <div
                      key={rem.id}
                      className={`p-2 rounded-lg border flex items-center justify-between gap-2 text-xs transition-colors ${
                        rem.enabled
                          ? 'bg-white dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100'
                          : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200/50 dark:border-stone-800 text-stone-400 opacity-65'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[9px] font-semibold px-1.5 py-0.2 rounded border ${catMeta.badgeClass}`}
                          >
                            {catMeta.labelEn}
                          </span>
                          <span className="font-medium truncate">
                            {rem.label}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-stone-500 dark:text-stone-400 mt-0.5 flex items-center gap-2">
                          <span className="text-amber-700 dark:text-amber-400 font-semibold">
                            ⏰ {triggerFormatted}
                          </span>
                          <span>·</span>
                          <span>
                            {rem.mode === 'silent_recurring'
                              ? `Silent Pulse (${rem.repeatPulseMinutes}m)`
                              : rem.mode === 'browser_push'
                              ? 'Browser Push'
                              : 'Chime + Push'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleCustomReminder(rem.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            rem.enabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          {rem.enabled ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomReminder(rem.id)}
                          title="Delete reminder"
                          className="p-1 text-stone-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Next Monitored Threshold + Test Button */}
          <div className="pt-3 flex flex-col gap-2">
            {nextWatchedItem && (
              <div className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-stone-100/80 dark:bg-stone-800/60 text-stone-600 dark:text-stone-300">
                <span className="truncate">
                  {labels.nextWatchedLabel}:{' '}
                  <strong className="text-stone-900 dark:text-stone-100">
                    {nextWatchedItem.titleEn}
                  </strong>
                </span>
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-400 ml-2 shrink-0">
                  {nextWatchedItem.formattedTime}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleTriggerPreview}
              className="w-full py-2 px-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-800/70 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {labels.testAlertBtn}
            </button>
          </div>
        </div>
      )}

      {/* Floating Visual / Silent / Push Proximity Notification Banner */}
      {activeAlert && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-md w-[calc(100vw-2.5rem)] sm:w-96 rounded-2xl text-amber-50 shadow-2xl p-4 backdrop-blur-md transition-all ${
            activeAlert.deliveryMode === 'silent_recurring'
              ? `bg-gradient-to-br from-[#131629] via-[#1B1F38] to-[#111322] border-2 ${
                  silentVisualFlash
                    ? 'border-indigo-300 ring-4 ring-indigo-400/50 scale-[1.01]'
                    : 'border-indigo-400/60'
                }`
              : 'bg-gradient-to-br from-[#1C1813] via-[#231E17] to-[#171410] border border-amber-500/40'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                  activeAlert.deliveryMode === 'silent_recurring'
                    ? 'bg-indigo-500/25 border-indigo-400/50'
                    : 'bg-amber-500/20 border-amber-400/40'
                }`}
              >
                {activeAlert.deliveryMode === 'silent_recurring' ? (
                  <Repeat className="w-4 h-4 text-indigo-300 animate-spin" />
                ) : (
                  <BellRing className="w-4 h-4 text-amber-300 animate-bounce" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-widest ${
                      activeAlert.deliveryMode === 'silent_recurring'
                        ? 'text-indigo-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {activeAlert.deliveryMode === 'silent_recurring'
                      ? labels.silentAlarmBadge
                      : activeAlert.customReminder
                      ? labels.daveningReminderBadge
                      : labels.approachingBadge}
                  </span>
                  {activeAlert.isPreview && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200 border border-amber-400/30">
                      {labels.simulatedPreviewTag}
                    </span>
                  )}
                </div>
                <h4 className="text-base font-bold text-white leading-snug mt-0.5">
                  {activeAlert.item.titleEn} ·{' '}
                  <span className="font-serif text-amber-200" dir="rtl">
                    {activeAlert.item.titleHe}
                  </span>
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDismissActive}
              className="p-1 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-stone-300 mt-2 leading-relaxed">
            {activeAlert.item.description}
          </p>
          <p className="text-[11px] text-amber-200/80 mt-0.5">
            {activeAlert.deliveryMode === 'silent_recurring'
              ? `Silent sanctuary pulse active (repeats every ${
                  activeAlert.customReminder?.repeatPulseMinutes ||
                  settings.recurringSilentIntervalMin
                }m without audio until acknowledged).`
              : activeAlert.item.halachicNote}
          </p>

          <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-xs font-mono font-semibold text-amber-200">
                {activeAlert.item.formattedTime}
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-400/30">
                -{formatCountdown(activeAlert.secondsRemaining)}{' '}
                {labels.inMinutes}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {activeAlert.deliveryMode !== 'silent_recurring' && (
                <button
                  type="button"
                  onClick={() => playSubtleSanctuaryChime()}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-amber-200 transition-colors"
                  title={labels.subtleChime}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSnoozeActive(5)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 text-xs font-medium transition-colors"
              >
                {labels.snooze5m}
              </button>
              <button
                type="button"
                onClick={handleDismissActive}
                className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold transition-colors"
              >
                {labels.dismiss}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
