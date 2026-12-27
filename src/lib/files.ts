import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?worker&inline";

const MAX = 15 * 1024 * 1024;
const PAGES = 150;

const SCAN_PAGES = 10;
export const CAN_READ_PHOTOS = import.meta.env.MODE !== "preview";
type Progress = (message: string) => void;

/** Reads a PDF, photo or text file on this device. Nothing is uploaded. */
export async function readFile(file: File, say: Progress = () => {}): Promise<string> {
  if (file.size > MAX) throw new Error("This file is over 15 MB. Try a smaller one or paste the key pages.");
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf.slice(0, 1024));
  const head = new TextDecoder("latin1").decode(bytes);
  if (head.includes("%PDF-")) return readPdf(buf, say);
  if (isImage(bytes)) return readImages([file], say);
  if (/\.(txt|md)$/i.test(file.name) && !head.includes("\0")) return new TextDecoder().decode(buf);
  throw new Error(CAN_READ_PHOTOS ? "Add a PDF, JPG, PNG or .txt file. For Word files, paste the text instead." : "Add a PDF or .txt file, or paste the text instead.");
}

/** Checks the file's real content, not just its name. */
const isImage = (b: Uint8Array) => (b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e) || (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45);

async function readImages(images: (Blob | HTMLCanvasElement)[], say: Progress): Promise<string> {
  if (!CAN_READ_PHOTOS) throw new Error("Reading photos and scans works in the full app, not in this preview. Please paste the text.");
  say("Getting ready to read your photo…");
  const { createWorker } = await import("tesseract.js");
  const base = new URL("ocr/", document.baseURI).href;
  let page = 0;
  const worker = await createWorker("eng", 1, {
    workerPath: base + "worker.min.js", corePath: base, langPath: base, workerBlobURL: false, cacheMethod: "none",
    logger: (m) => { if (m.status === "recognizing text") say(`Reading ${images.length > 1 ? `page ${page} of ${images.length}` : "your photo"}: ${Math.round(m.progress * 100)}%`); },
  });
  try {
    const out: string[] = [];
    for (const img of images) {
      page++;
      const { data } = await worker.recognize(img);
      if (images.length > 1) out.push(`[[page ${page}]]`);
      out.push(data.text.trim());
    }
    const text = out.join("\n");
    if (text.replace(/\[\[page \d+\]\]|\s/g, "").length < 15) throw new Error("We couldn't find readable text. Try a sharper, straight photo in good light.");
    return text;
  } finally { await worker.terminate(); }
}

async function readPdf(buf: ArrayBuffer, say: Progress): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerPort ??= new PdfWorker();
  const task = pdfjs.getDocument({ data: buf, enableXfa: false, disableFontFace: true });
  try {
    const doc = await task.promise;
    if (doc.numPages > PAGES) throw new Error(`This PDF has over ${PAGES} pages. Add only the key pages.`);
    const out: string[] = [];
    let chars = 0;
    for (let p = 1; p <= doc.numPages; p++) {
      const { items } = await (await doc.getPage(p)).getTextContent();
      out.push(`[[page ${p}]]`);
      let line = "", y: number | null = null;
      for (const it of items) {
        if (!("str" in it)) continue;
        const top = it.transform[5] as number;
        if (y !== null && Math.abs(top - y) > 3 && line.trim()) { out.push(line); line = ""; }
        if (it.str.trim()) y = top;
        line += it.str + (it.hasEOL ? " " : "");
        chars += it.str.trim().length;
      }
      if (line.trim()) out.push(line);
    }
    if (chars < 40) {
      if (!CAN_READ_PHOTOS) throw new Error("This PDF is a scan. Scans work in the full app, not in this preview. Please paste the text.");
      if (doc.numPages > SCAN_PAGES) throw new Error(`This PDF is a scan with over ${SCAN_PAGES} pages. Add only the key pages.`);
      const canvases: HTMLCanvasElement[] = [];
      for (let p = 1; p <= doc.numPages; p++) {
        const pg = await doc.getPage(p);
        const view = pg.getViewport({ scale: 2 });
        const canvas = Object.assign(document.createElement("canvas"), { width: Math.min(view.width, 4000), height: Math.min(view.height, 5000) });
        await pg.render({ canvas, viewport: view }).promise;
        canvases.push(canvas);
      }
      return await readImages(canvases, say);
    }
    return out.join("\n");
  } catch (e) {
    if (e instanceof Error && e.name === "PasswordException") throw new Error("This PDF has a password. Save an unlocked copy, or paste the text.");
    if (e instanceof Error && /^(This PDF|We couldn't find|Reading photos)/.test(e.message)) throw e;
    throw new Error("We couldn't read this PDF. Please paste the text instead.");
  } finally { void task.destroy(); }
}
