import { PDFDocument, StandardFonts, rgb, degrees } from '@cantoo/pdf-lib';
import { TOOL_FILE_LIMITS } from './toolCatalog';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function validateFilesForTool(
  files: { name: string; size: number }[],
  toolId: string
): { valid: boolean; error?: string } {
  const limit = TOOL_FILE_LIMITS[toolId] || { mb: 100, files: 10 };
  if (files.length === 0) {
    return { valid: false, error: 'Pilih minimal satu file untuk diproses.' };
  }
  if (files.length > limit.files) {
    return {
      valid: false,
      error: `Jumlah file melebihi batas: fitur ini maksimal menerima ${limit.files} file.`,
    };
  }
  const maxBytes = limit.mb * 1024 * 1024;
  for (const f of files) {
    if (f.size > maxBytes) {
      return {
        valid: false,
        error: `Ukuran file melebihi batas: "${f.name}" lebih besar dari batas ${limit.mb} MB.`,
      };
    }
  }
  return { valid: true };
}

/**
 * Mengurai rentang halaman 1-indeks seperti "1-3, 5, 7-8" atau "all" menjadi indeks 0-indeks unik terurut.
 */
export function parsePageRange(rangeStr: string, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const trimmed = rangeStr.trim().toLowerCase();
  if (!trimmed || trimmed === 'all' || trimmed === 'semua') {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const indices = new Set<number>();
  const parts = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Math.max(1, parseInt(startStr, 10));
      const end = Math.min(totalPages, parseInt(endStr, 10));
      if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end) {
        for (let p = start; p <= end; p++) {
          indices.add(p - 1);
        }
      }
    } else {
      const num = parseInt(part, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
        indices.add(num - 1);
      }
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export async function createSamplePdf(title: string, pageCount = 3): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const regularFont = await doc.embedFont(StandardFonts.Helvetica);

  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([595.28, 841.89]); // A4
    const { height } = page.getSize();

    page.drawRectangle({
      x: 42,
      y: height - 90,
      width: 511,
      height: 48,
      color: rgb(0.9, 0.2, 0.18),
    });

    page.drawText(`${title} — Halaman ${i + 1} dari ${pageCount}`, {
      x: 56,
      y: height - 72,
      size: 16,
      font: boldFont,
      color: rgb(1, 1, 1),
    });

    const lines = [
      `Bagian Dokumen ${i + 1}: Ringkasan Eksekutif & Metrik`,
      'My PDF oleh Van313 | Official menghasilkan struktur PDF multi-halaman asli.',
      `Metrik Utama A: Kapasitas Proses Q${(i % 4) + 1} = ${(i + 1) * 1450} dokumen/jam.`,
      `Metrik Utama B: Standar Keamanan = Enkripsi AES-256 / Standar ISO 27001.`,
      `Catatan Ringkas: Halaman ${i + 1} berisi teks valid untuk uji pisah, gabung,`,
      'watermark, rotasi, OCR, bandingkan dokumen, dan ringkasan Gemini AI.',
    ];

    lines.forEach((line, idx) => {
      page.drawText(line, {
        x: 50,
        y: height - 140 - idx * 24,
        size: 12,
        font: regularFont,
        color: rgb(0.12, 0.14, 0.18),
      });
    });
  }

  return doc.save();
}

export async function mergePdfs(buffers: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const buf of buffers) {
    const src = await PDFDocument.load(buf);
    const pages = await merged.copyPages(src, src.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  return merged.save();
}

export async function splitPdf(
  buffer: Uint8Array,
  mode: 'all' | 'range',
  rangeStr = '1'
): Promise<{ name: string; data: Uint8Array }[]> {
  const src = await PDFDocument.load(buffer);
  const total = src.getPageCount();
  if (mode === 'all') {
    const outputs: { name: string; data: Uint8Array }[] = [];
    for (let i = 0; i < total; i++) {
      const partDoc = await PDFDocument.create();
      const [copied] = await partDoc.copyPages(src, [i]);
      partDoc.addPage(copied);
      outputs.push({
        name: `halaman_${i + 1}.pdf`,
        data: await partDoc.save(),
      });
    }
    return outputs;
  }

  const selected = parsePageRange(rangeStr, total);
  if (selected.length === 0) {
    throw new Error(`Tidak ada halaman yang cocok dengan "${rangeStr}" (dokumen memiliki ${total} halaman).`);
  }
  const rangeDoc = await PDFDocument.create();
  const copiedPages = await rangeDoc.copyPages(src, selected);
  copiedPages.forEach((p) => rangeDoc.addPage(p));
  return [{ name: `pisah_halaman_${rangeStr.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`, data: await rangeDoc.save() }];
}

export async function removePages(buffer: Uint8Array, rangeStr: string): Promise<Uint8Array> {
  const src = await PDFDocument.load(buffer);
  const total = src.getPageCount();
  const toRemove = new Set(parsePageRange(rangeStr, total));
  const keep = Array.from({ length: total }, (_, i) => i).filter((i) => !toRemove.has(i));
  if (keep.length === 0) {
    throw new Error('Tidak dapat menghapus seluruh halaman dari dokumen.');
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, keep);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

export async function extractPages(buffer: Uint8Array, rangeStr: string): Promise<Uint8Array> {
  const src = await PDFDocument.load(buffer);
  const total = src.getPageCount();
  const keep = parsePageRange(rangeStr, total);
  if (keep.length === 0) {
    throw new Error(`Tidak ada halaman yang cocok dengan "${rangeStr}".`);
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, keep);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

export async function organizePdf(
  buffer: Uint8Array,
  pageOrder: number[],
  rotations: Record<number, number> = {}
): Promise<Uint8Array> {
  const src = await PDFDocument.load(buffer);
  const total = src.getPageCount();
  const validIndices = pageOrder.filter((idx) => idx >= 0 && idx < total);
  if (validIndices.length === 0) {
    throw new Error('Minimal satu halaman harus tetap ada di dalam PDF.');
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, validIndices);
  copied.forEach((page, i) => {
    const origIdx = validIndices[i];
    const extraRot = rotations[origIdx] || 0;
    if (extraRot !== 0) {
      const currentRot = page.getRotation().angle;
      page.setRotation(degrees((currentRot + extraRot) % 360));
    }
    out.addPage(page);
  });
  return out.save();
}

export async function rotatePdf(
  buffer: Uint8Array,
  angle: 90 | 180 | 270,
  rangeStr = 'all'
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer);
  const targetIndices = new Set(parsePageRange(rangeStr, doc.getPageCount()));
  doc.getPages().forEach((page, idx) => {
    if (targetIndices.has(idx)) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angle) % 360));
    }
  });
  return doc.save();
}

export async function addPageNumbers(
  buffer: Uint8Array,
  position: 'bottom-center' | 'bottom-right' | 'top-center' = 'bottom-center',
  startNum = 1
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const label = `${startNum + idx} / ${startNum + total - 1}`;
    const textWidth = font.widthOfTextAtSize(label, 11);
    let x = (width - textWidth) / 2;
    let y = 24;
    if (position === 'bottom-right') {
      x = width - textWidth - 36;
      y = 24;
    } else if (position === 'top-center') {
      x = (width - textWidth) / 2;
      y = height - 32;
    }
    page.drawText(label, {
      x,
      y,
      size: 11,
      font,
      color: rgb(0.15, 0.15, 0.18),
    });
  });

  return doc.save();
}

export async function addHeaderFooter(
  buffer: Uint8Array,
  headerText: string,
  footerText: string
): Promise<Uint8Array> {
  const cleanHeader = headerText.trim().replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  const cleanFooter = footerText.trim().replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  if (!cleanHeader && !cleanFooter) {
    throw new Error('Masukkan minimal teks Header atau teks Footer.');
  }
  const doc = await PDFDocument.load(buffer);
  const font = await doc.embedFont(StandardFonts.Helvetica);

  doc.getPages().forEach((page, idx) => {
    const { width, height } = page.getSize();
    if (cleanHeader) {
      const tw = font.widthOfTextAtSize(cleanHeader, 10);
      page.drawText(cleanHeader, {
        x: Math.max(24, (width - tw) / 2),
        y: height - 26,
        size: 10,
        font,
        color: rgb(0.32, 0.35, 0.42),
      });
    }
    if (cleanFooter) {
      const footerResolved = cleanFooter.replace('{page}', String(idx + 1));
      const tw = font.widthOfTextAtSize(footerResolved, 10);
      page.drawText(footerResolved, {
        x: Math.max(24, (width - tw) / 2),
        y: 20,
        size: 10,
        font,
        color: rgb(0.32, 0.35, 0.42),
      });
    }
  });

  return doc.save();
}

export async function addWatermark(
  buffer: Uint8Array,
  text: string,
  opacity = 0.25
): Promise<Uint8Array> {
  const cleanText = (text.trim() || 'RAHASIA').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  const doc = await PDFDocument.load(buffer);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const fontSize = Math.min(54, Math.max(24, width / Math.max(6, cleanText.length * 0.7)));
    const textWidth = font.widthOfTextAtSize(cleanText, fontSize);
    page.drawText(cleanText, {
      x: (width - textWidth * 0.7) / 2,
      y: height / 2 - fontSize / 2,
      size: fontSize,
      font,
      color: rgb(0.9, 0.2, 0.18),
      opacity: Math.min(1, Math.max(0.05, opacity)),
      rotate: degrees(35),
    });
  }

  return doc.save();
}

export async function cropPdf(buffer: Uint8Array, marginPt: number): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer);
  const safeMargin = Math.max(0, marginPt);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const m = Math.min(safeMargin, Math.min(width, height) / 3);
    page.setCropBox(m, m, width - m * 2, height - m * 2);
  }
  return doc.save();
}

const PAPER_SIZES: Record<'a4' | 'f4' | 'letter' | 'a3', [number, number]> = {
  a4: [595.28, 841.89],
  f4: [612, 935],
  letter: [612, 792],
  a3: [841.89, 1190.55],
};

export async function resizePdfPages(
  buffer: Uint8Array,
  targetSize: 'a4' | 'f4' | 'letter' | 'a3' = 'a4'
): Promise<Uint8Array> {
  const src = await PDFDocument.load(buffer);
  const out = await PDFDocument.create();
  const [targetW, targetH] = PAPER_SIZES[targetSize];

  const srcPages = src.getPages();
  for (let i = 0; i < srcPages.length; i++) {
    const embedded = await out.embedPage(srcPages[i]);
    const scale = Math.min(targetW / embedded.width, targetH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;
    const x = (targetW - drawW) / 2;
    const y = (targetH - drawH) / 2;

    const newPage = out.addPage([targetW, targetH]);
    newPage.drawPage(embedded, { x, y, width: drawW, height: drawH });
  }

  return out.save();
}

export async function flattenPdf(buffer: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  try {
    const form = doc.getForm();
    form.flatten();
  } catch {
    // Dokumen tanpa AcroForm tetap diratakan ulang strukturnya
  }
  return doc.save({ useObjectStreams: true });
}

export async function updatePdfMetadata(
  buffer: Uint8Array,
  meta: {
    title?: string;
    author?: string;
    subject?: string;
    keywords?: string;
    stripAll?: boolean;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  if (meta.stripAll) {
    doc.setTitle('');
    doc.setAuthor('');
    doc.setSubject('');
    doc.setKeywords([]);
    doc.setCreator('');
    doc.setProducer('My PDF | Van313 Official');
  } else {
    if (meta.title !== undefined) doc.setTitle(meta.title);
    if (meta.author !== undefined) doc.setAuthor(meta.author);
    if (meta.subject !== undefined) doc.setSubject(meta.subject);
    if (meta.keywords !== undefined) {
      const kwList = meta.keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      doc.setKeywords(kwList);
    }
    doc.setProducer('My PDF Suite — Van313 | Official');
  }
  doc.setModificationDate(new Date());
  return doc.save();
}

export async function readPdfMetadata(
  buffer: Uint8Array
): Promise<{ title: string; author: string; subject: string; keywords: string }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  return {
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords: doc.getKeywords() || '',
  };
}

export async function editPdfWithAnnotations(
  buffer: Uint8Array,
  text: string,
  pageNumber = 1,
  xPct = 15,
  yPct = 20
): Promise<Uint8Array> {
  const cleanText = text.trim().replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  if (!cleanText) {
    throw new Error('Masukkan teks anotasi untuk ditempelkan pada PDF.');
  }
  const doc = await PDFDocument.load(buffer);
  const pages = doc.getPages();
  const pageIdx = Math.min(Math.max(0, pageNumber - 1), pages.length - 1);
  const page = pages[pageIdx];
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();

  const x = (Math.min(90, Math.max(5, xPct)) / 100) * width;
  const y = height - (Math.min(90, Math.max(5, yPct)) / 100) * height;
  const textWidth = font.widthOfTextAtSize(cleanText, 14);

  page.drawRectangle({
    x: x - 8,
    y: y - 6,
    width: textWidth + 16,
    height: 24,
    color: rgb(1, 0.94, 0.7),
    borderColor: rgb(0.9, 0.2, 0.18),
    borderWidth: 1.5,
  });

  page.drawText(cleanText, {
    x,
    y,
    size: 14,
    font,
    color: rgb(0.1, 0.1, 0.12),
  });

  return doc.save();
}

export async function signPdfWithPng(
  buffer: Uint8Array,
  pngBytes: Uint8Array,
  pageNumber = 1,
  xPct = 60,
  yPct = 78
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer);
  const pages = doc.getPages();
  const pageIdx = Math.min(Math.max(0, pageNumber - 1), pages.length - 1);
  const page = pages[pageIdx];
  const sigImage = await doc.embedPng(pngBytes);
  const { width, height } = page.getSize();

  const targetWidth = 150;
  const targetHeight = (sigImage.height / sigImage.width) * targetWidth;
  const x = Math.min(width - targetWidth - 16, Math.max(16, (xPct / 100) * width));
  const y = Math.min(height - targetHeight - 16, Math.max(16, height - (yPct / 100) * height));

  page.drawImage(sigImage, {
    x,
    y,
    width: targetWidth,
    height: targetHeight,
  });

  return doc.save();
}

export async function redactPdf(
  buffer: Uint8Array,
  box: { page: number; xPct: number; yPct: number; wPct: number; hPct: number }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer);
  const pages = doc.getPages();
  const pageIdx = Math.min(Math.max(0, box.page - 1), pages.length - 1);
  const page = pages[pageIdx];
  const { width, height } = page.getSize();

  const rw = Math.max(20, (box.wPct / 100) * width);
  const rh = Math.max(14, (box.hPct / 100) * height);
  const rx = (box.xPct / 100) * width;
  const ry = height - (box.yPct / 100) * height - rh;

  page.drawRectangle({
    x: rx,
    y: Math.max(0, ry),
    width: rw,
    height: rh,
    color: rgb(0, 0, 0),
  });

  return doc.save();
}

export async function protectPdf(buffer: Uint8Array, password: string): Promise<Uint8Array> {
  if (!password.trim()) {
    throw new Error('Masukkan kata sandi untuk mengunci file PDF.');
  }
  const doc = await PDFDocument.load(buffer);
  await doc.encrypt({
    userPassword: password,
    ownerPassword: password,
    permissions: {
      printing: 'highResolution',
      modifying: false,
      copying: false,
      annotating: false,
      fillingForms: false,
      contentAccessibility: true,
      documentAssembly: false,
    },
  });
  return doc.save({ useObjectStreams: false });
}

export async function unlockPdf(buffer: Uint8Array, password: string): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer, {
    password: password || undefined,
    ignoreEncryption: !password,
  });
  const unlocked = await PDFDocument.create();
  const pages = await unlocked.copyPages(doc, doc.getPageIndices());
  pages.forEach((p) => unlocked.addPage(p));
  return unlocked.save();
}

export async function imagesToPdf(
  images: { bytes: Uint8Array; mimeType: string }[]
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error('Pilih minimal satu gambar (JPG atau PNG).');
  }
  const doc = await PDFDocument.create();
  for (const img of images) {
    const embedded = img.mimeType.includes('png')
      ? await doc.embedPng(img.bytes)
      : await doc.embedJpg(img.bytes);
    const { width, height } = embedded.scale(1);
    const page = doc.addPage([width, height]);
    page.drawImage(embedded, { x: 0, y: 0, width, height });
  }
  return doc.save();
}

export async function textToPdf(
  title: string,
  bodyText: string,
  subtitle?: string
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  const fontSize = 11;
  const lineHeight = 16;

  const paragraphs = bodyText.replace(/\r\n/g, '\n').split('\n');
  const wrappedLines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      wrappedLines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let currentLine = '';
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      const safeCandidate = candidate.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
      if (regular.widthOfTextAtSize(safeCandidate, fontSize) <= maxWidth) {
        currentLine = safeCandidate;
      } else {
        if (currentLine) wrappedLines.push(currentLine);
        currentLine = word.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
      }
    }
    if (currentLine) wrappedLines.push(currentLine);
  }

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const safeTitle = title.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  page.drawText(safeTitle, {
    x: margin,
    y,
    size: 18,
    font: bold,
    color: rgb(0.1, 0.1, 0.14),
  });
  y -= 24;

  if (subtitle) {
    const safeSub = subtitle.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
    page.drawText(safeSub, {
      x: margin,
      y,
      size: 10,
      font: regular,
      color: rgb(0.45, 0.47, 0.52),
    });
    y -= 20;
  }

  page.drawLine({
    start: { x: margin, y: y + 6 },
    end: { x: pageWidth - margin, y: y + 6 },
    thickness: 1.5,
    color: rgb(0.9, 0.2, 0.18),
  });
  y -= 16;

  for (const line of wrappedLines) {
    if (y < margin + lineHeight) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    if (line.length > 0) {
      page.drawText(line, {
        x: margin,
        y,
        size: fontSize,
        font: regular,
        color: rgb(0.14, 0.16, 0.2),
      });
    }
    y -= lineHeight;
  }

  return doc.save();
}

export function comparePdfTexts(
  pagesA: string[],
  pagesB: string[]
): { page: number; added: string[]; removed: string[]; identical: boolean }[] {
  const maxPages = Math.max(pagesA.length, pagesB.length);
  const diffs: { page: number; added: string[]; removed: string[]; identical: boolean }[] = [];

  for (let i = 0; i < maxPages; i++) {
    const linesA = (pagesA[i] || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const linesB = (pagesB[i] || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const setA = new Set(linesA);
    const setB = new Set(linesB);

    const added = linesB.filter((l) => !setA.has(l));
    const removed = linesA.filter((l) => !setB.has(l));
    diffs.push({
      page: i + 1,
      added,
      removed,
      identical: added.length === 0 && removed.length === 0,
    });
  }

  return diffs;
}

export function convertPagesToMarkdown(fileName: string, pages: string[]): string {
  const title = fileName.replace(/\.pdf$/i, '');
  const sections = pages.map((txt, i) => {
    const cleaned = txt
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .join('\n\n');
    return `## Halaman ${i + 1}\n\n${cleaned || '_Tidak ada teks yang dapat diekstrak pada halaman ini._'}`;
  });
  return `# ${title}\n\n${sections.join('\n\n---\n\n')}\n`;
}

export function convertPagesToPlainText(fileName: string, pages: string[]): string {
  const title = fileName.replace(/\.pdf$/i, '');
  const sections = pages.map((txt, i) => {
    const cleaned = txt.trim();
    return `=== Halaman ${i + 1} ===\n${cleaned || '(Tidak ada teks pada halaman ini)'}`;
  });
  return `${title}\n${'='.repeat(title.length)}\n\n${sections.join('\n\n')}\n`;
}
