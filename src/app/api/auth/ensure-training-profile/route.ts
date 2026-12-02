import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { isTrainingEnv } from '@/utils/env';

export async function POST(req: NextRequest) {
  if (!isTrainingEnv()) {
    return NextResponse.json({ error: 'เฉพาะโหมดฝึกอบรมเท่านั้น' }, { status: 403 });
  }

  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return NextResponse.json({ error: 'ไม่พบ Token' }, { status: 401 });

    const trainAdmin = getSupabaseAdmin();
    const { data: userData, error: authErr } = await trainAdmin.auth.getUser(token);
    if (authErr || !userData?.user?.email) {
      return NextResponse.json({ error: 'เซสชันไม่ถูกต้อง' }, { status: 401 });
    }

    const uid = userData.user.id;
    const email = userData.user.email.toLowerCase();

    const { data: existing } = await trainAdmin
      .from('app_user_profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (existing) return NextResponse.json({ ok: true, profile: existing });

    // 1. ลองอ่านข้อมูลต้นทางแบบ Read-Only จากเว็บหลัก (ถ้ามีตั้งค่าไว้)
    const prodUrl = process.env.PROD_SUPABASE_URL;
    const prodKey = process.env.PROD_SUPABASE_SERVICE_ROLE_KEY || process.env.PROD_SUPABASE_ANON_KEY;
    if (prodUrl && prodKey) {
      const prodDb = createClient(prodUrl, prodKey, { auth: { persistSession: false } });
      const { data: p } = await prodDb
        .from('app_user_profiles')
        .select('unit_code, role, name, province, district, subdistrict, phone, center_code, legacy_center_key')
        .ilike('email', email)
        .maybeSingle();

      if (p) {
        const row = { id: uid, email, status: 'เปิด', ...p };
        const { data: inserted, error: insErr } = await trainAdmin.from('app_user_profiles').upsert([row], { onConflict: 'id' }).select().single();
        if (!insErr && inserted) return NextResponse.json({ ok: true, profile: inserted });
      }
    }

    // 2. ลองอ่านจาก app_user_roles ของ all-ksr-training (กรณีเป็นเจ้าหน้าที่ที่มีบัญชีในโปรเจกต์อบรมอยู่แล้ว)
    const { data: ksrRole } = await trainAdmin
      .from('app_user_roles')
      .select('role, full_name, province, department')
      .ilike('email', email)
      .maybeSingle();

    const isSuper = email.includes('admin') || email.includes('rlpd888') || ksrRole?.role === 'admin';
    const isSupportGroup = String(ksrRole?.department || '').includes('กลุ่มงานสนับสนุนศูนย์');
    const role = isSuper || ksrRole?.department ? 'admin' : ksrRole?.province ? 'subadmin' : 'user';
    const unitCode = role === 'admin' ? `ADM-${uid.slice(0, 4).toUpperCase()}` : `TRN-${uid.slice(0, 6).toUpperCase()}`;

    const fallbackRow = {
      id: uid,
      unit_code: unitCode,
      email,
      role,
      status: 'เปิด',
      name: ksrRole?.full_name || (isSuper ? 'ผู้ดูแลระบบห้องฝึกอบรม' : email.split('@')[0]),
      province: ksrRole?.province || 'กรุงเทพมหานคร',
      central_group: ksrRole?.department || null,
      can_manage_registry: isSuper || isSupportGroup,
    };

    const { data: created, error: createErr } = await trainAdmin
      .from('app_user_profiles')
      .upsert([fallbackRow], { onConflict: 'id' })
      .select()
      .single();

    if (createErr) {
      return NextResponse.json({ error: createErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, profile: created });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'สร้างโปรไฟล์อบรมไม่สำเร็จ' },
      { status: 500 }
    );
  }
}
