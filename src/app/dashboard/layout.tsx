'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Scale, Loader2, Maximize2, Settings } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { DesktopSidebar } from '@/components/layout/DesktopSidebar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { ProfileSettingsModal } from '@/components/layout/ProfileSettingsModal';
import { formatCenterFullName } from '@/utils/formatters';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile, loading, refreshProfile, signOut } = useAuth();
  const router = useRouter();
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [inIframe, setInIframe] = useState(false);

  useEffect(() => {
    try {
      setInIframe(window.self !== window.top);
    } catch {
      setInIframe(true);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  if (loading || !user || !profile) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-4 text-slate-700">
        <Loader2 className="h-9 w-9 animate-spin text-blue-600" aria-hidden="true" />
        <p className="mt-3 text-base font-medium">กำลังโหลดข้อมูลศูนย์ไกล่เกลี่ย...</p>
      </div>
    );
  }

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-dvh bg-slate-50 text-slate-900">
      <DesktopSidebar
        profile={profile}
        onOpenProfile={() => setProfileModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* แถบหัวบนมือถือและแท็บเล็ต */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white lg:hidden">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
                {formatCenterFullName(profile)}
              </p>
              <p className="truncate text-xs text-slate-500">
                รหัส: {profile.unit_code}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {inIframe && (
              <a
                href="https://umd-ksr.vercel.app/dashboard"
                target="_top"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ขยายเต็มจอ</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              aria-label="ตั้งค่าข้อมูลติดต่อของศูนย์"
              className="icon-button flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Settings className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>

      <MobileBottomNav
        profile={profile}
        onOpenProfile={() => setProfileModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <ProfileSettingsModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profile={profile}
        onSaved={refreshProfile}
      />
    </div>
  );
}
