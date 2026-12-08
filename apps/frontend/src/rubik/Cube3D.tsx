"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from "lucide-react";
import { COLORS, FACE_NAMES, FACE_ORDER, type Faces } from "./cube2";

export default function Cube3D({ faces }: { faces: Faces }) {
  const [angle, setAngle] = useState({ x: -24, y: -32 });
  const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  return <div className="r2-orbit">
    <div className="r2-orbit-scene" role="img" aria-label="Khối Rubik 3D có thể kéo để xem đủ sáu mặt" onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, startX: angle.x, startY: angle.y }; }} onPointerMove={event => { const start = drag.current; if (start) setAngle({ x: Math.max(-85, Math.min(85, start.startX - (event.clientY - start.y) * .55)), y: start.startY + (event.clientX - start.x) * .55 }); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <div className="r2-orbit-cube" style={{ transform: `rotateX(${angle.x}deg) rotateY(${angle.y}deg)` }}>{FACE_ORDER.map(face => <div key={face} className={`r2-orbit-face r2-orbit-${face}`} data-face={face} aria-label={`Mặt ${FACE_NAMES[face].toLowerCase()}`}>{faces[face].map((color, i) => <span key={i} style={{ backgroundColor: COLORS[color].hex }} aria-label={`Ô ${i + 1}: ${COLORS[color].label}`} />)}</div>)}</div>
    </div>
    <p className="r2-orbit-hint">Kéo khối để xem màu ở các mặt còn lại</p>
    <div className="r2-orbit-controls" aria-label="Góc nhìn khối 3D">
      <button type="button" aria-label="Xoay góc nhìn sang trái" onClick={() => setAngle(a => ({ ...a, y: a.y - 45 }))}><ArrowLeft size={18} /></button>
      <button type="button" aria-label="Xem mặt trên" onClick={() => setAngle(a => ({ ...a, x: Math.max(-85, a.x - 35) }))}><ArrowUp size={18} /></button>
      <button type="button" aria-label="Đặt lại góc nhìn 3D" onClick={() => setAngle({ x: -24, y: -32 })}><RotateCcw size={18} /></button>
      <button type="button" aria-label="Xem mặt dưới" onClick={() => setAngle(a => ({ ...a, x: Math.min(85, a.x + 35) }))}><ArrowDown size={18} /></button>
      <button type="button" aria-label="Xoay góc nhìn sang phải" onClick={() => setAngle(a => ({ ...a, y: a.y + 45 }))}><ArrowRight size={18} /></button>
    </div>
  </div>;
}
