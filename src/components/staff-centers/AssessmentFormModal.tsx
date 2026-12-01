'use client';

import React, { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import type { CenterAssessment, MasterCenter } from '@/types/staffCenters';
import { ModalDialog } from '@/components/ui/ModalDialog';

interface AssessmentFormModalProps {
  open: boolean;
  onClose: () => void;
  center: MasterCenter;
  defaultType: 'establishment' | 'annual';
  onSave: (payload: Partial<CenterAssessment>) => Promise<void>;
}

const GRADES = [
  'ระดับดีเด่น A',
  'ระดับดีมาก B',
  'ระดับดี C',
  'ระดับพอใช้ D',
  'ระดับต้องพัฒนา E',
  'ผ่านเกณฑ์ตรวจตั้ง',
  'ไม่ผ่านเกณฑ์',
  'ไม่พร้อมรับการประเมิน',
  'ยุติ',
];

export function AssessmentFormModal({ open, onClose, center, defaultType, onSave }: AssessmentFormModalProps) {
  const [form, setForm] = useState<Partial<CenterAssessment>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      center_id: center.id,
      legacy_center_key: center.legacy_rowkey,
      center_code: center.center_code,
      center_name: center.name,
      province: center.province,
      district: center.district,
      subdistrict: center.subdistrict,
      assessment_type: defaultType,
      fiscal_year: String(new Date().getFullYear() + 543),
      assessment_result: '',
      grade_tier: defaultType === 'establishment' ? 'ผ่านเกณฑ์ตรวจตั้ง' : 'ระดับดี C',
    });
  }, [open, center, defaultType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="บันทึกผลการตรวจประเมินศูนย์" subtitle={center.name} maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="as-type" className="block text-sm font-semibold text-slate-800">ประเภทการประเมิน</label>
            <select id="as-type" value={form.assessment_type || 'annual'} onChange={(e) => setForm((p) => ({ ...p, assessment_type: e.target.value as 'establishment' | 'annual' }))} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base">
              <option value="establishment">ประเมินตรวจตั้งครั้งแรก</option>
              <option value="annual">ประเมินมาตรฐานประจำปี</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="as-yr" className="block text-sm font-semibold text-slate-800">ปีงบประมาณ พ.ศ.</label>
            <input id="as-yr" value={form.fiscal_year || ''} onChange={(e) => setForm((p) => ({ ...p, fiscal_year: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base" />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="as-grade" className="block text-sm font-semibold text-slate-800">ระดับผลการประเมิน</label>
          <select id="as-grade" value={form.grade_tier || ''} onChange={(e) => setForm((p) => ({ ...p, grade_tier: e.target.value }))} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base">
            {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="as-res" className="block text-sm font-semibold text-slate-800">คะแนน / หมายเหตุผลการตรวจ</label>
          <textarea id="as-res" rows={3} value={form.assessment_result || ''} onChange={(e) => setForm((p) => ({ ...p, assessment_result: e.target.value }))} placeholder="ระบุคะแนนที่ได้ หรือข้อสังเกตของคณะผู้ตรวจประเมิน..." className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base" />
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700">ยกเลิก</button>
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            <span>บันทึกผลประเมิน</span>
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
