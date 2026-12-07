import {
  Body,
  Controller,
  Delete,
  Get,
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
import { AdminMiqaatItem } from '@bohra-sphere/shared-types';
import { CurrentAdmin } from '../admin-auth/admin-auth.decorators';
import { AdminJwtGuard } from '../admin-auth/admin-auth.guards';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { CalendarService } from './calendar.service';
import { PatchAdminMiqaatDto, UpsertAdminMiqaatDto } from './dto/admin-miqaat.dto';

@ApiTags('Admin - Fatemi Calendar & Miqaats')
@ApiBearerAuth()
@UseGuards(AdminJwtGuard)
@Controller('admin/miqaats')
export class AdminCalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get()
  @ApiOperation({
    summary:
      'List all Fatemi Calendar & Miqaat days (active & hidden) with countdowns and admin prep notes',
  })
  @ApiOkResponse({ description: 'Enriched admin Miqaat items sorted by upcoming horizon' })
  async listAll(): Promise<AdminMiqaatItem[]> {
    return this.calendarService.listAdminMiqaats();
  }

  @Post()
  @ApiOperation({
    summary: 'Create a recurring Misri Miqaat or one-off/year-specific calendar observance',
  })
  @ApiCreatedResponse({ description: 'Created Miqaat entry' })
  async create(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Body() dto: UpsertAdminMiqaatDto,
  ): Promise<AdminMiqaatItem> {
    return this.calendarService.createAdminMiqaat(actor, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update Miqaat details, public Amal notes, private prep notes, or Show/Hide toggle',
  })
  @ApiOkResponse({ description: 'Updated Miqaat entry' })
  async update(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
    @Body() dto: PatchAdminMiqaatDto,
  ): Promise<AdminMiqaatItem> {
    return this.calendarService.updateAdminMiqaat(actor, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a Miqaat or one-off calendar entry' })
  @ApiOkResponse({ description: 'Deletion confirmation' })
  async remove(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
  ): Promise<{ deleted: boolean }> {
    return this.calendarService.deleteAdminMiqaat(actor, id);
  }
}
