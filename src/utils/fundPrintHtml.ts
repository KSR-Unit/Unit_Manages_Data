import type { FundExpenseRow, FundReferenceRow, FundScheduleRow } from '@/types/domain';
import { formatThaiDate, thaiBahtText } from '@/utils/formatters';

interface PrintPayload {
  tplId: string;
  title: string;
  desc: string;
  form: Record<string, any>;
  schedule?: FundScheduleRow[];
  expenses: FundExpenseRow[];
  references?: FundReferenceRow[];
  totalCost: number;
}

const BASE_CSS = `
  @page { size: A4; margin: 18mm 20mm; }
  body { font-family: 'TH SarabunPSK', 'Sarabun', sans-serif; font-size: 15pt; line-height: 1.5; color: #111; }
  .center { text-align: center; }
  .bold { font-weight: bold; }
  .section { margin-top: 12px; font-weight: bold; text-decoration: underline; }
  .row { margin: 4px 0; }
  .dotted { border-bottom: 1px dotted #444; display: inline-block; min-width: 140px; padding: 0 6px; }
  .sign-box { margin-top: 32px; text-align: right; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13pt; }
  th, td { border: 1px solid #333; padding: 6px 8px; }
`;

function renderKth4Html(form: Record<string, any>, totalCost: number): string {
  const proposer = form.proposer_name || form.center_name || '';
  const center = form.center_name || 'ศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน';
  const sigImg = form.signature_data
    ? `<img src="${form.signature_data}" style="height:56px;display:inline-block;" /><br/>`
    : '<br/><br/>';

  return `
    <div class="center bold" style="font-size:17pt;">แบบคำขอรับความช่วยเหลือเงินกองทุนยุติธรรม</div>
    <div class="center bold">กรณีการสนับสนุนโครงการให้ความรู้ทางกฎหมายแก่ประชาชน</div>

    <div class="section">ส่วนที่ 1 ข้อมูลทั่วไป</div>
    <div class="row">1.1 ชื่อผู้เสนอโครงการ (ภาษาไทย) <span class="dotted">${center}</span> โดย <span class="dotted">${proposer}</span> (ประธานศูนย์)</div>
    <div class="row">1.2 ประเภทผู้เสนอโครงการ: ○ บุคคลธรรมดา &nbsp; ○ คณะบุคคล &nbsp; ○ นิติบุคคล &nbsp; ○ องค์กรเอกชน &nbsp; ○ หน่วยงานของรัฐ &nbsp; ○ สถานศึกษา &nbsp; <strong>✓ อื่นๆ</strong> ศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน</div>
    <div class="row">1.3 ที่ตั้งสำนักงาน/ที่อยู่ <span class="dotted" style="min-width:320px;">${form.office_address || '-'}</span></div>
    <div class="row">1.4 ชื่อผู้ประสานงานโครงการ <span class="dotted">${form.coordinator_name || '-'}</span> โทรศัพท์ <span class="dotted">${form.coordinator_phone || '-'}</span> E-Mail <span class="dotted">${form.coordinator_email || '-'}</span></div>
    <div class="row">1.5 วัตถุประสงค์ที่ขอรับความช่วยเหลือ: ${form.aim || '-'}</div>
    <div class="row">1.6 กิจกรรมหรือโครงการที่ดำเนินการอยู่ในปัจจุบัน (โดยสรุป): ${form.current_activities || '-ตามเอกสารแนบ-'}</div>
    <div class="row">1.7 ผลงานในรอบ 1 ปี ที่ผ่านมา (โดยสรุป): ${form.past_achievements || '-ตามเอกสารแนบ-'}</div>

    <div class="section">ส่วนที่ 2 รายละเอียดข้อเสนอโครงการ</div>
    <div class="row">2.1 ชื่อโครงการ <span class="dotted" style="min-width:340px;">${form.project_name || '-'}</span></div>
    <div class="row">2.2 ลักษณะโครงการ: โครงการเผยแพร่ความรู้ทางกฎหมายและอำนวยความยุติธรรม</div>
    <div class="row">2.3 วันที่จัดโครงการ <span class="dotted">${formatThaiDate(form.event_date, true) || '-'}</span> สถานที่ <span class="dotted">${form.location || '-'}</span></div>
    <div class="row">2.4 งบประมาณโครงการรวม <span class="dotted">${totalCost.toLocaleString('th-TH')}</span> บาท (${thaiBahtText(totalCost)})</div>
    <div class="row">2.5 ผลที่คาดว่าจะได้รับ: ประชาชนในพื้นที่เข้าถึงสิทธิและกระบวนการยุติธรรมภาคประชาชนอย่างทั่วถึง</div>

    <div class="sign-box">
      ${sigImg}
      <div>ลงชื่อ .......................................................... ผู้เสนอคำขอ</div>
      <div>( ${proposer || '..........................................'} )</div>
      <div>ตำแหน่ง ประธานศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน</div>
    </div>
  `;
}

function renderProposalHtml(form: Record<string, any>, totalCost: number): string {
  const proposer = form.proposer_name || form.center_name || '-';
  return `
    <div class="center bold" style="font-size:17pt;">แบบเสนอโครงการเพื่อขอรับการสนับสนุนเงินจากกองทุนยุติธรรม</div>
    <div class="row"><strong>1. ชื่อโครงการ:</strong> ${form.project_name || '-'}</div>
    <div class="row"><strong>2. หน่วยงานผู้รับผิดชอบ:</strong> ${form.center_name || proposer}</div>
    <div class="row"><strong>3. หลักการและเหตุผล:</strong><br/>${form.rationale || '-'}</div>
    <div class="row"><strong>4. วัตถุประสงค์:</strong><br/>${form.aim || '-'}</div>
    <div class="row"><strong>5. กลุ่มเป้าหมาย:</strong> ${form.target_group || '-'} จำนวน ${form.target_count || 100} คน</div>
    <div class="row"><strong>6. ระยะเวลาและสถานที่ดำเนินการ:</strong> วันที่ ${formatThaiDate(form.event_date, true) || '-'} ณ ${form.location || '-'}</div>
    <div class="row"><strong>7. งบประมาณดำเนินการ:</strong> ${totalCost.toLocaleString('th-TH')} บาท (${thaiBahtText(totalCost)})</div>
    <div class="row"><strong>8. การประเมินผล:</strong> แบบประเมินความพึงพอใจของผู้เข้าร่วมโครงการ</div>
    <div class="row"><strong>9. ผลที่คาดว่าจะได้รับ:</strong> ประชาชนในพื้นที่มีความรู้ความเข้าใจด้านสิทธิและกระบวนการยุติธรรมภาคประชาชน</div>
    <div class="sign-box">
      ${form.signature_data ? `<img src="${form.signature_data}" style="height:56px;display:inline-block;" /><br/>` : '<br/><br/>'}
      <div>ลงชื่อ .......................................................... ผู้เสนอโครงการ</div>
      <div>( ${proposer} )</div>
    </div>
  `;
}

function renderScheduleHtml(form: Record<string, any>, schedule: FundScheduleRow[]): string {
  const rows = schedule
    .map((s) => `<tr><td style="white-space:nowrap;">${s.time || '-'}</td><td>${s.topic || '-'}</td><td>${s.lecturer || '-'}</td></tr>`)
    .join('');
  return `
    <div class="center bold" style="font-size:17pt;">กำหนดการฝึกอบรม</div>
    <div class="center bold">${form.project_name || '-'}</div>
    <div class="center">วันที่ ${formatThaiDate(form.event_date, true) || '-'} ณ ${form.location || '-'}</div>
    <table>
      <thead><tr><th style="width:22%;">เวลา</th><th>หัวข้อวิชา / กิจกรรม</th><th style="width:28%;">วิทยากร</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="3" class="center">ยังไม่มีรายการกำหนดการ</td></tr>'}</tbody>
    </table>
  `;
}

function renderExpensesHtml(form: Record<string, any>, expenses: FundExpenseRow[], totalCost: number): string {
  const rows = expenses
    .map((ex, i) => `<tr><td class="center">${i + 1}</td><td>${ex.item}</td><td style="text-align:right;">${(Number(ex.total) || 0).toLocaleString('th-TH')}</td></tr>`)
    .join('');
  return `
    <div class="center bold" style="font-size:17pt;">ประมาณการค่าใช้จ่ายโครงการ</div>
    <div class="center bold">${form.project_name || '-'}</div>
    <div class="center">${form.center_name || form.proposer_name || '-'}</div>
    <table>
      <thead><tr><th style="width:8%;">ที่</th><th>รายการค่าใช้จ่าย</th><th style="width:22%;text-align:right;">จำนวนเงิน (บาท)</th></tr></thead>
      <tbody>
        ${rows}
        <tr><td colspan="2" class="bold" style="text-align:right;">รวมเป็นเงินทั้งสิ้น (${thaiBahtText(totalCost)})</td><td class="bold" style="text-align:right;">${totalCost.toLocaleString('th-TH')}</td></tr>
      </tbody>
    </table>
  `;
}

function renderCertHtml(form: Record<string, any>, totalCost: number): string {
  const proposer = form.proposer_name || form.center_name || '-';
  const center = form.center_name || proposer;
  return `
    <div class="center bold" style="font-size:17pt;">หนังสือรับรองการไม่ได้รับการสนับสนุนงบประมาณซ้ำซ้อน</div>
    <div class="row" style="margin-top:16px;text-indent:40px;">
      ข้าพเจ้า <span class="dotted">${proposer}</span> ในนาม <span class="dotted">${center}</span>
      ขอรับรองว่าโครงการ <span class="dotted">${form.project_name || '-'}</span>
      งบประมาณจำนวน <span class="dotted">${totalCost.toLocaleString('th-TH')}</span> บาท (${thaiBahtText(totalCost)})
      ที่ยื่นขอรับการสนับสนุนจากสำนักงานกองทุนยุติธรรมในครั้งนี้ <strong>มิได้ขอรับหรือได้รับการสนับสนุนงบประมาณซ้ำซ้อนจากแหล่งเงินทุนอื่นใด</strong>
    </div>
    <div class="row" style="text-indent:40px;">
      หากปรากฏภายหลังว่าข้อมูลดังกล่าวไม่เป็นความจริง ข้าพเจ้ายินยอมให้สำนักงานกองทุนยุติธรรมดำเนินการตามระเบียบที่เกี่ยวข้องทุกประการ
    </div>
    <div class="sign-box">
      ${form.signature_data ? `<img src="${form.signature_data}" style="height:56px;display:inline-block;" /><br/>` : '<br/><br/>'}
      <div>ลงชื่อ .......................................................... ผู้รับรอง</div>
      <div>( ${proposer} )</div>
      <div>ตำแหน่ง ประธานศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน</div>
    </div>
  `;
}

function renderMinutesHtml(form: Record<string, any>, totalCost: number): string {
  const center = form.center_name || form.proposer_name || '-';
  const recorder = form.coordinator_name || form.proposer_name || '-';
  return `
    <div class="center bold" style="font-size:17pt;">รายงานการประชุมคณะทำงานศูนย์ไกล่เกลี่ยข้อพิพาทภาคประชาชน</div>
    <div class="center bold">${center}</div>
    <div class="row" style="margin-top:10px;"><strong>วันที่ประชุม:</strong> ${formatThaiDate(form.meeting_date, true) || '-'}</div>
    <div class="row"><strong>สถานที่ประชุม:</strong> ${form.office_address || form.location || '-'}</div>
    <div class="section">ระเบียบวาระที่ 1: พิจารณาขอรับการสนับสนุนเงินจากกองทุนยุติธรรม</div>
    <div class="row" style="text-indent:40px;">
      ที่ประชุมมีมติเห็นชอบให้เสนอขอรับการสนับสนุนงบประมาณโครงการ <span class="dotted">${form.project_name || '-'}</span>
      กำหนดจัดวันที่ ${formatThaiDate(form.event_date, true) || '-'} ณ ${form.location || '-'}
      วงเงินงบประมาณ <strong>${totalCost.toLocaleString('th-TH')} บาท</strong> (${thaiBahtText(totalCost)})
    </div>
    <div class="row"><strong>มติที่ประชุม:</strong> เห็นชอบเป็นเอกฉันท์ให้ยื่นคำขอรับความช่วยเหลือ (กทย.4)</div>
    <div class="sign-box">
      ${form.signature_data ? `<img src="${form.signature_data}" style="height:56px;display:inline-block;" /><br/>` : '<br/><br/>'}
      <div>ลงชื่อ .......................................................... ผู้จดรายงานการประชุม</div>
      <div>( ${recorder} )</div>
    </div>
  `;
}

function renderRefsHtml(form: Record<string, any>, references: FundReferenceRow[]): string {
  const center = form.center_name || form.proposer_name || '-';
  const refRows = references
    .map((r, i) => `<tr><td class="center">${i + 1}</td><td>${r.name || '-'}</td><td>${r.position || '-'}</td><td>${r.contact || '-'}</td></tr>`)
    .join('');
  return `
    <div class="center bold" style="font-size:17pt;">หนังสือรับรองผลงานและรายชื่อบุคคลอ้างอิง</div>
    <div class="center bold">${center}</div>
    <div class="row" style="margin-top:10px;"><strong>ผลงานเด่นในรอบ 1 ปีที่ผ่านมา:</strong><br/>${form.past_achievements || '-ตามเอกสารแนบ-'}</div>
    <div class="section">รายชื่อบุคคลอ้างอิง</div>
    <table>
      <thead><tr><th style="width:8%;">ที่</th><th>ชื่อ - สกุล</th><th>ตำแหน่ง / หน่วยงาน</th><th style="width:22%;">โทรศัพท์</th></tr></thead>
      <tbody>${refRows || '<tr><td colspan="4" class="center">ยังไม่มีรายชื่อบุคคลอ้างอิง</td></tr>'}</tbody>
    </table>
  `;
}

export function buildFundPrintDocument({ tplId, title, desc, form, schedule = [], expenses, references = [], totalCost }: PrintPayload): string {
  let body = '';
  if (tplId === 'kth4') {
    body = renderKth4Html(form, totalCost);
  } else if (tplId === 'proposal') {
    body = renderProposalHtml(form, totalCost);
  } else if (tplId === 'schedule') {
    body = renderScheduleHtml(form, schedule);
  } else if (tplId === 'expenses') {
    body = renderExpensesHtml(form, expenses, totalCost);
  } else if (tplId === 'cert') {
    body = renderCertHtml(form, totalCost);
  } else if (tplId === 'minutes') {
    body = renderMinutesHtml(form, totalCost);
  } else if (tplId === 'refs') {
    body = renderRefsHtml(form, references);
  } else {
    const expRows =
      tplId === 'expenses' && expenses.length > 0
        ? `<table><thead><tr><th style="text-align:left;">รายการ</th><th style="text-align:right;">จำนวนเงิน (บาท)</th></tr></thead><tbody>${expenses
            .map((ex) => `<tr><td>${ex.item}</td><td style="text-align:right;">${(Number(ex.total) || 0).toLocaleString('th-TH')}</td></tr>`)
            .join('')}</tbody></table>`
        : '';
    const sigHtml = form.signature_data
      ? `<div class="sign-box"><img src="${form.signature_data}" style="height:56px;" /><div>(${form.coordinator_name || 'ผู้ยื่นคำขอ'})</div></div>`
      : '';
    body = `
      <div class="center bold" style="font-size:17pt;">${title}</div>
      <div class="center" style="font-size:13pt;color:#555;">${desc}</div>
      <hr/>
      <div class="row"><strong>หน่วยงานผู้เสนอ:</strong> ${form.proposer_name || form.center_name || '-'}</div>
      <div class="row"><strong>ชื่อโครงการ:</strong> ${form.project_name || '-'}</div>
      <div class="row"><strong>วันที่จัด:</strong> ${formatThaiDate(form.event_date, true) || '-'}</div>
      <div class="row"><strong>สถานที่:</strong> ${form.location || '-'}</div>
      <div class="row"><strong>งบประมาณรวม:</strong> ${totalCost.toLocaleString('th-TH')} บาท (${thaiBahtText(totalCost)})</div>
      ${expRows}
      ${sigHtml}
    `;
  }

  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${title}</title><style>${BASE_CSS}</style></head><body>${body}<script>window.onload=()=>window.print();</script></body></html>`;
}
