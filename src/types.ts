export type ToolCategory = 'all' | 'organize' | 'optimize' | 'convert' | 'edit' | 'security' | 'ai';

export interface PdfToolLimit {
  mb: number;
  files: number;
  pages?: number;
}

export interface PdfToolItem {
  id: string;
  name: string;
  category: Exclude<ToolCategory, 'all'>;
  description: string;
  icon: string;
  acceptedExtensions: string[];
  allowMultiple: boolean;
  requiresSecondFile?: boolean;
  successHeadline: string;
  popular?: boolean;
  aiPowered?: boolean;
}

export interface ProcessedFileResult {
  taskId: string;
  sessionToken: string;
  fileName: string;
  mimeType: string;
  fileBytes: Uint8Array;
  fileSizeBytes: number;
  fileSizeLabel: string;
  downloadUrl: string;
  toolId: string;
  pageCount?: number;
  originalSizeBytes?: number;
  originalSizeLabel?: string;
  savedPercent?: number;
  summaryText?: string;
  compareReport?: { page: number; added: string[]; removed: string[]; identical: boolean }[];
  warnings?: string[];
  expiresAt: number;
  createdAt: number;
}

export interface ToolOptionsState {
  splitMode: 'all' | 'range';
  pageRange: string;
  compressionLevel: 'extreme' | 'recommended' | 'less';
  rotationAngle: 90 | 180 | 270;
  watermarkText: string;
  watermarkOpacity: number;
  pageNumberPosition: 'bottom-center' | 'bottom-right' | 'top-center';
  pageNumberStart: number;
  cropMargin: number;
  password: string;
  annotationText: string;
  annotationPage: number;
  annotationX: number;
  annotationY: number;
  redactBox: { page: number; xPct: number; yPct: number; wPct: number; hPct: number };
  signatureDataUrl: string | null;
  signaturePage: number;
  signatureX: number;
  signatureY: number;
  htmlInput: string;
  aiPrompt: string;
  aiLanguage: string;
  paperSize: 'a4' | 'f4' | 'letter' | 'a3';
  headerText: string;
  footerText: string;
  metaTitle: string;
  metaAuthor: string;
  metaSubject: string;
  metaKeywords: string;
  stripMetadata: boolean;
}

export interface TaskHistoryEntry {
  taskId: string;
  toolId: string;
  toolName: string;
  fileName: string;
  fileSizeLabel: string;
  createdAt: number;
  expiresAt: number;
}
