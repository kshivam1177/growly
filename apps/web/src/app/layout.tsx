import type { Metadata } from "next";
import "./globals.css";
import { fontVariableClassNames } from "@/fonts";

export const metadata: Metadata = {
  title: "Growly",
  description: "Branded websites for local beauty parlours.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariableClassNames}>
      <body>{children}</body>
    </html>
  );
}
