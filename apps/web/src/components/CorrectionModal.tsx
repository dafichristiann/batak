'use client';

import { useEffect, useState } from 'react';
import { X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { CORRECTION_CATEGORIES, CorrectionReportInputSchema } from '@tanah-batak/shared';
import { useMapStore } from '@/lib/store';

export function CorrectionModal() {
  const target = useMapStore((s) => s.correctionTarget);
  const setTarget = useMapStore((s) => s.setCorrectionTarget);

  const [category, setCategory] = useState<(typeof CORRECTION_CATEGORIES)[number]>('fakta_adat');
  const [description, setDescription] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && target) {
        setTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, setTarget]);

  if (!target) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const payload = {
      placeId: target?.placeId,
      contentId: target?.contentId,
      category,
      description,
      referenceUrl: referenceUrl.trim() || undefined,
      reporterEmail: reporterEmail.trim() || undefined,
    };

    const parsed = CorrectionReportInputSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? 'Mohon lengkapi deskripsi minimal 20 karakter dengan tautan https:// yang valid.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
      const res = await fetch(`${apiBase}/v1/corrections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const prob = await res.json().catch(() => ({}));
        throw new Error(prob.detail ?? 'Gagal mengirim laporan koreksi.');
      }
      const data = await res.json();
      setSubmittedId(data.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Server API belum aktif; validasi skema lokal lulus, silakan nyalakan API untuk menyimpan tiket.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="correction-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'var(--color-scrim)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div className="card-surface" style={{ width: '100%', maxWidth: '480px', padding: '16px', borderRadius: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
          <h2 id="correction-title" style={{ margin: 0, fontSize: '0.96rem', lineHeight: 1.3 }}>
            Laporkan Koreksi: {target.label}
          </h2>
          <button
            type="button"
            aria-label="Tutup dialog koreksi"
            onClick={() => {
              setSubmittedId(null);
              setErrorMsg(null);
              setTarget(null);
            }}
            className="btn-topbar btn-topbar--bordered"
            style={{ minHeight: '34px', minWidth: '34px', padding: 0 }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {submittedId ? (
          <div role="status" style={{ padding: '10px 12px', borderRadius: '9px', background: 'var(--color-surface-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-status-success)', fontSize: '0.82rem', fontWeight: 700 }}>
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>Laporan koreksi berhasil dikirim (ID: {submittedId.slice(0, 8)})</span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '0.77rem', color: 'var(--color-text-secondary)' }}>
              Tim reviewer kami akan meninjau dalam SLA 3 hari kerja.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {errorMsg && (
              <div
                role="alert"
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  background: 'var(--color-surface-subtle)',
                  color: 'var(--color-status-danger)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                }}
              >
                <AlertCircle size={15} aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 600 }}>
              Kategori Koreksi
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as (typeof CORRECTION_CATEGORIES)[number])}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-subtle)', fontSize: '0.8rem', fontFamily: 'inherit', background: 'var(--color-surface-card)', color: 'var(--color-text-primary)' }}
              >
                <option value="fakta_adat">Fakta Adat / Variasi Puak</option>
                <option value="marga_silsilah">Marga / Silsilah</option>
                <option value="lokasi">Koordinat / Lokasi Peta</option>
                <option value="hak_cipta">Hak Cipta Lagu / Media</option>
                <option value="konten_sakral">Sensitivitas / Konten Sakral</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 600 }}>
              Deskripsi Koreksi (min. 20 karakter)
              <textarea
                required
                minLength={20}
                maxLength={2000}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan bagian yang perlu diperbaiki beserta alasannya..."
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-subtle)', fontFamily: 'inherit', fontSize: '0.8rem', background: 'var(--color-surface-card)', color: 'var(--color-text-primary)' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 600 }}>
              Tautan Sumber Rujukan (opsional, wajib https://)
              <input
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://..."
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-subtle)', fontSize: '0.8rem', fontFamily: 'inherit', background: 'var(--color-surface-card)', color: 'var(--color-text-primary)' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 600 }}>
              Email Kontak (opsional, dihapus otomatis setelah 90 hari selesai)
              <input
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder="nama@contoh.id"
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-subtle)', fontSize: '0.8rem', fontFamily: 'inherit', background: 'var(--color-surface-card)', color: 'var(--color-text-primary)' }}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
              style={{ minHeight: '36px', borderRadius: '8px', fontSize: '0.78rem' }}
            >
              {submitting ? 'Mengirim...' : 'Kirim Laporan Koreksi'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
