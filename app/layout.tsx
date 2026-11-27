import type { Metadata, Viewport } from 'next';
import { SupabaseProvider } from '@/context/SupabaseContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'BLIP — Beyond Social Media',
  description:
    'BLIP is a next-generation social networking platform uniting personalized feeds, interactive Worlds communities, and Internet Reality (IR) virtual spaces.',
  openGraph: {
    title: 'BLIP — Beyond Social Media',
    description:
      'A next-generation social networking platform uniting personalized feeds, Worlds communities, and Internet Reality (IR).',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BLIP — Beyond Social Media',
    description:
      'A next-generation social networking platform uniting personalized feeds, Worlds communities, and Internet Reality (IR).',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#06060a',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className="min-h-screen bg-[#f7f8fc] text-[#0b0d14] dark:bg-[#06060a] dark:text-[#f8fafc] selection:bg-violet-500/30 selection:text-violet-200"
        suppressHydrationWarning
      >
        <SupabaseProvider>{children}</SupabaseProvider>
      </body>
    </html>
  );
}
