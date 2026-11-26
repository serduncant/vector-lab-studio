import type { SourceImage } from "@/store/vectorStore";

export const MAX_WORK_SIZE = 800;

export async function loadImage(src: Blob | string, name: string): Promise<SourceImage> {
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  const img = new Image();
  img.src = url;
  await img.decode();
  const sw = img.naturalWidth, sh = img.naturalHeight;
  const s = Math.min(1, MAX_WORK_SIZE / Math.max(sw, sh));
  const W = Math.max(1, Math.round(sw * s)), H = Math.max(1, Math.round(sh * s));
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  return { name, url, raster: { width: W, height: H, sourceWidth: sw, sourceHeight: sh, data } };
}
