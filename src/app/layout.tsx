import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "Mohamed Ayman, AI and full-stack engineer",
  description:
    "AI and full-stack engineer in Cairo. Research-grade models, and the web, mobile and backend products that ship them.",
  keywords: [
    "Mohamed Ayman",
    "Mohamed Ayman Badr",
    "AI engineer",
    "Full-stack engineer",
    "LLM agents",
    "Graph neural networks",
    "Next.js",
    "React Native",
    ".NET",
    "Cairo",
  ],
  authors: [{ name: "Mohamed Ayman Badr" }],
  openGraph: {
    title: "Mohamed Ayman, AI and full-stack engineer",
    description: "Research-grade models and the products that ship them.",
    type: "website",
    url: "https://mohamedbadrportfolio.vercel.app",
  },
};

export const viewport: Viewport = {
  themeColor: "#e8eaec",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SmoothScroll />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
