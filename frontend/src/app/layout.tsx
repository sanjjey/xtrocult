import type { Metadata } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { ClientOnly } from "@/components/ClientOnly";
import { Navbar } from "@/components/Navbar";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Xtrocult — Project-First Creative Collaboration",
  description:
    "Where emerging creative minds find the people they need to bring their ideas to life — starting with Chennai's independent filmmaking community.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased" suppressHydrationWarning>
        <AuthProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
          <ClientOnly>
            <AiAssistantWidget />
          </ClientOnly>
        </AuthProvider>
      </body>
    </html>
  );
}
