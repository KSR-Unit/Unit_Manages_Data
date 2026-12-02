import type { Metadata, Viewport } from 'next';
import { Kanit } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { FeedbackProvider } from '@/components/ui/ToastProvider';
import { TrainingModeBanner } from '@/components/layout/TrainingModeBanner';

const kanit = Kanit({
  subsets: ['thai', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ระบบบริหารข้อมูลศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน | กสร.',
  description:
    'ระบบบริหารข้อมูลการดำเนินงาน รายงานผลการไกล่เกลี่ย คำขอเงินกองทุนยุติธรรม และการประเมินองค์กรต้นแบบ กรมคุ้มครองสิทธิและเสรีภาพ',
  icons: {
    icon: '/logo-rlpd.png',
    shortcut: '/logo-rlpd.png',
    apple: '/logo-rlpd.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#2563eb',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className={`${kanit.className} min-h-dvh antialiased`}>
        <TrainingModeBanner />
        <AuthProvider>
          <FeedbackProvider>{children}</FeedbackProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
