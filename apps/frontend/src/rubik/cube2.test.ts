import assert from "node:assert/strict";
import { test } from "node:test";
import { adjacentUpFaces, applyMove, applyMoves, cloneFaces, COLOR_KEYS, FACE_ORDER, inverseMove, isSolved, reorientCube, rotateFace, solvedFaces, solveCube, validateCube, type FaceKey, type Faces, type Move } from "./cube2";
import { EXAMPLE_PHOTOS, PHOTO_EXAMPLE } from "./example2";
import { estimateColor } from "./color-sampling";

test("clockwise face turns move the adjacent stickers in the physical direction", () => {
  const f = applyMove(solvedFaces(), "F");
  assert.deepEqual(f.U, ["white", "white", "orange", "orange"]);
  assert.deepEqual(f.R, ["white", "red", "white", "red"]);
  assert.deepEqual(f.D, ["red", "red", "yellow", "yellow"]);
  assert.deepEqual(f.L, ["orange", "yellow", "orange", "yellow"]);
  const r = applyMove(solvedFaces(), "R");
  assert.deepEqual(r.F, ["green", "yellow", "green", "yellow"]);
  assert.deepEqual(r.U, ["white", "green", "white", "green"]);
  const u = applyMove(solvedFaces(), "U");
  assert.deepEqual(u.F, ["red", "red", "green", "green"]);
});

test("all face turns preserve valid corners, reverse correctly, and have order four", () => {
  const scrambled = applyMoves(solvedFaces(), ["R", "U", "F′", "B2", "D", "L2"]);
  for (const face of FACE_ORDER) {
    assert.deepEqual(applyMoves(scrambled, [face, face, face, face]), scrambled);
    for (const suffix of ["", "2", "′"] as const) {
      const move: Move = `${face}${suffix}`;
      assert.deepEqual(applyMoves(scrambled, [move, inverseMove(move)]), scrambled);
      assert.equal(validateCube(applyMove(scrambled, move)).ok, true, move);
    }
  }
});

test("the supplied 24 colors match the six original photos after orientation", () => {
  const originals: Faces[FaceKey][] = [
    ["red", "green", "green", "yellow"], ["orange", "red", "blue", "blue"],
    ["orange", "green", "white", "blue"], ["yellow", "white", "white", "blue"],
    ["white", "green", "yellow", "red"], ["orange", "red", "yellow", "orange"],
  ];
  for (const face of FACE_ORDER) {
    const photo = EXAMPLE_PHOTOS[face]; let colors = originals[photo.photo - 1];
    for (let rotation = 0; rotation < photo.rotation; rotation += 90) colors = rotateFace(colors);
    assert.deepEqual(colors, PHOTO_EXAMPLE[face], face);
  }
  assert.equal(validateCube(PHOTO_EXAMPLE).ok, true);
  const snapshot = cloneFaces(PHOTO_EXAMPLE), solution = solveCube(PHOTO_EXAMPLE);
  assert.equal(solution.length, 9);
  assert.equal(isSolved(applyMoves(PHOTO_EXAMPLE, solution)), true);
  assert.deepEqual(PHOTO_EXAMPLE, snapshot, "solving does not mutate input");
  for (let cursor = 0; cursor <= solution.length; cursor++) {
    const frame = applyMoves(PHOTO_EXAMPLE, solution.slice(0, cursor));
    assert.equal(validateCube(frame).ok, true);
    assert.ok(COLOR_KEYS.every(color => Object.values(frame).flat().filter(c => c === color).length === 4));
  }
});

test("reject incorrect counts, mirrored corners, a twisted corner and malformed input", () => {
  const counts = solvedFaces(); counts.F[0] = "red";
  assert.match(validateCube(counts).errors[0], /Mỗi màu cần 4 ô/);
  const mirror = solvedFaces(); [mirror.R[0], mirror.F[1]] = [mirror.F[1], mirror.R[0]];
  assert.equal(validateCube(mirror).ok, false);
  const twist = solvedFaces(); [twist.U[3], twist.R[0], twist.F[1]] = [twist.F[1], twist.U[3], twist.R[0]];
  assert.match(validateCube(twist).errors[0], /xoắn/);
  assert.throws(() => solveCube(twist), /xoắn/);
  assert.equal(validateCube({ ...solvedFaces(), U: [] }).ok, false);
});

test("two swapped corners are valid on a 2×2 and can be solved", () => {
  const cube = solvedFaces();
  [cube.R[0], cube.F[0]] = [cube.F[0], cube.R[0]];
  [cube.F[1], cube.L[1]] = [cube.L[1], cube.F[1]];
  assert.equal(validateCube(cube).ok, true);
  assert.ok(isSolved(applyMoves(cube, solveCube(cube))));
});

test("solve deterministic scrambles using all six faces, including whole-cube orientations", () => {
  let seed = 1938640;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed; };
  for (let sample = 0; sample < 100; sample++) {
    const scramble: Move[] = Array.from({ length: 25 }, () => `${FACE_ORDER[(random() >>> 8) % 6]}${["", "2", "′"][(random() >>> 8) % 3]}` as Move);
    const cube = applyMoves(solvedFaces(), scramble), solution = solveCube(cube);
    assert.ok(isSolved(applyMoves(cube, solution)), `scramble ${sample}: ${scramble.join(" ")}`);
    assert.ok(solution.length <= 14);
  }
  assert.deepEqual(solveCube(solvedFaces()), []);
  assert.deepEqual(solveCube(applyMoves(solvedFaces(), ["U", "D′"])), []);
});

test("classify sticker colors, including fluorescent yellow and cool white", () => {
  const samples: [number, number, number, string][] = [
    [249, 74, 37, "red"], [255, 175, 70, "orange"], [219, 255, 50, "yellow"],
    [63, 223, 79, "green"], [10, 135, 225, "blue"], [230, 250, 247, "white"],
    [130, 145, 140, "white"], [183, 151, 37, "yellow"],
  ];
  samples.forEach(([r, g, b, expected]) => assert.equal(estimateColor(r, g, b), expected));
});

test("all 24 main-face orientations preserve colors, turn direction and solvability", () => {
  const reference = solvedFaces();
  assert.deepEqual(reorientCube(PHOTO_EXAMPLE, "F", "U"), PHOTO_EXAMPLE);
  let orientations = 0;
  for (const front of FACE_ORDER) for (const up of adjacentUpFaces(front)) {
    const held = reorientCube(PHOTO_EXAMPLE, front, up), heldReference = reorientCube(reference, front, up);
    assert.ok(validateCube(held).ok);
    assert.ok(isSolved(applyMoves(held, solveCube(held))));
    for (const oldFace of FACE_ORDER) {
      const newFace = FACE_ORDER.find(face => heldReference[face][0] === reference[oldFace][0])!;
      assert.deepEqual(reorientCube(applyMove(PHOTO_EXAMPLE, oldFace), front, up), applyMove(held, newFace), `${front}/${up}: ${oldFace} maps to ${newFace}`);
    }
    orientations++;
  }
  assert.equal(orientations, 24);
  assert.throws(() => reorientCube(PHOTO_EXAMPLE, "F", "B"), /phải kề/);
});
