import type { Metadata } from 'next';
import { Newsreader, Noto_Sans_Devanagari } from 'next/font/google';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import Script from 'next/script';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import './globals.css';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});

const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-editorial',
  display: 'swap',
  adjustFontFallback: false,
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-devanagari',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://sahitick.in'),
  title: 'SahiTick — UPSC Prelims Negative-Marking Diagnostic & 8-Signal Engine',
  description:
    'Audit the 14–20 marks you leak every UPSC Prelims on 50-50 misfires, Bouncer ego traps, and Right→Wrong switches. 8-Signal behavioral telemetry, official GS-1 & CSAT PYQs, and Around-PYQ drills at sahitick.in.',
  openGraph: {
    title: 'SahiTick — UPSC Prelims GS-1 & CSAT Diagnostic (हिंदी | EN)',
    description:
      'Official UPSC GS-1 & CSAT PYQs, Signature Mocks aur 8-Signal Negative-Marking Audit — pehla GS-1 & CSAT diagnostic mock bilkul free.',
    url: 'https://sahitick.in',
    siteName: 'SahiTick',
    locale: 'hi_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SahiTick — UPSC Prelims GS-1 & CSAT Diagnostic',
    description:
      'Free 2025 Official GS-1 & CSAT PYQs + Signature Mocks with 8-Signal Elimination Audit.',
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('sahitick_theme_v1');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} ${notoDevanagari.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#F6F1E7] font-sans text-[#1A1815] antialiased transition-colors duration-200 selection:bg-[#14532D]/20 selection:text-[#14532D] dark:bg-[#141311] dark:text-[#F3EFE6] dark:selection:bg-[#34A876]/25 dark:selection:text-[#D5F5E7]">
        <ThemeProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
        <Analytics />
      </body>
    </html>
  );
}
