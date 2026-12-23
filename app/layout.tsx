import type { Metadata, Viewport } from "next";
import { Inter, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import CapacitorAppListener from "@/components/CapacitorAppListener";
import JoinDialog from "@/components/JoinDialog";
import ThemeApplier from "@/components/ThemeApplier";
import BootHider from "@/components/BootHider";
import ApkUpdateNotice from "@/components/ApkUpdateNotice";
import OfflineGuard from "@/components/OfflineGuard";
import PageVault from "@/components/PageVault";
import OfflinePack from "@/components/OfflinePack";
import OfflineSync from "@/components/OfflineSync";
import { LOADER_CSS, LOADER_MARKUP } from "@/lib/loaderCss";

// শুরুর লোডিং পর্দা: পেজের স্ক্রিপ্ট আসার আগেই দেখা যায়; ধীর নেটে বার্তা ও পুনরায় চেষ্টার বোতাম আসে
const BOOT_HTML = `<style>${LOADER_CSS}#huda-boot{position:fixed;inset:0;z-index:9999;background:radial-gradient(ellipse at 50% 38%,#023c3c 0%,#001a1a 62%,#000d0d 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .3s;font-family:sans-serif;color:#fff;text-align:center;padding:24px;overflow:hidden}#huda-boot .hl-st{position:fixed;inset:0}#huda-boot .sl{opacity:0;transition:opacity .5s;margin-top:16px;font-size:13px;color:#fde68a;max-width:280px;line-height:1.5}#huda-boot button{display:none;margin-top:14px;background:#10b981;color:#fff;border:0;border-radius:22px;padding:10px 22px;font-size:14px}</style>${LOADER_MARKUP}<div class="sl" id="huda-boot-slow">নেটওয়ার্ক ধীর মনে হচ্ছে, একটু অপেক্ষা করুন…<br><button id="huda-boot-btn" onclick="location.reload()">আবার চেষ্টা করুন</button></div>`;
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
          <OfflineGuard />
          <PageVault />
          <OfflinePack />
          <OfflineSync />
          <CapacitorAppListener />
          <JoinDialog />
          <ThemeApplier />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
