import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory task session store with automatic 2-hour expiration matching source policy
interface TaskSessionRecord {
  taskId: string;
  toolId: string;
  fileName: string;
  sessionToken: string;
  createdAt: number;
  expiresAt: number;
}

const taskSessions = new Map<string, TaskSessionRecord>();
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function createSessionSignature(taskId: string, projectToken?: string): string {
  const secret = process.env.TASK_SIGNING_SECRET || projectToken || 'mypdf-local-session';
  return crypto
    .createHmac('sha256', secret)
    .update(taskId)
    .digest('base64url');
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '50mb' }));

  // Create or verify task session token (2-hour auto-deletion lifecycle)
  app.post('/api/task-session', (req, res) => {
    const { taskId, toolId, fileName, projectToken } = req.body || {};
    if (!taskId || !toolId) {
      return res.status(400).json({ error: 'taskId dan toolId wajib diisi.' });
    }
    const now = Date.now();
    const expiresAt = now + TWO_HOURS_MS;
    const signature = createSessionSignature(String(taskId), projectToken);
    const sessionToken = `${taskId}.${signature}`;
    const record: TaskSessionRecord = {
      taskId: String(taskId),
      toolId: String(toolId),
      fileName: String(fileName || 'dokumen.pdf'),
      sessionToken,
      createdAt: now,
      expiresAt,
    };
    taskSessions.set(record.taskId, record);

    // Purge expired sessions
    for (const [id, item] of taskSessions.entries()) {
      if (item.expiresAt <= now) {
        taskSessions.delete(id);
      }
    }

    res.json(record);
  });

  app.delete('/api/task-session/:taskId', (req, res) => {
    const { taskId } = req.params;
    const existed = taskSessions.delete(taskId);
    res.json({ deleted: true, existed, taskId });
  });

  // Gemini AI endpoint for PDF summarize, translate, chat, and multimodal OCR
  app.post('/api/ai-process', async (req, res) => {
    try {
      const { prompt, text, action, targetLanguage, images } = req.body || {};
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(500).json({
          error: 'Kunci API Gemini (GEMINI_API_KEY) belum dikonfigurasi di server.',
        });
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

      if (action === 'ocr' && Array.isArray(images) && images.length > 0) {
        const parts: any[] = images.slice(0, 4).map((base64: string) => ({
          inlineData: {
            mimeType: 'image/png',
            data: base64,
          },
        }));
        parts.push({
          text: 'Lakukan OCR akurasi tinggi pada gambar halaman PDF berikut. Transkrip semua judul, paragraf, tabel, dan angka yang terlihat secara rapi per halaman tanpa komentar tambahan.',
        });

        const response = await ai.models.generateContent({
          model: modelName,
          contents: { parts },
        });
        return res.json({ result: response.text || '' });
      }

      let fullPrompt = prompt || '';
      const documentBody = String(text || '').slice(0, 45000);

      if (action === 'summarize') {
        const extraInstruction = prompt?.trim() ? `\nFokus tambahan dari pengguna: ${prompt.trim()}` : '';
        fullPrompt = `Berikan ringkasan eksekutif yang jelas dan terstruktur dalam Bahasa Indonesia dari isi dokumen PDF berikut, meliputi:
1. Tujuan Utama & Gambaran Umum
2. Poin-Poin Penting (daftar poin)
3. Angka Penting, Tanggal, atau Tindak Lanjut${extraInstruction}

Isi Dokumen:
${documentBody}`;
      } else if (action === 'translate') {
        const lang = targetLanguage || 'Bahasa Indonesia';
        fullPrompt = `Terjemahkan isi dokumen PDF berikut secara akurat ke dalam bahasa ${lang}, dengan mempertahankan paragraf, judul, serta gaya profesional. Kembalikan hanya isi terjemahan:\n\n${documentBody}`;
      } else if (action === 'chat') {
        fullPrompt = `Jawab pertanyaan pengguna dalam Bahasa Indonesia secara akurat dan ringkas berdasarkan isi dokumen PDF berikut.\n\nPertanyaan: ${prompt}\n\nIsi Dokumen:\n${documentBody}`;
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: fullPrompt,
      });

      res.json({ result: response.text || '' });
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      res.status(500).json({ error: error.message || 'Gagal memproses dokumen dengan Gemini AI.' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
