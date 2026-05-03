import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { FarmProvider } from "@/src/components/farm-provider";
import { LayoutHeader } from "@/src/components/layout-header";
import { NavShell } from "@/src/components/nav-shell";
import { ChatWidget } from "@/src/components/chat-widget";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FarmGideon AI",
  description: "AI-first smart command center for modern farms",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f8f9fa] text-[#1b4332]">
        <FarmProvider>
          <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-4 p-4 lg:flex-row">
            <NavShell />
            <main className="flex-1 rounded-[24px] border border-white/40 bg-[rgba(255,255,255,0.72)] p-5 shadow-sm backdrop-blur-md">
              <LayoutHeader />
              {children}
            </main>
          </div>
          <ChatWidget />
        </FarmProvider>
      </body>
    </html>
  );
}
