import type { Metadata, Viewport } from "next";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import FeedbackButton from "@/components/FeedbackButton";

export const metadata: Metadata = {
  title: "문화생활 메이트",
  description: "뭘 볼지 고민부터 후기까지, 나만의 문화생활 메이트",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#5b3fd6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap"
        />
      </head>
      <body className="antialiased">
        <div className="relative mx-auto min-h-screen max-w-[480px] bg-paper shadow-[0_0_0_1px_#ece9f4]">
          <main className="pb-28">{children}</main>
          <FeedbackButton />
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
