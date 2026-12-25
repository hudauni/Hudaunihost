import { DHAKA } from './prayer';
export type Loc = { lat: number; lng: number; name: string };
export const DEFAULT_LOC: Loc = { ...DHAKA, name: 'ঢাকা' };
export function getLoc(): Loc {
  try { const s = localStorage.getItem('huda_loc'); if (s) { const j = JSON.parse(s); if (typeof j.lat === 'number') return j; } } catch {}
  return DEFAULT_LOC;
}
// manual=true: ব্যবহারকারী নিজে বেছেছেন — এরপর জিপিএস আর তা বদলাবে না ("আমার অবস্থান" চাপলে আবার স্বয়ংক্রিয়)
export function setLoc(l: Loc, manual = false) { try { localStorage.setItem('huda_loc', JSON.stringify(l)); if (manual) localStorage.setItem('huda_loc_manual', '1'); else localStorage.removeItem('huda_loc_manual'); } catch {} }
export const isManualLoc = () => { try { return localStorage.getItem('huda_loc_manual') === '1'; } catch { return false; } };
export function detectLoc(force = false): Promise<Loc | null> {
  return new Promise((res) => {
    if (!force && isManualLoc()) return res(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => { const l = { lat: p.coords.latitude, lng: p.coords.longitude, name: 'আমার অবস্থান' }; setLoc(l, false); res(l); },
      () => res(null), { timeout: 10000, maximumAge: 3600000 });
  });
}
