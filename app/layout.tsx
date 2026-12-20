import type { Metadata } from 'next';
import { Noto_Sans_Devanagari } from 'next/font/google';
import localFont from 'next/font/local';
import Script from 'next/script';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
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

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-devanagari',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SahiTick — UPSC Prelims Negative-Marking Diagnostic & 8-Signal Engine',
  description:
    'Audit the 14–20 marks you leak every UPSC Prelims on 50-50 misfires, Bouncer ego traps, and Right→Wrong switches. 8-Signal behavioral telemetry, 15-Year verbatim PYQs, and Around-PYQ drills at sahitick.in.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen bg-[#090A0D] font-sans text-[#F5F5F7] antialiased selection:bg-emerald-500/25 selection:text-emerald-200">
        <LanguageProvider>{children}</LanguageProvider>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
