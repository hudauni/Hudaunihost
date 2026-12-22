// নতুন হায়ারার্কি (শিক্ষা-কন্টেন্ট) সিস্টেম: ফোল্ডারের ভেতর ফোল্ডার, প্রতিটিতে ভিডিও/অডিও/লেখা/পিডিএফ/লিংক/কুইজ
// ডেটা: Firestore 'learnNodes' (সব নোড এক কালেকশনে, parentId দিয়ে গাছ)। অগ্রগতি: userProgress/{uid}.learn
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc, setDoc } from 'firebase/firestore';
import { once } from '@/lib/once';

export type NodeType = 'folder' | 'video' | 'audio' | 'text' | 'pdf' | 'link' | 'quiz';
export type QuizQ = { q: string; options: string[]; answer: number };
export type LearnNode = {
  id: string;
  parentId: string;           // '' = সর্বোচ্চ স্তর
  title: string;
  type: NodeType;
  order: number;
  hidden?: boolean;
  access?: string;            // 'all' অথবা মেম্বারশিপ লেভেলের আইডি (ওই লেভেল বা তার ওপরের লেভেল দেখবে)
  description?: string;
  sequential?: boolean;       // ফোল্ডার: ক্রমানুসারে আনলক
  youtubeId?: string;
  url?: string;
  body?: string;
  pass?: number;              // কুইজ পাস নম্বর (%)
  questions?: QuizQ[];
};
export type Level = { id: string; title: string; order: number };
export type Progress = Record<string, { d?: number; t?: number; s?: number }>;

export const TYPE_INFO: Record<NodeType, { name: string }> = {
  folder: { name: 'ফোল্ডার' }, video: { name: 'ভিডিও' }, audio: { name: 'অডিও' }, text: { name: 'লেখা' },
  pdf: { name: 'পিডিএফ' }, link: { name: 'লিংক' }, quiz: { name: 'কুইজ' },
};

export function ytId(input: string): string {
  const s = (input || '').trim();
  const m = s.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/);
  return m && m[2].length === 11 ? m[2] : s;
}

export async function loadAllNodes(force = false): Promise<LearnNode[]> {
  const run = async () => {
    const snap = await getDocs(collection(db, 'learnNodes'));
    return snap.docs.map((d) => ({ id: d.id, parentId: '', order: 0, title: '', type: 'folder', ...(d.data() as any) })) as LearnNode[];
  };
  const list = force ? await run() : await once('learnNodes', run, 20000);
  return [...list].sort((a, b) => (a.order || 0) - (b.order || 0));
}

export async function loadLevels(): Promise<Level[]> {
  const list = await once('learnLevels', async () => {
    const snap = await getDocs(collection(db, 'membershipLevels'));
    return snap.docs.map((d) => ({ id: d.id, title: (d.data() as any).title || d.id, order: Number((d.data() as any).order) || 0 })) as Level[];
  }, 60000);
  return [...list].sort((a, b) => a.order - b.order);
}

export async function loadProgress(uid: string): Promise<Progress> {
  try {
    const s = await getDoc(doc(db, 'userProgress', uid));
    return (s.exists() ? (s.data() as any).learn : null) || {};
  } catch { return {}; }
}

export async function saveDone(uid: string, nodeId: string, extra: { s?: number } = {}) {
  await setDoc(doc(db, 'userProgress', uid), { learn: { [nodeId]: { d: 1, t: Date.now(), ...extra } } }, { merge: true });
}

// ---------- গাছের সাহায্যকারী ----------
export const kids = (nodes: LearnNode[], pid: string) => nodes.filter((n) => n.parentId === pid);

export function pathOf(nodes: LearnNode[], id: string): LearnNode[] {
  const map = new Map(nodes.map((n) => [n.id, n]));
  const out: LearnNode[] = [];
  let cur = map.get(id);
  let guard = 0;
  while (cur && guard++ < 50) { out.unshift(cur); cur = cur.parentId ? map.get(cur.parentId) : undefined; }
  return out;
}

export function descendants(nodes: LearnNode[], id: string): LearnNode[] {
  const out: LearnNode[] = [];
  const stack = [id];
  while (stack.length) {
    const p = stack.pop() as string;
    for (const n of nodes) if (n.parentId === p) { out.push(n); stack.push(n.id); }
  }
  return out;
}

// ---------- অ্যাক্সেস ----------
export function levelRank(levels: Level[], roleOrLevelId: string): number {
  if (roleOrLevelId === 'admin') return 9999;
  const l = levels.find((x) => x.id === roleOrLevelId);
  return l ? l.order : 0;
}
export function hasAccess(node: LearnNode, nodes: LearnNode[], levels: Level[], role: string): boolean {
  if (role === 'admin') return true;
  const my = levelRank(levels, role);
  for (const n of pathOf(nodes, node.id)) {
    if (n.access && n.access !== 'all') {
      const need = levels.find((x) => x.id === n.access);
      if (need && my < need.order) return false;
    }
  }
  return true;
}
export function accessLabel(node: LearnNode, levels: Level[]): string {
  if (!node.access || node.access === 'all') return '';
  return levels.find((x) => x.id === node.access)?.title || node.access;
}

// ---------- অগ্রগতি ----------
// ফোল্ডারের ভেতরের (দৃশ্যমান, অ্যাক্সেসযোগ্য) পাতা-নোডের মধ্যে কতটি সম্পন্ন
export function folderStats(nodes: LearnNode[], id: string, prog: Progress, levels: Level[], role: string) {
  let total = 0, done = 0;
  for (const n of descendants(nodes, id)) {
    if (n.type === 'folder' || n.hidden) continue;
    if (!hasAccess(n, nodes, levels, role)) continue;
    if (pathOf(nodes, n.id).some((p) => p.hidden)) continue;
    total++;
    if (prog[n.id]?.d) done++;
  }
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}
export function isDone(nodes: LearnNode[], n: LearnNode, prog: Progress, levels: Level[], role: string): boolean {
  if (n.type !== 'folder') return !!prog[n.id]?.d;
  const s = folderStats(nodes, n.id, prog, levels, role);
  return s.total > 0 && s.done === s.total;
}
// ক্রমানুসারে আনলক: আগের সব ভাই-নোড সম্পন্ন না হলে তালা
export function isLocked(nodes: LearnNode[], n: LearnNode, prog: Progress, levels: Level[], role: string): boolean {
  if (role === 'admin' || !n.parentId) return false;
  const parent = nodes.find((x) => x.id === n.parentId);
  if (!parent?.sequential) return false;
  const sib = kids(nodes, n.parentId).filter((x) => !x.hidden && hasAccess(x, nodes, levels, role));
  for (const s of sib) {
    if (s.id === n.id) break;
    if (!isDone(nodes, s, prog, levels, role)) return true;
  }
  return false;
}
