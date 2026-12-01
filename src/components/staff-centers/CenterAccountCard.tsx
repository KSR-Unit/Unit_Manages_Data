'use client';

import React, { useState } from 'react';
import { KeyRound, Copy, ShieldCheck, ShieldOff, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { LinkedCenterAccount, MasterCenter } from '@/types/staffCenters';
import { useFeedback } from '@/components/ui/ToastProvider';

interface CenterAccountCardProps {
  center: MasterCenter;
  account: LinkedCenterAccount | null;
  onUpdated: () => void;
}

export function CenterAccountCard({ center, account, onUpdated }: CenterAccountCardProps) {
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [newCreds, setNewCreds] = useState<{ unit_code: string; email: string; initialPassword: string } | null>(null);

  const callProvisionApi = async (body: Record<string, any>) => {
    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch('/api/staff-centers/provision-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ดำเนินการไม่สำเร็จ');
      return json;
    } finally {
      setBusy(false);
    }
  };

  const handleProvision = async () => {
    try {
      const res = await callProvisionApi({ centerId: center.id, action: 'provision' });
      if (res.account?.initialPassword) {
        setNewCreds(res.account);
      }
      toast('สร้างบัญชีล็อกอินศูนย์เรียบร้อยแล้ว');
      onUpdated();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'สร้างบัญชีไม่สำเร็จ', 'error');
    }
  };

  const handleToggle = async () => {
    if (!account) return;
    const nextStatus = account.status === 'เปิด' ? 'ปิด' : 'เปิด';
    try {
      await callProvisionApi({ centerId: center.id, action: 'toggle_status', status: nextStatus });
      toast(`ปรับสถานะบัญชีเป็น "${nextStatus}" แล้ว`);
      onUpdated();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'อัปเดตสถานะไม่สำเร็จ', 'error');
    }
  };

  const copyCreds = () => {
    if (!newCreds) return;
    const text = `บัญชีเข้าสู่ระบบศูนย์ไกล่เกลี่ยฯ (${center.name})\nรหัสผู้ใช้: ${newCreds.unit_code}\nอีเมล: ${newCreds.email}\nรหัสผ่านเริ่มต้น: ${newCreds.initialPassword}`;
    navigator.clipboard.writeText(text);
    toast('คัดลอกข้อมูลเข้าสู่ระบบแล้ว');
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-slate-900">บัญชีล็อกอินระบบรายงานผล (`UMD`)</h3>
          <p className="text-xs text-slate-500">ใช้สำหรับให้ศูนย์ไกล่เกลี่ยเข้าสู่ระบบเพื่อรายงานคดีและกิจกรรมประจำเดือน</p>
        </div>

        {!account ? (
          <button type="button" disabled={busy} onClick={handleProvision} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
            <span>ออกบัญชีศูนย์ใหม่ 1 คลิก</span>
          </button>
        ) : (
          <button type="button" disabled={busy} onClick={handleToggle} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${account.status === 'เปิด' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {account.status === 'เปิด' ? <ShieldOff className="h-4 w-4" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            <span>{account.status === 'เปิด' ? 'ระงับสิทธิ์ล็อกอิน (ปิดศูนย์)' : 'เปิดสิทธิ์ล็อกอินอีกครั้ง'}</span>
          </button>
        )}
      </div>

      {account && (
        <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
          <div><span className="text-xs text-slate-500">รหัสเข้าใช้งาน</span><p className="font-bold text-slate-900">{account.unit_code}</p></div>
          <div><span className="text-xs text-slate-500">อีเมลอ้างอิง</span><p className="font-semibold text-slate-800">{account.email}</p></div>
          <div><span className="text-xs text-slate-500">สถานะบัญชี</span><p className={`font-bold ${account.status === 'เปิด' ? 'text-emerald-700' : 'text-rose-700'}`}>{account.status}</p></div>
        </div>
      )}

      {newCreds && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 sm:flex-row sm:items-center">
          <div className="text-xs text-emerald-950">
            <p className="font-bold">สร้างบัญชีสำเร็จ! กรุณาส่งข้อมูลนี้ให้ศูนย์ฯ:</p>
            <p className="mt-1">รหัสผู้ใช้: <strong>{newCreds.unit_code}</strong> • รหัสผ่าน: <strong>{newCreds.initialPassword}</strong></p>
          </div>
          <button type="button" onClick={copyCreds} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white">
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>คัดลอกส่ง LINE</span>
          </button>
        </div>
      )}
    </div>
  );
}
