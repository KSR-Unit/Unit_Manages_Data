import { supabase } from '@/lib/supabase';
import type { DashboardSummary, RecentActivityItem, UserProfile } from '@/types/domain';
import { formatThaiDate } from '@/utils/formatters';

function buildDateRange(filterMonth: string, filterYearBE: string) {
  if (!filterYearBE && !filterMonth) return null;
  const now = new Date();
  const yrCE = filterYearBE ? parseInt(filterYearBE, 10) - 543 : now.getFullYear();
  if (filterMonth) {
    const m = parseInt(filterMonth, 10);
    const padM = String(m).padStart(2, '0');
    const lastDay = new Date(yrCE, m, 0).getDate();
    return { start: `${yrCE}-${padM}-01`, end: `${yrCE}-${padM}-${String(lastDay).padStart(2, '0')}` };
  }
  return { start: `${yrCE}-01-01`, end: `${yrCE}-12-31` };
}

export async function fetchDashboardSummary(
  profile: UserProfile,
  filterMonth: string,
  filterYearBE: string
): Promise<DashboardSummary> {
  const now = new Date();
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const targetMonth = filterMonth ? parseInt(filterMonth, 10) : prevMonthDate.getMonth() + 1;
  const targetYear = filterYearBE
    ? parseInt(filterYearBE, 10)
    : prevMonthDate.getFullYear() + 543;
  const isGracePeriod = !filterMonth && !filterYearBE && now.getDate() < 3;

  const range = buildDateRange(filterMonth, filterYearBE);

  const queryTable = async (table: string, selectCols: string, dateCol?: string, yearCol?: string) => {
    let q = supabase.from(table).select(selectCols, { count: 'exact' }).eq('status', 'Active');
    if (profile.role === 'user') q = q.eq('user_id', profile.id);
    if (yearCol && filterYearBE) q = q.eq(yearCol, filterYearBE);
    if (dateCol && range) q = q.gte(dateCol, range.start).lte(dateCol, range.end);
    const { data, count } = await q.order('created_at', { ascending: false }).limit(2000);
    return { rows: (data as any[]) || [], count: count || 0 };
  };

  const [meetings, plans, activities, trainings, budgets, emsReports, otherLaws] =
    await Promise.all([
      queryTable('mediation_meetings', 'id, meeting_name, meeting_date, created_at', 'meeting_date'),
      queryTable('pmo_center_plans', 'id, title, year, created_at', undefined, 'year'),
      queryTable('mediation_activities', 'id, activity_name, activity_date, created_at', 'activity_date'),
      queryTable('mediation_trainings', 'id, course_name, training_date, created_at', 'training_date'),
      queryTable('pmo_center_budgets', 'id, project_name, approval_date, budget_amount, created_at', 'approval_date'),
      queryTable('dispute_ems_reports', 'id, case_no, end_date_mediation, start_date_mediation, value_in_dispute, case_final, created_at', 'end_date_mediation'),
      queryTable('dispute_other_laws', 'id, dispute_type, report_date, created_at', 'report_date'),
    ]);

  const totalBudget = budgets.rows.reduce((s, r) => s + (Number(r.budget_amount) || 0), 0);
  let totalDisputeValue = 0;
  const mediationResults = { success: 0, fail: 0, other: 0 };

  for (const r of emsReports.rows) {
    totalDisputeValue += Number(r.value_in_dispute) || 0;
    const cf = String(r.case_final || '').trim();
    if (cf === 'ตกลงกันได้') mediationResults.success++;
    else if (cf === 'ตกลงกันไม่ได้') mediationResults.fail++;
    else mediationResults.other++;
  }

  const recent: RecentActivityItem[] = [];
  const pushRecent = (rows: any[], label: string, titleKey: string, dateKey: string, badgeClass: string, prefix = '') => {
    for (const r of rows.slice(0, 4)) {
      const rawDt = r[dateKey] || r.created_at;
      recent.push({
        id: `${label}-${r.id}`,
        categoryLabel: label,
        title: `${prefix}${r[titleKey] || '-'}`,
        dateDisplay: formatThaiDate(rawDt),
        timestamp: rawDt ? new Date(rawDt).getTime() : 0,
        badgeClass,
      });
    }
  };

  pushRecent(emsReports.rows, 'คดี พ.ร.บ. 2562', 'case_no', 'end_date_mediation', 'bg-blue-50 text-blue-700 border-blue-200', 'คำร้อง ');
  pushRecent(meetings.rows, 'การประชุม', 'meeting_name', 'meeting_date', 'bg-indigo-50 text-indigo-700 border-indigo-200');
  pushRecent(activities.rows, 'กิจกรรม', 'activity_name', 'activity_date', 'bg-amber-50 text-amber-800 border-amber-200');
  pushRecent(trainings.rows, 'การอบรม', 'course_name', 'training_date', 'bg-emerald-50 text-emerald-800 border-emerald-200');
  pushRecent(otherLaws.rows, 'กฎหมายอื่น', 'dispute_type', 'report_date', 'bg-purple-50 text-purple-700 border-purple-200');

  recent.sort((a, b) => b.timestamp - a.timestamp);

  // ตรวจสอบสถานะการรายงานของเดือนเป้าหมายเฉพาะศูนย์ไกล่เกลี่ย (role === 'user')
  let myMonthStatus: 'green' | 'yellow' | 'red' = 'green';
  let zeroReportInfo: DashboardSummary['zeroReportInfo'] = null;

  if (profile.role === 'user') {
    const targetYrCE = targetYear - 543;
    const padM = String(targetMonth).padStart(2, '0');
    const lastDay = new Date(targetYrCE, targetMonth, 0).getDate();
    const mStart = `${targetYrCE}-${padM}-01`;
    const mEnd = `${targetYrCE}-${padM}-${String(lastDay).padStart(2, '0')}`;

    const hasMonthlyWork = async (table: string, dateCol: string) => {
      const { count } = await supabase
        .from(table)
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('status', 'Active')
        .gte(dateCol, mStart)
        .lte(dateCol, mEnd);
      return (count || 0) > 0;
    };

    const checks = await Promise.all([
      hasMonthlyWork('mediation_meetings', 'meeting_date'),
      hasMonthlyWork('mediation_activities', 'activity_date'),
      hasMonthlyWork('mediation_trainings', 'training_date'),
      hasMonthlyWork('dispute_ems_reports', 'end_date_mediation'),
      hasMonthlyWork('dispute_other_laws', 'report_date'),
    ]);

    if (checks.some(Boolean)) {
      myMonthStatus = 'green';
    } else {
      const { data: zr } = await supabase
        .from('mediation_zero_reports')
        .select('reporter_name, reporter_position, reporter_phone, created_at')
        .eq('user_id', profile.id)
        .eq('month', targetMonth)
        .eq('year', targetYear)
        .eq('status', 'Active')
        .maybeSingle();

      if (zr) {
        myMonthStatus = 'yellow';
        zeroReportInfo = zr;
      } else {
        myMonthStatus = 'red';
      }
    }
  }

  return {
    counts: {
      meetings: meetings.count,
      plans: plans.count,
      activities: activities.count,
      trainings: trainings.count,
      budgets: budgets.count,
      emsReports: emsReports.count,
      otherLaws: otherLaws.count,
    },
    totalBudget,
    totalDisputeValue,
    mediationResults,
    recentItems: recent.slice(0, 7),
    targetMonth,
    targetYear,
    isGracePeriod,
    myMonthStatus,
    zeroReportInfo,
  };
}
