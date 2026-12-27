/**
 * The app's typefaces (files and licences in app/fonts): Inter for all text (--font-app) and Space
 * Grotesk for the logo and page titles (--font-display).
 */
import localFont from 'next/font/local';

export const appFont = localFont({
  src: './fonts/inter-latin.woff2',
  weight: '100 900',
  variable: '--font-app',
  display: 'swap',
});

export const displayFont = localFont({
  src: './fonts/space-grotesk-variable.ttf',
  weight: '300 700',
  variable: '--font-display',
  display: 'swap',
});
