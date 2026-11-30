import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QRSafe - Private QR Identity, Lost & Found and Family Safety",
  description:
    "Your identity. Your belongings. Your control. Smart QR identities with privacy-first lost & found, emergency profiles and family safety.",
  keywords: ["QR identity", "lost and found", "family safety", "emergency profile", "privacy"],
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {/* Replays the stored marketing theme before first paint (no flash).
            zustand persist stores {"state":{"theme":"night"},...} in
            localStorage under `qrsafe-theme`. */}
        <Script id="fx-theme-boot" strategy="beforeInteractive">
          {`try{if((localStorage.getItem('qrsafe-theme')||'').indexOf('night')>-1)document.documentElement.classList.add('fx-mode')}catch(e){}`}
        </Script>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
