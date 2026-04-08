import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TrackingShell } from "@/lib/tracking";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lead Capture Template",
  description: "Reusable Next.js lead capture template with tracking, Supabase, Sheets, email, and WhatsApp workflows.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <TrackingShell />
        {children}
      </body>
    </html>
  );
}
