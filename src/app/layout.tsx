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
            localStorage under `qrsafe-theme`. DEFAULT is the night-glass FX
            theme (presentation look) - fx-mode is only skipped when the
            visitor explicitly chose the clean white theme. */}
        <Script id="fx-theme-boot" strategy="beforeInteractive">
          {`try{var t=localStorage.getItem('qrsafe-theme')||'';document.documentElement.classList.toggle('fx-mode',t.indexOf('"light"')===-1)}catch(e){}`}
        </Script>
        {/* Device auto-detection BEFORE first paint: the site recognises
            phone / tablet / PC immediately and mirrors it to
            <html data-device="..."> so every view can serve the right layout
            and effect budget from the very first frame (Amazon/Flipkart-style
            compact product grids on phones, full 3D on desktop). */}
        <Script id="fx-device-boot" strategy="beforeInteractive">
          {`try{(function(){var ua=navigator.userAgent||'';var w=window.innerWidth||1024;var coarse=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;var m=/Android|iPhone|iPod|Opera Mini|IEMobile|Mobile/i.test(ua);var t=/iPad|Tablet|PlayBook|Silk/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua));var kind=(w<768||(coarse&&m))?'mobile':(w<1024||(coarse&&t))?'tablet':'desktop';document.documentElement.dataset.device=kind;})();}catch(e){}`}
        </Script>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
