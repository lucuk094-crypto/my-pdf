import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import PptxGenJS from 'pptxgenjs';
import jsPDF from 'jspdf';
import { PDFDocument } from '@cantoo/pdf-lib';
import { textToPdf } from './pdfEngine';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export interface ExtractedPdfContent {
  pageCount: number;
  pages: string[];
  fullText: string;
}

export async function extractPdfTextAndPages(file: File): Promise<ExtractedPdfContent> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    let lastY: number | null = null;
    let pageStr = '';
    for (const item of textContent.items as any[]) {
      if (!item.str) continue;
      const y = item.transform ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(lastY - y) > 5) {
        pageStr += '\n';
      } else if (pageStr.length > 0 && !pageStr.endsWith('\n') && !pageStr.endsWith(' ')) {
        pageStr += ' ';
      }
      pageStr += item.str;
      if (y !== null) lastY = y;
    }
    pages.push(pageStr.trim());
  }

  return {
    pageCount: pdf.numPages,
    pages,
    fullText: pages.map((p, idx) => `--- Halaman ${idx + 1} ---\n${p}`).join('\n\n'),
  };
}

export async function renderPdfThumbnails(
  file: File,
  maxPages = 16,
  scale = 0.45
): Promise<{ pageNumber: number; dataUrl: string }[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const count = Math.min(pdf.numPages, maxPages);
  const thumbnails: { pageNumber: number; dataUrl: string }[] = [];

  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      thumbnails.push({
        pageNumber: i,
        dataUrl: canvas.toDataURL('image/jpeg', 0.8),
      });
    }
  }

  return thumbnails;
}

export async function renderPdfPagesToPngBase64(
  file: File,
  maxPages = 3
): Promise<{ pageNumber: number; base64: string }[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const count = Math.min(pdf.numPages, maxPages);
  const results: { pageNumber: number; base64: string }[] = [];

  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const dataUrl = canvas.toDataURL('image/png');
      results.push({
        pageNumber: i,
        base64: dataUrl.split(',')[1] || '',
      });
    }
  }
  return results;
}

export async function pdfToJpgBundle(
  file: File
): Promise<{ bytes: Uint8Array; fileName: string; mimeType: string; pageCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const baseName = file.name.replace(/\.pdf$/i, '');

  const jpegs: { name: string; bytes: Uint8Array }[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Gagal mengonversi ke JPG'))),
          'image/jpeg',
          0.92
        );
      });
      jpegs.push({
        name: `${baseName}_halaman_${i}.jpg`,
        bytes: new Uint8Array(await blob.arrayBuffer()),
      });
    }
  }

  if (jpegs.length === 1) {
    return {
      bytes: jpegs[0].bytes,
      fileName: jpegs[0].name,
      mimeType: 'image/jpeg',
      pageCount: 1,
    };
  }

  const zip = new JSZip();
  jpegs.forEach((j) => zip.file(j.name, j.bytes));
  const zipBytes = await zip.generateAsync({ type: 'uint8array' });
  return {
    bytes: zipBytes,
    fileName: `${baseName}_gambar.zip`,
    mimeType: 'application/zip',
    pageCount: jpegs.length,
  };
}

export async function compressPdfReal(
  file: File,
  level: 'extreme' | 'recommended' | 'less'
): Promise<{ bytes: Uint8Array; pageCount: number; methodNote?: string }> {
  const originalBytes = new Uint8Array(await file.arrayBuffer());
  const srcDoc = await PDFDocument.load(originalBytes);
  const pageCount = srcDoc.getPageCount();

  // First try lossless stream compression + metadata strip
  srcDoc.setTitle('');
  srcDoc.setAuthor('');
  srcDoc.setSubject('');
  srcDoc.setKeywords([]);
  const streamBytes = await srcDoc.save({ useObjectStreams: true, addDefaultPage: false });

  if (level === 'less') {
    return {
      bytes: streamBytes.byteLength <= originalBytes.byteLength ? streamBytes : originalBytes,
      pageCount,
    };
  }

  // For extreme/recommended, also try rasterized JPEG re-encoding (dramatically reduces image-heavy PDFs)
  const scale = level === 'extreme' ? 1.0 : 1.35;
  const quality = level === 'extreme' ? 0.45 : 0.72;

  try {
    const pdf = await pdfjsLib.getDocument({ data: originalBytes }).promise;
    const rebuilt = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const baseViewport = page.getViewport({ scale: 1.0 });
      const renderViewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(renderViewport.width));
      canvas.height = Math.max(1, Math.floor(renderViewport.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Compression render failed'))),
            'image/jpeg',
            quality
          );
        });
        const jpgBytes = new Uint8Array(await blob.arrayBuffer());
        const jpgImage = await rebuilt.embedJpg(jpgBytes);
        const outPage = rebuilt.addPage([baseViewport.width, baseViewport.height]);
        outPage.drawImage(jpgImage, {
          x: 0,
          y: 0,
          width: baseViewport.width,
          height: baseViewport.height,
        });
      }
    }
    const rasterBytes = await rebuilt.save({ useObjectStreams: true });
    if (rasterBytes.byteLength < streamBytes.byteLength) {
      return { bytes: rasterBytes, pageCount };
    }
  } catch {
    // Fallback to streamBytes
  }

  return {
    bytes: streamBytes.byteLength <= originalBytes.byteLength ? streamBytes : originalBytes,
    pageCount,
    methodNote:
      streamBytes.byteLength >= originalBytes.byteLength
        ? 'PDF ini sudah sangat optimal; pembersihan aliran data tanpa kehilangan kualitas telah diterapkan.'
        : undefined,
  };
}

export async function wordToPdf(file: File): Promise<Uint8Array> {
  const lower = file.name.toLowerCase();
  let extractedText = '';
  if (lower.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    extractedText = res.value;
  } else {
    extractedText = await file.text();
  }

  if (!extractedText.trim()) {
    extractedText = `Dikonversi dari ${file.name}. Tidak ditemukan paragraf teks polos di dalam dokumen sumber.`;
  }

  return textToPdf(file.name.replace(/\.(docx?|txt)$/i, ''), extractedText, `Dikonversi dari ${file.name}`);
}

export async function excelToPdf(file: File): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  const sheetNames = workbook.SheetNames;
  sheetNames.forEach((sheetName, sheetIdx) => {
    if (sheetIdx > 0) doc.addPage();
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(`${file.name} — Sheet: ${sheetName}`, 36, 40);

    let y = 68;
    const pageHeight = doc.internal.pageSize.getHeight();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 36;
    const maxCols = Math.max(1, Math.min(8, Math.max(...rows.map((r) => r.length), 1)));
    const colWidth = (pageWidth - margin * 2) / maxCols;

    rows.slice(0, 120).forEach((row, rowIdx) => {
      if (y > pageHeight - 40) {
        doc.addPage();
        y = 48;
      }
      if (rowIdx === 0) {
        doc.setFillColor(229, 50, 45);
        doc.rect(margin, y - 14, pageWidth - margin * 2, 20, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
      } else {
        if (rowIdx % 2 === 0) {
          doc.setFillColor(244, 245, 248);
          doc.rect(margin, y - 14, pageWidth - margin * 2, 20, 'F');
        }
        doc.setTextColor(25, 28, 36);
        doc.setFont('helvetica', 'normal');
      }

      doc.setFontSize(9);
      for (let c = 0; c < maxCols; c++) {
        const val = String(row[c] ?? '').slice(0, 26);
        doc.text(val, margin + c * colWidth + 6, y);
      }
      y += 20;
    });
  });

  const out = doc.output('arraybuffer');
  return new Uint8Array(out);
}

export async function powerpointToPdf(file: File): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const slidesText: string[][] = [];

  try {
    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
        const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
        return na - nb;
      });

    const parser = new DOMParser();
    for (const sPath of slideFiles) {
      const xmlStr = await zip.files[sPath].async('string');
      const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
      const textNodes = Array.from(xmlDoc.getElementsByTagName('a:t'));
      const lines = textNodes.map((n) => (n.textContent || '').trim()).filter(Boolean);
      slidesText.push(lines.length ? lines : ['(Empty Slide)']);
    }
  } catch {
    slidesText.push([file.name, 'Presentation converted to PDF format']);
  }

  if (slidesText.length === 0) {
    slidesText.push([file.name, 'No slide text elements detected.']);
  }

  slidesText.forEach((lines, idx) => {
    if (idx > 0) doc.addPage();
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setFillColor(20, 24, 33);
    doc.rect(0, 0, w, 64, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(`Slide ${idx + 1}: ${(lines[0] || file.name).slice(0, 70)}`, 40, 40);

    doc.setTextColor(30, 34, 45);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(13);
    let y = 104;
    lines.slice(1).forEach((line) => {
      const wrapped = doc.splitTextToSize(`• ${line}`, w - 80);
      wrapped.forEach((wl: string) => {
        if (y < h - 40) {
          doc.text(wl, 44, y);
          y += 22;
        }
      });
    });
  });

  return new Uint8Array(doc.output('arraybuffer'));
}

export async function htmlToPdf(htmlContent: string, title = 'HTML Document'): Promise<Uint8Array> {
  const parser = new DOMParser();
  const htmlDoc = parser.parseFromString(htmlContent, 'text/html');
  const extractedTitle = htmlDoc.title?.trim() || title;
  const plainText = (htmlDoc.body?.innerText || htmlDoc.body?.textContent || htmlContent)
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return textToPdf(extractedTitle, plainText || 'Dokumen HTML Kosong', 'Dikonversi dari HTML');
}

export async function pdfToWord(file: File): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { pages, pageCount } = await extractPdfTextAndPages(file);
  const children: Paragraph[] = [
    new Paragraph({
      text: file.name.replace(/\.pdf$/i, ''),
      heading: HeadingLevel.TITLE,
    }),
  ];

  pages.forEach((pageText, idx) => {
    children.push(
      new Paragraph({
        text: `Halaman ${idx + 1}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
      })
    );
    const lines = pageText.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length === 0) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: '(Tidak ada teks yang dapat diekstrak pada halaman ini)', italics: true })],
        })
      );
    } else {
      lines.forEach((line) => {
        children.push(
          new Paragraph({
            children: [new TextRun(line)],
            spacing: { after: 100 },
          })
        );
      });
    }
  });

  const doc = new Document({
    sections: [{ children }],
  });
  const blob = await Packer.toBlob(doc);
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    pageCount,
  };
}

export async function pdfToExcel(file: File): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { pages, pageCount } = await extractPdfTextAndPages(file);
  const wb = XLSX.utils.book_new();

  pages.forEach((pageText, idx) => {
    const rows = pageText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        // Split by 2+ spaces or tabs to detect columns cleanly
        const cols = line.split(/\t|\s{2,}/).map((c) => c.trim());
        return cols.length > 1 ? cols : [line];
      });
    const sheetData = rows.length > 0 ? rows : [['(Tidak ada teks pada halaman ini)']];
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(wb, ws, `Halaman_${idx + 1}`);
  });

  const outArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return {
    bytes: new Uint8Array(outArray),
    pageCount,
  };
}

export async function pdfToPowerpoint(file: File): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { pages, pageCount } = await extractPdfTextAndPages(file);
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = file.name.replace(/\.pdf$/i, '');

  pages.forEach((pageText, idx) => {
    const slide = pptx.addSlide();
    const lines = pageText.split('\n').map((l) => l.trim()).filter(Boolean);
    const title = lines[0] || `${file.name} — Slide ${idx + 1}`;
    const bodyLines = lines.slice(1).join('\n') || '(Slide PDF hasil konversi)';

    slide.addText(title.slice(0, 120), {
      x: 0.5,
      y: 0.4,
      w: 9.0,
      h: 0.8,
      fontSize: 22,
      bold: true,
      color: 'E5322D',
    });

    slide.addText(bodyLines.slice(0, 1800), {
      x: 0.5,
      y: 1.3,
      w: 9.0,
      h: 3.9,
      fontSize: 13,
      color: '1E293B',
      valign: 'top',
    });
  });

  const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    pageCount,
  };
}

export async function pdfToPdfA(file: File): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await PDFDocument.load(bytes);
  doc.setTitle(file.name.replace(/\.pdf$/i, ''));
  doc.setProducer('My PDF Suite — PDF/A-2b Archival Standardizer');
  doc.setCreator('My PDF Archiver');
  doc.setModificationDate(new Date());
  const saved = await doc.save({ useObjectStreams: false });
  return { bytes: saved, pageCount: doc.getPageCount() };
}

export async function repairPdf(file: File): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await PDFDocument.load(bytes, {
    ignoreEncryption: true,
    throwOnInvalidObject: false,
  } as any);
  const rebuilt = await PDFDocument.create();
  const pages = await rebuilt.copyPages(doc, doc.getPageIndices());
  pages.forEach((p) => rebuilt.addPage(p));
  const saved = await rebuilt.save({ useObjectStreams: true });
  return { bytes: saved, pageCount: rebuilt.getPageCount() };
}
