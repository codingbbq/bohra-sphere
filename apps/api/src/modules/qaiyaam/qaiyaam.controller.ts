import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  PublicQaiyaamOverview,
  QaiyaamTrailRecord,
} from '@bohra-sphere/shared-types';
import { CurrentAdmin } from '../admin-auth/admin-auth.decorators';
import { AdminJwtGuard } from '../admin-auth/admin-auth.guards';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import {
  CreateQaiyaamUpdateDto,
  UpdateQaiyaamRecordDto,
} from './dto/qaiyaam.dto';
import { QaiyaamService } from './qaiyaam.service';

@ApiTags('Qaiyaam Sharif & Noor Trail')
@Controller()
export class QaiyaamController {
  constructor(private readonly qaiyaamService: QaiyaamService) {}

  @Get('qaiyaam')
  @ApiOperation({
    summary: 'Get current verified Qaiyaam Sharif location & last 30 Noor Trail stops',
  })
  @ApiOkResponse({ description: 'Current location and chronological Noor Trail' })
  async getPublicOverview(): Promise<PublicQaiyaamOverview> {
    return this.qaiyaamService.getPublicOverview();
  }

  @Get('admin/qaiyaam')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({
    summary: 'List all Qaiyaam Sharif records including pending approval queue',
  })
  @ApiOkResponse({ description: 'Admin Qaiyaam records' })
  async listAdmin(): Promise<QaiyaamTrailRecord[]> {
    return this.qaiyaamService.listAdminRecords();
  }

  @Post('admin/qaiyaam')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({
    summary:
      'Submit Qaiyaam Sharif update (publishes directly for SUPER_ADMIN; enters two-admin queue for ADMIN)',
  })
  @ApiCreatedResponse({ description: 'Created or published Qaiyaam record' })
  async submit(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Body() dto: CreateQaiyaamUpdateDto,
  ): Promise<QaiyaamTrailRecord> {
    return this.qaiyaamService.submitUpdate(actor, dto);
  }

  @Post('admin/qaiyaam/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({ summary: 'Approve and publish a pending Qaiyaam Sharif update' })
  @ApiOkResponse({ description: 'Published Qaiyaam record' })
  async approve(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
  ): Promise<QaiyaamTrailRecord> {
    return this.qaiyaamService.approvePending(actor, id);
  }

  @Post('admin/qaiyaam/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({ summary: 'Reject a pending Qaiyaam Sharif submission' })
  @ApiOkResponse({ description: 'Rejected Qaiyaam record' })
  async reject(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
  ): Promise<QaiyaamTrailRecord> {
    return this.qaiyaamService.rejectPending(actor, id);
  }

  @Patch('admin/qaiyaam/:id')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({ summary: 'Edit a Qaiyaam Sharif or Noor Trail entry' })
  @ApiOkResponse({ description: 'Updated Qaiyaam record' })
  async update(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
    @Body() dto: UpdateQaiyaamRecordDto,
  ): Promise<QaiyaamTrailRecord> {
    return this.qaiyaamService.updateRecord(actor, id, dto);
  }

  @Delete('admin/qaiyaam/:id')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({ summary: 'Delete a non-current Noor Trail entry' })
  @ApiOkResponse({ description: 'Deletion confirmation' })
  async remove(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
  ): Promise<{ deleted: boolean }> {
    return this.qaiyaamService.deleteRecord(actor, id);
  }
}
