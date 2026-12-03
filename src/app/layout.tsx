import type { Metadata } from "next";
import "./globals.css";
import { CampusCareProvider } from "@/store";

export const metadata: Metadata = {
  title: "CampusCare - Student Complaint Portal",
  description:
    "Integrated student complaint and campus aspiration service built with Next.js, TypeScript, Supabase, and CSS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <CampusCareProvider>{children}</CampusCareProvider>
      </body>
    </html>
  );
}
