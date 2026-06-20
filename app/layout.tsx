import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CLINICA — Clinical EMR Dashboard",
  description:
    "CLINICA clinician dashboard for visit notes, follow-up plans, labs, and patient communication.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
