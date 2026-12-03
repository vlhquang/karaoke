import { solveCube, type Faces } from "./cube2";

self.onmessage = (event: MessageEvent<{ faces: Faces }>) => {
  try { self.postMessage({ moves: solveCube(event.data.faces) }); }
  catch (error) { self.postMessage({ error: error instanceof Error ? error.message : "Không tìm được lời giải. Hãy kiểm tra lại màu." }); }
};
