import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "香港藝文活動通 · EventPulse HK",
  description:
    "康樂及文化事務署即時文化節目一覽：音樂、展覽、戲劇、舞蹈、戲曲、電影與親子節目，按日期、地區、場地篩選，附場地地圖及 .ics 日曆匯出。Live LCSD cultural programmes across Hong Kong's 18 districts.",
  applicationName: "EventPulse HK",
  keywords: [
    "香港",
    "文化節目",
    "康文署",
    "LCSD",
    "展覽",
    "音樂會",
    "Hong Kong",
    "cultural programmes",
    "events",
  ],
  authors: [{ name: "Jacky", url: "https://github.com/jackyson123" }],
  openGraph: {
    title: "香港藝文活動通 · EventPulse HK",
    description: "全港十八區康文署文化節目，一個週末就可以出發。",
    type: "website",
    locale: "zh_HK",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF8F5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-HK">
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
