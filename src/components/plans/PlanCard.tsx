'use client';

import React from 'react';
import { Pencil, Trash2, ExternalLink } from 'lucide-react';
import type { PlanSubActivity } from '@/types/domain';
import { formatCurrency, formatThaiDate } from '@/utils/formatters';

interface PlanCardProps {
  row: Record<string, any>;
  showOwner: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function PlanCard({ row: r, showOwner, onEdit, onDelete }: PlanCardProps) {
  const subActs: PlanSubActivity[] = Array.isArray(r.activities) ? r.activities : [];

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
              ปีงบประมาณ {r.year}
            </span>
            {showOwner && (
              <span className="text-xs font-semibold text-slate-500">
                {r.app_user_profiles?.name || r.unit_code}
              </span>
            )}
          </div>
          <h2 className="text-base font-bold text-slate-900">{r.title}</h2>
          {r.description && <p className="line-clamp-2 text-sm text-slate-600">{r.description}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {r.file_link?.startsWith('http') && (
            <a
              href={r.file_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>เปิดเอกสาร</span>
            </a>
          )}
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <Pencil className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
            <span>แก้ไข</span>
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="ลบแผนงาน"
            className="inline-flex items-center rounded-xl border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {subActs.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
          {subActs.map((act, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-800">{act.name}</p>
                <p className="text-slate-500">
                  {formatThaiDate(act.start_date)} – {formatThaiDate(act.end_date)} •{' '}
                  {formatCurrency(act.budget)}
                </p>
              </div>
              <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-700">
                {act.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
