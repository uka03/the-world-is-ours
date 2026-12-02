import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "The World Is Ours",
  description: "195 Countries. 10 Years. One Lifetime of Memories.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#101C2C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
