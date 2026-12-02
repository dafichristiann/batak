'use client';

import { useState } from 'react';
import { SiteHeader } from '@/components/SiteHeader';

export default function AdminCmsPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
  const [email, setEmail] = useState('admin@tanahbatak.id');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [contents, setContents] = useState<any[]>([]);
  const [corrections, setCorrections] = useState<any[]>([]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const res = await fetch(`${apiBase}/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, totpCode: totpCode || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ?? 'Login gagal');
      setToken(data.accessToken);
      setUserRole(data.user.role);
      setStatusMsg(`Masuk sebagai ${data.user.fullName} (${data.user.role})`);
      await loadDashboard(data.accessToken, data.user.role);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Gagal menghubungi server API.');
    }
  }

  async function loadDashboard(accessToken: string, role: string) {
    const [cRes, corRes] = await Promise.all([
      fetch(`${apiBase}/admin/content`, { headers: { Authorization: `Bearer ${accessToken}` } }),
      role === 'admin' || role === 'reviewer'
        ? fetch(`${apiBase}/admin/corrections`, { headers: { Authorization: `Bearer ${accessToken}` } })
        : Promise.resolve(null),
    ]);
    if (cRes.ok) {
      const cData = await cRes.json();
      setContents(cData.items ?? []);
    }
    if (corRes && corRes.ok) {
      const corData = await corRes.json();
      setCorrections(corData.items ?? []);
    }
  }

  async function triggerTransition(id: string, action: 'submit-review' | 'verify' | 'publish' | 'archive') {
    if (!token) return;
    const res = await fetch(`${apiBase}/admin/content/${id}/${action}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.detail ?? `Aksi ${action} ditolak.`);
      return;
    }
    setStatusMsg(`Berhasil menjalankan ${action} untuk ${id.slice(0, 8)}.`);
    await loadDashboard(token, userRole ?? 'editor');
  }

  return (
    <>
      <SiteHeader active="admin" />
      <main id="main-content" style={{ maxWidth: '1020px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>CMS Editorial &amp; Moderasi Tanah Batak</h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)' }}>
          Mendukung RBAC (Editor, Reviewer, Admin), TOTP MFA wajib, revisi konten live terpisah, dan antrean koreksi publik.
        </p>

        {statusMsg && (
          <div
            role="status"
            className="card-surface"
            style={{ padding: '12px 16px', marginBottom: '20px', fontWeight: 600 }}
          >
            {statusMsg}
          </div>
        )}

        {!token ? (
          <form onSubmit={handleLogin} className="card-surface" style={{ maxWidth: '460px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Masuk Panel CMS</h2>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.875rem', fontWeight: 600 }}>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--color-border-subtle)' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.875rem', fontWeight: 600 }}>
              Kata Sandi
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--color-border-subtle)' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.875rem', fontWeight: 600 }}>
              Kode TOTP MFA (Wajib untuk Reviewer &amp; Admin)
              <input
                type="text"
                inputMode="numeric"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6 digit TOTP"
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--color-border-subtle)' }}
              />
            </label>
            <button type="submit" className="btn-primary">Masuk CMS</button>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <section className="card-surface" style={{ padding: '20px' }}>
              <h2 style={{ marginTop: 0 }}>Daftar Konten ({contents.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '380px', overflowY: 'auto' }}>
                {contents.slice(0, 25).map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px',
                      borderRadius: '8px',
                      background: 'var(--color-surface-subtle)',
                    }}
                  >
                    <div>
                      <strong>{item.slug}</strong>{' '}
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                        ({item.contentType} · {item.status} · {item.verificationStatus})
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {item.status === 'draft' && (
                        <button type="button" className="btn-secondary" style={{ minHeight: '34px', fontSize: '0.78rem' }} onClick={() => triggerTransition(item.id, 'submit-review')}>
                          Ajukan Review
                        </button>
                      )}
                      {item.status === 'review' && item.verificationStatus !== 'verified' && (
                        <button type="button" className="btn-secondary" style={{ minHeight: '34px', fontSize: '0.78rem' }} onClick={() => triggerTransition(item.id, 'verify')}>
                          Verifikasi
                        </button>
                      )}
                      {item.status === 'review' && item.verificationStatus === 'verified' && userRole === 'admin' && (
                        <button type="button" className="btn-primary" style={{ minHeight: '34px', fontSize: '0.78rem' }} onClick={() => triggerTransition(item.id, 'publish')}>
                          Publish
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card-surface" style={{ padding: '20px' }}>
              <h2 style={{ marginTop: 0 }}>Antrean Laporan Koreksi ({corrections.length})</h2>
              {corrections.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>Belum ada tiket laporan koreksi terbuka.</p>
              ) : (
                <ul>
                  {corrections.map((cor) => (
                    <li key={cor.id}>
                      <strong>[{cor.status}]</strong> ({cor.category}) — {cor.description}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
