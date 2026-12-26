// হোমের প্রেয়ার সার্কেলের দুই পাশের ছোট বোতাম (অ্যাডমিন: settings/sideButtons)
import {
  BookOpen, Compass, Heart, Users, Video, ShoppingBag, MessageCircle, Star,
  Calendar, Mic, Gift, Clock, Search, Bell, HandHeart, GraduationCap, Sparkles,
  Home, Phone, Mail, MapPin, Camera, Image as ImageIcon, Music, Headphones, BookMarked, Library, Newspaper, Lightbulb,
  Shield, ShieldCheck, Flag, Globe, Link2, Share2, Download, Upload, FileText, Trophy, Award, Medal, Target, Zap, Sun, Moon,
  Coffee, Smile, ThumbsUp, Layers, Pencil, Settings, User, UserPlus, Wallet, CreditCard, Package, Truck, Tag, Bookmark,
  Lock, Key, HelpCircle, Info, Play, Radio, Tv, Briefcase, Calculator, Clipboard, ClipboardCheck, Flame, Leaf, Droplets,
  Wifi, Timer, Map as MapIcon, Navigation, Building, Plane, Car, Utensils, Baby, Cloud, Anchor, Hammer, Scale,
} from 'lucide-react';

export type SideBtn = { label: string; href: string; icon: string; custom?: string };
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
  home: { name: 'হোম', Icon: Home }, phone: { name: 'ফোন', Icon: Phone }, mail: { name: 'ইমেইল', Icon: Mail }, pin: { name: 'স্থান', Icon: MapPin },
  camera: { name: 'ক্যামেরা', Icon: Camera }, image: { name: 'ছবি', Icon: ImageIcon }, music: { name: 'সুর', Icon: Music }, phones: { name: 'হেডফোন', Icon: Headphones },
  bookmarked: { name: 'দোয়া / বুকমার্ক বই', Icon: BookMarked }, library: { name: 'লাইব্রেরি', Icon: Library }, news: { name: 'খবর', Icon: Newspaper }, idea: { name: 'আইডিয়া', Icon: Lightbulb },
  shield: { name: 'সুরক্ষা', Icon: Shield }, shieldok: { name: 'নিরাপদ', Icon: ShieldCheck }, flag: { name: 'লক্ষ্য', Icon: Flag }, globe: { name: 'বিশ্ব', Icon: Globe },
  link: { name: 'লিংক', Icon: Link2 }, share: { name: 'শেয়ার', Icon: Share2 }, download: { name: 'ডাউনলোড', Icon: Download }, upload: { name: 'আপলোড', Icon: Upload },
  file: { name: 'লেখা / ফাইল', Icon: FileText }, trophy: { name: 'ট্রফি', Icon: Trophy }, award: { name: 'পুরস্কার', Icon: Award }, medal: { name: 'মেডেল', Icon: Medal },
  target: { name: 'টার্গেট', Icon: Target }, zap: { name: 'শক্তি', Icon: Zap }, sun: { name: 'সূর্য', Icon: Sun }, moon: { name: 'চাঁদ', Icon: Moon },
  coffee: { name: 'চা/কফি', Icon: Coffee }, smile: { name: 'হাসি', Icon: Smile }, like: { name: 'লাইক', Icon: ThumbsUp }, layers: { name: 'স্তর', Icon: Layers },
  pen: { name: 'লেখা', Icon: Pencil }, settings: { name: 'সেটিংস', Icon: Settings }, user: { name: 'ব্যক্তি', Icon: User }, userplus: { name: 'নতুন সদস্য', Icon: UserPlus },
  wallet: { name: 'ওয়ালেট', Icon: Wallet }, card: { name: 'পেমেন্ট', Icon: CreditCard }, box: { name: 'প্যাকেজ', Icon: Package }, truck: { name: 'ডেলিভারি', Icon: Truck },
  tag: { name: 'ট্যাগ', Icon: Tag }, bookmark: { name: 'বুকমার্ক', Icon: Bookmark }, lock: { name: 'তালা', Icon: Lock }, key: { name: 'চাবি', Icon: Key },
  help: { name: 'সাহায্য', Icon: HelpCircle }, info: { name: 'তথ্য', Icon: Info }, play: { name: 'প্লে', Icon: Play }, radio: { name: 'রেডিও', Icon: Radio },
  tv: { name: 'টিভি', Icon: Tv }, bag: { name: 'ব্যবসা', Icon: Briefcase }, calc: { name: 'হিসাব / যাকাত', Icon: Calculator }, clip: { name: 'তালিকা', Icon: Clipboard },
  check: { name: 'চেকলিস্ট', Icon: ClipboardCheck }, flame: { name: 'আগুন', Icon: Flame }, leaf: { name: 'পাতা', Icon: Leaf }, drop: { name: 'পানি', Icon: Droplets },
  wifi: { name: 'অনলাইন', Icon: Wifi }, timer: { name: 'কাউন্টডাউন', Icon: Timer }, map: { name: 'মানচিত্র', Icon: MapIcon }, nav: { name: 'দিকনির্দেশ', Icon: Navigation },
  building: { name: 'ভবন / মাদ্রাসা', Icon: Building }, plane: { name: 'সফর / হজ্জ', Icon: Plane }, car: { name: 'গাড়ি', Icon: Car }, food: { name: 'খাবার', Icon: Utensils },
  baby: { name: 'শিশু', Icon: Baby }, cloud: { name: 'মেঘ', Icon: Cloud }, anchor: { name: 'নোঙর', Icon: Anchor }, hammer: { name: 'কাজ', Icon: Hammer }, scale: { name: 'ইনসাফ / মিযান', Icon: Scale },
};

export const DEFAULT_SIDE: SideConfig = {
  left: { label: 'রিপোর্টিং', href: '/shirq/report', icon: 'calendar' },
  right: { label: 'শির্ক ডিটেক্টর', href: '/shirq', icon: 'search' },
};

export const cleanCustom = (v: any): string => String(v ?? '').trim().slice(0, 6000);

export function mergeSide(d: any): SideConfig {
  const pick = (x: any, def: SideBtn): SideBtn => {
    if (!x || typeof x !== 'object') return def;
    return { label: String(x.label ?? ''), href: String(x.href ?? ''), icon: SIDE_ICONS[x.icon] ? x.icon : def.icon, ...(cleanCustom(x.custom) ? { custom: cleanCustom(x.custom) } : {}) };
  };
  return { left: pick(d?.left, DEFAULT_SIDE.left), right: pick(d?.right, DEFAULT_SIDE.right) };
}

// কাউন্টডাউন বারের নিচের বোতামসারি (অ্যাডমিন: settings/quickButtons) — প্রতি সারিতে ৪টি
export const MAX_QUICK = 24;
export function mergeQuick(d: any): SideBtn[] {
  const arr = Array.isArray(d?.items) ? d.items : [];
  return arr.slice(0, MAX_QUICK).map((x: any) => ({
    label: String(x?.label ?? ''), href: String(x?.href ?? ''), icon: SIDE_ICONS[x?.icon] ? x.icon : 'star', ...(cleanCustom(x?.custom) ? { custom: cleanCustom(x.custom) } : {}),
  })).filter((b: SideBtn) => b.label.trim() || b.href.trim());
}
