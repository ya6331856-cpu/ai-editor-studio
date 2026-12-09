import type { Metadata, Viewport } from "next";
import "./globals.css";
import OnboardingGate from "@/components/onboarding-gate";

export const metadata: Metadata = {
  title: "BizBridge — Discover local businesses with confidence",
  description:
    "Explore local businesses, compare services and connect only when you choose. Free basic business listings with a privacy-first experience.",
  applicationName: "BizBridge",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f8f6",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}<OnboardingGate /></body>
    </html>
  );
}
