import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { DistrictProvider } from "@/components/district-provider";
import { Shell } from "@/components/shell";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "minga. – dein München von seiner schönsten Seite",
  description: "Kurz, lokal, positiv: gute Nachrichten, Stadtwunder und Momente aus deinem Viertel.",
  icons: { icon: "/logo.png", apple: "/logo.png" },
  appleWebApp: { capable: true, title: "minga.", statusBarStyle: "default" },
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
        <AuthProvider>
          <DistrictProvider>
            <Shell>{children}</Shell>
          </DistrictProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
