import { supabase } from '@/lib/supabase';

const MAX_PDF_BYTES = 3 * 1024 * 1024; // 3 MB เพื่อความปลอดภัยของ Vercel payload เมื่อส่งเข้า Google Drive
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

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = () => reject(new Error('อ่านข้อมูลไฟล์ไม่สำเร็จ'));
    reader.readAsDataURL(blob);
  });
}

/**
 * อัปโหลดไฟล์:
 * 1) ย่อรูป <=1280px WebP (Quality 0.8) หรือเช็ก PDF <=3MB
 * 2) ส่งเข้า Google Drive โฟลเดอร์กลางผ่าน /api/storage/upload (ใช้พื้นที่ Supabase 0 KB)
 * 3) หากยังไม่เปิดใช้ GAS Drive Bridge จะ fallback ไป Supabase Storage อัตโนมัติ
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
      'ไฟล์ PDF มีขนาดเกิน 3 MB กรุณาใช้โหมด "แนบลิงก์ Google Drive / OneDrive" เพื่อความรวดเร็วและประหยัดพื้นที่'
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

  const safePrefix = folderPrefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'file';
  const fileName = `${userId.slice(0, 8)}_${safePrefix}_${Date.now()}.${ext}`;

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;

  if (token) {
    const base64 = await blobToBase64(uploadPayload);
    const res = await fetch('/api/storage/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ fileName, mimeType: contentType, base64, folderPrefix: safePrefix }),
    });
    const data = (await res.json()) as { ok?: boolean; url?: string; fallback?: boolean; error?: string };
    if (data.ok && data.url) {
      return { publicUrl: data.url, displayName: file.name };
    }
    if (!data.fallback) {
      throw new Error(data.error || 'อัปโหลดไฟล์เข้า Google Drive ไม่สำเร็จ');
    }
  }

  const path = `${userId}/${safePrefix}_${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('documents').upload(path, uploadPayload, {
    cacheControl: '3600',
    upsert: true,
    contentType,
  });

  if (error) throw new Error(`อัปโหลดไฟล์ไม่สำเร็จ: ${error.message}`);

  const { data } = supabase.storage.from('documents').getPublicUrl(path);
  return { publicUrl: data.publicUrl, displayName: file.name };
}
