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
  const rows = await fetchAllPages<any>((from, to) =>
    supabase
      .rpc('get_center_tracking_rpc', { p_month: month, p_year_be: yearBE })
      .range(from, to)
  );

  return rows.map((r) => {
    const reportCount = Number(r.report_count) || 0;
    const hasZero = Boolean(r.zero_created_at);
    const status: CenterTrackingItem['status'] =
      reportCount > 0 ? 'green' : hasZero ? 'yellow' : 'red';

    return {
      id: r.id,
      unit_code: r.unit_code,
      name: r.name || r.unit_code,
      province: r.province || '-',
      district: r.district || '-',
      subdistrict: r.subdistrict || '-',
      phone: r.phone || '-',
      status,
      reportCount,
      zeroInfo: hasZero
        ? {
            reporter_name: r.zero_reporter_name || '-',
            reporter_position: r.zero_reporter_position || '-',
            reporter_phone: r.zero_reporter_phone || '-',
            created_at: r.zero_created_at,
          }
        : undefined,
    };
  });
}
