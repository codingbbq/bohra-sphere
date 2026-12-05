import { Injectable } from '@nestjs/common';
import {
  BohraEvent,
  calculateFatemiTimings,
  DailyPrayerTimesResponse,
  getTodayIsoDate,
  gregorianToMisri,
  jdnToGregorian,
  jdnToMisri,
  gregorianToJdn,
  parseIsoDate,
  getSystemMiqaatsForMisriDay,
} from '@bohra-sphere/shared-types';

@Injectable()
export class PrayerTimesService {
  calculateDailySchedule(
    latitude: number,
    longitude: number,
    dateString?: string,
  ): DailyPrayerTimesResponse {
    const isoDate = dateString ? dateString.split('T')[0] : getTodayIsoDate();
    const { year, month, day } = parseIsoDate(isoDate);
    const misri = gregorianToMisri(isoDate);
    const { slots, nextSalat } = calculateFatemiTimings(latitude, longitude, isoDate);

    const targetDateObj = new Date(Date.UTC(year, month - 1, day));
    const gregorianFormatted = targetDateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });

    // Gather upcoming major/significant Miqaats over next 45 days
    const startJdn = gregorianToJdn(year, month, day);
    const upcomingEvents: BohraEvent[] = [];
    for (let offset = 0; offset <= 45 && upcomingEvents.length < 5; offset++) {
      const dJdn = startJdn + offset;
      const dMisri = jdnToMisri(dJdn);
      const dGreg = jdnToGregorian(dJdn);
      const matches = getSystemMiqaatsForMisriDay(dMisri.month, dMisri.day, false);
      for (const m of matches) {
        upcomingEvents.push({
          id: `${m.slug}-${dMisri.year}`,
          title: m.title,
          dateHijri: `${dMisri.day} ${dMisri.monthName} ${dMisri.year}H`,
          dateGregorian: dGreg.isoDate,
          category: m.category,
          importance: m.importance,
          description: m.subtitle,
        });
      }
    }

    return {
      date: isoDate,
      gregorianDate: gregorianFormatted,
      hijriDate: {
        day: misri.day,
        arabicDay: misri.arabicDay,
        month: misri.month,
        monthName: misri.monthName,
        monthShortName: misri.monthShortName,
        year: misri.year,
        arabicYear: misri.arabicYear,
      },
      location: {
        latitude,
        longitude,
        cityName:
          Math.abs(latitude - 19.076) < 0.5 && Math.abs(longitude - 72.8777) < 0.5
            ? 'Mumbai, India'
            : 'Selected Location',
      },
      nextSalat: {
        name: nextSalat.name,
        label: nextSalat.label,
        time: nextSalat.time,
        time12h: nextSalat.time12h,
        countdownMinutes: nextSalat.countdownMinutes,
      },
      timings: slots,
      upcomingEvents,
    };
  }
}
