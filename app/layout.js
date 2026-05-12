import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata = {
  title: 'JWST Tracker — James Webb Space Telescope 3D Visualization',
  description:
    'Explore the James Webb Space Telescope position relative to Earth in an immersive 3D visualization. View real-time distance, orbital data, and the latest JWST images.',
  keywords: 'JWST, James Webb, Space Telescope, 3D, visualization, L2, orbit, NASA',
  openGraph: {
    title: 'JWST Tracker — 3D Visualization',
    description: 'Explore JWST position at L2 in immersive 3D',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
