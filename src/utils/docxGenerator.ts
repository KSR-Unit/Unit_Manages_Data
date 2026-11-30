import PizZip from 'pizzip';
import { saveAs } from 'file-saver';

/**
 * สร้างเอกสาร Word (.docx) จากไฟล์แม่แบบในโฟลเดอร์ /public/templates/
 */
export async function generateDocx(
  templatePath: string,
  data: Record<string, unknown>,
  outputFilename: string
): Promise<boolean> {
  const encodedPath = templatePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  const response = await fetch(encodedPath);
  if (!response.ok) {
    throw new Error(`ไม่พบไฟล์แม่แบบเอกสาร (${outputFilename})`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const zip = new PizZip(arrayBuffer);
  const Docxtemplater = (await import('docxtemplater')).default;

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '{{', end: '}}' },
    nullGetter: () => '',
  });

  doc.render(data);

  const out = doc.getZip().generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  saveAs(out, outputFilename);
  return true;
}
