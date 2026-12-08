import { estimateColor, type Point } from "./color-sampling";
import type { ColorKey, FaceKey } from "./cube2";

export const SCAN_STEPS: { face: FaceKey; label: string; instruction: string }[] = [
  { face: "U", label: "Trên", instruction: "Đưa mặt trên vào khung. Cạnh dưới của ảnh này sẽ giáp mặt trước ở lần chụp tiếp theo." },
  { face: "F", label: "Trước", instruction: "Đưa mặt trước hướng về camera. Giữ mặt vừa quét ở trên; ghi nhớ cách cầm này." },
  { face: "R", label: "Trái · lần 1", instruction: "Quay cả khối sang trái 90° để mặt bên phải tiến ra trước. Giữ nguyên cạnh trên." },
  { face: "B", label: "Trái · lần 2", instruction: "Quay cả khối sang trái thêm 90°. Mặt sau ban đầu đang hướng vào camera; giữ nguyên cạnh trên." },
  { face: "L", label: "Trái · lần 3", instruction: "Quay cả khối sang trái thêm 90° để quét mặt bên còn lại. Giữ nguyên cạnh trên." },
  { face: "D", label: "Dưới", instruction: "Nghiêng khối để mặt dưới hướng vào camera. Đặt cạnh giáp mặt trước ban đầu ở phía trên ảnh." },
];
export type Bounds = { x: number; y: number; width: number; height: number };
export type DetectedFace = { colors: ColorKey[]; bounds: Bounds };
export type Pixels = { width: number; height: number; data: Uint8ClampedArray };

function stickerPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), saturation = (max - min) / Math.max(max, 1);
  if (max > 180 && min > 135 && saturation < .23) return true;
  if (saturation < .46 || max < 120) return false;
  const color = estimateColor(r, g, b);
  return color !== "orange" || (max > 175 && g > 85);
}

export function samplePixels(image: Pixels, point: Point): ColorKey | null {
  const { width, height, data } = image;
  const x = Math.round(point.x * (width - 1)), y = Math.round(point.y * (height - 1));
  const radius = Math.max(2, Math.round(Math.min(width, height) * .018));
  const channels: number[][] = [[], [], []];
  for (let py = Math.max(0, y - radius); py <= Math.min(height - 1, y + radius); py++) {
    for (let px = Math.max(0, x - radius); px <= Math.min(width - 1, x + radius); px++) {
      const i = (py * width + px) * 4;
      if (Math.max(data[i], data[i + 1], data[i + 2]) < 55) continue;
      channels.forEach((channel, c) => channel.push(data[i + c]));
    }
  }
  if (!channels[0].length) return null;
  const values = channels.map(channel => channel.sort((a, b) => a - b)[Math.floor(channel.length / 2)]);
  return estimateColor(values[0], values[1], values[2]);
}

/** Find a connected, nearly square sticker region; sampling uses patch medians. */
export function detectFace(image: Pixels, seamRadius = 2): DetectedFace | null {
  const scale = Math.min(1, 180 / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale));
  const mask = new Uint8Array(width * height), expanded = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const offset = (Math.min(image.height - 1, Math.floor(y / scale)) * image.width + Math.min(image.width - 1, Math.floor(x / scale))) * 4;
    if (stickerPixel(image.data[offset], image.data[offset + 1], image.data[offset + 2])) mask[y * width + x] = 1;
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!mask[y * width + x]) continue;
    for (let dy = -seamRadius; dy <= seamRadius; dy++) for (let dx = -seamRadius; dx <= seamRadius; dx++) {
      const px = x + dx, py = y + dy;
      if (px >= 0 && px < width && py >= 0 && py < height) expanded[py * width + px] = 1;
    }
  }
  const visited = new Uint8Array(mask.length), queue = new Int32Array(mask.length);
  let best: Bounds | null = null, bestScore = 0;
  for (let start = 0; start < expanded.length; start++) {
    if (!expanded[start] || visited[start]) continue;
    let head = 0, tail = 1, minX = width, minY = height, maxX = 0, maxY = 0, count = 0;
    queue[0] = start; visited[start] = 1;
    while (head < tail) {
      const index = queue[head++], x = index % width, y = Math.floor(index / width);
      if (mask[index]) { count++; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
      for (const next of [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1, y > 0 ? index - width : -1, y < height - 1 ? index + width : -1]) {
        if (next >= 0 && expanded[next] && !visited[next]) { visited[next] = 1; queue[tail++] = next; }
      }
    }
    const w = maxX - minX + 1, h = maxY - minY + 1, ratio = w / h;
    if (count < mask.length * .025 || ratio < .62 || ratio > 1.6 || count / (w * h) < .38) continue;
    const score = count * Math.min(ratio, 1 / ratio);
    if (score > bestScore) { bestScore = score; best = { x: minX / width, y: minY / height, width: w / width, height: h / height }; }
  }
  // Only widen seam joining when the candidate misses most sticker pixels.
  // This joins four separated camera patches without merging a nearby hand
  // or colored background into an already complete photographed face.
  const totalStickerPixels = mask.reduce((sum, value) => sum + value, 0);
  if (seamRadius === 2 && totalStickerPixels > 0 && (!best || bestScore < totalStickerPixels * .5)) return detectFace(image, 3);
  if (!best) return null;
  const bounds = best;
  const colors = [.25, .75].flatMap(y => [.25, .75].map(x => samplePixels(image, { x: bounds.x + bounds.width * x, y: bounds.y + bounds.height * y })));
  return colors.every(Boolean) ? { bounds, colors: colors as ColorKey[] } : null;
}
