'use client';

import React, { useEffect, useState } from 'react';
import { QrCode, Users, Copy, RefreshCw, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useFeedback } from '@/components/ui/ToastProvider';

interface MeetingQrModalProps {
  open: boolean;
  onClose: () => void;
  meeting: Record<string, any> | null;
}

export function MeetingQrModal({ open, onClose, meeting }: MeetingQrModalProps) {
  const [attendees, setAttendees] = useState<any[]>([]);
  const { toast } = useFeedback();

  const loadAttendees = async () => {
    if (!meeting?.id) return;
    const { data } = await supabase
      .from('mediation_meeting_attendees')
      .select('*')
      .eq('meeting_id', meeting.id)
      .order('check_in_time', { ascending: true });
    setAttendees(data || []);
  };

  useEffect(() => {
    if (open && meeting?.id) loadAttendees();
  }, [open, meeting?.id]);

  if (!meeting) return null;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://umd-ksr.vercel.app';
  const regUrl = `${origin}/register/${meeting.id}`;
  const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(regUrl)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(regUrl);
      toast('คัดลอกลิงก์ลงทะเบียนแล้ว ส่งเข้ากลุ่ม LINE ได้เลย');
    } catch {
      toast('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกจากกล่องข้อความ', 'info');
    }
  };

  const handleRemoveAttendee = async (attId: string) => {
    await supabase.from('mediation_meeting_attendees').delete().eq('id', attId);
    loadAttendees();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="QR Code ลงชื่อเข้าร่วมประชุม"
      subtitle={meeting.meeting_name}
      closeOnBackdrop
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
            <img src={qrImg} alt="QR Code สำหรับสแกนลงชื่อเข้าประชุม" width={200} height={200} />
          </div>
          <p className="mt-3 text-xs text-slate-600">
            ให้ผู้เข้าร่วมประชุมสแกนด้วยกล้องมือถือ หรือส่งลิงก์ด้านล่างเข้ากลุ่ม LINE
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>คัดลอกลิงก์ลงชื่อส่งทาง LINE</span>
          </button>
        </div>

        <div className="flex flex-col">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4.5 w-4.5 text-blue-600" aria-hidden="true" />
              <span>รายชื่อผู้ลงทะเบียน ({attendees.length} คน)</span>
            </h2>
            <button
              type="button"
              onClick={loadAttendees}
              aria-label="อัปเดตรายชื่อผู้เข้าร่วม"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {attendees.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500">
              <QrCode className="mb-2 h-8 w-8 text-slate-400" aria-hidden="true" />
              <span>ยังไม่มีผู้ลงทะเบียน</span>
            </div>
          ) : (
            <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 bg-white px-3">
              {attendees.map((att, idx) => (
                <li key={att.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {idx + 1}. {att.attendee_name}
                    </p>
                    {att.position && <p className="truncate text-xs text-slate-500">{att.position}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttendee(att.id)}
                    aria-label={`ลบรายชื่อ ${att.attendee_name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
