import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Sembunyikan jika sudah berjalan sebagai aplikasi terpasang (mode standalone)
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Pasang Aplikasi My PDF"
        className={`brutal-btn flex items-center gap-2 font-bold whitespace-nowrap shrink-0 transition-colors ${
          compact
            ? 'w-full justify-center py-3 min-h-[44px] bg-[#1D2434] hover:bg-[#262F44] text-[#F4F4F0] text-xs'
            : 'px-3.5 py-2 bg-[#171C27] hover:bg-[#1F2636] text-[#F4F4F0] text-xs'
        }`}
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 text-[#10B981]" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-[#10B981]" />
        )}
        <span>{isIOS ? 'Pasang di iOS' : 'Pasang Aplikasi'}</span>
      </button>

      <AnimatePresence>
        {showGuideModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowGuideModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Panduan pasang aplikasi My PDF"
              className="brutal-surface max-w-md w-full p-6 relative space-y-4"
            >
              <button
                type="button"
                aria-label="Tutup panduan instalasi"
                onClick={() => setShowGuideModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg bg-[#1D2434] hover:bg-[#2A3244] text-[#9BA3B4] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E5322D] border-2 border-black flex items-center justify-center text-white shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#F4F4F0]">Pasang sebagai Aplikasi Aktif</h3>
                  <p className="text-xs text-[#9BA3B4]">Gunakan My PDF langsung dari layar utama HP atau Laptop</p>
                </div>
              </div>

              {isIOS ? (
                <ol className="space-y-2 text-xs text-[#E2E4EA] list-decimal list-inside bg-[#090B10] p-4 rounded-xl border border-[#2A3244]">
                  <li>Ketuk ikon <strong>Bagikan (Share)</strong> di bilah bawah Safari.</li>
                  <li>Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</li>
                  <li>Ketuk <strong>Tambah</strong> untuk menjalankan My PDF layaknya aplikasi penuh.</li>
                </ol>
              ) : (
                <ol className="space-y-2 text-xs text-[#E2E4EA] list-decimal list-inside bg-[#090B10] p-4 rounded-xl border border-[#2A3244]">
                  <li>Di Chrome / Edge laptop, klik ikon <strong>Instal Aplikasi</strong> di sebelah kanan bilah alamat URL.</li>
                  <li>Di Android Chrome, ketuk menu <strong>titik tiga (⋮)</strong> lalu pilih <strong>Instal aplikasi / Tambahkan ke layar utama</strong>.</li>
                  <li>Semua fitur pengolahan PDF lokal tetap aktif walaupun tanpa koneksi internet.</li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="brutal-btn w-full py-2.5 bg-[#E5322D] hover:bg-[#cc2924] text-white text-xs font-extrabold"
              >
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 border-2 border-black px-3.5 py-2 text-xs font-extrabold text-black shadow-[3px_3px_0px_#000]">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode Offline — Fitur PDF lokal tetap aktif berjalan</span>
    </div>
  );
};
