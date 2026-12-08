import crypto from 'crypto';

interface VercelReq {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  end: () => void;
}

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export default function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }

  const body = req.body || {};
  const taskId = body.taskId ? String(body.taskId) : '';
  const toolId = body.toolId ? String(body.toolId) : '';
  const fileName = body.fileName ? String(body.fileName) : 'dokumen.pdf';
  const projectToken = body.projectToken ? String(body.projectToken) : undefined;

  if (!taskId || !toolId) {
    res.status(400).json({ error: 'taskId dan toolId wajib diisi.' });
    return;
  }

  const now = Date.now();
  const expiresAt = now + TWO_HOURS_MS;
  const secret = process.env.TASK_SIGNING_SECRET || projectToken || 'mypdf-local-session';
  const signature = crypto.createHmac('sha256', secret).update(taskId).digest('base64url');
  const sessionToken = `${taskId}.${signature}`;

  res.status(200).json({
    taskId,
    toolId,
    fileName,
    sessionToken,
    createdAt: now,
    expiresAt,
  });
}
