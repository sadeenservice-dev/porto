import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import MotionProvider from '@/components/MotionProvider';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Eslam Eldeep — Full-Stack Developer & SaaS Builder',
  description:
    "I'm Eslam Eldeep, a Full-Stack Developer and SaaS Builder creating practical web apps and SaaS products.",
  openGraph: {
    title: 'Eslam Eldeep — Full-Stack Developer & SaaS Builder',
    description:
      "I'm Eslam Eldeep, a Full-Stack Developer and SaaS Builder creating practical web apps and SaaS products.",
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Eslam Eldeep — Full-Stack Developer & SaaS Builder',
    description:
      "I'm Eslam Eldeep, a Full-Stack Developer and SaaS Builder creating practical web apps and SaaS products.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${plusJakartaSans.variable} scroll-smooth`}
    >
      <body
        className="font-sans bg-white text-[#111318] antialiased selection:bg-[#E11D2E]/15 selection:text-[#111318]"
        suppressHydrationWarning
      >
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
