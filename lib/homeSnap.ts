// অফলাইন হোম-স্ন্যাপশট: অ্যাপের (Capacitor) ফোন-ফাইলে লেখা/মোছা। ওয়েব ব্রাউজারে কিছুই করে না।
export const SNAP_FILE = 'huda_home_snapshot.json';

export function isNativeApp(): boolean {
  try { return !!(window as any).Capacitor?.isNativePlatform?.(); } catch { return false; }
}

export function fsCall(method: string, opts: any): Promise<any> {
  const C = (window as any).Capacitor;
  if (C?.nativePromise) return C.nativePromise('Filesystem', method, opts);
  const P = C?.Plugins?.Filesystem;
  if (P?.[method]) return P[method](opts);
  return Promise.reject(new Error('no-fs'));
}

export async function writeSnapshot(json: string) {
  await fsCall('writeFile', { path: SNAP_FILE, directory: 'DATA', data: json, encoding: 'utf8', recursive: true });
}

export function clearHomeSnapshot() {
  try {
    if (!isNativeApp()) return;
    fsCall('deleteFile', { path: SNAP_FILE, directory: 'DATA' }).catch(() => {});
    localStorage.removeItem('huda_snap_sig');
    ['huda_vault_ts', 'huda_vault_sig', 'huda_pf_ts'].forEach((k) => localStorage.removeItem(k));
    fsRmdir('huda_vault'); fsRmdir('huda_shirq');
  } catch {}
}

export async function fsWrite(path: string, text: string) {
  await fsCall('writeFile', { path, directory: 'DATA', data: text, encoding: 'utf8', recursive: true });
}
export async function fsRead(path: string): Promise<string | null> {
  try { const r = await fsCall('readFile', { path, directory: 'DATA', encoding: 'utf8' }); return typeof r.data === 'string' ? r.data : null; } catch { return null; }
}
export async function fsRmdir(path: string) {
  try { await fsCall('rmdir', { path, directory: 'DATA', recursive: true }); } catch {}
}
