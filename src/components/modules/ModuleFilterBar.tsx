'use client';

import React, { useEffect, useState } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ModuleFilterBarProps {
  isAdmin: boolean;
  isEms: boolean;
  province: string;
  caseFinal: string;
  dateFrom: string;
  dateTo: string;
  onChange: (next: { province: string; caseFinal: string; dateFrom: string; dateTo: string }) => void;
}

export function ModuleFilterBar({
  isAdmin,
  isEms,
  province,
  caseFinal,
  dateFrom,
  dateTo,
  onChange,
}: ModuleFilterBarProps) {
  const [provinces, setProvinces] = useState<string[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    supabase
      .from('app_user_profiles')
      .select('province')
      .eq('role', 'subadmin')
      .not('province', 'is', null)
      .then(({ data }) => {
        const uniq = [...new Set((data || []).map((r) => r.province).filter(Boolean))].sort((a, b) =>
          a.localeCompare(b, 'th')
        );
        setProvinces(uniq);
      });
  }, [isAdmin]);

  const hasFilters = Boolean(province || caseFinal || dateFrom || dateTo);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
        <Filter className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
        <span>ตัวกรอง:</span>
      </div>

      {isAdmin && (
        <select
          aria-label="กรองจังหวัด"
          value={province}
          onChange={(e) => onChange({ province: e.target.value, caseFinal, dateFrom, dateTo })}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
        >
          <option value="">ทุกจังหวัด</option>
          {provinces.map((p) => (
            <option key={p} value={p}>จ.{p}</option>
          ))}
        </select>
      )}

      {isEms && (
        <select
          aria-label="กรองผลการไกล่เกลี่ย"
          value={caseFinal}
          onChange={(e) => onChange({ province, caseFinal: e.target.value, dateFrom, dateTo })}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
        >
          <option value="">ทุกผลการไกล่เกลี่ย</option>
          <option value="ตกลงกันได้">ตกลงกันได้</option>
          <option value="ตกลงกันไม่ได้">ตกลงกันไม่ได้</option>
          <option value="อยู่ระหว่างดำเนินการ">อยู่ระหว่างดำเนินการ</option>
          <option value="จำหน่าย">จำหน่าย</option>
        </select>
      )}

      <div className="flex items-center gap-1.5">
        <label htmlFor="flt-from" className="text-xs font-medium text-slate-500">ตั้งแต่</label>
        <input
          id="flt-from"
          type="date"
          value={dateFrom}
          onChange={(e) => onChange({ province, caseFinal, dateFrom: e.target.value, dateTo })}
          className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <label htmlFor="flt-to" className="text-xs font-medium text-slate-500">ถึง</label>
        <input
          id="flt-to"
          type="date"
          value={dateTo}
          onChange={(e) => onChange({ province, caseFinal, dateFrom, dateTo: e.target.value })}
          className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
        />
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={() => onChange({ province: '', caseFinal: '', dateFrom: '', dateTo: '' })}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>ล้างตัวกรอง</span>
        </button>
      )}
    </div>
  );
}
