import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { authenticator } from 'otplib';
import crypto from 'node:crypto';
import { DataStoreService, UserRecord } from '../../common/datastore.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: 'editor' | 'reviewer' | 'admin';
  mfaVerified: boolean;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly accessSecret =
    process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret_min_32_characters_long_change_me';

  constructor(
    private readonly store: DataStoreService,
    private readonly jwt: JwtService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (this.store.users.size > 0) return;
    const defaultPass = process.env.DEV_CMS_PASSWORD ?? 'BatakDev#2026!';
    const hash = await argon2.hash(defaultPass, { type: argon2.argon2id });

    const seedUsers: UserRecord[] = [
      {
        id: '90000000-0000-4000-8000-000000000001',
        email: 'editor@tanahbatak.id',
        passwordHash: hash,
        fullName: 'Editor Konten',
        role: 'editor',
        mfaEnabled: false,
        failedLoginAttempts: 0,
        isActive: true,
      },
      {
        id: '90000000-0000-4000-8000-000000000002',
        email: 'reviewer@tanahbatak.id',
        passwordHash: hash,
        fullName: 'Reviewer Adat',
        role: 'reviewer',
        mfaEnabled: true,
        mfaSecret: process.env.DEV_REVIEWER_TOTP_SECRET ?? 'JBSWY3DPEHPK3PXP',
        failedLoginAttempts: 0,
        isActive: true,
      },
      {
        id: '90000000-0000-4000-8000-000000000003',
        email: 'admin@tanahbatak.id',
        passwordHash: hash,
        fullName: 'Admin Kurator',
        role: 'admin',
        mfaEnabled: true,
        mfaSecret: process.env.DEV_ADMIN_TOTP_SECRET ?? 'KRSXG5CTMVRXEZLU',
        failedLoginAttempts: 0,
        isActive: true,
      },
    ];
    for (const u of seedUsers) {
      this.store.users.set(u.id, u);
    }
  }

  async login(email: string, password: string, totpCode?: string, ip?: string) {
    const user = [...this.store.users.values()].find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!user || !user.isActive) {
      this.store.appendAudit({ action: 'failed_login', ipAddress: ip, meta: { email } });
      throw new UnauthorizedException({ code: 'invalid_credentials', detail: 'Email atau sandi salah.' });
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      throw new ForbiddenException({
        code: 'account_locked',
        detail: 'Akun terkunci sementara karena terlalu banyak percobaan gagal.',
      });
    }

    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      }
      this.store.appendAudit({
        actorId: user.id,
        actorRole: user.role,
        action: 'failed_login',
        ipAddress: ip,
      });
      throw new UnauthorizedException({ code: 'invalid_credentials', detail: 'Email atau sandi salah.' });
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;

    let mfaVerified = !user.mfaEnabled;
    if (user.mfaEnabled && user.mfaSecret) {
      if (!totpCode) {
        throw new UnauthorizedException({
          code: 'mfa_required',
          detail: 'Kode TOTP MFA wajib dimasukkan untuk akun ini.',
        });
      }
      const replayKey = `${user.id}:${totpCode}`;
      if (this.store.usedTotpCodes.has(replayKey)) {
        throw new UnauthorizedException({ code: 'totp_replayed', detail: 'Kode TOTP sudah pernah digunakan.' });
      }
      const validTotp = authenticator.verify({ token: totpCode, secret: user.mfaSecret });
      if (!validTotp) {
        this.store.appendAudit({ actorId: user.id, actorRole: user.role, action: 'mfa_failed', ipAddress: ip });
        throw new UnauthorizedException({ code: 'invalid_totp', detail: 'Kode TOTP tidak valid.' });
      }
      this.store.usedTotpCodes.add(replayKey);
      mfaVerified = true;
    }

    return this.issueTokenPair(user, mfaVerified);
  }

  async issueTokenPair(user: UserRecord, mfaVerified: boolean, existingFamilyId?: string) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      mfaVerified,
    };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.accessSecret,
      expiresIn: '15m',
    });

    const rawRefresh = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawRefresh).digest('hex');
    const familyId = existingFamilyId ?? crypto.randomUUID();
    this.store.refreshTokens.set(tokenHash, {
      userId: user.id,
      familyId,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    return { accessToken, refreshToken: rawRefresh, user: this.sanitizeUser(user) };
  }

  async rotateRefreshToken(rawToken: string) {
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const rec = this.store.refreshTokens.get(hash);
    if (!rec) {
      throw new UnauthorizedException({ code: 'invalid_refresh_token', detail: 'Refresh token tidak valid.' });
    }
    if (rec.revokedAt) {
      // Reuse detection: cabut seluruh token dalam satu keluarga!
      for (const [, tok] of this.store.refreshTokens.entries()) {
        if (tok.familyId === rec.familyId) {
          tok.revokedAt = new Date().toISOString();
        }
      }
      this.store.appendAudit({ actorId: rec.userId, action: 'token_reuse_detected', meta: { familyId: rec.familyId } });
      throw new UnauthorizedException({
        code: 'token_reuse_detected',
        detail: 'Sesi dicabut demi keamanan karena terdeteksi penggunaan ulang token.',
      });
    }
    if (rec.expiresAt < Date.now()) {
      throw new UnauthorizedException({ code: 'refresh_expired', detail: 'Refresh token kedaluwarsa.' });
    }
    rec.revokedAt = new Date().toISOString();
    const user = this.store.users.get(rec.userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException({ code: 'user_inactive', detail: 'Akun tidak aktif.' });
    }
    return this.issueTokenPair(user, true, rec.familyId);
  }

  revokeRefreshToken(rawToken: string): void {
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const rec = this.store.refreshTokens.get(hash);
    if (rec) rec.revokedAt = new Date().toISOString();
  }

  setupMfa(userId: string) {
    const user = this.store.users.get(userId);
    if (!user) throw new UnauthorizedException();
    const secret = authenticator.generateSecret();
    user.mfaSecret = secret;
    const otpauthUrl = authenticator.keyuri(user.email, 'Tanah Batak CMS', secret);
    return { secret, otpauthUrl };
  }

  verifyMfaSetup(userId: string, code: string) {
    const user = this.store.users.get(userId);
    if (!user || !user.mfaSecret) throw new BadRequestException({ detail: 'MFA belum diinisiasi.' });
    if (!authenticator.verify({ token: code, secret: user.mfaSecret })) {
      throw new BadRequestException({ code: 'invalid_totp', detail: 'Kode TOTP tidak cocok.' });
    }
    user.mfaEnabled = true;
    this.store.appendAudit({ actorId: user.id, actorRole: user.role, action: 'mfa_enabled' });
    return { mfaEnabled: true };
  }

  async verifyAccessToken(token: string): Promise<JwtPayload> {
    return this.jwt.verifyAsync<JwtPayload>(token, { secret: this.accessSecret });
  }

  sanitizeUser(u: UserRecord) {
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      mfaEnabled: u.mfaEnabled,
      isActive: u.isActive,
    };
  }
}
