import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileUp,
  Link2,
  Search,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
  Wand2,
  X,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToolWorkspace } from './components/ToolWorkspace';
import { OfficialToolIcon } from './components/OfficialIcons';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ShareInviteModal } from './components/ShareInviteModal';
import { TaskHistoryEntry, ToolCategory } from './types';
import { ALL_TOOLS, decodeSourceTokenMeta } from './utils/toolCatalog';
import { parseShareParams } from './utils/shareLinks';

const CATEGORY_TABS: { id: ToolCategory; label: string }[] = [
  { id: 'all', label: 'Semua Alat' },
  { id: 'organize', label: 'Atur Halaman' },
  { id: 'optimize', label: 'Optimasi' },
  { id: 'convert', label: 'Konversi' },
  { id: 'edit', label: 'Edit & Tanda Tangan' },
  { id: 'security', label: 'Keamanan' },
  { id: 'ai', label: 'Kecerdasan AI' },
];

const CATEGORY_LABELS: Record<Exclude<ToolCategory, 'all'>, string> = {
  organize: 'Atur Halaman',
  optimize: 'Optimasi',
  convert: 'Konversi',
  edit: 'Edit & TTD',
  security: 'Keamanan',
  ai: 'Bertenaga AI',
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Unggah atau Muat Contoh',
    desc: 'Pilih file PDF/Office langsung dari HP atau laptop Anda tanpa daftar akun.',
    Icon: FileUp,
  },
  {
    num: '02',
    title: 'Proses Instan Lokal & AI',
    desc: 'Alat PDF berjalan di memori perangkat Anda; ringkasan & OCR ditenagai Gemini AI.',
    Icon: Wand2,
  },
  {
    num: '03',
    title: 'Unduh & Bagikan Tautan',
    desc: 'Simpan hasil instan atau bagikan link langsung fitur & kode QR ke rekan.',
    Icon: Link2,
  },
];

export default function App() {
  const initialParams = useMemo(
    () => (typeof window !== 'undefined' ? parseShareParams(window.location.search) : { toolId: null, category: null, inviteFrom: null, taskId: null }),
    []
  );

  const [activeCategory, setActiveCategory] = useState<ToolCategory>(initialParams.category || 'all');
  const [activeToolId, setActiveToolId] = useState<string | null>(initialParams.toolId);
  const [carriedFile, setCarriedFile] = useState<File | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [taskHistory, setTaskHistory] = useState<TaskHistoryEntry[]>([]);
  const [tasksDrawerOpen, setTasksDrawerOpen] = useState(false);

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareTargetToolId, setShareTargetToolId] = useState<string | null>(null);
  const [inviteBannerVisible, setInviteBannerVisible] = useState(Boolean(initialParams.inviteFrom));
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const tokenMeta = decodeSourceTokenMeta();

  // Sinkronisasi navigasi Back/Forward browser dengan tautan fitur
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseShareParams(window.location.search);
      setActiveToolId(parsed.toolId);
      if (parsed.category) {
        setActiveCategory(parsed.category);
      }
      setCarriedFile(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Pintasan keyboard "/" untuk langsung mencari alat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !activeToolId &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeToolId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<ToolCategory, number> = {
      all: ALL_TOOLS.length,
      organize: 0,
      optimize: 0,
      convert: 0,
      edit: 0,
      security: 0,
      ai: 0,
    };
    for (const tool of ALL_TOOLS) {
      counts[tool.category] += 1;
    }
    return counts;
  }, []);

  const filteredTools = useMemo(
    () =>
      ALL_TOOLS.filter((tool) => {
        const matchesCategory = activeCategory === 'all' || tool.category === activeCategory;
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch =
          !q ||
          tool.name.toLowerCase().includes(q) ||
          tool.description.toLowerCase().includes(q) ||
          tool.category.toLowerCase().includes(q);
        return matchesCategory && matchesSearch;
      }),
    [activeCategory, searchQuery]
  );

  const syncBrowserUrl = (toolId: string | null) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (toolId) {
      url.searchParams.set('tool', toolId);
    } else {
      url.searchParams.delete('tool');
    }
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
  };

  const handleSelectTool = (toolId: string, nextFile?: File) => {
    setCarriedFile(nextFile || null);
    setActiveToolId(toolId);
    syncBrowserUrl(toolId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setActiveToolId(null);
    setCarriedFile(null);
    syncBrowserUrl(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenShareModal = (toolId: string | null) => {
    setShareTargetToolId(toolId);
    setShareModalOpen(true);
  };

  const handleTaskCreated = (entry: TaskHistoryEntry) => {
    setTaskHistory((prev) => [entry, ...prev]);
  };

  const handleTaskDeleted = (taskId: string) => {
    setTaskHistory((prev) => prev.filter((t) => t.taskId !== taskId));
  };

  const invitedTool = initialParams.toolId
    ? ALL_TOOLS.find((t) => t.id === initialParams.toolId)
    : null;

  return (
    <div className="min-h-screen bg-[#090B10] text-[#F4F4F0] flex flex-col selection:bg-[#E5322D] selection:text-white">
      <Navbar
        onSelectTool={(id) => handleSelectTool(id)}
        activeToolId={activeToolId}
        onGoHome={handleGoHome}
        taskCount={taskHistory.length}
        onOpenTasksDrawer={() => setTasksDrawerOpen(true)}
        onOpenInviteShare={() => handleOpenShareModal(activeToolId)}
      />

      {/* Banner Sambutan Link Undangan */}
      <AnimatePresence>
        {inviteBannerVisible && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#171C27] border-b border-[#2A3244] px-4 py-2.5"
          >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#E2E4EA] min-w-0">
                <UserPlus className="w-4 h-4 text-[#10B981] shrink-0" />
                <span className="truncate">
                  Selamat datang melalui tautan undangan{' '}
                  <strong className="text-white">Van313 | Official</strong>
                  {invitedTool ? ` — Fitur siap digunakan: ${invitedTool.name}` : ' — 37 alat PDF 100% gratis tanpa login'}
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup banner undangan"
                onClick={() => setInviteBannerVisible(false)}
                className="p-1 rounded-md text-[#9BA3B4] hover:text-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-grow">
        <AnimatePresence mode="wait">
          {activeToolId ? (
            <motion.div
              key={`workspace-${activeToolId}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <ToolWorkspace
                toolId={activeToolId}
                initialFile={carriedFile}
                onBack={handleGoHome}
                onSelectTool={handleSelectTool}
                onTaskCreated={handleTaskCreated}
                onTaskDeleted={handleTaskDeleted}
                onShareTool={(id) => handleOpenShareModal(id)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="home-gallery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-14 sm:space-y-16 pb-16"
            >
              {/* Hero Smooth Brutalism */}
              <section className="bg-architect-grid border-b-2 border-[#2A3244] pt-12 sm:pt-14 pb-12 sm:pb-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="max-w-3xl mx-auto text-center space-y-6"
                  >
                    <p className="text-xs font-semibold text-[#9BA3B4] tracking-wide flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                      <span className="font-mono-num">{ALL_TOOLS.length} Alat PDF Lengkap</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#10B981]">100% Gratis Tanpa Login</span>
                      <span aria-hidden="true">·</span>
                      <span>Bebas Fitur Berbayar</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#F4F4F0] font-bold">Van313 | Official</span>
                    </p>

                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-balance text-[#F4F4F0]">
                      Studio lengkap untuk{' '}
                      <span className="text-[#E5322D]">mengolah PDF &amp; AI dalam hitungan detik</span>
                    </h1>

                    <p className="text-sm sm:text-lg text-[#9BA3B4] max-w-2xl mx-auto leading-relaxed">
                      Gabung, pisah, kompres, konversi Word/Excel/PPT, tanda tangan digital, edit metadata,
                      hingga tanya jawab dokumen AI secara instan di HP maupun laptop.
                    </p>

                    {/* Kolom Pencarian + Tombol Aksi Cepat Hero */}
                    <div className="max-w-2xl mx-auto pt-2 space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                          <Search className="w-5 h-5 text-[#9BA3B4] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            ref={searchInputRef}
                            type="text"
                            aria-label="Cari alat PDF"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari alat PDF... (tekan /)"
                            className="w-full pl-12 pr-10 py-3.5 bg-[#12161F] border-2 border-[#2A3244] focus:border-[#E5322D] rounded-2xl text-sm font-medium text-[#F4F4F0] placeholder:text-[#6E778C] shadow-[4px_4px_0px_#000] focus:outline-none transition-colors"
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              aria-label="Hapus pencarian"
                              onClick={() => setSearchQuery('')}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#9BA3B4] hover:text-white"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenShareModal(null)}
                          data-testid="hero-invite-share-btn"
                          className="brutal-btn px-5 py-3.5 min-h-[48px] bg-[#E5322D] hover:bg-[#cc2924] text-white text-sm font-extrabold flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Bagikan Link Undangan</span>
                        </button>
                      </div>

                      <div className="flex justify-center md:hidden">
                        <PWAInstallButton />
                      </div>
                    </div>
                  </motion.div>

                  {/* Pita Alur Kerja 3 Langkah */}
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.34, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-1 md:grid-cols-3 gap-4"
                  >
                    {WORKFLOW_STEPS.map((step) => (
                      <div
                        key={step.num}
                        className="brutal-surface p-5 flex items-start gap-4"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#090B10] border border-[#2A3244] flex items-center justify-center text-[#E5322D] shrink-0">
                          <step.Icon className="w-5 h-5" />
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="text-xs font-extrabold text-[#F4F4F0]">
                            <span className="font-mono-num text-[#E5322D] mr-1.5">{step.num}.</span>
                            {step.title}
                          </div>
                          <p className="text-xs text-[#9BA3B4] leading-relaxed">{step.desc}</p>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                </div>
              </section>

              {/* Tab Filter Kategori Geser Halus & Grid Alat */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {CATEGORY_TABS.map((cat) => {
                    const isSelected = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`relative px-4 py-2 min-h-[42px] text-xs font-bold rounded-xl border-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
                          isSelected
                            ? 'border-black text-white'
                            : 'bg-[#12161F] border-[#2A3244] text-[#9BA3B4] hover:text-white hover:border-[#3D4760]'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="categoryActiveBg"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 bg-[#E5322D] rounded-[10px] shadow-[3px_3px_0px_#000] -z-0"
                          />
                        )}
                        <span className="relative z-10">{cat.label}</span>
                        <span
                          className={`relative z-10 font-mono-num text-[11px] ${
                            isSelected ? 'text-white/90' : 'text-[#6E778C]'
                          }`}
                        >
                          {categoryCounts[cat.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {filteredTools.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="brutal-surface p-10 text-center space-y-3"
                  >
                    <p className="text-base font-bold text-[#F4F4F0]">
                      Tidak ada alat yang cocok dengan &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                      }}
                      className="brutal-btn px-5 py-2.5 bg-[#E5322D] text-white text-xs font-bold"
                    >
                      Tampilkan Semua Alat
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`${activeCategory}-${searchQuery ? 'search' : 'browse'}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
                  >
                    {filteredTools.map((tool, idx) => (
                      <motion.article
                        key={tool.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.2,
                          delay: Math.min(idx * 0.012, 0.2),
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="brutal-surface brutal-card-interactive p-5 flex flex-col justify-between group"
                      >
                        {/* Zona Primer Kartu: Klik untuk Buka Alat */}
                        <button
                          type="button"
                          onClick={() => handleSelectTool(tool.id)}
                          className="text-left w-full flex-1 space-y-3 focus-visible:outline-2 focus-visible:outline-[#E5322D] rounded-lg"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <motion.div
                              whileHover={{ rotate: -6, scale: 1.08 }}
                              transition={{ duration: 0.16 }}
                              className="w-11 h-11 rounded-xl bg-[#090B10] border border-[#2A3244] group-hover:border-[#E5322D] flex items-center justify-center text-[#E5322D] transition-colors shrink-0"
                            >
                              <OfficialToolIcon icon={tool.icon} className="w-5 h-5" />
                            </motion.div>
                            <span className="text-[11px] font-semibold text-[#9BA3B4] truncate">
                              {tool.aiPowered ? 'Bertenaga AI' : CATEGORY_LABELS[tool.category]}
                            </span>
                          </div>

                          <h2 className="text-base font-extrabold text-[#F4F4F0] group-hover:text-[#E5322D] transition-colors">
                            {tool.name}
                          </h2>

                          <p className="text-xs text-[#9BA3B4] leading-relaxed">
                            {tool.description}
                          </p>
                        </button>

                        {/* Bar Aksi Kartu: Buka Alat + Bagikan Link Fitur Langsung */}
                        <div className="mt-5 pt-3 border-t border-[#232938] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectTool(tool.id)}
                            className="flex items-center gap-1.5 text-xs font-bold text-[#E2E4EA] group-hover:text-white py-1.5"
                          >
                            <span>Buka Alat</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#E5322D] group-hover:translate-x-1 transition-transform" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Bagikan link ${tool.name}`}
                            title={`Bagikan link langsung ke ${tool.name}`}
                            onClick={() => handleOpenShareModal(tool.id)}
                            className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#090B10] hover:bg-[#1D2434] border border-[#2A3244] hover:border-amber-400/70 text-[11px] font-bold text-[#9BA3B4] hover:text-amber-300 flex items-center gap-1.5 transition-colors shrink-0"
                          >
                            <Share2 className="w-3.5 h-3.5 text-amber-400" />
                            <span>Bagikan</span>
                          </button>
                        </div>
                      </motion.article>
                    ))}
                  </motion.div>
                )}
              </section>

              {/* Etalase Kecerdasan AI PDF */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="brutal-surface p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="space-y-4 max-w-2xl">
                    <div className="flex items-center gap-2 text-amber-400 text-xs font-extrabold">
                      <Sparkles className="w-4 h-4" />
                      <span>Kecerdasan Dokumen AI</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F4F4F0] tracking-tight text-balance">
                      Ringkas, terjemahkan, tanya jawab, dan pindai OCR dokumen PDF
                    </h2>
                    <p className="text-sm text-[#9BA3B4] leading-relaxed">
                      Ekstrak teks lengkap dari dokumen Anda dan proses langsung dengan AI Gemini untuk
                      ringkasan terstruktur, terjemahan multi-bahasa, tanya jawab isi dokumen, serta
                      pengenalan teks dari PDF hasil pindaian.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelectTool('ai-summarize')}
                      className="brutal-btn px-5 py-3 min-h-[44px] bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm flex items-center gap-2 whitespace-nowrap"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Buka Ringkas PDF AI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTool('ai-chat')}
                      className="brutal-btn px-5 py-3 min-h-[44px] bg-[#1D2434] hover:bg-[#262F44] text-[#F4F4F0] font-bold text-sm whitespace-nowrap"
                    >
                      Tanya Jawab PDF
                    </button>
                  </div>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer
        onSelectTool={(id) => handleSelectTool(id)}
        onSelectCategory={(cat) => {
          setActiveToolId(null);
          syncBrowserUrl(null);
          setActiveCategory(cat);
        }}
      />

      <OfflineIndicator />

      {/* Modal Bagikan Link Fitur & Undangan */}
      <ShareInviteModal
        isOpen={shareModalOpen}
        initialToolId={shareTargetToolId}
        onClose={() => setShareModalOpen(false)}
        onCopiedToast={showToast}
      />

      {/* Toast Umpan Balik Salin Link */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#10B981] text-black border-2 border-black shadow-[4px_4px_0px_#000] text-xs font-extrabold"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Laci Riwayat Tugas & Token Sesi */}
      <AnimatePresence>
        {tasksDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTasksDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Riwayat tugas dan token sesi"
              className="w-full max-w-md bg-[#12161F] border-l-2 border-[#2A3244] h-full p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#2A3244] pb-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-[#E5322D]" />
                    <h2 className="text-lg font-extrabold text-[#F4F4F0]">Riwayat Tugas</h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup riwayat tugas"
                    onClick={() => setTasksDrawerOpen(false)}
                    className="p-1.5 rounded-lg bg-[#090B10] text-[#9BA3B4] hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {taskHistory.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#090B10] border border-[#2A3244] text-center space-y-2">
                    <p className="text-sm font-bold text-[#F4F4F0]">Belum ada tugas yang diproses</p>
                    <p className="text-xs text-[#9BA3B4]">
                      Jalankan alat PDF apa saja, maka sesi tugas bertanda tangan Anda akan muncul di sini
                      selama 2 jam.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {taskHistory.map((task) => (
                      <div
                        key={task.taskId}
                        className="p-3.5 rounded-xl bg-[#090B10] border border-[#2A3244] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#F4F4F0] truncate">{task.fileName}</div>
                          <div className="text-xs text-[#9BA3B4] font-mono-num">
                            {task.toolName} · {task.fileSizeLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Hapus tugas ${task.fileName}`}
                          onClick={() => handleTaskDeleted(task.taskId)}
                          className="p-2 rounded-lg bg-[#12161F] text-red-400 hover:bg-red-950/50 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#2A3244] space-y-1 text-xs text-[#9BA3B4]">
                <div className="font-bold text-[#F4F4F0]">Profil Sesi Aktif · Van313 | Official</div>
                <div className="font-mono-num truncate">
                  Proyek: {tokenMeta.projectId.slice(0, 28)}…
                </div>
                <div className="font-mono-num">Alg: {tokenMeta.alg} · Retensi: 2 Jam · Tanpa Login</div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
