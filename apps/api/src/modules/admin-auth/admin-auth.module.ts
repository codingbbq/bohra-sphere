import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AdminAuthController } from './admin-auth.controller';
import {
  AdminJwtGuard,
  AdminRolesGuard,
  OptionalAdminJwtGuard,
} from './admin-auth.guards';
import { AdminAuthService } from './admin-auth.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:
          config.get<string>('JWT_SECRET') ||
          'bohra-sphere-dev-admin-jwt-secret-change-in-prod',
        signOptions: {
          expiresIn: '7d',
        },
      }),
    }),
  ],
  controllers: [AdminAuthController],
  providers: [
    AdminAuthService,
    AdminJwtGuard,
    OptionalAdminJwtGuard,
    AdminRolesGuard,
  ],
  exports: [
    JwtModule,
    AdminAuthService,
    AdminJwtGuard,
    OptionalAdminJwtGuard,
    AdminRolesGuard,
  ],
})
export class AdminAuthModule {}
