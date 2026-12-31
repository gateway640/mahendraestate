import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sri Mahendra Estates – Turangi NH-216, Kakinada | 3D Digital Twin",
  description:
    "KAUDA Approved (L.P.No. 4/2026/1104) & AP RERA interactive 3D residential plotted layout and DMOCE Infrastructure villas in Turangi, NH-216 Highway, Kakinada Rural. Contact: 8332955888, 7989867343, 6303607116.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0e131b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="font-[family-name:var(--font-inter)] bg-[#0e131b] text-[#f4f6f9] overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}
