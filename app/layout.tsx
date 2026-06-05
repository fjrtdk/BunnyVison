import type {Metadata} from 'next';
import { Inter, Outfit, Playfair_Display } from 'next/font/google';
import './globals.css'; // Global styles

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-display',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
});

export const metadata: Metadata = {
  title: 'BunnyVision - Rabbit Vision Simulator & Educational Guide',
  description: 'Experience the world through the eyes of a rabbit: real-time dichromatic color simulation, visual acuity controls, and frontal blind spot rendering.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased bg-[#f2ede4] text-[#2d3a2d] min-h-screen" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
