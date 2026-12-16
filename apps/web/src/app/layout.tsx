import React from 'react';
import type { Metadata } from 'next';
import { alKanzFont, interFont } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'Bohra Sphere - The Community Super-App for Dawoodi Bohras',
  description:
    'Unifying daily worship, Fatemi prayer times, personal tasbeeh streaks, and community connection.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <html lang="en" className={`${interFont.variable} ${alKanzFont.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
