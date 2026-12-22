// অফলাইন হোম-স্ন্যাপশট: অ্যাপের (Capacitor) ফোন-ফাইলে লেখা/মোছা। ওয়েব ব্রাউজারে কিছুই করে না।
export const SNAP_FILE = 'huda_home_snapshot.json';

export function isNativeApp(): boolean {
  try { return !!(window as any).Capacitor?.isNativePlatform?.(); } catch { return false; }
}

function call(method: string, opts: any): Promise<any> {
  const C = (window as any).Capacitor;
  if (C?.nativePromise) return C.nativePromise('Filesystem', method, opts);
  const P = C?.Plugins?.Filesystem;
  if (P?.[method]) return P[method](opts);
  return Promise.reject(new Error('no-fs'));
}

export async function writeSnapshot(json: string) {
  await call('writeFile', { path: SNAP_FILE, directory: 'DATA', data: json, encoding: 'utf8', recursive: true });
}

export function clearHomeSnapshot() {
  try {
    if (!isNativeApp()) return;
    call('deleteFile', { path: SNAP_FILE, directory: 'DATA' }).catch(() => {});
    localStorage.removeItem('huda_snap_sig');
  } catch {}
}
