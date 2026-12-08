import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  ArrowRight,
  Check,
  GitCompare,
} from 'lucide-react';
import { ProcessedFileResult } from '../types';
import { ALL_TOOLS, CHAINED_TOOL_IDS } from '../utils/toolCatalog';
import { renderPdfThumbnails } from '../utils/clientConverters';
import { OfficialToolIcon, IsoTrustBadgeSvg, SslTrustBadgeSvg, PdfAssocBadgeSvg } from './OfficialIcons';

interface ResultDownloadViewProps {
  result: ProcessedFileResult;
  onBackToTool: () => void;
  onContinueToTool: (nextToolId: string, carriedFile: File) => void;
  onDeleteTask: (taskId: string) => void;
}

export const ResultDownloadView: React.FC<ResultDownloadViewProps> = ({
  result,
  onBackToTool,
  onContinueToTool,
  onDeleteTask,
}) => {
  const [showQrModal, setShowQrModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewPages, setPreviewPages] = useState<{ pageNumber: number; dataUrl: string }[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(0, Math.floor((result.expiresAt - Date.now()) / 1000))
  );
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  const toolMeta = ALL_TOOLS.find((t) => t.id === result.toolId);
  const shareUrl = `${window.location.origin}/?task=${encodeURIComponent(result.taskId)}&token=${encodeURIComponent(
    result.sessionToken.slice(0, 24)
  )}`;

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingSeconds(Math.max(0, Math.floor((result.expiresAt - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [result.expiresAt]);

  useEffect(() => {
    if (showQrModal && qrCanvasRef.current) {
      QRCode.toCanvas(
        qrCanvasRef.current,
        shareUrl,
        {
          width: 220,
          margin: 2,
          color: {
            dark: '#0B0D12',
            light: '#FFFFFF',
          },
        },
        () => {}
      );
    }
  }, [showQrModal, shareUrl]);

  const openPdfPreview = async () => {
    setShowPreviewModal(true);
    if (previewPages.length > 0 || result.mimeType !== 'application/pdf') return;
    setLoadingPreview(true);
    try {
      const f = new File([result.fileBytes as BlobPart], result.fileName, { type: 'application/pdf' });
      const thumbs = await renderPdfThumbnails(f, 12, 0.9);
      setPreviewPages(thumbs);
    } catch {
      setPreviewPages([]);
    } finally {
      setLoadingPreview(false);
    }
  };

  const hours = String(Math.floor(remainingSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(remainingSeconds % 60).padStart(2, '0');

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(true);
    }
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(result.summaryText || '');
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      setCopiedText(true);
    }
  };

  const handleContinue = (nextToolId: string) => {
    const carriedFile = new File([result.fileBytes as BlobPart], result.fileName, {
      type: result.mimeType,
    });
    onContinueToTool(nextToolId, carriedFile);
  };

  const chainedOptions = CHAINED_TOOL_IDS.filter((id) => id !== result.toolId)
    .map((id) => ALL_TOOLS.find((t) => t.id === id))
    .filter(Boolean);

  const canChainPdf = result.mimeType === 'application/pdf';
  const extLabel = result.fileName.split('.').pop()?.toUpperCase() || 'FILE';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Kartu Unduhan Utama */}
      <div className="brutal-surface p-6 sm:p-10 text-center">
        <div className="w-16 h-16 bg-[#10B981] border-2 border-black rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-[4px_4px_0px_#000]">
          <CheckCircle2 className="w-9 h-9 text-black stroke-[2.5]" />
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-[#F4F4F0] tracking-tight mb-3 text-balance">
          {toolMeta?.successHeadline || 'File berhasil diproses'}
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#9BA3B4] font-mono-num mb-8">
          <span className="text-[#F4F4F0] font-semibold">{result.fileName}</span>
          <span aria-hidden="true">·</span>
          <span>{result.fileSizeLabel}</span>
          {result.pageCount ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{result.pageCount} halaman</span>
            </>
          ) : null}
          {result.savedPercent !== undefined && result.savedPercent > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#10B981] font-bold">
                {result.savedPercent}% lebih kecil ({result.originalSizeLabel} → {result.fileSizeLabel})
              </span>
            </>
          ) : null}
        </div>

        {/* Peringatan / Catatan Proses */}
        {result.warnings && result.warnings.length > 0 && (
          <div className="max-w-xl mx-auto mb-6 p-3.5 rounded-xl bg-[#1D2230] border border-amber-500/40 text-amber-300 text-xs text-left">
            {result.warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        )}

        {/* Pratinjau Hasil Teks / AI / Markdown */}
        {result.summaryText && (
          <div className="my-6 p-5 sm:p-6 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-left max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-3 gap-2">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Hasil Ekstraksi &amp; Pemrosesan</span>
              </div>
              <button
                type="button"
                onClick={handleCopySummary}
                className="text-xs font-semibold text-[#9BA3B4] hover:text-white flex items-center gap-1 shrink-0"
              >
                {copiedText ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedText ? 'Tersalin' : 'Salin teks'}</span>
              </button>
            </div>
            <div className="text-sm text-[#E2E4EA] whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto pr-2">
              {result.summaryText}
            </div>
          </div>
        )}

        {/* Laporan Perbandingan PDF */}
        {result.compareReport && (
          <div className="my-6 p-5 sm:p-6 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-left max-w-3xl mx-auto space-y-4">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <GitCompare className="w-4 h-4" />
              <span>Laporan Perbandingan Halaman demi Halaman</span>
            </div>
            <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
              {result.compareReport.map((pageDiff) => (
                <div key={pageDiff.page} className="p-3.5 rounded-xl bg-[#141821] border border-[#2A3142]">
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span>Halaman {pageDiff.page}</span>
                    <span className={pageDiff.identical ? 'text-[#10B981]' : 'text-amber-400'}>
                      {pageDiff.identical
                        ? 'Identik (Sama Persis)'
                        : `${pageDiff.added.length} ditambahkan · ${pageDiff.removed.length} dihapus`}
                    </span>
                  </div>
                  {!pageDiff.identical && (
                    <div className="space-y-1 text-xs font-mono-num">
                      {pageDiff.removed.map((line, i) => (
                        <div key={`r-${i}`} className="text-red-400 bg-red-950/30 px-2 py-1 rounded">
                          - {line}
                        </div>
                      ))}
                      {pageDiff.added.map((line, i) => (
                        <div key={`a-${i}`} className="text-emerald-400 bg-emerald-950/30 px-2 py-1 rounded">
                          + {line}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Kluster Tombol Aksi Unduhan */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onBackToTool}
            title="Kembali ke pengaturan alat"
            aria-label="Kembali ke alat"
            className="brutal-btn px-4 py-3.5 min-h-[44px] bg-[#1D2230] hover:bg-[#262D40] text-[#F4F4F0] flex items-center gap-2 text-sm font-bold whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <a
            href={result.downloadUrl}
            download={result.fileName}
            data-testid="download-output-btn"
            className="brutal-btn px-7 sm:px-8 py-3.5 min-h-[44px] bg-[#E5322D] hover:bg-[#cc2924] text-white font-extrabold text-base flex items-center gap-3 whitespace-nowrap"
          >
            <Download className="w-5 h-5" />
            <span>Unduh {extLabel}</span>
          </a>

          {canChainPdf && result.toolId !== 'protect-pdf' && (
            <button
              type="button"
              onClick={openPdfPreview}
              aria-label="Pratinjau isi PDF"
              className="brutal-btn px-4 py-3.5 min-h-[44px] bg-[#1D2230] hover:bg-[#262D40] text-[#F4F4F0] flex items-center gap-2 text-sm font-bold whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-[#10B981]" />
              <span>Pratinjau</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            title="Bagikan tautan unduhan atau pindai kode QR"
            aria-label="Bagikan tautan unduhan atau pindai QR"
            className="brutal-btn px-4 py-3.5 min-h-[44px] bg-[#1D2230] hover:bg-[#262D40] text-[#F4F4F0] flex items-center gap-2 text-sm font-bold whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-amber-400" />
            <span>Bagikan &amp; QR</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            title="Waktu tersedia file dan hapus sekarang"
            aria-label="Waktu tersedia file dan hapus"
            className="brutal-btn px-4 py-3.5 min-h-[44px] bg-[#1D2230] hover:bg-[#262D40] text-[#F4F4F0] flex items-center gap-2 text-sm font-bold whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
            <span className="font-mono-num">{hours}:{minutes}:{seconds}</span>
          </button>
        </div>
      </div>

      {/* Bagian Alat Lanjutan ("Lanjutkan ke...") */}
      {canChainPdf && (
        <div className="brutal-surface p-6 sm:p-8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#F4F4F0]">Lanjutkan ke Alat Lain...</h3>
              <p className="text-xs text-[#9BA3B4]">
                Kirim hasil PDF ini langsung ke alat berikutnya tanpa perlu mengunggah ulang.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {chainedOptions.map((tool) => (
              <button
                key={tool!.id}
                type="button"
                onClick={() => handleContinue(tool!.id)}
                className="flex items-center justify-between p-3.5 min-h-[48px] bg-[#0B0D12] hover:bg-[#1D2230] border-2 border-[#2A3142] hover:border-[#E5322D] rounded-xl transition-all text-left group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#141821] border border-[#2A3142] flex items-center justify-center shrink-0 text-[#E5322D]">
                    <OfficialToolIcon icon={tool!.icon} className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-sm text-[#F4F4F0] truncate">{tool!.name}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#9BA3B4] group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Blok Keamanan & Token Sesi */}
      <div className="brutal-surface p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2 text-[#10B981] text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>Aman · Privasi Terjaga · 100% Gratis Tanpa Login</span>
          </div>
          <h3 className="text-lg font-extrabold text-[#F4F4F0]">Sesi Tugas &amp; Penghapusan Otomatis Aktif</h3>
          <p className="text-xs text-[#9BA3B4] leading-relaxed">
            ID Tugas <span className="font-mono-num text-[#F4F4F0]">{result.taskId.slice(0, 14)}…</span> terikat
            pada token sesi bertanda tangan digital dan otomatis kedaluwarsa dalam{' '}
            <span className="font-mono-num text-[#F4F4F0]">
              {hours}:{minutes}:{seconds}
            </span>
            . Seluruh pemrosesan PDF berjalan langsung di memori perangkat Anda.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex flex-col items-center gap-1">
            <IsoTrustBadgeSvg className="w-9 h-9" />
            <span className="text-[11px] font-semibold text-[#9BA3B4]">ISO 27001</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <SslTrustBadgeSvg className="w-9 h-9" />
            <span className="text-[11px] font-semibold text-[#9BA3B4]">TLS 1.3</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <PdfAssocBadgeSvg className="w-9 h-9" />
            <span className="text-[11px] font-semibold text-[#9BA3B4]">PDF/A</span>
          </div>
        </div>
      </div>

      {/* Modal Pratinjau PDF Langsung */}
      <AnimatePresence>
        {showPreviewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label="Pratinjau dokumen PDF"
              className="brutal-surface max-w-3xl w-full max-h-[85vh] p-6 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-[#2A3142] pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#F4F4F0]">Pratinjau Dokumen PDF</h3>
                  <p className="text-xs text-[#9BA3B4] font-mono-num">{result.fileName}</p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup pratinjau PDF"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-2 rounded-lg bg-[#1D2230] hover:bg-[#2A3142] text-[#9BA3B4] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-4 pr-1 flex-1">
                {loadingPreview ? (
                  <p className="text-center text-sm text-[#9BA3B4] py-10">Merender halaman PDF...</p>
                ) : previewPages.length === 0 ? (
                  <p className="text-center text-sm text-[#9BA3B4] py-10">
                    Pratinjau halaman tidak tersedia, silakan langsung klik Unduh PDF.
                  </p>
                ) : (
                  previewPages.map((pg) => (
                    <div key={pg.pageNumber} className="bg-[#0B0D12] border border-[#2A3142] rounded-xl p-3 text-center">
                      <img
                        src={pg.dataUrl}
                        alt={`Pratinjau halaman ${pg.pageNumber}`}
                        className="mx-auto max-w-full rounded bg-white"
                      />
                      <span className="inline-block mt-2 text-xs font-mono-num text-[#9BA3B4]">
                        Halaman {pg.pageNumber}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Bagikan & Kode QR */}
      <AnimatePresence>
        {showQrModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label="Bagikan tautan unduhan dan kode QR"
              className="brutal-surface max-w-md w-full p-6 relative space-y-5"
            >
              <button
                type="button"
                aria-label="Tutup dialog bagikan"
                onClick={() => setShowQrModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#1D2230] hover:bg-[#2A3142] text-[#9BA3B4] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="text-lg font-extrabold text-[#F4F4F0]">Salin &amp; Bagikan Tautan Tugas</h3>
                <p className="text-xs text-[#9BA3B4] mt-1">
                  Salin referensi sesi tugas bertanda tangan atau pindai kode QR di bawah ini.
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Tautan sesi tugas"
                  onClick={(e) => e.currentTarget.select()}
                  className="flex-1 px-3 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-xs font-mono-num text-[#F4F4F0]"
                />
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="brutal-btn px-4 py-2.5 bg-[#E5322D] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>

              <div className="pt-2 border-t border-[#2A3142] text-center space-y-3">
                <p className="text-xs font-bold text-[#F4F4F0]">Pindai langsung lewat HP Anda</p>
                <div className="inline-block p-3 bg-white rounded-xl border-2 border-black shadow-[3px_3px_0px_#000]">
                  <canvas ref={qrCanvasRef} aria-label="Kode QR Tugas" />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Hitung Mundur & Hapus Sekarang */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              role="dialog"
              aria-modal="true"
              aria-label="Waktu ketersediaan file"
              className="brutal-surface max-w-md w-full p-6 relative space-y-6 text-center"
            >
              <button
                type="button"
                aria-label="Tutup dialog hitung mundur"
                onClick={() => setShowDeleteModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#1D2230] hover:bg-[#2A3142] text-[#9BA3B4] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1">
                <div className="w-11 h-11 rounded-xl bg-[#1D2230] border border-[#2A3142] flex items-center justify-center mx-auto mb-3 text-amber-400">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-extrabold text-[#F4F4F0]">Waktu Tersedia File</h3>
                <p className="text-xs text-[#9BA3B4]">Seluruh file hasil proses otomatis dibersihkan dalam:</p>
              </div>

              <div className="grid grid-cols-3 gap-3 font-mono-num">
                <div className="p-3 rounded-xl bg-[#0B0D12] border-2 border-[#2A3142]">
                  <div className="text-2xl font-extrabold text-[#F4F4F0]">{hours}</div>
                  <div className="text-[11px] text-[#9BA3B4]">Jam</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0B0D12] border-2 border-[#2A3142]">
                  <div className="text-2xl font-extrabold text-[#F4F4F0]">{minutes}</div>
                  <div className="text-[11px] text-[#9BA3B4]">Menit</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0B0D12] border-2 border-[#2A3142]">
                  <div className="text-2xl font-extrabold text-[#E5322D]">{seconds}</div>
                  <div className="text-[11px] text-[#9BA3B4]">Detik</div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#1D2230] hover:bg-[#262D40] text-sm font-bold text-[#F4F4F0] border border-[#2A3142]"
                >
                  Simpan File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    onDeleteTask(result.taskId);
                  }}
                  className="brutal-btn flex-1 py-2.5 bg-[#E5322D] hover:bg-[#cc2924] text-sm font-bold text-white"
                >
                  Hapus Sekarang
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
