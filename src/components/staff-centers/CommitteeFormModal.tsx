'use client';

import React, { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import type { CenterCommittee, MasterCenter } from '@/types/staffCenters';
import { ModalDialog } from '@/components/ui/ModalDialog';

interface CommitteeFormModalProps {
  open: boolean;
  onClose: () => void;
  center: MasterCenter;
  editing: CenterCommittee | null;
  onSave: (payload: Partial<CenterCommittee>, id?: string) => Promise<void>;
}

export function CommitteeFormModal({ open, onClose, center, editing, onSave }: CommitteeFormModalProps) {
  const [form, setForm] = useState<Partial<CenterCommittee>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({ ...editing });
    } else {
      setForm({
        center_id: center.id,
        legacy_center_key: center.legacy_rowkey,
        province: center.province,
        district: center.district,
        subdistrict: center.subdistrict,
        title: 'นาย',
        first_name: '',
        last_name: '',
        citizen_id: '',
        phone: '',
        committee_role: 'คณะทำงาน',
        term_status: 'active',
        is_establishment_applicant: false,
        is_trained_mediator: false,
        is_trained_center_committee: false,
        training_batch: '',
        certificate_no: '',
        order_no: center.order_no || '',
        order_year: center.order_year || '',
        extension_order_no: '',
        extension_order_year: '',
      });
    }
  }, [open, editing, center]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form, editing?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title={editing ? 'แก้ไขข้อมูลคณะทำงาน' : 'เพิ่มคณะทำงานประจำศูนย์'} subtitle={center.name} maxWidthClass="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="cm-title" className="block text-sm font-semibold text-slate-800">คำนำหน้า</label>
            <input id="cm-title" value={form.title || ''} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="cm-fn" className="block text-sm font-semibold text-slate-800">ชื่อ <span className="text-red-600">*</span></label>
            <input id="cm-fn" required value={form.first_name || ''} onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="cm-ln" className="block text-sm font-semibold text-slate-800">นามสกุล <span className="text-red-600">*</span></label>
            <input id="cm-ln" required value={form.last_name || ''} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="cm-cid" className="block text-sm font-semibold text-slate-800">เลขประจำตัวประชาชน</label>
            <input id="cm-cid" inputMode="numeric" maxLength={17} value={form.citizen_id || ''} onChange={(e) => setForm((p) => ({ ...p, citizen_id: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="cm-ph" className="block text-sm font-semibold text-slate-800">เบอร์โทรศัพท์</label>
            <input id="cm-ph" type="tel" maxLength={10} pattern="0[0-9]{9}" placeholder="เช่น 0812345678" inputMode="tel" value={form.phone || ''} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="cm-role" className="block text-sm font-semibold text-slate-800">ตำแหน่งในคณะทำงาน</label>
            <select id="cm-role" value={form.committee_role || 'คณะทำงาน'} onChange={(e) => setForm((p) => ({ ...p, committee_role: e.target.value }))} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base">
              <option value="ประธานคณะทำงาน">ประธานคณะทำงาน</option>
              <option value="รองประธานคณะทำงาน">รองประธานคณะทำงาน</option>
              <option value="คณะทำงาน">คณะทำงาน</option>
              <option value="เลขานุการ">เลขานุการ</option>
              <option value="ผู้ช่วยเลขานุการ">ผู้ช่วยเลขานุการ</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="cm-term" className="block text-sm font-semibold text-slate-800">สถานะวาระ</label>
            <select id="cm-term" value={form.term_status || 'active'} onChange={(e) => setForm((p) => ({ ...p, term_status: e.target.value }))} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base">
              <option value="active">ดำรงตำแหน่งอยู่</option>
              <option value="expired">หมดวาระ / พ้นตำแหน่ง</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
          <label className="flex items-center gap-2.5 font-medium text-slate-800"><input type="checkbox" checked={Boolean(form.is_establishment_applicant)} onChange={(e) => setForm((p) => ({ ...p, is_establishment_applicant: e.target.checked }))} className="h-4 w-4 rounded" /><span>ผู้ร่วมยื่นคำขอจัดตั้งศูนย์</span></label>
          <label className="flex items-center gap-2.5 font-medium text-slate-800"><input type="checkbox" checked={Boolean(form.is_trained_mediator)} onChange={(e) => setForm((p) => ({ ...p, is_trained_mediator: e.target.checked }))} className="h-4 w-4 rounded" /><span>ผ่านการอบรมผู้ไกล่เกลี่ยตาม พ.ร.บ. 2562</span></label>
          <label className="flex items-center gap-2.5 font-medium text-slate-800"><input type="checkbox" checked={Boolean(form.is_trained_center_committee)} onChange={(e) => setForm((p) => ({ ...p, is_trained_center_committee: e.target.checked }))} className="h-4 w-4 rounded" /><span>ผ่านการอบรมคณะทำงานบริหารศูนย์ฯ</span></label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <input aria-label="รุ่นที่อบรม" placeholder="รุ่นที่อบรม" value={form.training_batch || ''} onChange={(e) => setForm((p) => ({ ...p, training_batch: e.target.value }))} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
          <input aria-label="เลขวุฒิบัตร" placeholder="เลขที่วุฒิบัตร" value={form.certificate_no || ''} onChange={(e) => setForm((p) => ({ ...p, certificate_no: e.target.value }))} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
          <input aria-label="เลขคำสั่งแต่งตั้ง" placeholder="เลขคำสั่งแต่งตั้ง" value={form.order_no || ''} onChange={(e) => setForm((p) => ({ ...p, order_no: e.target.value }))} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
          <input aria-label="เลขคำสั่งต่อวาระ" placeholder="เลขคำสั่งต่อวาระ (ถ้ามี)" value={form.extension_order_no || ''} onChange={(e) => setForm((p) => ({ ...p, extension_order_no: e.target.value }))} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700">ยกเลิก</button>
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            <span>บันทึกคณะทำงาน</span>
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
