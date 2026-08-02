import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "RSI Predictor", description: "تقييم مخاطر إصابات الإجهاد المتكرر للمبرمجين" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
