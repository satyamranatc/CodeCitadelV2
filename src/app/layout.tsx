import type { Metadata, Viewport } from "next";
import { Anek_Latin, Spline_Sans_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Toaster } from "sonner";
import { PageMotion } from "@/components/page-motion";
import { AUTHOR, DESCRIPTION, SITE_NAME } from "@/lib/site";
import "./globals.css";

const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek" });
const code = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-code" });

/** Private unless a page says otherwise: only the (public) layout switches indexing on, so a new signed-in page can't end up in Google by accident. */
export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_BASE_URL ?? "http://localhost:3000"),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  appleWebApp: { capable: true, title: "CodeCitadel", statusBarStyle: "default" },
  description: DESCRIPTION,
  applicationName: "CodeCitadel",
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  publisher: "The Prime Step",
  robots: { index: false, follow: true },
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
        <SpeedInsights />
        <Toaster position="top-center" mobileOffset={{ top: "calc(env(safe-area-inset-top) + 4rem)" }} toastOptions={{ style: { background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-anek)", fontSize: "0.9375rem" } }} />
      </body>
    </html>
  );
}
