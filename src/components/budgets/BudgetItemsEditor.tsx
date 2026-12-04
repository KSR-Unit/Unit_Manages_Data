'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { BudgetExpenseItem } from '@/types/domain';

const EXPENSE_CATS = [
  'ค่าตอบแทนวิทยากร',
  'ค่าอาหารกลางวันและเครื่องดื่ม',
  'ค่าอาหารว่างและเครื่องดื่ม',
  'ค่าวัสดุอุปกรณ์และเอกสาร',
  'ค่าพาหนะเดินทาง',
  'อื่นๆ',
];

interface BudgetItemsEditorProps {
  items: BudgetExpenseItem[];
  onChange: (next: BudgetExpenseItem[]) => void;
}

export function BudgetItemsEditor({ items, onChange }: BudgetItemsEditorProps) {
  const updateField = (idx: number, key: keyof BudgetExpenseItem, val: any) => {
    onChange(items.map((r, i) => (i === idx ? { ...r, [key]: val } : r)));
  };

  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-slate-800">แจกแจงหมวดค่าใช้จ่ายย่อย (ถ้ามี)</span>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...items,
              { category: EXPENSE_CATS[0], description: '', estimated_amount: 0, actual_amount: 0 },
            ])
          }
          className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>เพิ่มรายการย่อย</span>
        </button>
      </div>

      {items.map((it, idx) => (
        <div key={idx} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12">
          <select
            aria-label="หมวดค่าใช้จ่าย"
            value={it.category}
            onChange={(e) => updateField(idx, 'category', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm sm:col-span-4"
          >
            {EXPENSE_CATS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="รายละเอียด"
            value={it.description}
            onChange={(e) => updateField(idx, 'description', e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm sm:col-span-3"
          />
          <input
            type="number" onFocus={(e) => e.target.select()}
            inputMode="decimal"
            placeholder="ตั้งไว้"
            value={it.estimated_amount || ''}
            onChange={(e) => updateField(idx, 'estimated_amount', Number(e.target.value) || 0)}
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm sm:col-span-2"
          />
          <input
            type="number" onFocus={(e) => e.target.select()}
            inputMode="decimal"
            placeholder="จ่ายจริง"
            value={it.actual_amount || ''}
            onChange={(e) => updateField(idx, 'actual_amount', Number(e.target.value) || 0)}
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm sm:col-span-2"
          />
          <button
            type="button"
            aria-label="ลบรายการย่อย"
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            className="flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 sm:col-span-1"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
