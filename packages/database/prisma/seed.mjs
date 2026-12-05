import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const { PrismaClient } = require('@prisma/client');
const { SYSTEM_MIQAATS, gregorianToMisri } = require('../../shared-types/dist/index.js');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Bohra Sphere PostgreSQL database...');

  // 1. Seed System Miqaats
  for (const miqaat of SYSTEM_MIQAATS) {
    await prisma.systemMiqaat.upsert({
      where: { slug: miqaat.slug },
      update: {
        hijriMonth: miqaat.hijriMonth,
        hijriDay: miqaat.hijriDay,
        title: miqaat.title,
        subtitle: miqaat.subtitle ?? null,
        category: miqaat.category,
        importance: miqaat.importance,
        isActive: true,
      },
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

  // 3. Seed Qaiyaam Sharif Record if empty
  const existingQaiyaam = await prisma.qaiyaamRecord.count();
  if (existingQaiyaam === 0) {
    await prisma.qaiyaamRecord.create({
      data: {
        currentCity: 'Mumbai',
        country: 'India',
        arrivedDate: new Date('2026-11-28T00:00:00.000Z'),
        verifiedByAdmin: true,
        upcomingSchedule: 'Saifee Masjid Waaz & Deedar Mubarak',
        isCurrent: true,
      },
    });
    console.log('✅ Seeded QaiyaamRecord');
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
