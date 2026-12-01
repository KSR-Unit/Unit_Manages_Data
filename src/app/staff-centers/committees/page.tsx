'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { UserCheck, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { CenterCommittee } from '@/types/staffCenters';
import { fetchCommitteesPage } from '@/services/staffCentersService';
import { SearchToolbar } from '@/components/ui/SearchToolbar';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { RlpdLoadingIndicator } from '@/components/ui/RlpdLoadingIndicator';
import { useFeedback } from '@/components/ui/ToastProvider';

const PAGE_SIZE = 20;

export default function StaffCommitteesPage() {
  const { profile } = useAuth();
  const { toast } = useFeedback();

  const [rows, setRows] = useState<CenterCommittee[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [province, setProvince] = useState('');
  const [trainedOnly, setTrainedOnly] = useState(false);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.role === 'admin') {
      supabase
        .from('app_user_profiles')
        .select('province')
        .eq('role', 'subadmin')
        .not('province', 'is', null)
        .then(({ data }) => {
          setProvinces([...new Set((data || []).map((r) => r.province).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'th')));
        });
    }
  }, [profile?.role]);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCommitteesPage({ page, pageSize: PAGE_SIZE, province, trainedOnly, search: searchTerm });
      setRows(res.rows);
      setTotalItems(res.count);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'โหลดรายชื่อคณะทำงานไม่สำเร็จ', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, province, trainedOnly, searchTerm, toast]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  if (!profile) return null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ทำเนียบคณะทำงานบริหารประจำศูนย์</h1>
        <p className="text-sm text-slate-600">ค้นหาตามชื่อ นามสกุล เลขที่วุฒิบัตร หรืออำเภอ (แสดงผลหน้าละ 20 รายชื่อ)</p>
      </div>

      <SearchToolbar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} placeholder="ค้นหาชื่อ-สกุล เลขวุฒิบัตร อำเภอ..." totalCount={totalItems} unitLabel="รายชื่อ" />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
        {profile.role === 'admin' && (
          <select aria-label="กรองจังหวัด" value={province} onChange={(e) => { setProvince(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
            <option value="">ทุกจังหวัด</option>
            {provinces.map((p) => <option key={p} value={p}>จ.{p}</option>)}
          </select>
        )}
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">
          <input type="checkbox" checked={trainedOnly} onChange={(e) => { setTrainedOnly(e.target.checked); setPage(1); }} className="h-4 w-4 rounded" />
          <span>เฉพาะผู้ผ่านการอบรมแล้ว</span>
        </label>
      </div>

      {loading ? (
        <RlpdLoadingIndicator message="กำลังค้นหารายชื่อคณะทำงาน..." />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          <UserCheck className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="mt-2 font-semibold text-slate-700">ไม่พบรายชื่อคณะทำงาน</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map((cm) => (
            <div key={cm.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="min-w-0 space-y-1">
                <p className="font-bold text-slate-900">{cm.title || ''}{cm.first_name} {cm.last_name}</p>
                <p className="text-xs font-semibold text-blue-700">{cm.committee_role} {cm.term_status === 'expired' ? '(หมดวาระ)' : ''}</p>
                <p className="text-xs text-slate-500">อ.{cm.district || '-'} จ.{cm.province || '-'} • วุฒิบัตร: {cm.certificate_no || '-'}</p>
              </div>
              {cm.center_id && (
                <Link href={`/staff-centers/${cm.center_id}`} className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                  <span>ดูศูนย์</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      <PaginationBar page={page} totalPages={Math.max(1, Math.ceil(totalItems / PAGE_SIZE))} onChange={setPage} />
    </div>
  );
}
