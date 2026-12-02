import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { isTrainingEnv } from '@/utils/env';

export async function POST(req: NextRequest) {
  if (!isTrainingEnv()) {
    return NextResponse.json({ error: 'เปิดใช้เฉพาะโหมดฝึกอบรมเท่านั้น' }, { status: 403 });
  }

  const prodUrl = process.env.PROD_SUPABASE_URL;
  const prodAnonKey = process.env.PROD_SUPABASE_ANON_KEY;
  const prodReadKey = process.env.PROD_SUPABASE_SERVICE_ROLE_KEY || prodAnonKey;

  if (!prodUrl || !prodAnonKey || !prodReadKey) {
    return NextResponse.json({ error: 'ยังไม่ได้ตั้งค่าการเชื่อมฐานข้อมูลต้นทางแบบอ่านอย่างเดียว' }, { status: 503 });
  }

  try {
    const { identifier, password } = (await req.json()) as { identifier?: string; password?: string };
    if (!identifier || !password) {
      return NextResponse.json({ error: 'กรุณาระบุรหัสผู้ใช้งานและรหัสผ่าน' }, { status: 400 });
    }

    const clean = identifier.trim();
    const prodReader = createClient(prodUrl, prodReadKey, { auth: { persistSession: false } });

    let q = prodReader
      .from('app_user_profiles')
      .select('unit_code, email, role, status, name, province, district, subdistrict, phone, center_code, legacy_center_key');

    if (clean.toUpperCase() === 'ADMIN') q = q.eq('role', 'admin');
    else if (clean.includes('@')) q = q.ilike('email', clean);
    else q = q.ilike('unit_code', clean);

    const { data: prodProfile } = await q.limit(1).maybeSingle();
    if (!prodProfile || prodProfile.status === 'ปิด') {
      return NextResponse.json({ error: 'ไม่พบบัญชีผู้ใช้งานนี้ หรือบัญชีถูกระงับ' }, { status: 404 });
    }

    const prodAuth = createClient(prodUrl, prodAnonKey, { auth: { persistSession: false } });
    const { error: signErr } = await prodAuth.auth.signInWithPassword({
      email: prodProfile.email,
      password,
    });
    if (signErr) {
      return NextResponse.json({ error: 'รหัสผู้ใช้งาน อีเมล หรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 });
    }

    const trainAdmin = getSupabaseAdmin();
    const { data: existingTrain } = await trainAdmin
      .from('app_user_profiles')
      .select('id, email')
      .ilike('email', prodProfile.email)
      .maybeSingle();

    let trainUserId = existingTrain?.id;
    if (!trainUserId) {
      const { data: created, error: createErr } = await trainAdmin.auth.admin.createUser({
        email: prodProfile.email,
        password,
        email_confirm: true,
      });
      if (createErr || !created?.user) {
        return NextResponse.json({ error: createErr?.message || 'ซิงก์บัญชีอบรมไม่สำเร็จ' }, { status: 500 });
      }
      trainUserId = created.user.id;
    } else {
      await trainAdmin.auth.admin.updateUserById(trainUserId, { password });
    }

    await trainAdmin.from('app_user_profiles').upsert([{
      id: trainUserId,
      unit_code: prodProfile.unit_code,
      email: prodProfile.email,
      role: prodProfile.role,
      status: 'เปิด',
      name: prodProfile.name,
      province: prodProfile.province,
      district: prodProfile.district,
      subdistrict: prodProfile.subdistrict,
      phone: prodProfile.phone,
      chairman_national_id: null,
      center_code: prodProfile.center_code,
      legacy_center_key: prodProfile.legacy_center_key,
    }], { onConflict: 'id' });

    return NextResponse.json({ ok: true, email: prodProfile.email });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'ซิงก์เข้าสู่ระบบอบรมไม่สำเร็จ' },
      { status: 500 }
    );
  }
}
