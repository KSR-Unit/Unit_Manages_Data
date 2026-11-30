'use client';

import React from 'react';
import { FileDown } from 'lucide-react';
import { generateDocx } from '@/utils/docxGenerator';
import { formatThaiDate } from '@/utils/formatters';
import { useFeedback } from '@/components/ui/ToastProvider';

export const MEETING_AGENDAS = [
  { key: 'agenda_1', label: 'วาระที่ 1 เรื่องที่ประธานแจ้งให้ที่ประชุมทราบ' },
  { key: 'agenda_2', label: 'วาระที่ 2 เรื่องรับรองรายงานการประชุมครั้งที่แล้ว' },
  { key: 'agenda_3', label: 'วาระที่ 3 เรื่องเสนอเพื่อทราบ' },
  { key: 'agenda_4', label: 'วาระที่ 4 เรื่องเสนอเพื่อพิจารณา' },
  { key: 'agenda_5', label: 'วาระที่ 5 เรื่องอื่นๆ' },
];

interface MeetingAgendasSectionProps {
  form: Record<string, any>;
  onChange: (key: string, val: string) => void;
}

export function MeetingAgendasSection({ form, onChange }: MeetingAgendasSectionProps) {
  const { toast } = useFeedback();

  const handleDownloadMinutes = async () => {
    try {
      await generateDocx(
        '/templates/รายงานการประชุมคณะทำงาน.docx',
        {
          meeting_name: form.meeting_name || '',
          meeting_date: formatThaiDate(form.meeting_date, true),
          location: form.location || '',
          summary: form.summary || '',
          agenda_1: form.agenda_1 || '-',
          agenda_2: form.agenda_2 || '-',
          agenda_3: form.agenda_3 || '-',
          agenda_4: form.agenda_4 || '-',
          agenda_5: form.agenda_5 || '-',
          recorder_name: form.recorder_name || form.reporter_name || '',
          reporter_name: form.reporter_name || '',
          reporter_position: form.reporter_position || 'ประธานคณะทำงาน',
        },
        `รายงานการประชุม_${form.meeting_date || 'ศูนย์ไกล่เกลี่ย'}.docx`
      );
      toast('ดาวน์โหลดไฟล์ Word รายงานการประชุมเรียบร้อยแล้ว');
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'สร้างไฟล์ Word ไม่สำเร็จ', 'error');
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-900">บันทึกรายละเอียด 5 วาระมาตรฐาน</p>
        <button
          type="button"
          onClick={handleDownloadMinutes}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <FileDown className="h-4 w-4" aria-hidden="true" />
          <span>ดาวน์โหลดไฟล์ Word (.docx)</span>
        </button>
      </div>
      {MEETING_AGENDAS.map((ag) => (
        <div key={ag.key} className="space-y-1">
          <label htmlFor={ag.key} className="block text-xs font-bold text-slate-700">
            {ag.label}
          </label>
          <textarea
            id={ag.key}
            rows={2}
            value={form[ag.key] || ''}
            onChange={(e) => onChange(ag.key, e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      ))}
    </div>
  );
}
