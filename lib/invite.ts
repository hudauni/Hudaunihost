// ইনভাইটেশন মেসেজের নমুনা ও সাধারণ কাজ (অ্যাডমিন পাতা ও শেয়ার বোতাম দুটোই ব্যবহার করবে)
export const DEFAULT_APP_LINK = 'https://hudaunihost.hudauni819.workers.dev/Huda_Uni.apk';

export const DEMO_MESSAGE = `আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহি।

আপনি কি ইসলামকে সঠিকভাবে জানতে ও শিখতে চান? হুদা ইউনি একটি অনলাইন ইসলামিক ওপেন স্কুল। এখানে কুরআন ও দ্বীনি শিক্ষার ক্লাস, প্রশ্নোত্তর এবং নিয়মিত অনুশীলনের ব্যবস্থা আছে।

✅ আমাদের হোয়াটসঅ্যাপ গ্রুপে যুক্ত হোন:
{WHATSAPP_LINK}

✅ অ্যাপটি ইনস্টল করুন:
{APP_LINK}

আল্লাহ আমাদের সবাইকে হেদায়াতের পথে চলার তাওফীক দান করুন। আমীন।`;

export function fillInviteMessage(message: string, whatsappLink: string, appLink: string) {
  return (message || '')
    .split('{WHATSAPP_LINK}').join(whatsappLink || '(হোয়াটসঅ্যাপ গ্রুপের লিংক)')
    .split('{APP_LINK}').join(appLink || DEFAULT_APP_LINK);
}
