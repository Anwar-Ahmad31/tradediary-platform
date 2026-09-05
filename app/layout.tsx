import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/components/providers/query-provider";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TradeDiary — AI Powered Trading Journal",
  description:
    "Journal every trade, improve your psychology, and build consistency with AI-powered coaching.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Dark is the default (see globals.css) — only .light overrides it, so a
  // missing/invalid cookie value falls back to dark rather than crashing.
  const theme: Theme = cookies().get(THEME_COOKIE)?.value === "light" ? "light" : "dark";

  return (
    <html lang="en" className={theme}>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
