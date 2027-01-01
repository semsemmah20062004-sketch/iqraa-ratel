import type { Metadata, Viewport } from "next";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "اقرأ ورتّل | تعليم التلاوة وأحكام التجويد أونلاين مع ريهام السنباطي",
    template: "%s | اقرأ ورتّل",
  },
  description: SITE.description,
  applicationName: "اقرأ ورتّل",
  verification: { google: "QlblroR7Mhf1OyT2qIKY0OVF1-Kc6AV9dMuiwVH-Y6c" },
  icons: { icon: "/icon.svg" },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: "اقرأ ورتّل",
    title: "اقرأ ورتّل | تعليم التلاوة وأحكام التجويد أونلاين",
    description: SITE.description,
    url: SITE.url,
  },
  twitter: { card: "summary", title: "اقرأ ورتّل", description: SITE.description },
};

export const viewport: Viewport = { themeColor: "#0a2a21", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
