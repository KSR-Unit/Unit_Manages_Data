'use client';

import React, { useEffect, useState } from 'react';

export interface RlpdLoadingIndicatorProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
  theme?: 'light' | 'dark';
  className?: string;
}

export function RlpdLoadingIndicator({
  message = 'กำลังประมวลผลข้อมูล...',
  subMessage,
  fullScreen = false,
  theme = 'light',
  className = '',
}: RlpdLoadingIndicatorProps) {
  const [isTakingLonger, setIsTakingLonger] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsTakingLonger(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  const isDark = theme === 'dark';

  const content = (
    <div
      className={`flex flex-col items-center justify-center gap-4 text-center select-none animate-in fade-in duration-300 ${className}`}
    >
      <div className="relative flex items-center justify-center">
        <div
          className={`absolute h-32 w-32 rounded-full blur-2xl animate-pulse ${
            isDark ? 'bg-sky-500/20' : 'bg-sky-400/25'
          }`}
        />
        <div className="absolute h-24 w-24 rounded-2xl border-2 border-sky-400/30 border-t-sky-500 animate-spin transition-all" />
        <div
          className={`relative flex h-20 w-20 items-center justify-center rounded-2xl p-2.5 shadow-xl transition-all ${
            isDark
              ? 'border border-slate-700/60 bg-slate-900/60 shadow-sky-950/40 backdrop-blur-md'
              : 'border border-sky-100 bg-white/80 shadow-sky-900/10 backdrop-blur-md'
          }`}
        >
          <img
            src="/logo-center.png"
            alt="ตราสัญลักษณ์ศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน"
            className="h-full w-full object-contain drop-shadow-md animate-pulse"
          />
        </div>
      </div>

      <div className="max-w-md space-y-1.5 px-4 text-center">
        <p
          className={`text-sm font-bold tracking-tight transition-colors sm:text-base ${
            isDark ? 'text-white' : 'text-slate-800'
          }`}
        >
          {message}
        </p>

        {subMessage && (
          <p className={`text-xs font-semibold ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>
            {subMessage}
          </p>
        )}

        <div className="space-y-0.5 pt-0.5 select-none">
          <p className={`text-xs font-medium tracking-wide ${isDark ? 'text-slate-300/80' : 'text-slate-500'}`}>
            คุ้มครองคน คุ้มครองสิทธิ
          </p>
          <p className={`text-xs font-medium tracking-wide ${isDark ? 'text-slate-300/80' : 'text-slate-500'}`}>
            สร้างวิถีชีวิตแห่งความเป็นธรรม
          </p>
        </div>
      </div>

      {isTakingLonger && (
        <div
          className={`rounded-full px-3 py-1 text-[11px] animate-in fade-in duration-500 ${
            isDark
              ? 'border border-sky-800/60 bg-sky-950/60 text-sky-300'
              : 'border border-sky-200/60 bg-sky-50 text-sky-700'
          }`}
        >
          กำลังประมวลผลข้อมูลปริมาณมาก กรุณารอสักครู่...
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
          isDark
            ? 'bg-slate-950/80 text-white backdrop-blur-md'
            : 'bg-slate-100/90 text-slate-800 backdrop-blur-md'
        }`}
      >
        {content}
      </div>
    );
  }

  return (
    <div
      className={`flex w-full items-center justify-center rounded-2xl px-6 py-12 ${
        isDark
          ? 'border border-slate-800 bg-slate-900/50'
          : 'border border-slate-200/80 bg-white/90 shadow-2xs'
      }`}
    >
      {content}
    </div>
  );
}
