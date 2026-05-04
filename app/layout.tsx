import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HostPilot",
  description: "Plan a party menu across ordering, cooking, groceries, and hosting prep."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
