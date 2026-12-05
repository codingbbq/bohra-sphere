import { Injectable, Logger } from '@nestjs/common';
import { HabitCategory, HabitItem } from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateHabitDto } from './dto/create-habit.dto';
import { LogHabitDto } from './dto/log-habit.dto';

@Injectable()
export class HabitsService {
  private readonly logger = new Logger(HabitsService.name);
  private fallbackHabits: HabitItem[] = [];

  constructor(private readonly prisma: PrismaService) {}

  async listHabits(): Promise<HabitItem[]> {
    try {
      const cutoff = new Date();
      cutoff.setUTCDate(cutoff.getUTCDate() - 200);

      const rows = await this.prisma.client.habit.findMany({
        where: { isArchived: false },
        orderBy: { createdAt: 'asc' },
        include: {
          logs: {
            where: { date: { gte: cutoff } },
          },
        },
      });

      return rows.map((r) => {
        const logsByDate: Record<string, number> = {};
        for (const l of r.logs) {
          const iso = l.date.toISOString().split('T')[0];
          logsByDate[iso] = l.count;
        }
        const repeatDays = r.repeatDays
          .split(',')
          .map((n) => parseInt(n.trim(), 10))
          .filter((n) => !Number.isNaN(n));

        return {
          id: r.id,
          title: r.title,
          subtitle: r.subtitle ?? undefined,
          icon: r.icon,
          colorHex: r.colorHex,
          category: (r.category as HabitCategory) || HabitCategory.AMAL,
          targetCount: r.targetCount,
          unitLabel: r.unitLabel ?? undefined,
          goalPeriod: r.goalPeriod ?? 'Daily',
          repeatDays: repeatDays.length > 0 ? repeatDays : [0, 1, 2, 3, 4, 5, 6],
          reminderEnabled: r.reminderEnabled,
          reminderTime: r.reminderTime ?? undefined,
          isArchived: r.isArchived,
          logsByDate,
        };
      });
    } catch (err) {
      this.logger.warn(`Habits fallback mode: ${(err as Error).message}`);
      return this.fallbackHabits;
    }
  }

  async createHabit(dto: CreateHabitDto): Promise<HabitItem> {
    const repeatArr =
      dto.repeatDays && dto.repeatDays.length > 0
        ? dto.repeatDays
        : [0, 1, 2, 3, 4, 5, 6];

    try {
      const created = await this.prisma.client.habit.create({
        data: {
          title: dto.title.trim(),
          subtitle: dto.subtitle?.trim() || null,
          icon: dto.icon || '✅',
          colorHex: dto.colorHex || '#10b981',
          category: dto.category || HabitCategory.AMAL,
          targetCount: dto.targetCount || 1,
          unitLabel: dto.unitLabel?.trim() || null,
          goalPeriod: dto.goalPeriod || 'Daily',
          repeatDays: repeatArr.join(','),
          reminderEnabled: dto.reminderEnabled ?? false,
          reminderTime: dto.reminderTime || null,
        },
      });

      return {
        id: created.id,
        title: created.title,
        subtitle: created.subtitle ?? undefined,
        icon: created.icon,
        colorHex: created.colorHex,
        category: (created.category as HabitCategory) || HabitCategory.AMAL,
        targetCount: created.targetCount,
        unitLabel: created.unitLabel ?? undefined,
        goalPeriod: created.goalPeriod ?? 'Daily',
        repeatDays: repeatArr,
        reminderEnabled: created.reminderEnabled,
        reminderTime: created.reminderTime ?? undefined,
        isArchived: false,
        logsByDate: {},
      };
    } catch {
      const fallback: HabitItem = {
        id: `habit-${Date.now()}`,
        title: dto.title.trim(),
        subtitle: dto.subtitle?.trim(),
        icon: dto.icon || '✅',
        colorHex: dto.colorHex || '#10b981',
        category: dto.category || HabitCategory.AMAL,
        targetCount: dto.targetCount || 1,
        unitLabel: dto.unitLabel?.trim(),
        goalPeriod: dto.goalPeriod || 'Daily',
        repeatDays: repeatArr,
        reminderEnabled: dto.reminderEnabled ?? false,
        reminderTime: dto.reminderTime,
        isArchived: false,
        logsByDate: {},
      };
      this.fallbackHabits.push(fallback);
      return fallback;
    }
  }

  async logHabitDate(habitId: string, dto: LogHabitDto): Promise<{ success: boolean }> {
    const dateObj = new Date(`${dto.isoDate}T00:00:00.000Z`);
    try {
      if (dto.count <= 0) {
        await this.prisma.client.habitLog.deleteMany({
          where: { habitId, date: dateObj },
        });
      } else {
        await this.prisma.client.habitLog.upsert({
          where: {
            habitId_date: {
              habitId,
              date: dateObj,
            },
          },
          update: { count: dto.count },
          create: {
            habitId,
            date: dateObj,
            count: dto.count,
          },
        });
      }
      return { success: true };
    } catch {
      const target = this.fallbackHabits.find((h) => h.id === habitId);
      if (target) {
        if (dto.count <= 0) {
          delete target.logsByDate[dto.isoDate];
        } else {
          target.logsByDate[dto.isoDate] = dto.count;
        }
      }
      return { success: true };
    }
  }

  async deleteHabit(habitId: string): Promise<{ deleted: boolean }> {
    try {
      await this.prisma.client.habit.delete({ where: { id: habitId } });
      return { deleted: true };
    } catch {
      this.fallbackHabits = this.fallbackHabits.filter((h) => h.id !== habitId);
      return { deleted: true };
    }
  }
}
