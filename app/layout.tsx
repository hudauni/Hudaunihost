import type { Metadata, Viewport } from "next";
import { Inter, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import CapacitorAppListener from "@/components/CapacitorAppListener";
import JoinDialog from "@/components/JoinDialog";
import ThemeApplier from "@/components/ThemeApplier";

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
        <AuthProvider>
          <CapacitorAppListener />
          <JoinDialog />
          <ThemeApplier />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
