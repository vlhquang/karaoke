"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, ChevronDown, Cuboid, FlipHorizontal2, RotateCcw, ScanLine, Sparkles, Upload } from "lucide-react";
import "./rubik.css";

type ColorKey = "white" | "yellow" | "red" | "orange" | "blue" | "green";
type CubeSize = 2 | 3;
type FaceKey = "U" | "R" | "F" | "D" | "L" | "B";
const COLORS: Record<ColorKey, { label: string; hex: string; ink: string }> = {
  white: { label: "Trắng", hex: "#f7f5ee", ink: "#1b2929" }, yellow: { label: "Vàng", hex: "#f4c542", ink: "#342900" }, red: { label: "Đỏ", hex: "#ed5a53", ink: "#fff" }, orange: { label: "Cam", hex: "#f28b45", ink: "#38200c" }, blue: { label: "Xanh dương", hex: "#4b88d5", ink: "#fff" }, green: { label: "Xanh lá", hex: "#55aa79", ink: "#fff" },
};
const FACE_NAMES: Record<FaceKey, string> = { U: "Trên", R: "Phải", F: "Trước", D: "Dưới", L: "Trái", B: "Sau" };
const FACE_ORDER: FaceKey[] = ["U", "R", "F", "D", "L", "B"];
const DEFAULT_FACE_COLORS: Record<FaceKey, ColorKey> = { U: "white", R: "red", F: "green", D: "yellow", L: "orange", B: "blue" };
const DEMO_2X2: Record<FaceKey, ColorKey[]> = {
  U: ["blue", "yellow", "red", "white"],
  R: ["orange", "blue", "yellow", "green"],
  F: ["yellow", "red", "white", "orange"],
  D: ["green", "white", "orange", "blue"],
  L: ["red", "green", "blue", "yellow"],
  B: ["white", "orange", "green", "red"],
};
const STEPS: Record<CubeSize, { title: string; goal: string; alg: string; moves: string; face: FaceKey; note: string }[]> = {
  3: [
    { title: "Tạo dấu cộng trắng", goal: "Xếp bốn viên cạnh trắng quanh tâm trắng. Màu cạnh bên cũng cần khớp với tâm cùng màu.", alg: "Trực quan", moves: "Xoay từng cạnh trắng lên mặt trên; đưa màu cạnh trùng với tâm bên cạnh.", face: "U", note: "Giữ mặt trắng ở trên. Bước này chủ yếu quan sát và thử xoay từng viên cạnh." },
    { title: "Hoàn thành tầng trắng", goal: "Đưa bốn góc có màu trắng vào đúng vị trí để hoàn tất mặt trắng và tầng đầu.", alg: "R U R′ U′", moves: "Lặp công thức cho từng góc trắng, đặt góc ngay dưới vị trí cần đưa lên.", face: "F", note: "Giữ trắng trên, mặt cần thao tác hướng về phía bạn. Dấu ′ nghĩa là xoay ngược chiều kim đồng hồ." },
    { title: "Xếp tầng giữa", goal: "Đưa bốn cạnh không có màu vàng vào đúng vị trí ở tầng giữa.", alg: "U R U′ R′ U′ F′ U F", moves: "Cạnh đi sang phải: dùng công thức bên trái. Cạnh đi sang trái: dùng U′ L′ U L U F U′ F′.", face: "F", note: "Giữ trắng trên và vàng dưới. Canh màu mặt trước của cạnh với tâm trước trước khi chèn." },
    { title: "Tạo dấu cộng vàng", goal: "Tạo hình dấu cộng trên mặt vàng; chưa cần khớp màu cạnh bên.", alg: "F R U R′ U′ F′", moves: "Lặp 1–3 lần, xoay mặt U để đặt hình chấm, chữ L hoặc đường thẳng đúng hướng.", face: "U", note: "Giữ vàng trên. Nếu có đường thẳng, đặt đường nằm ngang trước khi làm công thức." },
    { title: "Khớp các cạnh vàng", goal: "Xoay mặt U để màu cạnh vàng khớp với màu tâm bốn mặt bên.", alg: "R U R′ U R U2 R′", moves: "Dùng công thức để đổi chỗ cạnh; xoay U và lặp đến khi cả bốn cạnh khớp.", face: "U", note: "Giữ vàng trên. Có thể chỉ cần xoay U nếu các cạnh đã ở đúng vị trí." },
    { title: "Đặt đúng các góc vàng", goal: "Đưa từng góc vàng về đúng vị trí, dù góc có thể còn xoay sai hướng.", alg: "U R U′ L′ U R′ U′ L", moves: "Lặp công thức, dùng góc đúng vị trí làm mốc ở trước-phải nếu có.", face: "F", note: "Một góc đúng vị trí có đủ ba màu khớp với ba tâm xung quanh." },
    { title: "Xoay góc và hoàn tất", goal: "Xoay đúng hướng từng góc vàng rồi căn chỉnh mặt trên.", alg: "R′ D′ R D", moves: "Đặt góc sai ở trước-phải-trên, lặp công thức đến khi vàng hướng lên. Chỉ xoay U để chuyển góc kế tiếp.", face: "F", note: "Khối có thể trông rối trong bước này. Giữ nguyên cách cầm và hoàn thành đủ các góc rồi mới đánh giá." },
  ],
  2: [
    { title: "Tạo mặt trắng", goal: "Tìm bốn góc có sticker trắng rồi xoay chúng để ghép thành một mặt trắng.", alg: "R U R′ U′", moves: "Bắt đầu với góc trắng ở trước-phải-trên. Lặp công thức ngắn để đưa góc vào lớp trắng; sau đó xoay U chuyển góc kế tiếp.", face: "U", note: "Mặt trắng là mặt hướng lên trong minh họa. Làm chậm và quan sát ba màu trên từng góc." },
    { title: "Xếp đúng vị trí các góc", goal: "Giữ mặt trắng hoàn chỉnh ở dưới và sắp xếp các góc tầng trên sao cho màu bên khớp nhau.", alg: "U R U′ L′ U R′ U′ L", moves: "Tìm cặp góc có màu bên trùng nhau. Giữ cặp đó ở phía sau rồi áp dụng công thức để đổi các góc còn lại.", face: "F", note: "Ở 2×2 không có cạnh hay tâm. Một góc đúng chỗ khi bộ ba màu của nó nằm giữa đúng ba mặt màu." },
    { title: "Xoay góc vàng để hoàn tất", goal: "Đưa mặt vàng lên trên, rồi căn chỉnh lớp trên để các mặt bên liền màu.", alg: "R U R′ U R U2 R′", moves: "Giữ trắng ở dưới. Đặt góc vàng chưa hướng lên tại trước-phải-trên, lặp công thức; xoay U để chuyển góc kế tiếp.", face: "F", note: "Không đổi cách cầm khối giữa chừng. Khi mọi sticker vàng hướng lên, xoay U để khớp các mặt bên." },
  ],
};

function freshFaces(size: CubeSize): Record<FaceKey, ColorKey[]> {
  return Object.fromEntries(FACE_ORDER.map(face => [face, Array(size * size).fill(DEFAULT_FACE_COLORS[face])])) as Record<FaceKey, ColorKey[]>;
}
function estimateColor(r: number, g: number, b: number): ColorKey {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  if (max < 72) return "white";
  if (max - min < 35) return max > 175 && r > 155 && g > 145 && b > 130 ? "white" : "orange";
  const hue = r === max ? ((g - b) / delta + (g < b ? 6 : 0)) * 60 : g === max ? ((b - r) / delta + 2) * 60 : ((r - g) / delta + 4) * 60;
  if (hue < 18 || hue >= 345) return "red";
  if (hue < 43) return "orange";
  if (hue < 78) return "yellow";
  if (hue < 165) return "green";
  if (hue < 260) return "blue";
  return "red";
}

function FaceNet({ size, faces, activeFace, onSticker, highlightedFace }: { size: CubeSize; faces: Record<FaceKey, ColorKey[]>; activeFace?: FaceKey; onSticker?: (face: FaceKey, index: number) => void; highlightedFace?: FaceKey }) {
  const layout: { face: FaceKey; col: number; row: number }[] = [{ face: "U", col: 1, row: 0 }, { face: "L", col: 0, row: 1 }, { face: "F", col: 1, row: 1 }, { face: "R", col: 2, row: 1 }, { face: "B", col: 3, row: 1 }, { face: "D", col: 1, row: 2 }];
  return <div className={`rubik-net rubik-grid-${size}`} aria-label="Sơ đồ màu các mặt Rubik">{layout.map(({ face, col, row }) => <div key={face} className={`rubik-net-face rubik-at-${col}-${row}${highlightedFace === face ? " is-highlighted" : ""}`}><small>{face} · {FACE_NAMES[face]}</small><div className="rubik-stickers" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>{faces[face].map((color, index) => <button key={index} type="button" aria-label={`${FACE_NAMES[face]}, ô ${index + 1}: ${COLORS[color].label}`} title={`${COLORS[color].label} · nhấn để đổi màu`} disabled={!onSticker || (activeFace !== undefined && activeFace !== face)} onClick={() => onSticker?.(face, index)} style={{ backgroundColor: COLORS[color].hex, color: COLORS[color].ink }} />)}</div></div>)}</div>;
}

function MoveArt({ face, size }: { face: FaceKey; size: CubeSize }) {
  const clockwise = face !== "L" && face !== "D";
  return <div className="rubik-move-art" aria-label={`Minh họa xoay mặt ${FACE_NAMES[face]}`}><div className="rubik-art-cube" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>{Array.from({ length: size * size }, (_, index) => <span key={index} className={index < size ? "is-turning" : ""} style={{ background: index < size ? COLORS[DEFAULT_FACE_COLORS[face]].hex : ["#f7f5ee", "#4b88d5", "#55aa79", "#f4c542"][index % 4] }} />)}</div><span className={`rubik-turn-arrow ${clockwise ? "clockwise" : "counterclockwise"}`}>{clockwise ? "↻" : "↺"}</span><div className="rubik-art-caption"><b>{face}{clockwise ? "" : "′"}</b><span>{FACE_NAMES[face]} · {clockwise ? "thuận" : "ngược"} chiều kim đồng hồ khi nhìn thẳng vào mặt</span></div></div>;
}

function MoveSequence({ notation }: { notation: string }) {
  const moves = notation === "Trực quan" ? ["U", "R", "U′", "R′"] : notation.split(/\s+/).filter(Boolean);
  return <div className="rubik-move-sequence" aria-label="Danh sách từng lượt xoay">
    <div className="rubik-sequence-heading"><span><b>XOAY LẦN LƯỢT</b><small>Mũi tên nhìn trực diện vào mặt đang xoay</small></span><span>{moves.length} lượt</span></div>
    <div className="rubik-move-cards">{moves.map((move, index) => {
      const face = move[0] as FaceKey, reverse = move.includes("′"), twice = move.includes("2");
      const direction = face === "R" ? (reverse ? "Phải xuống" : "Phải lên") : face === "L" ? (reverse ? "Trái xuống" : "Trái lên") : face === "U" ? (reverse ? "Trên sang phải" : "Trên sang trái") : face === "D" ? (reverse ? "Dưới sang trái" : "Dưới sang phải") : `${FACE_NAMES[face]} ${reverse ? "ngược" : "thuận"} chiều`;
      const arrow = twice ? "↻" : face === "R" ? (reverse ? "↓" : "↑") : face === "L" ? (reverse ? "↑" : "↓") : face === "U" ? (reverse ? "→" : "←") : face === "D" ? (reverse ? "←" : "→") : (reverse ? "↺" : "↻");
      return <div className={`rubik-move-card face-${face}`} key={`${move}-${index}`}><b className="rubik-move-label">{move}</b><div className="rubik-move-grid" aria-label={`${move}: ${direction}`}><i /><i /><i /><i /><i /><i /><i /><i /><i /><span>{twice ? `${arrow}${arrow}` : arrow}</span></div><small>{twice ? "Nửa vòng · 180°" : direction}</small></div>;
    })}</div>
    <p className="rubik-sequence-footnote">Dấu ′ nghĩa là xoay ngược chiều. Số 2 nghĩa là xoay nửa vòng (180°).</p>
  </div>;
}

export default function RubikGuide() {
  const [size, setSize] = useState<CubeSize>(3);
  const [faces, setFaces] = useState<Record<FaceKey, ColorKey[]>>(freshFaces(3));
  const [demoMode, setDemoMode] = useState(false);
  const [scannedFaces, setScannedFaces] = useState<FaceKey[]>([]);
  const [scanFace, setScanFace] = useState(0);
  const [fixedFace, setFixedFace] = useState<FaceKey>("F");
  const [stage, setStage] = useState<"scan" | "choose" | "solve">("scan");
  const [stepIndex, setStepIndex] = useState(0);
  const [cameraError, setCameraError] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [flash, setFlash] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const currentFace = FACE_ORDER[scanFace];
  const steps = STEPS[size];
  const step = steps[stepIndex];
  const scannedCount = scannedFaces.length;

  useEffect(() => () => { streamRef.current?.getTracks().forEach(track => track.stop()); if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);
  useEffect(() => {
    if (!cameraOpen || !cameraActive || !streamRef.current || !videoRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    void videoRef.current.play().catch(() => setCameraError("Không thể phát camera. Hãy dùng nút tải ảnh để tiếp tục."));
  }, [cameraActive, cameraOpen]);

  const updateSticker = (face: FaceKey, index: number) => setFaces(previous => ({ ...previous, [face]: previous[face].map((color, i) => i === index ? (Object.keys(COLORS) as ColorKey[])[((Object.keys(COLORS) as ColorKey[]).indexOf(color) + 1) % 6] : color) }));
  const chooseSize = (next: CubeSize) => { setSize(next); setDemoMode(false); setFaces(freshFaces(next)); setScannedFaces([]); setScanFace(0); setStage("scan"); setStepIndex(0); };
  const startDemo = () => { setSize(2); setDemoMode(true); setFaces(DEMO_2X2); setScannedFaces(FACE_ORDER); setFixedFace("F"); setScanFace(0); setStepIndex(0); setStage("solve"); };
  const stopCamera = () => { streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null; setCameraActive(false); setCameraOpen(false); };
  const openCamera = async () => {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) { setCameraError("Trình duyệt không hỗ trợ camera ở địa chỉ này. Hãy tải ảnh mặt Rubik lên để tiếp tục."); return; }
    try { streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }); setCameraActive(true); setCameraOpen(true); }
    catch { setCameraError("Chưa bật được camera. Hãy cấp quyền camera hoặc tải ảnh mặt Rubik lên."); }
  };
  const processImage = (file: File) => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    const url = URL.createObjectURL(file); setPhotoUrl(url);
    const image = new Image(); image.onload = () => {
      const canvas = document.createElement("canvas"), context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      const n = size, square = Math.min(image.width, image.height) * 0.65, left = (image.width - square) / 2, top = (image.height - square) / 2;
      canvas.width = canvas.height = n * 3;
      context.drawImage(image, left, top, square, square, 0, 0, n * 3, n * 3);
      const colors = Array.from({ length: n * n }, (_, i) => { const x = (i % n) * 3 + 1, y = Math.floor(i / n) * 3 + 1, data = context.getImageData(x, y, 1, 1).data; return estimateColor(data[0], data[1], data[2]); });
      setFaces(previous => ({ ...previous, [currentFace]: colors }));
      setScannedFaces(previous => previous.includes(currentFace) ? previous : [...previous, currentFace]);
    };
    image.src = url;
  };
  const captureFrame = () => {
    const video = videoRef.current; if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas"); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    const context = canvas.getContext("2d"); if (!context) return;
    context.drawImage(video, 0, 0); canvas.toBlob(blob => { if (!blob) return; processImage(new File([blob], "rubik-face.jpg", { type: "image/jpeg" })); setFlash(value => value + 1); stopCamera(); }, "image/jpeg", 0.92);
  };
  const changeFace = (direction: number) => { setScanFace(index => (index + direction + FACE_ORDER.length) % FACE_ORDER.length); if (photoUrl) { URL.revokeObjectURL(photoUrl); setPhotoUrl(""); } };
  const cubeCounts = useMemo(() => Object.values(faces).flat().reduce<Record<ColorKey, number>>((counts, color) => { counts[color] += 1; return counts; }, { white: 0, yellow: 0, red: 0, orange: 0, blue: 0, green: 0 }), [faces]);

  return <main className="rubik-page">
    <div className="rubik-shell">
      <header className="rubik-header"><div className="rubik-brand"><span><Cuboid size={23} /></span><div><b>HỌC XOAY RUBIK</b><small>Hướng dẫn cơ bản · dành cho người mới</small></div></div><span className="rubik-header-note"><Sparkles size={15} /><span>Học từng bước, không cần vội</span></span></header>
      <section className="rubik-hero"><div><span className="rubik-eyebrow">TỪ LẦN XOAY ĐẦU TIÊN</span><h1>Giải Rubik, từng<br /><em>bước một.</em></h1><p>Chọn khối của bạn, quét từng mặt và làm theo hướng dẫn trực quan ngay trên màn hình.</p></div><div className="rubik-hero-cube" aria-hidden="true"><span className="hero-face hero-top">✦</span><span className="hero-face hero-left">＋</span><span className="hero-face hero-right">↻</span></div></section>
      <nav className="rubik-stepper" aria-label="Đi tới phần hướng dẫn"><a href="#rubik-scan"><span>01</span><b>Chọn & quét</b><i /></a><a href="#rubik-orientation"><span>02</span><b>Chọn mặt</b><i /></a><a href="#rubik-steps"><span>03</span><b>Các bước xoay</b></a></nav>

      <section id="rubik-scan" className="rubik-panel rubik-scan-panel"><div className="rubik-panel-heading"><div><span className="rubik-eyebrow">BƯỚC 01 · NHẬN DIỆN KHỐI</span><h2>Chọn khối và quét màu</h2><p>Chụp từng mặt dưới ánh sáng tốt. Bạn có thể chạm vào ô màu để sửa kết quả.</p></div><span className="rubik-progress-pill"><ScanLine size={15} /> {scannedCount}/6 mặt</span></div>
        <div className="rubik-size-picker" role="group" aria-label="Chọn loại Rubik">{([2, 3] as CubeSize[]).map(value => <button key={value} type="button" className={size === value ? "is-selected" : ""} onClick={() => chooseSize(value)}><span className={`rubik-mini-cube size-${value}`}>{Array.from({ length: value * value }, (_, i) => <i key={i} />)}</span><span><b>Rubik {value}×{value}</b><small>{value === 2 ? "2×2 · 8 viên góc" : "3×3 · khối phổ biến nhất"}</small></span>{size === value && <Check size={18} />}</button>)}</div>
        <div className="rubik-demo-banner"><span><Sparkles size={17} /></span><div><b>Muốn xem thử trước?</b><small>Mở khối 2×2 mẫu đã xáo trộn, không cần camera.</small></div><button type="button" onClick={startDemo}>Xem thử <ArrowRight size={15} /></button></div>
        <div className="rubik-scan-layout"><div className="rubik-camera-column"><div className={`rubik-camera-view${cameraOpen ? " is-live" : ""}`} key={flash}><div className="rubik-camera-corner tl" /><div className="rubik-camera-corner tr" /><div className="rubik-camera-corner bl" /><div className="rubik-camera-corner br" />{cameraOpen ? <><video ref={videoRef} playsInline muted aria-label="Hình ảnh camera để quét Rubik" /><div className="rubik-camera-guide" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>{Array.from({ length: size * size }, (_, i) => <i key={i} />)}</div></> : photoUrl ? <div className="rubik-photo-preview" style={{ backgroundImage: `url(${photoUrl})` }}><span>Ảnh đã quét · chỉnh màu bên phải</span></div> : <div className="rubik-camera-placeholder"><span><Camera size={29} /></span><b>Đặt mặt Rubik vào khung</b><small>Giữ máy song song với mặt khối</small></div>}<span className="rubik-camera-face-label">MẶT {currentFace} · {FACE_NAMES[currentFace].toUpperCase()}</span></div><div className="rubik-camera-actions">{cameraOpen ? <><button className="rubik-button primary" type="button" onClick={captureFrame}><Camera size={17} /> Chụp mặt này</button><button className="rubik-button ghost" type="button" onClick={stopCamera}>Đóng camera</button></> : <><button className="rubik-button primary" type="button" onClick={openCamera}><Camera size={17} /> Mở camera</button><button className="rubik-button secondary" type="button" onClick={() => fileRef.current?.click()}><Upload size={17} /> Tải ảnh lên</button></>}<input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={event => { const file = event.target.files?.[0]; if (file) processImage(file); event.currentTarget.value = ""; }} /></div>{cameraError && <div className="rubik-inline-note" role="status">{cameraError}</div>}<div className="rubik-scan-nav"><button type="button" onClick={() => changeFace(-1)}><ArrowLeft size={15} /> Mặt trước</button><span>{scanFace + 1} / 6</span><button type="button" onClick={() => changeFace(1)}>Mặt tiếp <ArrowRight size={15} /></button></div></div>
          <div className="rubik-color-column"><div className="rubik-color-heading"><div><b>Kiểm tra màu đã nhận</b><span>Nhấn ô màu để đổi màu.</span></div><span>{size}×{size}</span></div><div className="rubik-active-face"><span className="rubik-face-badge">{currentFace}</span><div><b>Mặt {FACE_NAMES[currentFace].toLowerCase()}</b><small>Quét lần lượt đủ 6 mặt</small></div><ChevronDown size={17} /></div><div className="rubik-edit-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>{faces[currentFace].map((color, index) => <button key={index} type="button" onClick={() => updateSticker(currentFace, index)} aria-label={`Chỉnh màu ô ${index + 1}: ${COLORS[color].label}`} title={`Nhấn để đổi · ${COLORS[color].label}`} style={{ backgroundColor: COLORS[color].hex, color: COLORS[color].ink }}><span>{COLORS[color].label}</span></button>)}</div><div className="rubik-palette">{(Object.keys(COLORS) as ColorKey[]).map(color => <span key={color}><i style={{ background: COLORS[color].hex }} />{COLORS[color].label}</span>)}</div><div className="rubik-scan-hint"><b>Mẹo quét nhanh</b><p>Giữ khối chắc tay, tránh bóng đèn phản chiếu và đặt cả mặt phẳng trong khung hình.</p></div></div>
        </div>
        <div className="rubik-scan-bottom"><div className="rubik-counts">{(Object.keys(COLORS) as ColorKey[]).map(color => <span key={color}><i style={{ background: COLORS[color].hex }} />{cubeCounts[color]}</span>)}</div><button className="rubik-button primary rubik-continue" type="button" onClick={() => { setStage("choose"); setStepIndex(0); }}>Tiếp tục chọn mặt <ArrowRight size={17} /></button></div>
      </section>

      <section id="rubik-orientation" className="rubik-panel rubik-choose-panel"><div className="rubik-panel-heading"><div><span className="rubik-eyebrow">BƯỚC 02 · CÁCH CẦM KHỐI</span><h2>Chọn mặt hướng về bạn</h2><p>Mặt trước là mặt đối diện với bạn. Giữ nguyên khối theo hướng này khi làm các bước.</p></div></div><div className="rubik-choose-layout"><div className="rubik-face-options" role="group" aria-label="Chọn mặt cố định">{FACE_ORDER.map(face => <button key={face} className={fixedFace === face ? "is-selected" : ""} type="button" onClick={() => setFixedFace(face)}><i style={{ background: COLORS[faces[face][Math.floor(size * size / 2)]].hex }} /><span><b>{FACE_NAMES[face]}</b><small>Mặt {face} · {COLORS[faces[face][Math.floor(size * size / 2)]].label}</small></span>{fixedFace === face && <Check size={17} />}</button>)}</div><div className="rubik-net-preview"><FaceNet size={size} faces={faces} highlightedFace={fixedFace} /><p><FlipHorizontal2 size={16} /> Mặt viền sáng là mặt đang hướng về bạn.</p></div></div><div className="rubik-scan-bottom"><button className="rubik-button secondary" type="button" onClick={() => setStage("scan")}><ArrowLeft size={17} /> Quay lại quét</button><button className="rubik-button primary rubik-continue" type="button" onClick={() => { setStage("solve"); setStepIndex(0); }}>Bắt đầu giải <ArrowRight size={17} /></button></div></section>

      <section id="rubik-steps" className="rubik-panel rubik-solve-panel"><div className="rubik-panel-heading"><div><span className="rubik-eyebrow">BƯỚC 03 · GIẢI THEO TỪNG NHÓM</span><h2>{size}×{size} · {steps.length} nhóm bước cơ bản</h2><p>{demoMode ? "Đang xem trạng thái mẫu 2×2 đã xáo trộn." : "Xoay theo các thẻ từ trái sang phải, sau đó cuộn xuống bước kế tiếp."}</p></div></div>{demoMode && <div className="rubik-demo-state"><div><span className="rubik-demo-dot" /><b>Khối mẫu 2×2 · đã xáo trộn</b><small>Trạng thái mẫu để tham khảo màu các mặt trước khi đọc hướng dẫn xoay.</small></div><FaceNet size={2} faces={faces} highlightedFace={step.face} /></div>}<div className="rubik-step-stack">{steps.map((item, index) => <article className="rubik-step-detail" id={`rubik-step-${index+1}`} key={item.title}><div className="rubik-step-detail-heading"><span>BƯỚC {String(index+1).padStart(2,"0")} / {String(steps.length).padStart(2,"0")}</span><h3>{item.title}</h3><p>{item.goal}</p></div><MoveSequence notation={item.alg} /><div className="rubik-algorithm"><span>MỤC TIÊU VÀ CÁCH LÀM</span><p>{item.moves}</p></div><div className="rubik-step-tip"><Sparkles size={17} /><p>{item.note}<br /><span>Ký hiệu thuận/ngược được tính khi nhìn trực diện vào mặt ghi trên thẻ.</span></p></div></article>)}</div></section>
      <footer className="rubik-footer"><span>Học chậm một chút, xoay đúng hơn một chút.</span><span>Ảnh được xử lý ngay trên thiết bị của bạn.</span></footer>
    </div>
  </main>;
}
