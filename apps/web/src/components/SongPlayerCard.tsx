import Link from 'next/link';
import { ExternalLink, Music } from 'lucide-react';
import type { SongDTO } from '@/lib/data';
import { CulturalImage } from './CulturalImage';

export function SongPlayerCard({ song }: { song: SongDTO }) {
  const isRestricted = song.copyrightStatus === 'metadata_link_only';

  return (
    <article
      className="card-surface"
      style={{ padding: song.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
    >
      {song.imageUrl && (
        <CulturalImage
          src={song.imageUrl}
          alt={song.imageAlt ?? song.title}
          objectPosition={song.imageObjectPosition}
          objectFit={song.imageObjectFit}
          variant="card"
        />
      )}
      <div style={song.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 } : { display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              <Link href={`/songs/${song.slug}`} style={{ color: 'var(--color-text-primary)' }}>
                <span lang="bbc">{song.title}</span>
              </Link>
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              {song.composer || 'Anonim'}
              {song.year ? ` · ${song.year}` : ''}
              {song.composerDeathYear ? ` (wafat ${song.composerDeathYear})` : ''}
            </p>
          </div>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '9999px',
              background: 'var(--color-surface-subtle)',
              color: isRestricted ? 'var(--color-status-warning)' : 'var(--color-status-success)',
              whiteSpace: 'nowrap',
            }}
          >
            {isRestricted ? 'Dilindungi Hak Cipta' : 'Tradisi / EBT'}
          </span>
        </div>

        <p style={{ margin: 0, fontSize: '0.9375rem' }}>{song.desc}</p>

        {isRestricted ? (
          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'var(--color-surface-subtle)',
              fontSize: '0.85rem',
              color: 'var(--color-text-secondary)',
              marginTop: 'auto',
            }}
          >
            Sesuai <strong>UU Hak Cipta No. 28/2014</strong> (perlindungan hidup + 70 tahun), berkas audio MP3
            dan lirik penuh tidak dihosting di sini.
            {song.officialUrl && (
              <div style={{ marginTop: '8px' }}>
                <a
                  href={song.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                  style={{ minHeight: '38px', fontSize: '0.8125rem' }}
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  Cari / Putar di Kanal Resmi
                </a>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: 'var(--color-surface-subtle)',
              marginTop: 'auto',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.875rem' }}>
              <Music size={16} aria-hidden="true" />
              <span>Status: Ekspresi Budaya Tradisional (siap audio berizin + transkrip WCAG 1.2.1)</span>
            </div>
            <details style={{ marginTop: '8px' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem' }}>
                Transkrip & Konteks Lirik (<span lang="bbc">{song.title}</span>)
              </summary>
              <p style={{ margin: '8px 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                Transkrip lirik tradisional berverifikasi narasumber daerah akan ditampilkan di sini dengan penanda bahasa{' '}
                <code>lang=&quot;bbc&quot;</code> untuk pembaca layar dan terjemahan bahasa Indonesia.
              </p>
            </details>
          </div>
        )}
      </div>
    </article>
  );
}
