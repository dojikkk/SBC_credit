import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Scene } from "@/components/Scene";
import { EVENT_TITLE } from "@/lib/config";
import "./globals.css";

const galmuri = localFont({
  src: [
    { path: "./fonts/Galmuri11.woff2", weight: "400" },
    { path: "./fonts/Galmuri11-Bold.woff2", weight: "700" },
  ],
  variable: "--font-galmuri",
  display: "swap",
});

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: EVENT_TITLE,
  description: "올해를 빛낸 상 18개의 주인공을 뽑아주세요.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#141A3F" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={galmuri.variable}>
      <body>
        <Scene />
        {children}
      </body>
    </html>
  );
}
