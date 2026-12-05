import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { AuthProvider } from "@/components/providers/AuthProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "voidAuth — Script Protection & Key Management",
  description: "Premium obfuscation, HWID-locked key generation, and ad-reward monetization.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable} dark`}>
      <body className="bg-[#050505] text-zinc-200 antialiased font-sans min-h-screen selection:bg-indigo-500/30">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
