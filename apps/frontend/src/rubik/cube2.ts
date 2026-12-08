export type ColorKey = "white" | "yellow" | "red" | "orange" | "blue" | "green";
export type FaceKey = "U" | "R" | "F" | "D" | "L" | "B";
export type Faces = Record<FaceKey, ColorKey[]>;
export type Move = `${FaceKey}${"" | "2" | "′"}`;
export const FACE_ORDER: FaceKey[] = ["F", "R", "B", "L", "U", "D"];
export const FACE_NAMES: Record<FaceKey, string> = { U: "Trên", R: "Phải", F: "Trước", D: "Dưới", L: "Trái", B: "Sau" };
export const COLORS: Record<ColorKey, { label: string; hex: string; ink: string; short: string }> = {
  white: { label: "Trắng", hex: "#fffdf3", ink: "#27382f", short: "Tr" },
  yellow: { label: "Vàng", hex: "#f5d438", ink: "#3d3200", short: "V" },
  red: { label: "Đỏ", hex: "#d93b35", ink: "#fff", short: "Đ" },
  orange: { label: "Cam", hex: "#ff9b3e", ink: "#482706", short: "C" },
  blue: { label: "Xanh dương", hex: "#2378ce", ink: "#fff", short: "Xd" },
  green: { label: "Xanh lá", hex: "#238653", ink: "#fff", short: "Xl" },
};
export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];
const OPPOSITE: Record<ColorKey, ColorKey> = { white: "yellow", yellow: "white", red: "orange", orange: "red", blue: "green", green: "blue" };
export const SOLVED_COLORS: Record<FaceKey, ColorKey> = { U: "white", R: "red", F: "green", D: "yellow", L: "orange", B: "blue" };
export const solvedFaces = (scheme = SOLVED_COLORS): Faces => Object.fromEntries(FACE_ORDER.map(face => [face, Array<ColorKey>(4).fill(scheme[face])])) as Faces;
export const cloneFaces = (faces: Faces): Faces => Object.fromEntries(FACE_ORDER.map(face => [face, [...faces[face]]])) as Faces;
export const rotateFace = (cells: ColorKey[]): ColorKey[] => [cells[2], cells[0], cells[3], cells[1]];

type Vector = [number, number, number];
const NORMALS: Record<FaceKey, Vector> = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
function position(face: FaceKey, index: number): Vector {
  const a = index % 2 * 2 - 1, b = 1 - Math.floor(index / 2) * 2;
  switch (face) {
    case "F": return [a, b, 1]; case "B": return [-a, b, -1];
    case "U": return [a, 1, -b]; case "D": return [a, -1, b];
    case "R": return [1, b, -a]; case "L": return [-1, b, a];
  }
}
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function clockwise(v: Vector, axis: Vector): Vector {
  const d = dot(v, axis);
  return [axis[0] * d - axis[1] * v[2] + axis[2] * v[1], axis[1] * d - axis[2] * v[0] + axis[0] * v[2], axis[2] * d - axis[0] * v[1] + axis[1] * v[0]];
}
const STICKERS = FACE_ORDER.flatMap(face => Array.from({ length: 4 }, (_, index) => ({ face, index, p: position(face, index), n: NORMALS[face] })));
const key = (p: Vector, n: Vector) => `${p.join(",")}/${n.join(",")}`;
const STICKER_LOOKUP = new Map(STICKERS.map((s, i) => [key(s.p, s.n), i]));

export function adjacentUpFaces(front: FaceKey): FaceKey[] {
  return FACE_ORDER.filter(face => dot(NORMALS[front], NORMALS[face]) === 0);
}
export const DEFAULT_UP: Record<FaceKey, FaceKey> = { F: "U", R: "U", B: "U", L: "U", U: "B", D: "F" };

/** Change the holding orientation, including sticker rotation on all six faces. */
export function reorientCube(faces: Faces, front: FaceKey, up: FaceKey): Faces {
  if (!adjacentUpFaces(front).includes(up)) throw new Error("Mặt trên phải kề với mặt chính.");
  const f = NORMALS[front], u = NORMALS[up];
  const r: Vector = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
  const transform = (v: Vector): Vector => [dot(v, r), dot(v, u), dot(v, f)];
  const result = cloneFaces(faces);
  for (const sticker of STICKERS) {
    const target = STICKERS[STICKER_LOOKUP.get(key(transform(sticker.p), transform(sticker.n)))!];
    result[target.face][target.index] = faces[sticker.face][sticker.index];
  }
  return result;
}
const PERMUTATIONS = Object.fromEntries(FACE_ORDER.map(face => [face, STICKERS.map(s => dot(s.p, NORMALS[face]) === 1 ? STICKER_LOOKUP.get(key(clockwise(s.p, NORMALS[face]), clockwise(s.n, NORMALS[face])))! : STICKER_LOOKUP.get(key(s.p, s.n))!)])) as Record<FaceKey, number[]>;

/** Each face is viewed from outside the cube; cells are TL, TR, BL, BR. */
export function applyMove(faces: Faces, move: Move): Faces {
  let result = cloneFaces(faces);
  const face = move[0] as FaceKey, turns = move.includes("2") ? 2 : move.includes("′") ? 3 : 1;
  for (let t = 0; t < turns; t++) {
    const next = cloneFaces(result);
    STICKERS.forEach((s, i) => { const destination = STICKERS[PERMUTATIONS[face][i]]; next[destination.face][destination.index] = result[s.face][s.index]; });
    result = next;
  }
  return result;
}
export const applyMoves = (faces: Faces, moves: Move[]): Faces => moves.reduce(applyMove, faces);
export const isSolved = (faces: Faces) => FACE_ORDER.every(face => faces[face].every(color => color === faces[face][0]));
export const inverseMove = (move: Move): Move => move.includes("2") ? move : move.includes("′") ? move[0] as Move : `${move}′` as Move;
export function describeMove(move: Move): string {
  return `Xoay mặt ${FACE_NAMES[move[0] as FaceKey].toLowerCase()} ${move.includes("2") ? "nửa vòng (180°)" : move.includes("′") ? "90° ngược chiều kim đồng hồ" : "90° theo chiều kim đồng hồ"}.`;
}

type Cell = [FaceKey, number];
// Cyclic sticker order around each physical corner, starting with U or D.
const CORNERS: Cell[][] = [
  [["U", 3], ["R", 0], ["F", 1]], [["U", 2], ["F", 0], ["L", 1]],
  [["U", 0], ["L", 0], ["B", 1]], [["U", 1], ["B", 0], ["R", 1]],
  [["D", 1], ["F", 3], ["R", 2]], [["D", 0], ["L", 3], ["F", 2]],
  [["D", 2], ["B", 3], ["L", 2]], [["D", 3], ["R", 3], ["B", 2]],
];
type Cubies = { cp: number[]; co: number[] };
function decode(faces: Faces, scheme = SOLVED_COLORS): Cubies | null {
  const triples = CORNERS.map(corner => corner.map(([face]) => scheme[face]));
  const cp: number[] = [], co: number[] = [];
  for (const corner of CORNERS) {
    const values = corner.map(([face, index]) => faces[face][index]);
    const orientation = values.findIndex(color => color === scheme.U || color === scheme.D);
    if (orientation === -1) return null;
    const piece = triples.findIndex(triple => triple.every((color, n) => color === values[(n + orientation) % 3]));
    if (piece === -1 || cp.includes(piece)) return null;
    cp.push(piece); co.push(orientation);
  }
  return { cp, co };
}
export type Validation = { ok: boolean; errors: string[]; counts: Record<ColorKey, number> };
export function validateCube(faces: Faces): Validation {
  const counts = Object.fromEntries(COLOR_KEYS.map(color => [color, 0])) as Record<ColorKey, number>;
  const errors: string[] = [];
  if (!FACE_ORDER.every(face => Array.isArray(faces[face]) && faces[face].length === 4 && faces[face].every(color => COLOR_KEYS.includes(color)))) {
    return { ok: false, errors: ["Mỗi mặt cần đúng 4 ô màu hợp lệ."], counts };
  }
  FACE_ORDER.forEach(face => faces[face].forEach(color => counts[color]++));
  const incorrect = COLOR_KEYS.filter(color => counts[color] !== 4);
  if (incorrect.length) errors.push(`Mỗi màu cần 4 ô. Kiểm tra: ${incorrect.map(color => `${COLORS[color].label} ${counts[color]}/4`).join(", ")}.`);
  if (!errors.length) {
    const cubies = decode(faces);
    if (!cubies) errors.push("Các viên góc chưa khớp: hãy kiểm tra vị trí sáu mặt và chiều ảnh. Mỗi góc phải có đúng ba màu của một viên, không trùng viên hoặc chứa hai màu đối diện.");
    else if (cubies.co.reduce((a, b) => a + b, 0) % 3 !== 0) errors.push("Có góc bị xoắn sai. Hãy kiểm tra lại chiều ảnh và màu của các ô ở góc; trạng thái này không thể giải bằng các lượt xoay thông thường.");
  }
  return { ok: !errors.length, errors, counts };
}

// U, R and F leave the back-left-bottom corner in place. Use its three
// stickers to select a solved orientation, avoiding an extra whole-cube turn.
function anchorScheme(faces: Faces): Record<FaceKey, ColorKey> {
  const D = faces.D[2], B = faces.B[3], L = faces.L[2];
  return { D, B, L, U: OPPOSITE[D], F: OPPOSITE[B], R: OPPOSITE[L] };
}
export const SEARCH_MOVES: Move[] = ["U", "U2", "U′", "R", "R2", "R′", "F", "F2", "F′"];
const FREE_POSITIONS = [0, 1, 2, 3, 4, 5, 7];
const FACTORIAL = [1, 1, 2, 6, 24, 120, 720, 5040];
function rankPermutation(cp: number[]): number {
  const p = FREE_POSITIONS.map(i => FREE_POSITIONS.indexOf(cp[i]));
  let rank = 0;
  for (let i = 0; i < 6; i++) rank += p.slice(i + 1).filter(value => value < p[i]).length * FACTORIAL[6 - i];
  return rank;
}
function unrankPermutation(rank: number): number[] {
  const available = [...FREE_POSITIONS], cp = [0, 1, 2, 3, 4, 5, 6, 7];
  FREE_POSITIONS.forEach((position, i) => { const f = FACTORIAL[6 - i], digit = Math.floor(rank / f); rank %= f; cp[position] = available.splice(digit, 1)[0]; });
  return cp;
}
const rankOrientation = (co: number[]) => co.slice(0, 6).reduce((rank, value) => rank * 3 + value, 0);
function unrankOrientation(rank: number): number[] {
  const co = Array<number>(8).fill(0);
  for (let i = 5; i >= 0; i--) { co[i] = rank % 3; rank = Math.floor(rank / 3); }
  co[7] = (3 - co.reduce((a, b) => a + b, 0) % 3) % 3;
  return co;
}
type Tables = { permutation: Uint16Array; orientation: Uint16Array; pd: Int8Array; od: Int8Array };
let cachedTables: Tables | undefined;
function distances(transitions: Uint16Array, size: number): Int8Array {
  const result = new Int8Array(size).fill(-1), queue = new Uint16Array(size);
  let head = 0, tail = 1; queue[0] = 0; result[0] = 0;
  while (head < tail) {
    const state = queue[head++];
    for (let m = 0; m < 9; m++) { const next = transitions[state * 9 + m]; if (result[next] === -1) { result[next] = result[state] + 1; queue[tail++] = next; } }
  }
  return result;
}
function buildTables(): Tables {
  if (cachedTables) return cachedTables;
  const moves = SEARCH_MOVES.map(move => decode(applyMove(solvedFaces(), move))!);
  const permutation = new Uint16Array(5040 * 9), orientation = new Uint16Array(729 * 9);
  for (let p = 0; p < 5040; p++) {
    const cp = unrankPermutation(p);
    moves.forEach((move, m) => { permutation[p * 9 + m] = rankPermutation(move.cp.map(source => cp[source])); });
  }
  for (let o = 0; o < 729; o++) {
    const co = unrankOrientation(o);
    moves.forEach((move, m) => { orientation[o * 9 + m] = rankOrientation(move.cp.map((source, i) => (co[source] + move.co[i]) % 3)); });
  }
  cachedTables = { permutation, orientation, pd: distances(permutation, 5040), od: distances(orientation, 729) };
  return cachedTables;
}
export function solveCube(faces: Faces): Move[] {
  const validation = validateCube(faces);
  if (!validation.ok) throw new Error(validation.errors[0]);
  if (isSolved(faces)) return [];
  const cubies = decode(faces, anchorScheme(faces));
  if (!cubies) throw new Error("Không xác định được hướng khối. Hãy kiểm tra lại màu.");
  const { permutation, orientation, pd, od } = buildTables();
  const startP = rankPermutation(cubies.cp), startO = rankOrientation(cubies.co), path: number[] = [];
  function search(p: number, o: number, remaining: number, lastFace: number): boolean {
    if (Math.max(pd[p], od[o]) > remaining) return false;
    if (remaining === 0) return p === 0 && o === 0;
    for (let m = 0; m < 9; m++) {
      const face = Math.floor(m / 3); if (face === lastFace) continue;
      path.push(m);
      if (search(permutation[p * 9 + m], orientation[o * 9 + m], remaining - 1, face)) return true;
      path.pop();
    }
    return false;
  }
  for (let depth = Math.max(pd[startP], od[startO]); depth <= 14; depth++) {
    if (search(startP, startO, depth, -1)) {
      const solution = path.map(m => SEARCH_MOVES[m]);
      if (!isSolved(applyMoves(faces, solution))) throw new Error("Không xác minh được lời giải. Hãy thử lại.");
      return solution;
    }
  }
  throw new Error("Chưa tìm được lời giải. Hãy kiểm tra lại sáu mặt.");
}
