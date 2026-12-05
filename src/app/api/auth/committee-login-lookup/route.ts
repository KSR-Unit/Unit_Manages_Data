import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * แปลงเบอร์มือถือ 10 หลัก หรือเลขบัตรประชาชน 13 หลัก เป็น Email สำหรับเข้าสู่ระบบของคณะทำงาน
 */
export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ email: null });
    }

    const { identifier } = await req.json();
    const digits = String(identifier || '').replace(/\D/g, '');
    if (digits.length !== 10 && digits.length !== 13) {
      return NextResponse.json({ email: null });
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const col = digits.length === 13 ? 'citizen_id' : 'phone';
    const { data: member } = await admin
      .from('mediation_center_committees')
      .select('auth_user_id')
      .eq(col, digits)
      .not('auth_user_id', 'is', null)
      .limit(1)
      .maybeSingle();

    if (!member?.auth_user_id) {
      return NextResponse.json({ email: null });
    }

    const { data: userRes } = await admin.auth.admin.getUserById(member.auth_user_id);
    return NextResponse.json({ email: userRes?.user?.email || null });
  } catch {
    return NextResponse.json({ email: null });
  }
}
