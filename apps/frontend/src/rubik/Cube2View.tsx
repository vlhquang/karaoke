import { COLORS, FACE_NAMES, type FaceKey, type Faces } from "./cube2";

const NET: FaceKey[] = ["U", "L", "F", "R", "B", "D"];
export function CubeNet({ faces, activeFace, onFace }: { faces: Faces; activeFace?: FaceKey; onFace?: (face: FaceKey) => void }) {
  return <div className="r2-net" aria-label="Sơ đồ sáu mặt, nhìn từ bên ngoài khối">
    {NET.map(face => <div className={`r2-net-face r2-net-${face}${activeFace === face ? " is-active" : ""}`} key={face}>
      {onFace ? <button type="button" className="r2-net-label" onClick={() => onFace(face)} aria-label={`Chỉnh mặt ${FACE_NAMES[face].toLowerCase()} ${face}`}>{face} · {FACE_NAMES[face]}</button> : <span className="r2-net-label">{face} · {FACE_NAMES[face]}</span>}
      <div className="r2-net-stickers">{faces[face].map((color, index) => <span key={index} style={{ background: COLORS[color].hex, color: COLORS[color].ink }} aria-label={`${FACE_NAMES[face]}, ô ${index + 1}: ${COLORS[color].label}`}>{COLORS[color].short}</span>)}</div>
    </div>)}
  </div>;
}

type P = [number, number];
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function cell(vertices: P[], row: number, column: number): P[] {
  const at = (u: number, v: number) => lerp(lerp(vertices[0], vertices[1], u), lerp(vertices[3], vertices[2], u), v);
  return [at(column / 2, row / 2), at((column + 1) / 2, row / 2), at((column + 1) / 2, (row + 1) / 2), at(column / 2, (row + 1) / 2)];
}
export function CubeView({ faces, activeFace }: { faces: Faces; activeFace?: FaceKey }) {
  const surfaces: { face: FaceKey; vertices: P[] }[] = [
    { face: "U", vertices: [[158, 22], [282, 78], [158, 138], [34, 78]] },
    { face: "F", vertices: [[34, 78], [158, 138], [158, 285], [34, 222]] },
    { face: "R", vertices: [[158, 138], [282, 78], [282, 222], [158, 285]] },
  ];
  return <svg className="r2-cube-view" viewBox="0 0 316 316" role="img" aria-label="Khối hiện tại: mặt trên U, mặt trước F ở bên trái hình và mặt phải R ở bên phải hình">
    <ellipse cx="158" cy="300" rx="109" ry="10" fill="currentColor" opacity=".06" />
    {surfaces.map(({ face, vertices }) => <g key={face}>
      {faces[face].map((color, index) => {
        const points = cell(vertices, Math.floor(index / 2), index % 2), center = lerp(points[0], points[2], .5);
        return <g key={index}><polygon points={points.map(p => p.join(",")).join(" ")} fill={COLORS[color].hex} stroke="#263c34" strokeWidth="5" strokeLinejoin="round" /><text x={center[0]} y={center[1] + 5} textAnchor="middle" fill={COLORS[color].ink} fontSize="14" fontWeight="700">{COLORS[color].short}</text></g>;
      })}
      {activeFace === face && <polygon points={vertices.map(p => p.join(",")).join(" ")} fill="none" stroke="#133f32" strokeWidth="3" strokeDasharray="7 5" strokeLinejoin="round" />}
      <text x={face === "U" ? 158 : face === "F" ? 18 : 299} y={face === "U" ? 14 : 182} textAnchor="middle" fill="currentColor" fontSize="14" fontWeight="800">{face}</text>
    </g>)}
  </svg>;
}
