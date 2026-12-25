import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ghoshna: try the announcement before the crowd hears it", template: "%s · Ghoshna" },
  description:
    "Say your announcement to a simulated crowd in your own pandal, station or fair. See what a thousand people would do, and get words that keep them safe, in their languages.",
};

export const viewport: Viewport = { themeColor: "#171611" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="flex min-h-screen flex-col">
        <main id="main" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}
