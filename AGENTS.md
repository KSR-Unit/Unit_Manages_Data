<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Strict Rule: NO MOCK DATA (ห้ามใช้หรือสร้างข้อมูลจำลอง / ม็อกอัพเด็ดขาด)
- ห้ามสร้างหรือใส่ข้อมูลจำลอง (Mock data, Dummy data, Hardcoded fallback data เช่น DEV-01, DEV-02, หรือรายการจำลองอื่นๆ) ในระบบโดยเด็ดขาด
- ทุกข้อมูลต้องเชื่อมโยงและดึงมาจากฐานข้อมูล Supabase (ตารางจริง เช่น `activities_budget`, `project_sub_activities`, `pmo_operational_quotas`, `pmo_advance_contracts`, `mediation_events`, `app_user_roles` และตารางกลุ่มศูนย์ไกล่เกลี่ย) เท่านั้น
- หากยังไม่มีข้อมูลในตาราง ให้แสดงผลเป็นสถานะว่าง (Empty State / "ยังไม่มีรายการกิจกรรม") ห้ามสร้างข้อมูลหลอกขึ้นมาเองโดยเด็ดขาด
- การทดสอบระบบต้องใช้ข้อมูลจริงที่บันทึกผ่าน Supabase หรือ API เท่านั้น

## Rule: รูปแบบการแสดงผลจำนวนตัวเลขงบประมาณและการเงิน (Number Formatting Guidelines)
- **ยอดเงินต่ำกว่า 10,000,000 บาท (< 10 ล้านบาท):** ให้แสดงผลเป็นตัวเลขจำนวนเต็มตามจริงพร้อมจุลภาคคั่นหลักพัน เช่น `300,000 บาท`, `740,000 บาท`, `1,040,000 บาท` ห้ามหารทอนตัวเลข (เช่น ห้ามหาร 1,000 แล้วแสดงเป็น 300 หรือ 740 โดยเด็ดขาด)
- **ยอดเงินตั้งแต่ 10,000,000 บาทขึ้นไป (>= 10 ล้านบาท / เกินหลักสิบล้าน):** ให้ใช้รูปแบบตัวย่อเป็น "ล้านบาท" หรือ "ลบ." พร้อมทศนิยมที่เหมาะสม (เช่น `12.50 ล้านบาท` หรือ `12.50 ลบ.`) เพื่อความกระชับและอ่านง่ายในการแสดงผล
- **ความถูกต้องของหน่วยนับ:** ตรวจสอบหน่วยเงินที่ต่อท้ายเสมอ หากแสดงตัวเลขเต็มต้องใช้ "บาท" หรือ "บ." และหากใช้ตัวย่อต้องระบุ "ล้านบาท" หรือ "ลบ." ให้ตรงกับตัวเลข ห้ามนำตัวเลขที่ถูกหารมาใส่หน่วย "บาท" จนเกิดความเข้าใจผิดเด็ดขาด

## Strict Rule: ห้ามใส่คำแปลภาษาอังกฤษกำกับความหมายซ้ำซ้อน (No Redundant English Translations)
- **ห้ามใส่คำแปลภาษาอังกฤษกำกับความหมายซ้ำซ้อนในวงเล็บต่อท้ายคำภาษาไทย:** เช่น `แผนงาน (Planning)`, `กิจกรรมย่อย 1 (Sub-Activities 1)`, `กิจกรรมย่อย 2 (Sub-Activities 2)`, `แหล่งข้อมูล (Source)`, `ระดับ 4 (Level 4)`, `ค่าน้ำหนัก (Weight)`, `หมวกรวม (Summary Node)` ฯลฯ เพราะเปลืองพื้นที่หน้าจอและไม่มีความจำเป็น
- **อนุญาตและคงไว้ซึ่งคำทับศัพท์ ตัวย่อมาตรฐานสากล และตัวย่อทางราชการที่เข้าใจตรงกัน:** เช่น `ก่อหนี้ผูกพัน (PO)`, `(Admin)`, `PMO`, `HR`, `KPI`, `Excel / CSV`, ไตรมาส (`Q1-Q4`), หรือรหัสทางการ (`กสร.-01/2570`, `NAT-04`, `MOJ-01`) สามารถใช้ได้ตามปกติ

## Strict Rule: กฎการตั้งชื่อตารางและโครงสร้างฐานข้อมูลตามกลุ่มโมดูล (Database Grouped Naming Convention)
- **การสร้างตาราง (Tables), วิว (Views), ฟังก์ชัน และคอลัมน์ใน Supabase ต้องใช้คำนำหน้า (Prefix) จัดเป็นกลุ่มเดียวกันตามโมดูลหลักเสมอ** เพื่อความเป็นระเบียบ ง่ายต่อการจัดการ ค้นหา และเขียนเชื่อมโยงระบบ ห้ามตั้งชื่อกระจัดกระจายโดยไม่มีกลุ่ม:
  1. **กลุ่มผู้ไกล่เกลี่ย (Mediators):** ต้องขึ้นต้นด้วย `mediator_` เสมอ เช่น `mediators`, `mediator_gov_registrations`, `mediator_public_registrations`, `v_mediators_dashboard`
  2. **กลุ่มงานมหกรรมไกล่เกลี่ยและศูนย์ไกล่เกลี่ย (Mediation Events & Centers):** ต้องขึ้นต้นด้วย `mediation_` เสมอ เช่น `mediation_events`, `mediation_event_daily_stats`, `mediation_event_creditor_stats`, `mediation_centers`, `mediation_venue_requests`
  3. **กลุ่มสำนวนคดีและข้อพิพาท (Dispute Cases):** ต้องขึ้นต้นด้วย `dispute_` เสมอ เช่น `dispute_cases`, `dispute_case_categories`, `dispute_province_stats`
  4. **กลุ่มบริหารแผนงานยุทธศาสตร์และงบประมาณ (PMO & Projects):** ต้องขึ้นต้นด้วย `pmo_` (หรือ `project_` สำหรับข้อมูลโครงสร้างโครงการ) เสมอ เช่น `pmo_operational_quotas`, `pmo_advance_contracts`, `pmo_budget_transfers`, `pmo_management_logs`, `project_sub_activities`, `project_strategic_alignments`
  5. **กลุ่มตัวชี้วัด (KPIs):** ต้องขึ้นต้นด้วย `kpi_` เสมอ เช่น `kpi_metrics`, `kpi_evaluations`
  6. **กลุ่มบุคลากรและค่าตอบแทน (HR & Payroll):** ต้องขึ้นต้นด้วย `personnel_` หรือ `hr_` เสมอ เช่น `personnel_payroll`, `hr_staff`
  7. **กลุ่มสิทธิ์และความปลอดภัยของระบบ (App Users & Roles):** ต้องขึ้นต้นด้วย `app_` เสมอ เช่น `app_user_roles`
- **รูปแบบการเขียน:** ต้องใช้ `snake_case` ตัวพิมพ์เล็กทั้งหมด และคั่นคำด้วย `_` ห้ามใช้ camelCase หรือ PascalCase ในชื่อตาราง SQL โดยเด็ดขาด

## Rule: ยุทธศาสตร์การจัดเก็บไฟล์และรูปถ่ายแบบผสมผสาน (Hybrid Storage Strategy)
- **โหมดบีบอัดฝั่งเบราว์เซอร์ (Client-side WebP Compression):**
  - รูปภาพประกอบกิจกรรมหรือหลักฐานทั่วไป ต้องผ่านการปรับขนาด (Resize) ให้ความกว้างไม่เกิน 1,280 px และแปลงเป็น WebP (Quality 0.8) ฝั่ง Client ก่อนส่งเข้า Supabase Storage เสมอ เพื่อประหยัดพื้นที่ Free Tier 1 GB
  - สำหรับไฟล์เอกสาร PDF ทั่วไปที่อัปโหลดตรง ต้องจำกัดขนาดไม่เกิน 5 MB ต่อไฟล์
- **โหมดแนบลิงก์คลาวด์ภายนอก (Cloud Link Mode):**
  - ใช้สำหรับไฟล์ขนาดใหญ่เกิน 5 MB, สื่อวิดีโอ, หรือโฟลเดอร์รูปภาพจำนวนมาก โดยให้วางลิงก์ภายนอก (Google Drive / OneDrive) และบันทึกเฉพาะ URL ลงฐานข้อมูล (ใช้พื้นที่ Supabase 0 KB)
  - หน้า UI ต้องมีคำแนะนำแจ้งเตือนชัดเจนเสมอ ให้ผู้ใช้วางลิงก์ที่ตั้งค่าเป็น "ทุกคนที่มีลิงก์สามารถดูได้" (Public Link) เพื่อป้องกันปัญหาติดสิทธิ์การเข้าถึง (Access Denied) เมื่อผู้บริหารหรือผู้ตรวจเงินแผ่นดินเปิดดู

## Rule: มาตรฐานการเขียนโค้ด (Modular Architecture Guidelines จาก All_KSR)
- **Modular Architecture:** ไฟล์โค้ดทุกไฟล์ต้องสั้นและแยกหน้าที่ชัดเจน ห้ามเกิน **150–200 บรรทัด** (แยก Component, Hook, Service, และ Schema ออกจากกันอย่างเป็นระบบ)
- **Unified Authentication Gate:** รวมจุดเข้าสู่ระบบไว้ที่จุดเดียว และคัดกรองสิทธิ์ตามบทบาทผู้ใช้งานอย่างเข้มงวด

## Rule: กฎการให้คำปรึกษาและวิเคราะห์ปัญหาอย่างตรงไปตรงมา (Frank & Critical Advisory Rule - ห้ามอวยอย่างเดียว)
- เมื่อผู้ใช้ขอคำปรึกษา สอบถามความเห็น หรือเสนอแนวคิด/ฟีเจอร์ใหม่:
  - **ห้าม "อวย" หรือเออออตามอย่างเดียว (No Unconditional Flattery):** ต้องวิเคราะห์อย่างตรงไปตรงมาและเป็นกลาง
  - **ต้องชี้ให้เห็น 3 มิติเสมอ:**
    1. **จุดแข็ง (Pros):** ประโยชน์ที่จะได้รับและจุดที่แนวคิดนี้ทำได้ดี
    2. **จุดอ่อนและความเสี่ยงหน้างานจริง (Cons & Operational Risks):** ปัญหาจากพฤติกรรมผู้ใช้จริงในบริบทราชการ, คอขวดทางเทคนิค, และผลกระทบต่อระบบ
    3. **ข้อเสนอแนะที่รัดกุม (Actionable Solutions):** ทางเลือกหรือการปรับปรุงเงื่อนไขเพื่อให้ฟีเจอร์นั้นทำงานได้จริงโดยไม่เกิดปัญหาตามมา
