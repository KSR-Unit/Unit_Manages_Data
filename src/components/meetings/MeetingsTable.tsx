'use client';

import React from 'react';
import { QrCode, Pencil, Trash2, ExternalLink, Users } from 'lucide-react';
import { formatThaiDate } from '@/utils/formatters';

interface MeetingsTableProps {
  rows: Record<string, any>[];
  showOwner: boolean;
  onQr: (row: Record<string, any>) => void;
  onEdit: (row: Record<string, any>) => void;
  onDelete: (row: Record<string, any>) => void;
}

export function MeetingsTable({
  rows,
  showOwner,
  onQr,
  onEdit,
  onDelete,
}: MeetingsTableProps) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
        <Users className="h-10 w-10 text-slate-400" aria-hidden="true" />
        <p className="mt-2 text-base font-semibold text-slate-700">ยังไม่มีรายการประชุม</p>
      </div>
    );
  }

  return (
    <div tabIndex={0} role="region" aria-label="ตารางการประชุม" className="table-wrapper rounded-2xl sm:border sm:border-slate-200 sm:bg-white sm:shadow-xs">
      <table>
        <thead className="bg-slate-50 text-left text-xs font-bold text-slate-600">
          <tr>
            <th className="border-b border-slate-200 px-4 py-3.5">หัวข้อการประชุม</th>
            {showOwner && <th className="border-b border-slate-200 px-4 py-3.5">ศูนย์ไกล่เกลี่ย</th>}
            <th className="border-b border-slate-200 px-4 py-3.5">วันที่</th>
            <th className="border-b border-slate-200 px-4 py-3.5">สถานที่</th>
            <th className="border-b border-slate-200 px-4 py-3.5">หลักฐาน</th>
            <th className="border-b border-slate-200 px-4 py-3.5 text-right">จัดการ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50/70">
              <th scope="row" className="px-4 py-3.5 text-left font-bold text-slate-900">
                {r.meeting_name}
              </th>
              {showOwner && (
                <td data-label="ศูนย์ไกล่เกลี่ย" className="px-4 py-3.5 text-xs text-slate-600">
                  {r.app_user_profiles?.name || r.unit_code}
                </td>
              )}
              <td data-label="วันที่" className="px-4 py-3.5">{formatThaiDate(r.meeting_date)}</td>
              <td data-label="สถานที่" className="px-4 py-3.5">{r.location || '-'}</td>
              <td data-label="หลักฐาน" className="px-4 py-3.5">
                {r.file_link?.startsWith('http') ? (
                  <a
                    href={r.file_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>เปิดไฟล์</span>
                  </a>
                ) : (
                  <span className="text-slate-400">-</span>
                )}
              </td>
              <td data-label="จัดการ" className="px-4 py-3.5 text-right">
                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onQr(r)}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>QR ลงชื่อ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(r)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(r)}
                    aria-label="ลบรายการ"
                    className="inline-flex items-center rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
