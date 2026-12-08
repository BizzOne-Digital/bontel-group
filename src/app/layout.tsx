import type { Metadata, Viewport } from "next";
import { Exo_2, Inter, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { getSettings } from "@/services/content";
import { siteUrl } from "@/utils";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-manrope", display: "swap" });
const exo = Exo_2({
  subsets: ["latin"],
  weight: ["800", "900"],
  style: ["italic", "normal"],
  variable: "--font-exo",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: s.seo.defaultTitle, template: s.seo.titleTemplate },
    description: s.seo.description,
    applicationName: "FindYourParts",
    openGraph: {
      type: "website",
      siteName: "FindYourParts by Bontel Group",
      images: [{ url: s.seo.ogImage, width: 1200, height: 630 }],
      locale: "en_CA",
    },
    twitter: { card: "summary_large_image" },
    icons: s.brand.faviconUrl ? { icon: s.brand.faviconUrl } : undefined,
  };
}

export const viewport: Viewport = { themeColor: "#071625" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-CA" className={`${inter.variable} ${manrope.variable} ${exo.variable}`}>
      <body>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
