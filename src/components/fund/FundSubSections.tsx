'use client';

import React from 'react';
import { Plus, Trash2, ShieldCheck } from 'lucide-react';
import type { FundExpenseRow } from '@/types/domain';
import { FUND_STATUS_OPTIONS } from '@/config/fundDefaults';
import { formatCurrency } from '@/utils/formatters';

interface FundReviewBannerProps {
  isStaff: boolean;
  status: string;
  feedback: string;
  onStatusChange: (s: string) => void;
  onFeedbackChange: (fb: string) => void;
}

export function FundReviewBanner({
  isStaff,
  status,
  feedback,
  onStatusChange,
  onFeedbackChange,
}: FundReviewBannerProps) {
  if (!feedback && !isStaff) return null;

  return (
    <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
      <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
        <ShieldCheck className="h-4.5 w-4.5 text-amber-700" aria-hidden="true" />
        <span>ส่วนการพิจารณาของเจ้าหน้าที่สำนักงานยุติธรรมจังหวัด (สยจ.)</span>
      </div>
      {isStaff ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="fd-st" className="mb-1 block text-xs font-bold text-amber-900">สถานะคำขอ</label>
            <select
              id="fd-st"
              value={status || 'รอดำเนินการ'}
              onChange={(e) => onStatusChange(e.target.value)}
              className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900"
            >
              {FUND_STATUS_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="fd-fb" className="mb-1 block text-xs font-bold text-amber-900">ข้อเสนอแนะ / สิ่งที่ให้ศูนย์แก้ไข</label>
            <input
              id="fd-fb"
              type="text"
              value={feedback || ''}
              onChange={(e) => onFeedbackChange(e.target.value)}
              placeholder="ระบุผลการตรวจเอกสาร..."
              className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-sm text-slate-900"
            />
          </div>
        </div>
      ) : (
        <p className="text-sm text-amber-950">
          <strong>สถานะ: {status}</strong> — {feedback || 'อยู่ระหว่างรอเจ้าหน้าที่ตรวจสอบ'}
        </p>
      )}
    </div>
  );
}

interface FundExpensesStepProps {
  expenses: FundExpenseRow[];
  effectiveBudget: number;
  readOnly: boolean;
  onChange: (next: FundExpenseRow[]) => void;
}

export function FundExpensesStep({
  expenses,
  effectiveBudget,
  readOnly,
  onChange,
}: FundExpensesStepProps) {
  const updateExpense = (idx: number, key: keyof FundExpenseRow, val: any) => {
    onChange(
      expenses.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, [key]: val };
        next.total = (Number(next.qty) || 0) * (Number(next.multiplier) || 1) * (Number(next.price) || 0);
        return next;
      })
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <span className="text-sm font-bold text-emerald-950">งบประมาณที่ขอรับการสนับสนุนรวม</span>
        <span className="text-lg font-bold text-emerald-700">{formatCurrency(effectiveBudget)}</span>
      </div>

      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-800">ตารางประมาณการค่าใช้จ่าย</span>
          {!readOnly && (
            <button
              type="button"
              onClick={() => onChange([...expenses, { item: '', qty: 1, multiplier: 1, price: 0, total: 0 }])}
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>เพิ่มรายการ</span>
            </button>
          )}
        </div>
        {expenses.map((ex, idx) => (
          <div key={idx} className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12">
            <input type="text" disabled={readOnly} placeholder="รายการค่าใช้จ่าย" value={ex.item} onChange={(e) => updateExpense(idx, 'item', e.target.value)} className="col-span-2 rounded-lg border border-slate-300 px-2.5 py-2 text-sm sm:col-span-5" />
            <input type="number" disabled={readOnly} placeholder="จำนวน" value={ex.qty} onChange={(e) => updateExpense(idx, 'qty', Number(e.target.value))} className="rounded-lg border border-slate-300 px-2 py-2 text-sm sm:col-span-2" />
            <input type="number" disabled={readOnly} placeholder="มื้อ/ชม." value={ex.multiplier} onChange={(e) => updateExpense(idx, 'multiplier', Number(e.target.value))} className="rounded-lg border border-slate-300 px-2 py-2 text-sm sm:col-span-2" />
            <input type="number" disabled={readOnly} placeholder="ราคาต่อหน่วย" value={ex.price} onChange={(e) => updateExpense(idx, 'price', Number(e.target.value))} className="rounded-lg border border-slate-300 px-2 py-2 text-sm sm:col-span-2" />
            {!readOnly && (
              <button type="button" aria-label="ลบรายการค่าใช้จ่าย" onClick={() => onChange(expenses.filter((_, i) => i !== idx))} className="flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 sm:col-span-1">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
