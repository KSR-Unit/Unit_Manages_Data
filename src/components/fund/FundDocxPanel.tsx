'use client';

import React, { useState } from 'react';
import { FileDown, Loader2, Eye, Printer } from 'lucide-react';
import { FUND_DOCX_TEMPLATES } from '@/config/fundDefaults';
import type { FundExpenseRow, FundReferenceRow, FundScheduleRow } from '@/types/domain';
import { generateDocx } from '@/utils/docxGenerator';
import { buildFundPrintDocument } from '@/utils/fundPrintHtml';
import { formatThaiDate, thaiBahtText } from '@/utils/formatters';
import { useFeedback } from '@/components/ui/ToastProvider';
import { ModalDialog } from '@/components/ui/ModalDialog';

interface FundDocxPanelProps {
  form: Record<string, any>;
  schedule: FundScheduleRow[];
  expenses: FundExpenseRow[];
  references: FundReferenceRow[];
  totalCost: number;
}

export function FundDocxPanel({
  form,
  schedule,
  expenses,
  references,
  totalCost,
}: FundDocxPanelProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [previewTpl, setPreviewTpl] = useState<(typeof FUND_DOCX_TEMPLATES)[number] | null>(null);
  const { toast } = useFeedback();

  const handleDownload = async (id: string, filename: string) => {
    setDownloadingId(id);
    try {
      const payload = {
        project_name: form.project_name || '',
        proposer_name: form.proposer_name || form.center_name || '',
        proposer_type: 'ศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน',
        office_address: form.office_address || '',
        coordinator_name: form.coordinator_name || '',
        coordinator_phone: form.coordinator_phone || '',
        coordinator_email: form.coordinator_email || '',
        aim: form.aim || '',
        rationale: form.rationale || '',
        target_group: form.target_group || '',
        target_count: form.target_count || 100,
        location: form.location || '',
        start_date: formatThaiDate(form.event_date, true),
        end_date: formatThaiDate(form.end_date || form.event_date, true),
        committee_meeting_date: formatThaiDate(form.meeting_date, true),
        total_cost: totalCost.toLocaleString('th-TH'),
        total_cost_thai: thaiBahtText(totalCost),
        current_activities: form.current_activities || '',
        past_achievements: form.past_achievements || '',
        current_date: formatThaiDate(new Date().toISOString().split('T')[0], true),
        ref1_name: references[0]?.name || '',
        ref1_position: references[0]?.position || '',
        ref1_office: references[0]?.office || '',
        ref1_contact: references[0]?.contact || '',
        ref2_name: references[1]?.name || '',
        ref2_position: references[1]?.position || '',
        ref2_office: references[1]?.office || '',
        ref2_contact: references[1]?.contact || '',
        schedule_rows: schedule.map((r) => ({
          time: r.time || '',
          topic: r.topic || '',
          lecturer: r.lecturer || '',
        })),
        expense_rows: expenses.map((r) => ({
          item: r.item || '',
          qty: r.qty || 0,
          days: r.multiplier || 1,
          unit_price: (r.price || 0).toLocaleString('th-TH'),
          total: (r.total || 0).toLocaleString('th-TH'),
        })),
      };

      await generateDocx(`/templates/${filename}`, payload, filename);
      toast(`ดาวน์โหลด "${filename}" เรียบร้อยแล้ว`);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'ไม่สามารถสร้างไฟล์เอกสารได้', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePrintPreview = (tpl: (typeof FUND_DOCX_TEMPLATES)[number]) => {
    const win = window.open('', '_blank', 'width=850,height=1000');
    if (!win) {
      toast('กรุณาอนุญาตป๊อปอัป (Pop-up) เพื่อเปิดหน้าพิมพ์เอกสาร', 'error');
      return;
    }
    win.document.write(
      buildFundPrintDocument({
        tplId: tpl.id,
        title: tpl.label,
        desc: tpl.desc,
        form,
        schedule,
        expenses,
        references,
        totalCost,
      })
    );
    win.document.close();
  };

  return (
    <div className="space-y-2.5">
      <p className="text-sm font-bold text-slate-900">
        ดาวน์โหลดชุดเอกสารราชการอัตโนมัติ (.docx)
      </p>
      <p className="text-xs text-slate-600">
        ระบบดึงข้อมูลที่ท่านกรอกไปสร้างไฟล์ Word พร้อมพิมพ์เสนอลงนามได้ทันทีทุกฉบับ
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {FUND_DOCX_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            disabled={downloadingId === tpl.id}
            onClick={() => setPreviewTpl(tpl)}
            className="flex min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">{tpl.label}</p>
              <p className="truncate text-xs text-slate-500">{tpl.desc}</p>
            </div>
            <Eye className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
          </button>
        ))}
      </div>

      <ModalDialog
        open={Boolean(previewTpl)}
        onClose={() => setPreviewTpl(null)}
        title={previewTpl?.label || 'ตัวอย่างเอกสาร'}
        subtitle={previewTpl?.desc}
        maxWidthClass="max-w-lg"
      >
        {previewTpl && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
              <p><strong>หน่วยงานผู้เสนอ:</strong> {form.proposer_name || form.center_name || '-'}</p>
              <p><strong>ชื่อโครงการ:</strong> {form.project_name || '-'}</p>
              <p><strong>วันที่จัด:</strong> {formatThaiDate(form.event_date, true) || '-'}</p>
              <p><strong>สถานที่:</strong> {form.location || '-'}</p>
              <p><strong>งบประมาณรวม:</strong> {totalCost.toLocaleString('th-TH')} บาท ({thaiBahtText(totalCost)})</p>
              {previewTpl.id === 'expenses' && expenses.length > 0 && (
                <div className="mt-2 border-t border-slate-200 pt-2">
                  <p className="font-bold text-slate-900">รายการค่าใช้จ่าย ({expenses.length} รายการ):</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-xs">
                    {expenses.map((ex, i) => (
                      <li key={i}>{ex.item} — {(Number(ex.total) || 0).toLocaleString('th-TH')} บาท</li>
                    ))}
                  </ul>
                </div>
              )}
              {form.signature_data && (
                <div className="mt-2 border-t border-slate-200 pt-2">
                  <p className="text-xs font-bold text-slate-600">ลายมือชื่อผู้ยื่นคำขอ:</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.signature_data} alt="ลายมือชื่อ" className="mt-1 h-14 object-contain" />
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                ปิด
              </button>
              <button
                type="button"
                onClick={() => handlePrintPreview(previewTpl)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>พิมพ์เอกสาร</span>
              </button>
              <button
                type="button"
                disabled={downloadingId === previewTpl.id}
                onClick={() => handleDownload(previewTpl.id, previewTpl.filename)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {downloadingId === previewTpl.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                )}
                <span>ดาวน์โหลด .docx</span>
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
