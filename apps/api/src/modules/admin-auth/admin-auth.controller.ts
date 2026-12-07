import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminLoginResponse, AdminUserProfile } from '@bohra-sphere/shared-types';
import { AdminRoles, CurrentAdmin } from './admin-auth.decorators';
import { AdminJwtGuard, AdminRolesGuard } from './admin-auth.guards';
import { AuthenticatedAdmin } from './admin-jwt.types';
import { AdminAuthService } from './admin-auth.service';
import {
  AdminLoginDto,
  CreateAdminAccountDto,
  UpdateAdminAccountDto,
} from './dto/admin-auth.dto';

@ApiTags('Admin - Authentication & Team')
@Controller('admin')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate admin with Email & Password' })
  @ApiOkResponse({ description: 'Signed Admin JWT and profile' })
  async login(@Body() dto: AdminLoginDto): Promise<AdminLoginResponse> {
    return this.adminAuthService.login(dto);
  }

  @Get('auth/me')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard)
  @ApiOperation({ summary: 'Get authenticated admin session profile' })
  @ApiOkResponse({ description: 'Authenticated admin profile' })
  async getMe(@CurrentAdmin() admin?: AuthenticatedAdmin): Promise<AdminUserProfile> {
    if (!admin) {
      throw new UnauthorizedException('Not authenticated.');
    }
    return this.adminAuthService.getMe(admin.id);
  }

  @Get('accounts')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @AdminRoles('SUPER_ADMIN')
  @ApiOperation({ summary: 'List all admin team accounts (SUPER_ADMIN only)' })
  @ApiOkResponse({ description: 'List of admin accounts' })
  async listAccounts(): Promise<AdminUserProfile[]> {
    return this.adminAuthService.listAccounts();
  }

  @Post('accounts')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @AdminRoles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Create a new ADMIN or SUPER_ADMIN account (SUPER_ADMIN only)' })
  @ApiCreatedResponse({ description: 'Created admin profile' })
  async createAccount(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Body() dto: CreateAdminAccountDto,
  ): Promise<AdminUserProfile> {
    return this.adminAuthService.createAccount(actor, dto);
  }

  @Patch('accounts/:id')
  @ApiBearerAuth()
  @UseGuards(AdminJwtGuard, AdminRolesGuard)
  @AdminRoles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Update role, active status, or password of an admin account' })
  @ApiOkResponse({ description: 'Updated admin profile' })
  async updateAccount(
    @CurrentAdmin() actor: AuthenticatedAdmin,
    @Param('id') id: string,
    @Body() dto: UpdateAdminAccountDto,
  ): Promise<AdminUserProfile> {
    return this.adminAuthService.updateAccount(actor, id, dto);
  }
}
