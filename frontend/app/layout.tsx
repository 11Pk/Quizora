import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quizora — your exam, your way",
  description:
    "Create thoughtful, exam-ready questions from your study material and past papers.",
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
