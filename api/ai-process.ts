import { GoogleGenAI } from '@google/genai';

interface VercelReq {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  end: () => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak diizinkan. Gunakan POST.' });
    return;
  }

  try {
    const body = req.body || {};
    const prompt = typeof body.prompt === 'string' ? body.prompt : '';
    const text = typeof body.text === 'string' ? body.text : '';
    const action = typeof body.action === 'string' ? body.action : '';
    const targetLanguage = typeof body.targetLanguage === 'string' ? body.targetLanguage : 'Bahasa Indonesia';
    const images = Array.isArray(body.images) ? body.images : [];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Kunci API Gemini (GEMINI_API_KEY) belum diatur di server. Fitur PDF lokal lainnya tetap 100% gratis dan aktif.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    const modelName = 'gemini-4-hydrogen';

    if (action === 'ocr' && images.length > 0) {
      const parts: any[] = images.slice(0, 4).map((base64: unknown) => ({
        inlineData: {
          mimeType: 'image/png',
          data: String(base64),
        },
      }));
      parts.push({
        text: 'Lakukan OCR akurasi tinggi pada gambar halaman PDF berikut. Transkrip semua judul, paragraf, tabel, dan angka yang terlihat secara rapi per halaman tanpa komentar tambahan.',
      });

      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
      });
      res.status(200).json({ result: response.text || '' });
      return;
    }

    let fullPrompt = prompt;
    const documentBody = text.slice(0, 45000);

    if (action === 'summarize') {
      const extraInstruction = prompt.trim() ? `\nFokus tambahan dari pengguna: ${prompt.trim()}` : '';
      fullPrompt = `Berikan ringkasan eksekutif yang jelas dan terstruktur dalam Bahasa Indonesia dari isi dokumen PDF berikut, meliputi:
1. Tujuan Utama & Gambaran Umum
2. Poin-Poin Penting (daftar poin)
3. Angka Penting, Tanggal, atau Tindak Lanjut${extraInstruction}

Isi Dokumen:
${documentBody}`;
    } else if (action === 'translate') {
      fullPrompt = `Terjemahkan seluruh isi dokumen PDF berikut secara akurat dan alami ke dalam bahasa ${targetLanguage}, dengan mempertahankan paragraf, judul, serta gaya profesional. Kembalikan hanya hasil terjemahannya:\n\n${documentBody}`;
    } else if (action === 'chat') {
      fullPrompt = `Jawab pertanyaan pengguna dalam Bahasa Indonesia secara akurat dan ringkas berdasarkan isi dokumen PDF berikut.\n\nPertanyaan: ${prompt}\n\nIsi Dokumen:\n${documentBody}`;
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents: fullPrompt,
    });

    res.status(200).json({ result: response.text || '' });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ error: error?.message || 'Gagal memproses dokumen dengan Gemini AI.' });
  }
}
