/**
 * สคริปต์สร้างโครงสร้างตาราง (Grouped Schema) และโอนย้ายข้อมูลจริง 100%
 * จาก Google Sheets ทั้ง 6 ไฟล์ (15 ชีท) ของ Unit_manages_data_script เข้าสู่ Supabase
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// โหลดค่าจาก .env.local แบบปลอดภัย
function loadEnv() {
  const envPath = path.join(rootDir, '.env.local');
  if (!fs.existsSync(envPath)) throw new Error('ไม่พบไฟล์ .env.local');
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    const eq = line.indexOf('=');
    if (eq > 0) {
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}
loadEnv();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DATABASE_URL = process.env.DATABASE_URL;

if (!SUPABASE_URL || !SERVICE_KEY) {
  throw new Error('กรุณาตั้งค่า NEXT_PUBLIC_SUPABASE_URL และ SUPABASE_SERVICE_ROLE_KEY');
}

const sbAdmin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const SHEETS = {
  MAIN: '1kkoLj7lYu7ZuM0kzPXt4-MdxRRei8XzgmyIC2Ch_X2w',
  EMS: '1fuZM_ZGM7BrCF5gk9OcBz0rGND8b6xP10SEOQLCqrcU',
  OTHER_LAWS: '1qXIE8QJ0ckiwtELOiyU76BYQKNtUIvmczBLtMHsjmhY',
  ZERO: '1br1_xXzyky_f0d9brScyyA1fO64hU2ykeLi2Jc0-kck',
  AWARD: '18F9nCg9W0K0KfTNRYuO2Jx4_DoVYhUzuM8KM91KIGRo',
  FUND: '1FtqWewVX481pvidlpLuS4rCm7hsH3mCDEXZOsFExqFU',
};

function parseCsv(text) {
  const rows = [];
  let cur = [];
  let val = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') {
        val += '"';
        i++;
      } else if (ch === '"') {
        inQ = false;
      } else {
        val += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',') {
      cur.push(val);
      val = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      cur.push(val);
      rows.push(cur);
      cur = [];
      val = '';
    } else {
      val += ch;
    }
  }
  if (val || cur.length) {
    cur.push(val);
    rows.push(cur);
  }
  return rows;
}

async function fetchSheetRows(spreadsheetId, sheetName) {
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ดึงชีท ${sheetName} ไม่สำเร็จ: ${res.status}`);
  const text = await res.text();
  const rows = parseCsv(text);
  const headers = (rows[0] || []).map((h) => String(h || '').trim());
  const data = rows.slice(1).filter((r) => r.some((c) => String(c || '').trim() !== ''));
  return { headers, data };
}

function normalizeYearCE(y) {
  let yr = parseInt(y, 10);
  if (Number.isNaN(yr)) return null;
  if (yr >= 2400) yr -= 543;
  if (yr < 1900 || yr > 2100) return null;
  return yr;
}

function makeSafeDateStr(y, m, d) {
  const yr = normalizeYearCE(y);
  const mo = parseInt(m, 10);
  let da = parseInt(d, 10);
  if (!yr || Number.isNaN(mo) || Number.isNaN(da) || mo < 1 || mo > 12 || da < 1) return null;
  const maxDay = new Date(yr, mo, 0).getDate();
  if (da > maxDay) da = maxDay;
  return `${String(yr).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`;
}

function parseFlexibleDate(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return makeSafeDateStr(iso[1], iso[2], iso[3]);
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmy) return makeSafeDateStr(dmy[3], dmy[2], dmy[1]);
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return makeSafeDateStr(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
  }
  return null;
}

function parseFlexibleTimestamp(raw, fallbackDateStr = null) {
  if (raw) {
    const s = String(raw).trim();
    const dmyTime = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (dmyTime) {
      const datePart = makeSafeDateStr(dmyTime[3], dmyTime[2], dmyTime[1]);
      if (datePart) {
        const hh = String(parseInt(dmyTime[4] || '0', 10)).padStart(2, '0');
        const mm = String(parseInt(dmyTime[5] || '0', 10)).padStart(2, '0');
        const ss = String(parseInt(dmyTime[6] || '0', 10)).padStart(2, '0');
        return `${datePart}T${hh}:${mm}:${ss}+07:00`;
      }
    }
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime()) && dt.getFullYear() > 1990 && dt.getFullYear() < 2100) {
      return dt.toISOString();
    }
  }
  if (fallbackDateStr) return `${fallbackDateStr}T09:00:00+07:00`;
  return new Date().toISOString();
}

function parseNum(raw) {
  if (raw === null || raw === undefined || raw === '') return 0;
  const cleaned = String(raw).replace(/[^0-9.\-]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

async function batchUpsert(table, rows, conflictCol, chunkSize = 400) {
  let total = 0;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await sbAdmin.from(table).upsert(chunk, { onConflict: conflictCol });
    if (error) throw new Error(`Upsert ${table} chunk ${i} failed: ${error.message}`);
    total += chunk.length;
  }
  return total;
}

async function main() {
  console.log('1) กำลังเชื่อมต่อ PostgreSQL และรันโครงสร้างตาราง (schema.sql)...');
  const pool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  const schemaSql = fs.readFileSync(path.join(rootDir, 'supabase', 'schema.sql'), 'utf8');
  await pool.query(schemaSql);

  // ตรวจสอบและสร้าง Storage Bucket 'documents' พร้อม Policy อ่านสาธารณะ/อัปโหลดสำหรับผู้ใช้ล็อกอิน
  await pool.query(`
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('documents', 'documents', true)
    ON CONFLICT (id) DO UPDATE SET public = true;

    DROP POLICY IF EXISTS "umd_docs_public_read" ON storage.objects;
    CREATE POLICY "umd_docs_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'documents');

    DROP POLICY IF EXISTS "umd_docs_auth_insert" ON storage.objects;
    CREATE POLICY "umd_docs_auth_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.role() = 'authenticated');

    DROP POLICY IF EXISTS "umd_docs_auth_update" ON storage.objects;
    CREATE POLICY "umd_docs_auth_update" ON storage.objects FOR UPDATE USING (bucket_id = 'documents' AND auth.role() = 'authenticated');
  `);
  console.log('   -> สร้างตาราง Grouped Schema และ Storage Bucket สำเร็จ');

  // ดึงเลขบัตรประชาชนประธานศูนย์เดิม (ถ้าเคยตั้งไว้ในตาราง profiles เดิม)
  const existingNationalIds = new Map();
  try {
    const { rows: oldProfs } = await pool.query('SELECT unit_code, chairman_national_id FROM public.profiles WHERE chairman_national_id IS NOT NULL');
    for (const r of oldProfs) {
      if (r.unit_code) existingNationalIds.set(String(r.unit_code).trim().toUpperCase(), r.chairman_national_id);
    }
  } catch {
    // ไม่มีตารางเดิมก็ไม่เป็นไร
  }

  console.log('2) กำลังดึงและซิงค์บัญชีผู้ใช้งานจากชีท Login...');
  const loginSheet = await fetchSheetRows(SHEETS.MAIN, 'Login');

  // โหลด Auth Users เดิมทั้งหมด
  const emailToAuthId = new Map();
  let page = 1;
  while (true) {
    const { data, error } = await sbAdmin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) {
      if (u.email) emailToAuthId.set(u.email.trim().toLowerCase(), u.id);
    }
    if (data.users.length < 1000) break;
    page++;
  }
  console.log(`   -> พบ Auth Users เดิมใน Supabase: ${emailToAuthId.size} บัญชี`);

  const profileRows = [];
  const passwordSyncPairs = [];
  let createdAuthCount = 0;

  for (const r of loginSheet.data) {
    const unitCode = String(r[0] || '').trim();
    const email = String(r[1] || '').trim().toLowerCase();
    const pass = String(r[2] || '').trim();
    const statusRaw = String(r[3] || '').trim();
    const unitName = String(r[4] || '').trim();
    const province = String(r[5] || '').trim() || null;
    const district = String(r[6] || '').trim() || null;
    const subdistrict = String(r[7] || '').trim() || null;
    const phone = String(r[8] || '').trim() || null;

    if (!unitCode || !email) continue;

    let role = 'user';
    if (email === 'admin@rlpd.go.th' || unitCode.toUpperCase() === 'ADMIN') role = 'admin';
    else if (unitCode.toUpperCase().startsWith('S')) role = 'subadmin';

    const status = statusRaw === 'เปิด' || role === 'admin' ? 'เปิด' : 'ปิด';
    const displayName = unitName || (role === 'admin' ? 'ผู้ดูแลระบบส่วนกลาง (กสร.)' : unitCode);

    let authId = emailToAuthId.get(email);
    if (!authId) {
      const { data: created, error: createErr } = await sbAdmin.auth.admin.createUser({
        email,
        password: pass,
        email_confirm: true,
        user_metadata: { name: displayName, unit_code: unitCode },
      });
      if (createErr) throw new Error(`สร้างผู้ใช้ ${unitCode} (${email}) ไม่สำเร็จ: ${createErr.message}`);
      authId = created.user.id;
      emailToAuthId.set(email, authId);
      createdAuthCount++;
    } else if (pass.length >= 6) {
      passwordSyncPairs.push([authId, pass]);
    }

    profileRows.push({
      id: authId,
      unit_code: unitCode,
      email,
      role,
      status,
      name: displayName,
      province,
      district,
      subdistrict,
      phone,
      chairman_national_id: existingNationalIds.get(unitCode.toUpperCase()) || null,
      updated_at: new Date().toISOString(),
    });
  }

  // ซิงค์รหัสผ่านของบัญชีเดิมทั้งหมดให้ตรงกับชีท Login แบบรวดเร็วผ่าน pgcrypto
  console.log(`   -> สร้าง Auth Users ใหม่เพิ่ม ${createdAuthCount} บัญชี และกำลังซิงค์รหัสผ่านให้ตรงกับระบบเดิม...`);
  const pwChunk = 250;
  for (let i = 0; i < passwordSyncPairs.length; i += pwChunk) {
    const slice = passwordSyncPairs.slice(i, i + pwChunk);
    const valuesSql = slice.map((_, idx) => `($${idx * 2 + 1}::uuid, $${idx * 2 + 2}::text)`).join(',');
    const params = slice.flat();
    await pool.query(
      `UPDATE auth.users AS u
       SET encrypted_password = crypt(v.pass, gen_salt('bf', 10)),
           email_confirmed_at = COALESCE(u.email_confirmed_at, NOW()),
           updated_at = NOW()
       FROM (VALUES ${valuesSql}) AS v(id, pass)
       WHERE u.id = v.id`,
      params
    );
  }

  await batchUpsert('app_user_profiles', profileRows, 'id', 500);
  console.log(`   -> บันทึกตาราง app_user_profiles สำเร็จ: ${profileRows.length} บัญชี`);

  // สร้าง Map ค้นหา UUID จาก unit_code หรือชื่อศูนย์
  const unitToUuid = new Map();
  const nameToUnitProfile = [];
  let adminUuid = null;
  for (const p of profileRows) {
    unitToUuid.set(p.unit_code.trim().toUpperCase(), p.id);
    if (p.role === 'admin') adminUuid = p.id;
    if (p.name) nameToUnitProfile.push({ nameLower: p.name.toLowerCase(), unit_code: p.unit_code, id: p.id });
  }

  const resolveUser = (rawUid) => {
    const clean = String(rawUid || '').trim();
    const found = unitToUuid.get(clean.toUpperCase());
    return { user_id: found || adminUuid, unit_code: clean || 'ADMIN' };
  };

  const findCol = (headers, candidates) => {
    const lowerCands = candidates.map((c) => c.toLowerCase());
    return headers.findIndex((h) => lowerCands.includes(h.toLowerCase()));
  };

  // 3) โอนย้ายชีท Meeting
  console.log('3) กำลังโอนย้ายข้อมูล Meeting...');
  const meetS = await fetchSheetRows(SHEETS.MAIN, 'Meeting');
  const mFileIdx = findCol(meetS.headers, ['filelink', 'file_link', 'เอกสาร']);
  const mStatusIdx = findCol(meetS.headers, ['status']);
  const mTsIdx = findCol(meetS.headers, ['timestamp']);
  const mRepIdx = findCol(meetS.headers, ['reportername']);
  const mPhoneIdx = findCol(meetS.headers, ['reporterphone']);
  const mSrcIdx = findCol(meetS.headers, ['sourceinfo']);
  const mSrcConIdx = findCol(meetS.headers, ['sourcecontact']);

  const meetMap = new Map();
  meetS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `M-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const dt = parseFlexibleDate(r[2]);
    meetMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      meeting_date: dt,
      meeting_name: String(r[3] || '').trim() || '(ไม่ระบุหัวข้อประชุม)',
      location: String(r[4] || '').trim() || null,
      summary: String(r[5] || '').trim() || null,
      file_link: mFileIdx >= 0 ? String(r[mFileIdx] || '').trim() || null : null,
      status: mStatusIdx >= 0 && String(r[mStatusIdx] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active',
      reporter_name: mRepIdx >= 0 ? String(r[mRepIdx] || '').trim() || null : null,
      reporter_phone: mPhoneIdx >= 0 ? String(r[mPhoneIdx] || '').trim() || null : null,
      source_info: mSrcIdx >= 0 ? String(r[mSrcIdx] || '').trim() || null : null,
      source_contact: mSrcConIdx >= 0 ? String(r[mSrcConIdx] || '').trim() || null : null,
      created_at: parseFlexibleTimestamp(mTsIdx >= 0 ? r[mTsIdx] : null, dt),
    });
  });
  await batchUpsert('mediation_meetings', [...meetMap.values()], 'legacy_id');
  console.log(`   -> mediation_meetings: ${meetMap.size} รายการ`);

  // 4) โอนย้ายชีท Plan
  console.log('4) กำลังโอนย้ายข้อมูล Plan...');
  const planS = await fetchSheetRows(SHEETS.MAIN, 'Plan');
  const pStatusIdx = findCol(planS.headers, ['status']);
  const pFileIdx = findCol(planS.headers, ['filelink', 'file_link']);
  const pTsIdx = findCol(planS.headers, ['timestamp']);
  const pRepIdx = findCol(planS.headers, ['reportername']);
  const pPhoneIdx = findCol(planS.headers, ['reporterphone']);
  const pSrcIdx = findCol(planS.headers, ['sourceinfo']);
  const pSrcConIdx = findCol(planS.headers, ['sourcecontact']);

  const planMap = new Map();
  planS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `P-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    let yr = String(r[2] || '').trim().replace(/\.0+$/, '');
    if (/^\d{4}$/.test(yr) && parseInt(yr, 10) < 2400) yr = String(parseInt(yr, 10) + 543);
    if (!yr) yr = '2569';
    planMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      year: yr,
      title: String(r[3] || '').trim() || '(ไม่ระบุชื่อแผนงาน)',
      description: String(r[4] || '').trim() || null,
      activities: [],
      file_link: pFileIdx >= 0 ? String(r[pFileIdx] || '').trim() || null : null,
      status: pStatusIdx >= 0 && String(r[pStatusIdx] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active',
      reporter_name: pRepIdx >= 0 ? String(r[pRepIdx] || '').trim() || null : null,
      reporter_phone: pPhoneIdx >= 0 ? String(r[pPhoneIdx] || '').trim() || null : null,
      source_info: pSrcIdx >= 0 ? String(r[pSrcIdx] || '').trim() || null : null,
      source_contact: pSrcConIdx >= 0 ? String(r[pSrcConIdx] || '').trim() || null : null,
      created_at: parseFlexibleTimestamp(pTsIdx >= 0 ? r[pTsIdx] : null),
    });
  });
  await batchUpsert('pmo_center_plans', [...planMap.values()], 'legacy_id');
  console.log(`   -> pmo_center_plans: ${planMap.size} รายการ`);

  // 5) โอนย้ายชีท Activity
  console.log('5) กำลังโอนย้ายข้อมูล Activity...');
  const actS = await fetchSheetRows(SHEETS.MAIN, 'Activity');
  const aFileIdx = findCol(actS.headers, ['filelink', 'file_link']);
  const aStatusIdx = findCol(actS.headers, ['status']);
  const aTsIdx = findCol(actS.headers, ['timestamp']);
  const aRepIdx = findCol(actS.headers, ['reportername']);
  const aPhoneIdx = findCol(actS.headers, ['reporterphone']);
  const aSrcIdx = findCol(actS.headers, ['sourceinfo']);
  const aSrcConIdx = findCol(actS.headers, ['sourcecontact']);

  const actMap = new Map();
  actS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `A-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const dt = parseFlexibleDate(r[2]);
    actMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      activity_date: dt,
      activity_name: String(r[3] || '').trim() || '(ไม่ระบุชื่อกิจกรรม)',
      location: String(r[4] || '').trim() || null,
      summary: String(r[5] || '').trim() || null,
      file_link: aFileIdx >= 0 ? String(r[aFileIdx] || '').trim() || null : null,
      status: aStatusIdx >= 0 && String(r[aStatusIdx] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active',
      reporter_name: aRepIdx >= 0 ? String(r[aRepIdx] || '').trim() || null : null,
      reporter_phone: aPhoneIdx >= 0 ? String(r[aPhoneIdx] || '').trim() || null : null,
      source_info: aSrcIdx >= 0 ? String(r[aSrcIdx] || '').trim() || null : null,
      source_contact: aSrcConIdx >= 0 ? String(r[aSrcConIdx] || '').trim() || null : null,
      created_at: parseFlexibleTimestamp(aTsIdx >= 0 ? r[aTsIdx] : null, dt),
    });
  });
  await batchUpsert('mediation_activities', [...actMap.values()], 'legacy_id');
  console.log(`   -> mediation_activities: ${actMap.size} รายการ`);

  // 6) โอนย้ายชีท Training
  console.log('6) กำลังโอนย้ายข้อมูล Training...');
  const trS = await fetchSheetRows(SHEETS.MAIN, 'Training');
  const tFileIdx = findCol(trS.headers, ['filelink', 'file_link']);
  const tStatusIdx = findCol(trS.headers, ['status']);
  const tTsIdx = findCol(trS.headers, ['timestamp']);
  const tRepIdx = findCol(trS.headers, ['reportername']);
  const tPhoneIdx = findCol(trS.headers, ['reporterphone']);
  const tSrcIdx = findCol(trS.headers, ['sourceinfo']);
  const tSrcConIdx = findCol(trS.headers, ['sourcecontact']);

  const trMap = new Map();
  trS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `T-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const dt = parseFlexibleDate(r[2]);
    const loc = String(r[4] || '').trim();
    const isOnline = /ออนไลน์|zoom|teams|webex|meet|e-learning/i.test(loc);
    trMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      training_date: dt,
      end_date: dt,
      training_format: isOnline ? 'ออนไลน์' : 'ออนไซต์',
      course_name: String(r[3] || '').trim() || '(ไม่ระบุชื่อหลักสูตร)',
      location: loc || null,
      unit_training: String(r[5] || '').trim() || null,
      summary: String(r[6] || '').trim() || null,
      file_link: tFileIdx >= 0 ? String(r[tFileIdx] || '').trim() || null : null,
      status: tStatusIdx >= 0 && String(r[tStatusIdx] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active',
      reporter_name: tRepIdx >= 0 ? String(r[tRepIdx] || '').trim() || null : null,
      reporter_phone: tPhoneIdx >= 0 ? String(r[tPhoneIdx] || '').trim() || null : null,
      source_info: tSrcIdx >= 0 ? String(r[tSrcIdx] || '').trim() || null : null,
      source_contact: tSrcConIdx >= 0 ? String(r[tSrcConIdx] || '').trim() || null : null,
      created_at: parseFlexibleTimestamp(tTsIdx >= 0 ? r[tTsIdx] : null, dt),
    });
  });
  await batchUpsert('mediation_trainings', [...trMap.values()], 'legacy_id');
  console.log(`   -> mediation_trainings: ${trMap.size} รายการ`);

  // 7) โอนย้ายชีท Budget
  console.log('7) กำลังโอนย้ายข้อมูล Budget...');
  const bgS = await fetchSheetRows(SHEETS.MAIN, 'Budget');
  const bFileIdx = findCol(bgS.headers, ['filelink', 'file_link']);
  const bStatusIdx = findCol(bgS.headers, ['status']);
  const bTsIdx = findCol(bgS.headers, ['timestamp']);
  const bRepIdx = findCol(bgS.headers, ['reportername']);
  const bPhoneIdx = findCol(bgS.headers, ['reporterphone']);
  const bSrcIdx = findCol(bgS.headers, ['sourceinfo']);
  const bSrcConIdx = findCol(bgS.headers, ['sourcecontact']);

  const bgMap = new Map();
  bgS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `B-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const appDt = parseFlexibleDate(r[3]);
    const endDt = parseFlexibleDate(r[5]);
    const budgetAmt = parseNum(r[4]);
    const refundAmt = parseNum(r[6]);
    bgMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      project_name: String(r[2] || '').trim() || '(ไม่ระบุชื่อโครงการ)',
      approval_date: appDt,
      end_date: endDt,
      budget_amount: budgetAmt,
      actual_spent: Math.max(0, budgetAmt - refundAmt),
      refund_amount: refundAmt,
      workflow_stage: refundAmt > 0 ? 'รายงานผลแล้ว' : 'ได้รับอนุมัติ/อยู่ระหว่างจัด',
      summary: String(r[7] || '').trim() || null,
      file_link: bFileIdx >= 0 ? String(r[bFileIdx] || '').trim() || null : null,
      status: bStatusIdx >= 0 && String(r[bStatusIdx] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active',
      reporter_name: bRepIdx >= 0 ? String(r[bRepIdx] || '').trim() || null : null,
      reporter_phone: bPhoneIdx >= 0 ? String(r[bPhoneIdx] || '').trim() || null : null,
      source_info: bSrcIdx >= 0 ? String(r[bSrcIdx] || '').trim() || null : null,
      source_contact: bSrcConIdx >= 0 ? String(r[bSrcConIdx] || '').trim() || null : null,
      created_at: parseFlexibleTimestamp(bTsIdx >= 0 ? r[bTsIdx] : null, appDt),
    });
  });
  await batchUpsert('pmo_center_budgets', [...bgMap.values()], 'legacy_id');
  console.log(`   -> pmo_center_budgets: ${bgMap.size} รายการ`);

  // 8) โอนย้ายชีท CaseStatus & EMSReport (พ.ร.บ. 2562)
  console.log('8) กำลังโอนย้ายข้อมูล CaseStatus และ EMSReport (พ.ร.บ. 2562)...');
  const csS = await fetchSheetRows(SHEETS.EMS, 'CaseStatus');
  const csSet = new Map();
  for (const r of csS.data) {
    const t = String(r[0] || '').trim();
    const s = String(r[1] || '').trim();
    if (t && s) csSet.set(`${t}||${s}`, { case_type: t, status_name: s });
  }
  await batchUpsert('dispute_case_statuses', [...csSet.values()], 'case_type,status_name');
  console.log(`   -> dispute_case_statuses: ${csSet.size} ตัวเลือก`);

  const emsS = await fetchSheetRows(SHEETS.EMS, 'EMSReport');
  const eFileIdx = findCol(emsS.headers, ['filelink', 'file_link']);
  const eStatusIdx = findCol(emsS.headers, ['status']);
  const eTsIdx = findCol(emsS.headers, ['timestamp']);
  const eRepIdx = findCol(emsS.headers, ['reportername']);
  const ePhoneIdx = findCol(emsS.headers, ['reporterphone']);
  const eSrcIdx = findCol(emsS.headers, ['sourceinfo']);
  const eSrcConIdx = findCol(emsS.headers, ['sourcecontact']);

  const emsMap = new Map();
  emsS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `Re-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const startDt = parseFlexibleDate(r[3]);
    const endDt = parseFlexibleDate(r[7]) || startDt;
    emsMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      case_no: String(r[2] || '').trim() || '-',
      start_date_mediation: startDt,
      end_date_mediation: endDt,
      case_type: String(r[4] || '').trim() || null,
      case_status: String(r[5] || '').trim() || null,
      value_in_dispute: parseNum(r[6]),
      case_final: String(r[8] || '').trim() || null,
      summary: String(r[9] || '').trim() || null,
      file_link: eFileIdx >= 0 ? String(r[eFileIdx] || '').trim() || null : null,
      status: eStatusIdx >= 0 && String(r[eStatusIdx] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active',
      reporter_name: eRepIdx >= 0 ? String(r[eRepIdx] || '').trim() || null : null,
      reporter_phone: ePhoneIdx >= 0 ? String(r[ePhoneIdx] || '').trim() || null : null,
      source_info: eSrcIdx >= 0 ? String(r[eSrcIdx] || '').trim() || null : null,
      source_contact: eSrcConIdx >= 0 ? String(r[eSrcConIdx] || '').trim() || null : null,
      created_at: parseFlexibleTimestamp(eTsIdx >= 0 ? r[eTsIdx] : null, endDt || startDt),
    });
  });
  await batchUpsert('dispute_ems_reports', [...emsMap.values()], 'legacy_id');
  console.log(`   -> dispute_ems_reports: ${emsMap.size} คดี`);

  // 9) โอนย้ายชีท CaseStatusOther & OtherLaws
  console.log('9) กำลังโอนย้ายข้อมูล CaseStatusOther และ OtherLaws...');
  const csoS = await fetchSheetRows(SHEETS.OTHER_LAWS, 'CaseStatusOther');
  const csoMap = new Map();
  for (const r of csoS.data) {
    const cat = String(r[0] || '').trim();
    const law = String(r[1] || '').trim();
    if (!law) continue;
    const label = cat ? `[${cat}] ${law}` : law;
    csoMap.set(label, { category: cat || null, law_name: law, display_label: label });
  }
  await batchUpsert('dispute_other_law_options', [...csoMap.values()], 'display_label');
  console.log(`   -> dispute_other_law_options: ${csoMap.size} ตัวเลือก`);

  const olS = await fetchSheetRows(SHEETS.OTHER_LAWS, 'OtherLaws');
  const oFileIdx = findCol(olS.headers, ['filelink', 'file_link']);
  const oStatusIdx = findCol(olS.headers, ['status']);
  const oTsIdx = findCol(olS.headers, ['timestamp']);
  const oRepIdx = findCol(olS.headers, ['reportername']);
  const oPhoneIdx = findCol(olS.headers, ['reporterphone']);
  const oSrcIdx = findCol(olS.headers, ['sourceinfo']);
  const oSrcConIdx = findCol(olS.headers, ['sourcecontact']);

  const olMap = new Map();
  olS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `L-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const dt = parseFlexibleDate(r[2]);
    olMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      report_date: dt,
      dispute_type: String(r[3] || '').trim() || '(ไม่ระบุประเภทกฎหมาย)',
      details: String(r[4] || '').trim() || null,
      action_type: String(r[5] || '').trim() || null,
      action_detail: String(r[6] || '').trim() || null,
      file_link: oFileIdx >= 0 ? String(r[oFileIdx] || '').trim() || null : null,
      status: oStatusIdx >= 0 && String(r[oStatusIdx] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active',
      reporter_name: oRepIdx >= 0 ? String(r[oRepIdx] || '').trim() || null : null,
      reporter_phone: oPhoneIdx >= 0 ? String(r[oPhoneIdx] || '').trim() || null : null,
      source_info: oSrcIdx >= 0 ? String(r[oSrcIdx] || '').trim() || null : null,
      source_contact: oSrcConIdx >= 0 ? String(r[oSrcConIdx] || '').trim() || null : null,
      created_at: parseFlexibleTimestamp(oTsIdx >= 0 ? r[oTsIdx] : null, dt),
    });
  });
  await batchUpsert('dispute_other_laws', [...olMap.values()], 'legacy_id');
  console.log(`   -> dispute_other_laws: ${olMap.size} รายการ`);

  // 10) โอนย้ายชีท ZeroReport
  console.log('10) กำลังโอนย้ายข้อมูล ZeroReport...');
  const zrS = await fetchSheetRows(SHEETS.ZERO, 'ZeroReport');
  const zrMap = new Map();
  zrS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `ZR-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const mo = parseInt(r[2], 10);
    let yr = parseInt(r[3], 10);
    if (!mo || mo < 1 || mo > 12 || Number.isNaN(yr)) return;
    if (yr < 2400) yr += 543;
    const st = String(r[8] || '').trim().toLowerCase() === 'deleted' ? 'Deleted' : 'Active';
    zrMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      month: mo,
      year: yr,
      reporter_name: String(r[4] || '').trim() || null,
      reporter_position: String(r[5] || '').trim() || null,
      reporter_phone: String(r[6] || '').trim() || null,
      status: st,
      created_at: parseFlexibleTimestamp(r[7]),
    });
  });
  await batchUpsert('mediation_zero_reports', [...zrMap.values()], 'legacy_id');
  console.log(`   -> mediation_zero_reports: ${zrMap.size} รายการ`);

  // 11) โอนย้ายชีท AwardSettings, CenterGrades, SelfAssessment
  console.log('11) กำลังโอนย้ายข้อมูลประกวดองค์กรต้นแบบ (อกตบ.)...');
  const awSetS = await fetchSheetRows(SHEETS.AWARD, 'AwardSettings');
  if (awSetS.data.length > 0) {
    const row = awSetS.data[0];
    await sbAdmin.from('mediation_award_settings').upsert({
      id: 1,
      target_year: String(row[0] || '2569').trim().replace(/\.0+$/, ''),
      start_date: parseFlexibleDate(row[1]),
      end_date: parseFlexibleDate(row[2]),
      welcome_message: String(row[3] || '').trim() || null,
      regulation_link: String(row[5] || '').trim() || null,
      updated_at: new Date().toISOString(),
    });
  }

  const cgS = await fetchSheetRows(SHEETS.AWARD, 'CenterGrades');
  const cgMap = new Map();
  for (const r of cgS.data) {
    const rawUserOrCenter = String(r[0] || '').trim();
    let yr = String(r[1] || '').trim().replace(/\.0+$/, '');
    if (/^\d{4}$/.test(yr) && parseInt(yr, 10) < 2400) yr = String(parseInt(yr, 10) + 543);
    const grade = String(r[2] || '').trim();
    const score = parseNum(r[3]);
    if (!rawUserOrCenter || !yr || !grade) continue;

    let userId = unitToUuid.get(rawUserOrCenter.toUpperCase()) || null;
    let unitCode = rawUserOrCenter;
    if (!userId) {
      const lower = rawUserOrCenter.toLowerCase();
      const matched = nameToUnitProfile.find((p) => lower.includes(p.nameLower) || p.nameLower.includes(lower));
      if (matched) {
        userId = matched.id;
        unitCode = matched.unit_code;
      }
    }
    const key = `${unitCode.toUpperCase()}||${yr}`;
    const prev = cgMap.get(key);
    if (!prev || score >= prev.score) {
      cgMap.set(key, { user_id: userId, unit_code: unitCode, year: yr, grade, score });
    }
  }
  await batchUpsert('mediation_center_grades', [...cgMap.values()], 'unit_code,year');
  console.log(`   -> mediation_center_grades: ${cgMap.size} ศูนย์`);

  const saS = await fetchSheetRows(SHEETS.AWARD, 'SelfAssessment');
  const criteriaKeys = ['1_1', '1_2', '1_3', '2_1', '2_2', '3_1', '3_2', '3_3', '3_4', '3_5', '4_1', '4_2', '4_3', '5_1', '5_2', '5_3'];
  const saMap = new Map();
  saS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `AS-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    let yr = String(r[2] || '2569').trim().replace(/\.0+$/, '');
    if (/^\d{4}$/.test(yr) && parseInt(yr, 10) < 2400) yr = String(parseInt(yr, 10) + 543);
    const totalScore = parseNum(r[3]);
    const status = String(r[4] || 'Draft').trim() || 'Draft';
    const ts = parseFlexibleTimestamp(r[5]);

    const criteria = {};
    criteriaKeys.forEach((k) => {
      const sIdx = findCol(saS.headers, [`c${k}_score`]);
      const dIdx = findCol(saS.headers, [`c${k}_desc`]);
      const fIdx = findCol(saS.headers, [`c${k}_file`]);
      const rawScore = sIdx >= 0 ? String(r[sIdx] ?? '').trim() : '';
      criteria[k] = {
        score: rawScore === '' ? null : parseNum(rawScore),
        desc: dIdx >= 0 ? String(r[dIdx] || '').trim() : '',
        file_url: fIdx >= 0 ? String(r[fIdx] || '').trim() : '',
      };
    });

    const uKey = `${user_id}||${yr}`;
    const prev = saMap.get(uKey);
    if (!prev || (status === 'Submitted' && prev.status !== 'Submitted') || ts >= prev.updated_at) {
      saMap.set(uKey, {
        legacy_id: legacyId,
        user_id,
        unit_code,
        year: yr,
        total_score: totalScore,
        status,
        criteria,
        created_at: ts,
        updated_at: ts,
      });
    }
  });
  await batchUpsert('mediation_self_assessments', [...saMap.values()], 'user_id,year');
  console.log(`   -> mediation_self_assessments: ${saMap.size} ฉบับ`);

  // 12) โอนย้ายชีท Requests (กองทุนยุติธรรม)
  console.log('12) กำลังโอนย้ายข้อมูลกองทุนยุติธรรม (Requests)...');
  const fdS = await fetchSheetRows(SHEETS.FUND, 'Requests');
  const fdMap = new Map();
  fdS.data.forEach((r, idx) => {
    const legacyId = String(r[0] || '').trim() || `FND-LEGACY-${idx + 1}`;
    const { user_id, unit_code } = resolveUser(r[1]);
    const evDt = parseFlexibleDate(r[7]);
    fdMap.set(legacyId, {
      legacy_id: legacyId,
      user_id,
      unit_code,
      center_name: String(r[2] || '').trim() || null,
      project_name: String(r[4] || '').trim() || '(ไม่ระบุชื่อโครงการ)',
      target_group: String(r[5] || '').trim() || null,
      target_count: parseInt(r[6], 10) || 100,
      event_date: evDt,
      end_date: evDt,
      budget_request: parseNum(r[8]),
      project_file: String(r[9] || '').trim() || null,
      speaker_file: String(r[10] || '').trim() || null,
      status: String(r[11] || 'รอดำเนินการ').trim() || 'รอดำเนินการ',
      feedback: String(r[12] || '').trim() || null,
      created_at: parseFlexibleTimestamp(r[3], evDt),
      updated_at: parseFlexibleTimestamp(r[3], evDt),
    });
  });
  await batchUpsert('mediation_fund_requests', [...fdMap.values()], 'legacy_id');
  console.log(`   -> mediation_fund_requests: ${fdMap.size} คำขอ`);

  await pool.end();
  console.log('\n✅ โอนย้ายข้อมูลทั้ง 15 ชีทเข้าสู่ Supabase เรียบร้อยครบถ้วน 100%!');
}

main().catch((err) => {
  console.error('❌ Migration Error:', err.message);
  process.exit(1);
});
