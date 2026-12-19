import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#D6F829',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Lvara.Lab — Multiplatform Trading Journal',
  description:
    'Multiplatform Trading Journal untuk Saham, Crypto, dan Forex dengan desain Neo-Brutalist Kawaii & Acid Lime, database SQLite, serta export PDF & Excel.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Lvara.Lab',
  },
  icons: {
    icon: [
      { url: '/assets/lvara-lab-logo.png', type: 'image/png' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Lvara.Lab — Multiplatform Trading Journal',
    description:
      'Multiplatform Trading Journal untuk Saham, Crypto, dan Forex dengan desain Neo-Brutalist Kawaii & Acid Lime.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lvara.Lab — Multiplatform Trading Journal',
    description:
      'Multiplatform Trading Journal untuk Saham, Crypto, dan Forex dengan desain Neo-Brutalist Kawaii & Acid Lime.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}>
      <body suppressHydrationWarning className="antialiased selection:bg-[#D6F829] selection:text-[#111111]">
        {children}
      </body>
    </html>
  );
}
