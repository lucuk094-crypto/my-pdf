import React from 'react';
import { ToolCategory } from '../types';
import { IsoTrustBadgeSvg, MyPdfBrandMark, PdfAssocBadgeSvg, SslTrustBadgeSvg } from './OfficialIcons';

interface FooterProps {
  onSelectTool: (toolId: string) => void;
  onSelectCategory: (cat: ToolCategory) => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectTool, onSelectCategory }) => {
  const jumpToCategory = (cat: ToolCategory) => {
    onSelectCategory(cat);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#08090D] border-t-2 border-[#2A3142] pt-14 pb-10 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Banner Keamanan & Privasi */}
        <div className="brutal-surface p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h3 className="text-lg font-extrabold text-[#F4F4F0]">
              100% Gratis Tanpa Login · Pemrosesan Lokal Aman dengan Kedaluwarsa Otomatis 2 Jam
            </h3>
            <p className="text-xs text-[#9BA3B4] leading-relaxed">
              Seluruh fitur penggabungan, pemisahan, kompresi, konversi, tanda tangan, dan enkripsi PDF
              berjalan langsung di memori browser Anda tanpa akun dan tanpa fitur berbayar. Fitur AI cerdas
              terhubung aman ke server Gemini.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <div className="flex items-center gap-2">
              <IsoTrustBadgeSvg className="w-8 h-8" />
              <span className="text-xs font-bold text-[#E2E4EA]">ISO 27001</span>
            </div>
            <div className="flex items-center gap-2">
              <SslTrustBadgeSvg className="w-8 h-8" />
              <span className="text-xs font-bold text-[#E2E4EA]">AES-256</span>
            </div>
            <div className="flex items-center gap-2">
              <PdfAssocBadgeSvg className="w-8 h-8" />
              <span className="text-xs font-bold text-[#E2E4EA]">PDF/A</span>
            </div>
          </div>
        </div>

        {/* Grid Tautan Navigasi */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3">
            <h4 className="font-extrabold text-[#F4F4F0] text-sm">Atur &amp; Optimasi</h4>
            <ul className="space-y-2 text-[#9BA3B4]">
              <li><button type="button" onClick={() => onSelectTool('merge')} className="hover:text-white transition-colors">Gabungkan PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('split')} className="hover:text-white transition-colors">Pisahkan PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('organize-pdf')} className="hover:text-white transition-colors">Atur Halaman PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('compress')} className="hover:text-white transition-colors">Kompres PDF</button></li>
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="font-extrabold text-[#F4F4F0] text-sm">Konversi Dokumen</h4>
            <ul className="space-y-2 text-[#9BA3B4]">
              <li><button type="button" onClick={() => onSelectTool('word-to-pdf')} className="hover:text-white transition-colors">WORD ke PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('excel-to-pdf')} className="hover:text-white transition-colors">EXCEL ke PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('pdf-to-word')} className="hover:text-white transition-colors">PDF ke WORD</button></li>
              <li><button type="button" onClick={() => onSelectTool('pdf-to-jpg')} className="hover:text-white transition-colors">PDF ke JPG</button></li>
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="font-extrabold text-[#F4F4F0] text-sm">Edit &amp; Keamanan</h4>
            <ul className="space-y-2 text-[#9BA3B4]">
              <li><button type="button" onClick={() => onSelectTool('sign-pdf')} className="hover:text-white transition-colors">Tanda Tangan PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('protect-pdf')} className="hover:text-white transition-colors">Kunci / Proteksi PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('metadata-pdf')} className="hover:text-white transition-colors">Edit Metadata PDF</button></li>
              <li><button type="button" onClick={() => onSelectTool('redact-pdf')} className="hover:text-white transition-colors">Sensor PDF (Redact)</button></li>
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="font-extrabold text-[#F4F4F0] text-sm">AI &amp; Kategori</h4>
            <ul className="space-y-2 text-[#9BA3B4]">
              <li><button type="button" onClick={() => onSelectTool('ai-summarize')} className="hover:text-white transition-colors">Ringkas PDF (AI)</button></li>
              <li><button type="button" onClick={() => onSelectTool('ai-translate')} className="hover:text-white transition-colors">Terjemahkan PDF (AI)</button></li>
              <li><button type="button" onClick={() => onSelectTool('ai-chat')} className="hover:text-white transition-colors">Tanya Jawab PDF (AI)</button></li>
              <li><button type="button" onClick={() => jumpToCategory('all')} className="hover:text-white transition-colors">Lihat Semua Alat</button></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#2A3142] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9BA3B4]">
          <div className="flex items-center gap-2.5">
            <MyPdfBrandMark className="w-6 h-6" />
            <span className="font-semibold text-[#F4F4F0]">
              My PDF Suite &copy; 2026 — Dikembangkan oleh{' '}
              <span className="text-[#E5322D] font-extrabold">Van313 | Official</span>
            </span>
          </div>
          <span>Arsitektur PDF Smooth Brutalism · Aplikasi Web Aktif (PWA)</span>
        </div>
      </div>
    </footer>
  );
};
