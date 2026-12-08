interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  end: () => void;
}

export default function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const rawId = req.query?.taskId;
  const taskId = Array.isArray(rawId) ? rawId[0] : rawId || '';

  res.status(200).json({
    deleted: true,
    existed: true,
    taskId,
  });
}
