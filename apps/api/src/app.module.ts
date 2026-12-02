import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DataStoreService } from './common/datastore.service';
import { HealthController } from './modules/health/health.controller';
import { AuthService } from './modules/auth/auth.service';
import { AuthController } from './modules/auth/auth.controller';
import { RbacGuard } from './modules/auth/rbac.guard';
import { PublicService } from './modules/public/public.service';
import { PublicController } from './modules/public/public.controller';
import { AdminService } from './modules/admin/admin.service';
import { AdminController } from './modules/admin/admin.controller';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [HealthController, AuthController, PublicController, AdminController],
  providers: [DataStoreService, AuthService, RbacGuard, PublicService, AdminService],
})
export class AppModule {}
