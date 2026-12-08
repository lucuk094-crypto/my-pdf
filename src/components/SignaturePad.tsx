import React, { useRef, useState, useEffect } from 'react';
import { Eraser, PenTool, Type } from 'lucide-react';

interface SignaturePadProps {
  onSignatureChange: (dataUrl: string | null) => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ onSignatureChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [mode, setMode] = useState<'draw' | 'type'>('draw');
  const [typedName, setTypedName] = useState('');
  const [inkColor, setInkColor] = useState('#0F172A');

  useEffect(() => {
    if (mode === 'type') {
      renderTypedSignature(typedName, inkColor);
    }
  }, [mode, typedName, inkColor]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || mode !== 'draw') return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (canvasRef.current) {
      onSignatureChange(canvasRef.current.toDataURL('image/png'));
    }
  };

  const renderTypedSignature = (text: string, color: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!text.trim()) {
      onSignatureChange(null);
      return;
    }
    ctx.fillStyle = color;
    ctx.font = 'italic 600 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.trim(), canvas.width / 2, canvas.height / 2);
    onSignatureChange(canvas.toDataURL('image/png'));
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setTypedName('');
    onSignatureChange(null);
  };

  const applyDemoSignature = () => {
    setMode('type');
    setTypedName('Van313 Official');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border-2 border-[#2A3142] bg-[#0B0D12] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('draw');
              clearCanvas();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              mode === 'draw' ? 'bg-[#E5322D] text-white' : 'text-[#9BA3B4] hover:text-white'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Gambar Tanda Tangan</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('type')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              mode === 'type' ? 'bg-[#E5322D] text-white' : 'text-[#9BA3B4] hover:text-white'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Ketik Nama</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {['#0F172A', '#1D4ED8', '#DC2626'].map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Pilih warna tinta ${color}`}
              onClick={() => setInkColor(color)}
              className={`w-6 h-6 rounded-full border-2 ${
                inkColor === color ? 'border-white scale-110' : 'border-[#2A3142]'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
          <button
            type="button"
            onClick={applyDemoSignature}
            className="px-2.5 py-1 text-xs font-bold bg-[#1D2230] hover:bg-[#2A3142] text-[#F4F4F0] rounded-lg border border-[#2A3142] whitespace-nowrap"
          >
            Contoh TTD
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[#1D2230] hover:bg-[#2A3142] text-[#F4F4F0] rounded-lg border border-[#2A3142] whitespace-nowrap"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </button>
        </div>
      </div>

      {mode === 'type' && (
        <input
          type="text"
          value={typedName}
          onChange={(e) => setTypedName(e.target.value)}
          placeholder="Ketik nama lengkap untuk tanda tangan..."
          className="w-full px-4 py-2.5 bg-[#0B0D12] border-2 border-[#2A3142] rounded-xl text-sm text-[#F4F4F0] focus:outline-none focus:border-[#E5322D]"
        />
      )}

      <div className="rounded-xl border-2 border-black bg-[#F8FAFC] p-2 shadow-[3px_3px_0px_#000]">
        <canvas
          ref={canvasRef}
          width={520}
          height={150}
          data-testid="signature-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full h-36 cursor-crosshair touch-none rounded-lg border border-dashed border-slate-300"
        />
      </div>
    </div>
  );
};
