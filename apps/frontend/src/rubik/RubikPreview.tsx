"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, ChevronRight, Cuboid, RotateCcw, Sparkles } from "lucide-react";
import "./rubik-preview.css";

type Screen = "scan" | "orient" | "guide";
const colors = { white: "#f5f3e8", yellow: "#f2c94c", red: "#e86a5c", orange: "#e99659", blue: "#5688cc", green: "#58a77a" };
const faces = [
  { key: "U", name: "Trên", color: colors.white, stickers: ["blue", "yellow", "red", "white"] },
  { key: "L", name: "Trái", color: colors.orange, stickers: ["red", "green", "blue", "yellow"] },
  { key: "F", name: "Trước", color: colors.green, stickers: ["yellow", "red", "white", "orange"] },
  { key: "R", name: "Phải", color: colors.red, stickers: ["orange", "blue", "yellow", "green"] },
  { key: "B", name: "Sau", color: colors.blue, stickers: ["white", "orange", "green", "red"] },
  { key: "D", name: "Dưới", color: colors.yellow, stickers: ["green", "white", "orange", "blue"] },
];
const groups = [
  { title: "Tạo mặt trắng", goal: "Đưa bốn góc có màu trắng về cùng một mặt.", moves: ["R", "U", "R′", "U′"] },
  { title: "Xếp đúng vị trí góc", goal: "Đưa các góc về đúng vị trí theo ba màu của chúng.", moves: ["U", "R", "U′", "L′", "U", "R′", "U′", "L"] },
  { title: "Xoay mặt vàng", goal: "Xoay các góc vàng lên trên rồi căn chỉnh màu cạnh bên.", moves: ["R", "U", "R′", "U", "R", "U2", "R′"] },
];

function CubeFace({ face, selected = false, large = false }: { face: typeof faces[number]; selected?: boolean; large?: boolean }) {
  return <div className={`rp-cube-face${selected ? " is-selected" : ""}${large ? " is-large" : ""}`}><span>{face.key} · {face.name}</span><div>{face.stickers.map((color, index) => <i key={index} style={{ background: colors[color as keyof typeof colors] }} />)}</div></div>;
}

function MoveCards({ moves }: { moves: string[] }) {
  return <div className="rp-move-row">{moves.map((move, index) => {
    const face = move[0], prime = move.includes("′"), twice = move.includes("2");
    const faceName = face === "R" ? "Phải" : face === "L" ? "Trái" : face === "U" ? "Trên" : face === "D" ? "Dưới" : face === "F" ? "Trước" : "Sau";
    const direction = twice ? "Nửa vòng" : face === "R" ? prime ? "Phải xuống" : "Phải lên" : face === "U" ? prime ? "Trên sang phải" : "Trên sang trái" : `${faceName} ${prime ? "ngược chiều" : "thuận chiều"}`;
    return <article className={`rp-move-card face-${face}${prime ? " is-prime" : ""}`} key={`${move}-${index}`}><b className="rp-move-label">{move}</b><div className="rp-move-grid" aria-label={`${move}: ${direction}`}><i /><i /><i /><i /><i /><i /><i /><i /><i /><span>{twice ? "↻" : face === "R" ? prime ? "↓" : "↑" : face === "U" ? prime ? "→" : "←" : prime ? "↺" : "↻"}</span></div><small>{direction}</small></article>;
  })}</div>;
}

export default function RubikPreview() {
  const [screen, setScreen] = useState<Screen>("scan");
  const [faceIndex, setFaceIndex] = useState(0);
  const [groupIndex, setGroupIndex] = useState(0);
  const screenIndex = ["scan", "orient", "guide"].indexOf(screen);
  const group = groups[groupIndex];
  return <main className="rp-page"><div className="rp-shell">
    <header className="rp-header"><a href="/rubik" className="rp-brand"><span><Cuboid size={21} /></span><b>NHÀ MÌNH <small> / RUBIK</small></b></a><span className="rp-review-tag">WIREFRAME · BẢN DUYỆT</span></header>
    <section className="rp-intro"><div><span>THIẾT KẾ MOBILE-FIRST</span><h1>Học xoay,<br /><em>theo cách dễ hiểu.</em></h1><p>Chọn khối · xác nhận màu · làm theo từng lượt xoay.</p></div><div className="rp-cube-art" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></section>
    <nav className="rp-progress" aria-label="Luồng hướng dẫn">{[{ id: "scan", label: "Nhận diện" }, { id: "orient", label: "Cách cầm" }, { id: "guide", label: "Từng lượt xoay" }].map((item, index) => <button key={item.id} type="button" className={screen === item.id ? "is-active" : index < screenIndex ? "is-done" : ""} onClick={() => setScreen(item.id as Screen)}><span>{index < screenIndex ? <Check size={14} /> : `0${index + 1}`}</span><b>{item.label}</b><i /></button>)}</nav>

    {screen === "scan" && <section className="rp-panel"><header className="rp-panel-head"><div><span>BƯỚC 01 · QUÉT MÀU</span><h2>Chọn khối của bạn</h2><p>Đặt từng mặt vào khung. Kiểm tra lại màu trước khi tiếp tục.</p></div><small>0 / 6 mặt</small></header><div className="rp-size-choice"><button type="button" className="is-active"><b>2×2</b><span>Khối nhỏ · 8 góc</span><Check size={16} /></button><button type="button"><b>3×3</b><span>Khối cổ điển</span></button></div><div className="rp-scan-layout"><div className="rp-camera"><div className="rp-camera-frame"><span className="rp-corner tl" /><span className="rp-corner tr" /><span className="rp-corner bl" /><span className="rp-corner br" /><Camera size={31} /><b>Đưa mặt khối vào khung</b><small>Giữ máy song song · đủ sáng</small><label>MẶT {faces[faceIndex].key} · {faces[faceIndex].name.toUpperCase()}</label></div><button className="rp-primary"><Camera size={17} /> Chụp mặt này</button><div className="rp-face-nav"><button onClick={() => setFaceIndex((faceIndex + 5) % 6)}>← Mặt trước</button><span>{faceIndex + 1} / 6</span><button onClick={() => setFaceIndex((faceIndex + 1) % 6)}>Mặt tiếp →</button></div></div><div className="rp-color-check"><div className="rp-small-head"><b>Kiểm tra màu đã nhận</b><span>Chạm ô để sửa</span></div><div className="rp-edit-grid">{faces[faceIndex].stickers.map((color, index) => <i key={index} style={{ background: colors[color as keyof typeof colors] }} />)}</div><div className="rp-swatches">{Object.entries(colors).map(([name, color]) => <span key={name}><i style={{ background: color }} />{name === "white" ? "Trắng" : name === "yellow" ? "Vàng" : name === "red" ? "Đỏ" : name === "orange" ? "Cam" : name === "blue" ? "Xanh dương" : "Xanh lá"}</span>)}</div><div className="rp-helper"><b>Mẹo nhỏ</b><p>Ánh sáng đều giúp camera nhận màu chính xác hơn.</p></div></div></div><div className="rp-panel-foot"><button className="rp-quiet" onClick={() => setScreen("guide")}>Xem khối mẫu 2×2</button><button className="rp-primary" onClick={() => setScreen("orient")}>Tiếp tục <ArrowRight size={16} /></button></div></section>}

    {screen === "orient" && <section className="rp-panel"><header className="rp-panel-head"><div><span>BƯỚC 02 · CÁCH CẦM KHỐI</span><h2>Mặt nào hướng về bạn?</h2><p>Chọn mặt trước. Minh họa sẽ xoay theo cách cầm bạn chọn.</p></div></header><div className="rp-orient-layout"><div className="rp-orient-options">{faces.map(face => <button key={face.key} className={face.key === "F" ? "is-active" : ""}><i style={{ background: face.color }} /><span><b>{face.name}</b><small>Mặt {face.key}</small></span>{face.key === "F" && <Check size={17} />}</button>)}</div><div className="rp-net">{faces.map(face => <CubeFace key={face.key} face={face} selected={face.key === "F"} />)}</div></div><div className="rp-panel-foot"><button className="rp-quiet" onClick={() => setScreen("scan")}><ArrowLeft size={16} /> Quay lại</button><button className="rp-primary" onClick={() => setScreen("guide")}>Xem hướng dẫn <ArrowRight size={16} /></button></div></section>}

    {screen === "guide" && <section className="rp-panel"><header className="rp-panel-head rp-guide-head"><div><span>BƯỚC 03 · HƯỚNG DẪN XOAY</span><h2>Giải khối 2×2 mẫu</h2><p>Ba nhóm bước · ký hiệu và chiều xoay rõ ràng.</p></div><button className="rp-demo-chip"><Sparkles size={15} /> Khối mẫu</button></header><div className="rp-cube-state"><div><b>Trạng thái hiện tại</b><small>Chọn bước để xem mặt cần xoay</small></div><div className="rp-cube-net">{faces.map(face => <CubeFace key={face.key} face={face} selected={face.key === "U"} />)}</div></div><div className="rp-guide-layout"><nav className="rp-groups">{groups.map((item, index) => <button key={item.title} className={groupIndex === index ? "is-active" : ""} onClick={() => setGroupIndex(index)}><span>0{index + 1}</span><b>{item.title}</b><ChevronRight size={15} /></button>)}</nav><article className="rp-step-card"><div className="rp-step-heading"><span>BƯỚC {groupIndex + 1} / 3</span><h3>{group.title}</h3><p>{group.goal}</p></div><div className="rp-turn-target"><div className="rp-target-face"><span>{group.moves[0][0]}</span><i>↻</i></div><div><b>Mặt trên · U</b><small>Nhìn thẳng vào mặt đang xoay</small></div></div><div className="rp-move-heading"><b>THỨ TỰ CÁC LƯỢT</b><span>{group.moves.length} lượt</span></div><MoveCards moves={group.moves} /><div className="rp-explain"><Sparkles size={16} /><p>Mũi tên tính theo hướng nhìn trực diện vào mặt ghi trên thẻ. Dấu ′ là ngược chiều kim đồng hồ.</p></div><div className="rp-panel-foot"><button className="rp-quiet" onClick={() => setGroupIndex(Math.max(0, groupIndex - 1))} disabled={!groupIndex}><ArrowLeft size={16} /> Bước trước</button><button className="rp-primary" onClick={() => setGroupIndex((groupIndex + 1) % groups.length)}>{groupIndex === 2 ? "Xem lại" : "Bước tiếp"} <ArrowRight size={16} /></button></div></article></div></section>}
    <footer className="rp-footer"><span>BẢN PHÁC THẢO ĐỂ GÓP Ý</span><a href="/rubik">Quay lại portal hiện tại ↗</a></footer>
  </div></main>;
}
