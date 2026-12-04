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

  // 1. คัดลอก mediation_centers ทั้งหมดก่อน (เพื่อรองรับ Foreign Key ของคณะทำงานและผลประเมิน)
  for (let from = 0; ; from += 1000) {
    const { data: centers } = await prodDb.from('mediation_centers').select('*').range(from, from + 999);
    if (!centers?.length) break;
    const safeCenters = centers.map((c) => ({
      ...c,
      ...(c.zip_code ? { zip_code: String(c.zip_code).slice(0, 10) } : {}),
    }));
    await upsertChunks('mediation_centers', safeCenters, 'id');
    if (centers.length < 1000) break;
  }

  // 2. นำเข้าคณะทำงานทั้งหมดโดยตัดเลขบัตรประชาชนและเบอร์โทรส่วนตัวออก (PDPA Safe)
  for (let from = 0; ; from += 1000) {
    const { data: comms } = await prodDb.from('mediation_center_committees').select('*').range(from, from + 999);
    if (!comms?.length) break;
    const scrubbed = comms.map((c) => ({
      ...c,
      citizen_id: null,
      phone: '080-000-0000',
      email: null,
      auth_user_id: null,
    }));
    await upsertChunks('mediation_center_committees', scrubbed, 'legacy_committee_key');
    if (comms.length < 1000) break;
  }

  // 3. คัดลอกผลประเมินศูนย์ (mediation_center_assessments) ทั้งหมด
  for (let from = 0; ; from += 1000) {
    const { data: assess } = await prodDb.from('mediation_center_assessments').select('*').range(from, from + 999);
    if (!assess?.length) break;
    await upsertChunks('mediation_center_assessments', assess, 'legacy_assessment_key');
    if (assess.length < 1000) break;
  }

  console.log('เตรียมข้อมูลตั้งต้นห้องฝึกอบรมเสร็จสมบูรณ์!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
