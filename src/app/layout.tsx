import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "X AI 实时热榜 · 大模型与前沿 AI 帖子排行",
  description:
    "每小时自动刷新的 X（Twitter）大模型与泛 AI 热门帖子排行，覆盖综合热榜与 7 大基础模型厂商官方动态。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-[#f7f8fa] text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}
