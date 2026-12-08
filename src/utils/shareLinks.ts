import { PdfToolItem, ToolCategory } from '../types';
import { ALL_TOOLS } from './toolCatalog';

export interface ParsedShareParams {
  toolId: string | null;
  category: ToolCategory | null;
  inviteFrom: string | null;
  taskId: string | null;
}

const VALID_CATEGORIES: ToolCategory[] = [
  'all',
  'organize',
  'optimize',
  'convert',
  'edit',
  'security',
  'ai',
];

export function buildToolShareUrl(
  origin: string,
  toolId: string,
  inviteCode: string = 'van313'
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('tool', toolId);
  if (inviteCode) {
    params.set('invite', inviteCode);
  }
  return `${cleanOrigin}/?${params.toString()}`;
}

export function buildInviteUrl(origin: string, inviteCode: string = 'van313'): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('invite', inviteCode);
  return `${cleanOrigin}/?${params.toString()}`;
}

export function parseShareParams(search: string): ParsedShareParams {
  const query = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(query);

  const rawTool = params.get('tool')?.trim() || null;
  const validTool = rawTool && ALL_TOOLS.some((t) => t.id === rawTool) ? rawTool : null;

  const rawCat = params.get('cat')?.trim() as ToolCategory | undefined;
  const validCat = rawCat && VALID_CATEGORIES.includes(rawCat) ? rawCat : null;

  const inviteFrom = params.get('invite')?.trim() || null;
  const taskId = params.get('task')?.trim() || null;

  return {
    toolId: validTool,
    category: validCat,
    inviteFrom,
    taskId,
  };
}

export function buildInviteShareMessage(tool: PdfToolItem | null, url: string): string {
  if (tool) {
    return `Yuk coba fitur "${tool.name}" di My PDF (100% Gratis Tanpa Login · Van313 | Official): ${url}`;
  }
  return `Yuk pakai My PDF — 37 alat pengolah PDF & AI lengkap, 100% gratis tanpa login (karya Van313 | Official): ${url}`;
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildTelegramShareUrl(url: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}
