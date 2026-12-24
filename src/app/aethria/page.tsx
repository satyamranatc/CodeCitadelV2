import type { Metadata } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { AethriaAr } from "@/components/aethria-ar";
import { lanAddresses } from "@/lib/lan";
import { seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

const PATH = "/aethria";
export const metadata: Metadata = { ...seo({ path: PATH, title: "Meet Aethria in your room", description: "Open your phone's camera and Aethria, CodeCitadel's little crystal friend, steps out of your floor. Carry it, resize it and dance with it. No app needed." }), robots: { index: true, follow: true } };

/** The live site's address. While developing it is this computer's own on the network, so a phone on the same Wi-Fi opens what you are working on. */
async function address() {
  const ip = process.env.NODE_ENV === "development" ? lanAddresses()[0] : undefined; if (!ip) return `${SITE_URL}${PATH}`;
  const h = await headers(), port = h.get("host")?.split(":")[1] ?? "3000"; return `${h.get("x-forwarded-proto") ?? "http"}://${ip}:${port}${PATH}`;
}

/** The same for everybody, so it comes from the CDN. The code is for people on a computer, whose phone has the camera. */
export default async function Page() {
  return <AethriaAr qr={await QRCode.toString(await address(), { type: "svg", margin: 0, color: { dark: "#312e81", light: "#ffffff" } })} />;
}
