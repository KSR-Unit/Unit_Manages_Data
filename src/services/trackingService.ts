import { supabase } from '@/lib/supabase';
import type { CenterTrackingItem } from '@/types/domain';

async function fetchAllPages<T>(
  buildQuery: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: any }>
): Promise<T[]> {
  const all: T[] = [];
  const step = 1000;
  let offset = 0;
  while (true) {
    const { data, error } = await buildQuery(offset, offset + step - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < step) break;
    offset += step;
  }
  return all;
}

export async function fetchCenterTrackingList(
  month: number,
  yearBE: number
): Promise<CenterTrackingItem[]> {
  const yearCE = yearBE - 543;
  const padM = String(month).padStart(2, '0');
  const lastDay = new Date(yearCE, month, 0).getDate();
  const startDate = `${yearCE}-${padM}-01`;
  const endDate = `${yearCE}-${padM}-${String(lastDay).padStart(2, '0')}`;

  // 1. ดึงรายชื่อศูนย์ไกล่เกลี่ยที่เปิดใช้งานทั้งหมดแบบแบ่งหน้าครบทุกศูนย์ (RLS กรองจังหวัดให้อัตโนมัติสำหรับ Sub-Admin)
  const profiles = await fetchAllPages<any>((from, to) =>
    supabase
      .from('app_user_profiles')
      .select('id, unit_code, name, province, district, subdistrict, phone')
      .eq('role', 'user')
      .eq('status', 'เปิด')
      .order('province', { ascending: true })
      .range(from, to)
  );

  if (profiles.length === 0) return [];

  const fetchMonthlyUsers = (table: string, dateCol: string) =>
    fetchAllPages<{ user_id: string }>((from, to) =>
      supabase
        .from(table)
        .select('user_id')
        .eq('status', 'Active')
        .gte(dateCol, startDate)
        .lte(dateCol, endDate)
        .range(from, to)
    );

  const [meetRows, actRows, trainRows, emsRows, lawRows, zeroRows] = await Promise.all([
    fetchMonthlyUsers('mediation_meetings', 'meeting_date'),
    fetchMonthlyUsers('mediation_activities', 'activity_date'),
    fetchMonthlyUsers('mediation_trainings', 'training_date'),
    fetchMonthlyUsers('dispute_ems_reports', 'end_date_mediation'),
    fetchMonthlyUsers('dispute_other_laws', 'report_date'),
    fetchAllPages<any>((from, to) =>
      supabase
        .from('mediation_zero_reports')
        .select('user_id, reporter_name, reporter_position, reporter_phone, created_at')
        .eq('month', month)
        .eq('year', yearBE)
        .eq('status', 'Active')
        .range(from, to)
    ),
  ]);

  const countMap = new Map<string, number>();
  for (const list of [meetRows, actRows, trainRows, emsRows, lawRows]) {
    for (const r of list) {
      countMap.set(r.user_id, (countMap.get(r.user_id) || 0) + 1);
    }
  }

  const zeroMap = new Map<string, any>();
  for (const z of zeroRows) {
    zeroMap.set(z.user_id, z);
  }

  const items: CenterTrackingItem[] = profiles.map((p) => {
    const cnt = countMap.get(p.id) || 0;
    const z = zeroMap.get(p.id) || null;
    const status: 'green' | 'yellow' | 'red' =
      cnt > 0 ? 'green' : z ? 'yellow' : 'red';

    return {
      id: p.id,
      unit_code: p.unit_code,
      name: p.name || p.unit_code,
      province: p.province || '-',
      district: p.district || '-',
      subdistrict: p.subdistrict || '-',
      phone: p.phone || '-',
      status,
      reportCount: cnt,
      zeroInfo: z,
    };
  });

  const order = { red: 1, yellow: 2, green: 3 };
  items.sort(
    (a, b) =>
      order[a.status] - order[b.status] ||
      a.province.localeCompare(b.province, 'th') ||
      a.name.localeCompare(b.name, 'th')
  );

  return items;
}
