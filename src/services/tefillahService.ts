import { parseHebrewDateParts } from './halachaService';

export type NusachOption = 'ashkenaz' | 'sefard' | 'ari' | 'edot_hamizrach';

export interface TefillahNoticeItem {
  id: string;
  category: 'amidah' | 'tachanun' | 'hallel' | 'special' | 'lunar';
  labelEn: string;
  labelHe: string;
  valueEn: string;
  valueHe: string;
  detailEn: string;
  emphasis: 'normal' | 'highlight' | 'omit';
}

export interface DailyTefillahGuide {
  hebrewDayNum: number;
  hebrewMonthEn: string;
  hebrewMonthHe: string;
  isIsrael: boolean;
  nusach: NusachOption;
  specialDayTitleEn?: string;
  specialDayTitleHe?: string;
  gevurot: TefillahNoticeItem;
  barechAleinu: TefillahNoticeItem;
  tachanun: TefillahNoticeItem;
  additionalNotices: TefillahNoticeItem[];
}

export const NUSACH_LABELS: Record<
  NusachOption,
  { en: string; he: string }
> = {
  ashkenaz: { en: 'Nusach Ashkenaz', he: 'נוסח אשכנז' },
  sefard: { en: 'Nusach Sefard', he: 'נוסח ספרד' },
  ari: { en: 'Nusach Ari (Chabad)', he: 'נוסח האריז״ל' },
  edot_hamizrach: { en: 'Edot HaMizrach', he: 'עדות המזרח' },
};

function normalizeMonthKey(monthEn: string): string {
  const m = monthEn.toLowerCase().trim();
  if (m.includes('tishri') || m.includes('tishrei')) return 'tishrei';
  if (m.includes('heshvan') || m.includes('cheshvan')) return 'cheshvan';
  if (m.includes('kislev')) return 'kislev';
  if (m.includes('tevet')) return 'tevet';
  if (m.includes('shevat') || m.includes('shvat')) return 'shevat';
  if (m.includes('adar ii') || m.includes('adar b') || m.includes('adar 2'))
    return 'adar2';
  if (m.includes('adar i') || m.includes('adar a') || m.includes('adar 1'))
    return 'adar1';
  if (m.includes('adar')) return 'adar';
  if (m.includes('nisan') || m.includes('nissan')) return 'nisan';
  if (m.includes('iyar') || m.includes('iyyar')) return 'iyar';
  if (m.includes('sivan')) return 'sivan';
  if (m.includes('tamuz') || m.includes('tammuz')) return 'tammuz';
  if (m.includes('av')) return 'av';
  if (m.includes('elul')) return 'elul';
  return m;
}

function isWinterWindSeason(monthKey: string, day: number): boolean {
  // Mashiv HaRuach U'Morid HaGeshem: 22 Tishrei (Shemini Atzeret) through 15 Nisan (Pesach)
  if (monthKey === 'tishrei') return day >= 22;
  if (
    monthKey === 'cheshvan' ||
    monthKey === 'kislev' ||
    monthKey === 'tevet' ||
    monthKey === 'shevat' ||
    monthKey === 'adar' ||
    monthKey === 'adar1' ||
    monthKey === 'adar2'
  ) {
    return true;
  }
  if (monthKey === 'nisan') return day <= 15;
  return false;
}

function isRainRequestSeason(
  date: Date,
  monthKey: string,
  day: number,
  isIsrael: boolean
): boolean {
  // Ends at Pesach (15 Nisan)
  if (monthKey === 'nisan') return day < 15;
  if (
    monthKey === 'iyar' ||
    monthKey === 'sivan' ||
    monthKey === 'tammuz' ||
    monthKey === 'av' ||
    monthKey === 'elul' ||
    monthKey === 'tishrei'
  ) {
    return false;
  }

  if (isIsrael) {
    if (monthKey === 'cheshvan') return day >= 7;
    return true; // Kislev through Adar
  }

  // Diaspora: begins Maariv of Dec 4 (or Dec 5 if upcoming Feb has 29 days)
  const gregMonth = date.getMonth(); // 0-indexed (11 = Dec)
  const gregDay = date.getDate();
  if (gregMonth === 11) {
    const nextYear = date.getFullYear() + 1;
    const isNextCivilLeap =
      (nextYear % 4 === 0 && nextYear % 100 !== 0) || nextYear % 400 === 0;
    const startDay = isNextCivilLeap ? 5 : 4;
    return gregDay >= startDay;
  }
  // Jan, Feb, Mar, early Apr (before Pesach handled above)
  return gregMonth <= 3;
}

function getOmerDay(monthKey: string, day: number): number | null {
  if (monthKey === 'nisan' && day >= 16) {
    return day - 15; // 16 Nisan = Day 1, 30 Nisan = Day 15
  }
  if (monthKey === 'iyar') {
    return 15 + day; // 1 Iyar = Day 16, 29 Iyar = Day 44
  }
  if (monthKey === 'sivan' && day <= 5) {
    return 44 + day; // 1 Sivan = Day 45, 5 Sivan = Day 49
  }
  return null;
}

export function calculateDailyTefillahGuide(
  date: Date,
  nusach: NusachOption,
  isIsrael: boolean
): DailyTefillahGuide {
  const parts = parseHebrewDateParts(date);
  const monthKey = normalizeMonthKey(parts.monthEn);
  const day = parts.dayNum;
  const dow = date.getDay(); // 0 = Sun, 6 = Shabbat
  const isShabbat = dow === 6;

  // Determine Special Calendar Days
  let specialDayTitleEn: string | undefined;
  let specialDayTitleHe: string | undefined;

  const isRoshChodesh = day === 1 || day === 30;
  const isChanukah =
    (monthKey === 'kislev' && day >= 25) ||
    (monthKey === 'tevet' && day <= 3 && day <= 2); // 25 Kislev to 2 Tevet (or 3 Tevet in short Kislev)
  const isPurim =
    (monthKey === 'adar' || monthKey === 'adar2') && day === 14;
  const isShushanPurim =
    (monthKey === 'adar' || monthKey === 'adar2') && day === 15;
  const isPesach =
    monthKey === 'nisan' &&
    (isIsrael ? day >= 15 && day <= 21 : day >= 15 && day <= 22);
  const isSukkot =
    monthKey === 'tishrei' && day >= 15 && day <= 21;
  const isSheminiAtzeretSimchatTorah =
    monthKey === 'tishrei' && (isIsrael ? day === 22 : day === 22 || day === 23);
  const isShavuot =
    monthKey === 'sivan' && (isIsrael ? day === 6 : day === 6 || day === 7);
  const isRoshHashanah = monthKey === 'tishrei' && (day === 1 || day === 2);
  const isYomKippur = monthKey === 'tishrei' && day === 10;
  const isAseretYemeiTeshuvah = monthKey === 'tishrei' && day >= 1 && day <= 10;
  const isFastDay =
    (monthKey === 'tishrei' && day === 3) ||
    (monthKey === 'tevet' && day === 10) ||
    ((monthKey === 'adar' || monthKey === 'adar2') && day === 13) ||
    (monthKey === 'tammuz' && day === 17) ||
    (monthKey === 'av' && day === 9);

  if (isRoshHashanah) {
    specialDayTitleEn = 'Rosh Hashanah';
    specialDayTitleHe = 'ראש השנה';
  } else if (isYomKippur) {
    specialDayTitleEn = 'Yom Kippur';
    specialDayTitleHe = 'יום כיפור';
  } else if (isSukkot) {
    specialDayTitleEn = day === 21 ? 'Hoshana Rabbah' : 'Sukkot';
    specialDayTitleHe = day === 21 ? 'הושענא רבה' : 'סוכות';
  } else if (isSheminiAtzeretSimchatTorah) {
    specialDayTitleEn = day === 22 ? 'Shemini Atzeret' : 'Simchat Torah';
    specialDayTitleHe = day === 22 ? 'שמיני עצרת' : 'שמחת תורה';
  } else if (isChanukah) {
    specialDayTitleEn = 'Chanukah';
    specialDayTitleHe = 'חנוכה';
  } else if (monthKey === 'shevat' && day === 15) {
    specialDayTitleEn = 'Tu BiShvat';
    specialDayTitleHe = 'ט״ו בשבט';
  } else if (isPurim) {
    specialDayTitleEn = 'Purim';
    specialDayTitleHe = 'פורים';
  } else if (isShushanPurim) {
    specialDayTitleEn = 'Shushan Purim';
    specialDayTitleHe = 'שושן פורים';
  } else if (isPesach) {
    specialDayTitleEn = 'Pesach';
    specialDayTitleHe = 'פסח';
  } else if (monthKey === 'iyar' && day === 14) {
    specialDayTitleEn = 'Pesach Sheni';
    specialDayTitleHe = 'פסח שני';
  } else if (monthKey === 'iyar' && day === 18) {
    specialDayTitleEn = 'Lag BaOmer';
    specialDayTitleHe = 'ל״ג בעומר';
  } else if (isShavuot) {
    specialDayTitleEn = 'Shavuot';
    specialDayTitleHe = 'שבועות';
  } else if (monthKey === 'av' && day === 9) {
    specialDayTitleEn = 'Tisha B’Av';
    specialDayTitleHe = 'תשעה באב';
  } else if (monthKey === 'av' && day === 15) {
    specialDayTitleEn = 'Tu B’Av';
    specialDayTitleHe = 'ט״ו באב';
  } else if (isRoshChodesh) {
    specialDayTitleEn = 'Rosh Chodesh';
    specialDayTitleHe = 'ראש חודש';
  }

  // 1. Gevurot (2nd Bracha of Amidah)
  const winterWind = isWinterWindSeason(monthKey, day);
  const gevurot: TefillahNoticeItem = winterWind
    ? {
        id: 'gevurot',
        category: 'amidah',
        labelEn: '2nd Bracha · Gevurot',
        labelHe: 'ברכת גבורות',
        valueEn: 'Mashiv HaRuach U’Morid HaGeshem',
        valueHe: 'משיב הרוח ומוריד הגשם',
        detailEn: 'Winter season insertion (Shemini Atzeret through Pesach)',
        emphasis: 'highlight',
      }
    : nusach === 'ashkenaz'
    ? {
        id: 'gevurot',
        category: 'amidah',
        labelEn: '2nd Bracha · Gevurot',
        labelHe: 'ברכת גבורות',
        valueEn: 'Omit Mashiv HaRuach',
        valueHe: 'אין אומרים משיב הרוח',
        detailEn: 'Summer season (Nusach Ashkenaz omits Morid HaTal)',
        emphasis: 'normal',
      }
    : {
        id: 'gevurot',
        category: 'amidah',
        labelEn: '2nd Bracha · Gevurot',
        labelHe: 'ברכת גבורות',
        valueEn: 'Morid HaTal',
        valueHe: 'מוריד הטל',
        detailEn: `Summer insertion (${NUSACH_LABELS[nusach].en})`,
        emphasis: 'normal',
      };

  // 2. Barech Aleinu (9th Bracha of Weekday Amidah)
  const askRain = isRainRequestSeason(date, monthKey, day, isIsrael);
  const barechAleinu: TefillahNoticeItem = askRain
    ? {
        id: 'barech_aleinu',
        category: 'amidah',
        labelEn: '9th Bracha · Barech Aleinu',
        labelHe: 'ברכת השנים',
        valueEn:
          nusach === 'edot_hamizrach'
            ? 'Barech Aleinu (Winter Text)'
            : 'V’Tein Tal U’Matar LiVracha',
        valueHe:
          nusach === 'edot_hamizrach'
            ? 'ברך עלינו'
            : 'ותן טל ומטר לברכה',
        detailEn: isIsrael
          ? 'Rain petition active in Israel (7 Cheshvan – Pesach)'
          : 'Rain petition active in Diaspora (Dec 4/5 – Pesach)',
        emphasis: 'highlight',
      }
    : {
        id: 'barech_aleinu',
        category: 'amidah',
        labelEn: '9th Bracha · Barech Aleinu',
        labelHe: 'ברכת השנים',
        valueEn:
          nusach === 'edot_hamizrach'
            ? 'Barecheinu (Summer Text)'
            : 'V’Tein Bracha',
        valueHe:
          nusach === 'edot_hamizrach' ? 'ברכנו' : 'ותן ברכה',
        detailEn: 'Summer text recited in weekday Shemoneh Esrei',
        emphasis: 'normal',
      };

  // 3. Tachanun Calculation
  let omitTachanunReasonEn: string | null = null;
  let omitTachanunReasonHe: string | null = null;

  if (isShabbat) {
    omitTachanunReasonEn = 'Shabbat Kodesh';
    omitTachanunReasonHe = 'שבת קודש';
  } else if (isRoshChodesh) {
    omitTachanunReasonEn = 'Rosh Chodesh';
    omitTachanunReasonHe = 'ראש חודש';
  } else if (monthKey === 'nisan') {
    omitTachanunReasonEn = 'Entire month of Nisan';
    omitTachanunReasonHe = 'כל חודש ניסן';
  } else if (monthKey === 'tishrei' && day >= 9) {
    omitTachanunReasonEn = 'Erev Yom Kippur through end of Tishrei';
    omitTachanunReasonHe = 'מערב יו״כ עד סוף תשרי';
  } else if (isRoshHashanah) {
    omitTachanunReasonEn = 'Rosh Hashanah';
    omitTachanunReasonHe = 'ראש השנה';
  } else if (isChanukah) {
    omitTachanunReasonEn = 'Chanukah';
    omitTachanunReasonHe = 'ימי החנוכה';
  } else if (monthKey === 'shevat' && day === 15) {
    omitTachanunReasonEn = 'Tu BiShvat';
    omitTachanunReasonHe = 'ט״ו בשבט';
  } else if (isPurim || isShushanPurim) {
    omitTachanunReasonEn = isPurim ? 'Purim' : 'Shushan Purim';
    omitTachanunReasonHe = isPurim ? 'פורים' : 'שושן פורים';
  } else if (monthKey === 'adar1' && (day === 14 || day === 15)) {
    omitTachanunReasonEn = 'Purim Katan';
    omitTachanunReasonHe = 'פורים קטן';
  } else if (monthKey === 'iyar' && day === 14) {
    omitTachanunReasonEn = 'Pesach Sheni';
    omitTachanunReasonHe = 'פסח שני';
  } else if (monthKey === 'iyar' && day === 18) {
    omitTachanunReasonEn = 'Lag BaOmer';
    omitTachanunReasonHe = 'ל״ג בעומר';
  } else if (monthKey === 'sivan' && day <= 12) {
    omitTachanunReasonEn = '1–12 Sivan (Shavuot & Tashlumin)';
    omitTachanunReasonHe = 'א׳–י״ב בסיוון';
  } else if (monthKey === 'av' && (day === 9 || day === 15)) {
    omitTachanunReasonEn = day === 9 ? 'Tisha B’Av' : 'Tu B’Av';
    omitTachanunReasonHe = day === 9 ? 'תשעה באב' : 'ט״ו באב';
  } else if (monthKey === 'elul' && day === 29) {
    omitTachanunReasonEn = 'Erev Rosh Hashanah';
    omitTachanunReasonHe = 'ערב ראש השנה';
  }

  const isErevShabbat = dow === 5;
  const tachanun: TefillahNoticeItem = omitTachanunReasonEn
    ? {
        id: 'tachanun',
        category: 'tachanun',
        labelEn: 'Tachanun',
        labelHe: 'תחנון',
        valueEn: 'No Tachanun Today',
        valueHe: 'אין אומרים תחנון',
        detailEn: `${omitTachanunReasonEn} · ${omitTachanunReasonHe}`,
        emphasis: 'omit',
      }
    : {
        id: 'tachanun',
        category: 'tachanun',
        labelEn: 'Tachanun',
        labelHe: 'תחנון',
        valueEn: isErevShabbat
          ? 'Shacharit Only (Omit at Mincha)'
          : 'Recited at Shacharit & Mincha',
        valueHe: isErevShabbat
          ? 'שחרית בלבד (אין במנחה)'
          : 'אומרים תחנון',
        detailEn: isErevShabbat
          ? 'Omit Tachanun at Friday Mincha before Shabbat'
          : dow === 1 || dow === 4
          ? 'Long Tachanun (Vehu Rachum) at Shacharit'
          : 'Standard weekday Tachanun',
        emphasis: 'normal',
      };

  // 4. Additional Dynamic Liturgical Notices
  const additionalNotices: TefillahNoticeItem[] = [];

  if (
    isRoshChodesh ||
    isPesach ||
    isSukkot ||
    isSheminiAtzeretSimchatTorah ||
    isShavuot
  ) {
    additionalNotices.push({
      id: 'yaaleh_vyavo',
      category: 'special',
      labelEn: 'Amidah & Birkat HaMazon',
      labelHe: 'תפילה וברכת המזון',
      valueEn: 'Ya’aleh V’Yavo',
      valueHe: 'יעלה ויבוא',
      detailEn: `Recite Ya’aleh V’Yavo for ${specialDayTitleEn || 'Rosh Chodesh'}`,
      emphasis: 'highlight',
    });
  }

  if (isChanukah || isPurim) {
    additionalNotices.push({
      id: 'al_hanisim',
      category: 'special',
      labelEn: 'Modim & Birkat HaMazon',
      labelHe: 'מודים וברכת המזון',
      valueEn: `Al HaNisim (${isChanukah ? 'Chanukah' : 'Purim'})`,
      valueHe: `על הניסים (${isChanukah ? 'חנוכה' : 'פורים'})`,
      detailEn: 'Recite in Shemoneh Esrei and Grace After Meals',
      emphasis: 'highlight',
    });
  }

  if (isChanukah || isSukkot || isSheminiAtzeretSimchatTorah || isShavuot || (monthKey === 'nisan' && (day === 15 || (!isIsrael && day === 16)))) {
    additionalNotices.push({
      id: 'hallel_full',
      category: 'hallel',
      labelEn: 'Hallel',
      labelHe: 'הלל',
      valueEn: 'Full Hallel (Hallel Shalem)',
      valueHe: 'הלל שלם בברכה',
      detailEn: `Recite complete Hallel with blessings for ${specialDayTitleEn}`,
      emphasis: 'highlight',
    });
  } else if (isRoshChodesh || isPesach) {
    additionalNotices.push({
      id: 'hallel_half',
      category: 'hallel',
      labelEn: 'Hallel',
      labelHe: 'הלל',
      valueEn: 'Half Hallel (Chatzi Hallel)',
      valueHe: 'חצי הלל',
      detailEn: isRoshChodesh
        ? 'Recite Half Hallel for Rosh Chodesh'
        : 'Recite Half Hallel for Chol HaMoed / final days of Pesach',
      emphasis: 'highlight',
    });
  }

  if (isAseretYemeiTeshuvah && !isShabbat && !isYomKippur) {
    additionalNotices.push({
      id: 'aseret_yemei',
      category: 'special',
      labelEn: 'Ten Days of Repentance',
      labelHe: 'עשרת ימי תשובה',
      valueEn: 'HaMelech HaKadosh · Zochreinu',
      valueHe: 'המלך הקדוש · זכרנו לחיים',
      detailEn: 'Include seasonal Amidah insertions & Avinu Malkeinu',
      emphasis: 'highlight',
    });
  }

  if (isFastDay) {
    additionalNotices.push({
      id: 'aneinu',
      category: 'special',
      labelEn: 'Public Fast Day',
      labelHe: 'תענית ציבור',
      valueEn: 'Aneinu · Selichot',
      valueHe: 'עננו · סליחות',
      detailEn: 'Recite Aneinu in Shemoneh Esrei (when fasting)',
      emphasis: 'highlight',
    });
  }

  const omerDay = getOmerDay(monthKey, day);
  if (omerDay !== null) {
    const weeks = Math.floor(omerDay / 7);
    const remDays = omerDay % 7;
    additionalNotices.push({
      id: 'sefirat_haomer',
      category: 'special',
      labelEn: 'Sefirat HaOmer',
      labelHe: 'ספירת העומר',
      valueEn: `Day ${omerDay} of the Omer`,
      valueHe: `יום ${omerDay} לעומר`,
      detailEn:
        weeks > 0
          ? `${weeks} week${weeks > 1 ? 's' : ''}${
              remDays > 0 ? ` and ${remDays} day${remDays > 1 ? 's' : ''}` : ''
            }`
          : `${omerDay} day${omerDay > 1 ? 's' : ''} of the Omer`,
      emphasis: 'highlight',
    });
  }

  // Kiddush Levana Window (typically Hebrew days 3–14, or 7–14 Ashkenaz/Chabad)
  const kiddushLevanaStart = nusach === 'edot_hamizrach' ? 7 : 3;
  const isKiddushLevanaWindow =
    day >= kiddushLevanaStart &&
    day <= 14 &&
    !(monthKey === 'tishrei' && day < 10) &&
    !(monthKey === 'av' && day < 10);

  if (isKiddushLevanaWindow) {
    additionalNotices.push({
      id: 'kiddush_levana',
      category: 'lunar',
      labelEn: 'Kiddush Levana',
      labelHe: 'קידוש לבנה',
      valueEn: 'Kiddush Levana Window Active',
      valueHe: 'זמן קידוש לבנה',
      detailEn: `Hebrew day ${day} · Available on clear nights through the 14th of ${parts.monthEn}`,
      emphasis: 'normal',
    });
  }

  return {
    hebrewDayNum: day,
    hebrewMonthEn: parts.monthEn,
    hebrewMonthHe: parts.monthHe,
    isIsrael,
    nusach,
    specialDayTitleEn,
    specialDayTitleHe,
    gevurot,
    barechAleinu,
    tachanun,
    additionalNotices,
  };
}
