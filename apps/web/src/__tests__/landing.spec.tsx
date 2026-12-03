// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getServerSeedBundle } from '../lib/data';
import { TanahBatakLanding } from '../components/TanahBatakLanding';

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
  it('renders TANAH BATAK centerpiece, omits top ruler, and links to /peta', () => {
    const bundleId = getServerSeedBundle('id');
    const bundleEn = getServerSeedBundle('en');
    const { container } = render(<TanahBatakLanding bundleId={bundleId} bundleEn={bundleEn} />);

    // Centerpiece heading contains TANAH BATAK
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent?.replace(/\s+/g, ' ').trim()).toBe('TANAH BATAK');

    // Top ruler from reference is absent
    expect(container.querySelector('.ruler')).toBeNull();

    // Primary map links point to /peta
    const mapLinks = screen.getAllByRole('link', { name: /Peta 3D/i });
    expect(mapLinks.some((a) => a.getAttribute('href')?.startsWith('/peta'))).toBe(true);
  });

  it('supports interactive Surat Batak variant switch, Path Lever toggle, FAQ, and language toggle', () => {
    const bundleId = getServerSeedBundle('id');
    const bundleEn = getServerSeedBundle('en');
    render(<TanahBatakLanding bundleId={bundleId} bundleEn={bundleEn} />);

    // Switch Surat Batak tab to Karo
    const karoTab = screen.getByRole('tab', { name: 'Karo' });
    fireEvent.click(karoTab);
    expect(screen.getByText('Karo Merga')).toBeTruthy();

    // Toggle Path Lever from Map to Directory & Script
    const archiveBtn = screen.getByRole('button', { name: /Direktori & Aksara/i });
    fireEvent.click(archiveBtn);
    expect(screen.getByText('Riset & Direktori Lengkap')).toBeTruthy();

    // Toggle FAQ item 02
    const faq2 = screen.getByRole('button', { name: /Bagaimana pembagian 6 Puak di sini\?/i });
    fireEvent.click(faq2);
    expect(faq2.getAttribute('aria-expanded')).toBe('true');

    // Toggle language to English
    const langBtn = screen.getByRole('button', { name: /Ganti ke Bahasa Inggris/i });
    fireEvent.click(langBtn);
    expect(screen.getByRole('link', { name: /Enter 3D Map/i })).toBeTruthy();
  });
});
