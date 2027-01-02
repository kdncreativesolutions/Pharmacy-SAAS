import type { Metadata } from "next";
import DisableInspect from "@/components/DisableInspect";
import "./globals.css";

export const metadata: Metadata = {
  title: "DawaUP — Dynamic FSDA Pharmacy Compliance SaaS",
  description:
    "Dynamic multi-tenant public disclosure websites, Counter QR standees, and weekly stock portals for Uttar Pradesh retail medical stores and hospital pharmacies.",
  icons: {
    icon: [{ url: "/dawaup-favicon.png", type: "image/png" }],
    shortcut: "/dawaup-favicon.png",
    apple: "/dawaup-favicon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <link
            rel="preconnect"
            href={process.env.NEXT_PUBLIC_SUPABASE_URL}
            crossOrigin="anonymous"
          />
        )}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased min-h-screen flex flex-col">
        <DisableInspect />
        {children}
      </body>
    </html>
  );
}
