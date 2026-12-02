'use client';

import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { isTrainingEnv } from '@/utils/env';

export function TrainingModeBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(isTrainingEnv());
  }, []);

  if (!show) return null;

  return (
    <div
      role="status"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-100 px-3 py-1.5 text-center text-xs font-bold text-amber-950"
    >
      <GraduationCap className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
      <span>โหมดห้องฝึกอบรม — ข้อมูลที่บันทึกหรือแก้ไขในเว็บนี้เป็นข้อมูลซ้อมมือ ไม่กระทบระบบใช้งานจริง</span>
    </div>
  );
}
