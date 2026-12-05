import { Injectable } from '@nestjs/common';
import {
  TasbeehCatalogItem,
  TasbeehOccasion,
  TasbeehCompletionPayload,
} from '@bohra-sphere/shared-types';

@Injectable()
export class TasbeehService {
  private readonly defaultCatalog: TasbeehCatalogItem[] = [
    {
      id: 'tasbeeh-panjetan',
      title: 'Salawat ala Muhammad wa Aale Muhammad',
      transliteration: 'Allahumma salle ala Muhammadin wa Aale Muhammad',
      arabicText: 'اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ',
      meaning: 'O Allah, send blessings upon Muhammad and the family of Muhammad',
      recommendedCount: 100,
      occasion: TasbeehOccasion.DAILY,
      estimatedSeconds: 300,
    },
    {
      id: 'tasbeeh-fatema',
      title: 'Tasbeeh az-Zahra SA',
      transliteration: 'Allahu Akbar (34x), Alhamdulillah (33x), Subhanallah (33x)',
      arabicText: 'اللهُ أَكْبَرُ • الحَمْدُ لِلَّهِ • سُبْحَانَ اللَّهِ',
      meaning: 'Allah is the Greatest, All Praise is due to Allah, Glory be to Allah',
      recommendedCount: 100,
      occasion: TasbeehOccasion.DAILY,
      estimatedSeconds: 360,
    },
    {
      id: 'tasbeeh-ali',
      title: 'Ya Ali Madad',
      transliteration: 'Ya Ali Madad',
      arabicText: 'يَا عَلِيُّ مَدَدْ',
      meaning: 'O Ali, help and support us',
      recommendedCount: 110,
      occasion: TasbeehOccasion.GENERAL,
      estimatedSeconds: 240,
    },
    {
      id: 'tasbeeh-hussain',
      title: 'Ya Hussain',
      transliteration: 'Ya Hussain',
      arabicText: 'يَا حُسَيْنُ',
      meaning: 'O Hussain',
      recommendedCount: 128,
      occasion: TasbeehOccasion.MUHARRAM,
      estimatedSeconds: 300,
    },
  ];

  getCatalog(): TasbeehCatalogItem[] {
    return this.defaultCatalog;
  }

  getTasbeehOfTheDay(): TasbeehCatalogItem {
    return this.defaultCatalog[0];
  }

  recordCompletion(payload: TasbeehCompletionPayload) {
    // In production, records to Prisma TasbeehSession + awards Noor Points
    const pointsAwarded = Math.min(25, Math.floor(payload.count / 4));
    return {
      success: true,
      tasbeehId: payload.tasbeehId,
      count: payload.count,
      noorPointsAwarded: pointsAwarded,
      streakUpdated: true,
      currentStreak: 12,
      celebrationTitle: 'MashaAllah! Tasbeeh Completed',
    };
  }
}
