'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, AlertCircle, LogIn } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!loading && user && profile) {
      if (profile.status === 'ปิด') {
        supabase.auth.signOut();
        setErrorMsg('บัญชีศูนย์นี้ถูกปิดการใช้งาน กรุณาติดต่อเจ้าหน้าที่ สยจ. จังหวัด');
      } else {
        router.replace('/dashboard');
      }
    }
  }, [user, profile, loading, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      let loginEmail = identifier.trim();
      const res = await fetch('/api/auth/resolve-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: loginEmail }),
      });

      const resolved = await res.json();
      if (!res.ok) {
        setErrorMsg(resolved.error || 'ไม่พบรหัสผู้ใช้งานนี้ในระบบ');
        setSubmitting(false);
        return;
      }

      if (resolved.status === 'ปิด') {
        setErrorMsg('บัญชีของคุณถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');
        setSubmitting(false);
        return;
      }

      loginEmail = resolved.email;

      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (error) {
        setErrorMsg('รหัสผู้ใช้งาน อีเมล หรือรหัสผ่านไม่ถูกต้อง');
      } else {
        router.replace('/dashboard');
      }
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col justify-start bg-gradient-to-b from-blue-50 via-slate-50 to-slate-100 px-4 pt-8 pb-12 sm:justify-center sm:pt-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
            <img src="/logo-rlpd.png" alt="ตราสัญลักษณ์กรมคุ้มครองสิทธิและเสรีภาพ" className="h-full w-full object-contain" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">เข้าสู่ระบบศูนย์ไกล่เกลี่ยฯ</h1>
            <p className="text-sm text-slate-600">กรมคุ้มครองสิทธิและเสรีภาพ กระทรวงยุติธรรม</p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} method="POST" className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-identifier" className="block text-sm font-semibold text-slate-800">
              อีเมล หรือ รหัสผู้ใช้งานศูนย์ <span className="text-red-600" aria-hidden="true">*</span>
            </label>
            <input
              id="login-identifier"
              name="username"
              type="text"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="เช่น U-0003 หรืออีเมลที่ใช้เดิม"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="current-password" className="block text-sm font-semibold text-slate-800">
                รหัสผ่าน <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
              >
                ลืมรหัสผ่าน?
              </Link>
            </div>
            <div className="relative flex items-center">
              <input
                id="current-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                enterKeyHint="done"
                placeholder="กรอกรหัสผ่านเดิมของศูนย์"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-full rounded-xl border border-slate-300 bg-white py-3 pr-12 pl-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                onClick={() => setShowPassword((v) => !v)}
                className="icon-button absolute right-2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>กำลังตรวจสอบข้อมูล...</span>
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" aria-hidden="true" />
                <span>เข้าสู่ระบบ</span>
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          ใช้รหัสผู้ใช้งานและรหัสผ่านชุดเดียวกับระบบเดิมได้ทันทีโดยไม่ต้องลงทะเบียนใหม่
        </p>
      </div>
    </main>
  );
}
