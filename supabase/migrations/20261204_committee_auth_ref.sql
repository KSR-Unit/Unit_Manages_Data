-- ขั้นที่ 1: เชื่อมบัญชี Auth เดิมเข้ากับประธานศูนย์ใน mediation_center_committees
-- และเตรียมฟังก์ชันช่วยตรวจสอบ unit_code สำหรับการแบ่งปันข้อมูลรายงานภายในศูนย์เดียวกัน

-- 1. เพิ่มคอลัมน์ auth_user_id ในตารางคณะทำงานศูนย์ฯ
ALTER TABLE public.mediation_center_committees
  ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_mediation_center_committees_auth_user_id
  ON public.mediation_center_committees(auth_user_id);

-- 2. ผูกบัญชีเดิมของศูนย์ (app_user_profiles.role = 'user') เข้ากับแถว "ประธาน" ของศูนย์นั้นๆ
WITH president_rows AS (
  SELECT DISTINCT ON (m.center_code) c.id AS committee_id, p.id AS profile_id
  FROM public.mediation_center_committees c
  JOIN public.mediation_centers m
    ON m.id = c.center_id
  JOIN public.app_user_profiles p
    ON p.unit_code = m.center_code
   AND p.role = 'user'
  WHERE c.auth_user_id IS NULL
    AND c.committee_role ILIKE '%ประธาน%'
  ORDER BY m.center_code, c.id
)
UPDATE public.mediation_center_committees c
SET auth_user_id = pr.profile_id
FROM president_rows pr
WHERE c.id = pr.committee_id;

-- 3. ฟังก์ชันช่วยดึง unit_code ของผู้ใช้ที่ล็อกอินอยู่ (สำหรับใช้ใน RLS)
CREATE OR REPLACE FUNCTION public.current_user_unit_code()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT unit_code FROM public.app_user_profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- 4. อนุญาตให้ผู้ใช้ระดับศูนย์ (role = 'user') อ่านรายชื่อคณะทำงานในศูนย์ (unit_code) ของตนเองได้
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'mediation_center_committees'
      AND policyname = 'Center users can view own unit committees'
  ) THEN
    CREATE POLICY "Center users can view own unit committees"
      ON public.mediation_center_committees
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.mediation_centers m
          WHERE m.id = mediation_center_committees.center_id
            AND m.center_code = public.current_user_unit_code()
        )
      );
  END IF;
END $$;

-- 5. RPC สำหรับดึงรายชื่อคณะทำงานของศูนย์ที่ล็อกอินอยู่ (รองรับทั้ง center_code และ name)
CREATE OR REPLACE FUNCTION public.get_my_center_committees()
RETURNS TABLE (
  id UUID,
  title TEXT,
  first_name TEXT,
  last_name TEXT,
  committee_role TEXT,
  phone TEXT,
  citizen_id TEXT,
  auth_user_id UUID,
  term_status TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unit_code TEXT;
  v_name TEXT;
  v_center_id UUID;
  v_rowkey TEXT;
BEGIN
  SELECT c.center_id INTO v_center_id
  FROM public.mediation_center_committees c
  WHERE c.auth_user_id = auth.uid()
  LIMIT 1;

  IF v_center_id IS NULL THEN
    SELECT p.unit_code, p.name INTO v_unit_code, v_name
    FROM public.app_user_profiles p
    WHERE p.id = auth.uid()
    LIMIT 1;

    IF v_unit_code IS NULL THEN
      SELECT u.raw_user_meta_data->>'unit_code', u.raw_user_meta_data->>'full_name'
      INTO v_unit_code, v_name
      FROM auth.users u
      WHERE u.id = auth.uid()
      LIMIT 1;
    END IF;

    SELECT m.id, m.legacy_rowkey INTO v_center_id, v_rowkey
    FROM public.mediation_centers m
    WHERE m.center_code = v_unit_code
       OR (v_name IS NOT NULL AND (
         m.name = v_name
         OR (m.center_code IS NOT NULL AND v_name LIKE '%' || m.center_code || '%')
       ))
    LIMIT 1;
  END IF;

  IF v_center_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT c.id, c.title, c.first_name, c.last_name, c.committee_role,
         c.phone, c.citizen_id, c.auth_user_id, c.term_status
  FROM public.mediation_center_committees c
  WHERE c.center_id = v_center_id
     OR (v_rowkey IS NOT NULL AND c.legacy_center_key = v_rowkey)
  ORDER BY c.term_status ASC NULLS LAST, c.first_name ASC NULLS LAST;
END;
$$;
