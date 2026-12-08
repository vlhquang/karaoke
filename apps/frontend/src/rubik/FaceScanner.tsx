"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ChevronRight, LoaderCircle, RotateCw, Upload, X } from "lucide-react";
import { COLORS, COLOR_KEYS, type ColorKey } from "./cube2";
import { detectFace, SCAN_STEPS, type DetectedFace } from "./scan2";

type Props = { index: number; saved?: ColorKey[]; onSave: (colors: ColorKey[]) => void };
export default function FaceScanner({ index, saved, onSave }: Props) {
  const [camera, setCamera] = useState<"closed" | "opening" | "open">("closed");
  const [photo, setPhoto] = useState<string | null>(null);
  const [detected, setDetected] = useState<DetectedFace | null>(null);
  const [colors, setColors] = useState<ColorKey[] | null>(saved ? [...saved] : null);
  const [manual, setManual] = useState(false);
  const [brush, setBrush] = useState<ColorKey>("white");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const sourceCanvas = useRef<HTMLCanvasElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const request = useRef(0);
  const latest = useRef<ColorKey[] | null>(saved ? [...saved] : null);
  const manualRef = useRef(false);
  const saving = useRef(false);
  const settleUntil = useRef(0);
  const step = SCAN_STEPS[index];

  function clearPhoto() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null; setPhoto(null); sourceCanvas.current = null;
  }
  function stopCamera() {
    request.current++; stream.current?.getTracks().forEach(track => track.stop()); stream.current = null; setCamera("closed");
  }
  useEffect(() => () => { request.current++; stream.current?.getTracks().forEach(track => track.stop()); if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);
  useEffect(() => {
    request.current++; clearPhoto(); setDetected(null); setManual(false); manualRef.current = false; saving.current = false; setError(""); setReading(false); if (!stream.current) setCamera("closed");
    const initial = saved ? [...saved] : null; latest.current = initial; setColors(initial); settleUntil.current = performance.now() + 650;
    // A live stream stays open while moving through the six faces.
  }, [index]);

  function readVideo(): DetectedFace | null {
    const video = videoRef.current;
    if (!video?.videoWidth || performance.now() < settleUntil.current) return null;
    const canvas = sourceCanvas.current ?? document.createElement("canvas"); sourceCanvas.current = canvas;
    canvas.width = canvas.height = 320;
    const context = canvas.getContext("2d", { willReadFrequently: true }); if (!context) return null;
    const side = Math.min(video.videoWidth, video.videoHeight);
    context.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, 320, 320);
    // Restrict live recognition to the visible central guide, avoiding hands/background.
    const patch = context.getImageData(32, 32, 256, 256), result = detectFace(patch);
    if (!result) return null;
    return { colors: result.colors, bounds: { x: .1 + result.bounds.x * .8, y: .1 + result.bounds.y * .8, width: result.bounds.width * .8, height: result.bounds.height * .8 } };
  }
  useEffect(() => {
    if (camera !== "open" || !videoRef.current || !stream.current) return;
    const video = videoRef.current; video.srcObject = stream.current;
    void video.play().catch(() => { stopCamera(); setError("Không phát được camera. Hãy chọn ảnh hoặc nhập màu bằng tay."); });
    const timer = setInterval(() => {
      if (manualRef.current || document.hidden) return;
      const result = readVideo(); setDetected(result);
      const next = result?.colors ?? null; latest.current = next;
      setColors(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    }, 180);
    return () => clearInterval(timer);
  }, [camera]);

  async function openCamera() {
    stopCamera(); clearPhoto(); setError(""); setManual(false); manualRef.current = false;
    latest.current = null; setColors(null); setDetected(null);
    if (!navigator.mediaDevices?.getUserMedia) { setError("Camera cần HTTPS hoặc localhost. Bạn vẫn có thể chọn ảnh để quét."); return; }
    const token = ++request.current; setCamera("opening");
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
      if (request.current !== token) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media; settleUntil.current = performance.now() + 300; setCamera("open");
    } catch { if (request.current === token) { setCamera("closed"); setError("Chưa mở được camera. Hãy cấp quyền hoặc chọn ảnh của mặt Rubik."); } }
  }
  function readPhoto(canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const result = detectFace(context.getImageData(0, 0, canvas.width, canvas.height));
    setDetected(result); latest.current = result?.colors ?? null; setColors(latest.current);
    if (!result) setError("Chưa nhận đủ mặt Rubik. Bạn có thể chọn màu rồi chạm bốn ô để chỉnh, hoặc thử ảnh rõ hơn.");
  }
  function upload(file: File) {
    if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) { setError("Hãy chọn ảnh JPG, PNG hoặc WebP nhỏ hơn 25 MB."); return; }
    stopCamera(); clearPhoto(); setError(""); setDetected(null); setColors(null); latest.current = null; setManual(false); manualRef.current = false; setReading(true);
    const token = ++request.current, url = URL.createObjectURL(file), image = new Image(); urlRef.current = url;
    image.onload = () => {
      if (token !== request.current) return;
      const canvas = document.createElement("canvas"), scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.round(image.naturalWidth * scale); canvas.height = Math.round(image.naturalHeight * scale);
      const context = canvas.getContext("2d");
      if (!context) { setReading(false); setError("Không đọc được ảnh. Hãy thử ảnh khác."); return; }
      context.drawImage(image, 0, 0, canvas.width, canvas.height); sourceCanvas.current = canvas; setPhoto(url); readPhoto(canvas); setReading(false);
    };
    image.onerror = () => { if (token === request.current) { setReading(false); setError("Không mở được ảnh này. Hãy chọn JPG, PNG hoặc WebP."); } };
    image.src = url;
  }
  function rotatePhoto() {
    const old = sourceCanvas.current; if (!old || !photo) return;
    const canvas = document.createElement("canvas"); canvas.width = old.height; canvas.height = old.width;
    const context = canvas.getContext("2d"); if (!context) return;
    context.translate(canvas.width, 0); context.rotate(Math.PI / 2); context.drawImage(old, 0, 0); sourceCanvas.current = canvas;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current); urlRef.current = null;
    setPhoto(canvas.toDataURL("image/jpeg", .9)); setError(""); readPhoto(canvas);
  }
  function paint(index: number) {
    const next = [...(colors ?? Array<ColorKey>(4).fill("white"))]; next[index] = brush;
    setManual(true); manualRef.current = true; latest.current = next; setColors(next); setError("");
  }
  function save() {
    if (saving.current) return;
    const result = camera === "open" && !manualRef.current ? readVideo()?.colors : latest.current;
    if (!result) { setError("Chưa thấy đủ màu. Đặt trọn mặt Rubik vào khung hoặc chỉnh bốn ô màu."); return; }
    saving.current = true; latest.current = null; setColors(null); setDetected(null); onSave([...result]);
  }
  const bounds = detected?.bounds;
  return <div className="r2-scanner">
    <div className="r2-scan-heading"><div><span className="r2-eyebrow">MẶT {index + 1} / 6</span><h2>{step.label}</h2><p>{step.instruction}</p></div><span className="r2-badge">{camera === "open" ? colors ? "Đang nhận màu" : "Đang tìm mặt Rubik" : photo ? "Màu từ ảnh" : "Sẵn sàng quét"}</span></div>
    <div className="r2-scan-layout"><div>
      <div className={`r2-live-window${photo ? " has-photo" : ""}`}>
        {camera === "open" ? <video ref={videoRef} autoPlay playsInline muted aria-label="Camera quét màu Rubik trực tiếp" /> : photo ? <img src={photo} alt="Mặt Rubik đang nhận diện màu" /> : <div className="r2-camera-empty">{reading ? <LoaderCircle className="r2-spin" size={38} /> : <Camera size={40} />}<b>{reading ? "Đang đọc màu…" : "Đưa một mặt Rubik vào khung"}</b><p>Màu sẽ hiển thị tự động khi được nhận diện.</p></div>}
        {camera === "open" && !bounds && <div className="r2-scan-guide" aria-hidden="true" />}
        {bounds && <div className="r2-scan-overlay" style={{ left: `${bounds.x * 100}%`, top: `${bounds.y * 100}%`, width: `${bounds.width * 100}%`, height: `${bounds.height * 100}%` }} aria-hidden="true">{detected!.colors.map((color, i) => <span key={i} style={{ backgroundColor: COLORS[color].hex }} />)}</div>}
      </div>
      <div className="r2-camera-actions"><button type="button" className="r2-button r2-secondary" disabled={camera === "opening"} onClick={() => void openCamera()}><Camera size={18} />{camera === "opening" ? "Đang mở camera…" : "Mở camera"}</button><button type="button" className="r2-button r2-secondary" onClick={() => fileRef.current?.click()}><Upload size={18} /> Chọn ảnh</button>{camera !== "closed" && <button type="button" className="r2-icon-button" aria-label="Tắt camera" onClick={stopCamera}><X size={18} /></button>}{photo && <button type="button" className="r2-icon-button" aria-label="Xoay ảnh 90 độ" onClick={rotatePhoto}><RotateCw size={18} /></button>}<input ref={fileRef} type="file" accept="image/*" hidden onChange={event => { const file = event.currentTarget.files?.[0]; if (file) upload(file); event.currentTarget.value = ""; }} /></div>
    </div><div className="r2-scan-colors"><h3>Màu mặt đang quét</h3><p>{manual ? "Đang dùng màu bạn đã chỉnh." : "Bốn ô cập nhật trực tiếp theo hình ảnh."}</p><div className="r2-detected-grid" aria-label="Bốn ô màu nhận diện">{[0, 1, 2, 3].map(i => <button type="button" key={i} style={{ backgroundColor: colors ? COLORS[colors[i]].hex : "#e1e7df" }} aria-label={`Ô ${i + 1}${colors ? `: ${COLORS[colors[i]].label}` : ": chưa nhận màu"}; tô ${COLORS[brush].label}`} onClick={() => paint(i)} />)}</div><details className="r2-color-correction"><summary>Chỉnh lại màu nếu cần</summary><p>Chọn màu rồi chạm ô cần sửa. Khi chỉnh tay, màu sẽ tạm dừng cập nhật tự động.</p><div className="r2-scan-palette">{COLOR_KEYS.map(color => <button type="button" key={color} aria-pressed={brush === color} onClick={() => setBrush(color)}><i style={{ background: COLORS[color].hex }} /><span>{COLORS[color].label}</span></button>)}</div></details><p className="r2-save-hint">Bấm Tiếp theo để lưu bốn ô màu của mặt này và chuyển sang mặt kế tiếp.</p><button type="button" className="r2-button r2-primary r2-save-scan" disabled={!colors || reading} onClick={save}>{index === 5 ? "Lưu mặt cuối · xem 3D" : "Lưu mặt này · Tiếp theo"}<ChevronRight size={18} /></button></div></div>
    {error && <div className="r2-alert" role="alert">{error}</div>}
  </div>;
}
