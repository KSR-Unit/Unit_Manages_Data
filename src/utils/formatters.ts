export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

/**
 * รูปแบบตัวเลขงบประมาณและการเงินตามกฎเหล็ก AGENTS.md:
 * - ต่ำกว่า 10,000,000 บาท: แสดงจำนวนเต็มพร้อมจุลภาคและหน่วย "บาท" (ห้ามหารพัน)
 * - ตั้งแต่ 10,000,000 บาทขึ้นไป: แสดงทศนิยม 2 ตำแหน่งพร้อมหน่วย "ล้านบาท" หรือ "ลบ."
 */
export function formatCurrency(value: number | string | null | undefined, compactUnit = false): string {
  const num = typeof value === 'number' ? value : parseFloat(String(value ?? '0').replace(/,/g, ''));
  if (!Number.isFinite(num) || num === 0) return '0 บาท';
  const abs = Math.abs(num);
  if (abs >= 10_000_000) {
    const millions = (num / 1_000_000).toLocaleString('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${millions} ${compactUnit ? 'ลบ.' : 'ล้านบาท'}`;
  }
  return `${Math.round(num).toLocaleString('th-TH')} บาท`;
}

export function formatThaiDate(dateStr: string | null | undefined, fullMonth = false): string {
  if (!dateStr) return '-';
  const s = String(dateStr).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    let yr = parseInt(m[1], 10);
    if (yr < 2400) yr += 543;
    const mo = parseInt(m[2], 10) - 1;
    const da = parseInt(m[3], 10);
    const monthName = fullMonth ? THAI_MONTHS[mo] : THAI_SHORT_MONTHS[mo];
    if (monthName) return `${da} ${monthName} ${yr}`;
  }
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return s;
  const yr = dt.getFullYear() < 2400 ? dt.getFullYear() + 543 : dt.getFullYear();
  const monthName = fullMonth ? THAI_MONTHS[dt.getMonth()] : THAI_SHORT_MONTHS[dt.getMonth()];
  return `${dt.getDate()} ${monthName} ${yr}`;
}

export function normalizeProvince(prov: string | null | undefined): string {
  if (!prov) return '';
  return String(prov)
    .trim()
    .replace(/^(จังหวัด|จ\.|จ )/, '')
    .replace(/[\.\s]/g, '')
    .toLowerCase();
}

export function formatCenterFullName(profile: {
  name?: string | null;
  subdistrict?: string | null;
  district?: string | null;
  province?: string | null;
  unit_code?: string | null;
}): string {
  const isBkk = Boolean(profile.province && profile.province.includes('กรุงเทพ'));
  const parts = [
    profile.name || profile.unit_code || '',
    profile.subdistrict ? `${isBkk ? 'แขวง' : 'ต.'}${profile.subdistrict}` : '',
    profile.district ? `${isBkk ? 'เขต' : 'อ.'}${profile.district}` : '',
    profile.province ? `${isBkk ? '' : 'จ.'}${profile.province}` : '',
  ].filter(Boolean);
  return parts.join(' ');
}

export function thaiBahtText(num: number): string {
  if (!num || num <= 0) return 'ศูนย์บาทถ้วน';
  const thaiNums = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const thaiUnits = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];
  const str = Math.round(num * 100).toString();
  const intPart = str.slice(0, -2);
  const decPart = str.slice(-2);
  let res = '';
  if (intPart && intPart !== '0') {
    const len = intPart.length;
    for (let i = 0; i < len; i++) {
      const d = parseInt(intPart[i], 10);
      const place = (len - 1 - i) % 6;
      if (d !== 0) {
        let dTxt = thaiNums[d];
        if (place === 1 && d === 1) dTxt = '';
        else if (place === 1 && d === 2) dTxt = 'ยี่';
        else if (place === 0 && d === 1 && len > 1 && i === len - 1) dTxt = 'เอ็ด';
        res += dTxt + thaiUnits[place];
      }
      if (place === 0 && len - 1 - i >= 6) res += 'ล้าน';
    }
    res += 'บาท';
  }
  if (decPart === '00') {
    res += 'ถ้วน';
  } else {
    const d1 = parseInt(decPart[0], 10);
    const d2 = parseInt(decPart[1], 10);
    if (d1 !== 0) res += (d1 === 1 ? '' : d1 === 2 ? 'ยี่' : thaiNums[d1]) + 'สิบ';
    if (d2 !== 0) res += (d2 === 1 && d1 !== 0 ? 'เอ็ด' : thaiNums[d2]);
    res += 'สตางค์';
  }
  return res;
}

/**
 * คืนค่าวันที่ปัจจุบันตามเวลาไทย (YYYY-MM-DD)
 */
export function getTodayBangkokISO(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
}

/**
 * ตรวจสอบว่าวันที่ (YYYY-MM-DD) เกินวันปัจจุบันตามเวลาไทยหรือไม่
 */
export function isFutureDateBangkok(dateStr?: string | null): boolean {
  if (!dateStr) return false;
  return dateStr.slice(0, 10) > getTodayBangkokISO();
}
