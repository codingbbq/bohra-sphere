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
import { AdminZiyaratSiteItem } from '@bohra-sphere/shared-types';
import { CurrentAdmin } from '../admin-auth/admin-auth.decorators';
import { AdminJwtGuard } from '../admin-auth/admin-auth.guards';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import {
  PatchAdminZiyaratSiteDto,
  UpsertAdminZiyaratSiteDto,
} from './dto/admin-ziyarat-site.dto';
import { ZiyaratService } from './ziyarat.service';

@ApiTags('Admin - Ziyarat Directory CRUD')
@ApiBearerAuth()
@UseGuards(AdminJwtGuard)
@Controller('admin/ziyarat-sites')
export class AdminZiyaratController {
  constructor(private readonly ziyaratService: ZiyaratService) {}

  @Get()
  @ApiOperation({
    summary: 'List all Ziyarat sites (active & archived) with visit counts and geofence config',
  })
  @ApiOkResponse({ description: 'All Ziyarat sites for Admin management' })
  async listAll(): Promise<AdminZiyaratSiteItem[]> {
    return this.ziyaratService.listAdminSites();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new Ziyarat site and optionally sync its Urus to Calendar' })
  @ApiCreatedResponse({ description: 'Created Ziyarat site' })
  async create(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Body() dto: UpsertAdminZiyaratSiteDto,
  ): Promise<AdminZiyaratSiteItem> {
    return this.ziyaratService.createAdminSite(actor, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update Ziyarat site metadata, coordinates, geofence, or Active/Featured toggle' })
  @ApiOkResponse({ description: 'Updated Ziyarat site' })
  async update(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
    @Body() dto: PatchAdminZiyaratSiteDto,
  ): Promise<AdminZiyaratSiteItem> {
    return this.ziyaratService.updateAdminSite(actor, id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an unvisited Ziyarat site (blocked with 409 if pilgrim visits exist)',
  })
  @ApiOkResponse({ description: 'Deletion confirmation' })
  async remove(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
  ): Promise<{ deleted: boolean }> {
    return this.ziyaratService.deleteAdminSite(actor, id);
  }
}
