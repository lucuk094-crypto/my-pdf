import { PdfToolItem, PdfToolLimit } from '../types';

/**
 * Konfigurasi proyek publik dari sumber awal, dipakai untuk batas file/ukuran
 * serta manajemen token sesi tugas dengan penghapusan otomatis 2 jam.
 */
export const SOURCE_PROJECT_CONFIG = {
  token:
    'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiIiLCJhdWQiOiIiLCJpYXQiOjE1MjMzNjQ4MjQsIm5iZiI6MTUyMzM2NDgyNCwianRpIjoicHJvamVjdF9wdWJsaWNfYzkwNWRkMWMwMWU5ZmQ3NzY5ODNjYTQwZDBhOWQyZjNfT1Vzd2EwODA0MGI4ZDJjN2NhM2NjZGE2MGQ2MTBhMmRkY2U3NyJ9.qvHSXgCJgqpC4gd6-paUlDLFmg0o2DsOvb1EUYPYx_E',
  workerServer: 'https://api71w.ilovepdf.com',
  autoDeleteMs: 2 * 60 * 60 * 1000, // Kedaluwarsa otomatis 2 jam
};

export const TOOL_FILE_LIMITS: Record<string, PdfToolLimit> = {
  'merge': { mb: 100, files: 25 },
  'split': { mb: 100, files: 1 },
  'remove-pages': { mb: 100, files: 1 },
  'extract-pages': { mb: 100, files: 1 },
  'organize-pdf': { mb: 100, files: 5 },
  'compress': { mb: 200, files: 2 },
  'repair-pdf': { mb: 100, files: 1 },
  'ocr-pdf': { mb: 15, files: 1, pages: 50 },
  'jpg-to-pdf': { mb: 40, files: 20 },
  'word-to-pdf': { mb: 15, files: 1 },
  'powerpoint-to-pdf': { mb: 15, files: 1 },
  'excel-to-pdf': { mb: 15, files: 1 },
  'html-to-pdf': { mb: 15, files: 1 },
  'pdf-to-jpg': { mb: 25, files: 2 },
  'pdf-to-word': { mb: 15, files: 1 },
  'pdf-to-powerpoint': { mb: 15, files: 1 },
  'pdf-to-excel': { mb: 15, files: 1, pages: 300 },
  'pdf-to-pdfa': { mb: 100, files: 1 },
  'pdf-to-txt': { mb: 50, files: 1 },
  'rotate-pdf': { mb: 100, files: 20 },
  'page-numbers': { mb: 100, files: 2 },
  'watermark': { mb: 100, files: 2 },
  'crop-pdf': { mb: 100, files: 1 },
  'edit-pdf': { mb: 100, files: 1 },
  'sign-pdf': { mb: 50, files: 3 },
  'header-footer': { mb: 100, files: 1 },
  'resize-pdf': { mb: 100, files: 1 },
  'flatten-pdf': { mb: 100, files: 1 },
  'metadata-pdf': { mb: 100, files: 1 },
  'unlock-pdf': { mb: 100, files: 2 },
  'protect-pdf': { mb: 100, files: 2 },
  'redact-pdf': { mb: 400, files: 1 },
  'compare-pdf': { mb: 400, files: 2 },
  'ai-summarize': { mb: 50, files: 4 },
  'ai-translate': { mb: 15, files: 1, pages: 30 },
  'ai-chat': { mb: 50, files: 1 },
  'pdf-to-markdown': { mb: 15, files: 1, pages: 30 },
};

export interface DecodedTokenMeta {
  projectId: string;
  issuedAt: number;
  alg: string;
}

export function decodeSourceTokenMeta(jwtToken: string = SOURCE_PROJECT_CONFIG.token): DecodedTokenMeta {
  try {
    const parts = jwtToken.split('.');
    if (parts.length < 2) {
      return { projectId: 'local_project', issuedAt: Date.now(), alg: 'HS256' };
    }
    const base64Url = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64Url.length % 4 === 0 ? '' : '='.repeat(4 - (base64Url.length % 4));
    const jsonStr =
      typeof atob === 'function'
        ? atob(base64Url + pad)
        : Buffer.from(base64Url + pad, 'base64').toString('utf-8');
    const payload = JSON.parse(jsonStr);
    const headerStr =
      typeof atob === 'function'
        ? atob(parts[0].replace(/-/g, '+').replace(/_/g, '/'))
        : Buffer.from(parts[0], 'base64').toString('utf-8');
    const header = JSON.parse(headerStr);
    return {
      projectId: String(payload.jti || 'local_project'),
      issuedAt: Number(payload.iat || 0),
      alg: String(header.alg || 'HS256'),
    };
  } catch {
    return { projectId: 'local_project', issuedAt: Date.now(), alg: 'HS256' };
  }
}

export function createTaskId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  for (let i = 0; i < 32; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export const ALL_TOOLS: PdfToolItem[] = [
  // Atur Halaman PDF
  {
    id: 'merge',
    name: 'Gabungkan PDF',
    category: 'organize',
    description: 'Satukan beberapa file PDF sesuai urutan pilihan Anda menjadi satu dokumen utuh.',
    icon: 'merge',
    acceptedExtensions: ['.pdf'],
    allowMultiple: true,
    successHeadline: 'File PDF berhasil digabungkan',
    popular: true,
  },
  {
    id: 'split',
    name: 'Pisahkan PDF',
    category: 'organize',
    description: 'Pisahkan satu rentang halaman atau seluruh halaman menjadi file PDF terpisah atau ZIP.',
    icon: 'split',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'File PDF berhasil dipisahkan',
    popular: true,
  },
  {
    id: 'remove-pages',
    name: 'Hapus Halaman',
    category: 'organize',
    description: 'Buang halaman yang tidak diperlukan dari dokumen PDF dan unduh versi bersihnya.',
    icon: 'remove',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Halaman terpilih berhasil dihapus',
  },
  {
    id: 'extract-pages',
    name: 'Ekstrak Halaman',
    category: 'organize',
    description: 'Ambil halaman atau rentang halaman tertentu menjadi dokumen PDF baru.',
    icon: 'extract',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Halaman berhasil diekstrak ke PDF',
  },
  {
    id: 'organize-pdf',
    name: 'Atur Halaman PDF',
    category: 'organize',
    description: 'Ubah urutan, balik posisi, putar, atau hapus halaman secara visual sebelum menyimpan.',
    icon: 'organize',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Urutan halaman PDF berhasil diatur',
  },

  // Optimasi PDF
  {
    id: 'compress',
    name: 'Kompres PDF',
    category: 'optimize',
    description: 'Perkecil ukuran file PDF dengan pilihan tingkat kompresi tanpa merusak keterbacaan.',
    icon: 'compress',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'File PDF berhasil dikompres',
    popular: true,
  },
  {
    id: 'repair-pdf',
    name: 'Perbaiki PDF',
    category: 'optimize',
    description: 'Bangun ulang struktur internal dan pulihkan file PDF yang rusak atau bermasalah.',
    icon: 'repair',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Struktur file PDF berhasil diperbaiki',
  },
  {
    id: 'ocr-pdf',
    name: 'OCR PDF (Pindai Teks)',
    category: 'optimize',
    description: 'Kenali teks dari halaman PDF hasil pindaian menggunakan Gemini Vision AI secara akurat.',
    icon: 'ocr',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Teks PDF berhasil dipindai via OCR',
    aiPowered: true,
  },
  {
    id: 'flatten-pdf',
    name: 'Ratakan PDF (Flatten)',
    category: 'optimize',
    description: 'Kunci kolom formulir interaktif dan anotasi menjadi halaman statis agar tidak dapat diubah.',
    icon: 'flatten',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Dokumen PDF berhasil diratakan',
  },

  // Konversi ke PDF
  {
    id: 'jpg-to-pdf',
    name: 'JPG ke PDF',
    category: 'convert',
    description: 'Ubah gambar JPG, PNG, dan WebP menjadi dokumen PDF beresolusi tinggi.',
    icon: 'jpgpdf',
    acceptedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    allowMultiple: true,
    successHeadline: 'Gambar berhasil dikonversi ke PDF',
    popular: true,
  },
  {
    id: 'word-to-pdf',
    name: 'WORD ke PDF',
    category: 'convert',
    description: 'Konversi dokumen DOCX dan teks menjadi file PDF yang rapi dan siap dibagikan.',
    icon: 'wordpdf',
    acceptedExtensions: ['.docx', '.doc', '.txt'],
    allowMultiple: false,
    successHeadline: 'File WORD berhasil dikonversi ke PDF',
    popular: true,
  },
  {
    id: 'powerpoint-to-pdf',
    name: 'POWERPOINT ke PDF',
    category: 'convert',
    description: 'Ekstrak slide presentasi PPTX menjadi halaman PDF lanskap 16:9 yang tajam.',
    icon: 'pptpdf',
    acceptedExtensions: ['.pptx', '.ppt'],
    allowMultiple: false,
    successHeadline: 'File POWERPOINT berhasil dikonversi ke PDF',
  },
  {
    id: 'excel-to-pdf',
    name: 'EXCEL ke PDF',
    category: 'convert',
    description: 'Ubah spreadsheet XLSX, XLS, dan CSV menjadi tabel PDF yang terstruktur rapi.',
    icon: 'excelpdf',
    acceptedExtensions: ['.xlsx', '.xls', '.csv'],
    allowMultiple: false,
    successHeadline: 'File EXCEL berhasil dikonversi ke PDF',
  },
  {
    id: 'html-to-pdf',
    name: 'HTML ke PDF',
    category: 'convert',
    description: 'Konversi kode HTML atau file HTML unggahan menjadi halaman PDF terformat.',
    icon: 'htmlpdf',
    acceptedExtensions: ['.html', '.htm'],
    allowMultiple: false,
    successHeadline: 'Konten HTML berhasil dikonversi ke PDF',
  },

  // Konversi dari PDF
  {
    id: 'pdf-to-jpg',
    name: 'PDF ke JPG',
    category: 'convert',
    description: 'Render setiap halaman PDF menjadi gambar JPG beresolusi tinggi (ZIP untuk multi-halaman).',
    icon: 'pdfjpg',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Halaman PDF berhasil dikonversi ke JPG',
    popular: true,
  },
  {
    id: 'pdf-to-word',
    name: 'PDF ke WORD',
    category: 'convert',
    description: 'Ekstrak teks dan struktur dari file PDF ke dokumen DOCX Word yang dapat diedit.',
    icon: 'pdfword',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'File PDF berhasil dikonversi ke WORD',
  },
  {
    id: 'pdf-to-powerpoint',
    name: 'PDF ke POWERPOINT',
    category: 'convert',
    description: 'Konversi halaman PDF menjadi slide presentasi PPTX PowerPoint siap edit.',
    icon: 'pdfppt',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'File PDF berhasil dikonversi ke POWERPOINT',
  },
  {
    id: 'pdf-to-excel',
    name: 'PDF ke EXCEL',
    category: 'convert',
    description: 'Ekstrak baris tabel dan data dari file PDF menjadi buku kerja XLSX Excel.',
    icon: 'pdfexcel',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Data PDF berhasil dikonversi ke EXCEL',
  },
  {
    id: 'pdf-to-pdfa',
    name: 'PDF ke PDF/A',
    category: 'convert',
    description: 'Standarisasi metadata dan struktur PDF untuk pengarsipan jangka panjang standar ISO.',
    icon: 'pdfa',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'PDF berhasil dikonversi ke PDF/A',
  },
  {
    id: 'pdf-to-txt',
    name: 'PDF ke Teks (.txt)',
    category: 'convert',
    description: 'Ekstrak seluruh teks bersih per halaman dari dokumen PDF ke file teks polos (.txt).',
    icon: 'pdftxt',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Teks PDF berhasil diekstrak ke file TXT',
  },

  // Edit & Tanda Tangan
  {
    id: 'rotate-pdf',
    name: 'Putar PDF',
    category: 'edit',
    description: 'Putar semua atau sebagian halaman sebesar 90°, 180°, atau 270° searah jarum jam.',
    icon: 'rotate',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Halaman PDF berhasil diputar',
  },
  {
    id: 'page-numbers',
    name: 'Nomor Halaman',
    category: 'edit',
    description: 'Tambahkan nomor halaman tipografi rapi di setiap halaman dengan posisi khusus.',
    icon: 'pagenumber',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Nomor halaman berhasil ditambahkan',
  },
  {
    id: 'header-footer',
    name: 'Header & Footer PDF',
    category: 'edit',
    description: 'Tambahkan teks header dan footer kustom di bagian atas dan bawah setiap halaman PDF.',
    icon: 'headerfooter',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Header dan footer berhasil diterapkan ke PDF',
  },
  {
    id: 'watermark',
    name: 'Tambah Watermark',
    category: 'edit',
    description: 'Tempelkan teks watermark diagonal pada seluruh halaman dengan transparansi terukur.',
    icon: 'watermark',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Watermark berhasil diterapkan ke PDF',
  },
  {
    id: 'crop-pdf',
    name: 'Potong Halaman PDF',
    category: 'edit',
    description: 'Pangkas margin tepi halaman secara seragam di seluruh halaman dokumen PDF Anda.',
    icon: 'crop',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Margin halaman PDF berhasil dipotong',
  },
  {
    id: 'resize-pdf',
    name: 'Ubah Ukuran Kertas PDF',
    category: 'edit',
    description: 'Sesuaikan ukuran seluruh halaman PDF ke standar A4, F4, Letter, atau A3 siap cetak.',
    icon: 'resize',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Ukuran kertas PDF berhasil disesuaikan',
  },
  {
    id: 'edit-pdf',
    name: 'Edit PDF',
    category: 'edit',
    description: 'Sisipkan cap teks atau anotasi kustom pada koordinat halaman PDF pilihan Anda.',
    icon: 'edit',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Editan pada PDF berhasil disimpan',
    popular: true,
  },
  {
    id: 'sign-pdf',
    name: 'Tanda Tangan PDF',
    category: 'edit',
    description: 'Gambar atau ketik tanda tangan Anda di kanvas lalu tempelkan langsung ke halaman PDF.',
    icon: 'sign',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Dokumen PDF berhasil ditandatangani',
    popular: true,
  },
  {
    id: 'metadata-pdf',
    name: 'Edit Metadata PDF',
    category: 'edit',
    description: 'Perbarui atau hapus informasi Judul, Penulis, Subjek, dan Kata Kunci dokumen PDF.',
    icon: 'metadata',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Metadata PDF berhasil diperbarui',
  },

  // Keamanan PDF
  {
    id: 'unlock-pdf',
    name: 'Buka Kunci PDF',
    category: 'security',
    description: 'Hapus kata sandi dari PDF terproteksi menggunakan sandinya dan simpan salinan terbuka.',
    icon: 'unlock',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Proteksi sandi PDF berhasil dibuka',
  },
  {
    id: 'protect-pdf',
    name: 'Kunci / Proteksi PDF',
    category: 'security',
    description: 'Enkripsi dokumen PDF dengan kata sandi agar tidak dapat dibuka tanpa izin.',
    icon: 'protect',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'PDF berhasil dikunci dengan kata sandi',
  },
  {
    id: 'redact-pdf',
    name: 'Sensor PDF (Redact)',
    category: 'security',
    description: 'Tutup area sensitif secara permanen dengan blok hitam pekat pada halaman PDF.',
    icon: 'redact',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'Area sensitif PDF berhasil disensor',
  },
  {
    id: 'compare-pdf',
    name: 'Bandingkan PDF',
    category: 'security',
    description: 'Bandingkan dua versi PDF halaman per halaman untuk melihat baris yang ditambah atau dihapus.',
    icon: 'compare',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    requiresSecondFile: true,
    successHeadline: 'Laporan perbandingan PDF berhasil dibuat',
  },

  // Kecerdasan AI PDF
  {
    id: 'ai-summarize',
    name: 'Ringkas PDF (AI)',
    category: 'ai',
    description: 'Ekstrak teks PDF dan buat ringkasan eksekutif terstruktur dengan Gemini AI.',
    icon: 'summarize',
    acceptedExtensions: ['.pdf', '.txt'],
    allowMultiple: false,
    successHeadline: 'Ringkasan AI berhasil dibuat',
    popular: true,
    aiPowered: true,
  },
  {
    id: 'ai-translate',
    name: 'Terjemahkan PDF (AI)',
    category: 'ai',
    description: 'Terjemahkan isi dokumen PDF ke berbagai bahasa tujuan secara akurat dengan Gemini AI.',
    icon: 'translate',
    acceptedExtensions: ['.pdf', '.txt'],
    allowMultiple: false,
    successHeadline: 'Dokumen PDF berhasil diterjemahkan',
    aiPowered: true,
  },
  {
    id: 'ai-chat',
    name: 'Tanya Jawab PDF (AI)',
    category: 'ai',
    description: 'Ajukan pertanyaan spesifik tentang isi dokumen PDF dan unduh hasil tanya jawabnya.',
    icon: 'chat',
    acceptedExtensions: ['.pdf', '.txt'],
    allowMultiple: false,
    successHeadline: 'Jawaban AI atas dokumen berhasil dibuat',
    aiPowered: true,
  },
  {
    id: 'pdf-to-markdown',
    name: 'PDF ke Markdown',
    category: 'ai',
    description: 'Ekstrak teks PDF menjadi format Markdown (.md) yang bersih dan terstruktur.',
    icon: 'markdown',
    acceptedExtensions: ['.pdf'],
    allowMultiple: false,
    successHeadline: 'PDF berhasil dikonversi ke Markdown',
  },
];

export const CHAINED_TOOL_IDS = [
  'compress',
  'merge',
  'split',
  'protect-pdf',
  'organize-pdf',
  'edit-pdf',
  'sign-pdf',
  'metadata-pdf',
  'resize-pdf',
];
