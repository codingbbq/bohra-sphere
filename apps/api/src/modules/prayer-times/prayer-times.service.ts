import { Injectable } from '@nestjs/common';
import {
  DailyPrayerTimesResponse,
  SalatName,
} from '@bohra-sphere/shared-types';

@Injectable()
export class PrayerTimesService {
  // Skeleton implementation of Fatemi prayer calculation & Hijri bridge
  calculateDailySchedule(
    latitude: number,
    longitude: number,
    dateString?: string,
  ): DailyPrayerTimesResponse {
    const targetDate = dateString ? new Date(dateString) : new Date();

    // Mock/Baseline Fatemi timings for initial scaffold
    const timings = [
      { name: SalatName.FAJR, time: '05:32', isCompleted: false },
      { name: SalatName.SUNRISE, time: '06:48', isCompleted: false },
      { name: SalatName.ZOHR, time: '12:42', isCompleted: false },
      { name: SalatName.ASR, time: '16:05', isCompleted: false },
      { name: SalatName.MAGHRIB, time: '18:35', isCompleted: false },
      { name: SalatName.ISHA, time: '19:48', isCompleted: false },
      { name: SalatName.NISF_AL_LAYL, time: '00:08', isCompleted: false },
    ];

    return {
      date: targetDate.toISOString().split('T')[0],
      gregorianDate: targetDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      hijriDate: {
        day: 28,
        month: 5,
        monthName: 'Jumada al-Awwal',
        year: 1448,
      },
      location: {
        latitude,
        longitude,
        cityName: 'Auto-detected',
      },
      nextSalat: {
        name: SalatName.MAGHRIB,
        time: '18:35',
        countdownMinutes: 45,
      },
      timings,
      upcomingEvents: [
        {
          id: 'event-1',
          title: 'Milad Mubarak Imam uz Zaman SA',
          dateHijri: '4 Jumada al-Ukhra 1448',
          dateGregorian: '2026-11-24',
          category: 'MILAD',
          description: 'Milad of 21st Imam al-Tayyib SA',
        },
      ],
    };
  }
}
