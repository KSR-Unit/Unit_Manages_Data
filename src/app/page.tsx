'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(user ? '/dashboard' : '/login');
    }
  }, [user, loading, router]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-4 text-slate-700">
      <Loader2 className="h-9 w-9 animate-spin text-blue-600" aria-hidden="true" />
      <p className="mt-3 text-base font-medium">กำลังเปิดระบบบริหารข้อมูลศูนย์ไกล่เกลี่ย...</p>
    </div>
  );
}
