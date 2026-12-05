export interface MisriDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..30
  monthName: string;
  monthShortName: string;
  monthArabicName: string;
  arabicDay: string;
  arabicYear: string;
  isKabisa: boolean;
}

export interface GregorianDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  isoDate: string; // YYYY-MM-DD
  weekday: number; // 0 (Sun) .. 6 (Sat)
  monthName: string;
  monthShortName: string;
}

export interface CalendarDayCell {
  isoDate: string; // YYYY-MM-DD
  weekday: number; // 0..6
  gregorian: GregorianDateParts;
  misri: MisriDate;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export const MISRI_MONTHS: ReadonlyArray<{
  number: number;
  name: string;
  shortName: string;
  arabicName: string;
}> = [
  { number: 1, name: 'Muharram al-Haraam', shortName: 'Muharram', arabicName: 'محرم الحرام' },
  { number: 2, name: 'Safar al-Muzaffar', shortName: 'Safar', arabicName: 'صفر المظفر' },
  { number: 3, name: 'Rabi al-Awwal', shortName: 'Rabi I', arabicName: 'ربيع الأول' },
  { number: 4, name: 'Rabi al-Akhar', shortName: 'Rabi II', arabicName: 'ربيع الآخر' },
  { number: 5, name: 'Jumada al-Ula', shortName: 'Jumada I', arabicName: 'جمادى الأولى' },
  { number: 6, name: 'Jumada al-Ukhra', shortName: 'Jumada II', arabicName: 'جمادى الأخرى' },
  { number: 7, name: 'Rajab al-Asab', shortName: 'Rajab', arabicName: 'رجب الأصب' },
  { number: 8, name: 'Shabaan al-Karim', shortName: 'Shabaan', arabicName: 'شعبان الكريم' },
  { number: 9, name: 'Ramadaan al-Moazzam', shortName: 'Ramadaan', arabicName: 'رمضان المعظم' },
  { number: 10, name: 'Shawwal al-Mukarram', shortName: 'Shawwal', arabicName: 'شوال المكرم' },
  { number: 11, name: 'Zilqadah al-Haraam', shortName: 'Zilqadah', arabicName: 'ذو القعدة الحرام' },
  { number: 12, name: 'Zilhajj al-Haraam', shortName: 'Zilhajj', arabicName: 'ذو الحجة الحرام' },
];

export const GREGORIAN_MONTHS: ReadonlyArray<{
  number: number;
  name: string;
  shortName: string;
}> = [
  { number: 1, name: 'January', shortName: 'Jan' },
  { number: 2, name: 'February', shortName: 'Feb' },
  { number: 3, name: 'March', shortName: 'Mar' },
  { number: 4, name: 'April', shortName: 'Apr' },
  { number: 5, name: 'May', shortName: 'May' },
  { number: 6, name: 'June', shortName: 'Jun' },
  { number: 7, name: 'July', shortName: 'Jul' },
  { number: 8, name: 'August', shortName: 'Aug' },
  { number: 9, name: 'September', shortName: 'Sep' },
  { number: 10, name: 'October', shortName: 'Oct' },
  { number: 11, name: 'November', shortName: 'Nov' },
  { number: 12, name: 'December', shortName: 'Dec' },
];

export const WEEKDAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

// Fatemi / Misri 30-year cycle Kabisa (leap) remainders
const KABISA_REMAINDERS = [2, 5, 8, 10, 13, 16, 19, 21, 24, 27, 29] as const;
const MISRI_EPOCH_JDN = 1948439; // 1 Muharram 1 AH (Thursday, July 15, 622 Julian)
const DAYS_PER_30_YEAR_CYCLE = 10631; // 30 * 354 + 11

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

export function toArabicIndic(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[Number(d)]);
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseIsoDate(isoDate: string): { year: number; month: number; day: number } {
  const [y, m, d] = isoDate.split('T')[0].split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function getTodayIsoDate(): string {
  const now = new Date();
  return formatIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function isKabisaYear(hijriYear: number): boolean {
  const rem = ((hijriYear % 30) + 30) % 30;
  return (KABISA_REMAINDERS as readonly number[]).includes(rem);
}

export function getMisriMonthDays(hijriYear: number, hijriMonth: number): number {
  if (hijriMonth < 1 || hijriMonth > 12) {
    throw new RangeError(`Invalid Misri month: ${hijriMonth}`);
  }
  if (hijriMonth === 12) {
    return isKabisaYear(hijriYear) ? 30 : 29;
  }
  return hijriMonth % 2 === 1 ? 30 : 29;
}

export function getGregorianMonthDays(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function misriDaysBeforeYear(hijriYear: number): number {
  const prev = hijriYear - 1;
  const cycles = Math.floor(prev / 30);
  const rem = ((prev % 30) + 30) % 30;
  let days = cycles * DAYS_PER_30_YEAR_CYCLE + rem * 354;
  for (const k of KABISA_REMAINDERS) {
    if (rem >= k) {
      days += 1;
    }
  }
  return days;
}

export function misriToJdn(year: number, month: number, day: number): number {
  return MISRI_EPOCH_JDN + misriDaysBeforeYear(year) + Math.ceil((month - 1) * 29.5) + (day - 1);
}

export function jdnToMisri(jdn: number): MisriDate {
  const daysSinceEpoch = jdn - MISRI_EPOCH_JDN;
  const cycles = Math.floor(daysSinceEpoch / DAYS_PER_30_YEAR_CYCLE);
  let remaining = daysSinceEpoch - cycles * DAYS_PER_30_YEAR_CYCLE;

  let yearInCycle = 1;
  while (yearInCycle <= 30) {
    const yearLen = (KABISA_REMAINDERS as readonly number[]).includes(yearInCycle % 30) ? 355 : 354;
    if (remaining < yearLen) {
      break;
    }
    remaining -= yearLen;
    yearInCycle += 1;
  }

  const year = cycles * 30 + yearInCycle;
  let month = 1;
  while (month <= 12) {
    const mDays = getMisriMonthDays(year, month);
    if (remaining < mDays) {
      break;
    }
    remaining -= mDays;
    month += 1;
  }

  const day = remaining + 1;
  const meta = MISRI_MONTHS[month - 1];
  return {
    year,
    month,
    day,
    monthName: meta.name,
    monthShortName: meta.shortName,
    monthArabicName: meta.arabicName,
    arabicDay: toArabicIndic(day),
    arabicYear: toArabicIndic(year),
    isKabisa: isKabisaYear(year),
  };
}

export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): GregorianDateParts {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);

  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  const weekday = (jdn + 1) % 7;
  const meta = GREGORIAN_MONTHS[month - 1];

  return {
    year,
    month,
    day,
    isoDate: formatIsoDate(year, month, day),
    weekday,
    monthName: meta.name,
    monthShortName: meta.shortName,
  };
}

export function gregorianToMisri(input: Date | string): MisriDate {
  if (typeof input === 'string') {
    const { year, month, day } = parseIsoDate(input);
    return jdnToMisri(gregorianToJdn(year, month, day));
  }
  return jdnToMisri(
    gregorianToJdn(input.getFullYear(), input.getMonth() + 1, input.getDate()),
  );
}

export function misriToGregorian(year: number, month: number, day: number): GregorianDateParts {
  const safeDay = Math.min(day, getMisriMonthDays(year, month));
  return jdnToGregorian(misriToJdn(year, month, safeDay));
}

export function buildMisriMonthGrid(
  hijriYear: number,
  hijriMonth: number,
  todayIso: string = getTodayIsoDate(),
): CalendarDayCell[] {
  const firstJdn = misriToJdn(hijriYear, hijriMonth, 1);
  const firstWeekday = (firstJdn + 1) % 7; // 0 = Sun
  const totalMonthDays = getMisriMonthDays(hijriYear, hijriMonth);
  const totalCells = Math.ceil((firstWeekday + totalMonthDays) / 7) * 7;
  const startJdn = firstJdn - firstWeekday;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const jdn = startJdn + i;
    const gregorian = jdnToGregorian(jdn);
    const misri = jdnToMisri(jdn);
    cells.push({
      isoDate: gregorian.isoDate,
      weekday: gregorian.weekday,
      gregorian,
      misri,
      isCurrentMonth: misri.year === hijriYear && misri.month === hijriMonth,
      isToday: gregorian.isoDate === todayIso,
    });
  }
  return cells;
}

export function buildGregorianMonthGrid(
  gregYear: number,
  gregMonth: number,
  todayIso: string = getTodayIsoDate(),
): CalendarDayCell[] {
  const firstJdn = gregorianToJdn(gregYear, gregMonth, 1);
  const firstWeekday = (firstJdn + 1) % 7;
  const totalMonthDays = getGregorianMonthDays(gregYear, gregMonth);
  const totalCells = Math.ceil((firstWeekday + totalMonthDays) / 7) * 7;
  const startJdn = firstJdn - firstWeekday;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const jdn = startJdn + i;
    const gregorian = jdnToGregorian(jdn);
    const misri = jdnToMisri(jdn);
    cells.push({
      isoDate: gregorian.isoDate,
      weekday: gregorian.weekday,
      gregorian,
      misri,
      isCurrentMonth: gregorian.year === gregYear && gregorian.month === gregMonth,
      isToday: gregorian.isoDate === todayIso,
    });
  }
  return cells;
}

export function buildWeekRowForDate(
  isoDate: string,
  activeMode: 'MISRI' | 'GREGORIAN',
  todayIso: string = getTodayIsoDate(),
): CalendarDayCell[] {
  const { year, month, day } = parseIsoDate(isoDate);
  const targetJdn = gregorianToJdn(year, month, day);
  const targetMisri = jdnToMisri(targetJdn);
  const weekday = (targetJdn + 1) % 7;
  const sundayJdn = targetJdn - weekday;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 7; i++) {
    const jdn = sundayJdn + i;
    const gregorian = jdnToGregorian(jdn);
    const misri = jdnToMisri(jdn);
    cells.push({
      isoDate: gregorian.isoDate,
      weekday: gregorian.weekday,
      gregorian,
      misri,
      isCurrentMonth:
        activeMode === 'MISRI'
          ? misri.year === targetMisri.year && misri.month === targetMisri.month
          : gregorian.year === year && gregorian.month === month,
      isToday: gregorian.isoDate === todayIso,
    });
  }
  return cells;
}
