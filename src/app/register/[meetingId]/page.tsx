'use client';

import React, { use, useEffect, useState } from 'react';
import { CheckCircle2, Users, Loader2, Calendar, MapPin } from 'lucide-react';
import { RlpdLoadingIndicator } from '@/components/ui/RlpdLoadingIndicator';
import { supabase } from '@/lib/supabase';
import { formatThaiDate } from '@/utils/formatters';

export default function MeetingCheckInPage({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  const { meetingId } = use(params);
  const [meeting, setMeeting] = useState<{
    meeting_name: string;
    meeting_date: string | null;
    location: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    supabase
      .rpc('get_public_meeting_info', { p_meeting_id: meetingId })
      .maybeSingle()
      .then(({ data }) => {
        setMeeting(
          (data as { meeting_name: string; meeting_date: string | null; location: string | null } | null) || null
        );
        setLoading(false);
      });
  }, [meetingId]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setErrorMsg('');

    const { error } = await supabase.from('mediation_meeting_attendees').insert([
      {
        meeting_id: meetingId,
        attendee_name: name.trim(),
        position: position.trim() || null,
        phone: phone.trim() || null,
      },
    ]);

    setSubmitting(false);
    if (error) {
      setErrorMsg('ไม่สามารถลงชื่อได้ กรุณาลองใหม่อีกครั้ง');
    } else {
      setCheckedIn(true);
    }
  };

  if (loading) {
    return <RlpdLoadingIndicator fullScreen message="กำลังโหลดข้อมูลการประชุม..." />;
  }

  return (
    <main className="flex min-h-dvh flex-col justify-start bg-slate-50 px-4 pt-8 pb-12 sm:justify-center">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
            <Users className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">ลงชื่อเข้าร่วมประชุม</h1>
            <p className="text-xs text-slate-600">ศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน</p>
          </div>
        </div>

        {!meeting ? (
          <p className="rounded-2xl bg-red-50 p-4 text-center text-sm font-medium text-red-700">
            ไม่พบข้อมูลการประชุมนี้ หรือลิงก์ไม่ถูกต้อง
          </p>
        ) : checkedIn ? (
          <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-emerald-900">ลงชื่อสำเร็จแล้ว</h2>
            <p className="text-sm text-emerald-800">ขอบคุณคุณ {name} ที่เข้าร่วมการประชุม</p>
          </div>
        ) : (
          <>
            <div className="mb-5 space-y-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="font-bold text-slate-900">{meeting.meeting_name}</p>
              <p className="flex items-center gap-1.5 text-xs text-slate-600">
                <Calendar className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                <span>วันที่: {formatThaiDate(meeting.meeting_date, true)}</span>
              </p>
              {meeting.location && (
                <p className="flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                  <span>สถานที่: {meeting.location}</span>
                </p>
              )}
            </div>

            {errorMsg && (
              <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {errorMsg}
              </p>
            )}

            <form onSubmit={handleSubmit} method="POST" className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="att-name" className="block text-sm font-semibold text-slate-800">
                  คำนำหน้า ชื่อ-นามสกุล <span className="text-red-600" aria-hidden="true">*</span>
                </label>
                <input
                  id="att-name"
                  name="attendee_name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น นายสมชาย ใจดี"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="att-pos" className="block text-sm font-semibold text-slate-800">
                  ตำแหน่งในศูนย์ / หน่วยงาน
                </label>
                <input
                  id="att-pos"
                  name="position"
                  type="text"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="เช่น คณะทำงานผู้ไกล่เกลี่ย"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="att-phone" className="block text-sm font-semibold text-slate-800">
                  เบอร์โทรศัพท์ติดต่อ
                </label>
                <input
                  id="att-phone"
                  name="phone"
                  type="tel" maxLength={10} pattern="0[0-9]{9}"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="เช่น 0812345678"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
                <span>ยืนยันลงชื่อเข้าร่วมประชุม</span>
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
