import { DHAKA } from './prayer';
export type Loc = { lat: number; lng: number; name: string };
export const DEFAULT_LOC: Loc = { ...DHAKA, name: 'ঢাকা' };
export function getLoc(): Loc {
  try { const s = localStorage.getItem('huda_loc'); if (s) { const j = JSON.parse(s); if (typeof j.lat === 'number') return j; } } catch {}
  return DEFAULT_LOC;
}
export function setLoc(l: Loc) { try { localStorage.setItem('huda_loc', JSON.stringify(l)); } catch {} }
export function detectLoc(): Promise<Loc | null> {
  return new Promise((res) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => { const l = { lat: p.coords.latitude, lng: p.coords.longitude, name: 'আমার অবস্থান' }; setLoc(l); res(l); },
      () => res(null), { timeout: 10000, maximumAge: 3600000 });
  });
}
