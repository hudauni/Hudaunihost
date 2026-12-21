import type { Metadata, Viewport } from "next";
import { Inter, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import CapacitorAppListener from "@/components/CapacitorAppListener";
import JoinDialog from "@/components/JoinDialog";
import ThemeApplier from "@/components/ThemeApplier";
import BootHider from "@/components/BootHider";
import ApkUpdateNotice from "@/components/ApkUpdateNotice";

// শুরুর লোডিং পর্দা: পেজের স্ক্রিপ্ট আসার আগেই দেখা যায়; ধীর নেটে বার্তা ও পুনরায় চেষ্টার বোতাম আসে
const BOOT_HTML = `<style>#huda-boot{position:fixed;inset:0;z-index:9999;background:#001a1a;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .3s;font-family:sans-serif;color:#fff;text-align:center;padding:24px}#huda-boot .rg{width:54px;height:54px;border-radius:50%;border:4px solid rgba(255,255,255,.12);border-top-color:#f1d78a;animation:hbspin 1s linear infinite;margin-bottom:18px}@keyframes hbspin{to{transform:rotate(360deg)}}#huda-boot .nm{font-size:24px;font-weight:700;font-style:italic;font-family:serif}#huda-boot .nm i{color:#22d3ee}#huda-boot .ld{font-size:14px;margin-top:6px;opacity:.7}#huda-boot .sl{opacity:0;transition:opacity .5s;margin-top:18px;font-size:13px;color:#fde68a;max-width:280px;line-height:1.5}#huda-boot button{display:none;margin-top:14px;background:#10b981;color:#fff;border:0;border-radius:22px;padding:10px 22px;font-size:14px}</style><div class="rg"></div><div class="nm">Huda <i>Uni</i></div><div class="ld">লোড হচ্ছে…</div><div class="sl" id="huda-boot-slow">নেটওয়ার্ক ধীর মনে হচ্ছে, একটু অপেক্ষা করুন…<br><button id="huda-boot-btn" onclick="location.reload()">আবার চেষ্টা করুন</button></div>`;
const BOOT_JS = `setTimeout(function(){var e=document.getElementById("huda-boot-slow");if(e)e.style.opacity=1},7000);setTimeout(function(){var b=document.getElementById("huda-boot-btn");if(b)b.style.display="inline-block"},20000);`;

const inter = Inter({ subsets: ["latin"] });
const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind-siliguri"
});

export const viewport: Viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Huda Uni - Islamic Uni Platform",
  description: "A professional platform for Islamic education and services",
  manifest: "/manifest.json",
  icons: {
    icon: "/images/favicon.ico",
    apple: "/icon-192x192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Huda Uni",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <body
        className={`${inter.className} ${hindSiliguri.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <div id="huda-boot" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: BOOT_HTML }} />
        <script dangerouslySetInnerHTML={{ __html: BOOT_JS }} />
        <AuthProvider>
          <BootHider />
          <ApkUpdateNotice />
          <CapacitorAppListener />
          <JoinDialog />
          <ThemeApplier />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
