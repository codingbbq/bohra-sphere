import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  FeatureFlagItem,
  ResolvedClientFeatureFlagsResponse,
} from '@bohra-sphere/shared-types';
import { CurrentAdmin } from '../admin-auth/admin-auth.decorators';
import {
  AdminJwtGuard,
  OptionalAdminJwtGuard,
} from '../admin-auth/admin-auth.guards';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { UpdateFeatureFlagDto } from './dto/update-feature-flag.dto';
import { FeatureFlagsService } from './feature-flags.service';

@ApiTags('Feature Flags & UI Modules')
@Controller()
export class FeatureFlagsController {
  constructor(private readonly featureFlagsService: FeatureFlagsService) {}

  @Get('feature-flags')
  @UseGuards(OptionalAdminJwtGuard)
  @ApiOperation({
    summary:
      'Resolve UI feature flags for Mobile/Web client (ADMIN_PREVIEW unlocked if Admin Bearer token attached)',
  })
  @ApiOkResponse({ description: 'Client-evaluated module visibility map' })
  async getClientFlags(
    @CurrentAdmin() admin?: AuthenticatedAdmin,
  ): Promise<ResolvedClientFeatureFlagsResponse> {
    return this.featureFlagsService.getResolvedForClient(Boolean(admin));
  }

  @Get('admin/feature-flags')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({ summary: 'List all feature flags with admin configuration metadata' })
  @ApiOkResponse({ description: 'All configurable UI module flags' })
  async listAdminFlags(): Promise<FeatureFlagItem[]> {
    return this.featureFlagsService.listAdminFlags();
  }

  @Patch('admin/feature-flags/:key')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({ summary: 'Toggle module rollout state, Home visibility, or maintenance banner' })
  @ApiOkResponse({ description: 'Updated feature flag' })
  async updateFlag(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('key') key: string,
    @Body() dto: UpdateFeatureFlagDto,
  ): Promise<FeatureFlagItem> {
    return this.featureFlagsService.updateFlag(actor, key, dto);
  }
}
