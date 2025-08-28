import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { PlaneTransitionProvider } from '@/components/layout/PlaneTransition';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata = {
  title: 'Travelog',
  description: 'Plan your perfect trip',
  icons: {
    icon: '/logo.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PlaneTransitionProvider>{children}</PlaneTransitionProvider>
      </body>
    </html>
  );
}
