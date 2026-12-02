export function isTrainingEnv(): boolean {
  if (process.env.NEXT_PUBLIC_APP_ENV === 'training') return true;
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (sbUrl.includes('afjhwpukehmlcklvzkfa')) return true;
  if (typeof window !== 'undefined' && window.location.hostname.includes('training')) {
    return true;
  }
  return false;
}
