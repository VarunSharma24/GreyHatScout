import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Background from "@/component/Background";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "Grey Hat Scout",
    template: "%s | Grey Hat Scout",
  },
  description:
    "AI-powered security intelligence platform for analyzing application code, identifying security findings, and helping developers understand and fix vulnerabilities.",
  applicationName: "Grey Hat Scout",
  keywords: [
    "Grey Hat Scout",
    "GreyHatZ",
    "AI security",
    "security analysis",
    "application security",
    "code security",
    "vulnerability analysis",
    "AI code analysis",
  ],
  authors: [
    {
      name: "Varun Sharma",
    },
  ],
  creator: "GreyHatZ",
  publisher: "GreyHatZ",
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen font-sans antialiased transition-colors duration-200">
        <Providers>
          <Background />

          <div className="relative z-10 min-h-screen">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
