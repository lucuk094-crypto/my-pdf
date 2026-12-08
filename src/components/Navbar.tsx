import React, { useState } from 'react';
import { ChevronDown, FolderClock, Menu, Share2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ALL_TOOLS } from '../utils/toolCatalog';
import { MyPdfBrandMark, OfficialToolIcon } from './OfficialIcons';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  onSelectTool: (toolId: string) => void;
  activeToolId: string | null;
  onGoHome: () => void;
  taskCount: number;
  onOpenTasksDrawer: () => void;
  onOpenInviteShare: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onSelectTool,
  activeToolId,
  onGoHome,
  taskCount,
  onOpenTasksDrawer,
  onOpenInviteShare,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);

  const groupedTools = [
    { label: 'Atur Halaman PDF', items: ALL_TOOLS.filter((t) => t.category === 'organize') },
    { label: 'Optimasi PDF', items: ALL_TOOLS.filter((t) => t.category === 'optimize') },
    { label: 'Konversi PDF', items: ALL_TOOLS.filter((t) => t.category === 'convert') },
    { label: 'Edit & Tanda Tangan', items: ALL_TOOLS.filter((t) => t.category === 'edit') },
    { label: 'Keamanan PDF', items: ALL_TOOLS.filter((t) => t.category === 'security') },
    { label: 'Kecerdasan AI PDF', items: ALL_TOOLS.filter((t) => t.category === 'ai') },
  ];

  const primaryNavTools = [
    { id: 'merge', label: 'Gabungkan' },
    { id: 'split', label: 'Pisahkan' },
    { id: 'compress', label: 'Kompres' },
    { id: 'ai-summarize', label: 'Ringkas AI', highlight: true },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#090B10]/92 backdrop-blur-md border-b-2 border-[#2A3244]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zona 1: Merek & Kredit Developer */}
        <button
          type="button"
          onClick={() => {
            setMegaMenuOpen(false);
            setMobileMenuOpen(false);
            onGoHome();
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-[#E5322D] rounded-lg"
        >
          <motion.div whileHover={{ rotate: -6, scale: 1.06 }} transition={{ duration: 0.18 }}>
            <MyPdfBrandMark className="w-8 h-8" />
          </motion.div>
          <div className="text-left leading-none">
            <span className="font-display text-xl font-extrabold tracking-tight text-[#F4F4F0] block">
              My<span className="text-[#E5322D]">PDF</span>
            </span>
            <span className="text-[10px] font-bold text-[#9BA3B4] tracking-wide hidden sm:block">
              Van313 | Official
            </span>
          </div>
        </button>

        {/* Zona 2: Navigasi Laptop / Desktop */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-semibold text-[#9BA3B4]">
          {primaryNavTools.map((nav) => {
            const isActive = activeToolId === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => {
                  setMegaMenuOpen(false);
                  onSelectTool(nav.id);
                }}
                className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                  isActive
                    ? nav.highlight
                      ? 'text-amber-400'
                      : 'text-[#F4F4F0]'
                    : nav.highlight
                      ? 'hover:text-amber-400'
                      : 'hover:text-[#F4F4F0]'
                }`}
              >
                <span>{nav.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="navbarActiveUnderline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full ${
                      nav.highlight ? 'bg-amber-400' : 'bg-[#E5322D]'
                    }`}
                  />
                )}
              </button>
            );
          })}

          <div className="relative">
            <button
              type="button"
              aria-expanded={megaMenuOpen}
              onClick={() => setMegaMenuOpen((prev) => !prev)}
              className="flex items-center gap-1 whitespace-nowrap shrink-0 py-1.5 text-[#F4F4F0] hover:text-[#E5322D] transition-colors"
            >
              <span>Semua Fitur</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${megaMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {megaMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  onMouseLeave={() => setMegaMenuOpen(false)}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-[860px] max-h-[78vh] overflow-y-auto brutal-surface p-6 grid grid-cols-3 gap-6 z-50"
                >
                  {groupedTools.map((group) => (
                    <div key={group.label} className="space-y-2.5">
                      <div className="text-xs font-extrabold text-[#9BA3B4] border-b border-[#2A3244] pb-1.5 flex items-center justify-between">
                        <span>{group.label}</span>
                        <span className="font-mono-num text-[11px] text-[#6E778C]">{group.items.length}</span>
                      </div>
                      <ul className="space-y-1">
                        {group.items.map((tool) => (
                          <li key={tool.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setMegaMenuOpen(false);
                                onSelectTool(tool.id);
                              }}
                              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                                activeToolId === tool.id
                                  ? 'bg-[#E5322D] text-white'
                                  : 'text-[#E2E4EA] hover:bg-[#1D2434] hover:text-white'
                              }`}
                            >
                              <OfficialToolIcon
                                icon={tool.icon}
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  activeToolId === tool.id ? 'text-white' : 'text-[#E5322D]'
                                }`}
                              />
                              <span className="truncate">{tool.name}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Zona 3: Aksi Utama */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:block">
            <PWAInstallButton />
          </div>

          <button
            type="button"
            onClick={onOpenInviteShare}
            aria-label="Bagikan link undangan My PDF"
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#171C27] hover:bg-[#1F2636] text-[#F4F4F0] brutal-btn whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Undang</span>
          </button>

          <button
            type="button"
            onClick={onOpenTasksDrawer}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#171C27] hover:bg-[#1F2636] text-[#F4F4F0] brutal-btn whitespace-nowrap shrink-0"
          >
            <FolderClock className="w-3.5 h-3.5 text-[#E5322D]" />
            <span>Riwayat</span>
            <span className="font-mono-num text-[#9BA3B4]">({taskCount})</span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl bg-[#171C27] border-2 border-[#2A3244] text-[#F4F4F0] min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden bg-[#12161F] border-b-2 border-[#2A3244] px-4 py-4 space-y-3 overflow-hidden"
          >
            <div className="grid grid-cols-2 gap-2.5">
              {['merge', 'split', 'compress', 'ai-summarize', 'sign-pdf', 'protect-pdf'].map((id) => {
                const tool = ALL_TOOLS.find((t) => t.id === id);
                if (!tool) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onSelectTool(id);
                      setMobileMenuOpen(false);
                    }}
                    className="p-3 min-h-[44px] rounded-xl bg-[#090B10] border border-[#2A3244] text-left text-xs font-bold text-[#F4F4F0] flex items-center gap-2"
                  >
                    <OfficialToolIcon icon={tool.icon} className="w-4 h-4 text-[#E5322D] shrink-0" />
                    <span className="truncate">{tool.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenInviteShare();
                }}
                className="w-full py-3 min-h-[44px] rounded-xl bg-[#1D2434] text-[#F4F4F0] text-xs font-bold brutal-btn flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Bagikan Link</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTasksDrawer();
                }}
                className="w-full py-3 min-h-[44px] rounded-xl bg-[#E5322D] text-white text-xs font-bold brutal-btn"
              >
                Riwayat Tugas ({taskCount})
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
