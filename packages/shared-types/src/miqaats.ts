export type MiqaatCategory = 'MILAD' | 'URUS' | 'EID' | 'ASHARA' | 'MIQAAT' | 'AYYAM';
export type MiqaatImportance = 'MAJOR' | 'SIGNIFICANT' | 'OBSERVANCE';

export interface SystemMiqaatDefinition {
  slug: string;
  hijriYear?: number | null;
  hijriMonth: number; // 1..12 (0 = every month)
  hijriDay: number; // 1..30
  title: string;
  subtitle?: string;
  category: MiqaatCategory;
  importance: MiqaatImportance;
  description?: string;
  recommendedAmal?: string;
  linkedTasbeehId?: string;
  linkedZiyaratSlug?: string;
}

export const SYSTEM_MIQAATS: ReadonlyArray<SystemMiqaatDefinition> = [
  // 1. Muharram al-Haraam
  {
    slug: 'islamic-new-year',
    hijriMonth: 1,
    hijriDay: 1,
    title: 'Aghaz al-Sanah · Hijri New Year',
    subtitle: '1st Muharram al-Haraam — Beginning of the new Hijri year',
    category: 'MIQAAT',
    importance: 'MAJOR',
  },
  {
    slug: 'ashara-day-2',
    hijriMonth: 1,
    hijriDay: 2,
    title: 'Ashara Mubaraka Begins · Urus Syedna Ismail Badruddin RA',
    subtitle: 'Arrival of Imam Husain AS in Karbala & Urus of 38th Dai',
    category: 'ASHARA',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'tasua-muharram',
    hijriMonth: 1,
    hijriDay: 9,
    title: 'Tasua · 9th Muharram Majlis',
    subtitle: 'Eve of Ashura remembrance',
    category: 'ASHARA',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'ashura-imam-husain',
    hijriMonth: 1,
    hijriDay: 10,
    title: 'Yaum-e-Ashura · Shahadat Imam Husain AS',
    subtitle: 'Supreme sacrifice of Imam Husain AS & Shohada-e-Karbala',
    category: 'ASHARA',
    importance: 'MAJOR',
  },
  {
    slug: 'urus-syedna-hatim-muharram',
    hijriMonth: 1,
    hijriDay: 16,
    title: 'Urus Syedna Hatim bin Ibrahim RA',
    subtitle: '3rd Dai al-Mutlaq (Al-Hutaib, Yemen)',
    category: 'URUS',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'urus-syedi-fakhruddin-muharram',
    hijriMonth: 1,
    hijriDay: 27,
    title: 'Urus Moula Fakhruddin Shaheed QR',
    subtitle: 'Galiakot, Rajasthan',
    category: 'URUS',
    importance: 'MAJOR',
  },

  // 2. Safar al-Muzaffar
  {
    slug: 'chehlum-imam-husain',
    hijriMonth: 2,
    hijriDay: 20,
    title: 'Chehlum (Arbaeen) Imam Husain AS',
    subtitle: '40th day remembrance of Shohada-e-Karbala',
    category: 'ASHARA',
    importance: 'MAJOR',
  },
  {
    slug: 'shahadat-imam-hasan',
    hijriMonth: 2,
    hijriDay: 28,
    title: 'Shahadat Imam Hasan AS',
    subtitle: 'Martyrdom remembrance of Imam Hasan al-Mujtaba AS',
    category: 'MIQAAT',
    importance: 'SIGNIFICANT',
  },

  // 3. Rabi al-Awwal
  {
    slug: 'milad-un-nabi-12',
    hijriMonth: 3,
    hijriDay: 12,
    title: 'Milad-un-Nabi SAW',
    subtitle: 'Birth anniversary of Rasulallah Muhammad Mustafa SAW',
    category: 'MILAD',
    importance: 'MAJOR',
  },
  {
    slug: 'urus-syedna-burhanuddin',
    hijriMonth: 3,
    hijriDay: 16,
    title: 'Urus Mubarak Syedna Mohammed Burhanuddin RA',
    subtitle: '52nd Dai al-Mutlaq (Raudat Tahera, Mumbai)',
    category: 'URUS',
    importance: 'MAJOR',
  },

  // 4. Rabi al-Akhar
  {
    slug: 'milad-imam-uz-zaman',
    hijriMonth: 4,
    hijriDay: 4,
    title: 'Milad Imam uz-Zaman al-Tayyib SA',
    subtitle: 'Milad Mubarak of the 21st Fatimid Imam',
    category: 'MILAD',
    importance: 'MAJOR',
  },
  {
    slug: 'urus-syedna-dawood-burhanuddin',
    hijriMonth: 4,
    hijriDay: 15,
    title: 'Urus Syedna Dawood bin Qutubshah RA',
    subtitle: '27th Dai al-Mutlaq (Ahmedabad)',
    category: 'URUS',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'milad-dai-al-zaman',
    hijriMonth: 4,
    hijriDay: 20,
    title: 'Milad Syedna Mohammed Burhanuddin RA & Celebration of Dai al-Zaman TUS',
    subtitle: 'Yawm-e-Milad Mubarak (52nd & 53rd Dai al-Mutlaq)',
    category: 'MILAD',
    importance: 'MAJOR',
  },

  // 5. Jumada al-Ula
  {
    slug: 'wafat-maulatona-fatema',
    hijriMonth: 5,
    hijriDay: 10,
    title: 'Zikra Maulatona Fatema al-Zahra SA',
    subtitle: 'Remembrance of Sayyidat Nisa al-Alamin SA',
    category: 'MIQAAT',
    importance: 'MAJOR',
  },

  // 6. Jumada al-Ukhra
  {
    slug: 'urus-syedna-taher-saifuddin',
    hijriMonth: 6,
    hijriDay: 19,
    title: 'Urus Mubarak Syedna Taher Saifuddin RA',
    subtitle: '51st Dai al-Mutlaq (Raudat Tahera, Mumbai)',
    category: 'URUS',
    importance: 'MAJOR',
  },
  {
    slug: 'urus-syedna-qutbuddin-shaheed',
    hijriMonth: 6,
    hijriDay: 27,
    title: 'Urus Syedna Qutubkhan Qutbuddin Shaheed RA',
    subtitle: '32nd Dai al-Mutlaq (Ahmedabad)',
    category: 'URUS',
    importance: 'MAJOR',
  },

  // 7. Rajab al-Asab
  {
    slug: 'pehli-raat-rajab',
    hijriMonth: 7,
    hijriDay: 1,
    title: 'Ghurrat Shahr Rajab al-Asab',
    subtitle: 'First day of the sacred month of Rajab',
    category: 'MIQAAT',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'milad-maulana-ali',
    hijriMonth: 7,
    hijriDay: 13,
    title: 'Milad Amirul Mumineen Maulana Ali bin Abi Talib SA',
    subtitle: 'Ayyam al-Beedh Roza & Milad Mubarak',
    category: 'MILAD',
    importance: 'MAJOR',
  },
  {
    slug: 'urus-syedna-noor-mohammed',
    hijriMonth: 7,
    hijriDay: 4,
    title: 'Urus Syedna Noor Mohammed Nooruddin RA',
    subtitle: '37th Dai al-Mutlaq (Mandvi)',
    category: 'URUS',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'laylatul-meraj',
    hijriMonth: 7,
    hijriDay: 27,
    title: 'Yawm al-Mabas & Meraj Mubarak',
    subtitle: 'Prophetic mission & ascension',
    category: 'MIQAAT',
    importance: 'MAJOR',
  },

  // 8. Shabaan al-Karim
  {
    slug: 'milad-imam-husain',
    hijriMonth: 8,
    hijriDay: 3,
    title: 'Milad Imam Husain AS',
    subtitle: 'Birth anniversary of Sayyid al-Shuhada AS',
    category: 'MILAD',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'shab-e-baraat',
    hijriMonth: 8,
    hijriDay: 15,
    title: 'Nisf Shabaan · Shab-e-Baraat',
    subtitle: 'Night of prayer, Wasila & spiritual supplication',
    category: 'MIQAAT',
    importance: 'MAJOR',
  },

  // 9. Ramadaan al-Moazzam
  {
    slug: 'ramadaan-begins',
    hijriMonth: 9,
    hijriDay: 1,
    title: '1st Ramadaan al-Moazzam',
    subtitle: 'Commencement of Shahrullah al-Moazzam fasting',
    category: 'MIQAAT',
    importance: 'MAJOR',
  },
  {
    slug: 'shahadat-maulana-ali-19',
    hijriMonth: 9,
    hijriDay: 19,
    title: 'Zarb Amirul Mumineen Maulana Ali SA',
    subtitle: '19th Ramadaan remembrance at Masjid-e-Kufa',
    category: 'MIQAAT',
    importance: 'MAJOR',
  },
  {
    slug: 'shahadat-maulana-ali-21',
    hijriMonth: 9,
    hijriDay: 21,
    title: 'Shahadat Amirul Mumineen Maulana Ali SA',
    subtitle: '21st Ramadaan remembrance',
    category: 'URUS',
    importance: 'MAJOR',
  },
  {
    slug: 'laylatul-qadr',
    hijriMonth: 9,
    hijriDay: 23,
    title: 'Laylatul Qadr · Milad Syedna Mufaddal Saifuddin TUS (Hijri Birth Date)',
    subtitle: 'Sacred Night of Power (eve of 23rd Ramadaan)',
    category: 'MIQAAT',
    importance: 'MAJOR',
  },

  // 10. Shawwal al-Mukarram
  {
    slug: 'eid-ul-fitr',
    hijriMonth: 10,
    hijriDay: 1,
    title: 'Eid-ul-Fitr Mubarak',
    subtitle: 'Khushi & Takbeeraat celebrating completion of Ramadaan',
    category: 'EID',
    importance: 'MAJOR',
  },
  {
    slug: 'urus-syedna-abdeali-saifuddin',
    hijriMonth: 10,
    hijriDay: 26,
    title: 'Urus Syedna Abdeali Saifuddin RA',
    subtitle: '43rd Dai al-Mutlaq (Surat)',
    category: 'URUS',
    importance: 'SIGNIFICANT',
  },

  // 11. Zilqadah al-Haraam
  {
    slug: 'urus-syedna-idris-imaduddin',
    hijriMonth: 11,
    hijriDay: 19,
    title: 'Urus Syedna Idris Imaduddin RA',
    subtitle: '19th Dai al-Mutlaq (Shibam, Yemen)',
    category: 'URUS',
    importance: 'MAJOR',
  },
  {
    slug: 'milad-syedna-taher-saifuddin',
    hijriMonth: 11,
    hijriDay: 27,
    title: 'Milad Syedna Taher Saifuddin RA',
    subtitle: '51st Dai al-Mutlaq',
    category: 'MILAD',
    importance: 'SIGNIFICANT',
  },

  // 12. Zilhajj al-Haraam
  {
    slug: 'yaum-e-arafa',
    hijriMonth: 12,
    hijriDay: 9,
    title: 'Yaum-e-Arafa',
    subtitle: 'Day of Arafa dua & supplication',
    category: 'MIQAAT',
    importance: 'SIGNIFICANT',
  },
  {
    slug: 'eid-ul-adha',
    hijriMonth: 12,
    hijriDay: 10,
    title: 'Eid-ul-Adha Mubarak',
    subtitle: 'Festival of Sacrifice & Hajj culmination',
    category: 'EID',
    importance: 'MAJOR',
  },
  {
    slug: 'eid-e-ghadir',
    hijriMonth: 12,
    hijriDay: 18,
    title: 'Eid-e-Ghadir-e-Khumm',
    subtitle: 'Declaration of Wilayat of Maulana Ali SA',
    category: 'EID',
    importance: 'MAJOR',
  },
];

export function getSystemMiqaatsForMisriDay(
  hijriMonth: number,
  hijriDay: number,
  includeAyyamAlBeedh = true,
): SystemMiqaatDefinition[] {
  const matches = SYSTEM_MIQAATS.filter(
    (m) => m.hijriMonth === hijriMonth && m.hijriDay === hijriDay,
  );

  if (includeAyyamAlBeedh && (hijriDay === 13 || hijriDay === 14 || hijriDay === 15)) {
    // Avoid duplicating on 13 Zilhajj (Tashreeq days — fasting prohibited on 10-13 Zilhajj)
    if (!(hijriMonth === 12 && hijriDay === 13) && hijriMonth !== 9) {
      matches.push({
        slug: `ayyam-beedh-${hijriMonth}-${hijriDay}`,
        hijriMonth,
        hijriDay,
        title: `Ayyam al-Beedh (${hijriDay}th)`,
        subtitle: 'Recommended white-moon fasting day',
        category: 'AYYAM',
        importance: 'OBSERVANCE',
      });
    }
  }

  return matches;
}
