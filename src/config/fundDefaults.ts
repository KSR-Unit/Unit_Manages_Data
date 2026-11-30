import type { FundExpenseRow, FundReferenceRow, FundScheduleRow, UserProfile } from '@/types/domain';
import { formatCenterFullName } from '@/utils/formatters';

export const DEFAULT_FUND_SCHEDULE: FundScheduleRow[] = [
  { time: '08.30–09.00 น.', topic: 'ลงทะเบียนและรับเอกสารประกอบการอบรม', lecturer: 'คณะทำงานบริหารประจำ ศกช.' },
  { time: '09.00–09.30 น.', topic: 'พิธีเปิดโครงการเผยแพร่ความรู้ทางกฎหมายแก่ประชาชน', lecturer: 'ผู้บริหารกระทรวงยุติธรรม / จังหวัด' },
  { time: '09.30–10.30 น.', topic: 'บรรยาย พ.ร.บ.การไกล่เกลี่ยข้อพิพาท พ.ศ. 2562', lecturer: 'ผู้แทนกรมคุ้มครองสิทธิและเสรีภาพ' },
  { time: '10.30–11.30 น.', topic: 'บรรยาย พ.ร.บ.กองทุนยุติธรรม พ.ศ. 2558', lecturer: 'ผู้แทนสำนักงานยุติธรรมจังหวัด' },
  { time: '11.30–12.30 น.', topic: 'บรรยาย พ.ร.บ.ค่าตอบแทนผู้เสียหายและค่าทดแทนจำเลยในคดีอาญา', lecturer: 'ผู้แทนกรมคุ้มครองสิทธิและเสรีภาพ' },
  { time: '12.30–13.30 น.', topic: 'พักรับประทานอาหารกลางวัน', lecturer: '-' },
  { time: '13.30–14.30 น.', topic: 'บรรยาย พ.ร.บ.คุ้มครองพยานในคดีอาญา พ.ศ. 2546', lecturer: 'ผู้แทนกรมคุ้มครองสิทธิและเสรีภาพ' },
  { time: '14.30–15.30 น.', topic: 'บรรยาย สิทธิ เสรีภาพ และสิทธิมนุษยชนในชุมชน', lecturer: 'ผู้แทนกรมคุ้มครองสิทธิและเสรีภาพ' },
  { time: '15.30–17.00 น.', topic: 'บทบาทศูนย์ไกล่เกลี่ยภาคประชาชนกับการยุติข้อพิพาทแทนการฟ้องคดี', lecturer: 'คณะทำงานบริหารประจำ ศกช.' },
];

export const DEFAULT_FUND_EXPENSES: FundExpenseRow[] = [
  { item: 'ค่าอาหารว่างและเครื่องดื่ม (100 คน × 2 มื้อ × 35 บาท)', qty: 100, multiplier: 2, price: 35, total: 7000 },
  { item: 'ค่าอาหารกลางวัน (100 คน × 1 มื้อ × 120 บาท)', qty: 100, multiplier: 1, price: 120, total: 12000 },
  { item: 'ค่าตอบแทนวิทยากรภาคเอกชน (1 คน × 1.5 ชม. × 1,200 บาท)', qty: 1, multiplier: 1.5, price: 1200, total: 1800 },
  { item: 'ค่าตอบแทนวิทยากรภาครัฐ (5 คน × 1 ชม. × 600 บาท)', qty: 5, multiplier: 1, price: 600, total: 3000 },
  { item: 'ค่าวัสดุอุปกรณ์ประกอบการอบรม (100 คน × 70 บาท)', qty: 100, multiplier: 1, price: 70, total: 7000 },
];

export const DEFAULT_FUND_REFERENCES: FundReferenceRow[] = [
  {
    name: 'นายธปภัค บูรณะสิงห์',
    position: 'ผู้อำนวยการกองส่งเสริมการระงับข้อพิพาท',
    office: 'กองส่งเสริมการระงับข้อพิพาท กรมคุ้มครองสิทธิและเสรีภาพ',
    contact: '02-141-5100',
  },
  {
    name: 'นายพรีภัทร บุญรอด',
    position: 'นักวิชาการยุติธรรมปฏิบัติการ',
    office: 'กองส่งเสริมการระงับข้อพิพาท กรมคุ้มครองสิทธิและเสรีภาพ',
    contact: '02-141-5100',
  },
];

export const FUND_DOCX_TEMPLATES: { id: string; label: string; filename: string; desc: string }[] = [
  { id: 'kth4', label: '1. แบบคำขอรับความช่วยเหลือ (กทย.4)', filename: 'แบบคำขอรับความช่วยเหลือเงินกองทุนยุติธรรม.docx', desc: 'แบบคำขอหลักสำหรับยื่นต่อสำนักงานกองทุนยุติธรรม' },
  { id: 'proposal', label: '2. รายละเอียดเสนอโครงการ 9 ข้อ', filename: 'รายละเอียดเสนอโครงการ 9 ข้อ.docx', desc: 'หลักการ เหตุผล วัตถุประสงค์ และกลุ่มเป้าหมายครบถ้วน' },
  { id: 'schedule', label: '3. ตารางกำหนดการฝึกอบรม', filename: 'ตารางกำหนดการอบรม.docx', desc: 'ตารางเวลา หัวข้อวิชา และรายชื่อวิทยากร' },
  { id: 'expenses', label: '4. ประมาณการค่าใช้จ่ายโครงการ', filename: 'ประมาณการค่าใช้จ่ายย่อย.docx', desc: 'แจกแจงรายการคำนวณงบประมาณตามระเบียบ' },
  { id: 'cert', label: '5. หนังสือรับรองไม่ซ้ำซ้อนงบประมาณ', filename: 'หนังสือรับรองการไม่ซ้ำซ้อนงบประมาณ.docx', desc: 'รับรองว่าไม่ได้รับงบสนับสนุนซ้ำซ้อนจากแหล่งอื่น' },
  { id: 'minutes', label: '6. รายงานการประชุมเห็นชอบโครงการ', filename: 'รายงานการประชุมคณะทำงานกองทุน.docx', desc: 'มติคณะทำงานศูนย์อนุมัติยื่นขอรับการสนับสนุน' },
  { id: 'refs', label: '7. หนังสือรับรองผลงานและบุคคลอ้างอิง', filename: 'หนังสือรับรองผลงาน.docx', desc: 'เอกสารรับรองผลงานที่ผ่านมาของศูนย์ไกล่เกลี่ย' },
];

export const FUND_STATUS_OPTIONS = [
  'รอดำเนินการ',
  'รับเรื่องแล้ว',
  'ให้แก้ไข',
  'อนุมัติ',
  'ไม่อนุมัติ',
];


export function createDefaultFundForm(profile: UserProfile): Record<string, any> {
  const centerFull = formatCenterFullName(profile);
  const today = new Date().toISOString().split('T')[0];
  return {
    user_id: profile.id,
    unit_code: profile.unit_code,
    center_name: centerFull,
    project_name: 'โครงการเผยแพร่ความรู้ทางกฎหมายแก่ประชาชนเพื่อการเข้าถึงกระบวนการยุติธรรม',
    proposer_name: profile.name || '',
    office_address: centerFull,
    coordinator_name: '',
    coordinator_phone: profile.phone || '',
    coordinator_email: profile.email || '',
    target_group: 'ประชาชน ผู้นำชุมชน และเครือข่ายยุติธรรมชุมชนในพื้นที่',
    target_count: 100,
    location: centerFull,
    event_date: today,
    meeting_date: today,
    aim: 'เพื่อส่งเสริมให้ประชาชนมีความรู้ความเข้าใจในสิทธิเสรีภาพ การไกล่เกลี่ยข้อพิพาทตาม พ.ร.บ. 2562 และการเข้าถึงกองทุนยุติธรรม',
    rationale: 'การสร้างความรู้ความเข้าใจด้านกฎหมายและกระบวนการไกล่เกลี่ยข้อพิพาทในระดับชุมชน ช่วยลดความขัดแย้งและลดภาระค่าใช้จ่ายของประชาชนในการดำเนินคดี',
    project_file: '',
    speaker_file: '',
    status: 'รอดำเนินการ',
    feedback: '',
  };
}
