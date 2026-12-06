import type { Metadata } from 'next';
import { Noto_Sans_Batak, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const notoSansBatak = Noto_Sans_Batak({
  subsets: ['batak'],
  weight: '400',
  variable: '--font-batak',
  display: 'swap',
});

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
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${notoSansBatak.variable}`}
      suppressHydrationWarning
    >
      <head>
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
