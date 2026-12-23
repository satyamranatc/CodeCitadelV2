export interface Photo { data: string; width: number; height: number; url: string }
/** Shrinks the photo here, in the browser. That also strips the location and camera details phones store in it. */
export async function shrink(file: File, most = 1280, bytes = 190_000): Promise<Photo> {
  const src = await createImageBitmap(file), canvas = document.createElement("canvas");
  let side = most, quality = 0.82;
  for (let i = 0; i < 8; i++) {
    const scale = Math.min(1, side / Math.max(src.width, src.height));
    canvas.width = Math.max(1, Math.round(src.width * scale)); canvas.height = Math.max(1, Math.round(src.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality), data = url.slice(url.indexOf(",") + 1);
    if (data.length * 0.75 < bytes) return { data, width: canvas.width, height: canvas.height, url };
    if (quality > 0.6) quality -= 0.1; else side = Math.round(side * 0.8);
  }
  throw new Error("too large");
}
