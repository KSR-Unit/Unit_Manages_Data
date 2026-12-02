'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { RlpdLoadingIndicator } from '@/components/ui/RlpdLoadingIndicator';

export default function SsoCallbackPage() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const rawHash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(rawHash || window.location.search);
    const ksrAccessToken = params.get('access_token');
    const rawNext = params.get('next') || '/dashboard/tracking';
    const safeNext = rawNext.startsWith('/') ? rawNext : '/dashboard/tracking';

    if (!ksrAccessToken) {
      setErrorMsg('ไม่พบข้อมูลการเชื่อมต่อจากระบบ All KSR กรุณาคลิกเข้าจากหน้าพอร์ทัลใหม่อีกครั้ง');
      return;
    }

    // ล้าง token ออกจากแถบ URL ทันทีเพื่อความปลอดภัย
    window.history.replaceState(null, '', '/sso');

    (async () => {
      try {
        const res = await fetch('/api/auth/ksr-sso', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ksrAccessToken }),
        });
        const json = await res.json();
        if (!res.ok || !json.tokenHash) {
          setErrorMsg(json.error || 'ไม่สามารถยืนยันสิทธิ์จากระบบ All KSR ได้');
          return;
        }

        const { error: otpErr } = await supabase.auth.verifyOtp({
          token_hash: json.tokenHash,
          type: 'email',
        });
        if (otpErr) {
          setErrorMsg(otpErr.message || 'เปิดเซสชันไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
          return;
        }

        const dest =
          safeNext.startsWith('/staff-centers') && !json.canManageRegistry
            ? '/dashboard/tracking'
            : safeNext;

        router.replace(dest);
      } catch {
        setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
      }
    })();
  }, [router]);

  if (errorMsg) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md space-y-4 rounded-3xl border border-rose-200 bg-white p-7 text-center shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-rose-600" aria-hidden="true" />
          <h1 className="text-lg font-bold text-slate-900">เชื่อมต่อระบบไม่สำเร็จ</h1>
          <p className="text-sm text-slate-600">{errorMsg}</p>
          <Link href="/login" className="inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white">
            ไปหน้าเข้าสู่ระบบโดยตรง
          </Link>
        </div>
      </main>
    );
  }

  return <RlpdLoadingIndicator fullScreen message="กำลังเชื่อมต่อสิทธิ์เจ้าหน้าที่จากระบบ All KSR..." />;
}
