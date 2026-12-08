import React from 'react';
import {
  Combine,
  Scissors,
  Trash2,
  FileOutput,
  LayoutGrid,
  Minimize2,
  Wrench,
  ScanText,
  ImagePlus,
  FileText,
  Presentation,
  Sheet,
  Code2,
  Images,
  FileType,
  MonitorPlay,
  Table2,
  Archive,
  RotateCw,
  Hash,
  Stamp,
  Crop,
  PenLine,
  Signature,
  Unlock,
  Lock,
  EyeOff,
  GitCompare,
  Sparkles,
  Languages,
  FileCode2,
  Layers,
  Maximize2,
  AlignJustify,
  Tags,
  MessageSquareText,
  PanelTopBottomDashed,
} from 'lucide-react';

export const MyPdfBrandMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <rect x="2" y="2" width="36" height="36" rx="9" fill="#E5322D" stroke="#000000" strokeWidth="2.5" />
    <path d="M12 10H22L28 16V30H12V10Z" fill="#F4F4F0" stroke="#000000" strokeWidth="2" strokeLinejoin="round" />
    <path d="M22 10V16H28" stroke="#000000" strokeWidth="2" strokeLinejoin="round" />
    <path d="M15.5 24.5V19.5H18C19.1 19.5 19.8 20.1 19.8 21.1C19.8 22.1 19.1 22.7 18 22.7H15.5" stroke="#E5322D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23.5" cy="23.5" r="1.5" fill="#0B0D12" />
  </svg>
);

export const OfficialToolIcon: React.FC<{ icon: string; className?: string }> = ({
  icon,
  className = 'w-6 h-6',
}) => {
  switch (icon) {
    case 'merge':
      return <Combine className={className} />;
    case 'split':
      return <Scissors className={className} />;
    case 'remove':
      return <Trash2 className={className} />;
    case 'extract':
      return <FileOutput className={className} />;
    case 'organize':
      return <LayoutGrid className={className} />;
    case 'compress':
      return <Minimize2 className={className} />;
    case 'repair':
      return <Wrench className={className} />;
    case 'ocr':
      return <ScanText className={className} />;
    case 'flatten':
      return <Layers className={className} />;
    case 'jpgpdf':
      return <ImagePlus className={className} />;
    case 'wordpdf':
      return <FileText className={className} />;
    case 'pptpdf':
      return <Presentation className={className} />;
    case 'excelpdf':
      return <Sheet className={className} />;
    case 'htmlpdf':
      return <Code2 className={className} />;
    case 'pdfjpg':
      return <Images className={className} />;
    case 'pdfword':
      return <FileType className={className} />;
    case 'pdfppt':
      return <MonitorPlay className={className} />;
    case 'pdfexcel':
      return <Table2 className={className} />;
    case 'pdfa':
      return <Archive className={className} />;
    case 'pdftxt':
      return <AlignJustify className={className} />;
    case 'rotate':
      return <RotateCw className={className} />;
    case 'pagenumber':
      return <Hash className={className} />;
    case 'headerfooter':
      return <PanelTopBottomDashed className={className} />;
    case 'watermark':
      return <Stamp className={className} />;
    case 'crop':
      return <Crop className={className} />;
    case 'resize':
      return <Maximize2 className={className} />;
    case 'edit':
      return <PenLine className={className} />;
    case 'sign':
      return <Signature className={className} />;
    case 'metadata':
      return <Tags className={className} />;
    case 'unlock':
      return <Unlock className={className} />;
    case 'protect':
      return <Lock className={className} />;
    case 'redact':
      return <EyeOff className={className} />;
    case 'compare':
      return <GitCompare className={className} />;
    case 'summarize':
      return <Sparkles className={className} />;
    case 'translate':
      return <Languages className={className} />;
    case 'chat':
      return <MessageSquareText className={className} />;
    case 'markdown':
      return <FileCode2 className={className} />;
    default:
      return <FileText className={className} />;
  }
};

export const IsoTrustBadgeSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <circle cx="24" cy="24" r="21" fill="#141821" stroke="#10B981" strokeWidth="2.5" />
    <path d="M16 24.5L21.5 30L33 18.5" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SslTrustBadgeSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <rect x="10" y="21" width="28" height="20" rx="5" fill="#141821" stroke="#F59E0B" strokeWidth="2.5" />
    <path d="M16 21V15C16 10.58 19.58 7 24 7C28.42 7 32 10.58 32 15V21" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="24" cy="31" r="2.5" fill="#F59E0B" />
  </svg>
);

export const PdfAssocBadgeSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <path d="M13 8H27L35 16V40H13V8Z" fill="#141821" stroke="#E5322D" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M27 8V16H35" stroke="#E5322D" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M18 28H30M18 33H26" stroke="#F4F4F0" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);
