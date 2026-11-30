'use client';

import React from 'react';
import { Scale, HandCoins, Wallet, GraduationCap, Clock } from 'lucide-react';
import type { DashboardSummary } from '@/types/domain';
import { formatCurrency } from '@/utils/formatters';

export function DashboardStatsGrid({ summary }: { summary: DashboardSummary }) {
  const totalCases = summary.counts.emsReports || 0;
  const successRate =
    totalCases > 0 ? Math.round((summary.mediationResults.success / totalCases) * 100) : 0;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">คดีไกล่เกลี่ย พ.ร.บ. 2562</span>
            <Scale className="h-5 w-5 text-blue-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summary.counts.emsReports.toLocaleString('th-TH')}{' '}
            <span className="text-sm font-medium text-slate-500">เรื่อง</span>
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-700">
            สำเร็จ {summary.mediationResults.success.toLocaleString('th-TH')} เรื่อง ({successRate}%)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">ทุนทรัพย์ข้อพิพาทรวม</span>
            <HandCoins className="h-5 w-5 text-rose-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalDisputeValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">คำนวณจากคำร้องที่รายงานจริง</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">งบประมาณโครงการอนุมัติ</span>
            <Wallet className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            รวม {summary.counts.budgets.toLocaleString('th-TH')} โครงการ
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold">ประชุม • กิจกรรม • อบรม</span>
            <GraduationCap className="h-5 w-5 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {(
              summary.counts.meetings +
              summary.counts.activities +
              summary.counts.trainings
            ).toLocaleString('th-TH')}{' '}
            <span className="text-sm font-medium text-slate-500">ครั้ง</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ประชุม {summary.counts.meetings} • กิจกรรม {summary.counts.activities} • อบรม {summary.counts.trainings}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">สรุปผลการไกล่เกลี่ยข้อพิพาท</h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 p-3.5">
              <span className="text-sm font-semibold text-emerald-900">ตกลงกันได้</span>
              <span className="text-lg font-bold text-emerald-700">
                {summary.mediationResults.success.toLocaleString('th-TH')} เรื่อง
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50 p-3.5">
              <span className="text-sm font-semibold text-red-900">ตกลงกันไม่ได้</span>
              <span className="text-lg font-bold text-red-700">
                {summary.mediationResults.fail.toLocaleString('th-TH')} เรื่อง
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-sm font-semibold text-slate-700">ยุติ / จำหน่าย / อื่นๆ</span>
              <span className="text-lg font-bold text-slate-800">
                {summary.mediationResults.other.toLocaleString('th-TH')} เรื่อง
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-purple-100 bg-purple-50 p-3.5">
              <span className="text-sm font-semibold text-purple-900">ให้คำแนะนำกฎหมายอื่น</span>
              <span className="text-lg font-bold text-purple-700">
                {summary.counts.otherLaws.toLocaleString('th-TH')} เรื่อง
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">ความเคลื่อนไหวล่าสุด</h2>
            <Clock className="h-4.5 w-4.5 text-slate-400" aria-hidden="true" />
          </div>
          {summary.recentItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
              ยังไม่มีรายการกิจกรรมในช่วงเวลาที่เลือก
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {summary.recentItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                    <span className={`mt-1 inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${item.badgeClass}`}>
                      {item.categoryLabel}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-slate-500">{item.dateDisplay}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
