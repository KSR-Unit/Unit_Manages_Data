import { createClient } from '@supabase/supabase-js';

const PROD_URL = process.env.PROD_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const PROD_KEY = process.env.PROD_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const TRAIN_URL = process.env.TRAINING_SUPABASE_URL || '';
const TRAIN_KEY = process.env.TRAINING_SUPABASE_SERVICE_ROLE_KEY || '';

if (!TRAIN_URL || !TRAIN_KEY) {
  console.error('กรุณากำหนด TRAINING_SUPABASE_URL และ TRAINING_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

if (
  TRAIN_URL.includes('uvogfersksxhqznqsqhu') ||
  TRAIN_URL.includes('kqwrszghsuqgoqxjieqf')
) {
  console.error('ABORTED: ห้ามรันสคริปต์นี้กับฐานข้อมูลใช้งานจริงเด็ดขาด!');
  process.exit(1);
}

const isReset = process.argv.includes('--reset');
const prodDb = createClient(PROD_URL, PROD_KEY, { auth: { persistSession: false } });
const trainDb = createClient(TRAIN_URL, TRAIN_KEY, { auth: { persistSession: false } });

const UMD_REPORT_TABLES = [
  'mediation_meeting_attendees',
  'mediation_meetings',
  'mediation_activities',
  'mediation_trainings',
  'mediation_zero_reports',
  'mediation_self_assessments',
  'mediation_fund_requests',
  'dispute_ems_reports',
  'dispute_other_laws',
  'pmo_center_budget_items',
  'pmo_center_budgets',
  'pmo_center_plans',
];

async function upsertChunks(table, rows, conflict, size = 200) {
  for (let i = 0; i < rows.length; i += size) {
    const { error } = await trainDb.from(table).upsert(rows.slice(i, i + size), conflict ? { onConflict: conflict } : undefined);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  console.log(`  ✓ ${table}: ${rows.length} รายการ`);
}

async function main() {
  console.log(`เตรียมฐานข้อมูลห้องฝึกอบรม UMD -> ${TRAIN_URL} (reset=${isReset})`);

  if (isReset) {
    for (const tbl of UMD_REPORT_TABLES) {
      await trainDb.from(tbl).delete().not('id', 'is', null);
      console.log(`  - ล้างข้อมูลซ้อมมือใน ${tbl} แล้ว`);
    }
  }

  const [{ data: statuses }, { data: laws }, { data: award }] = await Promise.all([
    prodDb.from('dispute_case_statuses').select('case_type, status_name'),
    prodDb.from('dispute_other_law_options').select('law_name, category_name, display_label'),
    prodDb.from('mediation_award_settings').select('*').eq('id', 1),
  ]);

  if (statuses?.length) await upsertChunks('dispute_case_statuses', statuses, 'case_type,status_name');
  if (laws?.length) await upsertChunks('dispute_other_law_options', laws, 'display_label');
  if (award?.length) await upsertChunks('mediation_award_settings', award, 'id');

  // นำเข้าตัวอย่างคณะทำงาน 300 รายชื่อโดยตัดเลขบัตรประชาชนและเบอร์โทรส่วนตัวออกทั้งหมด (PDPA Safe)
  const { data: sampleComms } = await prodDb.from('mediation_center_committees').select('*').limit(300);
  if (sampleComms?.length) {
    const scrubbed = sampleComms.map((c) => ({
      ...c,
      citizen_id: null,
      phone: '080-000-0000',
      email: null,
    }));
    await upsertChunks('mediation_center_committees', scrubbed, 'legacy_committee_key');
  }

  console.log('เตรียมข้อมูลตั้งต้นห้องฝึกอบรมเสร็จสมบูรณ์!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
