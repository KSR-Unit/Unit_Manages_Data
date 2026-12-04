'use client';

import React, { useRef, useState } from 'react';
import { PenTool, RotateCcw, CheckCircle2, Check, Trash2 } from 'lucide-react';
import { ModalDialog } from '@/components/ui/ModalDialog';

interface SignaturePadFieldProps {
  label?: string;
  value?: string;
  onChange: (dataUrl: string) => void;
  disabled?: boolean;
}

/**
 * ช่องเซ็นชื่อผ่านหน้าจอมือถือ/แท็บเล็ต โดยเปิดวาดใน Modal แยกเพื่อกันมือเผลอโดน
 */
export function SignaturePadField({
  label = 'ลงลายมือชื่อผู้ยื่นคำขอ (เซ็นผ่านหน้าจอ)',
  value,
  onChange,
  disabled = false,
}: SignaturePadFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);

  const openModal = () => {
    if (disabled) return;
    setHasStroke(false);
    setModalOpen(true);
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    setDrawing(true);
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => setDrawing(false);

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (canvas && hasStroke) {
      onChange(canvas.toDataURL('image/png'));
    }
    setModalOpen(false);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <PenTool className="h-4 w-4 text-blue-600" aria-hidden="true" />
          <span>{label}</span>
        </div>
        {value && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            เซ็นชื่อแล้ว
          </span>
        )}
      </div>

      {value ? (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex h-24 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="ลายมือชื่อผู้ยื่นคำขอ" className="max-h-20 object-contain" />
          </div>
          {!disabled && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openModal}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100"
              >
                <PenTool className="h-4 w-4" aria-hidden="true" />
                <span>เซ็นชื่อใหม่</span>
              </button>
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-bold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>ลบ</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3">
          <button
            type="button"
            disabled={disabled}
            onClick={openModal}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-white px-4 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            <PenTool className="h-4 w-4" aria-hidden="true" />
            <span>กดเพื่อเปิดหน้าต่างเซ็นชื่อ</span>
          </button>
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="ลงลายมือชื่อผ่านหน้าจอ"
        subtitle="ใช้นิ้วหรือเมาส์ลากเพื่อเซ็นชื่อในกรอบสีขาว แล้วกดยืนยัน"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-white">
            <canvas
              ref={canvasRef}
              width={600}
              height={240}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="h-48 w-full touch-none cursor-crosshair"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleClearCanvas}
              disabled={!hasStroke}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>ล้างลายเซ็น</span>
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={!hasStroke}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-40"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>ยืนยันลายเซ็น</span>
              </button>
            </div>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
