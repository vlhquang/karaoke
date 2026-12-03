import type { FaceKey, Faces } from "./cube2";

// Read from the supplied photographs (TL, TR, BL, BR). The thin visible
// stickers on adjacent faces establish the net orientation, anchored at photo 6.
export const PHOTO_EXAMPLE: Faces = {
  F: ["orange", "red", "yellow", "orange"],
  R: ["white", "green", "yellow", "red"],
  B: ["yellow", "white", "white", "blue"],
  L: ["orange", "green", "white", "blue"],
  U: ["green", "red", "yellow", "green"],
  D: ["red", "blue", "orange", "blue"],
};
export const EXAMPLE_PHOTOS: Record<FaceKey, { photo: number; rotation: number }> = {
  F: { photo: 6, rotation: 0 }, R: { photo: 5, rotation: 0 },
  B: { photo: 4, rotation: 0 }, L: { photo: 3, rotation: 0 },
  U: { photo: 1, rotation: 90 }, D: { photo: 2, rotation: 270 },
};
