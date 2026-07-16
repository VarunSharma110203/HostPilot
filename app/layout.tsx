import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HostPilot — Party Planner",
  description: "Plan a party menu across Swiggy Food, Instamart, and home cooking. Multi-event dashboard with Swiggy MCP integration.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
