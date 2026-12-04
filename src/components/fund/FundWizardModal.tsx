'use client';

import React, { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import type { FundExpenseRow, FundReferenceRow, FundScheduleRow, UserProfile } from '@/types/domain';
import {
  DEFAULT_FUND_EXPENSES,
  DEFAULT_FUND_REFERENCES,
  DEFAULT_FUND_SCHEDULE,
  createDefaultFundForm,
} from '@/config/fundDefaults';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { SmartAiFillBox } from '@/components/ui/SmartAiFillBox';
import { HybridFileField } from '@/components/ui/HybridFileField';
import { FundDocxPanel } from '@/components/fund/FundDocxPanel';
import { FundLifecyclePanel } from '@/components/fund/FundLifecyclePanel';
import { FundReviewBanner, FundExpensesStep } from '@/components/fund/FundSubSections';
import { SignaturePadField } from '@/components/ui/SignaturePadField';
import { useFeedback } from '@/components/ui/ToastProvider';
import { formatCenterFullName } from '@/utils/formatters';

interface FundWizardModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  editingRow: Record<string, any> | null;
  onSave: (payload: Record<string, any>, isEdit: boolean) => Promise<void>;
}

export function FundWizardModal({
  open,
  onClose,
  profile,
  editingRow,
  onSave,
}: FundWizardModalProps) {
  const [step, setStep] = useState<'basic' | 'budget' | 'docs'>('basic');
  const [form, setForm] = useState<Record<string, any>>({});
  const [schedule, setSchedule] = useState<FundScheduleRow[]>(DEFAULT_FUND_SCHEDULE);
  const [expenses, setExpenses] = useState<FundExpenseRow[]>(DEFAULT_FUND_EXPENSES);
  const [references, setReferences] = useState<FundReferenceRow[]>(DEFAULT_FUND_REFERENCES);
  const [saving, setSaving] = useState(false);
  const { toast } = useFeedback();

  const isStaff = profile.role === 'admin' || profile.role === 'subadmin';
  const isLockedForUser =
    !isStaff &&
    Boolean(editingRow?.status) &&
    editingRow?.status !== 'รอดำเนินการ' &&
    editingRow?.status !== 'ให้แก้ไข';

  useEffect(() => {
    if (!open) return;
    setStep('basic');
    if (editingRow) {
      setForm({ ...editingRow });
      setSchedule(Array.isArray(editingRow.schedule) && editingRow.schedule.length > 0 ? editingRow.schedule : DEFAULT_FUND_SCHEDULE);
      setExpenses(Array.isArray(editingRow.cost_estimation) && editingRow.cost_estimation.length > 0 ? editingRow.cost_estimation : DEFAULT_FUND_EXPENSES);
      setReferences(Array.isArray(editingRow.references_info) && editingRow.references_info.length > 0 ? editingRow.references_info : DEFAULT_FUND_REFERENCES);
    } else {
      setForm(createDefaultFundForm(profile));
      setSchedule(DEFAULT_FUND_SCHEDULE);
      setExpenses(DEFAULT_FUND_EXPENSES);
      setReferences(DEFAULT_FUND_REFERENCES);
    }
  }, [open, editingRow, profile]);

  const calcTotal = expenses.reduce((s, r) => s + (Number(r.total) || 0), 0);
  const effectiveBudget = expenses.length > 0 ? calcTotal : Number(form.budget_request) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasEmptyExpense = expenses.some((ex) => !ex.item || !ex.item.trim() || ex.item === 'ระบุรายการ: ');
    if (hasEmptyExpense) {
      setStep('budget');
      toast('กรุณาเลือกหมวดค่าใช้จ่ายให้ครบทุกรายการ หรือลบแถวที่ไม่ได้ใช้ออก', 'error');
      return;
    }
    setSaving(true);
    try {
      await onSave(
        { ...form, budget_request: effectiveBudget, schedule, cost_estimation: expenses, references_info: references },
        Boolean(editingRow)
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingRow ? 'คำขอรับเงินกองทุนยุติธรรม (กทย.4)' : 'สร้างคำขอเงินกองทุนยุติธรรม'}
      subtitle={form.center_name || formatCenterFullName(profile)}
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div role="tablist" aria-label="ขั้นตอนคำขอกองทุนยุติธรรม" className="tablist-scroller border-b border-slate-200">
          <button type="button" role="tab" aria-selected={step === 'basic'} onClick={() => setStep('basic')} className="px-4 py-2.5 text-sm font-bold text-slate-600">1. ข้อมูลโครงการหลัก</button>
          <button type="button" role="tab" aria-selected={step === 'budget'} onClick={() => setStep('budget')} className="px-4 py-2.5 text-sm font-bold text-slate-600">2. ค่าใช้จ่าย & กำหนดการ</button>
          <button type="button" role="tab" aria-selected={step === 'docs'} onClick={() => setStep('docs')} className="px-4 py-2.5 text-sm font-bold text-slate-600">3. แนบไฟล์ & พิมพ์เอกสาร 7 ฉบับ</button>
        </div>

        <FundReviewBanner
          isStaff={isStaff}
          status={form.status || 'รอดำเนินการ'}
          feedback={form.feedback || ''}
          onStatusChange={(s) => setForm((p) => ({ ...p, status: s }))}
          onFeedbackChange={(fb) => setForm((p) => ({ ...p, feedback: fb }))}
        />

        {step === 'basic' && (
          <div className="space-y-4">
            {!isLockedForUser && (
              <SmartAiFillBox
                fields={[
                  { name: 'project_name', label: 'ชื่อโครงการ' },
                  { name: 'target_group', label: 'กลุ่มเป้าหมาย' },
                  { name: 'target_count', label: 'จำนวนผู้เข้าร่วม (คน)' },
                  { name: 'event_date', label: 'วันที่จัดโครงการ' },
                  { name: 'location', label: 'สถานที่จัดโครงการ' },
                  { name: 'coordinator_name', label: 'ชื่อผู้ประสานงาน' },
                  { name: 'coordinator_phone', label: 'เบอร์โทรผู้ประสานงาน' },
                ]}
                onParsed={(d) => setForm((p) => ({ ...p, ...d }))}
              />
            )}
            <div className="space-y-1">
              <label htmlFor="f-pname" className="block text-sm font-semibold text-slate-800">ชื่อโครงการ <span className="text-red-600">*</span></label>
              <input id="f-pname" type="text" required disabled={isLockedForUser} value={form.project_name || ''} onChange={(e) => setForm((p) => ({ ...p, project_name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base disabled:bg-slate-100" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="f-tgrp" className="block text-sm font-semibold text-slate-800">กลุ่มเป้าหมาย <span className="text-red-600">*</span></label>
                <input id="f-tgrp" type="text" required disabled={isLockedForUser} value={form.target_group || ''} onChange={(e) => setForm((p) => ({ ...p, target_group: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base disabled:bg-slate-100" />
              </div>
              <div className="space-y-1">
                <label htmlFor="f-tcnt" className="block text-sm font-semibold text-slate-800">จำนวน (คน) <span className="text-red-600">*</span></label>
                <input id="f-tcnt" type="number" onFocus={(e) => e.target.select()} inputMode="numeric" required disabled={isLockedForUser} value={form.target_count ?? 100} onChange={(e) => setForm((p) => ({ ...p, target_count: Number(e.target.value) || 0 }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base disabled:bg-slate-100" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="f-evdt" className="block text-sm font-semibold text-slate-800">วันที่จัดกิจกรรม <span className="text-red-600">*</span></label>
                <input id="f-evdt" type="date" required disabled={isLockedForUser} value={form.event_date || ''} onChange={(e) => setForm((p) => ({ ...p, event_date: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base disabled:bg-slate-100" />
              </div>
              <div className="space-y-1">
                <label htmlFor="f-loc" className="block text-sm font-semibold text-slate-800">สถานที่จัดโครงการ</label>
                <input id="f-loc" type="text" disabled={isLockedForUser} value={form.location || ''} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base disabled:bg-slate-100" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="f-cname" className="block text-sm font-semibold text-slate-800">ชื่อผู้ประสานงานโครงการ</label>
                <input id="f-cname" type="text" disabled={isLockedForUser} value={form.coordinator_name || ''} onChange={(e) => setForm((p) => ({ ...p, coordinator_name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base disabled:bg-slate-100" />
              </div>
              <div className="space-y-1">
                <label htmlFor="f-cphone" className="block text-sm font-semibold text-slate-800">เบอร์โทรผู้ประสานงาน</label>
                <input id="f-cphone" type="tel" maxLength={10} pattern="0[0-9]{9}" placeholder="เช่น 0812345678" inputMode="tel" disabled={isLockedForUser} value={form.coordinator_phone || ''} onChange={(e) => setForm((p) => ({ ...p, coordinator_phone: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base disabled:bg-slate-100" />
              </div>
            </div>
          </div>
        )}

        {step === 'budget' && (
          <FundExpensesStep
            expenses={expenses}
            effectiveBudget={effectiveBudget}
            readOnly={isLockedForUser}
            onChange={setExpenses}
          />
        )}

        {step === 'docs' && (
          <div className="space-y-5">
            <SignaturePadField
              value={form.signature_data || ''}
              onChange={(val) => setForm((p) => ({ ...p, signature_data: val }))}
              disabled={isLockedForUser}
            />
            <FundDocxPanel form={form} schedule={schedule} expenses={expenses} references={references} totalCost={effectiveBudget} />
            <FundLifecyclePanel status={form.status || 'รอดำเนินการ'} isStaff={isStaff} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <HybridFileField label="แนบไฟล์โครงการที่ลงนามแล้ว" value={form.project_file || ''} onChange={(url) => setForm((p) => ({ ...p, project_file: url }))} folderPrefix="fund_project" userId={form.user_id || profile.id} disabled={isLockedForUser} />
              <HybridFileField label="แนบไฟล์ประวัติวิทยากร" value={form.speaker_file || ''} onChange={(url) => setForm((p) => ({ ...p, speaker_file: url }))} folderPrefix="fund_speaker" userId={form.user_id || profile.id} disabled={isLockedForUser} />
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-between">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700">ปิดหน้าต่าง</button>
          {(!isLockedForUser || isStaff) && (
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
              <span>บันทึกคำขอรับเงินกองทุน</span>
            </button>
          )}
        </div>
      </form>
    </ModalDialog>
  );
}
