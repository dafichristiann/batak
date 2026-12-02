import { z } from 'zod';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  CONTENT_ENTITY_TYPES,
  CORRECTION_CATEGORIES,
  CUSTOM_CATEGORIES,
  SONG_COPYRIGHT_STATUSES,
} from './enums.js';

export const LocalizedTextSchema = z.object({
  id: z.string().trim().min(1),
  en: z.string().trim().optional(),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const SafeHttpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'URL wajib memakai skema http:// atau https://' },
  );

export const HttpsOnlyUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (val) => {
      try {
        return new URL(val).protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL rujukan wajib memakai skema https://' },
  );

export const CorrectionReportInputSchema = z
  .object({
    contentId: z.string().uuid().optional(),
    placeId: z.string().uuid().optional(),
    category: z.enum(CORRECTION_CATEGORIES),
    description: z.string().trim().min(20).max(2000),
    referenceUrl: HttpsOnlyUrlSchema.optional().or(z.literal('')),
    reporterEmail: z.string().trim().email().optional().or(z.literal('')),
    botToken: z.string().trim().optional(),
  })
  .refine((data) => Boolean(data.contentId || data.placeId), {
    message: 'Minimal satu contentId atau placeId harus dipilih.',
  });
export type CorrectionReportInput = z.infer<typeof CorrectionReportInputSchema>;

export const MapQueryStateSchema = z.object({
  puak: z.string().trim().optional(),
  place: z.string().trim().optional(),
  tab: z.enum(CONTENT_ENTITY_TYPES).optional(),
  layers: z.array(z.enum(CONTENT_ENTITY_TYPES)).optional(),
  mode: z.enum(['3d', '2d', 'list']).default('3d'),
});
export type MapQueryState = z.infer<typeof MapQueryStateSchema>;

export const MediaPresignRequestSchema = z.object({
  mimeType: z.enum(ALLOWED_MEDIA_MIME_TYPES),
  sizeBytes: z.number().int().positive(),
  licenseType: z.enum(['own', 'written_permission', 'cc_by', 'cc_by_sa', 'public_domain']),
  attribution: z.string().trim().min(3).max(500),
  licenseUrl: SafeHttpUrlSchema.optional(),
  writtenPermissionRef: z.string().trim().max(300).optional(),
  isSensitive: z.boolean().default(false),
}).superRefine((val, ctx) => {
  const isAudio = val.mimeType.startsWith('audio/');
  const maxBytes = isAudio ? 30 * 1024 * 1024 : 10 * 1024 * 1024;
  if (val.sizeBytes > maxBytes) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['sizeBytes'],
      message: isAudio ? 'Ukuran audio maksimal 30 MB' : 'Ukuran gambar maksimal 10 MB',
    });
  }
});

export const RichTextMarkSchema = z.object({
  type: z.enum(['bold', 'italic', 'link']),
  attrs: z
    .object({
      href: SafeHttpUrlSchema,
    })
    .optional(),
});

export interface RichTextNode {
  type: 'doc' | 'paragraph' | 'heading' | 'bulletList' | 'orderedList' | 'listItem' | 'blockquote' | 'text';
  attrs?: Record<string, string | number>;
  text?: string;
  marks?: Array<z.infer<typeof RichTextMarkSchema>>;
  content?: RichTextNode[];
}

export const RichTextNodeSchema: z.ZodType<RichTextNode> = z.lazy(() =>
  z.object({
    type: z.enum(['doc', 'paragraph', 'heading', 'bulletList', 'orderedList', 'listItem', 'blockquote', 'text']),
    attrs: z.record(z.union([z.string(), z.number()])).optional(),
    text: z.string().max(10000).optional(),
    marks: z.array(RichTextMarkSchema).optional(),
    content: z.array(RichTextNodeSchema).max(200).optional(),
  }),
);

export const RevisionSnapshotSchema = z.object({
  title: LocalizedTextSchema.optional(),
  name: z.union([z.string().trim().min(1), LocalizedTextSchema]).optional(),
  body: z.record(z.unknown()).optional(),
  summary: LocalizedTextSchema.optional(),
  category: z.enum(CUSTOM_CATEGORIES).optional(),
  copyrightStatus: z.enum(SONG_COPYRIGHT_STATUSES).optional(),
  officialUrl: SafeHttpUrlSchema.optional(),
  sourceIds: z.array(z.string().uuid()).min(1),
  placeIds: z.array(z.string().uuid()).default([]),
  puakIds: z.array(z.string().uuid()).default([]),
  mediaIds: z.array(z.string().uuid()).default([]),
});

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  code?: string;
  errors?: Record<string, string[]>;
}
