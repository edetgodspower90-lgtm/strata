'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImageCropperModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  mode: 'avatar' | 'banner';
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => Promise<void>;
}

export function ImageCropperModal({
  isOpen,
  imageSrc,
  mode,
  onCancel,
  onConfirm,
}: ImageCropperModalProps) {
  if (!isOpen || !imageSrc) return null;
  return (
    <CropperDialog
      key={`${mode}-${imageSrc.slice(-32)}`}
      imageSrc={imageSrc}
      mode={mode}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

function CropperDialog({
  imageSrc,
  mode,
  onCancel,
  onConfirm,
}: {
  imageSrc: string;
  mode: 'avatar' | 'banner';
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => Promise<void>;
}) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasPreviewRef = useRef<HTMLCanvasElement | null>(null);

  const isAvatar = mode === 'avatar';
  const viewportWidth = isAvatar ? 280 : 480;
  const viewportHeight = isAvatar ? 280 : 160; // 3:1 banner

  // Draw live preview onto canvas whenever zoom/offset/image updates
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasPreviewRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = viewportWidth;
      canvas.height = viewportHeight;
      ctx.clearRect(0, 0, viewportWidth, viewportHeight);

      const baseScale = Math.max(
        viewportWidth / img.width,
        viewportHeight / img.height
      );
      const scale = baseScale * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = (viewportWidth - drawW) / 2 + offset.x;
      const drawY = (viewportHeight - drawH) / 2 + offset.y;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    };
    img.src = imageSrc;
  }, [imageSrc, zoom, offset, viewportWidth, viewportHeight]);

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX - offset.x,
      y: e.clientY - offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handlePointerUp = () => setDragging(false);

  const handleSaveCrop = async () => {
    const img = imgRef.current;
    if (!img) return;
    setSaving(true);

    try {
      const outputCanvas = document.createElement('canvas');
      const outW = isAvatar ? 512 : 1200;
      const outH = isAvatar ? 512 : 400;
      outputCanvas.width = outW;
      outputCanvas.height = outH;

      const ctx = outputCanvas.getContext('2d');
      if (!ctx) return;

      const ratio = outW / viewportWidth;
      const baseScale = Math.max(
        viewportWidth / img.width,
        viewportHeight / img.height
      );
      const scale = baseScale * zoom * ratio;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = (outW - drawW) / 2 + offset.x * ratio;
      const drawY = (outH - drawH) / 2 + offset.y * ratio;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      const dataUrl = outputCanvas.toDataURL('image/png', 0.92);
      await onConfirm(dataUrl);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e0e16] overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {isAvatar ? 'Crop Profile Picture' : 'Crop Profile Banner'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Drag to reposition and adjust zoom before saving
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            aria-label="Cancel crop"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center space-y-5">
          {/* Interactive Crop Canvas */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={cn(
              'relative overflow-hidden border border-violet-500/40 bg-black cursor-grab active:cursor-grabbing select-none touch-none',
              isAvatar ? 'rounded-full' : 'rounded-xl w-full'
            )}
            style={{
              width: isAvatar ? viewportWidth : '100%',
              maxWidth: viewportWidth,
              aspectRatio: isAvatar ? '1 / 1' : '3 / 1',
            }}
          >
            <canvas
              ref={canvasPreviewRef}
              className="h-full w-full block"
            />
          </div>

          {/* Zoom Controls */}
          <div className="w-full max-w-sm flex items-center gap-3">
            <ZoomOut className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              aria-label="Zoom image"
              className="flex-1 accent-violet-600"
            />
            <ZoomIn className="h-4 w-4 text-slate-400 shrink-0" />
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
              title="Reset position"
              aria-label="Reset position"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveCrop}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Apply Crop'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
