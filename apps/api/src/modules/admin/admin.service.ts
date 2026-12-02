import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import crypto from 'node:crypto';
import {
  MediaPresignRequestSchema,
  RevisionSnapshotSchema,
  type ContentEntityType,
} from '@tanah-batak/shared';
import {
  ContentRecord,
  DataStoreService,
  RevisionRecord,
} from '../../common/datastore.service';
import type { JwtPayload } from '../auth/auth.service';

@Injectable()
export class AdminService {
  constructor(private readonly store: DataStoreService) {}

  listContent(status?: string) {
    let items = [...this.store.contents.values()];
    if (status) items = items.filter((c) => c.status === status);
    return { items };
  }

  createContent(
    body: {
      contentType: ContentEntityType;
      slug: string;
      sourceIds: string[];
      sensitivity?: 'public' | 'culturally_sensitive' | 'sacred_restricted';
      data: Record<string, unknown>;
    },
    actor: JwtPayload,
  ) {
    const key = `${body.contentType}:${body.slug}`;
    if (this.store.slugIndex.has(key)) {
      throw new ConflictException({ code: 'duplicate_slug', detail: 'Slug sudah digunakan.' });
    }
    const id = crypto.randomUUID();
    const rec: ContentRecord = {
      id,
      contentType: body.contentType,
      slug: body.slug,
      status: 'draft',
      verificationStatus: 'unverified',
      sensitivity: body.sensitivity ?? 'public',
      createdBy: actor.sub,
      updatedBy: actor.sub,
      sourceIds: body.sourceIds ?? [],
      data: body.data ?? {},
    };
    this.store.contents.set(id, rec);
    this.store.slugIndex.set(key, id);
    this.store.appendAudit({
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'content.created',
      targetType: body.contentType,
      targetId: id,
    });
    return rec;
  }

  submitReview(id: string, actor: JwtPayload) {
    const rec = this.mustGetContent(id);
    if (rec.status !== 'draft') {
      throw new BadRequestException({ code: 'invalid_transition', detail: 'Hanya konten draft yang bisa diajukan review.' });
    }
    if (!rec.sourceIds || rec.sourceIds.length === 0) {
      throw new BadRequestException({
        code: 'source_required',
        detail: 'Konten wajib memiliki minimal 1 sumber rujukan sebelum diajukan review.',
      });
    }
    rec.status = 'review';
    rec.verificationStatus = 'pending';
    rec.updatedBy = actor.sub;
    this.store.appendAudit({ actorId: actor.sub, actorRole: actor.role, action: 'content.submit_review', targetId: id });
    return rec;
  }

  verifyContent(id: string, actor: JwtPayload, expertVerifierName?: string) {
    const rec = this.mustGetContent(id);
    if (rec.status !== 'review') {
      throw new BadRequestException({ code: 'invalid_transition', detail: 'Konten harus berstatus review.' });
    }
    if (rec.createdBy === actor.sub || rec.updatedBy === actor.sub) {
      throw new ForbiddenException({
        code: 'no_self_approve',
        detail: 'Reviewer dilarang memverifikasi konten yang dibuat atau diedit oleh dirinya sendiri.',
      });
    }
    rec.verificationStatus = 'verified';
    rec.verifiedByUserId = actor.sub;
    rec.expertVerifierName = expertVerifierName;
    rec.verifiedAt = new Date().toISOString();
    this.store.appendAudit({ actorId: actor.sub, actorRole: actor.role, action: 'content.verified', targetId: id });
    return rec;
  }

  rejectContent(id: string, actor: JwtPayload, reviewNote?: string) {
    const rec = this.mustGetContent(id);
    if (!reviewNote || reviewNote.trim().length < 5) {
      throw new BadRequestException({ code: 'review_note_required', detail: 'Catatan penolakan wajib diisi (min. 5 karakter).' });
    }
    rec.status = 'draft';
    rec.verificationStatus = 'unverified';
    this.store.appendAudit({
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'content.rejected',
      targetId: id,
      meta: { reviewNote },
    });
    return rec;
  }

  publishContent(id: string, actor: JwtPayload) {
    const rec = this.mustGetContent(id);
    if (rec.verificationStatus !== 'verified' || rec.sourceIds.length === 0) {
      throw new BadRequestException({
        code: 'verification_required',
        detail: 'Konten hanya boleh dipublikasikan setelah berstatus verified dengan minimal 1 sumber.',
      });
    }
    rec.status = 'published';
    rec.publishedAt = new Date().toISOString();
    this.store.appendAudit({ actorId: actor.sub, actorRole: actor.role, action: 'content.published', targetId: id });
    return rec;
  }

  archiveContent(id: string, actor: JwtPayload, reason?: string) {
    const rec = this.mustGetContent(id);
    rec.status = 'archived';
    this.store.appendAudit({
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'content.archived',
      targetId: id,
      meta: { reason },
    });
    return rec;
  }

  // --- Alur Revisi Terpisah untuk Konten Live ---
  listRevisions(contentId: string) {
    this.mustGetContent(contentId);
    const items = [...this.store.revisions.values()]
      .filter((r) => r.contentId === contentId)
      .sort((a, b) => b.version - a.version);
    return { items };
  }

  createRevision(contentId: string, snapshotRaw: unknown, actor: JwtPayload) {
    this.mustGetContent(contentId);
    const active = [...this.store.revisions.values()].find(
      (r) => r.contentId === contentId && ['draft', 'review', 'verified'].includes(r.status),
    );
    if (active) {
      throw new ConflictException({
        code: 'active_revision_exists',
        detail: 'Masih ada draft revisi aktif untuk konten ini.',
      });
    }

    const parsed = RevisionSnapshotSchema.safeParse(snapshotRaw);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'invalid_revision_snapshot',
        detail: 'Payload revisi tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const maxVer = [...this.store.revisions.values()]
      .filter((r) => r.contentId === contentId)
      .reduce((m, r) => Math.max(m, r.version), 0);

    const rev: RevisionRecord = {
      id: crypto.randomUUID(),
      contentId,
      version: maxVer + 1,
      status: 'draft',
      verificationStatus: 'unverified',
      payloadSnapshot: parsed.data as Record<string, unknown>,
      changedBy: actor.sub,
      createdAt: new Date().toISOString(),
    };
    this.store.revisions.set(rev.id, rev);
    this.store.appendAudit({
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'revision.created',
      targetId: rev.id,
      meta: { contentId, version: rev.version },
    });
    return rev;
  }

  submitRevisionReview(contentId: string, revId: string, actor: JwtPayload) {
    const rev = this.mustGetRevision(contentId, revId);
    if (rev.status !== 'draft') throw new BadRequestException({ detail: 'Revisi harus berstatus draft.' });
    rev.status = 'review';
    rev.verificationStatus = 'pending';
    return rev;
  }

  verifyRevision(contentId: string, revId: string, actor: JwtPayload, expertVerifierName?: string) {
    const rev = this.mustGetRevision(contentId, revId);
    if (rev.status !== 'review') throw new BadRequestException({ detail: 'Revisi harus berstatus review.' });
    if (rev.changedBy === actor.sub) {
      throw new ForbiddenException({
        code: 'no_self_approve',
        detail: 'Reviewer tidak boleh memverifikasi revisi yang dibuatnya sendiri.',
      });
    }
    rev.status = 'verified';
    rev.verificationStatus = 'verified';
    rev.verifiedByUserId = actor.sub;
    rev.expertVerifierName = expertVerifierName;
    rev.verifiedAt = new Date().toISOString();
    return rev;
  }

  publishRevision(contentId: string, revId: string, actor: JwtPayload) {
    const rec = this.mustGetContent(contentId);
    const rev = this.mustGetRevision(contentId, revId);
    if (rev.status !== 'verified') {
      throw new BadRequestException({ code: 'revision_not_verified', detail: 'Revisi harus berstatus verified.' });
    }
    for (const r of this.store.revisions.values()) {
      if (r.contentId === contentId && r.status === 'published') {
        r.status = 'superseded';
      }
    }
    const snap = rev.payloadSnapshot as Record<string, any>;
    rec.data = { ...rec.data, ...snap };
    if (Array.isArray(snap.sourceIds) && snap.sourceIds.length > 0) {
      rec.sourceIds = snap.sourceIds;
    }
    rec.status = 'published';
    rec.verificationStatus = 'verified';
    rec.updatedBy = rev.changedBy;
    rec.verifiedByUserId = rev.verifiedByUserId;
    rec.verifiedAt = rev.verifiedAt;
    rec.publishedAt = new Date().toISOString();
    rev.status = 'published';
    this.store.appendAudit({
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'revision.published',
      targetId: rev.id,
      meta: { contentId, version: rev.version },
    });
    return { content: rec, revision: rev };
  }

  // --- Media Presigned POST (Quarantine Bucket) ---
  presignMedia(rawBody: unknown, actor: JwtPayload) {
    const parsed = MediaPresignRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'invalid_media_request',
        detail: 'Permintaan upload media ditolak (periksa MIME dan batas ukuran).',
        errors: parsed.error.flatten().fieldErrors,
      });
    }
    const id = crypto.randomUUID();
    const ext = parsed.data.mimeType.split('/')[1] ?? 'bin';
    const objectKey = `quarantine/${new Date().toISOString().slice(0, 10)}/${id}.${ext}`;
    this.store.media.set(id, {
      id,
      objectKey,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      scanStatus: 'pending',
      isSensitive: parsed.data.isSensitive,
      licenseType: parsed.data.licenseType,
      attribution: parsed.data.attribution,
      licenseUrl: parsed.data.licenseUrl,
      writtenPermissionRef: parsed.data.writtenPermissionRef,
      uploadedBy: actor.sub,
      createdAt: new Date().toISOString(),
    });
    return {
      mediaId: id,
      bucket: process.env.S3_QUARANTINE_BUCKET ?? 'tanahbatak-quarantine',
      objectKey,
      method: 'POST',
      maxBytes: parsed.data.mimeType.startsWith('audio/') ? 30 * 1024 * 1024 : 10 * 1024 * 1024,
    };
  }

  confirmMedia(id: string, actor: JwtPayload) {
    const m = this.store.media.get(id);
    if (!m) throw new NotFoundException({ detail: 'Media tidak ditemukan.' });
    if (m.uploadedBy !== actor.sub && actor.role !== 'admin') {
      throw new ForbiddenException({ code: 'media_ownership_mismatch', detail: 'Anda tidak berhak mengonfirmasi media ini.' });
    }
    m.confirmedAt = new Date().toISOString();
    return m;
  }

  listCorrections(status?: string) {
    let items = [...this.store.corrections.values()];
    if (status) items = items.filter((c) => c.status === status);
    return { items };
  }

  updateCorrection(
    id: string,
    body: { status: 'in_review' | 'resolved' | 'rejected'; resolutionNote?: string },
    actor: JwtPayload,
  ) {
    const rec = this.store.corrections.get(id);
    if (!rec) throw new NotFoundException({ detail: 'Laporan koreksi tidak ditemukan.' });
    rec.status = body.status;
    rec.resolutionNote = body.resolutionNote;
    if (body.status === 'resolved' || body.status === 'rejected') {
      rec.resolvedBy = actor.sub;
      rec.resolvedAt = new Date().toISOString();
    }
    this.store.appendAudit({
      actorId: actor.sub,
      actorRole: actor.role,
      action: 'correction.updated',
      targetId: id,
      meta: { status: body.status },
    });
    return rec;
  }

  listUsers() {
    return {
      items: [...this.store.users.values()].map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        mfaEnabled: u.mfaEnabled,
        isActive: u.isActive,
      })),
    };
  }

  listAuditLogs() {
    return { items: this.store.auditLogs.slice(0, 100) };
  }

  private mustGetContent(id: string): ContentRecord {
    const rec = this.store.contents.get(id);
    if (!rec) throw new NotFoundException({ detail: 'Konten tidak ditemukan.' });
    return rec;
  }

  private mustGetRevision(contentId: string, revId: string): RevisionRecord {
    const rev = this.store.revisions.get(revId);
    if (!rev || rev.contentId !== contentId) {
      throw new NotFoundException({ detail: 'Revisi tidak ditemukan.' });
    }
    return rev;
  }
}
