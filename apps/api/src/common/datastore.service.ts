import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import crypto from 'node:crypto';
import type {
  ContentEntityType,
  ContentStatus,
  SensitivityLevel,
  VerificationStatus,
} from '@tanah-batak/shared';
import { loadMvpSeed, SeedData } from './seed-loader';

export interface ContentRecord {
  id: string;
  contentType: ContentEntityType;
  slug: string;
  status: ContentStatus;
  verificationStatus: VerificationStatus;
  sensitivity: SensitivityLevel;
  sensitivityNotice?: { id: string; en?: string };
  verifiedByUserId?: string;
  expertVerifierName?: string;
  verifiedAt?: string;
  publishedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  sourceIds: string[];
  data: Record<string, unknown>;
}

export interface RevisionRecord {
  id: string;
  contentId: string;
  version: number;
  parentRevisionId?: string;
  status: 'draft' | 'review' | 'verified' | 'rejected' | 'published' | 'superseded';
  verificationStatus: VerificationStatus;
  verifiedByUserId?: string;
  expertVerifierName?: string;
  verifiedAt?: string;
  payloadSnapshot: Record<string, unknown>;
  reviewNote?: string;
  changedBy: string;
  createdAt: string;
}

export interface MediaRecord {
  id: string;
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  scanStatus: 'pending' | 'clean' | 'rejected';
  isSensitive: boolean;
  licenseType: string;
  attribution: string;
  licenseUrl?: string;
  writtenPermissionRef?: string;
  uploadedBy: string;
  confirmedAt?: string;
  createdAt: string;
}

export interface CorrectionRecord {
  id: string;
  contentId?: string;
  placeId?: string;
  category: string;
  description: string;
  referenceUrl?: string;
  reporterEmail?: string;
  status: 'open' | 'in_review' | 'resolved' | 'rejected';
  resolutionNote?: string;
  resolvedBy?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: 'editor' | 'reviewer' | 'admin';
  mfaEnabled: boolean;
  mfaSecret?: string;
  failedLoginAttempts: number;
  lockedUntil?: string;
  isActive: boolean;
}

export interface AuditLogRecord {
  id: number;
  actorId?: string;
  actorRole?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  ipAddress?: string;
  requestId?: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

@Injectable()
export class DataStoreService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DataStoreService.name);
  private pgPool: Pool | null = null;
  public readonly seed: SeedData;
  public readonly contents = new Map<string, ContentRecord>();
  public readonly slugIndex = new Map<string, string>();
  public readonly revisions = new Map<string, RevisionRecord>();
  public readonly media = new Map<string, MediaRecord>();
  public readonly corrections = new Map<string, CorrectionRecord>();
  public readonly users = new Map<string, UserRecord>();
  public readonly refreshTokens = new Map<
    string,
    { userId: string; familyId: string; revokedAt?: string; expiresAt: number }
  >();
  public readonly usedTotpCodes = new Set<string>();
  public readonly auditLogs: AuditLogRecord[] = [];
  public readonly placeContents = new Map<string, Set<string>>();

  constructor() {
    this.seed = loadMvpSeed();
    if (process.env.USE_PG === 'true' && process.env.DATABASE_URL) {
      this.pgPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 15 });
    }
    this.bootstrapFromSeed();
  }

  async onModuleInit(): Promise<void> {
    if (!this.pgPool) return;
    const { rows } = await this.pgPool.query<{ id: string; content_type: ContentEntityType; slug: string }>(
      `SELECT id::text, content_type::text AS content_type, slug FROM content_items`,
    );
    if (rows.length === 0) {
      this.logger.warn('PostgreSQL connected, but content_items table is empty; using seed IDs in memory.');
      return;
    }

    const oldToNewId = new Map<string, string>();
    for (const row of rows) {
      const oldId = this.slugIndex.get(`${row.content_type}:${row.slug}`);
      if (oldId && oldId !== row.id) {
        oldToNewId.set(oldId, row.id);
      }
    }

    if (oldToNewId.size > 0) {
      const nextContents = new Map<string, ContentRecord>();
      for (const [id, rec] of this.contents.entries()) {
        const mappedId = oldToNewId.get(id) ?? id;
        nextContents.set(mappedId, { ...rec, id: mappedId });
        this.slugIndex.set(`${rec.contentType}:${rec.slug}`, mappedId);
      }
      this.contents.clear();
      for (const [id, rec] of nextContents.entries()) {
        this.contents.set(id, rec);
      }

      const nextPlaceContents = new Map<string, Set<string>>();
      for (const [placeId, ids] of this.placeContents.entries()) {
        const mappedPlaceId = oldToNewId.get(placeId) ?? placeId;
        const mappedSet = new Set<string>();
        for (const cid of ids) {
          mappedSet.add(oldToNewId.get(cid) ?? cid);
        }
        nextPlaceContents.set(mappedPlaceId, mappedSet);
      }
      this.placeContents.clear();
      for (const [pid, set] of nextPlaceContents.entries()) {
        this.placeContents.set(pid, set);
      }
    }

    this.logger.log(`Synchronized ${rows.length} live PostgreSQL content_items IDs via PgBouncer.`);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pgPool) {
      await this.pgPool.end();
    }
  }

  public isPgConfigured(): boolean {
    return Boolean(this.pgPool);
  }

  public getPool(): Pool | null {
    return this.pgPool;
  }

  public appendAudit(entry: Omit<AuditLogRecord, 'id' | 'createdAt'>): void {
    this.auditLogs.unshift({
      ...entry,
      id: this.auditLogs.length + 1,
      createdAt: new Date().toISOString(),
    });
  }

  public resolveLocalized(
    val: { id: string; en?: string } | string | undefined,
    lang: 'id' | 'en',
  ): { text: string; isFallbackLocale: boolean } {
    if (!val) return { text: '', isFallbackLocale: false };
    if (typeof val === 'string') return { text: val, isFallbackLocale: false };
    if (lang === 'en') {
      if (val.en && val.en.trim().length > 0) {
        return { text: val.en, isFallbackLocale: false };
      }
      return { text: val.id, isFallbackLocale: true };
    }
    return { text: val.id, isFallbackLocale: false };
  }

  private addSeedContent(rec: ContentRecord): void {
    this.contents.set(rec.id, rec);
    this.slugIndex.set(`${rec.contentType}:${rec.slug}`, rec.id);
  }

  private linkPlaceContent(placeSlug: string, contentId: string): void {
    const placeId = this.slugIndex.get(`place:${placeSlug}`);
    if (!placeId) return;
    if (!this.placeContents.has(placeId)) {
      this.placeContents.set(placeId, new Set());
    }
    this.placeContents.get(placeId)!.add(contentId);
  }

  private bootstrapFromSeed(): void {
    const defaultSourceId = this.seed.sources[0]?.id ?? '10000000-0000-4000-8000-000000000001';
    const now = new Date().toISOString();

    for (const p of this.seed.puak) {
      this.addSeedContent({
        id: p.id,
        contentType: 'puak',
        slug: p.slug,
        status: 'published',
        verificationStatus: 'verified',
        sensitivity: 'public',
        expertVerifierName: 'Tim Kurator Awal',
        verifiedAt: now,
        publishedAt: now,
        sourceIds: [defaultSourceId],
        data: { ...p },
      });
    }

    for (const pl of this.seed.places) {
      this.addSeedContent({
        id: pl.id,
        contentType: 'place',
        slug: pl.slug,
        status: 'published',
        verificationStatus: 'verified',
        sensitivity: 'public',
        expertVerifierName: 'Tim Geospasial Awal',
        verifiedAt: now,
        publishedAt: now,
        sourceIds: [defaultSourceId],
        data: { ...pl },
      });
    }

    for (const c of this.seed.clans) {
      const id = crypto.randomUUID();
      this.addSeedContent({
        id,
        contentType: 'clan',
        slug: c.slug,
        status: 'published',
        verificationStatus: 'verified',
        sensitivity: 'public',
        expertVerifierName: 'Narasumber Marga Toba',
        verifiedAt: now,
        publishedAt: now,
        sourceIds: [defaultSourceId],
        data: { ...c },
      });
      this.linkPlaceContent(c.originPlace, id);
    }

    for (const cu of this.seed.customs) {
      const id = crypto.randomUUID();
      this.addSeedContent({
        id,
        contentType: 'custom',
        slug: cu.slug,
        status: 'published',
        verificationStatus: 'verified',
        sensitivity: cu.sensitivity,
        sensitivityNotice:
          cu.sensitivity === 'sacred_restricted'
            ? {
                id: 'Konten ini memuat tradisi sakral komunitas terkait dan disusun dengan konsultasi serta sikap hormat.',
                en: 'This content covers sacred ancestral traditions compiled in consultation with community elders.',
              }
            : undefined,
        expertVerifierName: 'Narasumber Adat',
        verifiedAt: now,
        publishedAt: now,
        sourceIds: [defaultSourceId],
        data: { ...cu },
      });
      for (const ps of cu.placeSlugs) {
        this.linkPlaceContent(ps, id);
      }
    }

    for (const s of this.seed.songs) {
      const id = crypto.randomUUID();
      this.addSeedContent({
        id,
        contentType: 'song',
        slug: s.slug,
        status: 'published',
        verificationStatus: 'verified',
        sensitivity: 'public',
        expertVerifierName: 'Kurator Musik & Hak Cipta',
        verifiedAt: now,
        publishedAt: now,
        sourceIds: [defaultSourceId],
        data: { ...s },
      });
      for (const ps of s.placeSlugs) {
        this.linkPlaceContent(ps, id);
      }
    }

    for (const h of this.seed.historyEvents) {
      const id = crypto.randomUUID();
      this.addSeedContent({
        id,
        contentType: 'history_event',
        slug: h.slug,
        status: 'published',
        verificationStatus: 'verified',
        sensitivity: h.slug === 'ugamo-malim-hutatinggi' ? 'sacred_restricted' : 'public',
        sensitivityNotice:
          h.slug === 'ugamo-malim-hutatinggi'
            ? {
                id: 'Materi mengenai komunitas kepercayaan hidup Ugamo Malim disusun dengan konsultasi dan penghormatan.',
              }
            : undefined,
        expertVerifierName: 'Tim Sejarah',
        verifiedAt: now,
        publishedAt: now,
        sourceIds: [this.seed.sources[3]?.id ?? defaultSourceId],
        data: { ...h },
      });
      for (const ps of h.placeSlugs) {
        this.linkPlaceContent(ps, id);
      }
    }

    const addExpansionGroup = <T extends { slug: string; placeSlugs?: string[] }>(
      items: T[],
      contentType: ContentEntityType,
      verifierName: string,
    ) => {
      for (const item of items) {
        const id = crypto.randomUUID();
        this.addSeedContent({
          id,
          contentType,
          slug: item.slug,
          status: 'published',
          verificationStatus: 'verified',
          sensitivity: 'public',
          expertVerifierName: verifierName,
          verifiedAt: now,
          publishedAt: now,
          sourceIds: [defaultSourceId],
          data: { ...item },
        });
        for (const ps of item.placeSlugs ?? []) {
          this.linkPlaceContent(ps, id);
        }
      }
    };

    addExpansionGroup(this.seed.ulos, 'ulos', 'Kurator Tenun & Ulos');
    addExpansionGroup(this.seed.dishes, 'dish', 'Kurator Kuliner Nusantara');
    addExpansionGroup(this.seed.tourismRoutes, 'tourism', 'Tim Geowisata Danau Toba');
    addExpansionGroup(this.seed.figures, 'figure', 'Tim Sejarah');
    addExpansionGroup(this.seed.houses, 'house', 'Tim Arsitektur Tradisional');
    addExpansionGroup(this.seed.glossaryTerms, 'glossary', 'Tim Bahasa & Adat');
  }
}
