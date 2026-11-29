import type { Metadata } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/alexandria";
import "@fontsource-variable/manrope";
import "./globals.css";
import { themeScript } from "@/lib/theme";

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_SITE_URL
    ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL) }
    : {}),
  title: "NDS Technology | Digital Solutions",
  description: "Technology, software and digital transformation solutions across Saudi Arabia and Egypt.",
  openGraph: {
    type: "website",
    siteName: "NDS Technology",
    title: "NDS Technology | Digital Solutions",
    description: "Technology, software and digital transformation solutions across Saudi Arabia and Egypt."
  },
  twitter: {
    card: "summary",
    title: "NDS Technology | Digital Solutions",
    description: "Technology, software and digital transformation solutions across Saudi Arabia and Egypt."
  }
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-nds-locale") === "ar" ? "ar" : "en";
  const direction = locale === "ar" ? "rtl" : "ltr";

  return (
    <html lang={locale} dir={direction} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
