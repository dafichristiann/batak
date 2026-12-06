// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getServerSeedBundle, projectLandingBundle } from '../lib/data';
import { TanahBatakLanding } from '../components/TanahBatakLanding';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    measureText: () => ({ width: 200 }),
    getImageData: () => ({ data: new Uint8ClampedArray(16) }),
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
  }) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

afterEach(() => {
  cleanup();
});

describe('TanahBatakLanding (Option A)', () => {
  it('renders TANAH BATAK centerpiece, omits top ruler, formats licenses, and links to /peta', () => {
    const bundleId = getServerSeedBundle('id');
    const bundleEn = getServerSeedBundle('en');
    const { container } = render(<TanahBatakLanding bundleId={bundleId} bundleEn={bundleEn} />);

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent?.replace(/\s+/g, ' ').trim()).toBe('TANAH BATAK');
    expect(container.querySelector('.ruler')).toBeNull();

    const mapLinks = screen.getAllByRole('link', { name: /Peta 3D/i });
    expect(mapLinks.some((a) => a.getAttribute('href')?.startsWith('/peta'))).toBe(true);

    // Hero selection badge and corner annotations omitted for clean hero stage
    expect(container.querySelector('.tb-sel-badge')).toBeNull();
    expect(container.querySelector('.tb-hero-corner')).toBeNull();
    expect(container.textContent).not.toContain('6 Puak Batak · 23 Situs Budaya & Geografi');
    expect(container.textContent).not.toContain('KALDERA TOBA · 2.60° LU, 98.80° BT');
    expect(container.textContent).not.toContain('6 PUAK · 9 LAPISAN BUDAYA');
    const greetingBtn = screen.getByRole('button', { name: /Sapaan khas Toba: Horas/i });
    fireEvent.click(greetingBtn);
    expect(screen.getByText('Mejuah-juah')).toBeTruthy();
    fireEvent.click(greetingBtn);
    expect(screen.getByText('Njuah-juah')).toBeTruthy();

    // Human-readable license labels instead of raw underscores
    expect(container.textContent).not.toContain('CC_BY_SA');
    expect(container.textContent).toContain('CC BY-SA 4.0');

    // Bibliography sources strip rendered
    expect(screen.getByText(/Rujukan Pustaka Terverifikasi/i)).toBeTruthy();

    // Wireframe leftovers removed
    expect(container.textContent).not.toContain('880 × auto');
    expect(container.textContent).not.toContain('ARCHIVE.BATK');
    expect(container.textContent).not.toContain('ARSIP.BATK');
  });

  it('supports Gallery tabs, accurate Surat Batak tabs, Global Search (Ctrl+K), Path Lever, FAQ, and EN toggle', () => {
    const bundleId = getServerSeedBundle('id');
    const bundleEn = getServerSeedBundle('en');
    render(<TanahBatakLanding bundleId={bundleId} bundleEn={bundleEn} />);

    // Switch Gallery tab to Media & Audio
    const mediaTab = screen.getByRole('tab', { name: /Galeri Foto & Audio/i });
    fireEvent.click(mediaTab);
    expect(screen.getByText(/Panorama Kaldera Danau Toba/i)).toBeTruthy();

    // Switch Surat Batak tab to Karo and Mandailing (verify accurate Unicode transliteration)
    fireEvent.click(screen.getByRole('tab', { name: 'Karo' }));
    expect(screen.getByText('Karo Merga')).toBeTruthy();
    expect(screen.getByText('ᯂᯒᯭ ᯔᯩᯒ᯳ᯎ')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Mandailing' }));
    expect(screen.getAllByText('Kekerabatan').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('ᯄ᯦ᯩᯄ᯦ᯩᯒᯅᯖᯊ᯲')).toBeTruthy();

    // Open Global Search via topbar button
    fireEvent.click(screen.getByRole('button', { name: /Buka pencarian global/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Tutup pencarian/i }));

    // Toggle Path Lever from Map to Directory & Script + verify aria-pressed
    const leverArchive = screen.getByRole('button', { name: /Direktori & Aksara/i });
    expect(leverArchive.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(leverArchive);
    expect(leverArchive.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Riset & Direktori Lengkap')).toBeTruthy();

    // Switch Interactive Platform Gateways (Section 5)
    fireEvent.click(screen.getByRole('tab', { name: /Surat Batak & Tutur/i }));
    expect(screen.getByText('Somba marhula-hula')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Boru' }));
    expect(screen.getByText('Elek marboru')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Ensiklopedia & Galeri/i }));
    expect(screen.getByText('Ragi Hotang')).toBeTruthy();

    // Toggle FAQ item 02 (verify aria-controls & aria-expanded)
    const faq2 = screen.getByRole('button', { name: /Bagaimana pembagian 6 Puak di sini\?/i });
    fireEvent.click(faq2);
    expect(faq2.getAttribute('aria-expanded')).toBe('true');
    expect(faq2.getAttribute('aria-controls')).toBe('faq-panel-02');

    // Toggle language to English
    fireEvent.click(screen.getByRole('button', { name: /Ganti ke Bahasa Inggris/i }));
    expect(screen.getByRole('link', { name: /Enter 3D Map/i })).toBeTruthy();
    expect(screen.queryByText(/mdpl/)).toBeNull();
  });

  it('preserves full metrics and puak counts when given a projected landing bundle', () => {
    const fullId = getServerSeedBundle('id');
    const bundleId = projectLandingBundle(fullId);
    const bundleEn = projectLandingBundle(getServerSeedBundle('en'));
    const { container } = render(<TanahBatakLanding bundleId={bundleId} bundleEn={bundleEn} />);

    const tobaCount = fullId.places.filter((pl) => pl.puakSlugs.includes('toba')).length;
    expect(bundleId.clans.length).toBe(0);
    expect(bundleId.places.length).toBe(3);
    expect(container.textContent).toContain(`${fullId.clans.length}+`);
    expect(container.textContent).toContain(String(fullId.places.length));
    expect(container.textContent).toContain(`${tobaCount} situs`);
  });
});
