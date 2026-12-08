"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Cuboid, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";
import { adjacentUpFaces, applyMove, applyMoves, cloneFaces, COLORS, COLOR_KEYS, DEFAULT_UP, describeMove, FACE_NAMES, FACE_ORDER, isSolved, reorientCube, validateCube, type FaceKey, type Faces, type Move } from "./cube2";
import { PHOTO_EXAMPLE } from "./example2";
import { SCAN_STEPS } from "./scan2";
import { CubeNet, CubeView } from "./Cube2View";
import { MoveComparison, MoveReference } from "./MoveDiagram";
import Cube3D from "./Cube3D";
import FaceScanner from "./FaceScanner";
import "./rubik2.css";

const Basics3x3 = dynamic(() => import("./RubikGuide3x3"));
const STORAGE_KEY = "portal-rubik2-draft-v2";
const blankFaces = (): Faces => Object.fromEntries(FACE_ORDER.map(face => [face, Array(4).fill("white")])) as Faces;
const STAGES = ["Quét 6 mặt", "Xem khối 3D", "Chọn mặt chính", "Hướng dẫn xoay"];
function ColorFace({ colors, label }: { colors: Faces[FaceKey]; label: string }) {
  return <span className="r2-swatch-face" role="img" aria-label={`${label}: ${colors.map(color => COLORS[color].label).join(", ")}`}>{colors.map((color, i) => <span key={i} style={{ backgroundColor: COLORS[color].hex }} />)}</span>;
}

export default function RubikGuide() {
  const [mode, setMode] = useState<2 | 3>(2);
  const [stage, setStage] = useState(1);
  const [faces, setFaces] = useState<Faces>(blankFaces);
  const [confirmed, setConfirmed] = useState<FaceKey[]>([]);
  const [scanIndex, setScanIndex] = useState(0);
  const [front, setFront] = useState<FaceKey>("F");
  const [up, setUp] = useState<FaceKey>("U");
  const [moves, setMoves] = useState<Move[] | null>(null);
  const [solving, setSolving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const workerRef = useRef<Worker | null>(null);
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const validation = useMemo(() => validateCube(faces), [faces]);
  const allScanned = confirmed.length === 6;
  const ready = allScanned && validation.ok;
  const oriented = useMemo(() => reorientCube(faces, front, up), [faces, front, up]);
  const frames = useMemo(() => {
    const states = [oriented];
    for (const move of moves ?? []) states.push(applyMove(states[states.length - 1], move));
    return states;
  }, [oriented, moves]);
  const groups = useMemo(() => {
    const result: { start: number; moves: Move[] }[] = [];
    for (let start = 0; start < (moves?.length ?? 0); start += 3) result.push({ start, moves: moves!.slice(start, start + 3) });
    return result;
  }, [moves]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("portal-rubik2-draft-v1");
      if (raw) {
        const draft = JSON.parse(raw);
        if (FACE_ORDER.every(face => Array.isArray(draft.faces?.[face]) && draft.faces[face].length === 4 && draft.faces[face].every((c: unknown) => COLOR_KEYS.includes(c as never)))) {
          const saved = SCAN_STEPS.map(s => s.face).filter(face => Array.isArray(draft.confirmed) && draft.confirmed.includes(face));
          setFaces(draft.faces); setConfirmed(saved);
          setScanIndex(Math.max(0, SCAN_STEPS.findIndex(s => !saved.includes(s.face))));
          if (saved.length === 6) setStage(draft.stage === 3 || draft.stage === 4 ? 3 : 2);
          const main: FaceKey = FACE_ORDER.includes(draft.front) ? draft.front : "F";
          setFront(main); setUp(adjacentUpFaces(main).includes(draft.up) ? draft.up : DEFAULT_UP[main]);
        }
      }
    } catch { /* A corrupt draft starts a fresh scan. */ }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, faces, confirmed, front, up, stage })); setSaveStatus("Đã lưu màu trên thiết bị"); }
    catch { setSaveStatus("Trình duyệt chưa cho phép lưu. Bạn vẫn có thể tiếp tục."); }
  }, [hydrated, faces, confirmed, front, up, stage]);
  useEffect(() => () => { workerRef.current?.terminate(); }, []);
  useEffect(() => { stageHeading.current?.focus({ preventScroll: true }); }, [stage]);

  function clearSolution() { workerRef.current?.terminate(); workerRef.current = null; setMoves(null); setSolving(false); setError(""); }
  function go(next: number) { setStage(next); setError(""); setNotice(""); window.scrollTo({ top: 0, behavior: "instant" }); }
  function saveScan(colors: Faces[FaceKey]) {
    clearSolution();
    const face = SCAN_STEPS[scanIndex].face;
    setFaces(previous => ({ ...previous, [face]: [...colors] }));
    setConfirmed(previous => [...new Set([...previous, face])]);
    setNotice(`Đã lưu màu mặt ${scanIndex + 1}/6.`);
    if (scanIndex < 5) setScanIndex(scanIndex + 1); else go(2);
  }
  function loadExample() {
    clearSolution(); setFaces(cloneFaces(PHOTO_EXAMPLE)); setConfirmed(SCAN_STEPS.map(s => s.face)); setFront("F"); setUp("U"); setScanIndex(0); go(2);
    setNotice("Đã nạp đủ màu từ sáu ảnh mẫu. Kéo khối để đối chiếu các mặt.");
  }
  function edit(face: FaceKey) { clearSolution(); setScanIndex(SCAN_STEPS.findIndex(s => s.face === face)); go(1); }
  function selectMain(face: FaceKey) { clearSolution(); setFront(face); setUp(DEFAULT_UP[face]); }
  function reset() { clearSolution(); setFaces(blankFaces()); setConfirmed([]); setFront("F"); setUp("U"); setScanIndex(0); go(1); }
  function solve() {
    if (!ready) return;
    clearSolution(); go(4); setSolving(true);
    try {
      const worker = new Worker(new URL("./solver.worker.ts", import.meta.url)); workerRef.current = worker;
      worker.onmessage = (event: MessageEvent<{ moves?: Move[]; error?: string }>) => {
        if (workerRef.current !== worker) return;
        worker.terminate(); workerRef.current = null; setSolving(false);
        if (event.data.error) { setError(event.data.error); return; }
        const result = event.data.moves;
        if (!result || !isSolved(applyMoves(oriented, result))) { setError("Chưa kiểm chứng được lời giải. Hãy kiểm tra lại sáu mặt."); return; }
        setMoves(result);
      };
      worker.onerror = () => { if (workerRef.current === worker) { worker.terminate(); workerRef.current = null; setSolving(false); setError("Chưa khởi động được bộ giải. Hãy thử tạo hướng dẫn lại."); } };
      worker.postMessage({ faces: oriented });
    } catch { setSolving(false); setError("Chưa mở được bộ giải trên trình duyệt này. Hãy tải lại trang và thử lại."); }
  }

  if (mode === 3) return <><div className="r2-mode-switch"><button type="button" onClick={() => setMode(2)}>Quay lại Rubik 2×2</button></div><Basics3x3 /></>;
  return <main className="r2-page" data-ready={hydrated}><div className="r2-shell">
    <header className="r2-intro"><div><span className="r2-eyebrow"><Cuboid size={18} aria-hidden="true" /> NHÀ MÌNH / RUBIK 2×2</span><h1>Quét màu.<br /><em>Xoay từng bước.</em></h1><p>Từ sáu mặt của khối thật đến hướng dẫn màu trước và sau mỗi lượt xoay.</p></div><div className="r2-header-actions"><button type="button" className="r2-button r2-secondary" onClick={loadExample}><Sparkles size={17} aria-hidden="true" /> Dùng 6 ảnh mẫu</button><button type="button" className="r2-text-button" onClick={() => setMode(3)}>Hướng dẫn 3×3</button></div></header>
    <nav className="r2-stepper" aria-label="Bốn bước giải Rubik">{STAGES.map((label, index) => <button type="button" key={label} aria-current={stage === index + 1 ? "step" : undefined} disabled={index === 1 ? !allScanned : index === 2 ? !ready : index === 3 ? moves === null && !solving : false} onClick={() => go(index + 1)}><span>{index + 1}</span><b>{label}</b></button>)}</nav>
    {!hydrated ? <div className="r2-loading" role="status">Đang đọc màu đã lưu…</div> : <>
      {stage === 1 && <section className="r2-panel"><div className="r2-stage-title"><span className="r2-eyebrow">BƯỚC 1 · CHỤP HOẶC CHỌN ẢNH</span><h2 ref={stageHeading} tabIndex={-1}>Quét lần lượt sáu mặt</h2><p>Trên → Trước → Trái → Trái → Trái → Dưới. Camera nhận màu liên tục; bấm Tiếp theo để lưu mặt vừa quét.</p></div><div className="r2-scan-timeline" aria-label="Thứ tự sáu mặt">{SCAN_STEPS.map((s, i) => <button type="button" key={s.face} aria-current={scanIndex === i ? "step" : undefined} data-saved={confirmed.includes(s.face)} disabled={!confirmed.includes(s.face) && i > SCAN_STEPS.findIndex(item => !confirmed.includes(item.face)) && confirmed.length < 6} onClick={() => { setScanIndex(i); setNotice(""); }}><ColorFace colors={faces[s.face]} label={`Mặt ${i + 1}`} /><span>{i + 1}. {s.label}</span>{confirmed.includes(s.face) && <Check size={15} aria-label="Đã lưu" />}</button>)}</div><FaceScanner index={scanIndex} saved={confirmed.includes(SCAN_STEPS[scanIndex].face) ? faces[SCAN_STEPS[scanIndex].face] : undefined} onSave={saveScan} />{allScanned && <div className="r2-panel-foot"><span>Đã lưu đủ sáu mặt.</span><button type="button" className="r2-button r2-primary" onClick={() => go(2)}>Xem khối 3D <ChevronRight size={18} /></button></div>}</section>}

      {stage === 2 && <section className="r2-panel"><div className="r2-stage-title"><span className="r2-eyebrow">BƯỚC 2 · ĐỐI CHIẾU MÀU</span><h2 ref={stageHeading} tabIndex={-1}>Khối Rubik vừa quét</h2><p>Xoay mô hình để kiểm tra màu của cả sáu mặt. Bấm tên mặt trong sơ đồ nếu cần quét lại.</p></div><div className="r2-review-layout"><Cube3D faces={faces} /><div><CubeNet faces={faces} onFace={edit} /><div className="r2-validation" role="status">{validation.ok ? <><CheckCircle2 size={18} /> Đủ 24 ô màu, tám viên góc hợp lệ.</> : <span>{validation.errors.join(" ")}</span>}</div></div></div><div className="r2-panel-foot"><button type="button" className="r2-button r2-secondary" onClick={() => go(1)}><ChevronLeft size={18} /> Quay lại quét</button><button type="button" className="r2-button r2-primary" disabled={!ready} onClick={() => go(3)}>Chọn mặt chính <ChevronRight size={18} /></button></div></section>}

      {stage === 3 && <section className="r2-panel"><div className="r2-stage-title"><span className="r2-eyebrow">BƯỚC 3 · CÁCH CẦM KHỐI</span><h2 ref={stageHeading} tabIndex={-1}>Chọn mặt hướng về bạn</h2><p>Chọn một mặt làm mặt chính. Hình khối và toàn bộ lời giải sẽ xoay theo cách cầm này.</p></div><div className="r2-main-layout"><div><div className="r2-main-options" role="group" aria-label="Chọn mặt chính">{SCAN_STEPS.map((s, i) => <button type="button" key={s.face} aria-pressed={front === s.face} onClick={() => selectMain(s.face)}><ColorFace colors={faces[s.face]} label={`Mặt ${i + 1}`} /><span><b>Mặt {i + 1}</b><small>{FACE_NAMES[s.face]} lúc quét</small></span>{front === s.face && <Check size={18} aria-hidden="true" />}</button>)}</div><label className="r2-up-choice">Mặt đặt ở trên<select value={up} onChange={event => { clearSolution(); setUp(event.target.value as FaceKey); }}>{adjacentUpFaces(front).map(face => <option key={face} value={face}>{FACE_NAMES[face]} lúc quét · mặt {SCAN_STEPS.findIndex(s => s.face === face) + 1}</option>)}</select></label><div className="r2-holding-reference"><div><ColorFace colors={oriented.F} label="Mặt chính" /><span>Mặt chính hướng về bạn</span></div><div><ColorFace colors={oriented.U} label="Mặt trên" /><span>Mặt đặt ở trên</span></div></div></div><Cube3D key={`${front}-${up}`} faces={oriented} /></div><div className="r2-panel-foot"><button type="button" className="r2-button r2-secondary" onClick={() => go(2)}><ChevronLeft size={18} /> Xem lại màu</button><button type="button" className="r2-button r2-primary" disabled={!ready} onClick={solve}>Tạo hướng dẫn xoay <ChevronRight size={18} /></button></div></section>}

      {stage === 4 && <section className="r2-guide"><header className="r2-panel r2-guide-intro"><span className="r2-eyebrow">BƯỚC 4 · LÀM THEO TỪNG NHÓM</span><h2 ref={stageHeading} tabIndex={-1}>Cuộn xuống, xoay lần lượt.</h2><p>Giữ nguyên mặt chính và mặt trên như hình. Mỗi lượt đều có màu trước/sau để đối chiếu; thực hiện từ trên xuống, không cần bấm chuyển lượt.</p><div className="r2-holding-reference"><div><ColorFace colors={oriented.F} label="Mặt chính" /><span>Mặt chính hướng về bạn</span></div><div><ColorFace colors={oriented.U} label="Mặt trên" /><span>Mặt đặt ở trên</span></div></div>{moves && moves.length > 0 && <nav className="r2-group-links" aria-label="Đi tới nhóm xoay">{groups.map((group, i) => <a key={group.start} href={`#r2-group-${i + 1}`}>Nhóm {i + 1} <small>Lượt {group.start + 1}–{group.start + group.moves.length}</small></a>)}</nav>}</header>
        {solving && <div className="r2-panel r2-loading" role="status"><LoaderCircle size={28} className="r2-spin" /> Đang tạo hướng dẫn theo màu khối của bạn…</div>}
        {moves && groups.map((group, groupIndex) => <section id={`r2-group-${groupIndex + 1}`} className="r2-guide-group" key={group.start}><header><span className="r2-eyebrow">NHÓM {groupIndex + 1} / {groups.length}</span><h2>Lượt {group.start + 1}–{group.start + group.moves.length}</h2><p>{group.moves.join("  ")} · làm lần lượt từ trái sang phải, từ trên xuống</p></header><div className="r2-guide-cards">{group.moves.map((move, localIndex) => { const index = group.start + localIndex; return <article className="r2-panel r2-guide-step" key={index} data-step={index + 1}><header><span>LƯỢT {index + 1} / {moves.length}</span><h3>{move}</h3><p>{describeMove(move)}</p></header><div className="r2-step-cubes"><figure><CubeView faces={frames[index]} /><figcaption>Trước lượt {index + 1}</figcaption></figure><figure><CubeView faces={frames[index + 1]} /><figcaption>Sau lượt {index + 1}</figcaption></figure></div><MoveComparison move={move} faces={frames[index]} after={frames[index + 1]} /><p className="r2-turn-note">Mũi tên nhìn từ mặt chính. Giữ nguyên cách cầm cả khối.</p><details className="r2-step-net"><summary>Đối chiếu sáu mặt sau lượt này</summary><CubeNet faces={frames[index + 1]} /></details></article>; })}</div></section>)}
        {moves && <section className="r2-panel r2-finished"><CheckCircle2 size={32} /><h2>{moves.length ? "Sau lượt cuối, sáu mặt đồng màu." : "Khối này đã đồng màu."}</h2><p>{moves.length ? `Đã có đủ ${moves.length} lượt xoay trong ${groups.length} nhóm. Đối chiếu khối thật với sơ đồ bên dưới.` : "Bạn không cần thực hiện thêm lượt xoay nào."}</p><CubeNet faces={frames[frames.length - 1]} /><button type="button" className="r2-button r2-secondary" onClick={() => go(3)}>Đổi mặt chính</button></section>}
        {moves && <MoveReference open={false} faces={oriented} source="khối của bạn ở đầu hướng dẫn" />}
        {error && <div className="r2-alert" role="alert">{error}<button type="button" className="r2-button r2-secondary" onClick={solve}>Tạo hướng dẫn lại</button></div>}
      </section>}
    </>}
    {notice && <div className="r2-status" role="status">{notice}</div>}
    <footer className="r2-footer"><span>{saveStatus || "Ảnh và màu được xử lý trên thiết bị"}</span><button type="button" className="r2-text-button" onClick={reset}><RotateCcw size={16} /> Quét khối mới</button></footer>
  </div></main>;
}
