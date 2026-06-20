import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FollowUp AI — From visit note to patient action plan",
  description:
    "Extract tasks, reminders, and follow-up schedules from synthetic clinical visit notes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
