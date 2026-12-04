'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}

interface FeedbackContextValue {
  toast: (message: string, kind?: ToastKind) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue>({
  toast: () => {},
  confirm: async () => false,
});

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    opts: ConfirmOptions;
    resolve: (v: boolean) => void;
  } | null>(null);

  const toast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ opts, resolve });
    });
  }, []);

  const closeConfirm = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}

      {/* แถบแจ้งเตือนสถานะแบบเข้าถึงได้ (aria-live) ใช้ popover="manual" เพื่อให้อยู่บน Top Layer เหนือ <dialog> */}
      <div
        ref={(el) => {
          if (!el || typeof el.showPopover !== 'function') return;
          if (toasts.length > 0) {
            try { if (!el.matches(':popover-open')) el.showPopover(); } catch {}
          } else {
            try { if (el.matches(':popover-open')) el.hidePopover(); } catch {}
          }
        }}
        popover="manual"
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-4 z-[100] m-0 mx-auto flex max-w-md flex-col gap-2 border-0 bg-transparent p-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
              t.kind === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : t.kind === 'info'
                  ? 'border-blue-200 bg-blue-50 text-blue-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {t.kind === 'error' ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            ) : t.kind === 'info' ? (
              <Info className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            )}
            <span className="flex-1 text-sm font-medium">{t.message}</span>
            <button
              type="button"
              aria-label="ปิดการแจ้งเตือน"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {/* กล่องยืนยันการทำรายการ (autofocus ที่ปุ่มยกเลิกเมื่อเป็นการลบ ตามคู่มือ dialog) */}
      <ModalDialog
        open={Boolean(confirmState)}
        onClose={() => closeConfirm(false)}
        title={confirmState?.opts.title || 'ยืนยันการทำรายการ'}
        maxWidthClass="max-w-md"
      >
        <p className="text-base text-slate-700">{confirmState?.opts.message}</p>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            autoFocus={Boolean(confirmState?.opts.destructive)}
            onClick={() => closeConfirm(false)}
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            autoFocus={!confirmState?.opts.destructive}
            onClick={() => closeConfirm(true)}
            className={`rounded-xl px-5 py-3 text-sm font-bold text-white shadow-xs ${
              confirmState?.opts.destructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {confirmState?.opts.confirmLabel || 'ยืนยัน'}
          </button>
        </div>
      </ModalDialog>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  return useContext(FeedbackContext);
}
