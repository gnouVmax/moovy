export const SUPABASE_CONFIG = {
  url: 'https://dghyogahyrvztjeljgnj.supabase.co',
  publishableKey: 'sb_publishable_35-oXb365p67Hx1pEf4A_Q_vkhPrT1l',
  storageBucket: 'film-images',
} as const;

export function isLocalTestMode(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}
