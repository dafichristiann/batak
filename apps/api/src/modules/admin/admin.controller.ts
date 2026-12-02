import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { RbacGuard, Roles } from '../auth/rbac.guard';
import type { JwtPayload } from '../auth/auth.service';
import { AdminService } from './admin.service';

@ApiTags('admin-cms')
@ApiBearerAuth()
@UseGuards(RbacGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('content')
  @Roles('editor', 'reviewer', 'admin')
  listContent(@Query('status') status?: string) {
    return this.admin.listContent(status);
  }

  @Post('content')
  @Roles('editor', 'admin')
  createContent(@Body() body: any, @Req() req: FastifyRequest & { user?: JwtPayload }) {
    return this.admin.createContent(body, req.user!);
  }

  @Post('content/:id/submit-review')
  @Roles('editor', 'admin')
  submitReview(@Param('id') id: string, @Req() req: FastifyRequest & { user?: JwtPayload }) {
    return this.admin.submitReview(id, req.user!);
  }

  @Post('content/:id/verify')
  @Roles('reviewer', 'admin')
  verify(
    @Param('id') id: string,
    @Body() body: { expertVerifierName?: string },
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.verifyContent(id, req.user!, body?.expertVerifierName);
  }

  @Post('content/:id/reject')
  @Roles('reviewer', 'admin')
  reject(
    @Param('id') id: string,
    @Body() body: { reviewNote: string },
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.rejectContent(id, req.user!, body?.reviewNote);
  }

  @Post('content/:id/publish')
  @Roles('admin')
  publish(@Param('id') id: string, @Req() req: FastifyRequest & { user?: JwtPayload }) {
    return this.admin.publishContent(id, req.user!);
  }

  @Post('content/:id/archive')
  @Roles('admin')
  archive(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.archiveContent(id, req.user!, body?.reason);
  }

  @Get('content/:id/revisions')
  @Roles('editor', 'reviewer', 'admin')
  listRevisions(@Param('id') id: string) {
    return this.admin.listRevisions(id);
  }

  @Post('content/:id/revisions')
  @Roles('editor', 'admin')
  createRevision(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.createRevision(id, body, req.user!);
  }

  @Post('content/:id/revisions/:revId/submit-review')
  @Roles('editor', 'admin')
  submitRevisionReview(
    @Param('id') id: string,
    @Param('revId') revId: string,
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.submitRevisionReview(id, revId, req.user!);
  }

  @Post('content/:id/revisions/:revId/verify')
  @Roles('reviewer', 'admin')
  verifyRevision(
    @Param('id') id: string,
    @Param('revId') revId: string,
    @Body() body: { expertVerifierName?: string },
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.verifyRevision(id, revId, req.user!, body?.expertVerifierName);
  }

  @Post('content/:id/revisions/:revId/publish')
  @Roles('admin')
  publishRevision(
    @Param('id') id: string,
    @Param('revId') revId: string,
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.publishRevision(id, revId, req.user!);
  }

  @Post('media/presign')
  @Roles('editor', 'admin')
  presignMedia(@Body() body: unknown, @Req() req: FastifyRequest & { user?: JwtPayload }) {
    return this.admin.presignMedia(body, req.user!);
  }

  @Post('media/:id/confirm')
  @Roles('editor', 'admin')
  confirmMedia(@Param('id') id: string, @Req() req: FastifyRequest & { user?: JwtPayload }) {
    return this.admin.confirmMedia(id, req.user!);
  }

  @Get('corrections')
  @Roles('reviewer', 'admin')
  listCorrections(@Query('status') status?: string) {
    return this.admin.listCorrections(status);
  }

  @Patch('corrections/:id')
  @Roles('admin')
  updateCorrection(
    @Param('id') id: string,
    @Body() body: { status: 'in_review' | 'resolved' | 'rejected'; resolutionNote?: string },
    @Req() req: FastifyRequest & { user?: JwtPayload },
  ) {
    return this.admin.updateCorrection(id, body, req.user!);
  }

  @Get('users')
  @Roles('admin')
  listUsers() {
    return this.admin.listUsers();
  }

  @Get('audit-logs')
  @Roles('admin')
  listAuditLogs() {
    return this.admin.listAuditLogs();
  }
}
