'use client';

import React, { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import type { PlanSubActivity, UserProfile } from '@/types/domain';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { CenterOwnerSelect } from '@/components/ui/CenterOwnerSelect';
import { SmartAiFillBox } from '@/components/ui/SmartAiFillBox';
import { HybridFileField } from '@/components/ui/HybridFileField';
import { PlanSubActivitiesEditor } from './PlanSubActivitiesEditor';

interface PlanFormModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  editingRow: Record<string, any> | null;
  onSave: (payload: Record<string, any>, isEdit: boolean) => Promise<void>;
}

export function PlanFormModal({
  open,
  onClose,
  profile,
  editingRow,
  onSave,
}: PlanFormModalProps) {
  const currentYearBE = String(new Date().getFullYear() + 543);
  const [form, setForm] = useState<Record<string, any>>({});
  const [activities, setActivities] = useState<PlanSubActivity[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingRow) {
      setForm({ ...editingRow });
      setActivities(Array.isArray(editingRow.activities) ? editingRow.activities : []);
    } else {
      setForm({
        user_id: profile.id,
        unit_code: profile.unit_code,
        year: currentYearBE,
        title: '',
        description: '',
        file_link: '',
        reporter_name: '',
        reporter_phone: profile.phone || '',
      });
      setActivities([]);
    }
  }, [open, editingRow, profile, currentYearBE]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ ...form, activities }, Boolean(editingRow));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const yearChoices = Array.from({ length: 5 }, (_, i) => String(Number(currentYearBE) - 2 + i));

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingRow ? 'แก้ไขแผนดำเนินงาน' : 'สร้างแผนดำเนินงานประจำปี'}
      subtitle="กำหนดแผนปฏิบัติการและกิจกรรมย่อยรายปีงบประมาณของศูนย์"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <CenterOwnerSelect
          currentProfile={profile}
          value={form.user_id || profile.id}
          onChange={(uid, ucode) => setForm((p) => ({ ...p, user_id: uid, unit_code: ucode }))}
        />

        <SmartAiFillBox
          fields={[
            { name: 'title', label: 'ชื่อแผนดำเนินงาน' },
            { name: 'year', label: 'ปีงบประมาณ พ.ศ.' },
            { name: 'description', label: 'รายละเอียดแผนงาน' },
            { name: 'reporter_name', label: 'ชื่อผู้รายงาน' },
            { name: 'reporter_phone', label: 'เบอร์โทรผู้รายงาน' },
          ]}
          onParsed={(d) => setForm((p) => ({ ...p, ...d }))}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="pl-title" className="block text-sm font-semibold text-slate-800">ชื่อแผนการดำเนินงาน <span className="text-red-600">*</span></label>
            <input id="pl-title" type="text" required value={form.title || ''} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="pl-year" className="block text-sm font-semibold text-slate-800">ปีงบประมาณ (พ.ศ.) <span className="text-red-600">*</span></label>
            <select id="pl-year" value={form.year || currentYearBE} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base">
              {yearChoices.map((y) => <option key={y} value={y}>พ.ศ. {y}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="pl-desc" className="block text-sm font-semibold text-slate-800">รายละเอียด / เป้าหมายการดำเนินงาน</label>
          <textarea id="pl-desc" rows={3} value={form.description || ''} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
        </div>

        <PlanSubActivitiesEditor activities={activities} onChange={setActivities} />

        <HybridFileField
          label="ไฟล์เอกสารแผนปฏิบัติการ"
          value={form.file_link || ''}
          onChange={(url) => setForm((p) => ({ ...p, file_link: url }))}
          folderPrefix="plans"
          userId={form.user_id || profile.id}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="pl-rep" className="block text-sm font-semibold text-slate-800">ชื่อผู้รายงาน <span className="text-red-600">*</span></label>
            <input id="pl-rep" type="text" required value={form.reporter_name || ''} onChange={(e) => setForm((p) => ({ ...p, reporter_name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="pl-phone" className="block text-sm font-semibold text-slate-800">เบอร์โทรศัพท์ผู้รายงาน <span className="text-red-600">*</span></label>
            <input id="pl-phone" type="tel" maxLength={10} pattern="0[0-9]{9}" placeholder="เช่น 0812345678" inputMode="tel" required value={form.reporter_phone || ''} onChange={(e) => setForm((p) => ({ ...p, reporter_phone: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700">ยกเลิก</button>
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            <span>บันทึกแผนงาน</span>
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
