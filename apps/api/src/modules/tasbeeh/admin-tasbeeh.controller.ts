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
import { AdminTasbeehItem } from '@bohra-sphere/shared-types';
import { CurrentAdmin } from '../admin-auth/admin-auth.decorators';
import { AdminJwtGuard } from '../admin-auth/admin-auth.guards';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { PatchAdminTasbeehDto, UpsertAdminTasbeehDto } from './dto/tasbeeh.dto';
import { TasbeehService } from './tasbeeh.service';

@ApiTags('Admin - Tasbeeh & Amal Catalog')
@ApiBearerAuth()
@UseGuards(AdminJwtGuard)
@Controller('admin/tasbeeh')
export class AdminTasbeehController {
  constructor(private readonly tasbeehService: TasbeehService) {}

  @Get()
  @ApiOperation({ summary: 'List all Tasbeeh catalog items (active & hidden)' })
  @ApiOkResponse({ description: 'Admin Tasbeeh catalog' })
  async listAll(): Promise<AdminTasbeehItem[]> {
    return this.tasbeehService.listAdminCatalog();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new Tasbeeh entry with RTL Arabic script & goal' })
  @ApiCreatedResponse({ description: 'Created Tasbeeh entry' })
  async create(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Body() dto: UpsertAdminTasbeehDto,
  ): Promise<AdminTasbeehItem> {
    return this.tasbeehService.createTasbeeh(actor, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Edit Tasbeeh text, toggle Active/Hidden, or pin as Today’s Featured Tasbeeh',
  })
  @ApiOkResponse({ description: 'Updated Tasbeeh entry' })
  async update(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
    @Body() dto: PatchAdminTasbeehDto,
  ): Promise<AdminTasbeehItem> {
    return this.tasbeehService.updateTasbeeh(actor, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete or archive a Tasbeeh catalog entry' })
  @ApiOkResponse({ description: 'Deletion confirmation' })
  async remove(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
  ): Promise<{ deleted: boolean }> {
    return this.tasbeehService.deleteTasbeeh(actor, id);
  }
}
