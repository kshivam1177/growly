import type { Metadata } from "next";
import "./globals.css";
import { fontVariableClassNames } from "@/config/fonts";
import { APP_CONFIG } from "@/config";

export const metadata: Metadata = {
  title: APP_CONFIG.name,
  description: APP_CONFIG.tagline,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariableClassNames}>
      <body>{children}</body>
    </html>
  );
}
