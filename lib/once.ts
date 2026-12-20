// একই ডেটা একই পেজে একাধিক কম্পোনেন্ট চাইলে Firestore-এ একবারই পড়ার জন্য (৩০ সেকেন্ড পর্যন্ত মনে রাখে)
const store = new Map<string, { t: number; p: Promise<any> }>();
export function once<T>(key: string, fn: () => Promise<T>, ttlMs = 30000): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.p;
  const p = fn().catch((e) => { store.delete(key); throw e; });
  store.set(key, { t: Date.now(), p });
  return p;
}
