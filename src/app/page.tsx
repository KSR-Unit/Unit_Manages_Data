'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { RlpdLoadingIndicator } from '@/components/ui/RlpdLoadingIndicator';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(user ? '/dashboard' : '/login');
    }
  }, [user, loading, router]);

  return <RlpdLoadingIndicator fullScreen message="กำลังเปิดระบบบริหารข้อมูลศูนย์ไกล่เกลี่ย..." />;
}
