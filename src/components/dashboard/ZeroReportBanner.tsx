'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { DashboardSummary, UserProfile } from '@/types/domain';
import { THAI_MONTHS, formatThaiDate } from '@/utils/formatters';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useFeedback } from '@/components/ui/ToastProvider';

interface ZeroReportBannerProps {
  profile: UserProfile;
  summary: DashboardSummary;
  onSubmitted: () => void;
}

const POSITIONS = [
  'ประธานคณะทำงาน',
  'รองประธานคณะทำงาน',
  'เลขานุการและคณะทำงาน',
  'เหรัญญิกและคณะทำงาน',
  'คณะทำงาน',
];

export function ZeroReportBanner({ profile, summary, onSubmitted }: ZeroReportBannerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [reporterName, setReporterName] = useState('');
  const [position, setPosition] = useState(POSITIONS[0]);
  const [phone, setPhone] = useState(profile.phone || '');
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useFeedback();

  if (profile.role !== 'user') return null;
  const monthLabel = `${THAI_MONTHS[summary.targetMonth - 1]} ${summary.targetYear}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed) return;
    setSaving(true);
    const { error } = await supabase.from('mediation_zero_reports').insert([
      {
        user_id: profile.id,
        unit_code: profile.unit_code,
        month: summary.targetMonth,
        year: summary.targetYear,
        reporter_name: reporterName.trim(),
        reporter_position: position,
        reporter_phone: phone.trim(),
        status: 'Active',
      },
    ]);
    setSaving(false);
    if (error) {
      toast(`บันทึกไม่สำเร็จ: ${error.message}`, 'error');
    } else {
      toast(`ยืนยันไม่มีผลการดำเนินงานประจำเดือน${monthLabel}เรียบร้อยแล้ว`);
      setModalOpen(false);
      onSubmitted();
    }
  };

  if (summary.myMonthStatus === 'green') {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-900">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
        <div className="text-sm">
          <p className="font-bold">ส่งรายงานประจำเดือน{monthLabel}เรียบร้อยแล้ว</p>
          <p className="text-xs text-emerald-700">ขอบคุณที่ร่วมรายงานข้อมูลการดำเนินงานของศูนย์อย่างต่อเนื่อง</p>
        </div>
      </div>
    );
  }

  if (summary.myMonthStatus === 'yellow') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-amber-900">
        <Info className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="text-sm">
          <p className="font-bold">เดือน{monthLabel}: ยืนยันไม่มีผลการดำเนินงานแล้ว</p>
          {summary.zeroReportInfo && (
            <p className="mt-0.5 text-xs text-amber-800">
              ผู้แจ้ง: {summary.zeroReportInfo.reporter_name} ({summary.zeroReportInfo.reporter_position}) •{' '}
              {formatThaiDate(summary.zeroReportInfo.created_at)}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (summary.isGracePeriod) return null;

  return (
    <>
      <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-red-900">ยังไม่ได้รายงานผลประจำเดือน{monthLabel}</h2>
            <p className="text-xs text-red-800">หากไม่มีคดีหรือกิจกรรม กรุณากดยืนยันเพื่อแจ้งสำนักงานยุติธรรมจังหวัด</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="shrink-0 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-700"
        >
          ยืนยันไม่มีผลการดำเนินงาน
        </button>
      </div>

      <ModalDialog open={modalOpen} onClose={() => setModalOpen(false)} title="ยืนยันไม่มีผลการดำเนินงาน" subtitle={`ประจำเดือน ${monthLabel}`} maxWidthClass="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="zr-name" className="block text-sm font-semibold text-slate-800">ชื่อ-นามสกุล ผู้รายงาน <span className="text-red-600">*</span></label>
            <input id="zr-name" type="text" required value={reporterName} onChange={(e) => setReporterName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
          </div>
          <div className="space-y-1">
            <label htmlFor="zr-pos" className="block text-sm font-semibold text-slate-800">ตำแหน่งในศูนย์ไกล่เกลี่ย <span className="text-red-600">*</span></label>
            <select id="zr-pos" value={position} onChange={(e) => setPosition(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base">
              {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="zr-phone" className="block text-sm font-semibold text-slate-800">เบอร์โทรศัพท์ติดต่อ <span className="text-red-600">*</span></label>
            <input id="zr-phone" type="tel" maxLength={10} pattern="0[0-9]{9}" placeholder="เช่น 0812345678" inputMode="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base" />
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <input type="checkbox" required checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 h-4.5 w-4.5 accent-red-600" />
            <span>ข้าพเจ้ายืนยันว่าศูนย์ไม่มีผลการดำเนินงานในเดือน{monthLabel}จริง</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">ยกเลิก</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white">
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>บันทึกการยืนยัน</span>
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
