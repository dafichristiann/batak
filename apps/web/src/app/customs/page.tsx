import Link from 'next/link';
import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { CulturalImage } from '@/components/CulturalImage';

export const metadata: Metadata = {
  title: 'Adat & Sistem Kekerabatan Batak',
  description: 'Dalihan Na Tolu, Rakut Sitelu, Tolu Sahundulan, Sulang Silima, dan Dalian Na Tolu disajikan terpisah per puak.',
};

export default function CustomsPage() {
  const bundle = getServerSeedBundle();

  return (
    <>
      <SiteHeader active="customs" />
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>Adat &amp; Sistem Kekerabatan</h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          Variasi adat antar enam puak ditulis terpisah agar kekhasan Dalihan Na Tolu, Rakut Sitelu, Tolu Sahundulan,
          Sulang Silima, dan Dalian Na Tolu tetap akurat.
        </p>

        {/* Diagram Kekerabatan Tiga Tungku Ringkas */}
        <section
          aria-label="Diagram Perbandingan Sistem Kekerabatan Lima Tradisi"
          className="card-surface"
          style={{ padding: '20px', marginBottom: '28px' }}
        >
          <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>Perbandingan Sistem Kekerabatan Enam Puak</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            {bundle.puak.map((p) => (
              <div key={p.slug} style={{ padding: '12px', borderRadius: '10px', background: 'var(--color-surface-subtle)' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>Puak {p.name}</div>
                <strong style={{ display: 'block', marginTop: '4px' }}>{p.kinshipSystem}</strong>
              </div>
            ))}
          </div>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {bundle.customs.map((cu) => (
            <article
              key={cu.slug}
              className="card-surface"
              style={{ padding: cu.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            >
              {cu.imageUrl && (
                <CulturalImage
                  src={cu.imageUrl}
                  alt={cu.imageAlt ?? cu.title}
                  objectPosition={cu.imageObjectPosition}
                  objectFit={cu.imageObjectFit}
                  variant="card"
                />
              )}
              <div style={cu.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  Puak {cu.puakSlug} · {cu.category}
                </div>
                {cu.sensitivity === 'sacred_restricted' && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: 'var(--color-status-warning)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      marginTop: '6px',
                    }}
                  >
                    <AlertTriangle size={14} aria-hidden="true" />
                    Tradisi Sakral · Ditulis dengan Konsultasi Narasumber
                  </div>
                )}
                <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>
                  <Link href={`/customs/${cu.slug}`} style={{ color: 'var(--color-text-primary)' }}>
                    {cu.title}
                  </Link>
                </h2>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', flex: 1 }}>{cu.body}</p>
                <Link href={`/customs/${cu.slug}`} style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  Baca Selengkapnya →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
