'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { PlanSubActivity } from '@/types/domain';

const STATUS_OPTS: PlanSubActivity['status'][] = [
  'ยังไม่เริ่ม',
  'กำลังดำเนินการ',
  'เสร็จสิ้น',
  'ล่าช้า',
];

interface PlanSubActivitiesEditorProps {
  activities: PlanSubActivity[];
  onChange: (next: PlanSubActivity[]) => void;
}

export function PlanSubActivitiesEditor({
  activities,
  onChange,
}: PlanSubActivitiesEditorProps) {
  const addSubActivity = () => {
    onChange([
      ...activities,
      { name: '', start_date: '', end_date: '', budget: 0, owner: '', status: 'ยังไม่เริ่ม' },
    ]);
  };

  const updateSub = (idx: number, key: keyof PlanSubActivity, val: any) => {
    onChange(activities.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-slate-800">
          ตารางกิจกรรมย่อย ({activities.length} กิจกรรม)
        </span>
        <button
          type="button"
          onClick={addSubActivity}
          className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>เพิ่มกิจกรรมย่อย</span>
        </button>
      </div>

      {activities.map((act, idx) => (
        <div key={idx} className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-blue-700">กิจกรรมที่ {idx + 1}</span>
            <button
              type="button"
              onClick={() => onChange(activities.filter((_, i) => i !== idx))}
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ลบ</span>
            </button>
          </div>
          <input
            type="text"
            placeholder="ชื่อกิจกรรมย่อย"
            value={act.name}
            onChange={(e) => updateSub(idx, 'name', e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base text-slate-900"
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <input
              type="date"
              aria-label="วันเริ่มต้น"
              value={act.start_date}
              onChange={(e) => updateSub(idx, 'start_date', e.target.value)}
              className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
            />
            <input
              type="date"
              aria-label="วันสิ้นสุด"
              value={act.end_date}
              onChange={(e) => updateSub(idx, 'end_date', e.target.value)}
              className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
            />
            <input
              type="number" onFocus={(e) => e.target.select()}
              inputMode="numeric"
              placeholder="งบ (บาท)"
              value={act.budget || ''}
              onChange={(e) => updateSub(idx, 'budget', Number(e.target.value) || 0)}
              className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
            />
            <select
              aria-label="สถานะกิจกรรม"
              value={act.status}
              onChange={(e) => updateSub(idx, 'status', e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900"
            >
              {STATUS_OPTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      ))}
    </div>
  );
}
