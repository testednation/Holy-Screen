export type ShitaOpinion = 'GRA' | 'MGA' | 'BAAL_HATANYA';
export type AppLanguage = 'en' | 'fr' | 'es' | 'ru';

export interface LocationConfig {
  id: string;
  name: string;
  hebrewName?: string;
  region: string;
  latitude: number;
  longitude: number;
  tzid: string;
  candleLightingMinutes: number;
}

export interface ZmanItem {
  id: string;
  titleEn: string;
  titleHe: string;
  category: 'dawn' | 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';
  time: Date;
  formattedTime: string;
  description: string;
  halachicNote: string;
  isPrimary?: boolean;
}

export interface ZmanimData {
  dateStr: string;
  hebrewDateEn: string;
  hebrewDateHe: string;
  shaahZmanitGraMinutes: number;
  shaahZmanitMgaMinutes: number;
  sunrise: Date;
  sunset: Date;
  items: ZmanItem[];
  source: 'hebcal' | 'astronomical';
}

export interface HourlyForecastItem {
  timeLabel: string;
  tempF: number;
  tempC: number;
  weatherCode: number;
  precipProb: number;
}

export interface DailyForecastItem {
  dateStr: string;
  dayName: string;
  highF: number;
  lowF: number;
  highC: number;
  lowC: number;
  weatherCode: number;
  precipProb: number;
  sunrise: string;
  sunset: string;
}

export interface WeatherData {
  currentTempF: number;
  currentTempC: number;
  feelsLikeF: number;
  feelsLikeC: number;
  conditionText: string;
  weatherCode: number;
  humidity: number;
  windMph: number;
  uvIndex: number;
  isDay: boolean;
  highF: number;
  lowF: number;
  highC: number;
  lowC: number;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  fetchedAt: string;
}

export interface AliyahItem {
  num: string;
  labelEn: string;
  labelHe: string;
  ref: string;
}

export interface ParshaData {
  nameEn: string;
  nameHe: string;
  fullRef: string;
  haftarahRef: string;
  candleLighting: string;
  havdalah: string;
  shabbatDateStr: string;
  specialShabbat?: string;
  summary: string;
  aliyot: AliyahItem[];
}

export interface LimudItem {
  id: string;
  titleEn: string;
  titleHe: string;
  displayValueEn: string;
  displayValueHe: string;
  ref: string;
  category: string;
}

export interface DafYomiData {
  masechetEn: string;
  masechetHe: string;
  sederEn: string;
  sederHe: string;
  dafNum: number;
  dafHe: string;
  masechetTotalDappim: number;
  masechetProgressDia: number;
  masechetProgressPct: number;
  daysUntilSiyumMasechet: number;
  cycleDayIndex: number;
  cycleTotalDays: number;
  cycleProgressPct: number;
  refAmudA: string;
  refAmudB: string;
}

export interface MizrachMetrics {
  greatCircleBearingDeg: number;
  greatCircleCardinal: string;
  rhumbLineBearingDeg: number;
  rhumbLineCardinal: string;
  distanceKm: number;
  distanceMiles: number;
  isNearTempleMount: boolean;
}

export type MinyanServiceType = 'Shacharis' | 'Mincha' | 'Maariv';

export interface MinyanScheduleItem {
  id: string;
  service: MinyanServiceType;
  time24: string; // "HH:MM"
  locationNote: string;
}

export interface SynagogueConfig {
  shulName: string;
  nusach: string;
  schedule: MinyanScheduleItem[];
}

export interface JewishHolidayEvent {
  id: string;
  nameEn: string;
  nameHe: string;
  category: 'major_yom_tov' | 'rabbinic_festival' | 'minor_holiday' | 'fast_day';
  categoryLabel: string;
  hebrewDateLabelEn: string;
  hebrewDateLabelHe: string;
  startDate: Date; // First full day of the holiday
  erevDate: Date;  // Evening before when the holiday begins at sunset
  erevSunsetFormatted: string;
  gregorianDateFormatted: string;
  erevDateFormatted: string;
  daysRemaining: number;
  isMajorFestival: boolean;
  durationLabel: string;
  mitzvotSummary: string;
  sefariaRef: string;
}

export interface HaYomYomEntry {
  id: string;
  hebrewDateDisplayHe: string;
  hebrewDateDisplayEn: string;
  hebrewDayNum: number;
  hebrewMonthEn: string;
  hebrewMonthHe: string;
  tehillimRangeEn: string;
  tehillimRangeHe: string;
  tehillimSefariaRef: string;
  tanyaPortionEn: string;
  tanyaPortionHe: string;
  tanyaSefariaRef: string;
  chassidicMilestone?: string;
  titleEn: string;
  titleHe: string;
  aphorismHe: string;
  aphorismEn: string;
  practicalAvodah: string;
  sourceNote: string;
}

export interface DailyTehillimChapterItem {
  chapterNum: number;
  labelEn: string;
  labelHe: string;
  sefariaRef: string;
  subtitleEn?: string;
}

export interface DailyTehillimData {
  hebrewDateDisplayHe: string;
  hebrewDateDisplayEn: string;
  hebrewDayNum: number;
  hebrewDayGematria: string;
  hebrewMonthEn: string;
  hebrewMonthHe: string;
  seferNum: 1 | 2 | 3 | 4 | 5;
  seferTitleEn: string;
  seferTitleHe: string;
  rangeLabelEn: string;
  rangeLabelHe: string;
  primarySefariaRef: string;
  is29DayCombinedMonthEnd: boolean;
  chapters: DailyTehillimChapterItem[];
  featuredPasukHe: string;
  featuredPasukEn: string;
  featuredPasukRef: string;
  themeSummary: string;
}

export type RambamCycleTrack = 'three_chapters' | 'one_chapter' | 'sefer_hamitzvot';

export interface SeferHamitzvotItem {
  id: string;
  type: 'aseh' | 'lo_taaseh';
  mitzvahNum: number;
  labelEn: string;
  labelHe: string;
  summary: string;
  biblicalSource: string;
  sefariaRef: string;
}

export interface RambamDailyData {
  hebrewDateEn: string;
  hebrewDateHe: string;
  activeTrack: RambamCycleTrack;
  threeChaptersTitleEn: string;
  threeChaptersTitleHe: string;
  threeChaptersRef: string;
  threeChaptersSummary: string;
  oneChapterTitleEn: string;
  oneChapterTitleHe: string;
  oneChapterRef: string;
  oneChapterSummary: string;
  seferHamitzvotRef: string;
  seferHamitzvotSummary: string;
  seferHamitzvotItems: SeferHamitzvotItem[];
  cycleInfo: string;
}

export interface GeulahMoshiachEntry {
  id: string;
  hebrewDateDisplayEn: string;
  hebrewDateDisplayHe: string;
  themeTitleEn: string;
  themeTitleHe: string;
  propheticQuoteHe: string;
  propheticQuoteEn: string;
  propheticSourceEn: string;
  propheticSourceHe: string;
  propheticSefariaRef: string;
  rambamHalachaHe: string;
  rambamHalachaEn: string;
  rambamSourceEn: string;
  rambamSourceHe: string;
  rambamSefariaRef: string;
  sichotDvarTorah: string;
  dailyMeditation: string;
}

export interface ChayenuSectionItem {
  id:
    | 'chumash'
    | 'tehillim'
    | 'tanya'
    | 'rambam'
    | 'hayom_yom'
    | 'geulah'
    | 'halacha'
    | 'living_times'
    | 'haftarah';
  badge: string;
  titleEn: string;
  titleHe: string;
  subtitleEn: string;
  subtitleHe: string;
  sefariaRef: string;
  quoteHe?: string;
  quoteEn?: string;
  summaryEn: string;
  summaryHe?: string;
  practicalAvodah?: string;
}

export interface ChayenuDailyPackage {
  dateStr: string;
  hebrewDateEn: string;
  hebrewDateHe: string;
  parshaNameEn: string;
  parshaNameHe: string;
  dayOfWeekHebrewName: string;
  aliyahLabelEn: string;
  sections: ChayenuSectionItem[];
  livingWithTimesEssay: {
    titleEn: string;
    titleHe: string;
    parshaEn: string;
    coreIdea: string;
    chassidicInsight: string;
    application: string;
    sefariaRef: string;
  };
  dailyHalachaSnippet: {
    titleEn: string;
    titleHe: string;
    topic: string;
    ruleEn: string;
    sourceEn: string;
    sefariaRef: string;
  };
}

export interface ShiurClassItem {
  id: string;
  title: string;
  hebrewTitle?: string;
  category: 'gemara' | 'chumash' | 'halacha' | 'chassidut' | 'mishnah' | 'custom';
  maggidShiur?: string; // Speaker / Rabbi
  durationMinutes: number;
  sefariaRef?: string;
  isCustom?: boolean;
  notes?: string;
}

export interface DailyShiurLogEntry {
  shiurId: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
}

export type BuiltinWidgetType =
  | 'zmanim'
  | 'jewish_day_clock'
  | 'timeframe_board'
  | 'dedication'
  | 'mini_calendar'
  | 'upcoming_holidays'
  | 'chayenu_daily'
  | 'rambam_daily'
  | 'geulah_moshiach'
  | 'shiurim_tracker'
  | 'hayom_yom'
  | 'daily_tehillim'
  | 'daf_yomi'
  | 'daily_thought'
  | 'prayer_direction'
  | 'daily_minyan'
  | 'weather'
  | 'parsha'
  | 'limud'
  | 'shabbat_prep'
  | 'tzedakah'
  | 'notes'
  | 'world_clocks'
  | 'custom';

export interface HebrewCalendarCell {
  date: Date;
  ymd: string;
  hebrewDayNum: number;
  hebrewDayGematria: string;
  gregorianDayNum: number;
  gregorianMonthShort: string;
  isCurrentHebrewMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isShabbat: boolean;
  isRoshChodesh: boolean;
  specialLabel?: string;
}

export interface HebrewMonthGridData {
  hebrewMonthNameEn: string;
  hebrewMonthNameHe: string;
  hebrewYearEn: string;
  gregorianRangeLabel: string;
  firstDayOfHebrewMonth: Date;
  lastDayOfHebrewMonth: Date;
  cells: HebrewCalendarCell[];
}

export type WidgetSpan = 1 | 2 | 3;

export interface CustomWidgetPayload {
  subType: 'countdown' | 'checklist' | 'links';
  targetDate?: string;
  eventSubtitle?: string;
  items?: { id: string; text: string; done: boolean }[];
  links?: { id: string; label: string; url: string }[];
}

export interface WidgetInstance {
  id: string;
  type: BuiltinWidgetType;
  title: string;
  subtitle?: string;
  span: WidgetSpan;
  visible: boolean;
  customData?: CustomWidgetPayload;
}

export interface TzedakahEntry {
  id: string;
  date: string;
  description: string;
  type: 'income' | 'donation';
  amount: number;
}

export interface RefuahEntry {
  id: string;
  nameHe: string;
  nameEn: string;
  note: string;
}
