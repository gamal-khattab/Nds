import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NDS Technology | Digital Solutions",
  description: "Technology, software and digital transformation solutions across Saudi Arabia and Egypt."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
