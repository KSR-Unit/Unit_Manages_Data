import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

function normProvince(p: string | null | undefined) {
  return (p || '').trim().replace(/^(จังหวัด|จ\.|จ )/, '').replace(/[.\s]/g, '').toLowerCase();
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    const admin = getSupabaseAdmin();
    const { data: userData, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !userData?.user) {
      return NextResponse.json({ error: 'เซสชันหมดอายุ' }, { status: 401 });
    }

    const { data: caller } = await admin
      .from('app_user_profiles')
      .select('role, province, central_group, can_manage_registry')
      .eq('id', userData.user.id)
      .single();

    const allowed =
      caller &&
      (caller.can_manage_registry === true ||
        (caller.role === 'admin' && !caller.central_group) ||
        String(caller.central_group || '').includes('กลุ่มงานสนับสนุนศูนย์'));

    if (!allowed) {
      return NextResponse.json({ error: 'เฉพาะกลุ่มงานสนับสนุนศูนย์ฯ และผู้ดูแลระบบเท่านั้นที่มีสิทธิ์จัดการทะเบียนศูนย์' }, { status: 403 });
    }

    const body = (await req.json()) as { centerId?: string; action?: 'provision' | 'toggle_status'; status?: 'เปิด' | 'ปิด' };
    if (!body.centerId) {
      return NextResponse.json({ error: 'ไม่พบรหัสศูนย์' }, { status: 400 });
    }

    const { data: center } = await admin
      .from('mediation_centers')
      .select('*')
      .eq('id', body.centerId)
      .single();

    if (!center) {
      return NextResponse.json({ error: 'ไม่พบข้อมูลศูนย์ในทะเบียน' }, { status: 404 });
    }

    if (caller.role === 'subadmin' && normProvince(caller.province) !== normProvince(center.province)) {
      return NextResponse.json({ error: 'สามารถจัดการได้เฉพาะศูนย์ในจังหวัดของตนเองเท่านั้น' }, { status: 403 });
    }

    if (body.action === 'toggle_status' && body.status) {
      const { error: updErr } = await admin
        .from('app_user_profiles')
        .update({ status: body.status, updated_at: new Date().toISOString() })
        .or(`center_code.eq.${center.center_code},legacy_center_key.eq.${center.legacy_rowkey || ''}`);
      if (updErr) throw updErr;
      return NextResponse.json({ ok: true, status: body.status });
    }

    const { data: existing } = await admin
      .from('app_user_profiles')
      .select('id, unit_code, email, status')
      .or(`center_code.eq.${center.center_code},legacy_center_key.eq.${center.legacy_rowkey || ''}`)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ ok: true, alreadyExists: true, account: existing });
    }

    const { data: maxRows } = await admin
      .from('app_user_profiles')
      .select('unit_code')
      .like('unit_code', 'U-%');

    let maxNum = 2774;
    for (const r of maxRows || []) {
      const n = parseInt(String(r.unit_code).replace(/\D/g, ''), 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
    const unitCode = `U-${String(maxNum + 1).padStart(4, '0')}`;
    const isPolice = `${center.center_type_current || ''} ${center.name || ''}`.includes('ตำรวจ');
    const cleanSlug = String(center.center_code || unitCode)
      .replace(/[^a-zA-Z0-9]/g, '')
      .toLowerCase() || unitCode.toLowerCase().replace('-', '');
    const email = `${cleanSlug}_${maxNum + 1}@${isPolice ? 'pol.com' : 'skc.com'}`;
    const initialPassword = `Ksr@${Math.floor(100000 + Math.random() * 900000)}`;

    const { data: createdAuth, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: initialPassword,
      email_confirm: true,
    });
    if (createErr || !createdAuth?.user) {
      throw new Error(createErr?.message || 'สร้างบัญชี Auth ไม่สำเร็จ');
    }

    const { error: profErr } = await admin.from('app_user_profiles').insert([{
      id: createdAuth.user.id,
      unit_code: unitCode,
      email,
      role: 'user',
      status: 'เปิด',
      name: center.center_code,
      province: center.province,
      district: center.district,
      subdistrict: center.subdistrict,
      phone: center.phone,
      center_code: center.center_code,
      legacy_center_key: center.legacy_rowkey,
    }]);

    if (profErr) throw profErr;

    return NextResponse.json({
      ok: true,
      alreadyExists: false,
      account: { id: createdAuth.user.id, unit_code: unitCode, email, status: 'เปิด', initialPassword },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'ดำเนินการไม่สำเร็จ' },
      { status: 500 }
    );
  }
}
