'use client';

import React from 'react';
import { Lock, CheckCircle2, ExternalLink, FileText } from 'lucide-react';

const DRIVE_FORMS_URL =
  'https://drive.google.com/drive/folders/136VcqODodLvWesd42mG6bYPZCShC_Pde?usp=drive_link';

const LIFECYCLE_GROUPS = [
  {
    phase: 'ระยะที่ 2: ชุดเตรียมจัดงาน & หนังสือเชิญ',
    desc: 'ใช้หลังจากคำขอได้รับอนุมัติ เพื่อเชิญประธาน วิทยากร และเตรียมเอกสารวันจัดงาน',
    items: [
      'หนังสือเชิญประธาน / วิทยากร / กองทุนฯ',
      'คำกล่าวต้อนรับ / คำกล่าวรายงาน / คำกล่าวเปิด',
      'ใบสำคัญรับเงิน (สคพ. / สชง. / ใบเปล่า) & แบบประเมินโครงการ',
    ],
  },
  {
    phase: 'ระยะที่ 3: ชุดรายงานผลหลังจัดโครงการ',
    desc: 'ใช้หลังเสร็จสิ้นการจัดโครงการ เพื่อส่งรายงานผลคืนสำนักงานกองทุนยุติธรรม',
    items: [
      'หนังสือนำส่งรายงานผลโครงการ กทย.',
      'แบบรายงานผลสรุปโครงการ & ตัวอย่างการจัดเรียงเอกสาร',
    ],
  },
] as const;

interface FundLifecyclePanelProps {
  status: string;
  isStaff: boolean;
}

/**
 * แสดงชุดเอกสารระยะเตรียมจัดงานและระยะรายงานผลหลังจัดโครงการตามสถานะคำขอ
 */
export function FundLifecyclePanel({ status, isStaff }: FundLifecyclePanelProps) {
  const isApproved = status === 'อนุมัติ' || isStaff;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isApproved ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          ) : (
            <Lock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          )}
          <h4 className="text-sm font-bold text-slate-900">
            ชุดเอกสารเพิ่มเติม (หนังสือเชิญ / จัดงาน / รายงานผล)
          </h4>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
          }`}
        >
          {isApproved ? 'พร้อมใช้งาน' : 'ปลดล็อกเมื่ออนุมัติ'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {LIFECYCLE_GROUPS.map((group) => (
          <div
            key={group.phase}
            className={`rounded-xl border bg-white p-3.5 ${
              isApproved ? 'border-slate-200' : 'border-slate-200/70 opacity-75'
            }`}
          >
            <p className="text-xs font-bold text-blue-800">{group.phase}</p>
            <p className="mt-0.5 text-xs text-slate-500">{group.desc}</p>
            <ul className="mt-2.5 space-y-1.5">
              {group.items.map((item) => (
                <li key={item} className="flex items-start gap-1.5 text-xs text-slate-700">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a
              href={DRIVE_FORMS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>เปิดคลังแบบฟอร์มชุดนี้</span>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
