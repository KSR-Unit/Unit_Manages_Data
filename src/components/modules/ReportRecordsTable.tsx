'use client';

import React from 'react';
import { Pencil, Trash2, ExternalLink, FileSpreadsheet } from 'lucide-react';
import type { ModuleColumnSchema, UserRole } from '@/types/domain';
import { formatCurrency, formatThaiDate } from '@/utils/formatters';

interface ReportRecordsTableProps {
  caption: string;
  columns: ModuleColumnSchema[];
  rows: Record<string, any>[];
  role: UserRole;
  onEdit: (row: Record<string, any>) => void;
  onDelete: (row: Record<string, any>) => void;
}

function getBadgeStyle(val: string) {
  if (val === 'ตกลงกันได้' || val === 'ให้ข้อแนะนำ' || val === 'ออนไซต์') {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (val === 'ตกลงกันไม่ได้') {
    return 'bg-red-50 text-red-800 border-red-200';
  }
  return 'bg-blue-50 text-blue-800 border-blue-200';
}

export function ReportRecordsTable({
  caption,
  columns,
  rows,
  role,
  onEdit,
  onDelete,
}: ReportRecordsTableProps) {
  const showOwner = role === 'admin' || role === 'subadmin';

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
        <FileSpreadsheet className="h-10 w-10 text-slate-400" aria-hidden="true" />
        <p className="mt-2 text-base font-semibold text-slate-700">ยังไม่มีรายการกิจกรรม</p>
        <p className="mt-0.5 text-xs text-slate-500">กดปุ่ม &ldquo;เพิ่มข้อมูลใหม่&rdquo; ด้านบนเพื่อเริ่มบันทึกรายงาน</p>
      </div>
    );
  }

  const [firstCol, ...restCols] = columns;

  const renderCellContent = (col: ModuleColumnSchema, row: Record<string, any>) => {
    const val = row[col.key];
    if (col.kind === 'date') return formatThaiDate(val);
    if (col.kind === 'currency') return <span className="font-semibold text-emerald-700">{formatCurrency(val)}</span>;
    if (col.kind === 'file') {
      return val && String(val).startsWith('http') ? (
        <a
          href={String(val)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>เปิดไฟล์</span>
        </a>
      ) : (
        <span className="text-slate-400">-</span>
      );
    }
    if (col.kind === 'badge') {
      const text = val || '-';
      return (
        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getBadgeStyle(text)}`}>
          {text}
        </span>
      );
    }
    return val || '-';
  };

  return (
    <div tabIndex={0} role="region" aria-label={caption} className="table-wrapper rounded-2xl sm:border sm:border-slate-200 sm:bg-white sm:shadow-xs">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-slate-50 text-left text-xs font-bold text-slate-600">
          <tr>
            <th className="border-b border-slate-200 px-4 py-3.5">{firstCol.label}</th>
            {showOwner && <th className="border-b border-slate-200 px-4 py-3.5">ศูนย์ไกล่เกลี่ย</th>}
            {restCols.map((col) => (
              <th key={col.key} className="border-b border-slate-200 px-4 py-3.5">
                {col.label}
              </th>
            ))}
            <th className="border-b border-slate-200 px-4 py-3.5 text-right">จัดการ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
          {rows.map((row) => {
            const centerLabel = row.app_user_profiles
              ? `${row.app_user_profiles.name || row.unit_code || ''}${row.app_user_profiles.province ? ` (จ.${row.app_user_profiles.province})` : ''}`
              : row.unit_code || '-';

            return (
              <tr key={row.id} className="hover:bg-slate-50/70">
                <th scope="row" className="px-4 py-3.5 text-left font-bold text-slate-900">
                  {renderCellContent(firstCol, row)}
                </th>
                {showOwner && (
                  <td data-label="ศูนย์ไกล่เกลี่ย" className="px-4 py-3.5 text-xs text-slate-600">
                    {centerLabel}
                  </td>
                )}
                {restCols.map((col) => (
                  <td key={col.key} data-label={col.label} className="px-4 py-3.5">
                    {renderCellContent(col, row)}
                  </td>
                ))}
                <td data-label="จัดการ" className="px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(row)}
                      aria-label="แก้ไขรายการ"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                      <span>แก้ไข</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(row)}
                      aria-label="ลบรายการ"
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>ลบ</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
