import type { Metadata, Viewport } from "next";
import "./globals.css";
import AssistantShortcut from "./assistant/AssistantShortcut";

const siteTitle = "FutureNet Social — Your world, connected";
const siteDescription =
  "A simpler social space for sharing ideas, discovering creators, and creating together.";

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  applicationName: "FutureNet Social",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FutureNet",
  },
  openGraph: {
    type: "website",
    siteName: "FutureNet Social",
    title: siteTitle,
    description: siteDescription,
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: siteTitle,
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}<AssistantShortcut /></body>
    </html>
  );
}
