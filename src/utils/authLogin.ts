import { supabase } from '@/lib/supabase';
import { isTrainingEnv } from '@/utils/env';

export async function performUmdSignIn(
  identifier: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rawId = identifier.trim();
  const isTraining = isTrainingEnv();
  let loginEmail = '';

  const res = await fetch('/api/auth/resolve-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: rawId }),
  });

  if (res.ok) {
    const resolved = await res.json();
    if (resolved.status === 'ปิด') {
      return { ok: false, error: 'บัญชีของคุณถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' };
    }
    loginEmail = resolved.email;
  } else if (isTraining) {
    const syncRes = await fetch('/api/auth/training-sync-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: rawId, password }),
    });
    const syncJson = await syncRes.json();
    if (!syncRes.ok) {
      return { ok: false, error: syncJson.error || 'ไม่พบรหัสผู้ใช้งาน หรือรหัสผ่านไม่ถูกต้อง' };
    }
    loginEmail = syncJson.email;
  } else if (rawId.includes('@')) {
    const ksrRes = await fetch('/api/auth/ksr-sso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: rawId, password }),
    });
    const ksrJson = await ksrRes.json();
    if (ksrRes.ok && ksrJson.tokenHash) {
      const { error: otpErr } = await supabase.auth.verifyOtp({
        token_hash: ksrJson.tokenHash,
        type: 'email',
      });
      if (!otpErr) return { ok: true };
    }
    return { ok: false, error: ksrJson.error || 'รหัสผู้ใช้งาน อีเมล หรือรหัสผ่านไม่ถูกต้อง' };
  } else {
    const resolved = await res.json();
    return { ok: false, error: resolved.error || 'ไม่พบรหัสผู้ใช้งานนี้ในระบบ' };
  }

  let { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
  if (error && isTraining) {
    const syncRes = await fetch('/api/auth/training-sync-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: rawId, password }),
    });
    if (syncRes.ok) {
      const retry = await supabase.auth.signInWithPassword({ email: loginEmail, password });
      error = retry.error;
    }
  }

  if (error && rawId.includes('@')) {
    const ksrRes = await fetch('/api/auth/ksr-sso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: rawId, password }),
    });
    const ksrJson = await ksrRes.json();
    if (ksrRes.ok && ksrJson.tokenHash) {
      const { error: otpErr } = await supabase.auth.verifyOtp({
        token_hash: ksrJson.tokenHash,
        type: 'email',
      });
      if (!otpErr) return { ok: true };
    }
  }

  if (error) return { ok: false, error: 'รหัสผู้ใช้งาน อีเมล หรือรหัสผ่านไม่ถูกต้อง' };
  return { ok: true };
}
