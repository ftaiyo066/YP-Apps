import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "モデル事務所管理",
  description: "顧客・売上・在庫管理 MVP",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
