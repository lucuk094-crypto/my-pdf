import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Copy,
  Link2,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { PdfToolItem } from '../types';
import { ALL_TOOLS } from '../utils/toolCatalog';
import {
  buildInviteShareMessage,
  buildInviteUrl,
  buildTelegramShareUrl,
  buildToolShareUrl,
  buildWhatsAppShareUrl,
} from '../utils/shareLinks';
import { OfficialToolIcon } from './OfficialIcons';

interface ShareInviteModalProps {
  isOpen: boolean;
  initialToolId?: string | null;
  onClose: () => void;
  onCopiedToast?: (message: string) => void;
}

export const ShareInviteModal: React.FC<ShareInviteModalProps> = ({
  isOpen,
  initialToolId = null,
  onClose,
  onCopiedToast,
}) => {
  const [shareMode, setShareMode] = useState<'tool' | 'invite'>(initialToolId ? 'tool' : 'invite');
  const [selectedToolId, setSelectedToolId] = useState<string>(initialToolId || ALL_TOOLS[0].id);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedInviteMsg, setCopiedInviteMsg] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isOpen) {
      setShareMode(initialToolId ? 'tool' : 'invite');
      if (initialToolId) {
        setSelectedToolId(initialToolId);
      }
      setCopiedUrl(false);
      setCopiedInviteMsg(false);
    }
  }, [isOpen, initialToolId]);

  const activeTool: PdfToolItem | null = useMemo(() => {
    if (shareMode !== 'tool') return null;
    return ALL_TOOLS.find((t) => t.id === selectedToolId) || ALL_TOOLS[0];
  }, [shareMode, selectedToolId]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://mypdf.vercel.app';

  const shareUrl = useMemo(() => {
    if (shareMode === 'tool' && activeTool) {
      return buildToolShareUrl(origin, activeTool.id, 'van313');
    }
    return buildInviteUrl(origin, 'van313');
  }, [origin, shareMode, activeTool]);

  const inviteMessage = useMemo(
    () => buildInviteShareMessage(activeTool, shareUrl),
    [activeTool, shareUrl]
  );

  useEffect(() => {
    if (!isOpen || !qrCanvasRef.current) return;
    QRCode.toCanvas(
      qrCanvasRef.current,
      shareUrl,
      {
        width: 176,
        margin: 2,
        color: {
          dark: '#0B0D12',
          light: '#FFFFFF',
        },
      },
      () => {}
    );
  }, [isOpen, shareUrl]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback bila clipboard dibatasi
    }
    setCopiedUrl(true);
    onCopiedToast?.(
      activeTool
        ? `Link fitur ${activeTool.name} berhasil disalin`
        : 'Link undangan My PDF berhasil disalin'
    );
    setTimeout(() => setCopiedUrl(false), 2400);
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage);
    } catch {
      // Fallback
    }
    setCopiedInviteMsg(true);
    onCopiedToast?.('Pesan undangan lengkap berhasil disalin');
    setTimeout(() => setCopiedInviteMsg(false), 2400);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: activeTool ? `${activeTool.name} — My PDF` : 'My PDF — Van313 | Official',
          text: inviteMessage,
          url: shareUrl,
        });
        return;
      } catch {
        // Pengguna membatalkan dialog share bawaan
      }
    }
    await handleCopyUrl();
  };

  const whatsappUrl = buildWhatsAppShareUrl(inviteMessage);
  const telegramUrl = buildTelegramShareUrl(
    shareUrl,
    activeTool
      ? `Coba fitur ${activeTool.name} di My PDF (Gratis Tanpa Login)`
      : 'My PDF — 37 Alat PDF & AI Gratis Tanpa Login · Van313 | Official'
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Bagikan tautan fitur dan link undangan My PDF"
            className="brutal-surface max-w-lg w-full p-6 sm:p-7 relative space-y-5 max-h-[92vh] overflow-y-auto"
          >
            {/* Header Modal */}
            <div className="flex items-start justify-between gap-4 border-b border-[#2A3142] pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#E5322D] border-2 border-black shadow-[3px_3px_0px_#000] flex items-center justify-center text-white shrink-0">
                  {activeTool ? (
                    <OfficialToolIcon icon={activeTool.icon} className="w-5 h-5" />
                  ) : (
                    <UserPlus className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold text-[#F4F4F0] truncate">
                    {activeTool ? `Bagikan: ${activeTool.name}` : 'Bagikan Link Undangan My PDF'}
                  </h3>
                  <p className="text-xs text-[#9BA3B4]">
                    {activeTool
                      ? 'Teman yang membuka link ini langsung masuk ke alat ini.'
                      : 'Undang rekan menggunakan 37 alat PDF gratis tanpa login.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup jendela bagikan link"
                onClick={onClose}
                className="p-2 rounded-xl bg-[#0B0D12] border border-[#2A3142] text-[#9BA3B4] hover:text-white hover:border-[#E5322D] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Segmented Control Mode Link */}
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-2xl">
              <button
                type="button"
                onClick={() => setShareMode('tool')}
                className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                  shareMode === 'tool'
                    ? 'bg-[#E5322D] text-white shadow-[2px_2px_0px_#000]'
                    : 'text-[#9BA3B4] hover:text-white'
                }`}
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>Link Fitur Langsung</span>
              </button>
              <button
                type="button"
                onClick={() => setShareMode('invite')}
                className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                  shareMode === 'invite'
                    ? 'bg-[#E5322D] text-white shadow-[2px_2px_0px_#000]'
                    : 'text-[#9BA3B4] hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Link Undangan Utama</span>
              </button>
            </div>

            {/* Pilih Alat Jika Dalam Mode Link Fitur */}
            {shareMode === 'tool' && (
              <div className="space-y-1.5">
                <label htmlFor="share-tool-select" className="block text-xs font-bold text-[#9BA3B4]">
                  Pilih Fitur yang Ingin Dibagikan
                </label>
                <select
                  id="share-tool-select"
                  value={selectedToolId}
                  onChange={(e) => setSelectedToolId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] focus:border-[#E5322D] rounded-xl text-sm font-semibold text-[#F4F4F0] focus:outline-none"
                >
                  {ALL_TOOLS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Kotak Tautan & Tombol Salin */}
            <div className="space-y-2">
              <label htmlFor="share-direct-url" className="block text-xs font-bold text-[#9BA3B4]">
                {activeTool ? 'Tautan Langsung ke Fitur' : 'Tautan Undangan Resmi'}
              </label>
              <div className="flex gap-2">
                <input
                  id="share-direct-url"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onClick={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-xs font-mono-num text-[#F4F4F0] focus:outline-none focus:border-[#E5322D]"
                />
                <button
                  type="button"
                  data-testid="copy-share-link-btn"
                  onClick={handleCopyUrl}
                  className="brutal-btn px-4 py-2.5 min-h-[44px] bg-[#E5322D] hover:bg-[#cc2924] text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedUrl ? 'Tersalin!' : 'Salin Tautan'}</span>
                </button>
              </div>
            </div>

            {/* Pratinjau Pesan Undangan Siap Kirim */}
            <div className="p-3.5 rounded-xl bg-[#0B0D12] border border-[#2A3142] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#9BA3B4]">Teks Undangan Otomatis</span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                >
                  {copiedInviteMsg ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedInviteMsg ? 'Pesan Tersalin' : 'Salin Pesan'}</span>
                </button>
              </div>
              <p className="text-xs text-[#E2E4EA] leading-relaxed break-words">{inviteMessage}</p>
            </div>

            {/* Saluran Bagikan Cepat + Kode QR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#9BA3B4]">Kirim Instan Melalui</p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="brutal-btn w-full py-2.5 px-4 min-h-[44px] bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Bagikan ke WhatsApp</span>
                </a>
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="brutal-btn w-full py-2.5 px-4 min-h-[44px] bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Bagikan ke Telegram</span>
                </a>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="brutal-btn w-full py-2.5 px-4 min-h-[44px] bg-[#1D2230] hover:bg-[#262D40] text-[#F4F4F0] text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4 text-[#E5322D]" />
                  <span>Bagikan Lainnya</span>
                </button>
              </div>

              <div className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-[#0B0D12] border border-[#2A3142] space-y-2">
                <div className="p-2 bg-white rounded-xl border-2 border-black shadow-[3px_3px_0px_#000]">
                  <canvas ref={qrCanvasRef} aria-label="Kode QR tautan fitur atau undangan" />
                </div>
                <span className="text-[11px] font-semibold text-[#9BA3B4] text-center">
                  Pindai QR untuk buka di HP
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
