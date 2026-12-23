// অফলাইন ভল্টের ফাইলের নাম: সাইট ও অ্যাপের অফলাইন পেজ — দুই জায়গাতেই একই নিয়ম
export function normPath(p: string): string {
  const h = p.indexOf('#'); if (h >= 0) p = p.slice(0, h);
  const q = p.indexOf('?');
  let path = q >= 0 ? p.slice(0, q) : p;
  const search = q >= 0 ? p.slice(q + 1) : '';
  if (path.length > 1) path = path.replace(/\/+$/, '');
  if (!path) path = '/';
  return search ? path + '?' + search : path;
}
export function vaultKey(p: string): string {
  const n = normPath(p);
  let k = 'p' + encodeURIComponent(n).replace(/%/g, '_').replace(/[^A-Za-z0-9_.-]/g, '-');
  if (k.length > 140) { let h = 5381; for (let i = 0; i < n.length; i++) h = ((h * 33) ^ n.charCodeAt(i)) >>> 0; k = k.slice(0, 100) + '_h' + h.toString(36); }
  return k;
}
export const VAULT_DIR = 'huda_vault';
