import type { Metadata, Viewport } from 'next';
import {
  Barlow_Condensed,
  JetBrains_Mono,
  Noto_Sans_Khmer,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { AuthProvider } from '@/components/AuthProvider';
import { LanguageProvider } from '@/components/LanguageProvider';
import './globals.css';

const displayFont = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-sans',
});

const khmerFont = Noto_Sans_Khmer({
  subsets: ['khmer'],
  weight: ['400', '600', '700'],
  variable: '--font-khmer',
});

const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-mono',
});

export const viewport: Viewport = {
  themeColor: '#0e1914',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: 'Khmer Warrior',
  description:
    'Original Cambodian-inspired 2D side-scrolling run-and-gun action shooting game with an animated Khmer soldier, 5 Cambodian missions, boss battles, weapons, and mobile touch controls.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'KhmerWar',
  },
  icons: {
    apple: '/apple-touch-icon.png',
    icon: '/pwa-192x192.png',
  },
  openGraph: {
    title: 'Khmer Warrior',
    description:
      'Original Cambodian-inspired 2D side-scrolling run-and-gun action shooting game with an animated Khmer soldier, 5 missions, and boss battles.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Khmer Warrior',
    description:
      'Original Cambodian-inspired 2D side-scrolling run-and-gun action shooting game with an animated Khmer soldier.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${displayFont.variable} ${bodyFont.variable} ${khmerFont.variable} ${monoFont.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#0b130f] text-stone-100 font-sans antialiased overflow-x-hidden"
      >
        <LanguageProvider>
          <AuthProvider>{children}</AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
