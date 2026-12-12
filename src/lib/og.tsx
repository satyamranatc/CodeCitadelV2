import { ImageResponse } from "next/og";

/** The picture shown when a page is shared on WhatsApp, LinkedIn or X. */
export const size = { width: 1200, height: 630 };
export const ogCard = (title: string, label: string) => new ImageResponse(
  <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#312e81", color: "#ffffff", padding: 72 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 22, fontSize: 36 }}>
      <svg width="64" height="64" viewBox="0 0 32 32"><rect width="32" height="32" rx="7.5" fill="#ffffff" /><path d="M5 5h4.8v3h3.8V5h4.8v3h3.8V5H27v8H13v6h4.7v2.6h4.7v2.7H27V27H5z" fill="#4f46e5" /></svg>CodeCitadel
    </div>
    <div style={{ display: "flex", fontSize: title.length > 44 ? 72 : 88, lineHeight: 1.08, letterSpacing: "-0.03em", maxWidth: 1000 }}>{title}</div>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, color: "#c7d2fe" }}><span>{label}</span><span>The Prime Step, Indore</span></div>
  </div>, size);
