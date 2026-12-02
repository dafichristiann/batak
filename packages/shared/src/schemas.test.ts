import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CorrectionReportInputSchema,
  MediaPresignRequestSchema,
  RichTextNodeSchema,
  SafeHttpUrlSchema,
} from './schemas.js';

test('SafeHttpUrlSchema rejects javascript: and data: URIs', () => {
  assert.equal(SafeHttpUrlSchema.safeParse('javascript:alert(1)').success, false);
  assert.equal(SafeHttpUrlSchema.safeParse('data:text/html,<script>').success, false);
  assert.equal(SafeHttpUrlSchema.safeParse('https://tanahbatak.id/sumber').success, true);
});

test('MediaPresignRequestSchema rejects SVG and oversized images', () => {
  const svgRes = MediaPresignRequestSchema.safeParse({
    mimeType: 'image/svg+xml',
    sizeBytes: 1024,
    licenseType: 'own',
    attribution: 'Tim Tanah Batak',
  });
  assert.equal(svgRes.success, false);

  const bigImg = MediaPresignRequestSchema.safeParse({
    mimeType: 'image/webp',
    sizeBytes: 12 * 1024 * 1024,
    licenseType: 'own',
    attribution: 'Tim Tanah Batak',
  });
  assert.equal(bigImg.success, false);

  const validAudio = MediaPresignRequestSchema.safeParse({
    mimeType: 'audio/mpeg',
    sizeBytes: 5 * 1024 * 1024,
    licenseType: 'written_permission',
    attribution: 'Dokumentasi Gondang',
    writtenPermissionRef: 'SURAT-IZIN-2026-01',
  });
  assert.equal(validAudio.success, true);
});

test('CorrectionReportInputSchema requires contentId or placeId and >= 20 chars', () => {
  const missingTarget = CorrectionReportInputSchema.safeParse({
    category: 'fakta_adat',
    description: 'Deskripsi minimal dua puluh karakter.',
  });
  assert.equal(missingTarget.success, false);

  const valid = CorrectionReportInputSchema.safeParse({
    placeId: '11111111-1111-4111-8111-111111111111',
    category: 'lokasi',
    description: 'Koordinat titik perlu digeser sedikit ke arah dermaga.',
    referenceUrl: 'https://tanahair.indonesia.go.id',
  });
  assert.equal(valid.success, true);
});

test('RichTextNodeSchema validates TipTap AST and rejects unsafe link hrefs', () => {
  const unsafeAst = RichTextNodeSchema.safeParse({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'Klik',
            marks: [{ type: 'link', attrs: { href: 'javascript:evil()' } }],
          },
        ],
      },
    ],
  });
  assert.equal(unsafeAst.success, false);
});
