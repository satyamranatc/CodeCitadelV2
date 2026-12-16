import "server-only";
import { ImageResponse } from "next/og";

export const CARD = { width: 1080, height: 1080 };
/** A picture we draw ourselves, so nobody's photo is borrowed: the idea and the three things to remember about it. */
export async function drawCard(title: string, points: string[]) {
  const picture = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#eef2ff", color: "#0f172a", padding: 76 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", fontSize: title.length > 34 ? 68 : 84, lineHeight: 1.06, letterSpacing: "-0.035em", fontWeight: 700, maxWidth: 700 }}>{title}</div>
        <svg width="170" height="170" viewBox="0 0 96 96"><path d="M48 22V7" stroke="#4338ca" strokeWidth="3" /><path d="M49.5 7.5h17l-5 5.5 5 5.5h-17z" fill="#f59e0b" /><path d="M20 87V31a4 4 0 0 1 4-4h6v7h9v-7h18v7h9v-7h6a4 4 0 0 1 4 4v56z" fill="#4f46e5" /><path d="M40 87V76a8 8 0 0 1 16 0v11z" fill="#4338ca" /><circle cx="36" cy="49" r="3.6" fill="#fff" /><circle cx="60" cy="49" r="3.6" fill="#fff" /><path d="M42 57q6 5 12 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" /></svg>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>{points.map((p, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 30, background: "#ffffff", borderRadius: 32, padding: "32px 36px" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 72, height: 72, borderRadius: 36, background: "#4f46e5", color: "#ffffff", fontSize: 38, flexShrink: 0 }}>{i + 1}</div><div style={{ display: "flex", fontSize: 40, lineHeight: 1.25, maxWidth: 760 }}>{p}</div></div>))}</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#4338ca" }}><span>Aethria AI</span><span>codecitadel.in</span></div>
    </div>, CARD);
  return Buffer.from(await picture.arrayBuffer());
}
