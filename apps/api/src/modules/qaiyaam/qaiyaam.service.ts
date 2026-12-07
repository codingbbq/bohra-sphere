import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  PublicQaiyaamOverview,
  QaiyaamApprovalStatus,
  QaiyaamTrailRecord,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { AuditLogService } from '../audit-log/audit-log.service';
import {
  CreateQaiyaamUpdateDto,
  UpdateQaiyaamRecordDto,
} from './dto/qaiyaam.dto';

const INITIAL_QAIYAAM_SEED: Array<Omit<QaiyaamTrailRecord, 'id' | 'updatedAt'>> = [
  {
    currentCity: 'Mumbai',
    country: 'India',
    arrivedIsoDate: '2026-11-28',
    programSubtitle: 'Saifee Masjid Waaz Mubarak programme',
    upcomingSchedule: 'Next: Waaz Mubarak · Saifee Masjid, 6:00 PM',
    isCurrent: true,
    status: 'PUBLISHED',
    verifiedByAdmin: true,
    submittedByAdminId: null,
    submittedByEmail: null,
    approvedByAdminId: null,
    approvedByEmail: null,
  },
  {
    currentCity: 'Karachi',
    country: 'Pakistan',
    arrivedIsoDate: '2026-11-03',
    programSubtitle: '3 Nov – 18 Nov 2026 · Milad Mehfil',
    upcomingSchedule: null,
    isCurrent: false,
    status: 'PUBLISHED',
    verifiedByAdmin: true,
    submittedByAdminId: null,
    submittedByEmail: null,
    approvedByAdminId: null,
    approvedByEmail: null,
  },
  {
    currentCity: 'Colombo',
    country: 'Sri Lanka',
    arrivedIsoDate: '2026-10-19',
    programSubtitle: '19 Oct – 1 Nov 2026 · Community visit',
    upcomingSchedule: null,
    isCurrent: false,
    status: 'PUBLISHED',
    verifiedByAdmin: true,
    submittedByAdminId: null,
    submittedByEmail: null,
    approvedByAdminId: null,
    approvedByEmail: null,
  },
  {
    currentCity: 'Dar es Salaam',
    country: 'Tanzania',
    arrivedIsoDate: '2026-09-28',
    programSubtitle: '28 Sep – 17 Oct 2026 · Waaz Mubarak programme',
    upcomingSchedule: null,
    isCurrent: false,
    status: 'PUBLISHED',
    verifiedByAdmin: true,
    submittedByAdminId: null,
    submittedByEmail: null,
    approvedByAdminId: null,
    approvedByEmail: null,
  },
  {
    currentCity: 'Surat',
    country: 'India',
    arrivedIsoDate: '2026-09-05',
    programSubtitle: '5 Sep – 26 Sep 2026 · Aljamea-tus-Saifiyah',
    upcomingSchedule: null,
    isCurrent: false,
    status: 'PUBLISHED',
    verifiedByAdmin: true,
    submittedByAdminId: null,
    submittedByEmail: null,
    approvedByAdminId: null,
    approvedByEmail: null,
  },
];

@Injectable()
export class QaiyaamService {
  private readonly logger = new Logger(QaiyaamService.name);
  private dbSeeded = false;
  private fallbackRecords: QaiyaamTrailRecord[] = INITIAL_QAIYAAM_SEED.map((item, idx) => ({
    ...item,
    id: `qaiyaam-seed-${idx + 1}`,
    updatedAt: new Date().toISOString(),
  }));

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private async ensureDbSeeded(): Promise<void> {
    if (!this.prisma.connected || this.dbSeeded) {
      return;
    }
    try {
      const count = await this.prisma.client.qaiyaamRecord.count();
      if (count === 0) {
        await this.prisma.client.qaiyaamRecord.createMany({
          data: INITIAL_QAIYAAM_SEED.map((item) => ({
            currentCity: item.currentCity,
            country: item.country,
            arrivedDate: new Date(`${item.arrivedIsoDate}T00:00:00.000Z`),
            programSubtitle: item.programSubtitle ?? null,
            upcomingSchedule: item.upcomingSchedule ?? null,
            isCurrent: item.isCurrent,
            status: item.status,
            verifiedByAdmin: item.verifiedByAdmin,
          })),
        });
      }
      this.dbSeeded = true;
    } catch (err) {
      this.logger.warn(`Qaiyaam DB seed skipped: ${(err as Error).message}`);
    }
  }

  private mapDbRow(row: {
    id: string;
    currentCity: string;
    country: string;
    arrivedDate: Date;
    programSubtitle: string | null;
    upcomingSchedule: string | null;
    isCurrent: boolean;
    status: string;
    verifiedByAdmin: boolean;
    submittedByAdminId: string | null;
    submittedByEmail: string | null;
    approvedByAdminId: string | null;
    approvedByEmail: string | null;
    updatedAt: Date;
  }): QaiyaamTrailRecord {
    return {
      id: row.id,
      currentCity: row.currentCity,
      country: row.country,
      arrivedIsoDate: row.arrivedDate.toISOString().split('T')[0],
      programSubtitle: row.programSubtitle,
      upcomingSchedule: row.upcomingSchedule,
      isCurrent: row.isCurrent,
      status: row.status as QaiyaamApprovalStatus,
      verifiedByAdmin: row.verifiedByAdmin,
      submittedByAdminId: row.submittedByAdminId,
      submittedByEmail: row.submittedByEmail,
      approvedByAdminId: row.approvedByAdminId,
      approvedByEmail: row.approvedByEmail,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async loadAllRecords(): Promise<QaiyaamTrailRecord[]> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.qaiyaamRecord.findMany({
          orderBy: [{ arrivedDate: 'desc' }, { createdAt: 'desc' }],
        });
        if (rows.length > 0) {
          return rows.map((r) => this.mapDbRow(r));
        }
      } catch (err) {
        this.logger.warn(`Qaiyaam fallback read: ${(err as Error).message}`);
      }
    }

    return [...this.fallbackRecords].sort((a, b) =>
      b.arrivedIsoDate.localeCompare(a.arrivedIsoDate),
    );
  }

  async getPublicOverview(): Promise<PublicQaiyaamOverview> {
    const records = await this.loadAllRecords();
    const published = records.filter((r) => r.status === 'PUBLISHED');
    const current =
      published.find((r) => r.isCurrent) ??
      published[0] ?? {
        id: 'default-qaiyaam',
        currentCity: 'Mumbai',
        country: 'India',
        arrivedIsoDate: '2026-11-28',
        programSubtitle: 'Saifee Masjid Waaz Mubarak programme',
        upcomingSchedule: 'Next: Waaz Mubarak · Saifee Masjid, 6:00 PM',
        verifiedByAdmin: true,
        updatedAt: new Date().toISOString(),
      };

    const trail = published
      .filter((r) => r.id !== current.id)
      .slice(0, 30)
      .map((r) => ({
        id: r.id,
        city: r.currentCity,
        country: r.country,
        arrivedIsoDate: r.arrivedIsoDate,
        programSubtitle: r.programSubtitle ?? null,
      }));

    return {
      current: {
        id: current.id,
        currentCity: current.currentCity,
        country: current.country,
        arrivedIsoDate: current.arrivedIsoDate,
        programSubtitle: current.programSubtitle ?? null,
        upcomingSchedule: current.upcomingSchedule ?? null,
        verifiedByAdmin: current.verifiedByAdmin,
        updatedAt: current.updatedAt,
      },
      trail,
    };
  }

  async listAdminRecords(): Promise<QaiyaamTrailRecord[]> {
    const records = await this.loadAllRecords();
    return records.sort((a, b) => {
      if (a.status === 'PENDING_APPROVAL' && b.status !== 'PENDING_APPROVAL') return -1;
      if (b.status === 'PENDING_APPROVAL' && a.status !== 'PENDING_APPROVAL') return 1;
      if (a.isCurrent && !b.isCurrent) return -1;
      if (b.isCurrent && !a.isCurrent) return 1;
      return b.arrivedIsoDate.localeCompare(a.arrivedIsoDate);
    });
  }

  async submitUpdate(
    actor: AuthenticatedAdmin,
    dto: CreateQaiyaamUpdateDto,
  ): Promise<QaiyaamTrailRecord> {
    await this.ensureDbSeeded();
    const isSuperAdmin = actor.role === 'SUPER_ADMIN';
    const makeCurrent = dto.makeCurrent ?? true;
    const status: QaiyaamApprovalStatus = isSuperAdmin ? 'PUBLISHED' : 'PENDING_APPROVAL';
    const shouldBeCurrent = isSuperAdmin && makeCurrent;

    if (this.prisma.connected) {
      try {
        const created = await this.prisma.client.$transaction(async (tx) => {
          if (shouldBeCurrent) {
            await tx.qaiyaamRecord.updateMany({
              where: { isCurrent: true },
              data: { isCurrent: false },
            });
          }

          return tx.qaiyaamRecord.create({
            data: {
              currentCity: dto.currentCity.trim(),
              country: dto.country.trim(),
              arrivedDate: new Date(`${dto.arrivedIsoDate}T00:00:00.000Z`),
              programSubtitle: dto.programSubtitle?.trim() || null,
              upcomingSchedule: dto.upcomingSchedule?.trim() || null,
              isCurrent: shouldBeCurrent,
              status,
              verifiedByAdmin: isSuperAdmin,
              submittedByAdminId: actor.id,
              submittedByEmail: actor.email,
              approvedByAdminId: isSuperAdmin ? actor.id : null,
              approvedByEmail: isSuperAdmin ? actor.email : null,
            },
          });
        });

        const mapped = this.mapDbRow(created);
        await this.auditLog.record({
          actor,
          action: isSuperAdmin ? 'QAIYAAM_PUBLISHED' : 'QAIYAAM_SUBMITTED_FOR_APPROVAL',
          entityType: 'QAIYAAM',
          entityId: mapped.id,
          summary: isSuperAdmin
            ? `Published Qaiyaam Sharif: ${mapped.currentCity}, ${mapped.country}`
            : `Submitted Qaiyaam Sharif update (${mapped.currentCity}, ${mapped.country}) for second-admin approval`,
          afterSnapshot: { ...mapped },
        });
        return mapped;
      } catch (err) {
        this.logger.warn(`Qaiyaam submit fallback: ${(err as Error).message}`);
      }
    }

    if (shouldBeCurrent) {
      this.fallbackRecords = this.fallbackRecords.map((r) => ({ ...r, isCurrent: false }));
    }
    const fb: QaiyaamTrailRecord = {
      id: `qaiyaam-${Date.now()}`,
      currentCity: dto.currentCity.trim(),
      country: dto.country.trim(),
      arrivedIsoDate: dto.arrivedIsoDate,
      programSubtitle: dto.programSubtitle?.trim() || null,
      upcomingSchedule: dto.upcomingSchedule?.trim() || null,
      isCurrent: shouldBeCurrent,
      status,
      verifiedByAdmin: isSuperAdmin,
      submittedByAdminId: actor.id,
      submittedByEmail: actor.email,
      approvedByAdminId: isSuperAdmin ? actor.id : null,
      approvedByEmail: isSuperAdmin ? actor.email : null,
      updatedAt: new Date().toISOString(),
    };
    this.fallbackRecords.unshift(fb);

    await this.auditLog.record({
      actor,
      action: isSuperAdmin ? 'QAIYAAM_PUBLISHED' : 'QAIYAAM_SUBMITTED_FOR_APPROVAL',
      entityType: 'QAIYAAM',
      entityId: fb.id,
      summary: isSuperAdmin
        ? `Published Qaiyaam Sharif: ${fb.currentCity}, ${fb.country}`
        : `Submitted Qaiyaam Sharif update (${fb.currentCity}, ${fb.country}) for second-admin approval`,
      afterSnapshot: { ...fb },
    });
    return fb;
  }

  async approvePending(
    actor: AuthenticatedAdmin,
    id: string,
  ): Promise<QaiyaamTrailRecord> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.qaiyaamRecord.findUnique({
          where: { id },
        });
        if (!existing) {
          throw new NotFoundException('Qaiyaam record not found.');
        }
        if (existing.status !== 'PENDING_APPROVAL') {
          throw new BadRequestException('This Qaiyaam entry is not awaiting approval.');
        }
        if (
          existing.submittedByAdminId === actor.id &&
          actor.role !== 'SUPER_ADMIN'
        ) {
          throw new ForbiddenException(
            'Dual-admin verification required: a different administrator must approve your submission.',
          );
        }

        const before = this.mapDbRow(existing);
        const updated = await this.prisma.client.$transaction(async (tx) => {
          await tx.qaiyaamRecord.updateMany({
            where: { isCurrent: true },
            data: { isCurrent: false },
          });
          return tx.qaiyaamRecord.update({
            where: { id },
            data: {
              status: 'PUBLISHED',
              isCurrent: true,
              verifiedByAdmin: true,
              approvedByAdminId: actor.id,
              approvedByEmail: actor.email,
            },
          });
        });

        const after = this.mapDbRow(updated);
        await this.auditLog.record({
          actor,
          action: 'QAIYAAM_APPROVED',
          entityType: 'QAIYAAM',
          entityId: id,
          summary: `Approved & published Qaiyaam Sharif: ${after.currentCity}, ${after.country}`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });
        return after;
      } catch (err) {
        if (
          err instanceof NotFoundException ||
          err instanceof BadRequestException ||
          err instanceof ForbiddenException
        ) {
          throw err;
        }
      }
    }

    const idx = this.fallbackRecords.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new NotFoundException('Qaiyaam record not found.');
    }
    const target = this.fallbackRecords[idx];
    if (target.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('This Qaiyaam entry is not awaiting approval.');
    }
    if (target.submittedByAdminId === actor.id && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Dual-admin verification required: a different administrator must approve your submission.',
      );
    }

    const before = { ...target };
    this.fallbackRecords = this.fallbackRecords.map((r) => ({
      ...r,
      isCurrent: false,
    }));
    const after: QaiyaamTrailRecord = {
      ...before,
      status: 'PUBLISHED',
      isCurrent: true,
      verifiedByAdmin: true,
      approvedByAdminId: actor.id,
      approvedByEmail: actor.email,
      updatedAt: new Date().toISOString(),
    };
    this.fallbackRecords[idx] = after;

    await this.auditLog.record({
      actor,
      action: 'QAIYAAM_APPROVED',
      entityType: 'QAIYAAM',
      entityId: id,
      summary: `Approved & published Qaiyaam Sharif: ${after.currentCity}, ${after.country}`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...after },
    });
    return after;
  }

  async rejectPending(
    actor: AuthenticatedAdmin,
    id: string,
  ): Promise<QaiyaamTrailRecord> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.qaiyaamRecord.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundException('Qaiyaam record not found.');
        }
        const before = this.mapDbRow(existing);
        const updated = await this.prisma.client.qaiyaamRecord.update({
          where: { id },
          data: {
            status: 'REJECTED',
            isCurrent: false,
            approvedByAdminId: actor.id,
            approvedByEmail: actor.email,
          },
        });
        const after = this.mapDbRow(updated);
        await this.auditLog.record({
          actor,
          action: 'QAIYAAM_REJECTED',
          entityType: 'QAIYAAM',
          entityId: id,
          summary: `Rejected pending Qaiyaam entry for ${after.currentCity}, ${after.country}`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });
        return after;
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
      }
    }

    const idx = this.fallbackRecords.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new NotFoundException('Qaiyaam record not found.');
    }
    const before = { ...this.fallbackRecords[idx] };
    const after: QaiyaamTrailRecord = {
      ...before,
      status: 'REJECTED',
      isCurrent: false,
      approvedByAdminId: actor.id,
      approvedByEmail: actor.email,
      updatedAt: new Date().toISOString(),
    };
    this.fallbackRecords[idx] = after;
    await this.auditLog.record({
      actor,
      action: 'QAIYAAM_REJECTED',
      entityType: 'QAIYAAM',
      entityId: id,
      summary: `Rejected pending Qaiyaam entry for ${after.currentCity}, ${after.country}`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...after },
    });
    return after;
  }

  async updateRecord(
    actor: AuthenticatedAdmin,
    id: string,
    dto: UpdateQaiyaamRecordDto,
  ): Promise<QaiyaamTrailRecord> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.qaiyaamRecord.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundException('Qaiyaam record not found.');
        }
        if (existing.isCurrent && actor.role !== 'SUPER_ADMIN') {
          throw new ForbiddenException(
            'Only SUPER_ADMIN can directly edit the live Qaiyaam Sharif card. Submit a new update for dual-admin review instead.',
          );
        }

        const before = this.mapDbRow(existing);
        const updated = await this.prisma.client.qaiyaamRecord.update({
          where: { id },
          data: {
            ...(dto.currentCity !== undefined ? { currentCity: dto.currentCity.trim() } : {}),
            ...(dto.country !== undefined ? { country: dto.country.trim() } : {}),
            ...(dto.arrivedIsoDate !== undefined
              ? { arrivedDate: new Date(`${dto.arrivedIsoDate}T00:00:00.000Z`) }
              : {}),
            ...(dto.programSubtitle !== undefined
              ? { programSubtitle: dto.programSubtitle?.trim() || null }
              : {}),
            ...(dto.upcomingSchedule !== undefined
              ? { upcomingSchedule: dto.upcomingSchedule?.trim() || null }
              : {}),
          },
        });
        const after = this.mapDbRow(updated);
        await this.auditLog.record({
          actor,
          action: 'QAIYAAM_UPDATED',
          entityType: 'QAIYAAM',
          entityId: id,
          summary: `Edited Qaiyaam record (${after.currentCity}, ${after.country})`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });
        return after;
      } catch (err) {
        if (err instanceof NotFoundException || err instanceof ForbiddenException) {
          throw err;
        }
      }
    }

    const idx = this.fallbackRecords.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new NotFoundException('Qaiyaam record not found.');
    }
    if (this.fallbackRecords[idx].isCurrent && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Only SUPER_ADMIN can directly edit the live Qaiyaam Sharif card.',
      );
    }
    const before = { ...this.fallbackRecords[idx] };
    const after: QaiyaamTrailRecord = {
      ...before,
      ...(dto.currentCity !== undefined ? { currentCity: dto.currentCity.trim() } : {}),
      ...(dto.country !== undefined ? { country: dto.country.trim() } : {}),
      ...(dto.arrivedIsoDate !== undefined ? { arrivedIsoDate: dto.arrivedIsoDate } : {}),
      ...(dto.programSubtitle !== undefined
        ? { programSubtitle: dto.programSubtitle?.trim() || null }
        : {}),
      ...(dto.upcomingSchedule !== undefined
        ? { upcomingSchedule: dto.upcomingSchedule?.trim() || null }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    this.fallbackRecords[idx] = after;
    await this.auditLog.record({
      actor,
      action: 'QAIYAAM_UPDATED',
      entityType: 'QAIYAAM',
      entityId: id,
      summary: `Edited Qaiyaam record (${after.currentCity}, ${after.country})`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...after },
    });
    return after;
  }

  async deleteRecord(
    actor: AuthenticatedAdmin,
    id: string,
  ): Promise<{ deleted: boolean }> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.qaiyaamRecord.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundException('Qaiyaam record not found.');
        }
        if (existing.isCurrent) {
          throw new BadRequestException(
            'Cannot delete the currently active Qaiyaam Sharif location. Publish a new current location first.',
          );
        }
        const before = this.mapDbRow(existing);
        await this.prisma.client.qaiyaamRecord.delete({ where: { id } });
        await this.auditLog.record({
          actor,
          action: 'QAIYAAM_DELETED',
          entityType: 'QAIYAAM',
          entityId: id,
          summary: `Deleted Noor Trail history entry (${before.currentCity}, ${before.country})`,
          beforeSnapshot: { ...before },
        });
        return { deleted: true };
      } catch (err) {
        if (err instanceof NotFoundException || err instanceof BadRequestException) {
          throw err;
        }
      }
    }

    const idx = this.fallbackRecords.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new NotFoundException('Qaiyaam record not found.');
    }
    if (this.fallbackRecords[idx].isCurrent) {
      throw new BadRequestException(
        'Cannot delete the currently active Qaiyaam Sharif location.',
      );
    }
    const [removed] = this.fallbackRecords.splice(idx, 1);
    await this.auditLog.record({
      actor,
      action: 'QAIYAAM_DELETED',
      entityType: 'QAIYAAM',
      entityId: id,
      summary: `Deleted Noor Trail history entry (${removed.currentCity}, ${removed.country})`,
      beforeSnapshot: { ...removed },
    });
    return { deleted: true };
  }
}
