import { supabase } from '@/lib/supabase';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB ตามกฎ Hybrid Storage
const MAX_IMAGE_WIDTH = 1280;
const WEBP_QUALITY = 0.8;

/**
 * บีบอัดรูปภาพฝั่งเบราว์เซอร์ให้กว้างไม่เกิน 1,280 px และแปลงเป็น WebP (Quality 0.8)
 */
export async function compressImageToWebP(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > MAX_IMAGE_WIDTH) {
        height = Math.round((height * MAX_IMAGE_WIDTH) / width);
        width = MAX_IMAGE_WIDTH;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('ไม่สามารถประมวลผลรูปภาพบนเบราว์เซอร์นี้ได้'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) reject(new Error('บีบอัดรูปภาพไม่สำเร็จ'));
          else resolve(blob);
        },
        'image/webp',
        WEBP_QUALITY
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ไฟล์รูปภาพเสียหายหรือไม่รองรับ'));
    };

    img.src = objectUrl;
  });
}

/**
 * อัปโหลดไฟล์เข้า Supabase Storage ตามกฎ Hybrid Storage:
 * - รูปภาพ -> ย่อ <=1280px และแปลงเป็น WebP ก่อนอัปโหลดเสมอ
 * - PDF -> จำกัดไม่เกิน 5 MB (เกินกว่านั้นให้ใช้โหมดแนบลิงก์ Google Drive / OneDrive)
 */
export async function uploadHybridFile(
  file: File,
  folderPrefix: string,
  userId: string
): Promise<{ publicUrl: string; displayName: string }> {
  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (!isImage && !isPdf) {
    throw new Error('รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WebP) หรือเอกสาร PDF เท่านั้น');
  }

  if (isPdf && file.size > MAX_PDF_BYTES) {
    throw new Error(
      'ไฟล์ PDF มีขนาดเกิน 5 MB กรุณาเปลี่ยนไปใช้โหมด "แนบลิงก์ Google Drive / OneDrive" เพื่อประหยัดพื้นที่จัดเก็บ'
    );
  }

  let uploadPayload: Blob | File = file;
  let ext = 'pdf';
  let contentType = 'application/pdf';

  if (isImage) {
    uploadPayload = await compressImageToWebP(file);
    ext = 'webp';
    contentType = 'image/webp';
  }

  const safePrefix = folderPrefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `${userId}/${safePrefix}_${Date.now()}.${ext}`;

  const { error } = await supabase.storage.from('documents').upload(path, uploadPayload, {
    cacheControl: '3600',
    upsert: true,
    contentType,
  });

  if (error) {
    throw new Error(`อัปโหลดไฟล์ไม่สำเร็จ: ${error.message}`);
  }

  const { data } = supabase.storage.from('documents').getPublicUrl(path);
  return {
    publicUrl: data.publicUrl,
    displayName: file.name,
  };
}
