// হোমের প্রেয়ার সার্কেলের দুই পাশের ছোট বোতাম (অ্যাডমিন: settings/sideButtons)
import {
  BookOpen, Compass, Heart, Users, Video, ShoppingBag, MessageCircle, Star,
  Calendar, Mic, Gift, Clock, Search, Bell, HandHeart, GraduationCap, Sparkles,
} from 'lucide-react';

export type SideBtn = { label: string; href: string; icon: string };
export type SideConfig = { left: SideBtn; right: SideBtn };

export const SIDE_ICONS: Record<string, { name: string; Icon: any }> = {
  book: { name: 'বই / কুরআন', Icon: BookOpen },
  compass: { name: 'কিবলা / দিক', Icon: Compass },
  clock: { name: 'সময়', Icon: Clock },
  heart: { name: 'হৃদয়', Icon: Heart },
  users: { name: 'মানুষ / গ্রুপ', Icon: Users },
  video: { name: 'ভিডিও / ক্লাস', Icon: Video },
  shop: { name: 'দোকান', Icon: ShoppingBag },
  chat: { name: 'যোগাযোগ', Icon: MessageCircle },
  star: { name: 'তারা', Icon: Star },
  calendar: { name: 'ক্যালেন্ডার', Icon: Calendar },
  mic: { name: 'অডিও', Icon: Mic },
  gift: { name: 'উপহার / সাদাকা', Icon: Gift },
  search: { name: 'খোঁজ / ডিটেক্টর', Icon: Search },
  bell: { name: 'নোটিফিকেশন', Icon: Bell },
  hand: { name: 'দান / সহায়তা', Icon: HandHeart },
  cap: { name: 'শিক্ষা', Icon: GraduationCap },
  spark: { name: 'বিশেষ', Icon: Sparkles },
};

export const DEFAULT_SIDE: SideConfig = {
  left: { label: 'রিপোর্টিং', href: '/shirq/report', icon: 'calendar' },
  right: { label: 'শির্ক ডিটেক্টর', href: '/shirq', icon: 'search' },
};

export function mergeSide(d: any): SideConfig {
  const pick = (x: any, def: SideBtn): SideBtn => {
    if (!x || typeof x !== 'object') return def;
    return { label: String(x.label ?? ''), href: String(x.href ?? ''), icon: SIDE_ICONS[x.icon] ? x.icon : def.icon };
  };
  return { left: pick(d?.left, DEFAULT_SIDE.left), right: pick(d?.right, DEFAULT_SIDE.right) };
}

// কাউন্টডাউন বারের নিচের বোতামসারি (অ্যাডমিন: settings/quickButtons) — প্রতি সারিতে ৪টি
export const MAX_QUICK = 24;
export function mergeQuick(d: any): SideBtn[] {
  const arr = Array.isArray(d?.items) ? d.items : [];
  return arr.slice(0, MAX_QUICK).map((x: any) => ({
    label: String(x?.label ?? ''), href: String(x?.href ?? ''), icon: SIDE_ICONS[x?.icon] ? x.icon : 'star',
  })).filter((b: SideBtn) => b.label.trim() || b.href.trim());
}
