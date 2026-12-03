"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Camera, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, Copy, Cuboid, ImagePlus, LoaderCircle, Pause, Play, RotateCcw, ScanLine, Sparkles, Upload, X } from "lucide-react";
import { applyMove, applyMoves, cloneFaces, COLORS, COLOR_KEYS, describeMove, FACE_NAMES, FACE_ORDER, isSolved, rotateFace, validateCube, type ColorKey, type FaceKey, type Faces, type Move } from "./cube2";
import { EXAMPLE_PHOTOS, PHOTO_EXAMPLE } from "./example2";
import { sampleSticker, type Point } from "./color-sampling";
import { CubeNet, CubeView } from "./Cube2View";
import { MoveComparison, MoveReference } from "./MoveDiagram";
import "./rubik2.css";

const Basics3x3 = dynamic(() => import("./RubikGuide3x3"), { loading: () => <p className="r2-loading">Đang mở hướng dẫn 3×3…</p> });
const STORAGE_KEY = "portal-rubik2-draft-v1";
const blankFaces = (): Faces => Object.fromEntries(FACE_ORDER.map(face => [face, Array(4).fill("white")])) as Faces;
const SCAN_HELP: Record<FaceKey, string> = {
  F: "Chọn một mặt làm mặt trước F. Ghi nhớ cạnh trên của mặt này; các bước tiếp theo dùng cùng một cách cầm.",
  R: "Từ cách cầm ban đầu, quay cả khối để thấy mặt phải. Cạnh trên của khối vẫn ở trên ảnh.",
  B: "Nhìn thẳng vào mặt sau. Cạnh trên của khối vẫn ở trên ảnh; không lật ngược ảnh.",
  L: "Nhìn thẳng vào mặt trái. Cạnh trên của khối vẫn ở trên ảnh.",
  U: "Từ cách cầm ban đầu, nghiêng khối để nhìn mặt trên. Cạnh giáp mặt trước F nằm ở dưới ảnh.",
  D: "Từ cách cầm ban đầu, nghiêng khối để nhìn mặt dưới. Cạnh giáp mặt trước F nằm ở trên ảnh.",
};
type Stage = "input" | "review" | "solve";
type Photo = { url: string; canvas: HTMLCanvasElement; face: FaceKey; points: (Point | null)[] };

export default function RubikGuide() {
  const [mode, setMode] = useState<2 | 3>(2);
  const [stage, setStage] = useState<Stage>("input");
  const [faces, setFaces] = useState<Faces>(blankFaces);
  const [confirmed, setConfirmed] = useState<FaceKey[]>([]);
  const [currentFace, setCurrentFace] = useState<FaceKey>("F");
  const [brush, setBrush] = useState<ColorKey>("white");
  const [example, setExample] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [cameraState, setCameraState] = useState<"closed" | "opening" | "open">("closed");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [moves, setMoves] = useState<Move[] | null>(null);
  const [cursor, setCursor] = useState(0);
  const [solving, setSolving] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1800);
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequest = useRef(0);
  const imageRequest = useRef(0);
  const workerRef = useRef<Worker | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const validation = useMemo(() => validateCube(faces), [faces]);
  const ready = confirmed.length === 6 && validation.ok;
  const frames = useMemo(() => {
    const states = [faces];
    for (const move of moves ?? []) states.push(applyMove(states[states.length - 1], move));
    return states;
  }, [faces, moves]);
  const displayedFaces = frames[cursor] ?? faces;
  const afterNextMove = frames[cursor + 1];
  const nextMove = moves?.[cursor];
  const complete = moves !== null && cursor === moves.length;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft.version === 1 && FACE_ORDER.every(face => Array.isArray(draft.faces?.[face]) && draft.faces[face].length === 4 && draft.faces[face].every((c: ColorKey) => COLOR_KEYS.includes(c)))) {
          setFaces(draft.faces);
          setConfirmed(FACE_ORDER.filter(face => Array.isArray(draft.confirmed) && draft.confirmed.includes(face)));
          setExample(draft.example === true);
        }
      }
    } catch { setSaveStatus("Không lưu được trên trình duyệt này. Bạn vẫn có thể giải khối."); }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, faces, confirmed, example })); setSaveStatus("Màu đã lưu trên thiết bị"); }
    catch { setSaveStatus("Không lưu được trên trình duyệt này. Bạn vẫn có thể giải khối."); }
  }, [faces, confirmed, example, hydrated]);
  useEffect(() => () => { cameraRequest.current++; imageRequest.current++; streamRef.current?.getTracks().forEach(track => track.stop()); workerRef.current?.terminate(); }, []);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo?.url]);
  useEffect(() => {
    if (cameraState !== "open" || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    void videoRef.current.play().catch(() => { stopCamera(); setError("Không phát được camera. Bạn có thể tải ảnh hoặc nhập màu bằng tay."); });
  }, [cameraState]);
  useEffect(() => {
    if (!playing || !moves || cursor >= moves.length) { setPlaying(false); return; }
    const timer = setTimeout(() => setCursor(value => Math.min(value + 1, moves.length)), speed);
    return () => clearTimeout(timer);
  }, [playing, cursor, moves, speed]);
  useEffect(() => { if (stage !== "input") headingRef.current?.focus({ preventScroll: true }); }, [stage]);
  useEffect(() => {
    const pause = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);

  function stopCamera() {
    cameraRequest.current++;
    imageRequest.current++;
    streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null;
    setCameraState("closed");
  }
  function invalidate() {
    workerRef.current?.terminate(); workerRef.current = null;
    setSolving(false); setMoves(null); setCursor(0); setPlaying(false); setError("");
  }
  function selectFace(face: FaceKey) {
    imageRequest.current++; stopCamera(); setPhoto(null); setCurrentFace(face); setSampleIndex(0); setMessage(""); setError("");
  }
  function editFace(cells: ColorKey[]) {
    invalidate(); setExample(false);
    setFaces(previous => ({ ...previous, [currentFace]: cells }));
    setConfirmed(previous => previous.filter(face => face !== currentFace));
  }
  function loadExample() {
    imageRequest.current++; stopCamera(); setPhoto(null); invalidate();
    setFaces(cloneFaces(PHOTO_EXAMPLE)); setConfirmed([...FACE_ORDER]); setExample(true); setCurrentFace("F"); setStage("input");
    setMessage("Đã nạp 24 ô từ sáu ảnh mẫu. Kiểm tra sơ đồ rồi chọn “Kiểm tra khối”.");
  }
  function reset() {
    imageRequest.current++; stopCamera(); setPhoto(null); invalidate(); setFaces(blankFaces()); setConfirmed([]); setExample(false); setStage("input"); setCurrentFace("F"); setMessage("Đã tạo khối mới. Nhập màu và xác nhận lần lượt sáu mặt.");
  }
  function confirmFace() {
    const updated = [...new Set([...confirmed, currentFace])];
    setConfirmed(updated);
    const next = FACE_ORDER.find(face => !updated.includes(face));
    if (next) { selectFace(next); setMessage(`Đã xác nhận mặt ${currentFace}. Tiếp theo: mặt ${next} · ${FACE_NAMES[next].toLowerCase()}.`); }
    else { setPhoto(null); setMessage("Đã xác nhận đủ sáu mặt. Kiểm tra số lượng màu và sơ đồ trước khi giải."); }
  }
  async function openCamera() {
    setError(""); setPhoto(null); imageRequest.current++;
    if (!navigator.mediaDevices?.getUserMedia) { setError("Địa chỉ này chưa hỗ trợ camera. Hãy dùng HTTPS, localhost, hoặc tải ảnh lên."); return; }
    const request = ++cameraRequest.current; setCameraState("opening");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
      if (request !== cameraRequest.current) { stream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = stream; setCameraState("open");
    } catch { if (request === cameraRequest.current) { setCameraState("closed"); setError("Chưa mở được camera. Cấp quyền camera, tải ảnh hoặc nhập màu bằng tay để tiếp tục."); } }
  }
  function acceptPhoto(canvas: HTMLCanvasElement, url: string, points: (Point | null)[]) {
    const context = canvas.getContext("2d", { willReadFrequently: true }); if (!context) { URL.revokeObjectURL(url); setError("Không đọc được ảnh. Hãy thử ảnh khác hoặc nhập màu bằng tay."); return; }
    stopCamera(); setPhoto({ canvas, url, face: currentFace, points }); setSampleIndex(0);
    if (points.every(Boolean)) editFace(points.map(point => sampleSticker(context, point!)));
    setMessage("Ảnh chỉ được xử lý trên thiết bị. Kiểm tra màu và sửa bằng bảng màu trước khi xác nhận.");
  }
  function processFile(file: File) {
    setError("");
    if (!file.type.startsWith("image/")) { setError("Hãy chọn một tệp ảnh."); return; }
    if (file.size > 25 * 1024 * 1024) { setError("Ảnh lớn hơn 25 MB. Hãy chọn ảnh nhỏ hơn."); return; }
    const request = ++imageRequest.current, url = URL.createObjectURL(file), image = new Image();
    image.onload = () => {
      if (request !== imageRequest.current) { URL.revokeObjectURL(url); return; }
      const canvas = document.createElement("canvas"), scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) { URL.revokeObjectURL(url); setError("Không đọc được ảnh trên thiết bị này."); return; }
      context.drawImage(image, 0, 0, canvas.width, canvas.height); acceptPhoto(canvas, url, [null, null, null, null]);
    };
    image.onerror = () => { URL.revokeObjectURL(url); if (request === imageRequest.current) setError("Không đọc được định dạng ảnh này. Hãy dùng JPG, PNG hoặc WebP."); };
    image.src = url;
  }
  function samplePhoto(point: Point) {
    if (!photo || photo.face !== currentFace) return;
    const context = photo.canvas.getContext("2d", { willReadFrequently: true }); if (!context) return;
    const cells = [...faces[currentFace]]; cells[sampleIndex] = sampleSticker(context, point); editFace(cells);
    setPhoto(previous => previous ? { ...previous, points: previous.points.map((p, i) => i === sampleIndex ? point : p) } : null);
    setSampleIndex((sampleIndex + 1) % 4);
  }
  function capture() {
    const video = videoRef.current; if (!video?.videoWidth) return;
    const request = ++imageRequest.current;
    const side = Math.min(video.videoWidth, video.videoHeight), canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(1200, side);
    const context = canvas.getContext("2d"); if (!context) return;
    context.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => { if (blob && request === imageRequest.current) acceptPhoto(canvas, URL.createObjectURL(blob), [{ x: .32, y: .32 }, { x: .68, y: .32 }, { x: .32, y: .68 }, { x: .68, y: .68 }]); }, "image/jpeg", .9);
  }
  function beginSolve() {
    if (!ready) { setError("Hãy xác nhận đủ sáu mặt và sửa các lỗi màu trước khi giải."); return; }
    stopCamera(); setPlaying(false); setMessage(""); setStage("solve"); setSolving(true); setError(""); setMoves(null); setCursor(0);
    workerRef.current?.terminate();
    try {
      const worker = new Worker(new URL("./solver.worker.ts", import.meta.url)); workerRef.current = worker;
      worker.onmessage = (event: MessageEvent<{ moves?: Move[]; error?: string }>) => {
        if (workerRef.current !== worker) return;
        setSolving(false); worker.terminate(); workerRef.current = null;
        if (event.data.error) { setError(event.data.error); return; }
        const solution = event.data.moves;
        if (!solution || !isSolved(applyMoves(faces, solution))) { setError("Không xác minh được lời giải. Hãy kiểm tra lại màu và thử lại."); return; }
        setMoves(solution);
      };
      worker.onerror = () => { if (workerRef.current !== worker) return; worker.terminate(); workerRef.current = null; setSolving(false); setError("Không tải được bộ giải. Hãy tải lại trang rồi thử lại; màu đã nhập vẫn được lưu trên thiết bị."); };
      worker.postMessage({ faces });
    } catch { setSolving(false); setError("Trình duyệt chưa khởi động được bộ giải. Hãy thử Chrome, Safari hoặc Edge phiên bản mới."); }
  }
  function goInput() { invalidate(); stopCamera(); setStage("input"); }
  const setStep = (value: number) => { setPlaying(false); setCursor(Math.max(0, Math.min(value, moves?.length ?? 0))); };

  return <>
    <div className="r2-mode-switch" role="group" aria-label="Chọn loại Rubik"><button type="button" aria-pressed={mode === 2} onClick={() => { setMode(2); }}>Rubik 2×2 · Giải từ màu</button><button type="button" aria-pressed={mode === 3} onClick={() => { stopCamera(); setPlaying(false); setMode(3); }}>3×3 · Hướng dẫn cơ bản</button></div>
    {mode === 3 ? <Basics3x3 /> : <main className="r2-page"><div className="r2-shell">
      <header className="r2-intro"><div><span className="r2-eyebrow"><Cuboid size={17} aria-hidden="true" /> NHÀ MÌNH / RUBIK LAB</span><h1>Khối nhỏ.<br /><em>Từng lượt xoay rõ ràng.</em></h1><p>Nhập 6 mặt của Rubik 2×2. Kiểm tra màu, giữ đúng cách cầm và làm theo lời giải dành cho khối của bạn.</p></div><div className="r2-hero-art"><CubeView faces={PHOTO_EXAMPLE} /><span>2×2 · 8 viên góc · 24 ô màu</span></div></header>
      <nav className="r2-stepper" aria-label="Các bước giải Rubik">{([{ id: "input", label: "Nhập sáu mặt" }, { id: "review", label: "Kiểm tra khối" }, { id: "solve", label: "Từng lượt xoay" }] as const).map((item, index) => <button type="button" key={item.id} aria-current={stage === item.id ? "step" : undefined} disabled={item.id === "review" ? !ready : item.id === "solve" ? moves === null && !solving : false} onClick={() => { setPlaying(false); stopCamera(); setMessage(""); setStage(item.id); }}><span>{index + 1}</span><b>{item.label}</b>{stage === item.id && <span className="r2-sr"> · hiện tại</span>}</button>)}</nav>

      <MoveReference open={stage === "input"} faces={stage === "solve" && moves ? displayedFaces : ready ? faces : PHOTO_EXAMPLE} source={stage === "solve" && moves ? "trạng thái hiện tại" : ready ? "khối đã nhập" : "khối sáu ảnh mẫu"} />

      {stage === "input" && <>
        <section className="r2-example-banner"><div className="r2-example-thumb"><img src="/rubik/examples/face-6.webp" width="80" height="80" alt="Mặt trước của khối Rubik 2×2 trong bộ ảnh mẫu" /></div><div><span className="r2-eyebrow">BẮT ĐẦU TỪ MỘT KHỐI THẬT</span><h2>Thử với sáu ảnh mẫu</h2><p>Đã đọc màu và ghép hướng từ bộ ảnh của bạn.</p></div><button className="r2-button r2-primary" type="button" onClick={loadExample}><Sparkles size={17} aria-hidden="true" /> Dùng 6 ảnh mẫu</button></section>
        <section className="r2-panel"><div className="r2-panel-head"><div><span className="r2-eyebrow">NHẬP MÀU</span><h2>Sáu mặt, cùng một cách cầm</h2><p>Chọn màu rồi tô từng ô, hoặc dùng ảnh để lấy màu.</p></div><span className="r2-badge"><ScanLine size={16} aria-hidden="true" />{confirmed.length}/6 mặt đã xác nhận</span></div>
          <div className="r2-face-tabs" role="group" aria-label="Mặt cần nhập">{FACE_ORDER.map(face => <button type="button" key={face} aria-pressed={currentFace === face} onClick={() => selectFace(face)}><b>{face}</b><span>{FACE_NAMES[face]}</span>{confirmed.includes(face) && <Check size={14} aria-label="Đã xác nhận" />}</button>)}</div>
          <div className="r2-input-layout"><div className="r2-editor"><div className="r2-section-label"><h3>Mặt {currentFace} · {FACE_NAMES[currentFace].toLowerCase()}</h3><button type="button" className="r2-text-button" onClick={() => { editFace(rotateFace(faces[currentFace])); setPhoto(null); }}><RotateCcw size={16} aria-hidden="true" /> Xoay ảnh màu 90°</button></div><p className="r2-face-help">{SCAN_HELP[currentFace]}</p>
            <div className="r2-edit-grid" aria-label={`Bốn ô mặt ${currentFace}`}>{faces[currentFace].map((color, index) => <button type="button" key={index} onClick={() => editFace(faces[currentFace].map((c, i) => i === index ? brush : c))} style={{ background: COLORS[color].hex, color: COLORS[color].ink }} aria-label={`Ô ${index + 1}, ${COLORS[color].label}; tô ${COLORS[brush].label}`}><small>{index + 1}</small><b>{COLORS[color].label}</b></button>)}</div>
            <fieldset className="r2-palette"><legend>Màu đang tô: <b>{COLORS[brush].label}</b></legend><div>{COLOR_KEYS.map(color => <button type="button" key={color} aria-pressed={brush === color} onClick={() => setBrush(color)}><i style={{ background: COLORS[color].hex, color: COLORS[color].ink }}>{brush === color && <Check size={14} />}</i><span>{COLORS[color].label}</span></button>)}</div></fieldset>
            <button type="button" className="r2-button r2-primary r2-confirm" onClick={confirmFace}><Check size={18} aria-hidden="true" /> Xác nhận mặt {currentFace}</button><p className="r2-muted">{confirmed.includes(currentFace) ? "Mặt này đã xác nhận. Tô lại sẽ yêu cầu xác nhận lại." : "Các ô trắng ban đầu là màu tạm. Hãy nhập đúng màu trước khi xác nhận."}</p>
          </div><div className="r2-photo-column">
            <div className="r2-section-label"><h3><ImagePlus size={18} aria-hidden="true" /> Lấy màu từ ảnh</h3>{(photo || cameraState !== "closed") && <button type="button" className="r2-icon-button" aria-label="Đóng ảnh hoặc camera" onClick={() => { stopCamera(); imageRequest.current++; setPhoto(null); }}><X size={18} /></button>}</div>
            {cameraState === "open" ? <div className="r2-camera"><video ref={videoRef} muted playsInline aria-label="Camera mặt Rubik" /><div className="r2-camera-guide">{[1, 2, 3, 4].map(i => <span key={i}>{i}</span>)}</div><p>Đặt tâm 4 ô vào 4 dấu tròn</p></div> : photo ? <><p className="r2-muted">Chọn số ô, rồi chạm tâm ô tương ứng trên ảnh. Màu nhận diện có thể cần chỉnh lại.</p><div className="r2-sample-slots" role="group" aria-label="Chọn ô lấy mẫu">{[0, 1, 2, 3].map(i => <button type="button" key={i} aria-pressed={sampleIndex === i} onClick={() => setSampleIndex(i)}>Ô {i + 1}{photo.points[i] && <Check size={14} aria-label="Đã lấy mẫu" />}</button>)}</div><div className="r2-photo" role="button" tabIndex={0} aria-label={`Ảnh mặt ${currentFace}. Nhấp để lấy màu ô ${sampleIndex + 1}. Có thể dùng bảng màu để nhập bằng bàn phím.`} style={{ maxWidth: `${400 * photo.canvas.width / photo.canvas.height}px` }} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); samplePhoto(photo.points[sampleIndex] ?? { x: sampleIndex % 2 ? .68 : .32, y: sampleIndex < 2 ? .32 : .68 }); } }} onClick={event => { const rect = event.currentTarget.getBoundingClientRect(); samplePhoto({ x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }); }}><img src={photo.url} alt={`Ảnh mặt ${currentFace} để lấy màu từng ô`} /><div className="r2-sample-markers" aria-hidden="true">{photo.points.map((point, i) => point && <span key={i} style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}>{i + 1}</span>)}</div></div></> : <div className="r2-photo-empty"><Camera size={34} aria-hidden="true" /><b>Chụp hoặc tải một mặt</b><span>Không cần cắt ảnh chính xác.<br />Chạm vào tâm 4 ô để lấy màu.</span><div className="r2-mini-grid" aria-hidden="true"><i>1</i><i>2</i><i>3</i><i>4</i></div></div>}
            <div className="r2-photo-actions">{cameraState === "open" ? <button type="button" className="r2-button r2-primary" onClick={capture}><Camera size={17} aria-hidden="true" /> Chụp mặt {currentFace}</button> : <button type="button" className="r2-button r2-secondary" disabled={cameraState === "opening"} onClick={() => void openCamera()}>{cameraState === "opening" ? <LoaderCircle size={17} className="r2-spin" /> : <Camera size={17} aria-hidden="true" />}{cameraState === "opening" ? "Đang mở camera…" : "Mở camera"}</button>}<button type="button" className="r2-button r2-secondary" onClick={() => fileRef.current?.click()}><Upload size={17} aria-hidden="true" /> Tải ảnh</button><input hidden ref={fileRef} type="file" accept="image/*" onChange={event => { const file = event.target.files?.[0]; if (file) processFile(file); event.currentTarget.value = ""; }} /></div>
            {error && <div className="r2-alert" role="alert">{error}</div>}
            <details className="r2-help"><summary><CircleHelp size={16} aria-hidden="true" /> Cách giữ đúng hướng sáu mặt</summary><p>Luôn trở về cách cầm ban đầu sau mỗi ảnh. F hướng về bạn, U ở trên. Chụp các mặt bên với cùng cạnh trên; khi chụp U, để cạnh F ở dưới ảnh; khi chụp D, để cạnh F ở trên ảnh.</p><p>Hai màu đối diện theo bộ màu chuẩn: trắng–vàng, đỏ–cam, xanh lá–xanh dương. Rubik 2×2 không có tâm để làm mốc.</p></details>
          </div></div>
          <div className="r2-input-foot"><div className="r2-counts" aria-label="Số ô của mỗi màu">{COLOR_KEYS.map(color => <span key={color} className={validation.counts[color] !== 4 ? "is-incomplete" : ""}><i style={{ background: COLORS[color].hex }} /><span>{COLORS[color].label}</span><b>{validation.counts[color]}/4</b></span>)}</div><button type="button" className="r2-button r2-primary" disabled={!ready} onClick={() => { stopCamera(); setError(""); setMessage(""); setStage("review"); }}>Kiểm tra khối <ChevronRight size={17} aria-hidden="true" /></button></div>
          {confirmed.length === 6 && !validation.ok && <div className="r2-alert" role="alert">{validation.errors.map(item => <p key={item}>{item}</p>)}<p>Chọn mặt để sửa màu hoặc xoay ảnh màu 90°, rồi xác nhận lại.</p></div>}
        </section>
        <section className="r2-panel r2-overview"><div><span className="r2-eyebrow">ĐỐI CHIẾU</span><h2>Khối của bạn khi trải phẳng</h2><p>Tất cả các mặt được nhìn từ ngoài vào. Bấm tên mặt để chỉnh màu.</p></div><CubeNet faces={faces} activeFace={currentFace} onFace={selectFace} /></section>
      </>}

      {stage === "review" && <section className="r2-panel"><div className="r2-panel-head"><div><span className="r2-eyebrow">SẴN SÀNG XOAY</span><h2 tabIndex={-1} ref={headingRef}>Kiểm tra cách cầm khối</h2><p>F luôn hướng về bạn, U luôn ở trên. Lời giải giữ nguyên hệ mặt này từ đầu đến cuối.</p></div><span className="r2-badge r2-valid"><CheckCircle2 size={17} aria-hidden="true" /> Khối hợp lệ</span></div><div className="r2-review-layout"><div className="r2-cube-stage"><CubeView faces={faces} /><p>F: mặt trước · U: mặt trên · R: mặt phải</p></div><div><h3>Đối chiếu đủ sáu mặt</h3><CubeNet faces={faces} /><div className="r2-note"><b>Giữ cả khối cố định khi làm theo.</b><p>Ký hiệu U, R, F là vị trí mặt, không phải màu. Chiều kim đồng hồ được tính khi nhìn thẳng vào chính mặt đang xoay.</p></div></div></div><div className="r2-panel-foot"><button type="button" className="r2-button r2-secondary" onClick={goInput}>Sửa màu đã nhập</button><button type="button" className="r2-button r2-primary" onClick={beginSolve}>Tìm lời giải cho khối này</button></div></section>}

      {stage === "solve" && <section className="r2-panel r2-solver"><div className="r2-panel-head"><div><span className="r2-eyebrow">LỜI GIẢI THEO KHỐI CỦA BẠN</span><h2 tabIndex={-1} ref={headingRef}>{solving ? "Đang tìm lời giải…" : complete ? "Sáu mặt đã đồng màu!" : "Chậm một chút. Đúng từng lượt."}</h2><p>{solving ? "Bộ giải chạy ngay trên thiết bị. Màu của bạn không được gửi lên máy chủ." : moves ? `${example ? "Khối từ sáu ảnh mẫu" : "Khối đã nhập"} · ${moves.length} lượt xoay${moves.length ? " · lượt 180° được tính là một lượt" : " · khối đã hoàn thành"}.` : "Kiểm tra thông báo bên dưới để tiếp tục."}</p></div><button type="button" className="r2-button r2-secondary" onClick={goInput}>Sửa màu</button></div>
        {solving && <div className="r2-loading" role="status"><LoaderCircle className="r2-spin" size={30} /> Đang kiểm tra các lượt xoay…</div>}
        {moves !== null && <><div className="r2-solve-layout"><div className="r2-cube-stage"><span className="r2-state-label">SAU {cursor}/{moves.length} LƯỢT XOAY</span><div className="r2-cube-comparison"><div className="r2-cube-before"><span>{nextMove ? `Trước ${nextMove}` : "Khối đã hoàn thành"}</span><CubeView faces={displayedFaces} activeFace={nextMove?.[0] as FaceKey | undefined} /></div>{nextMove && afterNextMove && <div className="r2-cube-after"><span>Đích sau {nextMove}</span><CubeView faces={afterNextMove} /></div>}</div><p>F hướng về bạn · U ở trên</p><details className="r2-state-net"><summary>Xem sơ đồ sáu mặt</summary><CubeNet faces={displayedFaces} activeFace={nextMove?.[0] as FaceKey | undefined} /></details></div><div className="r2-player">
          <div className={`r2-move-cue${complete ? " is-complete" : ""}`} aria-live="polite" aria-atomic="true">{complete ? <><CheckCircle2 size={40} /><h3>{moves.length ? "Bạn đã đi hết lời giải" : "Khối này đã được giải"}</h3><p>{moves.length ? "Kiểm tra khối thật: mỗi mặt có bốn ô cùng màu. Bạn có thể xem lại bất kỳ lượt nào bên dưới." : "Sáu mặt đã đồng màu; không cần xoay thêm."}</p></> : <><span className="r2-eyebrow">TIẾP THEO · LƯỢT {cursor + 1}</span><div className="r2-current-move"><b className="r2-direction-notation">{nextMove}</b><MoveComparison move={nextMove!} faces={displayedFaces} after={afterNextMove} /></div><h3>{describeMove(nextMove!)}</h3><p>{nextMove![0] === "F" ? "Mũi tên được nhìn thẳng vào mặt trước F." : "Mũi tên chỉ tầng cần xoay khi nhìn từ mặt trước F."} Giữ nguyên vị trí cả khối.</p></>}</div>
          <div className="r2-step-controls"><button type="button" className="r2-button r2-secondary" disabled={!cursor} onClick={() => setStep(cursor - 1)}><ChevronLeft size={18} aria-hidden="true" /> Lùi 1 lượt</button><button type="button" className="r2-button r2-primary" disabled={complete} onClick={() => setStep(cursor + 1)}>Đã xoay {nextMove} <Check size={17} aria-hidden="true" /></button></div>
          <div className="r2-play-controls"><button type="button" className="r2-button r2-secondary" disabled={!moves.length} onClick={() => { if (complete) setCursor(0); setPlaying(value => !value); }}>{playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}{playing ? "Tạm dừng" : "Xem tự động"}</button><label>Tốc độ<select value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value={1000}>1 giây / lượt</option><option value={1800}>1,8 giây / lượt</option><option value={3000}>3 giây / lượt</option></select></label><button type="button" className="r2-icon-button" disabled={!cursor} aria-label="Xem lại từ đầu" onClick={() => setStep(0)}><RotateCcw size={18} /></button></div><p className="r2-muted">Chế độ tự động chỉ chạy mô phỏng. Tạm dừng để xoay khối thật theo từng lượt.</p>
        </div></div>
        {!!moves.length && <div className="r2-sequence"><div className="r2-section-label"><h3>Toàn bộ lời giải</h3><button type="button" className="r2-text-button" onClick={async () => { try { await navigator.clipboard.writeText(moves.join(" ")); setMessage("Đã sao chép lời giải."); } catch { setMessage(`Lời giải: ${moves.join(" ")}`); } }}><Copy size={16} aria-hidden="true" /> Sao chép</button></div><p className="r2-sequence-hint">Màu mặt trước F sau mỗi lượt xoay</p><div className="r2-move-tokens">{moves.map((move, i) => <button type="button" key={i} aria-current={cursor === i ? "step" : undefined} className={i < cursor ? "is-done" : ""} onClick={() => setStep(i)} aria-label={`Xem trước lượt ${i + 1}: ${move}`}><small>{i + 1}</small><b>{move}</b><span className="r2-step-colors" aria-label={`Mặt F sau lượt ${i + 1}: ${frames[i + 1].F.map(color => COLORS[color].label).join(", ")}`}>{frames[i + 1].F.map((color, cell) => <span key={cell} style={{ background: COLORS[color].hex, color: COLORS[color].ink }}>{COLORS[color].short}</span>)}</span>{i < cursor && <Check size={12} aria-hidden="true" />}</button>)}</div><p className="r2-muted">Bấm một lượt để đối chiếu màu trước và sau lượt đó. Dấu ′: ngược chiều · số 2: nửa vòng 180°.</p></div>}</>}
        {!solving && moves === null && <button type="button" className="r2-button r2-primary" onClick={beginSolve}>Thử tìm lời giải lại</button>}
      </section>}

      {example && <details className="r2-panel r2-example-details"><summary><span><Sparkles size={18} aria-hidden="true" /> Sáu ảnh gốc được ghép như thế nào?</span><span className="r2-muted">Xem ảnh đối chiếu</span></summary><p>Lấy ảnh 6 làm mặt F. Dựa vào các màu ở cạnh lộ ra và kiểm tra tám viên góc, ảnh 1 được xoay 90° cho mặt U, ảnh 2 được xoay 270° cho mặt D. Hãy đối chiếu cách cầm này với khối thật.</p><div className="r2-example-gallery">{FACE_ORDER.map(face => { const { photo: number, rotation } = EXAMPLE_PHOTOS[face]; return <figure key={face}><div><img src={`/rubik/examples/face-${number}.webp`} width="480" height="480" loading="lazy" alt={`Ảnh ${number}: mặt ${face} · ${FACE_NAMES[face]}, đã xoay ${rotation} độ theo chiều kim đồng hồ`} style={{ transform: `rotate(${rotation}deg)` }} /></div><figcaption><b>{face} · {FACE_NAMES[face]}</b><span>Ảnh {number}{rotation ? ` · xoay ${rotation}°` : " · giữ nguyên"}</span></figcaption></figure>; })}</div></details>}
      {error && stage !== "input" && <div className="r2-alert" role="alert">{error}</div>}
      <div className="r2-status" role="status" aria-live="polite">{message}</div>
      <footer className="r2-footer"><span>{saveStatus || "Ảnh được xử lý trên thiết bị của bạn"}</span><button type="button" className="r2-text-button" onClick={reset}><RotateCcw size={15} aria-hidden="true" /> Nhập khối mới</button></footer>
    </div></main>}
  </>;
}
