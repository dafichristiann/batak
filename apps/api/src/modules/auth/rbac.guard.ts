import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@tanah-batak/shared';
import { AuthService, JwtPayload } from './auth.service';
import { DataStoreService } from '../../common/datastore.service';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    private readonly store: DataStoreService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException({ code: 'missing_token', detail: 'Token autentikasi diperlukan.' });
    }

    let payload: JwtPayload;
    try {
      payload = await this.auth.verifyAccessToken(authHeader.slice(7));
    } catch {
      throw new UnauthorizedException({ code: 'invalid_token', detail: 'Token tidak valid atau kedaluwarsa.' });
    }

    const user = this.store.users.get(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException({ code: 'user_inactive', detail: 'Akun tidak aktif.' });
    }

    // Wajibkan MFA aktif untuk admin/reviewer pada rute /admin/*
    const url: string = req.url ?? '';
    if (url.startsWith('/admin') && (user.role === 'admin' || user.role === 'reviewer')) {
      if (!user.mfaEnabled || !payload.mfaVerified) {
        this.store.appendAudit({
          actorId: user.id,
          actorRole: user.role,
          action: 'access_denied_mfa',
          ipAddress: req.ip,
        });
        throw new ForbiddenException({
          code: 'mfa_enrollment_required',
          detail: 'Admin dan Reviewer wajib mengaktifkan & memverifikasi TOTP MFA.',
        });
      }
    }

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles && !requiredRoles.includes(user.role)) {
      this.store.appendAudit({
        actorId: user.id,
        actorRole: user.role,
        action: 'access_denied_role',
        ipAddress: req.ip,
      });
      throw new ForbiddenException({
        code: 'insufficient_role',
        detail: `Akses membutuhkan role: ${requiredRoles.join(', ')}.`,
      });
    }

    req.user = payload;
    return true;
  }
}
