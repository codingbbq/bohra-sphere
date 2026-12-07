import { createRequire } from 'node:module';
import { randomBytes, scryptSync } from 'node:crypto';
const require = createRequire(import.meta.url);

const { PrismaClient } = require('@prisma/client');
const {
  SYSTEM_MIQAATS,
  DEFAULT_FEATURE_FLAGS,
  WORLDWIDE_ZIYARATS,
  gregorianToMisri,
} = require('../../shared-types/dist/index.js');

function hashAdminPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Bohra Sphere PostgreSQL database...');

  // 0. Seed Initial Super Admin & Feature Flags
  const seedEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@bohrasphere.com').trim().toLowerCase();
  const seedPassword = process.env.ADMIN_SEED_PASSWORD || 'ChangeMe123!';
  const seedName = process.env.ADMIN_SEED_NAME || 'Bohra Sphere Super Admin';

  await prisma.adminAccount.upsert({
    where: { email: seedEmail },
    update: {},
    create: {
      email: seedEmail,
      passwordHash: hashAdminPassword(seedPassword),
      displayName: seedName,
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  });
  console.log(`✅ Ensured Super Admin account (${seedEmail})`);

  for (const flag of DEFAULT_FEATURE_FLAGS) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: {
        label: flag.label,
        hasBottomTab: flag.hasBottomTab,
        sortOrder: flag.sortOrder,
      },
      create: {
        key: flag.key,
        label: flag.label,
        description: flag.description,
        zone: flag.zone,
        state: flag.state,
        showOnHome: flag.showOnHome,
        hasBottomTab: flag.hasBottomTab,
        maintenanceMessage: flag.maintenanceMessage ?? null,
        sortOrder: flag.sortOrder,
      },
    });
  }
  console.log(`✅ Upserted ${DEFAULT_FEATURE_FLAGS.length} Feature Flags`);

  // 0b. Seed Worldwide Ziyarat Sites
  for (let idx = 0; idx < WORLDWIDE_ZIYARATS.length; idx++) {
    const site = WORLDWIDE_ZIYARATS[idx];
    await prisma.ziyaratSiteRecord.upsert({
      where: { slug: site.slug },
      update: {},
      create: {
        id: site.id,
        slug: site.slug,
        name: site.name,
        subtitle: site.subtitle,
        personalities: [...site.personalities],
        region: site.region,
        city: site.city,
        stateOrProvince: site.stateOrProvince,
        country: site.country,
        latitude: site.latitude,
        longitude: site.longitude,
        geofenceRadiusMeters: site.geofenceRadiusMeters ?? 200,
        urusHijriMonth: site.urusHijriMonth,
        urusHijriDay: site.urusHijriDay,
        urusTitle: site.urusTitle,
        syncUrusToCalendar: true,
        heroImages: [...site.heroImages],
        accentColor: site.accentColor,
        architecturalNote: site.architecturalNote,
        history: site.history,
        didYouKnow: [...site.didYouKnow],
        amenities: [...site.amenities],
        visitingHours: site.visitingHours,
        noorPointsReward: site.noorPointsReward,
        isFeatured: Boolean(site.isFeatured),
        isActive: true,
        sortOrder: idx + 1,
      },
    });
  }
  console.log(`✅ Upserted ${WORLDWIDE_ZIYARATS.length} Worldwide Ziyarat sites`);

  // 1. Seed System Miqaats (preserve admin edits on update)
  for (const miqaat of SYSTEM_MIQAATS) {
    await prisma.systemMiqaat.upsert({
      where: { slug: miqaat.slug },
      update: {},
      create: {
        slug: miqaat.slug,
        hijriMonth: miqaat.hijriMonth,
        hijriDay: miqaat.hijriDay,
        title: miqaat.title,
        subtitle: miqaat.subtitle ?? null,
        category: miqaat.category,
        importance: miqaat.importance,
        isActive: true,
      },
    });
  }
  console.log(`✅ Upserted ${SYSTEM_MIQAATS.length} System Miqaats`);

  // 2. Seed Default Tasbeeh Catalog if empty
  const existingTasbeehCount = await prisma.tasbeehCatalog.count();
  if (existingTasbeehCount === 0) {
    await prisma.tasbeehCatalog.createMany({
      data: [
        {
          title: 'Salawat ala Muhammad wa Aale Muhammad',
          transliteration: 'Allahumma salle ala Muhammadin wa Aale Muhammad',
          arabicText: 'اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ',
          meaning: 'O Allah, send blessings upon Muhammad and the family of Muhammad',
          recommendedCount: 100,
          occasion: 'DAILY',
          estimatedSeconds: 300,
          isFeatured: true,
        },
        {
          title: 'Tasbeeh az-Zahra SA',
          transliteration: 'Allahu Akbar (34x), Alhamdulillah (33x), Subhanallah (33x)',
          arabicText: 'اللهُ أَكْبَرُ • الحَمْدُ لِلَّهِ • سُبْحَانَ اللَّهِ',
          meaning: 'Allah is the Greatest, All Praise is due to Allah, Glory be to Allah',
          recommendedCount: 100,
          occasion: 'DAILY',
          estimatedSeconds: 360,
          isFeatured: false,
        },
        {
          title: 'Ya Ali Madad',
          transliteration: 'Ya Ali Madad',
          arabicText: 'يَا عَلِيُّ مَدَدْ',
          meaning: 'O Ali, help and support us',
          recommendedCount: 110,
          occasion: 'GENERAL',
          estimatedSeconds: 240,
          isFeatured: false,
        },
        {
          title: 'Ya Husain',
          transliteration: 'Ya Husain',
          arabicText: 'يَا حُسَيْنُ',
          meaning: 'O Husain',
          recommendedCount: 128,
          occasion: 'MUHARRAM',
          estimatedSeconds: 300,
          isFeatured: false,
        },
      ],
    });
    console.log('✅ Seeded initial TasbeehCatalog');
  }

  // 3. Seed Qaiyaam Sharif Record & Noor Trail if empty
  const existingQaiyaam = await prisma.qaiyaamRecord.count();
  if (existingQaiyaam === 0) {
    await prisma.qaiyaamRecord.createMany({
      data: [
        {
          currentCity: 'Mumbai',
          country: 'India',
          arrivedDate: new Date('2026-11-28T00:00:00.000Z'),
          programSubtitle: 'Saifee Masjid Waaz Mubarak programme',
          verifiedByAdmin: true,
          upcomingSchedule: 'Next: Waaz Mubarak · Saifee Masjid, 6:00 PM',
          isCurrent: true,
          status: 'PUBLISHED',
        },
        {
          currentCity: 'Karachi',
          country: 'Pakistan',
          arrivedDate: new Date('2026-11-03T00:00:00.000Z'),
          programSubtitle: '3 Nov – 18 Nov 2026 · Milad Mehfil',
          verifiedByAdmin: true,
          isCurrent: false,
          status: 'PUBLISHED',
        },
        {
          currentCity: 'Colombo',
          country: 'Sri Lanka',
          arrivedDate: new Date('2026-10-19T00:00:00.000Z'),
          programSubtitle: '19 Oct – 1 Nov 2026 · Community visit',
          verifiedByAdmin: true,
          isCurrent: false,
          status: 'PUBLISHED',
        },
        {
          currentCity: 'Dar es Salaam',
          country: 'Tanzania',
          arrivedDate: new Date('2026-09-28T00:00:00.000Z'),
          programSubtitle: '28 Sep – 17 Oct 2026 · Waaz Mubarak programme',
          verifiedByAdmin: true,
          isCurrent: false,
          status: 'PUBLISHED',
        },
        {
          currentCity: 'Surat',
          country: 'India',
          arrivedDate: new Date('2026-09-05T00:00:00.000Z'),
          programSubtitle: '5 Sep – 26 Sep 2026 · Aljamea-tus-Saifiyah',
          verifiedByAdmin: true,
          isCurrent: false,
          status: 'PUBLISHED',
        },
      ],
    });
    console.log('✅ Seeded QaiyaamRecord & Noor Trail history');
  }

  // 4. Seed Demo User & Sample Calendar Events (Waras, Birthday, Majlis, Anniversary)
  const demoUser = await prisma.user.upsert({
    where: { phoneNumber: '+919820000001' },
    update: {},
    create: {
      phoneNumber: '+919820000001',
      displayName: 'Idrish Bhai',
      city: 'Mumbai',
      jamaat: 'Saifee Mahal Jamaat',
      noorPoints: 240,
      currentStreak: 7,
      longestStreak: 14,
      isVerified: true,
    },
  });

  const existingEvents = await prisma.calendarEvent.count();
  if (existingEvents === 0) {
    const todayIso = new Date().toISOString().split('T')[0];
    const todayMisri = gregorianToMisri(todayIso);

    // Sample 1: Today — Darees Majlis at Home
    const sample1Date = todayIso;
    const s1Misri = gregorianToMisri(sample1Date);

    // Sample 2: Waras on 28th of current Misri month (or 2 days from today)
    const d2 = new Date();
    d2.setDate(d2.getDate() + 2);
    const sample2Date = d2.toISOString().split('T')[0];
    const s2Misri = gregorianToMisri(sample2Date);

    // Sample 3: Birthday + Auto Waras (BOTH) 5 days from today
    const d3 = new Date();
    d3.setDate(d3.getDate() + 5);
    const sample3Date = d3.toISOString().split('T')[0];
    const s3Misri = gregorianToMisri(sample3Date);

    // Sample 4: Shadi Anniversary 9 days from today
    const d4 = new Date();
    d4.setDate(d4.getDate() + 9);
    const sample4Date = d4.toISOString().split('T')[0];
    const s4Misri = gregorianToMisri(sample4Date);

    await prisma.calendarEvent.createMany({
      data: [
        {
          userId: demoUser.id,
          title: 'Darees & Salawat Majlis at Home',
          location: 'Marol, Mumbai',
          notes: 'Family Darees followed by Salawat Jaman after Maghrib Isha.',
          baseGregorianDate: new Date(`${sample1Date}T00:00:00.000Z`),
          hijriYear: s1Misri.year,
          hijriMonth: s1Misri.month,
          hijriDay: s1Misri.day,
          startTime: '07:15 PM',
          endTime: '09:00 PM',
          isAllDay: false,
          tag: 'MAJLIS',
          anchor: 'MISRI',
          recurrence: 'NONE',
          colorHex: '#2d6a4f',
        },
        {
          userId: demoUser.id,
          title: 'Dadajee Saheb Waras & Fatiha',
          location: 'Nariyalwadi Qabrastan',
          notes: `Annual Misri Waras (${s2Misri.day} ${s2Misri.monthName}) — Surah Yasin & Sadaqah`,
          baseGregorianDate: new Date(`${sample2Date}T00:00:00.000Z`),
          hijriYear: s2Misri.year,
          hijriMonth: s2Misri.month,
          hijriDay: s2Misri.day,
          isAllDay: true,
          tag: 'WARAS',
          anchor: 'MISRI',
          recurrence: 'YEARLY',
          colorHex: '#d97706',
        },
        {
          userId: demoUser.id,
          title: 'Zainab Salgirah / Birthday',
          location: 'Family Gathering',
          notes: 'Tracked on both Misri Waras and Gregorian Birthday automatically',
          baseGregorianDate: new Date(`${sample3Date}T00:00:00.000Z`),
          hijriYear: s3Misri.year,
          hijriMonth: s3Misri.month,
          hijriDay: s3Misri.day,
          startTime: '08:00 PM',
          endTime: '10:30 PM',
          isAllDay: false,
          tag: 'BIRTHDAY',
          anchor: 'BOTH',
          recurrence: 'YEARLY',
          colorHex: '#2563eb',
        },
        {
          userId: demoUser.id,
          title: 'Nikah Anniversary',
          location: 'Mumbai',
          notes: `Blessed ${todayMisri.monthName} anniversary`,
          baseGregorianDate: new Date(`${sample4Date}T00:00:00.000Z`),
          hijriYear: s4Misri.year,
          hijriMonth: s4Misri.month,
          hijriDay: s4Misri.day,
          isAllDay: true,
          tag: 'ANNIVERSARY',
          anchor: 'BOTH',
          recurrence: 'YEARLY',
          colorHex: '#7c3aed',
        },
      ],
    });
    console.log('✅ Seeded 4 sample CalendarEvents (Majlis, Waras, Birthday, Anniversary)');
  }

  // 5. Seed Starter Habits + 95 Days of Heatmap History
  const existingHabitsCount = await prisma.habit.count();
  if (existingHabitsCount === 0) {
    const starterHabits = [
      {
        title: 'Read Quran',
        subtitle: 'Surah Yasin · 15 mins daily',
        icon: '📖',
        colorHex: '#10b981',
        category: 'AMAL',
        targetCount: 1,
        unitLabel: 'session',
        goalPeriod: 'Daily',
        reminderEnabled: true,
        reminderTime: '06:15 AM',
        completionRate: 0.86,
        doneToday: true,
      },
      {
        title: 'Pray all 5 Faraz Namaaz',
        subtitle: 'Fajr · Zohr · Asr · Maghrib · Isha',
        icon: '🕌',
        colorHex: '#f59e0b',
        category: 'AMAL',
        targetCount: 5,
        unitLabel: 'salat',
        goalPeriod: 'Daily',
        reminderEnabled: true,
        reminderTime: 'At Salat Times',
        completionRate: 0.82,
        todayInitial: 3,
      },
      {
        title: 'Drink water',
        subtitle: '8 glasses a day',
        icon: '💧',
        colorHex: '#38bdf8',
        category: 'HEALTH',
        targetCount: 8,
        unitLabel: 'glasses',
        goalPeriod: 'Daily',
        reminderEnabled: true,
        reminderTime: 'Every 2 hrs',
        completionRate: 0.78,
        todayInitial: 5,
      },
      {
        title: 'Exercise',
        subtitle: '5km outdoor walk / workout',
        icon: '🏃',
        colorHex: '#f43f5e',
        category: 'HEALTH',
        targetCount: 1,
        unitLabel: 'workout',
        goalPeriod: 'Daily',
        reminderEnabled: false,
        completionRate: 0.72,
        doneToday: false,
      },
    ];

    for (let hIdx = 0; hIdx < starterHabits.length; hIdx++) {
      const sh = starterHabits[hIdx];
      const createdHabit = await prisma.habit.create({
        data: {
          userId: demoUser.id,
          title: sh.title,
          subtitle: sh.subtitle,
          icon: sh.icon,
          colorHex: sh.colorHex,
          category: sh.category,
          targetCount: sh.targetCount,
          unitLabel: sh.unitLabel,
          goalPeriod: sh.goalPeriod,
          reminderEnabled: sh.reminderEnabled,
          reminderTime: sh.reminderTime ?? null,
        },
      });

      const logsData = [];
      for (let daysAgo = 95; daysAgo >= 0; daysAgo--) {
        const d = new Date();
        d.setUTCHours(0, 0, 0, 0);
        d.setUTCDate(d.getUTCDate() - daysAgo);

        if (daysAgo === 0) {
          const todayVal =
            sh.todayInitial !== undefined
              ? sh.todayInitial
              : sh.doneToday
                ? sh.targetCount
                : 0;
          if (todayVal > 0) {
            logsData.push({ habitId: createdHabit.id, date: d, count: todayVal });
          }
          continue;
        }

        // Deterministic realistic streak pattern (guaranteed recent 6-day streak!)
        const pseudoRand = ((daysAgo * 17 + hIdx * 31) % 100) / 100;
        if (daysAgo <= 6 || pseudoRand < sh.completionRate) {
          logsData.push({
            habitId: createdHabit.id,
            date: d,
            count: sh.targetCount,
          });
        } else if (sh.targetCount > 1 && pseudoRand < sh.completionRate + 0.14) {
          logsData.push({
            habitId: createdHabit.id,
            date: d,
            count: Math.max(1, Math.floor(sh.targetCount * 0.6)),
          });
        }
      }

      if (logsData.length > 0) {
        await prisma.habitLog.createMany({ data: logsData });
      }
    }
    console.log('✅ Seeded 4 Starter Habits with 95 days of streak & heatmap history');
  }

  // 6. Seed Starter Ziyarat Safar Passport Visits
  const existingZiyaratVisits = await prisma.ziyaratVisit.count();
  if (existingZiyaratVisits === 0) {
    await prisma.ziyaratVisit.createMany({
      data: [
        {
          userId: demoUser.id,
          siteId: 'ziyarat-raudat-tahera',
          siteSlug: 'raudat-tahera-mumbai',
          visitedDate: new Date('2026-11-18T00:00:00.000Z'),
          hijriFormatted: '9 Jumada al-Ukhra 1448H',
          notes: 'Blessed Maghrib & Isha Namaaz at Saifee Masjid followed by Raudat Tahera Ziyarat.',
          accompaniedBy: 'With Family',
          noorPointsEarned: 50,
        },
        {
          userId: demoUser.id,
          siteId: 'ziyarat-mazar-e-qutbi',
          siteSlug: 'mazar-e-qutbi-ahmedabad',
          visitedDate: new Date('2026-09-14T00:00:00.000Z'),
          hijriFormatted: '3 Rabi al-Akhar 1448H',
          notes: 'Peaceful morning Ziyarat of Syedna Qutubkhan Qutbuddin Shaheed RA.',
          accompaniedBy: 'Safar Group',
          noorPointsEarned: 50,
        },
        {
          userId: demoUser.id,
          siteId: 'ziyarat-mazar-e-hakimi',
          siteSlug: 'mazar-e-hakimi-burhanpur',
          visitedDate: new Date('2026-05-20T00:00:00.000Z'),
          hijriFormatted: '4 Zilhajj 1447H',
          notes: '3-day peaceful family stay at Dargah-e-Hakimi.',
          accompaniedBy: 'Parents & Family',
          noorPointsEarned: 50,
        },
      ],
    });
    console.log('✅ Seeded 3 Safar Passport Ziyarat visits');
  }

  console.log('🎉 Database seed completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
