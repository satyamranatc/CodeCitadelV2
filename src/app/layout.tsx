import type { Metadata, Viewport } from "next";
import { Anek_Latin, Spline_Sans_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { PageMotion } from "@/components/page-motion";
import { AUTHOR, DESCRIPTION } from "@/lib/site";
import "./globals.css";

const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek" });
const code = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-code" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_BASE_URL ?? "http://localhost:3000"),
  title: { default: "CodeCitadel by The Prime Step", template: "%s | CodeCitadel" },
  appleWebApp: { capable: true, title: "CodeCitadel", statusBarStyle: "default" },
  description: DESCRIPTION,
  applicationName: "CodeCitadel",
  keywords: ["CodeCitadel", "The Prime Step", "computer classes Indore", "online classroom", "online exams", "coding exams", "student certificates", "certificate verification", "Satyam Rana", "satyamrana"],
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  publisher: "The Prime Step",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "CodeCitadel", locale: "en_IN", title: "CodeCitadel by The Prime Step", description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: "CodeCitadel by The Prime Step", description: DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
};
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Runs before paint so a saved dark preference never flashes white.
const themeScript = `try{if(localStorage.theme==="dark"){document.documentElement.classList.add("dark");addEventListener("DOMContentLoaded",function(){document.querySelector("meta[name=theme-color]").content="#000000"})}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${anek.variable} ${code.variable} antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-dvh">
        <PageMotion>{children}</PageMotion>
        <Toaster position="top-center" mobileOffset={{ top: "calc(env(safe-area-inset-top) + 4rem)" }} toastOptions={{ style: { background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-anek)", fontSize: "0.9375rem" } }} />
      </body>
    </html>
  );
}
