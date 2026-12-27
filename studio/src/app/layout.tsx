/**
 * The root layout: page metadata from the brand, the fonts and global styles. Every page renders
 * per request, so each gets its own CSP nonce (src/proxy.ts).
 */
import type {Metadata} from 'next';
import {brand} from '@/config/brand';
import {appFont, displayFont} from './app-font';
import './globals.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: brand.title,
  description: brand.description,
  robots: {index: false, follow: false},
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${appFont.variable} ${displayFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
