import type { ColorKey } from "./cube2";

export type Point = { x: number; y: number };
/** HSV thresholds for plastic cube stickers; averages exclude dark borders. */
export function estimateColor(r: number, g: number, b: number): ColorKey {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  if (delta / Math.max(max, 1) < 0.24) return "white";
  const hue = delta === 0 ? 0 : r === max ? ((g - b) / delta + (g < b ? 6 : 0)) * 60 : g === max ? ((b - r) / delta + 2) * 60 : ((r - g) / delta + 4) * 60;
  if (hue < 17 || hue >= 330) return "red";
  if (hue < 44) return "orange";
  if (hue < 80) return "yellow";
  if (hue < 170) return "green";
  if (hue < 280) return "blue";
  return "red";
}
export function sampleSticker(context: CanvasRenderingContext2D, point: Point): ColorKey {
  const { width, height } = context.canvas;
  const radius = Math.max(2, Math.round(Math.min(width, height) * 0.012));
  const x = Math.max(0, Math.min(width - 1, Math.round(point.x * (width - 1))));
  const y = Math.max(0, Math.min(height - 1, Math.round(point.y * (height - 1))));
  const left = Math.max(0, x - radius), top = Math.max(0, y - radius);
  const data = context.getImageData(left, top, Math.min(width - left, radius * 2 + 1), Math.min(height - top, radius * 2 + 1)).data;
  const channels: number[][] = [[], [], []];
  for (let i = 0; i < data.length; i += 4) {
    if (Math.max(data[i], data[i + 1], data[i + 2]) < 50) continue;
    channels.forEach((channel, c) => channel.push(data[i + c]));
  }
  const median = channels.map(channel => channel.sort((a, b) => a - b)[Math.floor(channel.length / 2)] ?? 0);
  return estimateColor(median[0], median[1], median[2]);
}
