import { parseIsoDate } from './misri-calendar.js';

export enum SalatName {
  SIHORI = 'SIHORI',
  FAJR = 'FAJR',
  SUNRISE = 'SUNRISE',
  ZOHR = 'ZOHR',
  ASR = 'ASR',
  MAGHRIB = 'MAGHRIB',
  ISHA = 'ISHA',
  NISF_AL_LAYL = 'NISF_AL_LAYL',
}

export interface PrayerTimeSlot {
  name: SalatName;
  label: string;
  time: string; // HH:mm (24h)
  time12h: string; // e.g., 5:32 AM
  minutesFromMidnight: number;
  isCurrent?: boolean;
  isCompleted?: boolean;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function normalizeMinutes(mins: number): number {
  return ((Math.round(mins) % 1440) + 1440) % 1440;
}

function formatTime24(mins: number): string {
  const m = normalizeMinutes(mins);
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${hh < 10 ? '0' : ''}${hh}:${mm < 10 ? '0' : ''}${mm}`;
}

function formatTime12(mins: number): string {
  const m = normalizeMinutes(mins);
  const hh24 = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = hh24 >= 12 ? 'PM' : 'AM';
  const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
  return `${hh12}:${mm < 10 ? '0' : ''}${mm} ${suffix}`;
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 0);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000);
}

/**
 * Astronomical Fatemi prayer time calculator using solar noon (Zawal),
 * Sunrise/Sunset (zenith 90.833°), and proportional 12-ghari day/night intervals.
 */
export function calculateFatemiTimings(
  latitude: number,
  longitude: number,
  isoDate: string,
  timezoneOffsetHours?: number,
  nowMinutesFromMidnight?: number,
): {
  slots: PrayerTimeSlot[];
  nextSalat: { name: SalatName; label: string; time: string; time12h: string; countdownMinutes: number };
} {
  const { year, month, day } = parseIsoDate(isoDate);
  const doy = dayOfYear(year, month, day);

  // Estimate timezone offset from longitude if not explicitly passed (with India 19.07, 72.87 -> +5.5 detection)
  let tzHours = timezoneOffsetHours;
  if (tzHours === undefined) {
    if (latitude >= 6 && latitude <= 36 && longitude >= 68 && longitude <= 97) {
      tzHours = 5.5;
    } else {
      tzHours = Math.round(longitude / 15);
    }
  }

  // Fractional year (radians)
  const gamma = ((2 * Math.PI) / 365) * (doy - 1 + 0.5);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = latitude * DEG_TO_RAD;
  const zenithRad = 90.833 * DEG_TO_RAD;
  const cosHa =
    (Math.cos(zenithRad) - Math.sin(latRad) * Math.sin(decl)) /
    (Math.cos(latRad) * Math.cos(decl));

  const clampedCosHa = Math.max(-0.99, Math.min(0.99, cosHa));
  const haDeg = Math.acos(clampedCosHa) * RAD_TO_DEG;

  // Solar noon (Zawal) in local minutes from midnight
  const zawal = 720 - 4 * longitude - eqTime + tzHours * 60;
  const halfDay = 4 * haDeg;
  const sunrise = zawal - halfDay;
  const sunset = zawal + halfDay;

  // Fatemi proportional gharis (12 day gharis, 12 night gharis)
  const dayDuration = sunset - sunrise;
  const nightDuration = 1440 - dayDuration;
  const dayGhari = dayDuration / 12;
  const nightGhari = nightDuration / 12;

  const sihori = sunrise - nightGhari * 1.25 - 10; // ~75 min before sunrise (safe Sihori cutoff)
  const fajr = sunrise - nightGhari * 1.25;
  const zohr = zawal;
  const asr = zawal + 2 * dayGhari;
  const maghrib = sunset;
  const isha = sunset + nightGhari;
  const nisfAlLayl = sunset + 6 * nightGhari;

  const rawSlots: Array<{ name: SalatName; label: string; mins: number }> = [
    { name: SalatName.SIHORI, label: 'Sihori', mins: sihori },
    { name: SalatName.FAJR, label: 'Fajr', mins: fajr },
    { name: SalatName.SUNRISE, label: 'Sunrise', mins: sunrise },
    { name: SalatName.ZOHR, label: 'Zohr', mins: zohr },
    { name: SalatName.ASR, label: 'Asr', mins: asr },
    { name: SalatName.MAGHRIB, label: 'Maghrib', mins: maghrib },
    { name: SalatName.ISHA, label: 'Isha', mins: isha },
    { name: SalatName.NISF_AL_LAYL, label: 'Nisf al-Layl', mins: nisfAlLayl },
  ];

  const now = new Date();
  const currentMins =
    nowMinutesFromMidnight !== undefined
      ? nowMinutesFromMidnight
      : now.getHours() * 60 + now.getMinutes();

  // Determine next main obligatory/tracked slot
  const obligatoryOrder: SalatName[] = [
    SalatName.FAJR,
    SalatName.ZOHR,
    SalatName.ASR,
    SalatName.MAGHRIB,
    SalatName.ISHA,
  ];

  let nextIdx = rawSlots.findIndex(
    (s) => obligatoryOrder.includes(s.name) && normalizeMinutes(s.mins) > currentMins,
  );
  let wrapsTomorrow = false;
  if (nextIdx === -1) {
    nextIdx = rawSlots.findIndex((s) => s.name === SalatName.FAJR);
    wrapsTomorrow = true;
  }

  const nextRaw = rawSlots[nextIdx];
  const nextNorm = normalizeMinutes(nextRaw.mins);
  const countdownMinutes = wrapsTomorrow
    ? 1440 - currentMins + nextNorm
    : Math.max(1, nextNorm - currentMins);

  const slots: PrayerTimeSlot[] = rawSlots.map((s, idx) => ({
    name: s.name,
    label: s.label,
    time: formatTime24(s.mins),
    time12h: formatTime12(s.mins),
    minutesFromMidnight: normalizeMinutes(s.mins),
    isCurrent: idx === nextIdx,
    isCompleted: false,
  }));

  return {
    slots,
    nextSalat: {
      name: nextRaw.name,
      label: nextRaw.label,
      time: formatTime24(nextRaw.mins),
      time12h: formatTime12(nextRaw.mins),
      countdownMinutes,
    },
  };
}
