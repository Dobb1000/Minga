import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { DistrictProvider } from "@/components/district-provider";
import { InstallGate } from "@/components/install-gate";
import { Shell } from "@/components/shell";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "minga. – dein München von seiner schönsten Seite",
  description: "Kurz, lokal, positiv: gute Nachrichten, Stadtwunder und Momente aus deinem Viertel.",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "minga.", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // ältere iOS-Versionen brauchen das klassische Tag für den Vollbild-Modus
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#F3F5F8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${inter.variable} ${bricolage.variable} antialiased`}>
      <body>
        <InstallGate>
          <AuthProvider>
            <DistrictProvider>
              <Shell>{children}</Shell>
            </DistrictProvider>
          </AuthProvider>
        </InstallGate>
      </body>
    </html>
  );
}
