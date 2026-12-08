import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PDFDocument } from '@cantoo/pdf-lib';
import JSZip from 'jszip';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  RefreshCw,
  RotateCw,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { ProcessedFileResult, TaskHistoryEntry, ToolOptionsState } from '../types';
import {
  ALL_TOOLS,
  createTaskId,
  SOURCE_PROJECT_CONFIG,
  TOOL_FILE_LIMITS,
} from '../utils/toolCatalog';
import {
  addHeaderFooter,
  addPageNumbers,
  addWatermark,
  comparePdfTexts,
  convertPagesToMarkdown,
  convertPagesToPlainText,
  createSamplePdf,
  cropPdf,
  editPdfWithAnnotations,
  extractPages,
  flattenPdf,
  formatBytes,
  imagesToPdf,
  mergePdfs,
  organizePdf,
  protectPdf,
  readPdfMetadata,
  redactPdf,
  removePages,
  resizePdfPages,
  rotatePdf,
  signPdfWithPng,
  splitPdf,
  textToPdf,
  unlockPdf,
  updatePdfMetadata,
  validateFilesForTool,
} from '../utils/pdfEngine';
import {
  compressPdfReal,
  excelToPdf,
  extractPdfTextAndPages,
  htmlToPdf,
  pdfToExcel,
  pdfToJpgBundle,
  pdfToPdfA,
  pdfToPowerpoint,
  pdfToWord,
  powerpointToPdf,
  renderPdfPagesToPngBase64,
  renderPdfThumbnails,
  repairPdf,
  wordToPdf,
} from '../utils/clientConverters';
import { OfficialToolIcon } from './OfficialIcons';
import { SignaturePad } from './SignaturePad';
import { ResultDownloadView } from './ResultDownloadView';

interface ToolWorkspaceProps {
  toolId: string;
  initialFile?: File | null;
  onBack: () => void;
  onSelectTool: (toolId: string, carriedFile?: File) => void;
  onTaskCreated: (entry: TaskHistoryEntry) => void;
  onTaskDeleted: (taskId: string) => void;
  onShareTool?: (toolId: string) => void;
}

const DEFAULT_HTML_SNIPPET = `<!DOCTYPE html>
<html lang="id">
  <head><title>Ringkasan Proyek</title></head>
  <body>
    <h1>Proposal Arsitektur Sistem</h1>
    <p>My PDF oleh Van313 | Official mengonversi dokumen HTML menjadi halaman PDF yang tajam dan rapi.</p>
    <p>Keunggulan utama: 100% gratis tanpa login serta pemrosesan instan langsung di browser.</p>
  </body>
</html>`;

export const ToolWorkspace: React.FC<ToolWorkspaceProps> = ({
  toolId,
  initialFile = null,
  onBack,
  onSelectTool,
  onTaskCreated,
  onTaskDeleted,
  onShareTool,
}) => {
  const [files, setFiles] = useState<File[]>(() => (initialFile ? [initialFile] : []));
  const [secondFile, setSecondFile] = useState<File | null>(null);
  const [thumbnails, setThumbnails] = useState<{ pageNumber: number; dataUrl: string }[]>([]);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedFileResult | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [options, setOptions] = useState<ToolOptionsState>({
    splitMode: 'range',
    pageRange: '1-2',
    compressionLevel: 'recommended',
    rotationAngle: 90,
    watermarkText: 'RAHASIA',
    watermarkOpacity: 0.25,
    pageNumberPosition: 'bottom-center',
    pageNumberStart: 1,
    cropMargin: 36,
    password: '',
    annotationText: 'Disetujui untuk Rilis',
    annotationPage: 1,
    annotationX: 15,
    annotationY: 22,
    redactBox: { page: 1, xPct: 10, yPct: 24, wPct: 48, hPct: 8 },
    signatureDataUrl: null,
    signaturePage: 1,
    signatureX: 60,
    signatureY: 75,
    htmlInput: DEFAULT_HTML_SNIPPET,
    aiPrompt: '',
    aiLanguage: 'Bahasa Indonesia',
    paperSize: 'a4',
    headerText: 'Dokumen Resmi — My PDF Suite',
    footerText: 'Dikembangkan oleh Van313 | Official · Halaman {page}',
    metaTitle: 'Dokumen PDF Resmi',
    metaAuthor: 'Van313 | Official',
    metaSubject: 'Arsip Dokumen Digital',
    metaKeywords: 'pdf, dokumen, resmi',
    stripMetadata: false,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const secondInputRef = useRef<HTMLInputElement>(null);

  const toolMeta = ALL_TOOLS.find((t) => t.id === toolId) || ALL_TOOLS[0];
  const toolLimit = TOOL_FILE_LIMITS[toolId] || { mb: 100, files: 1 };

  // Reset area kerja saat alat atau file bawaan berubah
  useEffect(() => {
    setResult(null);
    setErrorMsg(null);
    setIsProcessing(false);
    setSecondFile(null);
    setThumbnails([]);
    setPageOrder([]);
    setPageRotations({});
    setFiles(initialFile ? [initialFile] : []);
  }, [toolId, initialFile]);

  // Muat pratinjau halaman PDF & baca metadata awal jika alat metadata-pdf aktif
  useEffect(() => {
    let cancelled = false;
    const primary = files[0];
    if (!primary || !primary.name.toLowerCase().endsWith('.pdf')) {
      setThumbnails([]);
      setPageOrder([]);
      return;
    }

    renderPdfThumbnails(primary, 16, 0.38)
      .then((thumbs) => {
        if (!cancelled) {
          setThumbnails(thumbs);
          setPageOrder(thumbs.map((_, idx) => idx));
          setPageRotations({});
        }
      })
      .catch(() => {
        if (!cancelled) {
          setThumbnails([]);
        }
      });

    if (toolId === 'metadata-pdf') {
      primary
        .arrayBuffer()
        .then((buf) => readPdfMetadata(new Uint8Array(buf)))
        .then((meta) => {
          if (!cancelled && (meta.title || meta.author || meta.subject || meta.keywords)) {
            setOptions((prev) => ({
              ...prev,
              metaTitle: meta.title || prev.metaTitle,
              metaAuthor: meta.author || prev.metaAuthor,
              metaSubject: meta.subject || prev.metaSubject,
              metaKeywords: meta.keywords || prev.metaKeywords,
            }));
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [files, toolId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    if (e.target.files && e.target.files.length > 0) {
      const picked = Array.from(e.target.files);
      setFiles((prev) => (toolMeta.allowMultiple ? [...prev, ...picked] : [picked[0]]));
    }
    e.target.value = '';
  };

  const handleSecondFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    if (e.target.files && e.target.files[0]) {
      setSecondFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setErrorMsg(null);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const dropped = Array.from(e.dataTransfer.files);
      setFiles((prev) => (toolMeta.allowMultiple ? [...prev, ...dropped] : [dropped[0]]));
    }
  };

  const moveFile = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= files.length) return;
    setFiles((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const moveOrganizePage = (pos: number, delta: -1 | 1) => {
    const target = pos + delta;
    if (target < 0 || target >= pageOrder.length) return;
    setPageOrder((prev) => {
      const next = [...prev];
      [next[pos], next[target]] = [next[target], next[pos]];
      return next;
    });
  };

  const reverseOrganizePages = () => {
    setPageOrder((prev) => [...prev].reverse());
  };

  const rotateOrganizePage = (origIdx: number) => {
    setPageRotations((prev) => ({
      ...prev,
      [origIdx]: ((prev[origIdx] || 0) + 90) % 360,
    }));
  };

  const removeOrganizePage = (pos: number) => {
    if (pageOrder.length <= 1) {
      setErrorMsg('Minimal satu halaman harus tetap ada di dalam PDF.');
      return;
    }
    setPageOrder((prev) => prev.filter((_, i) => i !== pos));
  };

  const loadSampleFiles = async () => {
    setErrorMsg(null);
    try {
      if (toolId === 'jpg-to-pdf') {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 400;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#0B0D12';
        ctx.fillRect(0, 0, 640, 400);
        ctx.fillStyle = '#E5322D';
        ctx.fillRect(36, 36, 568, 72);
        ctx.fillStyle = '#F4F4F0';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText('Contoh Gambar My PDF — Van313', 54, 82);
        ctx.font = '18px sans-serif';
        ctx.fillText('Aset gambar kontras tinggi siap dikonversi ke PDF.', 54, 170);
        const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
        setFiles([new File([blob], 'contoh_grafis.png', { type: 'image/png' })]);
        return;
      }

      if (toolId === 'word-to-pdf') {
        const text =
          'Laporan Tinjauan Teknis Triwulanan\n\nBagian 1: Gambaran Umum\nDokumen contoh ini mendemonstrasikan konversi nyata dari WORD/Teks ke PDF dengan tata letak bersih.\n\nBagian 2: Hasil Utama\nSeluruh bagian dokumen dipertahankan secara akurat.';
        setFiles([new File([text], 'contoh_laporan.txt', { type: 'text/plain' })]);
        return;
      }

      if (toolId === 'excel-to-pdf') {
        const csv =
          'Divisi,Kuartal,Pendapatan,Pertumbuhan\nRekayasa,Q1,142000000,+18%\nDesain,Q1,96000000,+24%\nOperasional,Q1,118500000,+12%';
        setFiles([new File([csv], 'contoh_metrik.csv', { type: 'text/csv' })]);
        return;
      }

      if (toolId === 'powerpoint-to-pdf') {
        const { default: PptxGenJS } = await import('pptxgenjs');
        const pptx = new PptxGenJS();
        const s1 = pptx.addSlide();
        s1.addText('Presentasi Arsitektur My PDF', { x: 0.6, y: 0.8, w: 8, h: 1, fontSize: 28, bold: true });
        s1.addText('Slide 1: Dikembangkan oleh Van313 | Official', { x: 0.6, y: 2.0, w: 8, h: 1, fontSize: 16 });
        const s2 = pptx.addSlide();
        s2.addText('Performa & Privasi Lokal', { x: 0.6, y: 0.8, w: 8, h: 1, fontSize: 24, bold: true });
        s2.addText('Semua konversi berjalan cepat tanpa login dan gratis 100%.', { x: 0.6, y: 2.0, w: 8, h: 1, fontSize: 16 });
        const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
        setFiles([
          new File([blob], 'contoh_presentasi.pptx', {
            type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          }),
        ]);
        return;
      }

      if (toolId === 'html-to-pdf') {
        setOptions((prev) => ({ ...prev, htmlInput: DEFAULT_HTML_SNIPPET }));
        setFiles([new File([DEFAULT_HTML_SNIPPET], 'contoh_halaman.html', { type: 'text/html' })]);
        return;
      }

      if (toolId === 'unlock-pdf') {
        const raw = await createSamplePdf('Dokumen Terproteksi Contoh', 2);
        const encrypted = await protectPdf(raw, 'demo123');
        setFiles([new File([encrypted as BlobPart], 'contoh_terkunci.pdf', { type: 'application/pdf' })]);
        setOptions((prev) => ({ ...prev, password: 'demo123' }));
        return;
      }

      if (toolId === 'merge') {
        const a = await createSamplePdf('Dokumen Contoh A', 2);
        const b = await createSamplePdf('Dokumen Contoh B', 2);
        setFiles([
          new File([a as BlobPart], 'contoh_alpha.pdf', { type: 'application/pdf' }),
          new File([b as BlobPart], 'contoh_beta.pdf', { type: 'application/pdf' }),
        ]);
        return;
      }

      if (toolId === 'compare-pdf') {
        const a = await createSamplePdf('Draf Kontrak v1', 2);
        const bBytes = await textToPdf(
          'Draf Kontrak v1 — Halaman 1 dari 2',
          'Bagian Dokumen 1: Ringkasan Eksekutif & Metrik\nKlausul Diperbarui: Jadwal pengiriman dipercepat menjadi 14 hari kerja.\nMetrik Utama B: Standar Enkripsi = AES-256 / Standar ISO 27001.',
          'Versi Revisi v2'
        );
        setFiles([new File([a as BlobPart], 'kontrak_v1.pdf', { type: 'application/pdf' })]);
        setSecondFile(new File([bBytes as BlobPart], 'kontrak_v2.pdf', { type: 'application/pdf' }));
        return;
      }

      const sample = await createSamplePdf('Dokumen Contoh My PDF', 3);
      setFiles([new File([sample as BlobPart], 'dokumen_contoh.pdf', { type: 'application/pdf' })]);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal membuat file contoh.');
    }
  };

  const processFiles = async () => {
    setErrorMsg(null);

    if (toolId !== 'html-to-pdf') {
      const validation = validateFilesForTool(files, toolId);
      if (!validation.valid) {
        setErrorMsg(validation.error || 'Pilih file yang valid terlebih dahulu.');
        return;
      }
    }

    if (toolId === 'compare-pdf' && !secondFile) {
      setErrorMsg('Silakan pilih file PDF kedua untuk dibandingkan.');
      return;
    }

    if (toolId === 'ai-chat' && !options.aiPrompt.trim()) {
      setErrorMsg('Tuliskan pertanyaan Anda tentang isi dokumen PDF terlebih dahulu.');
      return;
    }

    setIsProcessing(true);
    try {
      const taskId = createTaskId();
      let outBytes: Uint8Array;
      let outName = `mypdf_${toolId}.pdf`;
      let outMime = 'application/pdf';
      let pageCount: number | undefined;
      let summaryText: string | undefined;
      let compareReport: ProcessedFileResult['compareReport'];
      const warnings: string[] = [];
      const originalSizeBytes = files.reduce((acc, f) => acc + f.size, 0);

      const firstFile = files[0];
      const baseName = firstFile ? firstFile.name.replace(/\.[^.]+$/, '') : 'dokumen';

      switch (toolId) {
        case 'merge': {
          if (files.length < 2) {
            throw new Error('Pilih minimal 2 file PDF untuk digabungkan.');
          }
          const buffers = await Promise.all(files.map(async (f) => new Uint8Array(await f.arrayBuffer())));
          outBytes = await mergePdfs(buffers);
          outName = 'dokumen_gabungan.pdf';
          break;
        }
        case 'split': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          const parts = await splitPdf(buf, options.splitMode, options.pageRange);
          if (parts.length === 1) {
            outBytes = parts[0].data;
            outName = `${baseName}_${parts[0].name}`;
          } else {
            const zip = new JSZip();
            parts.forEach((p) => zip.file(p.name, p.data));
            outBytes = await zip.generateAsync({ type: 'uint8array' });
            outName = `${baseName}_halaman_terpisah.zip`;
            outMime = 'application/zip';
            pageCount = parts.length;
          }
          break;
        }
        case 'remove-pages': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await removePages(buf, options.pageRange || '1');
          outName = `${baseName}_dihapus.pdf`;
          break;
        }
        case 'extract-pages': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await extractPages(buf, options.pageRange || '1');
          outName = `${baseName}_ekstrak.pdf`;
          break;
        }
        case 'organize-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          const order = pageOrder.length > 0 ? pageOrder : [0];
          outBytes = await organizePdf(buf, order, pageRotations);
          outName = `${baseName}_teratur.pdf`;
          pageCount = order.length;
          break;
        }
        case 'compress': {
          const comp = await compressPdfReal(firstFile, options.compressionLevel);
          outBytes = comp.bytes;
          pageCount = comp.pageCount;
          outName = `${baseName}_kompres.pdf`;
          if (comp.methodNote) warnings.push(comp.methodNote);
          break;
        }
        case 'repair-pdf': {
          const rep = await repairPdf(firstFile);
          outBytes = rep.bytes;
          pageCount = rep.pageCount;
          outName = `${baseName}_diperbaiki.pdf`;
          break;
        }
        case 'flatten-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await flattenPdf(buf);
          outName = `${baseName}_ratakan.pdf`;
          break;
        }
        case 'ocr-pdf': {
          const pngPages = await renderPdfPagesToPngBase64(firstFile, 3);
          const aiRes = await fetch('/api/ai-process', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'ocr',
              images: pngPages.map((p) => p.base64),
            }),
          });
          const aiData = await aiRes.json();
          if (!aiRes.ok || aiData.error) {
            throw new Error(aiData.error || 'Permintaan OCR AI gagal.');
          }
          summaryText = aiData.result;
          outBytes = await textToPdf(
            `${baseName} — Hasil Teks OCR`,
            summaryText || '',
            `Memproses ${pngPages.length} halaman`
          );
          outName = `${baseName}_ocr.pdf`;
          pageCount = pngPages.length;
          break;
        }
        case 'jpg-to-pdf': {
          const imgInputs = await Promise.all(
            files.map(async (f) => ({
              bytes: new Uint8Array(await f.arrayBuffer()),
              mimeType: f.type || 'image/jpeg',
            }))
          );
          outBytes = await imagesToPdf(imgInputs);
          outName = `${baseName}_gambar.pdf`;
          pageCount = files.length;
          break;
        }
        case 'word-to-pdf': {
          outBytes = await wordToPdf(firstFile);
          outName = `${baseName}.pdf`;
          break;
        }
        case 'excel-to-pdf': {
          outBytes = await excelToPdf(firstFile);
          outName = `${baseName}.pdf`;
          break;
        }
        case 'powerpoint-to-pdf': {
          outBytes = await powerpointToPdf(firstFile);
          outName = `${baseName}.pdf`;
          break;
        }
        case 'html-to-pdf': {
          const htmlSrc = firstFile ? await firstFile.text() : options.htmlInput;
          outBytes = await htmlToPdf(htmlSrc, firstFile ? baseName : 'Dokumen HTML');
          outName = `${firstFile ? baseName : 'halaman_web'}.pdf`;
          break;
        }
        case 'pdf-to-jpg': {
          const bundle = await pdfToJpgBundle(firstFile);
          outBytes = bundle.bytes;
          outName = bundle.fileName;
          outMime = bundle.mimeType;
          pageCount = bundle.pageCount;
          break;
        }
        case 'pdf-to-word': {
          const wordRes = await pdfToWord(firstFile);
          outBytes = wordRes.bytes;
          pageCount = wordRes.pageCount;
          outName = `${baseName}.docx`;
          outMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          break;
        }
        case 'pdf-to-excel': {
          const xlsRes = await pdfToExcel(firstFile);
          outBytes = xlsRes.bytes;
          pageCount = xlsRes.pageCount;
          outName = `${baseName}.xlsx`;
          outMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          break;
        }
        case 'pdf-to-powerpoint': {
          const pptRes = await pdfToPowerpoint(firstFile);
          outBytes = pptRes.bytes;
          pageCount = pptRes.pageCount;
          outName = `${baseName}.pptx`;
          outMime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
          break;
        }
        case 'pdf-to-pdfa': {
          const pdfa = await pdfToPdfA(firstFile);
          outBytes = pdfa.bytes;
          pageCount = pdfa.pageCount;
          outName = `${baseName}_pdfa.pdf`;
          break;
        }
        case 'pdf-to-txt': {
          const extracted = await extractPdfTextAndPages(firstFile);
          const txtOutput = convertPagesToPlainText(firstFile.name, extracted.pages);
          summaryText = txtOutput;
          outBytes = new TextEncoder().encode(txtOutput);
          outName = `${baseName}.txt`;
          outMime = 'text/plain;charset=utf-8';
          pageCount = extracted.pageCount;
          break;
        }
        case 'rotate-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await rotatePdf(buf, options.rotationAngle, options.pageRange || 'all');
          outName = `${baseName}_diputar.pdf`;
          break;
        }
        case 'page-numbers': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await addPageNumbers(buf, options.pageNumberPosition, options.pageNumberStart);
          outName = `${baseName}_bernomor.pdf`;
          break;
        }
        case 'header-footer': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await addHeaderFooter(buf, options.headerText, options.footerText);
          outName = `${baseName}_header_footer.pdf`;
          break;
        }
        case 'watermark': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await addWatermark(buf, options.watermarkText, options.watermarkOpacity);
          outName = `${baseName}_watermark.pdf`;
          break;
        }
        case 'crop-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await cropPdf(buf, options.cropMargin);
          outName = `${baseName}_potong.pdf`;
          break;
        }
        case 'resize-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await resizePdfPages(buf, options.paperSize);
          outName = `${baseName}_${options.paperSize}.pdf`;
          break;
        }
        case 'metadata-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await updatePdfMetadata(buf, {
            title: options.metaTitle,
            author: options.metaAuthor,
            subject: options.metaSubject,
            keywords: options.metaKeywords,
            stripAll: options.stripMetadata,
          });
          outName = `${baseName}_metadata.pdf`;
          break;
        }
        case 'edit-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await editPdfWithAnnotations(
            buf,
            options.annotationText,
            options.annotationPage,
            options.annotationX,
            options.annotationY
          );
          outName = `${baseName}_diedit.pdf`;
          break;
        }
        case 'sign-pdf': {
          if (!options.signatureDataUrl) {
            throw new Error('Silakan gambar atau ketik tanda tangan Anda di kanvas sebelum menandatangani.');
          }
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          const sigRes = await fetch(options.signatureDataUrl);
          const pngBytes = new Uint8Array(await sigRes.arrayBuffer());
          outBytes = await signPdfWithPng(
            buf,
            pngBytes,
            options.signaturePage,
            options.signatureX,
            options.signatureY
          );
          outName = `${baseName}_bertandatangan.pdf`;
          break;
        }
        case 'protect-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await protectPdf(buf, options.password);
          outName = `${baseName}_terproteksi.pdf`;
          break;
        }
        case 'unlock-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await unlockPdf(buf, options.password);
          outName = `${baseName}_terbuka.pdf`;
          break;
        }
        case 'redact-pdf': {
          const buf = new Uint8Array(await firstFile.arrayBuffer());
          outBytes = await redactPdf(buf, options.redactBox);
          outName = `${baseName}_tersensor.pdf`;
          break;
        }
        case 'compare-pdf': {
          const extA = await extractPdfTextAndPages(firstFile);
          const extB = await extractPdfTextAndPages(secondFile!);
          compareReport = comparePdfTexts(extA.pages, extB.pages);
          const diffSummary = compareReport
            .map(
              (d) =>
                `Halaman ${d.page}: ${d.identical ? 'Identik' : `${d.added.length} ditambahkan, ${d.removed.length} dihapus`}\n` +
                d.removed.map((r) => `  - ${r}`).join('\n') +
                '\n' +
                d.added.map((a) => `  + ${a}`).join('\n')
            )
            .join('\n\n');
          outBytes = await textToPdf(
            `Perbandingan: ${firstFile.name} vs ${secondFile!.name}`,
            diffSummary,
            'Laporan perbandingan halaman demi halaman'
          );
          outName = `${baseName}_laporan_perbandingan.pdf`;
          pageCount = compareReport.length;
          break;
        }
        case 'pdf-to-markdown': {
          const extracted = await extractPdfTextAndPages(firstFile);
          const mdText = convertPagesToMarkdown(firstFile.name, extracted.pages);
          summaryText = mdText;
          outBytes = new TextEncoder().encode(mdText);
          outName = `${baseName}.md`;
          outMime = 'text/markdown';
          pageCount = extracted.pageCount;
          break;
        }
        case 'ai-summarize':
        case 'ai-translate':
        case 'ai-chat': {
          const extractedText = firstFile.name.toLowerCase().endsWith('.pdf')
            ? (await extractPdfTextAndPages(firstFile)).fullText
            : await firstFile.text();
          if (!extractedText.trim()) {
            throw new Error(
              'Tidak ada teks yang dapat dibaca pada PDF ini. Gunakan fitur OCR PDF untuk dokumen hasil pindaian.'
            );
          }
          const actionType =
            toolId === 'ai-summarize' ? 'summarize' : toolId === 'ai-translate' ? 'translate' : 'chat';
          const aiRes = await fetch('/api/ai-process', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: actionType,
              prompt: options.aiPrompt,
              targetLanguage: options.aiLanguage,
              text: extractedText,
            }),
          });
          const aiData = await aiRes.json();
          if (!aiRes.ok || aiData.error) {
            throw new Error(aiData.error || 'Pemrosesan Gemini AI gagal.');
          }
          summaryText =
            toolId === 'ai-chat'
              ? `Pertanyaan: ${options.aiPrompt}\n\nJawaban AI:\n${aiData.result}`
              : aiData.result;
          const docTitle =
            toolId === 'ai-summarize'
              ? `Ringkasan AI — ${baseName}`
              : toolId === 'ai-translate'
                ? `Terjemahan (${options.aiLanguage}) — ${baseName}`
                : `Tanya Jawab AI — ${baseName}`;
          outBytes = await textToPdf(docTitle, summaryText || '', `Sumber: ${firstFile.name}`);
          outName = `${baseName}_${
            toolId === 'ai-summarize' ? 'ringkasan' : toolId === 'ai-translate' ? 'terjemahan' : 'tanya_jawab'
          }.pdf`;
          break;
        }
        default: {
          throw new Error(`Fitur tidak dikenali: ${toolId}`);
        }
      }

      // Daftarkan token sesi tugas ke backend (menggunakan token proyek sumber)
      let sessionToken = `${taskId}.lokal`;
      let expiresAt = Date.now() + SOURCE_PROJECT_CONFIG.autoDeleteMs;
      let createdAt = Date.now();
      try {
        const sessRes = await fetch('/api/task-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            taskId,
            toolId,
            fileName: outName,
            projectToken: SOURCE_PROJECT_CONFIG.token,
          }),
        });
        if (sessRes.ok) {
          const sessData = await sessRes.json();
          sessionToken = sessData.sessionToken;
          expiresAt = sessData.expiresAt;
          createdAt = sessData.createdAt;
        }
      } catch {
        // Fallback offline tetap aktif
      }

      if (outMime === 'application/pdf' && pageCount === undefined) {
        try {
          const outPdf = await PDFDocument.load(outBytes, { ignoreEncryption: true });
          pageCount = outPdf.getPageCount();
        } catch {
          // Biarkan kosong jika PDF terenkripsi
        }
      }

      const blob = new Blob([outBytes as BlobPart], { type: outMime });
      const downloadUrl = URL.createObjectURL(blob);
      const savedPercent =
        toolId === 'compress' && originalSizeBytes > outBytes.byteLength
          ? Math.max(1, Math.round(((originalSizeBytes - outBytes.byteLength) / originalSizeBytes) * 100))
          : undefined;

      const processedResult: ProcessedFileResult = {
        taskId,
        sessionToken,
        fileName: outName,
        mimeType: outMime,
        fileBytes: outBytes,
        fileSizeBytes: outBytes.byteLength,
        fileSizeLabel: formatBytes(outBytes.byteLength),
        downloadUrl,
        toolId,
        pageCount: pageCount ?? (thumbnails.length || undefined),
        originalSizeBytes,
        originalSizeLabel: formatBytes(originalSizeBytes),
        savedPercent,
        summaryText,
        compareReport,
        warnings,
        expiresAt,
        createdAt,
      };

      onTaskCreated({
        taskId,
        toolId,
        toolName: toolMeta.name,
        fileName: outName,
        fileSizeLabel: processedResult.fileSizeLabel,
        createdAt,
        expiresAt,
      });

      setResult(processedResult);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Terjadi kesalahan saat memproses file.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (result?.downloadUrl) {
      URL.revokeObjectURL(result.downloadUrl);
    }
    try {
      await fetch(`/api/task-session/${encodeURIComponent(taskId)}`, { method: 'DELETE' });
    } catch {
      // Abaikan gangguan jaringan saat pembersihan lokal
    }
    onTaskDeleted(taskId);
    setResult(null);
    setFiles([]);
  };

  const acceptAttr = toolMeta.acceptedExtensions.join(',');

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="brutal-btn inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-[#171C27] hover:bg-[#1F2636] text-xs font-bold text-[#F4F4F0]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Semua Alat PDF</span>
        </button>

        {onShareTool && (
          <button
            type="button"
            onClick={() => onShareTool(toolMeta.id)}
            data-testid="workspace-share-tool-btn"
            className="brutal-btn inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-[#171C27] hover:bg-[#1F2636] text-xs font-bold text-[#F4F4F0]"
          >
            <Share2 className="w-4 h-4 text-amber-400" />
            <span>Bagikan Link Fitur</span>
          </button>
        )}
      </div>

      {/* Header Alat */}
      <div className="brutal-surface p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <motion.div
            whileHover={{ rotate: -4, scale: 1.05 }}
            transition={{ duration: 0.18 }}
            className="w-14 h-14 bg-[#E5322D] border-2 border-black rounded-2xl flex items-center justify-center shadow-[3px_3px_0px_#000] shrink-0 text-white"
          >
            <OfficialToolIcon icon={toolMeta.icon} className="w-7 h-7" />
          </motion.div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F4F4F0] tracking-tight">
              {toolMeta.name}
            </h1>
            <p className="text-sm text-[#9BA3B4] mt-1">{toolMeta.description}</p>
          </div>
        </div>
        <div className="text-xs font-mono-num text-[#9BA3B4] shrink-0">
          Maks {toolLimit.files} file · {toolLimit.mb} MB · Gratis
        </div>
      </div>

      {result ? (
        <ResultDownloadView
          result={result}
          onBackToTool={() => setResult(null)}
          onContinueToTool={(nextId, carriedFile) => onSelectTool(nextId, carriedFile)}
          onDeleteTask={handleDeleteTask}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="brutal-surface p-6 sm:p-8 space-y-6"
        >
          {/* Banner Error */}
          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                role="alert"
                className="p-4 rounded-xl bg-red-950/50 border-2 border-[#E5322D] text-red-200 text-sm flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-[#E5322D] shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Area Unggah / Dropzone */}
          <motion.div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            animate={{ scale: isDragging ? 1.01 : 1 }}
            transition={{ duration: 0.16 }}
            className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-colors ${
              isDragging
                ? 'border-[#E5322D] bg-[#191217]'
                : 'border-[#384158] hover:border-[#E5322D] bg-[#090B10]'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              multiple={toolMeta.allowMultiple}
              accept={acceptAttr}
              className="hidden"
              aria-label={`Pilih file untuk ${toolMeta.name}`}
            />
            <motion.div
              animate={{ y: isDragging ? -4 : 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className="w-16 h-16 bg-[#171C27] border-2 border-[#2A3244] rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#E5322D] shadow-[3px_3px_0px_#000]"
            >
              <Upload className="w-7 h-7" />
            </motion.div>
            <h2 className="text-lg font-extrabold text-[#F4F4F0] mb-1">
              Tarik &amp; letakkan file {toolMeta.acceptedExtensions.join(', ').toUpperCase()} di sini
            </h2>
            <p className="text-xs text-[#9BA3B4] mb-5">
              Atau pilih langsung dari HP maupun laptop Anda (tanpa login)
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="brutal-btn px-6 py-3 min-h-[44px] bg-[#E5322D] hover:bg-[#cc2924] text-white text-sm font-extrabold"
              >
                Pilih File
              </button>
              <button
                type="button"
                onClick={loadSampleFiles}
                className="brutal-btn px-5 py-3 min-h-[44px] bg-[#1D2434] hover:bg-[#262F44] text-[#F4F4F0] text-sm font-bold inline-flex items-center gap-2"
              >
                <FlaskConical className="w-4 h-4 text-amber-400" />
                <span>Muat File Contoh</span>
              </button>
            </div>
          </motion.div>

          {/* Pemilih File Kedua untuk Bandingkan PDF */}
          {toolMeta.requiresSecondFile && (
            <div className="p-4 rounded-xl bg-[#0B0D12] border-2 border-[#2A3142] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#F4F4F0]">File PDF Kedua (Versi Pembanding)</div>
                <div className="text-xs text-[#9BA3B4]">
                  {secondFile ? `${secondFile.name} (${formatBytes(secondFile.size)})` : 'Belum ada file PDF kedua'}
                </div>
              </div>
              <input
                type="file"
                ref={secondInputRef}
                onChange={handleSecondFileChange}
                accept=".pdf"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => secondInputRef.current?.click()}
                className="brutal-btn px-4 py-2.5 min-h-[44px] bg-[#1D2230] hover:bg-[#262D40] text-xs font-bold text-[#F4F4F0] whitespace-nowrap"
              >
                Pilih PDF Kedua
              </button>
            </div>
          )}

          {/* Daftar File Terpilih */}
          {files.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#9BA3B4]">
                <span>File Terpilih ({files.length})</span>
                <button
                  type="button"
                  onClick={() => setFiles([])}
                  className="text-red-400 hover:text-red-300"
                >
                  Hapus semua
                </button>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-3 p-3 bg-[#0B0D12] border border-[#2A3142] rounded-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-5 h-5 text-[#E5322D] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#F4F4F0] truncate">{file.name}</div>
                        <div className="text-xs text-[#9BA3B4] font-mono-num">{formatBytes(file.size)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {toolMeta.allowMultiple && files.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label={`Geser ${file.name} ke atas`}
                            onClick={() => moveFile(idx, -1)}
                            disabled={idx === 0}
                            className="p-2 rounded-lg bg-[#141821] text-[#9BA3B4] hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Geser ${file.name} ke bawah`}
                            onClick={() => moveFile(idx, 1)}
                            disabled={idx === files.length - 1}
                            className="p-2 rounded-lg bg-[#141821] text-[#9BA3B4] hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        aria-label={`Hapus ${file.name}`}
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-2 rounded-lg bg-[#141821] text-red-400 hover:bg-red-950/50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Grid Interaktif Atur Halaman PDF */}
          {thumbnails.length > 0 && toolId === 'organize-pdf' && (
            <div className="space-y-3 pt-2 border-t border-[#2A3142]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#9BA3B4]">
                  Atur Halaman ({pageOrder.length} aktif) — Geser urutan, balik, putar, atau hapus
                </div>
                <button
                  type="button"
                  onClick={reverseOrganizePages}
                  className="px-3 py-1.5 rounded-lg bg-[#1D2230] hover:bg-[#262D40] border border-[#2A3142] text-xs font-bold text-[#F4F4F0] flex items-center gap-1.5"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#E5322D]" />
                  <span>Balik Urutan</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {pageOrder.map((origIdx, pos) => {
                  const thumb = thumbnails[origIdx];
                  const rot = pageRotations[origIdx] || 0;
                  return (
                    <div key={`${origIdx}-${pos}`} className="p-3 bg-[#0B0D12] border border-[#2A3142] rounded-xl space-y-2">
                      <div className="aspect-[3/4] bg-white rounded-lg overflow-hidden flex items-center justify-center">
                        {thumb && (
                          <img
                            src={thumb.dataUrl}
                            alt={`Halaman ${origIdx + 1}`}
                            className="max-h-full max-w-full object-contain transition-transform"
                            style={{ transform: `rotate(${rot}deg)` }}
                          />
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono-num text-[#9BA3B4]">
                        <span>Hal {origIdx + 1}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Geser halaman ${origIdx + 1} ke kiri`}
                            onClick={() => moveOrganizePage(pos, -1)}
                            disabled={pos === 0}
                            className="p-1 rounded bg-[#141821] hover:text-white disabled:opacity-30"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Geser halaman ${origIdx + 1} ke kanan`}
                            onClick={() => moveOrganizePage(pos, 1)}
                            disabled={pos === pageOrder.length - 1}
                            className="p-1 rounded bg-[#141821] hover:text-white disabled:opacity-30"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Putar halaman ${origIdx + 1}`}
                            onClick={() => rotateOrganizePage(origIdx)}
                            className="p-1 rounded bg-[#141821] hover:text-white"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus halaman ${origIdx + 1}`}
                            onClick={() => removeOrganizePage(pos)}
                            className="p-1 rounded bg-[#141821] text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pratinjau Strip Halaman PDF */}
          {thumbnails.length > 0 && toolId !== 'organize-pdf' && (
            <div className="space-y-2 pt-2 border-t border-[#2A3142]">
              <div className="text-xs font-bold text-[#9BA3B4] font-mono-num">
                Pratinjau Dokumen ({thumbnails.length} halaman ditampilkan)
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {thumbnails.map((thumb) => (
                  <div
                    key={thumb.pageNumber}
                    className="shrink-0 w-24 p-1.5 bg-[#0B0D12] border border-[#2A3142] rounded-lg text-center"
                  >
                    <img
                      src={thumb.dataUrl}
                      alt={`Pratinjau halaman ${thumb.pageNumber}`}
                      className="w-full h-28 object-contain bg-white rounded"
                    />
                    <span className="block text-[11px] font-mono-num text-[#9BA3B4] mt-1">
                      Hal {thumb.pageNumber}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pengaturan Khusus Masing-Masing Alat */}
          {toolId === 'split' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#2A3142]">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#F4F4F0]">Mode Pemisahan</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOptions((o) => ({ ...o, splitMode: 'range' }))}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border-2 ${
                      options.splitMode === 'range'
                        ? 'bg-[#E5322D] border-black text-white'
                        : 'bg-[#0B0D12] border-[#2A3142] text-[#9BA3B4]'
                    }`}
                  >
                    Ekstrak Rentang (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptions((o) => ({ ...o, splitMode: 'all' }))}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border-2 ${
                      options.splitMode === 'all'
                        ? 'bg-[#E5322D] border-black text-white'
                        : 'bg-[#0B0D12] border-[#2A3142] text-[#9BA3B4]'
                    }`}
                  >
                    Pisah Semua (ZIP)
                  </button>
                </div>
              </div>
              {options.splitMode === 'range' && (
                <div className="space-y-2">
                  <label htmlFor="split-range" className="block text-xs font-bold text-[#F4F4F0]">
                    Rentang Halaman (misal: 1-2, 4)
                  </label>
                  <input
                    id="split-range"
                    type="text"
                    value={options.pageRange}
                    onChange={(e) => setOptions((o) => ({ ...o, pageRange: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm font-mono-num text-[#F4F4F0] focus:outline-none focus:border-[#E5322D]"
                  />
                </div>
              )}
            </div>
          )}

          {(toolId === 'remove-pages' || toolId === 'extract-pages') && (
            <div className="space-y-2 pt-2 border-t border-[#2A3142]">
              <label htmlFor="pages-input" className="block text-xs font-bold text-[#F4F4F0]">
                {toolId === 'remove-pages'
                  ? 'Halaman yang Dihapus (misal: 2, 4-5)'
                  : 'Halaman yang Diekstrak (misal: 1, 3)'}
              </label>
              <input
                id="pages-input"
                type="text"
                value={options.pageRange}
                onChange={(e) => setOptions((o) => ({ ...o, pageRange: e.target.value }))}
                className="w-full sm:max-w-xs px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm font-mono-num text-[#F4F4F0] focus:outline-none focus:border-[#E5322D]"
              />
            </div>
          )}

          {toolId === 'compress' && (
            <div className="space-y-2 pt-2 border-t border-[#2A3142]">
              <label className="block text-xs font-bold text-[#F4F4F0]">Tingkat Kompresi</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'extreme', title: 'Ekstrem', desc: 'Ukuran paling kecil, kompresi tinggi' },
                  { id: 'recommended', title: 'Disarankan', desc: 'Kualitas & ukuran file seimbang' },
                  { id: 'less', title: 'Ringan (Tanpa Pecah)', desc: 'Bersihkan aliran data, kualitas maksimal' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() =>
                      setOptions((o) => ({
                        ...o,
                        compressionLevel: lvl.id as ToolOptionsState['compressionLevel'],
                      }))
                    }
                    className={`p-3.5 rounded-xl border-2 text-left transition-colors ${
                      options.compressionLevel === lvl.id
                        ? 'bg-[#1D2230] border-[#E5322D] text-[#F4F4F0]'
                        : 'bg-[#0B0D12] border-[#2A3142] text-[#9BA3B4]'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{lvl.title}</div>
                    <div className="text-xs opacity-80 mt-0.5">{lvl.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {toolId === 'rotate-pdf' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#2A3142]">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#F4F4F0]">Sudut Putar (Searah Jarum Jam)</label>
                <div className="grid grid-cols-3 gap-2">
                  {([90, 180, 270] as const).map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setOptions((o) => ({ ...o, rotationAngle: deg }))}
                      className={`py-2.5 rounded-xl text-xs font-extrabold border-2 font-mono-num ${
                        options.rotationAngle === deg
                          ? 'bg-[#E5322D] border-black text-white'
                          : 'bg-[#0B0D12] border-[#2A3142] text-[#9BA3B4]'
                      }`}
                    >
                      {deg}&deg;
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="rotate-pages" className="block text-xs font-bold text-[#F4F4F0]">
                  Target Halaman (&quot;all&quot; / &quot;semua&quot; atau &quot;1-2&quot;)
                </label>
                <input
                  id="rotate-pages"
                  type="text"
                  value={options.pageRange}
                  onChange={(e) => setOptions((o) => ({ ...o, pageRange: e.target.value }))}
                  placeholder="all"
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm font-mono-num text-[#F4F4F0]"
                />
              </div>
            </div>
          )}

          {toolId === 'page-numbers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#2A3142]">
              <div className="space-y-2">
                <label htmlFor="pg-pos" className="block text-xs font-bold text-[#F4F4F0]">Posisi Nomor</label>
                <select
                  id="pg-pos"
                  value={options.pageNumberPosition}
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      pageNumberPosition: e.target.value as ToolOptionsState['pageNumberPosition'],
                    }))
                  }
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                >
                  <option value="bottom-center">Bawah Tengah</option>
                  <option value="bottom-right">Bawah Kanan</option>
                  <option value="top-center">Atas Tengah</option>
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="pg-start" className="block text-xs font-bold text-[#F4F4F0]">Mulai Dari Nomor</label>
                <input
                  id="pg-start"
                  type="number"
                  min={1}
                  value={options.pageNumberStart}
                  onChange={(e) => setOptions((o) => ({ ...o, pageNumberStart: Math.max(1, Number(e.target.value)) }))}
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm font-mono-num text-[#F4F4F0]"
                />
              </div>
            </div>
          )}

          {toolId === 'header-footer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#2A3142]">
              <div className="space-y-2">
                <label htmlFor="hf-header" className="block text-xs font-bold text-[#F4F4F0]">Teks Header (Atas)</label>
                <input
                  id="hf-header"
                  type="text"
                  value={options.headerText}
                  onChange={(e) => setOptions((o) => ({ ...o, headerText: e.target.value }))}
                  placeholder="Contoh: Laporan Keuangan Resmi"
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="hf-footer" className="block text-xs font-bold text-[#F4F4F0]">
                  Teks Footer (Bawah — gunakan {'{page}'} untuk nomor)
                </label>
                <input
                  id="hf-footer"
                  type="text"
                  value={options.footerText}
                  onChange={(e) => setOptions((o) => ({ ...o, footerText: e.target.value }))}
                  placeholder="Contoh: Van313 | Official · Hal {page}"
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                />
              </div>
            </div>
          )}

          {toolId === 'watermark' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#2A3142]">
              <div className="space-y-2">
                <label htmlFor="wm-text" className="block text-xs font-bold text-[#F4F4F0]">Teks Watermark</label>
                <input
                  id="wm-text"
                  type="text"
                  value={options.watermarkText}
                  onChange={(e) => setOptions((o) => ({ ...o, watermarkText: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="wm-op" className="block text-xs font-bold text-[#F4F4F0]">
                  Transparansi ({Math.round(options.watermarkOpacity * 100)}%)
                </label>
                <input
                  id="wm-op"
                  type="range"
                  min={0.1}
                  max={0.8}
                  step={0.05}
                  value={options.watermarkOpacity}
                  onChange={(e) => setOptions((o) => ({ ...o, watermarkOpacity: Number(e.target.value) }))}
                  className="w-full accent-[#E5322D]"
                />
              </div>
            </div>
          )}

          {toolId === 'crop-pdf' && (
            <div className="space-y-2 pt-2 border-t border-[#2A3142]">
              <label htmlFor="crop-margin" className="block text-xs font-bold text-[#F4F4F0]">
                Pemotongan Margin ({options.cropMargin} pt)
              </label>
              <input
                id="crop-margin"
                type="range"
                min={10}
                max={90}
                value={options.cropMargin}
                onChange={(e) => setOptions((o) => ({ ...o, cropMargin: Number(e.target.value) }))}
                className="w-full sm:max-w-sm accent-[#E5322D]"
              />
            </div>
          )}

          {toolId === 'resize-pdf' && (
            <div className="space-y-2 pt-2 border-t border-[#2A3142]">
              <label className="block text-xs font-bold text-[#F4F4F0]">Pilih Standar Ukuran Kertas</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'a4', title: 'A4 (Standar)', desc: '210 × 297 mm' },
                  { id: 'f4', title: 'F4 / Folio', desc: '215 × 330 mm' },
                  { id: 'letter', title: 'US Letter', desc: '216 × 279 mm' },
                  { id: 'a3', title: 'A3 (Poster)', desc: '297 × 420 mm' },
                ].map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setOptions((o) => ({ ...o, paperSize: sz.id as ToolOptionsState['paperSize'] }))}
                    className={`p-3 rounded-xl border-2 text-left transition-colors ${
                      options.paperSize === sz.id
                        ? 'bg-[#1D2230] border-[#E5322D] text-[#F4F4F0]'
                        : 'bg-[#0B0D12] border-[#2A3142] text-[#9BA3B4]'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{sz.title}</div>
                    <div className="text-xs font-mono-num opacity-80 mt-0.5">{sz.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {toolId === 'metadata-pdf' && (
            <div className="space-y-4 pt-2 border-t border-[#2A3142]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-[#F4F4F0]">Informasi Metadata Dokumen</span>
                <label className="flex items-center gap-2 text-xs text-amber-300 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.stripMetadata}
                    onChange={(e) => setOptions((o) => ({ ...o, stripMetadata: e.target.checked }))}
                    className="accent-[#E5322D] w-4 h-4"
                  />
                  <span>Bersihkan seluruh metadata (Mode Privasi)</span>
                </label>
              </div>
              {!options.stripMetadata && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="meta-title" className="block text-xs font-bold text-[#F4F4F0]">Judul Dokumen</label>
                    <input
                      id="meta-title"
                      type="text"
                      value={options.metaTitle}
                      onChange={(e) => setOptions((o) => ({ ...o, metaTitle: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="meta-author" className="block text-xs font-bold text-[#F4F4F0]">Penulis / Pembuat</label>
                    <input
                      id="meta-author"
                      type="text"
                      value={options.metaAuthor}
                      onChange={(e) => setOptions((o) => ({ ...o, metaAuthor: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="meta-subject" className="block text-xs font-bold text-[#F4F4F0]">Subjek</label>
                    <input
                      id="meta-subject"
                      type="text"
                      value={options.metaSubject}
                      onChange={(e) => setOptions((o) => ({ ...o, metaSubject: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="meta-keywords" className="block text-xs font-bold text-[#F4F4F0]">Kata Kunci (pisah koma)</label>
                    <input
                      id="meta-keywords"
                      type="text"
                      value={options.metaKeywords}
                      onChange={(e) => setOptions((o) => ({ ...o, metaKeywords: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {toolId === 'edit-pdf' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#2A3142]">
              <div className="sm:col-span-2 space-y-2">
                <label htmlFor="edit-text" className="block text-xs font-bold text-[#F4F4F0]">Teks Cap / Anotasi</label>
                <input
                  id="edit-text"
                  type="text"
                  value={options.annotationText}
                  onChange={(e) => setOptions((o) => ({ ...o, annotationText: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="edit-page" className="block text-xs font-bold text-[#F4F4F0]">Halaman Ke-</label>
                <input
                  id="edit-page"
                  type="number"
                  min={1}
                  value={options.annotationPage}
                  onChange={(e) => setOptions((o) => ({ ...o, annotationPage: Math.max(1, Number(e.target.value)) }))}
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm font-mono-num text-[#F4F4F0]"
                />
              </div>
            </div>
          )}

          {toolId === 'sign-pdf' && (
            <div className="space-y-4 pt-2 border-t border-[#2A3142]">
              <SignaturePad
                onSignatureChange={(dataUrl) => setOptions((o) => ({ ...o, signatureDataUrl: dataUrl }))}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="sig-page" className="block text-xs font-bold text-[#F4F4F0]">Halaman Target</label>
                  <input
                    id="sig-page"
                    type="number"
                    min={1}
                    value={options.signaturePage}
                    onChange={(e) => setOptions((o) => ({ ...o, signaturePage: Math.max(1, Number(e.target.value)) }))}
                    className="w-full px-3 py-2 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm font-mono-num text-[#F4F4F0]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="sig-x" className="block text-xs font-bold text-[#F4F4F0]">Posisi Horizontal ({options.signatureX}%)</label>
                  <input
                    id="sig-x"
                    type="range"
                    min={5}
                    max={80}
                    value={options.signatureX}
                    onChange={(e) => setOptions((o) => ({ ...o, signatureX: Number(e.target.value) }))}
                    className="w-full accent-[#E5322D]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="sig-y" className="block text-xs font-bold text-[#F4F4F0]">Posisi Vertikal ({options.signatureY}%)</label>
                  <input
                    id="sig-y"
                    type="range"
                    min={10}
                    max={88}
                    value={options.signatureY}
                    onChange={(e) => setOptions((o) => ({ ...o, signatureY: Number(e.target.value) }))}
                    className="w-full accent-[#E5322D]"
                  />
                </div>
              </div>
            </div>
          )}

          {(toolId === 'protect-pdf' || toolId === 'unlock-pdf') && (
            <div className="space-y-2 pt-2 border-t border-[#2A3142]">
              <label htmlFor="pdf-password" className="block text-xs font-bold text-[#F4F4F0]">
                {toolId === 'protect-pdf' ? 'Buat Kata Sandi PDF' : 'Masukkan Kata Sandi PDF Saat Ini'}
              </label>
              <div className="relative max-w-sm">
                <input
                  id="pdf-password"
                  type={showPassword ? 'text' : 'password'}
                  value={options.password}
                  onChange={(e) => setOptions((o) => ({ ...o, password: e.target.value }))}
                  placeholder="Masukkan kata sandi..."
                  className="w-full pl-3.5 pr-10 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0] focus:outline-none focus:border-[#E5322D]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute inset-y-0 right-3 flex items-center text-[#9BA3B4] hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {toolId === 'redact-pdf' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-[#2A3142]">
              {[
                { key: 'page', label: 'Halaman', min: 1, max: 50 },
                { key: 'xPct', label: 'Posisi X %', min: 0, max: 85 },
                { key: 'yPct', label: 'Posisi Y %', min: 0, max: 85 },
                { key: 'wPct', label: 'Lebar %', min: 10, max: 90 },
                { key: 'hPct', label: 'Tinggi %', min: 4, max: 50 },
              ].map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="block text-xs font-bold text-[#F4F4F0]">{field.label}</label>
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    value={(options.redactBox as any)[field.key]}
                    onChange={(e) =>
                      setOptions((o) => ({
                        ...o,
                        redactBox: { ...o.redactBox, [field.key]: Number(e.target.value) },
                      }))
                    }
                    className="w-full px-3 py-2 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm font-mono-num text-[#F4F4F0]"
                  />
                </div>
              ))}
            </div>
          )}

          {toolId === 'html-to-pdf' && (
            <div className="space-y-2 pt-2 border-t border-[#2A3142]">
              <label htmlFor="html-editor" className="block text-xs font-bold text-[#F4F4F0]">
                Kode Sumber HTML
              </label>
              <textarea
                id="html-editor"
                rows={6}
                value={options.htmlInput}
                onChange={(e) => setOptions((o) => ({ ...o, htmlInput: e.target.value }))}
                className="w-full p-3.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-xs font-mono-num text-[#F4F4F0] focus:outline-none focus:border-[#E5322D]"
              />
            </div>
          )}

          {(toolId === 'ai-summarize' || toolId === 'ai-translate' || toolId === 'ai-chat') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#2A3142]">
              {toolId === 'ai-translate' ? (
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="ai-lang" className="block text-xs font-bold text-[#F4F4F0]">
                    Bahasa Tujuan Terjemahan
                  </label>
                  <select
                    id="ai-lang"
                    value={options.aiLanguage}
                    onChange={(e) => setOptions((o) => ({ ...o, aiLanguage: e.target.value }))}
                    className="w-full sm:max-w-xs px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0]"
                  >
                    <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                    <option value="English">Bahasa Inggris (English)</option>
                    <option value="Japanese">Bahasa Jepang (Japanese)</option>
                    <option value="Arabic">Bahasa Arab (Arabic)</option>
                    <option value="Spanish">Bahasa Spanyol (Spanish)</option>
                    <option value="French">Bahasa Prancis (French)</option>
                    <option value="German">Bahasa Jerman (German)</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="ai-prompt" className="block text-xs font-bold text-[#F4F4F0]">
                    {toolId === 'ai-chat'
                      ? 'Pertanyaan Anda tentang Dokumen (Wajib)'
                      : 'Fokus Tambahan / Pertanyaan Khusus (Opsional)'}
                  </label>
                  <input
                    id="ai-prompt"
                    type="text"
                    value={options.aiPrompt}
                    onChange={(e) => setOptions((o) => ({ ...o, aiPrompt: e.target.value }))}
                    placeholder={
                      toolId === 'ai-chat'
                        ? 'Contoh: Apa kesimpulan utama dan angka penting di dokumen ini?'
                        : 'Contoh: Ekstrak semua angka keuangan dan tenggat waktu...'
                    }
                    className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0] focus:outline-none focus:border-[#E5322D]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Tombol Eksekusi Utama */}
          {(files.length > 0 || toolId === 'html-to-pdf') && (
            <button
              type="button"
              onClick={processFiles}
              disabled={isProcessing}
              data-testid="process-action-btn"
              className="brutal-btn w-full py-4 min-h-[48px] bg-[#E5322D] hover:bg-[#cc2924] text-white font-extrabold text-base flex items-center justify-center gap-2.5 disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Memproses {toolMeta.name}...</span>
                </>
              ) : (
                <>
                  <span>Jalankan {toolMeta.name}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          )}
        </motion.div>
      )}
    </motion.div>
  );
};
