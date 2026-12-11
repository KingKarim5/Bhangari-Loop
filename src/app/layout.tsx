import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Hind_Siliguri } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { ThemeScript } from "@/components/shell/ThemeScript";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-display-latin",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

const body = Hind_Siliguri({
  variable: "--font-body",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Bhangari Loop — fair prices for household scrap",
  description:
    "Snap or speak your scrap pile, see a fair price from an open rate board, book a pickup, and get a verified receipt. Collectors get explained, batched pickups.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4eee2" },
    { media: "(prefers-color-scheme: dark)", color: "#13110d" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <ThemeScript />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
