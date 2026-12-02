import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthService } from './auth.service';
import { RbacGuard } from './rbac.guard';

@ApiTags('auth')
@Controller('v1/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: { email: string; password: string; totpCode?: string },
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const res = await this.auth.login(body.email, body.password, body.totpCode, req.ip);
    reply.header('Cache-Control', 'no-store');
    reply.setCookie('tb_refresh', res.refreshToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/v1/auth',
      maxAge: 7 * 24 * 60 * 60,
    });
    return { accessToken: res.accessToken, user: res.user };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() req: FastifyRequest,
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const allowedOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:3000';
    if (origin && origin !== allowedOrigin) {
      throw new ForbiddenException({ code: 'csrf_origin_mismatch', detail: 'Origin tidak diizinkan.' });
    }
    const rawRefresh = req.cookies?.tb_refresh;
    if (!rawRefresh) {
      throw new UnauthorizedException({ code: 'missing_refresh_cookie', detail: 'Cookie refresh tidak ditemukan.' });
    }
    const res = await this.auth.rotateRefreshToken(rawRefresh);
    reply.header('Cache-Control', 'no-store');
    reply.setCookie('tb_refresh', res.refreshToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/v1/auth',
      maxAge: 7 * 24 * 60 * 60,
    });
    return { accessToken: res.accessToken, user: res.user };
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const rawRefresh = req.cookies?.tb_refresh;
    if (rawRefresh) this.auth.revokeRefreshToken(rawRefresh);
    reply.clearCookie('tb_refresh', { path: '/v1/auth' });
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(RbacGuard)
  me(@Req() req: FastifyRequest & { user?: unknown }, @Res({ passthrough: true }) reply: FastifyReply) {
    reply.header('Cache-Control', 'no-store');
    return { user: req.user };
  }

  @Post('mfa/setup')
  @ApiBearerAuth()
  @UseGuards(RbacGuard)
  setupMfa(@Req() req: FastifyRequest & { user?: { sub: string } }) {
    return this.auth.setupMfa(req.user!.sub);
  }

  @Post('mfa/verify')
  @ApiBearerAuth()
  @UseGuards(RbacGuard)
  verifyMfa(
    @Req() req: FastifyRequest & { user?: { sub: string } },
    @Body() body: { code: string },
  ) {
    return this.auth.verifyMfaSetup(req.user!.sub, body.code);
  }
}
