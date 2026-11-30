# ระบบบริหารข้อมูลศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน (UMD)

**กองส่งเสริมการระงับข้อพิพาท กรมคุ้มครองสิทธิและเสรีภาพ กระทรวงยุติธรรม**

ระบบโฉมใหม่ที่ออกแบบด้วยแนวคิด **Mobile-First** สะอาดตา อ่านง่ายสำหรับคณะทำงานศูนย์ไกล่เกลี่ยภาคประชาชน เจ้าหน้าที่ สยจ. จังหวัด และผู้ดูแลระบบส่วนกลาง พร้อมโอนย้ายฐานข้อมูลจริงครบทั้ง 15 ชีทจากระบบ Google Apps Script เดิมเข้าสู่ Supabase

---

## โครงสร้างตารางฐานข้อมูลตามกลุ่มโมดูล (Grouped Schema)
- **กลุ่มสิทธิ์ผู้ใช้งาน (`app_`):** `app_user_profiles` (`2,853` บัญชี)
- **กลุ่มสำนวนคดีและข้อพิพาท (`dispute_`):** `dispute_ems_reports`, `dispute_case_statuses`, `dispute_other_laws`, `dispute_other_law_options`
- **กลุ่มบริหารงานศูนย์ไกล่เกลี่ย (`mediation_`):** `mediation_meetings`, `mediation_meeting_attendees`, `mediation_activities`, `mediation_trainings`, `mediation_zero_reports`, `mediation_award_settings`, `mediation_center_grades`, `mediation_self_assessments`, `mediation_fund_requests`
- **กลุ่มแผนงานและงบประมาณศูนย์ (`pmo_`):** `pmo_center_plans`, `pmo_center_budgets`, `pmo_center_budget_items`

---

## การตั้งค่า Environment Variables บน Vercel (`https://umd-ksr.vercel.app`)
ตรวจสอบให้มีตัวแปรต่อไปนี้ในหน้า **Project Settings -> Environment Variables** บน Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(จำเป็นสำหรับการล็อกอินด้วยรหัสศูนย์ เช่น `U-0003` และการตั้งรหัสผ่านใหม่)*
- `GEMINI_API_KEY` *(สำหรับตัวช่วยกรอกข้อมูล AI และสแกนใบเกียรติบัตร)*

---

## การสวมทับลิงก์ Google Apps Script เดิมแบบไร้รอยต่อ
ไฟล์สำหรับเชื่อมต่อลิงก์ `https://script.google.com/macros/s/AKfycbwLowH5e70v_vACuBQjxe3ya5fAOeQ57lWXvVft6yf1OaEF2PGKOx4ihm1KUGB2gF2b/exec` เตรียมไว้แล้วที่โฟลเดอร์ `gas-seamless-bridge/`
