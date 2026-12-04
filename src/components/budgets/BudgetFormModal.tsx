'use client';

import React, { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { BudgetExpenseItem, UserProfile } from '@/types/domain';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { CenterOwnerSelect } from '@/components/ui/CenterOwnerSelect';
import { SmartAiFillBox } from '@/components/ui/SmartAiFillBox';
import { HybridFileField } from '@/components/ui/HybridFileField';
import { BudgetItemsEditor } from './BudgetItemsEditor';
import { formatCurrency } from '@/utils/formatters';

interface BudgetFormModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  editingRow: Record<string, any> | null;
  onSave: (payload: Record<string, any>, items: BudgetExpenseItem[], isEdit: boolean) => Promise<void>;
}

const STAGES = [
  'ร่างโครงการ',
  'ยื่นขออนุมัติ',
  'ได้รับอนุมัติ/อยู่ระหว่างจัด',
  'จัดเสร็จสิ้น',
  'รายงานผลแล้ว',
];

export function BudgetFormModal({
  open,
  onClose,
  profile,
  editingRow,
  onSave,
}: BudgetFormModalProps) {
  const [form, setForm] = useState<Record<string, any>>({});
  const [items, setItems] = useState<BudgetExpenseItem[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingRow) {
      setForm({ ...editingRow });
      supabase
        .from('pmo_center_budget_items')
        .select('*')
        .eq('budget_id', editingRow.id)
        .order('created_at', { ascending: true })
        .then(({ data }) => setItems((data as BudgetExpenseItem[]) || []));
    } else {
      const today = new Date().toISOString().split('T')[0];
      setForm({
        user_id: profile.id,
        unit_code: profile.unit_code,
        project_name: '',
        approval_date: today,
        end_date: today,
        budget_amount: 0,
        actual_spent: 0,
        refund_amount: 0,
        workflow_stage: STAGES[2],
        summary: '',
        file_link: '',
        reporter_name: '',
        reporter_phone: profile.phone || '',
      });
      setItems([]);
    }
  }, [open, editingRow, profile]);

  const itemsEstTotal = items.reduce((s, i) => s + (Number(i.estimated_amount) || 0), 0);
  const itemsActTotal = items.reduce((s, i) => s + (Number(i.actual_amount) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const finalForm = { ...form };
      if (items.length > 0) {
        finalForm.budget_amount = itemsEstTotal;
        finalForm.actual_spent = itemsActTotal;
        finalForm.refund_amount = Math.max(0, itemsEstTotal - itemsActTotal);
      }
      await onSave(finalForm, items, Boolean(editingRow));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingRow ? 'แก้ไขงบประมาณโครงการ' : 'บันทึกงบประมาณโครงการ'}
      subtitle="บันทึกวงเงินอนุมัติ ยอดเบิกจ่ายจริง และวงเงินเหลือจ่ายส่งคืน"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <CenterOwnerSelect
          currentProfile={profile}
          value={form.user_id || profile.id}
          onChange={(uid, ucode) => setForm((p) => ({ ...p, user_id: uid, unit_code: ucode }))}
        />

        <SmartAiFillBox
          fields={[
            { name: 'project_name', label: 'ชื่อโครงการ' },
            { name: 'approval_date', label: 'วันที่อนุมัติ' },
            { name: 'end_date', label: 'กำหนดคืนเงิน' },
            { name: 'budget_amount', label: 'วงเงินอนุมัติ (บาท)' },
            { name: 'refund_amount', label: 'วงเงินคืนคลัง (บาท)' },
            { name: 'summary', label: 'สรุปรายละเอียด' },
          ]}
          onParsed={(d) => setForm((p) => ({ ...p, ...d }))}
        />

        <div className="space-y-1">
          <label htmlFor="bg-name" className="block text-sm font-semibold text-slate-800">ชื่อโครงการ <span className="text-red-600">*</span></label>
          <input id="bg-name" type="text" required value={form.project_name || ''} onChange={(e) => setForm((p) => ({ ...p, project_name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="bg-stage" className="block text-sm font-semibold text-slate-800">สถานะโครงการ</label>
            <select id="bg-stage" value={form.workflow_stage || STAGES[2]} onChange={(e) => setForm((p) => ({ ...p, workflow_stage: e.target.value }))} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base">
              {STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="bg-app-dt" className="block text-sm font-semibold text-slate-800">วันที่อนุมัติ <span className="text-red-600">*</span></label>
            <input id="bg-app-dt" type="date" required value={form.approval_date || ''} onChange={(e) => setForm((p) => ({ ...p, approval_date: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="bg-end-dt" className="block text-sm font-semibold text-slate-800">กำหนดคืนเงิน</label>
            <input id="bg-end-dt" type="date" value={form.end_date || ''} onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base" />
          </div>
        </div>

        {items.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="bg-amt" className="block text-sm font-semibold text-slate-800">วงเงินอนุมัติ (บาท) <span className="text-red-600">*</span></label>
              <input id="bg-amt" type="number" onFocus={(e) => e.target.select()} inputMode="decimal" required value={form.budget_amount ?? 0} onChange={(e) => setForm((p) => ({ ...p, budget_amount: Number(e.target.value) || 0 }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
            </div>
            <div className="space-y-1">
              <label htmlFor="bg-spent" className="block text-sm font-semibold text-slate-800">เบิกจ่ายจริง (บาท)</label>
              <input id="bg-spent" type="number" onFocus={(e) => e.target.select()} inputMode="decimal" value={form.actual_spent ?? 0} onChange={(e) => setForm((p) => ({ ...p, actual_spent: Number(e.target.value) || 0 }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
            </div>
            <div className="space-y-1">
              <label htmlFor="bg-ref" className="block text-sm font-semibold text-slate-800">วงเงินคืนคลัง (บาท)</label>
              <input id="bg-ref" type="number" onFocus={(e) => e.target.select()} inputMode="decimal" value={form.refund_amount ?? 0} onChange={(e) => setForm((p) => ({ ...p, refund_amount: Number(e.target.value) || 0 }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-blue-50 p-3 text-xs font-semibold text-blue-900">
            <span>ตั้งต้นรวม: {formatCurrency(itemsEstTotal)}</span>
            <span>จ่ายจริงรวม: {formatCurrency(itemsActTotal)}</span>
            <span>เหลือคืนคลัง: {formatCurrency(Math.max(0, itemsEstTotal - itemsActTotal))}</span>
          </div>
        )}

        <BudgetItemsEditor items={items} onChange={setItems} />

        <HybridFileField
          label="เอกสารอนุมัติโครงการ / หลักฐานการคืนเงิน"
          value={form.file_link || ''}
          onChange={(url) => setForm((p) => ({ ...p, file_link: url }))}
          folderPrefix="budgets"
          userId={form.user_id || profile.id}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="bg-rep" className="block text-sm font-semibold text-slate-800">ชื่อผู้รายงาน <span className="text-red-600">*</span></label>
            <input id="bg-rep" type="text" required value={form.reporter_name || ''} onChange={(e) => setForm((p) => ({ ...p, reporter_name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="bg-phone" className="block text-sm font-semibold text-slate-800">เบอร์โทรศัพท์ผู้รายงาน <span className="text-red-600">*</span></label>
            <input id="bg-phone" type="tel" maxLength={10} pattern="0[0-9]{9}" placeholder="เช่น 0812345678" inputMode="tel" required value={form.reporter_phone || ''} onChange={(e) => setForm((p) => ({ ...p, reporter_phone: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700">ยกเลิก</button>
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            <span>บันทึกงบประมาณ</span>
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
