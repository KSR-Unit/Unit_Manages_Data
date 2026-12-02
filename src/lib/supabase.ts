import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

// ตัวเก็บข้อมูลแบบปลอดภัย รองรับทั้งโหมดปกติ โหมดส่วนตัวบน Safari และการฝังใน Iframe ของ Google Apps Script
const memoryStore = new Map<string, string>();

const iframeSafeStorage = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      const v = window.localStorage.getItem(key);
      if (v !== null) return v;
    } catch {
      // fallback
    }
    try {
      const s = window.sessionStorage.getItem(key);
      if (s !== null) return s;
    } catch {
      // fallback
    }
    return memoryStore.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    memoryStore.set(key, value);
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // ignore SecurityError in strict iframe/private modes
    }
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // ignore
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    memoryStore.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: iframeSafeStorage,
    storageKey: 'umd_ksr_auth_token',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
