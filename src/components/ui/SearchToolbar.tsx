'use client';

import React from 'react';
import { Search } from 'lucide-react';

interface SearchToolbarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  totalCount?: number;
  unitLabel?: string;
}

export function SearchToolbar({
  value,
  onChange,
  placeholder = 'พิมพ์คำค้นหา...',
  totalCount,
  unitLabel = 'รายการ',
}: SearchToolbarProps) {
  return (
    <search aria-label="ค้นหารายการ">
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-3.5 left-3.5 h-4.5 w-4.5 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            enterKeyHint="search"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-base text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>
        {totalCount !== undefined && (
          <p className="px-2 text-xs font-semibold text-slate-500">
            ทั้งหมด{' '}
            <strong className="text-sm text-blue-600">
              {totalCount.toLocaleString('th-TH')}
            </strong>{' '}
            {unitLabel}
          </p>
        )}
      </div>
    </search>
  );
}
