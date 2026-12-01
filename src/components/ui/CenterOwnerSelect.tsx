'use client';

import React, { useEffect, useState, useId } from 'react';
import { Building2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { UserProfile } from '@/types/domain';
import { formatCenterFullName } from '@/utils/formatters';

interface CenterOwnerSelectProps {
  currentProfile: UserProfile | null;
  value: string;
  onChange: (userId: string, unitCode: string, centerName: string) => void;
}

/**
 * ตัวเลือกศูนย์เจ้าของข้อมูล (แสดงเฉพาะ Admin ส่วนกลาง และ Sub-Admin จังหวัด)
 */
const ownerCache = new Map<string, UserProfile[]>();

export function CenterOwnerSelect({ currentProfile, value, onChange }: CenterOwnerSelectProps) {
  const [centers, setCenters] = useState<UserProfile[]>(() =>
    currentProfile ? ownerCache.get(currentProfile.id) || [] : []
  );
  const selectId = useId();

  const canSelect = currentProfile?.role === 'admin' || currentProfile?.role === 'subadmin';

  useEffect(() => {
    if (!canSelect || !currentProfile) return;
    const cached = ownerCache.get(currentProfile.id);
    if (cached) {
      setCenters(cached);
      return;
    }
    let active = true;
    supabase
      .from('app_user_profiles')
      .select('id, unit_code, name, province, district, subdistrict')
      .eq('status', 'เปิด')
      .order('province', { ascending: true })
      .order('name', { ascending: true })
      .then(({ data }) => {
        if (active && data) {
          const list = data as UserProfile[];
          ownerCache.set(currentProfile.id, list);
          setCenters(list);
        }
      });
    return () => {
      active = false;
    };
  }, [canSelect, currentProfile]);

  if (!canSelect) return null;

  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
      <label htmlFor={selectId} className="mb-1.5 flex items-center gap-2 text-sm font-bold text-blue-900">
        <Building2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
        <span>บันทึกในนามศูนย์ไกล่เกลี่ย / หน่วยงาน</span>
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(e) => {
          const picked = centers.find((c) => c.id === e.target.value);
          if (picked) {
            onChange(picked.id, picked.unit_code, formatCenterFullName(picked));
          }
        }}
        className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-3 text-base font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
      >
        {centers.map((c) => (
          <option key={c.id} value={c.id}>
            [{c.unit_code}] {formatCenterFullName(c)}
          </option>
        ))}
      </select>
    </div>
  );
}
