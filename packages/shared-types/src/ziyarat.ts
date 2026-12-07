import {
  getTodayIsoDate,
  gregorianToJdn,
  jdnToGregorian,
  jdnToMisri,
  MISRI_MONTHS,
  misriToJdn,
  parseIsoDate,
} from './misri-calendar.js';

export type ZiyaratRegion =
  | 'ALL'
  | 'MUMBAI'
  | 'GUJARAT'
  | 'CENTRAL_INDIA'
  | 'YEMEN'
  | 'IRAQ_SHAM'
  | 'CAIRO';

export interface ZiyaratSite {
  id: string;
  slug: string;
  name: string;
  subtitle: string; // e.g., "51st & 52nd al-Dai al-Mutlaq"
  personalities: string[];
  region: Exclude<ZiyaratRegion, 'ALL'>;
  city: string;
  stateOrProvince: string;
  country: string;
  latitude: number;
  longitude: number;
  urusHijriMonth: number; // 1..12
  urusHijriDay: number; // 1..30
  urusTitle: string;
  heroImages: string[];
  accentColor: string;
  architecturalNote: string;
  history: string;
  didYouKnow: string[];
  amenities: string[];
  visitingHours: string;
  noorPointsReward: number;
  isFeatured?: boolean;
  isActive?: boolean;
  geofenceRadiusMeters?: number;
  syncUrusToCalendar?: boolean;
  sortOrder?: number;
}

export interface ZiyaratVisitLog {
  id: string;
  siteId: string;
  siteSlug: string;
  visitedIsoDate: string; // YYYY-MM-DD
  hijriFormatted: string;
  notes?: string;
  accompaniedBy?: string;
  noorPointsEarned: number;
}

export interface CreateZiyaratVisitPayload {
  siteId: string;
  siteSlug: string;
  visitedIsoDate: string;
  notes?: string;
  accompaniedBy?: string;
}

export interface UpcomingUrusItem {
  site: ZiyaratSite;
  daysRemaining: number;
  nextGregorianIso: string;
  nextGregorianFormatted: string;
  hijriFormatted: string;
}

export interface ZiyaratBadge {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  accentHex: string;
  unlocked: boolean;
  progressText: string;
}

export const ZIYARAT_REGIONS: ReadonlyArray<{
  key: ZiyaratRegion;
  label: string;
  icon: string;
}> = [
  { key: 'ALL', label: 'All Mazars', icon: '🌍' },
  { key: 'MUMBAI', label: 'Mumbai', icon: '🕌' },
  { key: 'GUJARAT', label: 'Gujarat', icon: '🏛️' },
  { key: 'CENTRAL_INDIA', label: 'MP & Rajasthan', icon: '🌿' },
  { key: 'YEMEN', label: 'Yemen', icon: '⛰️' },
  { key: 'IRAQ_SHAM', label: 'Karbala & Najaf', icon: '🌙' },
  { key: 'CAIRO', label: 'Fatimid Cairo', icon: '🏺' },
];

export const WORLDWIDE_ZIYARATS: ReadonlyArray<ZiyaratSite> = [
  {
    id: 'ziyarat-raudat-tahera',
    slug: 'raudat-tahera-mumbai',
    name: 'Raudat Tahera',
    subtitle: '51st & 52nd al-Dai al-Mutlaq',
    personalities: [
      'Syedna Taher Saifuddin RA (51st Dai)',
      'Syedna Mohammed Burhanuddin RA (52nd Dai)',
    ],
    region: 'MUMBAI',
    city: 'Mumbai',
    stateOrProvince: 'Maharashtra',
    country: 'India',
    latitude: 18.9592,
    longitude: 72.8318,
    urusHijriMonth: 6,
    urusHijriDay: 19,
    urusTitle: 'Urus Syedna Taher Saifuddin RA (19 Jumada II) & 16 Rabi I',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Raudat_Tahera_Mumbai.jpg/1280px-Raudat_Tahera_Mumbai.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/Saifee_Masjid_Mumbai.jpg/1280px-Saifee_Masjid_Mumbai.jpg',
    ],
    accentColor: '#0f766e',
    architecturalNote:
      'Pure white Makrana marble Fatimid mausoleum with the entire Holy Quran inscribed in 24-karat gold leaf and Bismillah inlaid with precious gems.',
    history:
      'Situated in the heart of Bhendi Bazaar, Raudat Tahera is the sacred resting place of the 51st Dai Syedna Taher Saifuddin RA and the 52nd Dai Syedna Mohammed Burhanuddin RA. Its inner height rises 80 feet above the plinth and incorporates classical Fatimid motifs from Cairo.',
    didYouKnow: [
      'All 114 Surahs of the Quran are inscribed in gold leaf across four white marble walls.',
      '113 Bismillahs are inlaid with rubies, emeralds, diamonds, and pearls.',
      'Adjacent to Saifee Masjid, welcoming thousands of mumineen daily.',
    ],
    amenities: ['Saifee Masjid Adjacent', 'Mawaid Facility', 'Wheelchair Access', 'Wudu Khana'],
    visitingHours: 'Open daily · Fajr to 10:30 PM',
    noorPointsReward: 50,
    isFeatured: true,
  },
  {
    id: 'ziyarat-mazar-e-qutbi',
    slug: 'mazar-e-qutbi-ahmedabad',
    name: 'Mazar-e-Qutbi',
    subtitle: 'Syedna Qutubkhan Qutbuddin Shaheed RA & 9 Duat',
    personalities: [
      'Syedna Qutubkhan Qutbuddin Shaheed RA (32nd Dai)',
      'Syedna Dawood bin Qutubshah RA (27th Dai)',
      'Syedna Shaikh Adam Safiyuddin RA (28th Dai)',
    ],
    region: 'GUJARAT',
    city: 'Ahmedabad',
    stateOrProvince: 'Gujarat',
    country: 'India',
    latitude: 23.0298,
    longitude: 72.6026,
    urusHijriMonth: 6,
    urusHijriDay: 27,
    urusTitle: 'Urus Syedna Qutubkhan Qutbuddin Shaheed RA',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Sidi_Saiyyed_Mosque_Ahmedabad.jpg/1280px-Sidi_Saiyyed_Mosque_Ahmedabad.jpg',
    ],
    accentColor: '#b45309',
    architecturalNote:
      'Grand white marble Roza Mubarak set amidst serene landscaped courtyards in Saraspur with spacious Musafirkhana blocks.',
    history:
      'Ahmedabad served as the seat of Dawat in Hind for over a century. Ten Duat Mutlaqeen rest in Ahmedabad, making Mazar-e-Qutbi one of the foremost pilgrimage destinations in the Dawoodi Bohra world.',
    didYouKnow: [
      'Ten Duat Mutlaqeen from the 25th to the 34th era rest across Ahmedabad.',
      'Syedna Qutbuddin Shaheed RA achieved martyrdom on 27 Jumada al-Ukhra 1056H.',
    ],
    amenities: ['Musafirkhana Rooms', 'Faiz Mawaid', 'Courtyard Parking', 'Family Suites'],
    visitingHours: 'Open 24 hours for Zaereen',
    noorPointsReward: 50,
    isFeatured: true,
  },
  {
    id: 'ziyarat-mazar-e-hakimi',
    slug: 'mazar-e-hakimi-burhanpur',
    name: 'Dargah-e-Hakimi',
    subtitle: 'Syedi Abdul Qadir Hakimuddin QR',
    personalities: [
      'Syedi Abdul Qadir Hakimuddin QR',
      'Syedna Abdul Tayyeb Zakiuddin RA (41st Dai)',
      'Syedi Jeevanji Saheb QR',
    ],
    region: 'CENTRAL_INDIA',
    city: 'Burhanpur',
    stateOrProvince: 'Madhya Pradesh',
    country: 'India',
    latitude: 21.3304,
    longitude: 76.2165,
    urusHijriMonth: 10,
    urusHijriDay: 27,
    urusTitle: 'Urus Syedi Abdul Qadir Hakimuddin QR',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Dargah-E-Hakimi_Burhanpur.jpg/1280px-Dargah-E-Hakimi_Burhanpur.jpg',
    ],
    accentColor: '#15803d',
    architecturalNote:
      'World-renowned 125-acre spiritual oasis featuring Mughal-Fatimid marble architecture, rose gardens, fountains, and hospitality suites.',
    history:
      'Known affectionately as a sanctuary of peace and answered prayers, Dargah-e-Hakimi in Lodhipura, Burhanpur draws hundreds of thousands of pilgrims year-round for peaceful multi-day spiritual retreats.',
    didYouKnow: [
      'Syedi Hakimuddin QR recited the entire Quran nightly in prayer.',
      'Ranked among the cleanest and most hospitable pilgrimage complexes in India.',
    ],
    amenities: ['Luxury & Standard Rooms', '24×7 Mawaid', 'Lush Gardens', 'Golf Cart Shuttle'],
    visitingHours: 'Open 24 hours · Year-round stays',
    noorPointsReward: 50,
    isFeatured: true,
  },
  {
    id: 'ziyarat-mazar-e-saifee-surat',
    slug: 'mazar-e-saifee-surat',
    name: 'Qubba Najmiyah · Mazar-e-Saifee',
    subtitle: 'Syedna Abdeali Saifuddin RA & 7 Duat',
    personalities: [
      'Syedna Yusuf Najmuddin RA (42nd Dai)',
      'Syedna Abdeali Saifuddin RA (43rd Dai)',
      'Syedna Mohammed Ezzuddin RA (44th Dai)',
      'Syedna Abdul Qadir Najmuddin RA (47th Dai)',
    ],
    region: 'GUJARAT',
    city: 'Surat',
    stateOrProvince: 'Gujarat',
    country: 'India',
    latitude: 21.1983,
    longitude: 72.8337,
    urusHijriMonth: 11,
    urusHijriDay: 12,
    urusTitle: 'Urus Duat Mutlaqeen · Zampa Bazaar, Surat',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Aljamea-tus-Saifiyah_Surat.jpg/1280px-Aljamea-tus-Saifiyah_Surat.jpg',
    ],
    accentColor: '#1d4ed8',
    architecturalNote:
      'Historic Devdi Mubarak & Aljamea-tus-Saifiyah heritage precinct in Zampa Bazaar with intricate carved woodwork and marble qubbas.',
    history:
      'Surat flourished as the intellectual capital of Dawat where Dars-e-Saifee (now Aljamea-tus-Saifiyah) was established by the 43rd Dai Syedna Abdeali Saifuddin RA.',
    didYouKnow: [
      'Seven Duat Mutlaqeen rest in Qubba Najmiyah and Qubba Ezziyah in Surat.',
      'Walking distance from Masjid-e-Moazzam and Aljamea-tus-Saifiyah.',
    ],
    amenities: ['Masjid-e-Moazzam Nearby', 'Musafirkhana', 'Mawaid', 'Heritage Walk'],
    visitingHours: 'Open daily · 5:00 AM to 11:00 PM',
    noorPointsReward: 50,
  },
  {
    id: 'ziyarat-mazar-e-fakhri',
    slug: 'mazar-e-fakhri-galiakot',
    name: 'Mazar-e-Fakhri',
    subtitle: 'Moula Syedi Fakhruddin Shaheed QR',
    personalities: ['Syedi Fakhruddin Shaheed QR'],
    region: 'CENTRAL_INDIA',
    city: 'Galiakot',
    stateOrProvince: 'Rajasthan',
    country: 'India',
    latitude: 23.5204,
    longitude: 74.0067,
    urusHijriMonth: 1,
    urusHijriDay: 27,
    urusTitle: 'Urus Moula Fakhruddin Shaheed QR (27 Muharram)',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Udaipur_Lake_Palace.jpg/1280px-Udaipur_Lake_Palace.jpg',
    ],
    accentColor: '#c2410c',
    architecturalNote:
      'Majestic riverside marble shrine on the banks of the Mahi River featuring Rajasthani chhatris and silver zari.',
    history:
      'Syedi Fakhruddin Shaheed QR propagated the Fatimid mission across Vagad (southern Rajasthan) in the 11th century CE and is revered by devotees of every background across western India.',
    didYouKnow: [
      '27th Muharram Urus Mubarak draws massive gatherings along the Mahi river.',
      'Rebuilt in gleaming marble by Syedna Taher Saifuddin RA and Syedna Mohammed Burhanuddin RA.',
    ],
    amenities: ['Riverside Complex', 'Musafirkhana', 'Mawaid', 'Family Courtyards'],
    visitingHours: 'Open 24 hours',
    noorPointsReward: 50,
  },
  {
    id: 'ziyarat-mazar-e-najmi-ujjain',
    slug: 'mazar-e-najmi-ujjain',
    name: 'Mazar-e-Najmi',
    subtitle: '39th, 40th & 45th Duat Mutlaqeen',
    personalities: [
      'Syedna Ibrahim Wajihuddin RA (39th Dai)',
      'Syedna Hebatullah al-Moayyad fid-Deen RA (40th Dai)',
      'Syedna Tayyeb Zakiuddin RA (45th Dai)',
    ],
    region: 'CENTRAL_INDIA',
    city: 'Ujjain',
    stateOrProvince: 'Madhya Pradesh',
    country: 'India',
    latitude: 23.1885,
    longitude: 75.7725,
    urusHijriMonth: 1,
    urusHijriDay: 17,
    urusTitle: 'Urus Syedna Ibrahim Wajihuddin RA (17 Muharram)',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Dargah-E-Hakimi_Burhanpur.jpg/1280px-Dargah-E-Hakimi_Burhanpur.jpg',
    ],
    accentColor: '#7c3aed',
    architecturalNote:
      'Twin domed marble mausoleum on the banks of the Shipra River in Kamri Marg, Ujjain.',
    history:
      'Ujjain served as the seat of the Wajihi dynasty of Duat in the 18th century CE, preserving priceless Fatimid manuscripts and scholarly heritage.',
    didYouKnow: [
      'Three Duat Mutlaqeen rest inside the luminous white marble Roza in Ujjain.',
      'Often combined with Indore and Burhanpur in the Malwa Ziyarat circuit.',
    ],
    amenities: ['Musafirkhana', 'Mawaid', 'Parking', 'Guided Ziyarat'],
    visitingHours: 'Open daily · 5:30 AM to 10:30 PM',
    noorPointsReward: 40,
  },
  {
    id: 'ziyarat-mazar-e-badri-jamnagar',
    slug: 'mazar-e-badri-jamnagar',
    name: 'Mazar-e-Badri',
    subtitle: '34th, 35th & 38th Duat Mutlaqeen',
    personalities: [
      'Syedna Ismail Badruddin I RA (34th Dai)',
      'Syedna Abduttayyeb Zakiuddin II RA (35th Dai)',
      'Syedna Ismail Badruddin II RA (38th Dai)',
    ],
    region: 'GUJARAT',
    city: 'Jamnagar',
    stateOrProvince: 'Gujarat',
    country: 'India',
    latitude: 22.4707,
    longitude: 70.0577,
    urusHijriMonth: 7,
    urusHijriDay: 4,
    urusTitle: 'Urus Duat Kiram · Jamnagar & Mandvi Circuit',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Sidi_Saiyyed_Mosque_Ahmedabad.jpg/1280px-Sidi_Saiyyed_Mosque_Ahmedabad.jpg',
    ],
    accentColor: '#0369a1',
    architecturalNote:
      'Saurashtra heritage Roza complex anchoring the Kathiawar Ziyarat route alongside Morbi, Rajkot, and Mandvi.',
    history:
      'Jamnagar became the capital of Dawat under the 34th Dai Syedna Ismail Badruddin RA, initiating an era of deep devotional learning across Saurashtra.',
    didYouKnow: [
      'Three illustrious Duat Mutlaqeen rest within Mazar-e-Badri.',
      'Key stop on the Saurashtra–Kutch Ziyarat Safar.',
    ],
    amenities: ['Musafirkhana', 'Mawaid', 'Rest Rooms'],
    visitingHours: 'Open daily · 5:30 AM to 10:00 PM',
    noorPointsReward: 40,
  },
  {
    id: 'ziyarat-al-hutaib-yemen',
    slug: 'mazar-syedna-hatim-hutaib',
    name: 'Mazar Syedna Hatim RA · Al-Hutaib',
    subtitle: '3rd al-Dai al-Mutlaq · Haraz Mountains',
    personalities: ['Syedna Hatim bin Ibrahim al-Hamidi RA (3rd Dai)'],
    region: 'YEMEN',
    city: 'Al-Hutaib (Haraz)',
    stateOrProvince: 'Sanaa Governorate',
    country: 'Yemen',
    latitude: 15.0725,
    longitude: 43.7336,
    urusHijriMonth: 1,
    urusHijriDay: 16,
    urusTitle: 'Urus Syedna Hatim bin Ibrahim RA (16 Muharram)',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Al_Hutaib_Village_Yemen.jpg/1280px-Al_Hutaib_Village_Yemen.jpg',
    ],
    accentColor: '#92400e',
    architecturalNote:
      'Breathtaking fortified village perched at 3,200m above the clouds in the Haraz mountains, housing the Roza Mubarak and Kahf al-Noor.',
    history:
      'Syedna Hatim RA led the Fatimid Tayyibi Dawat from the mountain fortress of Al-Hutaib in the 12th century CE. Clouds famously drift *beneath* the sanctuary terrace.',
    didYouKnow: [
      'Located above the cloud line so it almost never rains on the peak while clouds swirl below.',
      'Home to Kahf al-Noor, the sacred mountain cave where Syedna Hatim RA conducted majalis.',
    ],
    amenities: ['Mountain Musafirkhana', 'Masjid al-Hatimi', 'Kahf al-Noor Trail'],
    visitingHours: 'Guided Safar groups year-round',
    noorPointsReward: 75,
    isFeatured: true,
  },
  {
    id: 'ziyarat-karbala-muqaddasa',
    slug: 'karbala-imam-husain',
    name: 'Raudah Imam Husain AS & Hazrat Abbas AS',
    subtitle: 'Sayyid al-Shuhada · Karbala al-Muqaddasa',
    personalities: [
      'Imam Husain bin Ali AS',
      'Maulana Abbas Alamdar AS',
      'Maulana Ali Akbar AS & Shohada-e-Karbala',
    ],
    region: 'IRAQ_SHAM',
    city: 'Karbala',
    stateOrProvince: 'Karbala Governorate',
    country: 'Iraq',
    latitude: 32.616,
    longitude: 44.0324,
    urusHijriMonth: 2,
    urusHijriDay: 20,
    urusTitle: 'Chehlum (Arbaeen) 20 Safar & Ashura 10 Muharram',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Imam_Husayn_Shrine_at_night.jpg/1280px-Imam_Husayn_Shrine_at_night.jpg',
    ],
    accentColor: '#991b1b',
    architecturalNote:
      'Golden-domed twin sanctuaries linked by Bayn al-Haramayn, featuring the silver-and-gold Zarih crafted by Dawoodi Bohra artisans.',
    history:
      'The ultimate spiritual yearning of every mu’min heart — the sacred soil of Karbala where Imam Husain AS and his 72 companions offered the supreme sacrifice on 10th Muharram 61H.',
    didYouKnow: [
      'Faiz-e-Husaini coordinates dedicated accommodation, Mawaid, and transport across Najaf & Karbala.',
      'The Zarih Mubarak of Imam Husain AS and Imam Ali AS bears historic contributions by Syedna Mohammed Burhanuddin RA.',
    ],
    amenities: ['Faiz-e-Husaini Complex', 'Mawaid', 'Najaf–Karbala Transit', 'Medical Desk'],
    visitingHours: 'Open 24 hours',
    noorPointsReward: 100,
    isFeatured: true,
  },
  {
    id: 'ziyarat-al-jame-al-anwar-cairo',
    slug: 'masjid-al-anwar-cairo',
    name: 'Al-Jami al-Anwar & Raudah Ras al-Husain AS',
    subtitle: 'Fatimid Heritage · Al-Muizz Street, Cairo',
    personalities: [
      'Imam al-Hakim bi-Amrillah AS (16th Imam)',
      'Raudah Ras al-Imam al-Husain AS',
      'Maulatona Zainab al-Kubra SA',
    ],
    region: 'CAIRO',
    city: 'Cairo',
    stateOrProvince: 'Al-Qahira al-Muizziyah',
    country: 'Egypt',
    latitude: 30.0546,
    longitude: 31.2638,
    urusHijriMonth: 7,
    urusHijriDay: 27,
    urusTitle: 'Fatimid Heritage & Zikra Miqaats · Misr',
    heroImages: [
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Al-Hakim_Mosque_Courtyard.jpg/1280px-Al-Hakim_Mosque_Courtyard.jpg',
    ],
    accentColor: '#b45309',
    architecturalNote:
      'Monumental 10th-century Fatimid courtyard masjid along Bab al-Futuh, lovingly restored by the 52nd & 53rd Duat Mutlaqeen.',
    history:
      'Founded by Imam al-Aziz billah AS and completed by Imam al-Hakim bi-Amrillah AS in 1013 CE, Al-Jami al-Anwar stands alongside Al-Aqmar, Al-Juyushi, and Lu’lu’a as living testimony to the Fatimid golden age.',
    didYouKnow: [
      'Restored from ruins in 1980 by Syedna Mohammed Burhanuddin RA into a gleaming marble masterpiece.',
      'Minutes away from Al-Azhar, Masjid al-Aqmar, and Raudah Ras al-Husain AS.',
    ],
    amenities: ['Faiz-e-Hakimi Cairo', 'Guided Heritage Tour', 'Mawaid', 'Courtyard'],
    visitingHours: 'Open daily · Fajr to Isha',
    noorPointsReward: 75,
  },
];

/**
 * Dynamically calculates the exact next Gregorian date and countdown days
 * for every Ziyarat's annual Misri Urus date, returning the soonest `limit` sites!
 */
export function getUpcomingZiyaratUrusList(
  sites: ReadonlyArray<ZiyaratSite> = WORLDWIDE_ZIYARATS,
  limit = 5,
  todayIso: string = getTodayIsoDate(),
): UpcomingUrusItem[] {
  const p = parseIsoDate(todayIso);
  const todayJdn = gregorianToJdn(p.year, p.month, p.day);
  const todayMisri = jdnToMisri(todayJdn);

  const computed: UpcomingUrusItem[] = sites.map((site) => {
    let targetYear = todayMisri.year;
    let urusJdn = misriToJdn(targetYear, site.urusHijriMonth, site.urusHijriDay);
    if (urusJdn < todayJdn) {
      targetYear += 1;
      urusJdn = misriToJdn(targetYear, site.urusHijriMonth, site.urusHijriDay);
    }

    const daysRemaining = urusJdn - todayJdn;
    const greg = jdnToGregorian(urusJdn);
    const mName = MISRI_MONTHS[site.urusHijriMonth - 1]?.shortName ?? '';

    return {
      site,
      daysRemaining,
      nextGregorianIso: greg.isoDate,
      nextGregorianFormatted: `${greg.day} ${greg.monthShortName} ${greg.year}`,
      hijriFormatted: `${site.urusHijriDay} ${mName} ${targetYear}H`,
    };
  });

  computed.sort((a, b) => a.daysRemaining - b.daysRemaining);
  return computed.slice(0, limit);
}

/**
 * Evaluates collectible Safar Passport badges from the user's Ziyarat Visit Log.
 */
export function computeZiyaratBadges(
  visits: ReadonlyArray<ZiyaratVisitLog>,
  sites: ReadonlyArray<ZiyaratSite> = WORLDWIDE_ZIYARATS,
): ZiyaratBadge[] {
  const visitedSiteIds = new Set(visits.map((v) => v.siteId));
  const visitedSites = sites.filter((s) => visitedSiteIds.has(s.id));
  const regionsVisited = new Set(visitedSites.map((s) => s.region));
  const countriesVisited = new Set(visitedSites.map((s) => s.country));

  const gujaratTotal = sites.filter((s) => s.region === 'GUJARAT').length;
  const gujaratDone = visitedSites.filter((s) => s.region === 'GUJARAT').length;

  const centralTotal = sites.filter((s) => s.region === 'CENTRAL_INDIA').length;
  const centralDone = visitedSites.filter((s) => s.region === 'CENTRAL_INDIA').length;

  const intlDone = visitedSites.filter((s) => s.country !== 'India').length;

  return [
    {
      id: 'badge-first-qadam',
      title: 'First Qadam',
      subtitle: 'Logged your first blessed Ziyarat stamp',
      icon: '✨',
      accentHex: '#10b981',
      unlocked: visitedSiteIds.size >= 1,
      progressText: `${Math.min(1, visitedSiteIds.size)} / 1 site`,
    },
    {
      id: 'badge-mumbai-noor',
      title: 'Raudat Tahera Za’ir',
      subtitle: 'Visited Raudat Tahera in Mumbai',
      icon: '🕌',
      accentHex: '#0f766e',
      unlocked: visitedSiteIds.has('ziyarat-raudat-tahera'),
      progressText: visitedSiteIds.has('ziyarat-raudat-tahera') ? 'Completed' : '0 / 1',
    },
    {
      id: 'badge-gujarat-safar',
      title: 'Gujarat Duat Circuit',
      subtitle: 'Visited Ahmedabad, Surat & Jamnagar Mazars',
      icon: '🏛️',
      accentHex: '#d97706',
      unlocked: gujaratDone >= gujaratTotal && gujaratTotal > 0,
      progressText: `${gujaratDone} / ${gujaratTotal} sites`,
    },
    {
      id: 'badge-malwa-vagad',
      title: 'Heart of Hind',
      subtitle: 'Burhanpur, Galiakot & Ujjain pilgrimage',
      icon: '🌿',
      accentHex: '#7c3aed',
      unlocked: centralDone >= centralTotal && centralTotal > 0,
      progressText: `${centralDone} / ${centralTotal} sites`,
    },
    {
      id: 'badge-global-safar',
      title: 'Karbala, Misr & Yemen',
      subtitle: 'International Safar to Karbala, Cairo or Al-Hutaib',
      icon: '🌍',
      accentHex: '#e11d48',
      unlocked: intlDone >= 1,
      progressText: `${intlDone} / 3 intl sites`,
    },
    {
      id: 'badge-passport-master',
      title: 'Safar-e-Noor Explorer',
      subtitle: 'Collected stamps across 4+ regions worldwide',
      icon: '🏅',
      accentHex: '#2563eb',
      unlocked: regionsVisited.size >= 4 && countriesVisited.size >= 2,
      progressText: `${regionsVisited.size} / 4 regions`,
    },
  ];
}
