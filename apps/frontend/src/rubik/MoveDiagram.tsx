import { applyMove, COLORS, type Faces, type Move } from "./cube2";

function cue(move: Move) {
  const face = move[0], prime = move.includes("′"), twice = move.includes("2");
  const direction = face === "R" ? prime ? "down" : "up"
    : face === "L" ? prime ? "up" : "down"
    : face === "U" ? prime ? "right" : "left"
    : face === "D" ? prime ? "left" : "right"
    : prime ? "counterclockwise" : "clockwise";
  const label = face === "R" ? prime ? "Phải xuống" : "Phải lên"
    : face === "L" ? prime ? "Trái lên" : "Trái xuống"
    : face === "U" ? prime ? "Trên sang phải" : "Trên sang trái"
    : face === "D" ? prime ? "Dưới sang trái" : "Dưới sang phải"
    : `${face === "F" ? "Trước" : "Sau"} ${prime ? "ngược" : "thuận"} chiều`;
  return { face, direction, label: twice ? `${label} 2 lần` : label, twice };
}

/** R/U arrows show a strip moving as seen from F. F is seen head-on. */
export function MoveDiagram({ move, faces, showArrow = true, showNotation = true }: { move: Move; faces: Faces; showArrow?: boolean; showNotation?: boolean }) {
  const { face, direction, label, twice } = cue(move);
  const viewFace = face === "B" ? "B" : "F";
  const cells = faces[viewFace];
  const active = (index: number) => face === "R" ? index % 2 === 1 : face === "L" ? index % 2 === 0 : face === "U" ? index < 2 : face === "D" ? index >= 2 : true;
  const x = face === "L" ? 47 : 123, y = face === "D" ? 123 : 47;
  return <figure className={`r2-direction-card r2-direction-${direction}`}>
    {showNotation && <b className="r2-direction-notation">{move}</b>}
    <svg viewBox="0 0 170 170" role="img" aria-label={`${showArrow ? `${move}: ${label}${twice ? ", nửa vòng 180°" : ", một phần tư vòng 90°"}` : `Kết quả sau ${move}`}. Mặt ${viewFace}: ${cells.map(color => COLORS[color].label).join(", ")}`}>
      {cells.map((color, index) => <g key={index}><rect className={`r2-real-sticker${showArrow && active(index) ? " r2-moving-cell" : ""}`} style={{ fill: COLORS[color].hex }} stroke="#294132" strokeWidth={showArrow && active(index) ? 3 : 1} strokeDasharray={showArrow && active(index) ? "5 3" : undefined} x={14 + index % 2 * 76} y={14 + Math.floor(index / 2) * 76} width="66" height="66" rx="9" /><text x={23 + index % 2 * 76} y={33 + Math.floor(index / 2) * 76} fill={COLORS[color].ink} fontSize="13" fontWeight="750">{COLORS[color].short}</text></g>)}
      {showArrow && <g className="r2-direction-arrow" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 1px 1px #172c20) drop-shadow(0 -1px 1px #172c20)" }}>
        {direction === "up" && <path d={`M${x} 134V36 M${x - 18} 54L${x} 36L${x + 18} 54`} />}
        {direction === "down" && <path d={`M${x} 36V134 M${x - 18} 116L${x} 134L${x + 18} 116`} />}
        {direction === "left" && <path d={`M134 ${y}H36 M54 ${y - 18}L36 ${y}L54 ${y + 18}`} />}
        {direction === "right" && <path d={`M36 ${y}H134 M116 ${y - 18}L134 ${y}L116 ${y + 18}`} />}
        {(direction === "clockwise" || direction === "counterclockwise") && <g transform={direction === "counterclockwise" ? "translate(170 0) scale(-1 1)" : undefined}><path d="M57 42 A50 50 0 1 1 36 78 M25 96 L36 78 L50 94" /></g>}
      </g>}
    </svg>
    <figcaption><b>{showArrow ? label : `Mặt ${viewFace} sau ${move}`}</b>{showArrow && twice && <span className="r2-half-turn">180° · nửa vòng</span>}</figcaption>
  </figure>;
}

export function MoveComparison({ move, faces, after = applyMove(faces, move) }: { move: Move; faces: Faces; after?: Faces }) {
  return <div className="r2-color-comparison" data-move={move}>
    <div className="r2-color-phase r2-before"><span>Trước {move}</span><MoveDiagram move={move} faces={faces} showNotation={false} /></div>
    <div className="r2-color-phase r2-after"><span>Sau {move}</span><MoveDiagram move={move} faces={after} showArrow={false} showNotation={false} /></div>
  </div>;
}

export function MoveReference({ open = true, faces, source }: { open?: boolean; faces: Faces; source: string }) {
  const card = (move: Move) => <div className="r2-reference-move" key={move}><h3>{move}</h3><MoveComparison move={move} faces={faces} /></div>;
  return <details className="r2-panel r2-move-reference" open={open}>
    <summary><div><span className="r2-eyebrow">LÀM QUEN VỚI KÝ HIỆU</span><h2>Tập xoay các tầng cơ bản</h2></div><span className="r2-muted">Thu gọn / mở rộng</span></summary>
    <p>Nhìn thẳng vào mặt trước F. Mỗi thẻ dùng màu thật trước và sau một lượt xoay, cùng bắt đầu từ {source}. Viền nét đứt và mũi tên chỉ tầng cần xoay.</p>
    <div className="r2-basic-directions">{(["R", "R′", "U", "U′"] as Move[]).map(card)}</div>
    <div className="r2-front-directions">{card("F")}{card("F′")}<div className="r2-notation-help"><h3>Đọc một công thức</h3><p><b>R U R′ U′</b> nghĩa là: phải lên, trên sang trái, phải xuống, trên sang phải.</p><p>Dấu <b>′</b> đảo chiều xoay. Số <b>2</b> nghĩa là xoay hai lần 90°, ví dụ <b>R2</b> là phải lên hai lần (180°).</p><p>Ký hiệu là vị trí mặt, không phải màu. Rubik 2×2 chỉ có các viên góc; khối vẫn có đủ 6 mặt.</p></div></div>
  </details>;
}
