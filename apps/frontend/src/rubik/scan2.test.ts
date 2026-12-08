import assert from "node:assert/strict";
import { test } from "node:test";
import { detectFace, SCAN_STEPS, type Pixels } from "./scan2";

function image(width: number, height: number, background = [70, 50, 40]): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set([...background, 255], i);
  return { width, height, data };
}
test("detect a 2×2 below the image center without requiring a crop or four taps", () => {
  const photo = image(320, 500);
  const patches = [[255, 160, 45], [235, 48, 38], [233, 243, 34], [20, 120, 228]];
  patches.forEach((rgb, index) => {
    const left = 40 + index % 2 * 106, top = 220 + Math.floor(index / 2) * 106;
    for (let y = top; y < top + 100; y++) for (let x = left; x < left + 100; x++) photo.data.set([...rgb, 255], (y * photo.width + x) * 4);
  });
  const result = detectFace(photo);
  assert.ok(result);
  assert.deepEqual(result.colors, ["orange", "red", "yellow", "blue"]);
  assert.ok(result.bounds.y > .4 && result.bounds.width > .6);
});
test("do not save a face from a dark or plain wooden background", () => {
  assert.equal(detectFace(image(180, 180, [0, 0, 0])), null);
  assert.equal(detectFace(image(180, 180)), null);
});
test("recognize all four camera patches across the dark sticker seams", () => {
  const frame = image(256, 256, [23, 39, 28]);
  const patches = [[35, 134, 83], [217, 59, 53], [245, 212, 56], [35, 134, 83]];
  patches.forEach((rgb, index) => {
    const left = 29 + index % 2 * 102, top = 29 + Math.floor(index / 2) * 102;
    for (let y = top; y < top + 96; y++) for (let x = left; x < left + 96; x++) frame.data.set([...rgb, 255], (y * frame.width + x) * 4);
  });
  assert.deepEqual(detectFace(frame)?.colors, ["green", "red", "yellow", "green"]);
});
test("three whole-cube left turns capture the three remaining side faces", () => {
  assert.deepEqual(SCAN_STEPS.map(step => step.face), ["U", "F", "R", "B", "L", "D"]);
});
