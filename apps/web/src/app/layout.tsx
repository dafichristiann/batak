import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Tanah Batak — Peta 3D Interaktif Budaya dan Geografi',
    template: '%s · Tanah Batak',
  },
  description:
    'Platform edukasi dan pelestarian geografi serta budaya enam puak Batak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing) berbasis peta 3D interaktif dan arsip terverifikasi.',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'Tanah Batak',
    title: 'Tanah Batak — Peta 3D Interaktif Budaya dan Geografi',
    description:
      'Jelajahi Danau Toba dan warisan enam puak Batak melalui peta 3D interaktif dan basis data budaya terverifikasi.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Batak&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Lewati peta ke daftar lokasi & konten
        </a>
        {children}
      </body>
    </html>
  );
}
