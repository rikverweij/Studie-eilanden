import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Wat Google en WhatsApp laten zien als iemand je site vindt of deelt
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Studie-eilanden: oefen je tentamens door een berg te beklimmen",
  description:
    "Gratis oefensite voor hbo-tentamens. Beklim per vak een 3D-berg met oefenvragen, flitskaarten, quizzen en een oefententamen met casussen. Begint met Kwaliteitsmanagement (KWA).",
  verification: { google: "PmTzrXbvhp66L3lbcr1iv0Ak4O7e7zK_vD7iTlbbjhc" },
  openGraph: {
    title: "Studie-eilanden",
    description: "Oefen je tentamenstof door een berg te beklimmen. Gratis, zonder account.",
    url: SITE_URL,
    siteName: "Studie-eilanden",
    locale: "nl_NL",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="nl"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
