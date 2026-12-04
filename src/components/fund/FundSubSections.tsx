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

const EXPENSE_PRESETS = [
  { name: 'ค่าอาหารว่างและเครื่องดื่ม', unit: 'มื้อ', defaultPrice: 35 },
  { name: 'ค่าอาหารกลางวัน', unit: 'มื้อ', defaultPrice: 120 },
  { name: 'ค่าตอบแทนวิทยากรภาคเอกชน', unit: 'ชั่วโมง', defaultPrice: 1200 },
  { name: 'ค่าตอบแทนวิทยากรภาครัฐ', unit: 'ชั่วโมง', defaultPrice: 600 },
  { name: 'ค่าวัสดุอุปกรณ์ประกอบการอบรม', unit: 'ชุด', defaultPrice: 70 },
] as const;

function detectPresetName(item: string): string {
  if (!item) return '';
  const found = EXPENSE_PRESETS.find((p) => item.startsWith(p.name));
  return found ? found.name : 'อื่นๆ';
}

function buildExpenseLabel(baseName: string, unit: string, qty: number, multiplier: number, price: number): string {
  return `${baseName} (${qty} คน × ${multiplier} ${unit} × ${price.toLocaleString('th-TH')} บาท)`;
}

export function FundExpensesStep({
  expenses,
  effectiveBudget,
  readOnly,
  onChange,
}: FundExpensesStepProps) {
  const updateExpense = (idx: number, patch: Partial<FundExpenseRow>, rebuildPresetName?: string) => {
    onChange(
      expenses.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        const qty = Number(next.qty) || 0;
        const mult = Number(next.multiplier) || 1;
        const price = Number(next.price) || 0;
        next.total = qty * mult * price;

        const presetName = rebuildPresetName ?? detectPresetName(next.item);
        const preset = EXPENSE_PRESETS.find((p) => p.name === presetName);
        if (preset && rebuildPresetName !== 'อื่นๆ') {
          next.item = buildExpenseLabel(preset.name, preset.unit, qty, mult, price);
        }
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
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>เพิ่มรายการ</span>
            </button>
          )}
        </div>

        <div className="hidden px-3 text-xs font-bold text-slate-500 sm:grid sm:grid-cols-12 sm:gap-2">
          <span className="sm:col-span-5">หมวดค่าใช้จ่าย</span>
          <span className="sm:col-span-2">จำนวน (คน)</span>
          <span className="sm:col-span-2">มื้อ / ชม. / ชุด</span>
          <span className="sm:col-span-2">อัตรา (บาท)</span>
          <span className="sm:col-span-1 text-center">ลบ</span>
        </div>

        {expenses.map((ex, idx) => {
          const presetName = detectPresetName(ex.item);
          const preset = EXPENSE_PRESETS.find((p) => p.name === presetName);
          const unitLabel = preset?.unit || 'หน่วย';
          return (
            <div key={idx} className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12 sm:items-center">
              <div className="col-span-2 space-y-1.5 sm:col-span-5">
                <label className="block text-xs font-semibold text-slate-500 sm:hidden">หมวดค่าใช้จ่าย</label>
                <select
                  disabled={readOnly}
                  value={presetName}
                  onChange={(e) => {
                    const selected = e.target.value;
                    if (!selected) {
                      updateExpense(idx, { item: '' }, 'อื่นๆ');
                    } else if (selected === 'อื่นๆ') {
                      updateExpense(idx, { item: 'ระบุรายการ: ' }, 'อื่นๆ');
                    } else {
                      const p = EXPENSE_PRESETS.find((x) => x.name === selected)!;
                      updateExpense(idx, { price: p.defaultPrice }, selected);
                    }
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:text-sm"
                >
                  <option value="">-- เลือกหมวดค่าใช้จ่าย --</option>
                  {EXPENSE_PRESETS.map((p) => {
                    const usedByOther = expenses.some((other, i) => i !== idx && detectPresetName(other.item) === p.name);
                    return (
                      <option key={p.name} value={p.name} disabled={usedByOther}>
                        {p.name}{usedByOther ? ' (เลือกแล้ว)' : ''}
                      </option>
                    );
                  })}
                  <option value="อื่นๆ">อื่นๆ (ระบุเอง)</option>
                </select>
                {presetName === 'อื่นๆ' && (
                  <input
                    type="text"
                    disabled={readOnly}
                    placeholder="ระบุชื่อรายการค่าใช้จ่าย..."
                    value={ex.item === 'ระบุรายการ: ' ? '' : ex.item}
                    onChange={(e) => updateExpense(idx, { item: e.target.value || 'ระบุรายการ: ' }, 'อื่นๆ')}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 px-2.5 py-2 text-base sm:text-sm"
                  />
                )}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 sm:hidden">จำนวน (คน)</label>
                <input
                  type="number" onFocus={(e) => e.target.select()}
                  min={0}
                  disabled={readOnly}
                  value={ex.qty}
                  onChange={(e) => updateExpense(idx, { qty: Number(e.target.value) })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-2.5 py-2 text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 sm:hidden">จำนวน ({unitLabel})</label>
                <input
                  type="number" onFocus={(e) => e.target.select()}
                  min={0}
                  step="0.5"
                  disabled={readOnly}
                  value={ex.multiplier}
                  onChange={(e) => updateExpense(idx, { multiplier: Number(e.target.value) })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-2.5 py-2 text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 sm:hidden">อัตรา (บาท)</label>
                <input
                  type="number" onFocus={(e) => e.target.select()}
                  min={0}
                  disabled={readOnly}
                  value={ex.price}
                  onChange={(e) => updateExpense(idx, { price: Number(e.target.value) })}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-2.5 py-2 text-base sm:text-sm"
                />
              </div>

              {!readOnly && (
                <div className="flex items-end justify-end sm:col-span-1 sm:items-center sm:justify-center">
                  <button
                    type="button"
                    aria-label="ลบรายการค่าใช้จ่าย"
                    onClick={() => onChange(expenses.filter((_, i) => i !== idx))}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
