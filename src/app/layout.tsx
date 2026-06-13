import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Hospital Voice Receptionist",
  description: "Browser-based AI hospital receptionist using Gemini voice flow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}