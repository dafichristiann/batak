'use client';

import { useEffect } from 'react';

/**
 * Route-level recovery boundary so transient chunk-mismatch or client errors
 * offer an immediate full reload or clean return to the landing page.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Route boundary caught error:', error);
  }, [error]);

  const isChunkError =
    error?.name === 'ChunkLoadError' ||
    /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module/i.test(error?.message ?? '');

  return (
    <main
      id="main-content"
      style={{
        minHeight: '70vh',
        display: 'grid',
        placeItems: 'center',
        padding: '32px 20px',
      }}
    >
      <div
        style={{
          maxWidth: '520px',
          width: '100%',
          background: 'var(--color-surface-card)',
          border: '1px solid var(--color-border-subtle)',
          borderRadius: '18px',
          padding: '28px',
          boxShadow: 'var(--shadow-floating)',
        }}
      >
        <p
          style={{
            margin: '0 0 8px',
            fontSize: '0.78rem',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--color-accent-primary)',
          }}
        >
          Tanah Batak
        </p>
        <h1 style={{ margin: '0 0 10px', fontSize: '1.35rem', lineHeight: 1.3 }}>
          {isChunkError
            ? 'Pembaruan halaman terdeteksi'
            : 'Terjadi gangguan saat memuat halaman'}
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--color-text-secondary)', fontSize: '0.94rem' }}>
          {isChunkError
            ? 'Versi terbaru aplikasi telah dibangun ulang. Muat ulang halaman untuk mengambil aset skrip terbaru.'
            : 'Silakan coba muat ulang halaman atau kembali ke beranda utama Tanah Batak.'}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => (isChunkError ? window.location.reload() : reset())}
          >
            Muat Ulang Halaman
          </button>
          <a href="/" className="btn-secondary">
            Kembali ke Beranda
          </a>
        </div>
      </div>
    </main>
  );
}
