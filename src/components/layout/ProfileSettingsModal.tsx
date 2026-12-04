'use client';

import React, { useState, useEffect } from 'react';
import { UserCheck, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { UserProfile } from '@/types/domain';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useFeedback } from '@/components/ui/ToastProvider';

interface ProfileSettingsModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSaved: () => Promise<void>;
}

export function ProfileSettingsModal({
  open,
  onClose,
  profile,
  onSaved,
}: ProfileSettingsModalProps) {
  const [phone, setPhone] = useState(profile.phone || '');
  const [nationalId, setNationalId] = useState(profile.chairman_national_id || '');
  const [saving, setSaving] = useState(false);
  const { toast } = useFeedback();

  useEffect(() => {
    setPhone(profile.phone || '');
    setNationalId(profile.chairman_national_id || '');
  }, [profile, open]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNid = nationalId.replace(/\D/g, '');
    if (cleanNid && cleanNid.length !== 13) {
      toast('เลขบัตรประชาชนต้องมี 13 หลัก', 'error');
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('app_user_profiles')
      .update({
        phone: phone.trim() || null,
        chairman_national_id: cleanNid || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile.id);

    setSaving(false);
    if (error) {
      toast(`บันทึกไม่สำเร็จ: ${error.message}`, 'error');
    } else {
      await onSaved();
      toast('บันทึกข้อมูลติดต่อของศูนย์เรียบร้อยแล้ว');
      onClose();
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="ตั้งค่าข้อมูลติดต่อของศูนย์"
      subtitle={`รหัสผู้ใช้งาน: ${profile.unit_code}`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
          <p className="font-bold text-slate-900">{profile.name || profile.unit_code}</p>
          <p className="mt-0.5 text-xs text-slate-500">อีเมล: {profile.email}</p>
        </div>

        <div className="space-y-1">
          <label htmlFor="prof-phone" className="block text-sm font-semibold text-slate-800">
            เบอร์โทรศัพท์ติดต่อศูนย์ / ผู้ประสานงาน
          </label>
          <input
            id="prof-phone"
            type="tel" maxLength={10} pattern="0[0-9]{9}"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="เช่น 0812345678"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="prof-nid" className="block text-sm font-semibold text-slate-800">
            เลขบัตรประชาชนประธานศูนย์ (สำหรับกู้รหัสผ่านเมื่อลืม)
          </label>
          <input
            id="prof-nid"
            type="text"
            inputMode="numeric"
            maxLength={17}
            value={nationalId}
            onChange={(e) => setNationalId(e.target.value)}
            placeholder="ตัวเลข 13 หลัก"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserCheck className="h-4 w-4" aria-hidden="true" />}
            <span>บันทึกข้อมูล</span>
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
