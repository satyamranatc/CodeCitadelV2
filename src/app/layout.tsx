import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { LOOK_SCRIPT } from "@/lib/reading-look";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Visits } from "@/components/visits";
import { AethriaHome } from "@/components/aethria-home";
import { Eyes } from "@/components/eyes";
import { OutOfDate } from "@/components/out-of-date";
import { LiveDock } from "@/components/live-dock";
import { PageMotion } from "@/components/page-motion";
import { PresenceBeat } from "@/components/presence-beat";
import { Toasts } from "@/components/toasts";
import { AUTHOR, DESCRIPTION, SITE_NAME } from "@/lib/site";
import "./globals.css";

/**
 * Google's own files of Anek Latin and Spline Sans Mono (both OFL), cut down to the weights (400 to 700) and widths (94% to 114%)
 * used here: about a quarter lighter. The rupee sign has a 1 KB file of its own, because Google keeps it in an 82 KB one.
 * The code font is only fetched by pages that show code. The stand-ins shown until a font arrives are in globals.css.
 */
const anek = localFont({ src: "./fonts/anek.woff2", weight: "400 700", declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }, { prop: "font-stretch", value: "94% 114%" }], adjustFontFallback: false, variable: "--font-anek" });
const anekRupee = localFont({ src: "./fonts/anek-rupee.woff2", weight: "400 700", declarations: [{ prop: "unicode-range", value: "U+20B9" }], adjustFontFallback: false, preload: false, variable: "--font-anek-rupee" });
const code = localFont({ src: "./fonts/code.woff2", weight: "400 700", declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }], adjustFontFallback: false, preload: false, variable: "--font-code" });
const codeRupee = localFont({ src: "./fonts/code-rupee.woff2", weight: "400 700", declarations: [{ prop: "unicode-range", value: "U+20B9" }], adjustFontFallback: false, preload: false, variable: "--font-code-rupee" });

/** One limit for every page, so they all live in one server function. With different limits each kind got its own, and whoever came first waited for it to start. AI drafts need most of it. */
export const maxDuration = 60;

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
    <html lang="en-IN" className={`${anek.variable} ${anekRupee.variable} ${code.variable} ${codeRupee.variable} antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript + LOOK_SCRIPT }} /></head>
      <body className="min-h-dvh">
        <PageMotion>{children}</PageMotion>
        <OutOfDate />
        <LiveDock />
        <Eyes />
        <AethriaHome />
        <PresenceBeat /><SpeedInsights /><Visits />
        <Toasts />
      </body>
    </html>
  );
}
