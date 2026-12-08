import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from '@cantoo/pdf-lib';
import {
  parsePageRange,
  validateFilesForTool,
  createSamplePdf,
  mergePdfs,
  splitPdf,
  removePages,
  extractPages,
  organizePdf,
  rotatePdf,
  addPageNumbers,
  addHeaderFooter,
  addWatermark,
  cropPdf,
  resizePdfPages,
  flattenPdf,
  updatePdfMetadata,
  readPdfMetadata,
  editPdfWithAnnotations,
  redactPdf,
  protectPdf,
  unlockPdf,
  textToPdf,
  comparePdfTexts,
  convertPagesToMarkdown,
  convertPagesToPlainText,
} from './pdfEngine';
import { decodeSourceTokenMeta, SOURCE_PROJECT_CONFIG } from './toolCatalog';

test('parsePageRange parses ranges, single pages, and all/semua', () => {
  assert.deepEqual(parsePageRange('1-3, 5', 6), [0, 1, 2, 4]);
  assert.deepEqual(parsePageRange('all', 3), [0, 1, 2]);
  assert.deepEqual(parsePageRange('semua', 3), [0, 1, 2]);
  assert.deepEqual(parsePageRange('10-12', 4), []);
  assert.deepEqual(parsePageRange('2, 2, 1', 3), [0, 1]);
});

test('validateFilesForTool enforces source config file and MB limits in Indonesian', () => {
  const ok = validateFilesForTool([{ name: 'a.pdf', size: 1024 }], 'split');
  assert.equal(ok.valid, true);

  const tooMany = validateFilesForTool(
    [
      { name: 'a.pdf', size: 1024 },
      { name: 'b.pdf', size: 1024 },
    ],
    'split'
  );
  assert.equal(tooMany.valid, false);
  assert.match(tooMany.error || '', /Jumlah file melebihi batas/);
});

test('decodeSourceTokenMeta decodes the JWT token metadata cleanly', () => {
  const meta = decodeSourceTokenMeta(SOURCE_PROJECT_CONFIG.token);
  assert.equal(meta.alg, 'HS256');
  assert.match(meta.projectId, /^project_public_/);
});

test('mergePdfs and splitPdf produce expected page counts', async () => {
  const pdfA = await createSamplePdf('Dok A', 2);
  const pdfB = await createSamplePdf('Dok B', 3);

  const mergedBytes = await mergePdfs([pdfA, pdfB]);
  const mergedDoc = await PDFDocument.load(mergedBytes);
  assert.equal(mergedDoc.getPageCount(), 5);

  const splitAll = await splitPdf(mergedBytes, 'all');
  assert.equal(splitAll.length, 5);

  const splitRange = await splitPdf(mergedBytes, 'range', '2-4');
  assert.equal(splitRange.length, 1);
  const rangeDoc = await PDFDocument.load(splitRange[0].data);
  assert.equal(rangeDoc.getPageCount(), 3);
});

test('removePages, extractPages, and organizePdf reorder and filter pages', async () => {
  const src = await createSamplePdf('Uji Atur', 4);

  const removed = await removePages(src, '2, 4');
  const removedDoc = await PDFDocument.load(removed);
  assert.equal(removedDoc.getPageCount(), 2);

  const extracted = await extractPages(src, '1, 3-4');
  const extractedDoc = await PDFDocument.load(extracted);
  assert.equal(extractedDoc.getPageCount(), 3);

  const reordered = await organizePdf(src, [3, 0], { 3: 90 });
  const reorderedDoc = await PDFDocument.load(reordered);
  assert.equal(reorderedDoc.getPageCount(), 2);
  assert.equal(reorderedDoc.getPage(0).getRotation().angle, 90);
});

test('rotatePdf, addPageNumbers, addHeaderFooter, addWatermark, cropPdf, editPdf, redactPdf succeed', async () => {
  const src = await createSamplePdf('Uji Edit', 2);

  const rotated = await rotatePdf(src, 90, '1');
  const rotatedDoc = await PDFDocument.load(rotated);
  assert.equal(rotatedDoc.getPage(0).getRotation().angle, 90);
  assert.equal(rotatedDoc.getPage(1).getRotation().angle, 0);

  const numbered = await addPageNumbers(src, 'bottom-center', 1);
  assert.ok(numbered.byteLength > src.byteLength);

  const headerFooter = await addHeaderFooter(src, 'Laporan Resmi', 'Van313 | Official - Hal {page}');
  assert.ok(headerFooter.byteLength > src.byteLength);

  const watermarked = await addWatermark(src, 'RAHASIA', 0.3);
  assert.ok(watermarked.byteLength > src.byteLength);

  const cropped = await cropPdf(src, 30);
  const croppedDoc = await PDFDocument.load(cropped);
  const cropBox = croppedDoc.getPage(0).getCropBox();
  assert.equal(cropBox.x, 30);

  const edited = await editPdfWithAnnotations(src, 'Disetujui', 1, 20, 20);
  assert.ok(edited.byteLength > src.byteLength);

  const redacted = await redactPdf(src, { page: 1, xPct: 10, yPct: 20, wPct: 40, hPct: 10 });
  assert.ok(redacted.byteLength > src.byteLength);
});

test('resizePdfPages, flattenPdf, and updatePdfMetadata produce expected output', async () => {
  const src = await createSamplePdf('Uji Kertas & Metadata', 2);

  const f4Bytes = await resizePdfPages(src, 'f4');
  const f4Doc = await PDFDocument.load(f4Bytes);
  assert.equal(f4Doc.getPageCount(), 2);
  assert.equal(Math.round(f4Doc.getPage(0).getSize().height), 935);

  const flattenedBytes = await flattenPdf(src);
  const flatDoc = await PDFDocument.load(flattenedBytes);
  assert.equal(flatDoc.getPageCount(), 2);

  const metaUpdated = await updatePdfMetadata(src, {
    title: 'Dokumen Resmi',
    author: 'Van313 | Official',
    subject: 'Arsip PDF',
    keywords: 'pdf, resmi',
  });
  const readBack = await readPdfMetadata(metaUpdated);
  assert.equal(readBack.title, 'Dokumen Resmi');
  assert.equal(readBack.author, 'Van313 | Official');
  assert.equal(readBack.subject, 'Arsip PDF');

  const stripped = await updatePdfMetadata(metaUpdated, { stripAll: true });
  const afterStrip = await readPdfMetadata(stripped);
  assert.equal(afterStrip.title, '');
  assert.equal(afterStrip.author, '');
});

test('protectPdf encrypts PDF and unlockPdf decrypts it with the password', async () => {
  const src = await createSamplePdf('Dokumen Rahasia', 2);
  const encrypted = await protectPdf(src, 'rahasia-123');
  assert.ok(encrypted.byteLength > 0);

  const decrypted = await unlockPdf(encrypted, 'rahasia-123');
  const decryptedDoc = await PDFDocument.load(decrypted);
  assert.equal(decryptedDoc.getPageCount(), 2);
});

test('textToPdf, comparePdfTexts, convertPagesToMarkdown, and convertPagesToPlainText work accurately', async () => {
  const pdfBytes = await textToPdf('Judul Laporan', 'Paragraf satu.\n\nParagraf dua.', 'Subjudul');
  const doc = await PDFDocument.load(pdfBytes);
  assert.equal(doc.getPageCount(), 1);

  const diff = comparePdfTexts(['Baris 1\nBaris 2'], ['Baris 1\nBaris 3']);
  assert.equal(diff[0].identical, false);
  assert.deepEqual(diff[0].added, ['Baris 3']);
  assert.deepEqual(diff[0].removed, ['Baris 2']);

  const md = convertPagesToMarkdown('demo.pdf', ['Halo dunia']);
  assert.match(md, /# demo/);
  assert.match(md, /## Halaman 1/);
  assert.match(md, /Halo dunia/);

  const txt = convertPagesToPlainText('demo.pdf', ['Halo teks']);
  assert.match(txt, /=== Halaman 1 ===/);
  assert.match(txt, /Halo teks/);
});

import {
  buildInviteShareMessage,
  buildInviteUrl,
  buildToolShareUrl,
  parseShareParams,
} from './shareLinks';
import { ALL_TOOLS } from './toolCatalog';

test('shareLinks builds and parses per-tool and invite URLs cleanly', () => {
  const toolUrl = buildToolShareUrl('https://mypdf.vercel.app/', 'merge', 'van313');
  assert.equal(toolUrl, 'https://mypdf.vercel.app/?tool=merge&invite=van313');

  const inviteUrl = buildInviteUrl('https://mypdf.vercel.app', 'van313');
  assert.equal(inviteUrl, 'https://mypdf.vercel.app/?invite=van313');

  const parsed = parseShareParams('?tool=metadata-pdf&cat=edit&invite=van313');
  assert.equal(parsed.toolId, 'metadata-pdf');
  assert.equal(parsed.category, 'edit');
  assert.equal(parsed.inviteFrom, 'van313');

  const invalid = parseShareParams('?tool=nonexistent-tool&cat=unknown');
  assert.equal(invalid.toolId, null);
  assert.equal(invalid.category, null);

  const mergeTool = ALL_TOOLS.find((t) => t.id === 'merge') || null;
  const msg = buildInviteShareMessage(mergeTool, toolUrl);
  assert.match(msg, /Gabungkan PDF/);
  assert.match(msg, /Van313 \| Official/);
});
