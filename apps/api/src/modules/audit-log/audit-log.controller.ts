import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AdminAuditLogItem } from '@bohra-sphere/shared-types';
import { AdminJwtGuard } from '../admin-auth/admin-auth.guards';
import { AuditLogService } from './audit-log.service';

@ApiTags('Admin - Audit Logs')
@ApiBearerAuth()
@UseGuards(AdminJwtGuard)
@Controller('admin/audit-logs')
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  @ApiOperation({ summary: 'List immutable admin audit trail entries' })
  @ApiQuery({ name: 'entityType', required: false })
  @ApiQuery({ name: 'adminEmail', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiOkResponse({ description: 'Recent audit log entries' })
  async list(
    @Query('entityType') entityType?: string,
    @Query('adminEmail') adminEmail?: string,
    @Query('limit') limitRaw?: string,
  ): Promise<AdminAuditLogItem[]> {
    const parsedLimit = limitRaw ? parseInt(limitRaw, 10) : 50;
    return this.auditLogService.listLogs({
      entityType,
      adminEmail,
      limit: Number.isNaN(parsedLimit) ? 50 : parsedLimit,
    });
  }
}
