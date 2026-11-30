'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import { notFound } from 'next/navigation';
import { Plus, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { ReportModuleConfig } from '@/types/domain';
import { REPORT_MODULES } from '@/config/reportModules';
import { ReportRecordsTable } from '@/components/modules/ReportRecordsTable';
import { ReportRecordModal } from '@/components/modules/ReportRecordModal';
import { SearchToolbar } from '@/components/ui/SearchToolbar';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useFeedback } from '@/components/ui/ToastProvider';

const PAGE_SIZE = 20;

export default function ModuleCrudPage({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = use(params);
  const config = REPORT_MODULES[slug];
  if (!config) notFound();
  return <ModuleCrudContent config={config} />;
}

function ModuleCrudContent({ config }: { config: ReportModuleConfig }) {
  const { profile } = useAuth();
  const { toast, confirm } = useFeedback();

  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<Record<string, any> | null>(null);
  const [caseStatusMap, setCaseStatusMap] = useState<Record<string, string[]>>({});
  const [otherLawOptions, setOtherLawOptions] = useState<string[]>([]);

  useEffect(() => {
    if (config.slug === 'ems-reports') {
      supabase
        .from('dispute_case_statuses')
        .select('case_type, status_name')
        .order('status_name', { ascending: true })
        .then(({ data }) => {
          const map: Record<string, string[]> = {};
          for (const r of data || []) {
            if (!map[r.case_type]) map[r.case_type] = [];
            map[r.case_type].push(r.status_name);
          }
          setCaseStatusMap(map);
        });
    } else if (config.slug === 'other-laws') {
      supabase
        .from('dispute_other_law_options')
        .select('display_label')
        .order('display_label', { ascending: true })
        .then(({ data }) => setOtherLawOptions((data || []).map((d) => d.display_label)));
    }
  }, [config.slug]);

  const fetchRows = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      let query = supabase
        .from(config.table)
        .select('*, app_user_profiles(name, province)', { count: 'exact' })
        .eq('status', 'Active');

      if (profile.role === 'user') query = query.eq('user_id', profile.id);
      const term = searchTerm.trim();
      if (term) {
        const textCols = config.fields
          .filter((f) => ['text', 'textarea', 'datalist'].includes(f.type) && !f.adminOnly)
          .slice(0, 3)
          .map((f) => `${f.name}.ilike.%${term}%`);
        if (textCols.length > 0) query = query.or(textCols.join(','));
      }

      const from = (page - 1) * PAGE_SIZE;
      const { data, count, error } = await query
        .order(config.dateColumn, { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1);

      if (error) throw error;
      setRows((data as Record<string, any>[]) || []);
      setTotalItems(count || 0);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'ดึงข้อมูลไม่สำเร็จ', 'error');
    } finally {
      setLoading(false);
    }
  }, [profile, config, page, searchTerm, toast]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  if (!profile) return null;

  const handleSave = async (formValues: Record<string, any>, isEdit: boolean) => {
    const allowedKeys = new Set(['user_id', 'unit_code', ...config.fields.map((f) => f.name)]);
    const cleanPayload: Record<string, any> = { status: 'Active', updated_at: new Date().toISOString() };
    for (const k of allowedKeys) {
      if (formValues[k] !== undefined) cleanPayload[k] = formValues[k] === '' ? null : formValues[k];
    }
    if (cleanPayload.value_in_dispute !== undefined) {
      cleanPayload.value_in_dispute = Number(cleanPayload.value_in_dispute) || 0;
    }

    if (isEdit && formValues.id) {
      const { error } = await supabase.from(config.table).update(cleanPayload).eq('id', formValues.id);
      if (error) { toast(error.message, 'error'); throw error; }
      toast('บันทึกการแก้ไขเรียบร้อยแล้ว');
    } else {
      cleanPayload.user_id = cleanPayload.user_id || profile.id;
      cleanPayload.unit_code = cleanPayload.unit_code || profile.unit_code;
      const { error } = await supabase.from(config.table).insert([cleanPayload]);
      if (error) { toast(error.message, 'error'); throw error; }
      toast('เพิ่มข้อมูลใหม่เรียบร้อยแล้ว');
    }
    fetchRows();
  };

  const handleDelete = async (row: Record<string, any>) => {
    const ok = await confirm({
      title: 'ยืนยันการลบรายการ',
      message: 'รายการนี้จะถูกนำออกจากหน้าแสดงผล คุณต้องการดำเนินการต่อหรือไม่?',
      confirmLabel: 'ลบรายการ',
      destructive: true,
    });
    if (!ok) return;
    const { error } = await supabase
      .from(config.table)
      .update({ status: 'Deleted', updated_at: new Date().toISOString() })
      .eq('id', row.id);
    if (!error) {
      toast('ลบรายการเรียบร้อยแล้ว');
      fetchRows();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{config.title}</h1>
          <p className="text-sm text-slate-600">{config.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => { setEditingRow(null); setModalOpen(true); }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>เพิ่มข้อมูลใหม่</span>
        </button>
      </div>

      <SearchToolbar value={searchTerm} onChange={(v) => { setSearchTerm(v); setPage(1); }} totalCount={totalItems} />

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" aria-hidden="true" />
        </div>
      ) : (
        <ReportRecordsTable
          caption={config.title}
          columns={config.columns}
          rows={rows}
          role={profile.role}
          onEdit={(r) => { setEditingRow(r); setModalOpen(true); }}
          onDelete={handleDelete}
        />
      )}

      <PaginationBar page={page} totalPages={Math.max(1, Math.ceil(totalItems / PAGE_SIZE))} onChange={setPage} />

      <ReportRecordModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        config={config}
        profile={profile}
        editingRow={editingRow}
        caseStatusMap={caseStatusMap}
        otherLawOptions={otherLawOptions}
        onSave={handleSave}
      />
    </div>
  );
}
