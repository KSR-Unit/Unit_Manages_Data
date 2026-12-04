/**
 * ตรวจสอบเลขบัตรประชาชนไทย 13 หลัก ตามสูตร Checksum มาตรฐานกรมการปกครอง
 */
export function isValidThaiCitizenId(raw: string): boolean {
  const id = raw.replace(/\D/g, '');
  if (id.length !== 13) return false;
  if (/^(\d)\1{12}$/.test(id)) return false;

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(id[i]) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return checkDigit === Number(id[12]);
}

/**
 * ปิดบังเลขบัตรประชาชนตามหลัก PDPA สำหรับแสดงผลในหน้ารายการ
 */
export function maskCitizenId(raw?: string | null): string {
  const id = (raw || '').replace(/\D/g, '');
  if (id.length !== 13) return 'ยังไม่ระบุ';
  return `${id[0]}-xxxx-xxxxx-${id.slice(10, 12)}-${id[12]}`;
}
