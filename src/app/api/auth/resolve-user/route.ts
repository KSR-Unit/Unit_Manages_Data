import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(request: Request) {
  try {
    const { identifier } = (await request.json()) as { identifier?: string };
    const raw = (identifier || '').trim();
    if (!raw) {
      return NextResponse.json({ error: 'กรุณาระบุรหัสศูนย์หรืออีเมล' }, { status: 400 });
    }

    const sbAdmin = getSupabaseAdmin();

    if (raw.includes('@')) {
      const { data } = await sbAdmin
        .from('app_user_profiles')
        .select('email, status')
        .ilike('email', raw)
        .maybeSingle();
      return NextResponse.json({
        email: data?.email || raw.toLowerCase(),
        status: data?.status || 'เปิด',
      });
    }

    const { data, error } = await sbAdmin
      .from('app_user_profiles')
      .select('email, status')
      .or(`unit_code.ilike.${raw},email.ilike.${raw}@%`)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: 'ไม่พบรหัสศูนย์หรือชื่อผู้ใช้งานนี้ในระบบ' }, { status: 404 });
    }

    return NextResponse.json({ email: data.email, status: data.status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการตรวจสอบบัญชี';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
