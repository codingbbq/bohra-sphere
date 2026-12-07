import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  AdminLoginResponse,
  AdminRole,
  AdminUserProfile,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AdminJwtTokenPayload, AuthenticatedAdmin } from './admin-jwt.types';
import {
  AdminLoginDto,
  CreateAdminAccountDto,
  UpdateAdminAccountDto,
} from './dto/admin-auth.dto';
import { hashAdminPassword, verifyAdminPassword } from './password.util';

interface FallbackAdminRecord extends AdminUserProfile {
  passwordHash: string;
}

@Injectable()
export class AdminAuthService {
  private readonly logger = new Logger(AdminAuthService.name);
  private dbSeeded = false;
  private fallbackAdmins: FallbackAdminRecord[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditLog: AuditLogService,
  ) {
    const seedEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@bohrasphere.com')
      .trim()
      .toLowerCase();
    const seedPassword = process.env.ADMIN_SEED_PASSWORD || 'ChangeMe123!';
    const seedName = process.env.ADMIN_SEED_NAME || 'Bohra Sphere Super Admin';

    this.fallbackAdmins = [
      {
        id: '00000000-0000-4000-8000-000000000001',
        email: seedEmail,
        displayName: seedName,
        role: 'SUPER_ADMIN',
        isActive: true,
        lastLoginAt: null,
        createdAt: new Date().toISOString(),
        passwordHash: hashAdminPassword(seedPassword),
      },
    ];
  }

  private async ensureDbSeeded(): Promise<void> {
    if (!this.prisma.connected || this.dbSeeded) {
      return;
    }
    try {
      const seedEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@bohrasphere.com')
        .trim()
        .toLowerCase();
      const seedPassword = process.env.ADMIN_SEED_PASSWORD || 'ChangeMe123!';
      const seedName = process.env.ADMIN_SEED_NAME || 'Bohra Sphere Super Admin';

      const count = await this.prisma.client.adminAccount.count();
      if (count === 0) {
        await this.prisma.client.adminAccount.create({
          data: {
            email: seedEmail,
            passwordHash: hashAdminPassword(seedPassword),
            displayName: seedName,
            role: 'SUPER_ADMIN',
            isActive: true,
          },
        });
        this.logger.log(`Seeded initial SUPER_ADMIN account (${seedEmail}) in PostgreSQL.`);
      }
      this.dbSeeded = true;
    } catch (err) {
      this.logger.warn(`Admin DB seed skipped: ${(err as Error).message}`);
    }
  }

  private toProfile(row: {
    id: string;
    email: string;
    displayName: string;
    role: string;
    isActive: boolean;
    lastLoginAt?: Date | string | null;
    createdAt: Date | string;
  }): AdminUserProfile {
    return {
      id: row.id,
      email: row.email,
      displayName: row.displayName,
      role: row.role as AdminRole,
      isActive: row.isActive,
      lastLoginAt:
        row.lastLoginAt instanceof Date
          ? row.lastLoginAt.toISOString()
          : row.lastLoginAt ?? null,
      createdAt:
        row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    };
  }

  async verifyActiveAdmin(adminId: string): Promise<AuthenticatedAdmin | null> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const row = await this.prisma.client.adminAccount.findUnique({
          where: { id: adminId },
        });
        if (!row || !row.isActive) {
          return null;
        }
        return {
          id: row.id,
          email: row.email,
          displayName: row.displayName,
          role: row.role as AdminRole,
        };
      } catch {
        // Fallback below
      }
    }

    const fb = this.fallbackAdmins.find((a) => a.id === adminId && a.isActive);
    if (!fb) {
      return null;
    }
    return {
      id: fb.id,
      email: fb.email,
      displayName: fb.displayName,
      role: fb.role,
    };
  }

  async login(dto: AdminLoginDto): Promise<AdminLoginResponse> {
    await this.ensureDbSeeded();
    const email = dto.email.trim().toLowerCase();

    if (this.prisma.connected) {
      try {
        const row = await this.prisma.client.adminAccount.findUnique({
          where: { email },
        });
        if (!row || !verifyAdminPassword(dto.password, row.passwordHash)) {
          throw new UnauthorizedException('Invalid email or password.');
        }
        if (!row.isActive) {
          throw new UnauthorizedException('This admin account has been deactivated.');
        }

        const updated = await this.prisma.client.adminAccount.update({
          where: { id: row.id },
          data: { lastLoginAt: new Date() },
        });

        const profile = this.toProfile(updated);
        const tokenPayload: AdminJwtTokenPayload = {
          sub: profile.id,
          email: profile.email,
          displayName: profile.displayName,
          role: profile.role,
          type: 'admin',
        };
        const accessToken = await this.jwtService.signAsync(tokenPayload);

        await this.auditLog.record({
          actor: {
            id: profile.id,
            email: profile.email,
            displayName: profile.displayName,
            role: profile.role,
          },
          action: 'ADMIN_LOGIN',
          entityType: 'ADMIN_AUTH',
          entityId: profile.id,
          summary: `${profile.displayName} (${profile.role}) signed in to Admin Portal`,
        });

        return { accessToken, admin: profile };
      } catch (err) {
        if (err instanceof UnauthorizedException) {
          throw err;
        }
        this.logger.warn(`Admin login falling back to in-memory store: ${(err as Error).message}`);
      }
    }

    const match = this.fallbackAdmins.find((a) => a.email === email);
    if (!match || !verifyAdminPassword(dto.password, match.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    if (!match.isActive) {
      throw new UnauthorizedException('This admin account has been deactivated.');
    }
    match.lastLoginAt = new Date().toISOString();
    const profile = this.toProfile(match);
    const tokenPayload: AdminJwtTokenPayload = {
      sub: profile.id,
      email: profile.email,
      displayName: profile.displayName,
      role: profile.role,
      type: 'admin',
    };
    const accessToken = await this.jwtService.signAsync(tokenPayload);

    await this.auditLog.record({
      actor: {
        id: profile.id,
        email: profile.email,
        displayName: profile.displayName,
        role: profile.role,
      },
      action: 'ADMIN_LOGIN',
      entityType: 'ADMIN_AUTH',
      entityId: profile.id,
      summary: `${profile.displayName} (${profile.role}) signed in to Admin Portal`,
    });

    return { accessToken, admin: profile };
  }

  async getMe(adminId: string): Promise<AdminUserProfile> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const row = await this.prisma.client.adminAccount.findUnique({
          where: { id: adminId },
        });
        if (!row) {
          throw new NotFoundException('Admin account not found.');
        }
        return this.toProfile(row);
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
      }
    }

    const fb = this.fallbackAdmins.find((a) => a.id === adminId);
    if (!fb) {
      throw new NotFoundException('Admin account not found.');
    }
    return this.toProfile(fb);
  }

  async listAccounts(): Promise<AdminUserProfile[]> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.adminAccount.findMany({
          orderBy: { createdAt: 'asc' },
        });
        return rows.map((r) => this.toProfile(r));
      } catch (err) {
        this.logger.warn(`Admin list fallback: ${(err as Error).message}`);
      }
    }

    return this.fallbackAdmins.map((a) => this.toProfile(a));
  }

  async createAccount(
    actor: AuthenticatedAdmin,
    dto: CreateAdminAccountDto,
  ): Promise<AdminUserProfile> {
    await this.ensureDbSeeded();
    const email = dto.email.trim().toLowerCase();
    const passwordHash = hashAdminPassword(dto.password);

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.adminAccount.findUnique({
          where: { email },
        });
        if (existing) {
          throw new ConflictException(`An admin account with email ${email} already exists.`);
        }

        const created = await this.prisma.client.adminAccount.create({
          data: {
            email,
            passwordHash,
            displayName: dto.displayName.trim(),
            role: dto.role,
            isActive: true,
          },
        });

        const profile = this.toProfile(created);
        await this.auditLog.record({
          actor,
          action: 'ADMIN_ACCOUNT_CREATED',
          entityType: 'ADMIN_ACCOUNT',
          entityId: profile.id,
          summary: `Created ${profile.role} account for ${profile.email}`,
          afterSnapshot: { ...profile },
        });
        return profile;
      } catch (err) {
        if (err instanceof ConflictException) throw err;
        this.logger.warn(`Admin create fallback: ${(err as Error).message}`);
      }
    }

    if (this.fallbackAdmins.some((a) => a.email === email)) {
      throw new ConflictException(`An admin account with email ${email} already exists.`);
    }
    const fbCreated: FallbackAdminRecord = {
      id: `admin-${Date.now()}`,
      email,
      displayName: dto.displayName.trim(),
      role: dto.role,
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
      passwordHash,
    };
    this.fallbackAdmins.push(fbCreated);
    const profile = this.toProfile(fbCreated);
    await this.auditLog.record({
      actor,
      action: 'ADMIN_ACCOUNT_CREATED',
      entityType: 'ADMIN_ACCOUNT',
      entityId: profile.id,
      summary: `Created ${profile.role} account for ${profile.email}`,
      afterSnapshot: { ...profile },
    });
    return profile;
  }

  async updateAccount(
    actor: AuthenticatedAdmin,
    id: string,
    dto: UpdateAdminAccountDto,
  ): Promise<AdminUserProfile> {
    await this.ensureDbSeeded();

    if (id === actor.id && (dto.isActive === false || (dto.role && dto.role !== 'SUPER_ADMIN'))) {
      throw new BadRequestException(
        'You cannot deactivate or demote your own active Super Admin session.',
      );
    }

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.adminAccount.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundException('Admin account not found.');
        }

        const before = this.toProfile(existing);
        const updated = await this.prisma.client.adminAccount.update({
          where: { id },
          data: {
            ...(dto.displayName !== undefined ? { displayName: dto.displayName.trim() } : {}),
            ...(dto.role !== undefined ? { role: dto.role } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
            ...(dto.password ? { passwordHash: hashAdminPassword(dto.password) } : {}),
          },
        });
        const after = this.toProfile(updated);

        await this.auditLog.record({
          actor,
          action: 'ADMIN_ACCOUNT_UPDATED',
          entityType: 'ADMIN_ACCOUNT',
          entityId: id,
          summary: `Updated admin account ${after.email} (role=${after.role}, active=${after.isActive})`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });
        return after;
      } catch (err) {
        if (err instanceof NotFoundException || err instanceof BadRequestException) {
          throw err;
        }
      }
    }

    const idx = this.fallbackAdmins.findIndex((a) => a.id === id);
    if (idx === -1) {
      throw new NotFoundException('Admin account not found.');
    }
    const before = this.toProfile(this.fallbackAdmins[idx]);
    const target = this.fallbackAdmins[idx];
    if (dto.displayName !== undefined) target.displayName = dto.displayName.trim();
    if (dto.role !== undefined) target.role = dto.role;
    if (dto.isActive !== undefined) target.isActive = dto.isActive;
    if (dto.password) target.passwordHash = hashAdminPassword(dto.password);

    const after = this.toProfile(target);
    await this.auditLog.record({
      actor,
      action: 'ADMIN_ACCOUNT_UPDATED',
      entityType: 'ADMIN_ACCOUNT',
      entityId: id,
      summary: `Updated admin account ${after.email} (role=${after.role}, active=${after.isActive})`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...after },
    });
    return after;
  }
}
