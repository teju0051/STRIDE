import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import GlobalLoader from "./components/GlobalLoader";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "STRIDE — Student Academic Support & Performance Analysis",
  description:
    "Explainable rule-based academic analytics to help faculty identify and support at-risk students early.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased bg-[#09090B] text-white font-sans">
        <GlobalLoader />
        {children}
      </body>
    </html>
  );
}
