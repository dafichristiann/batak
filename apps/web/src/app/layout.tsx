import type { Metadata } from 'next';
import './globals.css';
import './landing.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tanahbatak.id'),
  title: {
    default: 'Tanah Batak — Atlas Budaya & Peta 3D Interaktif',
    template: '%s · Tanah Batak',
  },
  description:
    'Platform edukasi dan pelestarian geografi serta budaya enam puak Batak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing) berbasis peta 3D interaktif dan arsip terverifikasi.',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'Tanah Batak',
    title: 'Tanah Batak — Atlas Budaya & Peta 3D Interaktif',
    description:
      'Jelajahi Danau Toba dan warisan enam puak Batak melalui peta 3D interaktif dan basis data budaya terverifikasi.',
    images: [
      {
        url: '/images/toba/geopark-caldera-toba.jpg',
        width: 1200,
        height: 630,
        alt: 'Panorama Kaldera Danau Toba — Tanah Batak',
      },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Batak&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('tanah_batak_theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
