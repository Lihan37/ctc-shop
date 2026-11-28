import type { Metadata } from 'next';
import './globals.css';
import './brand-theme.css';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://127.0.0.1:3000'),
  title: { default: 'Central Trading Corporation', template: '%s | CTC' },
  description: 'Footwear import, wholesale trading and bulk supply in Chattogram, Bangladesh.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
