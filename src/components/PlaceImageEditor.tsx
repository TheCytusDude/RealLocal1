import { useEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { CoordinateImageMode } from '../utils/coordinateImage';
import AspectRatioPicker, { computeCropDimensions, parseAspectRatio } from './oversight/AspectRatioPicker';

interface PlaceImageEditorProps {
  lang: Language;
  value: string;
  fallbackUrl: string;
  onChange: (nextImageUrl: string) => void;
  autoFocus?: boolean;
  isAutoSynced?: boolean;
  isResolvingCoordImage?: boolean;
  coordMode?: CoordinateImageMode;
  onRequestCoordinateImage?: (mode: CoordinateImageMode) => void;
}

const MAX_FIRESTORE_DATA_URL_LEN = 90000;

function renderEditedImageToDataUrl(img: HTMLImageElement, options: {
  zoom: number;
  offsetX: number;
  offsetY: number;
  rotationDeg: number;
  brightnessPct: number;
  aspectRatio: string;
}): string {
  const longEdges = [640, 560, 480, 400, 320, 240, 180];
  const attempts: Array<{ w: number; h: number; q: number; type: 'image/webp' | 'image/jpeg' }> = [];
  longEdges.forEach((edge, idx) => {
    const dims = computeCropDimensions(options.aspectRatio, edge);
    if (idx === 0) {
      attempts.push({ w: dims.width, h: dims.height, q: 0.84, type: 'image/webp' });
      attempts.push({ w: dims.width, h: dims.height, q: 0.72, type: 'image/jpeg' });
    } else {
      const q = Math.max(0.3, 0.74 - idx * 0.07);
      attempts.push({ w: dims.width, h: dims.height, q, type: 'image/jpeg' });
    }
  });

  const natW = img.naturalWidth || img.width || 640;
  const natH = img.naturalHeight || img.height || 400;
  const rad = (options.rotationDeg * Math.PI) / 180;
  const isRotatedOdd = Math.abs(options.rotationDeg % 180) === 90;
  const effW = isRotatedOdd ? natH : natW;
  const effH = isRotatedOdd ? natW : natH;

  let lastDataUrl = '';
  for (const attempt of attempts) {
    const canvas = document.createElement('canvas');
    canvas.width = attempt.w;
    canvas.height = attempt.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#f2f5f3';
    ctx.fillRect(0, 0, attempt.w, attempt.h);
    ctx.save();
    ctx.filter = `brightness(${options.brightnessPct}%)`;

    // Cover-fit base scale inside 16:10 canvas, multiplied by user zoom
    const coverScale = Math.max(attempt.w / effW, attempt.h / effH) * options.zoom;
    const panX = (options.offsetX / 100) * (attempt.w * 0.45);
    const panY = (options.offsetY / 100) * (attempt.h * 0.45);

    ctx.translate(attempt.w / 2 + panX, attempt.h / 2 + panY);
    ctx.rotate(rad);
    ctx.scale(coverScale, coverScale);
    ctx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
    ctx.restore();

    const dataUrl = canvas.toDataURL(attempt.type, attempt.q);
    lastDataUrl = dataUrl;
    if (dataUrl.length <= MAX_FIRESTORE_DATA_URL_LEN) {
      return dataUrl;
    }
  }
  return lastDataUrl;
}

export function PlaceImageEditor({
  lang,
  value,
  fallbackUrl,
  onChange,
  autoFocus = false,
  isAutoSynced = false,
  isResolvingCoordImage = false,
  coordMode = 'street-map',
  onRequestCoordinateImage
}: PlaceImageEditorProps) {
  const t = getTranslations(lang).placeModal;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [sourceUrl, setSourceUrl] = useState<string>(value || fallbackUrl);
  const [urlInput, setUrlInput] = useState<string>(
    value && /^https?:\/\//i.test(value) ? value : ''
  );
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [brightnessPct, setBrightnessPct] = useState<number>(100);
  const [aspectRatio, setAspectRatio] = useState<string>('16:10');
  const [isDraggingImg, setIsDraggingImg] = useState<boolean>(false);
  const [isDragOverFile, setIsDragOverFile] = useState<boolean>(false);
  const [appliedFlash, setAppliedFlash] = useState<boolean>(false);
  const [processError, setProcessError] = useState<string | null>(null);

  const lastEmittedRef = useRef<string | null>(null);
  const initialValueRef = useRef<string>(value);
  const appliedFlashTimerRef = useRef<number | null>(null);

  const dragOriginRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origOffsetX: 0,
    origOffsetY: 0
  });

  useEffect(() => {
    return () => {
      if (appliedFlashTimerRef.current !== null) {
        window.clearTimeout(appliedFlashTimerRef.current);
      }
    };
  }, []);

  // Sync external value changes when modal opens or switches places
  useEffect(() => {
    if (lastEmittedRef.current !== null && value === lastEmittedRef.current) {
      return;
    }
    initialValueRef.current = value;
    lastEmittedRef.current = null;
    const next = value || fallbackUrl;
    setSourceUrl(next);
    setUrlInput(value && /^https?:\/\//i.test(value) ? value : '');
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotationDeg(0);
    setBrightnessPct(100);
    setProcessError(null);
    setAppliedFlash(false);
  }, [value, fallbackUrl]);

  useEffect(() => {
    if (autoFocus) {
      const id = window.setTimeout(() => {
        containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        urlInputRef.current?.focus();
      }, 80);
      return () => window.clearTimeout(id);
    }
  }, [autoFocus]);

  const emitChange = (nextUrl: string) => {
    lastEmittedRef.current = nextUrl;
    onChange(nextUrl);
  };

  const bakeAndEmit = (
    imgSrc: string,
    opts: {
      zoom: number;
      offsetX: number;
      offsetY: number;
      rotationDeg: number;
      brightnessPct: number;
      aspectRatio: string;
    },
    showFeedback = false
  ) => {
    setProcessError(null);
    const triggerAppliedFlash = () => {
      if (!showFeedback) return;
      if (appliedFlashTimerRef.current !== null) {
        window.clearTimeout(appliedFlashTimerRef.current);
      }
      setAppliedFlash(true);
      appliedFlashTimerRef.current = window.setTimeout(() => {
        setAppliedFlash(false);
        appliedFlashTimerRef.current = null;
      }, 4000);
    };

    const isRemoteHttp = /^https?:\/\//i.test(imgSrc);
    const img = new Image();
    if (isRemoteHttp) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const baked = renderEditedImageToDataUrl(img, opts);
        emitChange(baked);
        triggerAppliedFlash();
      } catch {
        if (isRemoteHttp) {
          emitChange(imgSrc);
          triggerAppliedFlash();
        } else {
          setProcessError(t.errImageProcess);
        }
      }
    };
    img.onerror = () => {
      if (isRemoteHttp) {
        // Remote hosts like lh3.googleusercontent.com often block CORS canvas export; verify direct load and preserve URL cleanly
        const fallbackImg = new Image();
        fallbackImg.referrerPolicy = 'no-referrer';
        fallbackImg.onload = () => {
          emitChange(imgSrc);
          triggerAppliedFlash();
        };
        fallbackImg.onerror = () => {
          setProcessError(t.errImageProcess);
        };
        fallbackImg.src = imgSrc;
      } else {
        setProcessError(t.errImageProcess);
      }
    };
    img.src = imgSrc;
  };

  const handleFileSelected = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setProcessError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setSourceUrl(result);
      setUrlInput('');
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setRotationDeg(0);
      setBrightnessPct(100);
      bakeAndEmit(
        result,
        { zoom: 1, offsetX: 0, offsetY: 0, rotationDeg: 0, brightnessPct: 100, aspectRatio },
        true
      );
    };
    reader.readAsDataURL(file);
  };

  const handleUrlInputChange = (nextUrl: string) => {
    setUrlInput(nextUrl);
    setProcessError(null);
    const trimmed = nextUrl.trim();
    if (trimmed) {
      setSourceUrl(trimmed);
      if (trimmed.length > MAX_FIRESTORE_DATA_URL_LEN && trimmed.startsWith('data:image/')) {
        bakeAndEmit(
          trimmed,
          { zoom, offsetX, offsetY, rotationDeg, brightnessPct, aspectRatio },
          false
        );
      } else if (trimmed.length > 100000) {
        setProcessError(t.errImageProcess);
      } else {
        emitChange(trimmed);
      }
    } else {
      setSourceUrl(fallbackUrl);
      emitChange('');
    }
  };

  const handleReset = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotationDeg(0);
    setBrightnessPct(100);
    setAspectRatio('16:10');
    setProcessError(null);
    setAppliedFlash(false);
    const trimmedUrl = urlInput.trim();
    if (trimmedUrl) {
      setSourceUrl(trimmedUrl);
      emitChange(trimmedUrl);
    } else {
      const restored = initialValueRef.current || '';
      setSourceUrl(restored || fallbackUrl);
      emitChange(restored);
    }
  };

  const handlePointerDownPreview = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: offsetX,
      origOffsetY: offsetY
    };
    setIsDraggingImg(true);
  };

  const handlePointerMovePreview = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current.active) return;
    const dx = ((e.clientX - dragOriginRef.current.startX) / 220) * 100;
    const dy = ((e.clientY - dragOriginRef.current.startY) / 140) * 100;
    setOffsetX(Math.max(-60, Math.min(60, Math.round(dragOriginRef.current.origOffsetX + dx))));
    setOffsetY(Math.max(-60, Math.min(60, Math.round(dragOriginRef.current.origOffsetY + dy))));
  };

  const handlePointerUpPreview = () => {
    if (!dragOriginRef.current.active) return;
    dragOriginRef.current.active = false;
    setIsDraggingImg(false);
  };

  const hasEdits =
    zoom !== 1 ||
    offsetX !== 0 ||
    offsetY !== 0 ||
    rotationDeg !== 0 ||
    brightnessPct !== 100 ||
    aspectRatio !== '16:10';
  const stageNumericRatio = parseAspectRatio(aspectRatio);

  return (
    <div
      ref={containerRef}
      data-testid="place-image-editor"
      className="p-3.5 sm:p-4 rounded-2xl bg-[#f2f5f3] border border-[#dde5e0] flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-[#141a17] flex items-center gap-1.5">
          <span aria-hidden="true" className="material-symbols-outlined text-[17px] text-[#006d43]">
            photo_camera
          </span>
          <span>{t.placeImageTitle}</span>
        </span>
        <div className="flex items-center gap-2 flex-wrap">
          {isAutoSynced && !isResolvingCoordImage && (
            <span
              data-testid="image-editor-auto-coord-badge"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#006d43]"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">pin_drop</span>
              <span>{t.coordAutoNotice}</span>
            </span>
          )}
          {appliedFlash && (
            <span
              data-testid="image-editor-applied-badge"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#006d43]"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">check_circle</span>
              <span>{t.photoApplied}</span>
            </span>
          )}
        </div>
      </div>

      {/* Interactive 16:10 Crop & Pan Stage */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
        <div className="sm:col-span-6 flex flex-col gap-1.5">
          <div
            onPointerDown={handlePointerDownPreview}
            onPointerMove={handlePointerMovePreview}
            onPointerUp={handlePointerUpPreview}
            onPointerCancel={handlePointerUpPreview}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOverFile(true);
            }}
            onDragLeave={() => setIsDragOverFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOverFile(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileSelected(file);
            }}
            data-testid="image-editor-stage"
            style={{
              aspectRatio: String(stageNumericRatio),
              width: stageNumericRatio < 1 ? 'auto' : '100%',
              height: stageNumericRatio < 1 ? '220px' : 'auto',
              maxWidth: '100%',
              maxHeight: '240px'
            }}
            className={`relative mx-auto rounded-xl overflow-hidden bg-[#efe6e1] border transition-all duration-200 select-none touch-none ${
              isDragOverFile
                ? 'border-[#007a4b] ring-2 ring-[#00aa6c]'
                : 'border-[#ddd2cc]'
            } ${isDraggingImg ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
            {sourceUrl && (
              <img
                src={sourceUrl}
                alt="Place preview"
                draggable={false}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pointer-events-none transition-transform duration-75"
                style={{
                  transform: `translate(${offsetX * 0.45}%, ${offsetY * 0.45}%) scale(${zoom}) rotate(${rotationDeg}deg)`,
                  filter: `brightness(${brightnessPct}%)`
                }}
              />
            )}

            {/* Subtle Lucasmarkes Hairline Grid Overlay while dragging */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 transition-opacity duration-150 ${
                isDraggingImg || hasEdits ? 'opacity-65' : 'opacity-20'
              }`}
            >
              <div className="border-r border-b border-white/50" />
              <div className="border-r border-b border-white/50" />
              <div className="border-b border-white/50" />
              <div className="border-r border-b border-white/50" />
              <div className="border-r border-b border-white/50" />
              <div className="border-b border-white/50" />
              <div className="border-r border-white/50" />
              <div className="border-r border-white/50" />
              <div />
            </div>

            {isResolvingCoordImage && (
              <div
                data-testid="image-editor-coord-loading"
                className="absolute inset-0 bg-[#141a17]/35 backdrop-blur-[1px] flex items-center justify-center"
              >
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-[#006d43] text-xs font-bold shadow-sm">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#007a4b] border-t-transparent animate-spin" />
                  <span>{t.fetchingCoordImage}</span>
                </span>
              </div>
            )}
          </div>
          <span className="text-[11px] font-medium text-[#525e55] text-center">
            {t.dragToReposition} ({aspectRatio})
          </span>
        </div>

        {/* Upload, Coordinate Sync, URL & Image Adjustment Controls */}
        <div className="sm:col-span-6 flex flex-col gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              data-testid="image-file-input"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelected(file);
                e.target.value = '';
              }}
              className="sr-only"
              id="place-image-file-upload"
            />
            <button
              type="button"
              data-testid="upload-image-btn"
              onClick={() => fileInputRef.current?.click()}
              className="btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">upload</span>
              <span>{t.uploadPhoto}</span>
            </button>

            {onRequestCoordinateImage && (
              <button
                type="button"
                data-testid="auto-coord-image-btn"
                disabled={isResolvingCoordImage}
                onClick={() => onRequestCoordinateImage(coordMode)}
                className="btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#eaf0ec] text-[#006d43] border border-[#007a4b]/30 font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                  pin_drop
                </span>
                <span>{t.autoFromMapBtn}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="rotate-image-btn"
              onClick={() => setRotationDeg((prev) => (prev + 90) % 360)}
              className="btn-tactile min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#eaf0ec] text-[#141a17] border border-[#dde5e0] font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#006d43]">
                rotate_right
              </span>
              <span>{t.rotateLabel}</span>
            </button>
          </div>

          {onRequestCoordinateImage && (
            <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label={t.autoFromMapBtn}>
              {(
                [
                  { id: 'street-map', label: t.sourceStreetMap },
                  { id: 'satellite', label: t.sourceSatellite },
                  { id: 'nearby-photo', label: t.sourceNearbyPhoto }
                ] as const
              ).map((opt) => {
                const active = coordMode === opt.id && isAutoSynced;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`coord-mode-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => onRequestCoordinateImage(opt.id)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#141a17] text-white border-[#141a17]'
                        : 'bg-white text-[#3d4a41] border-[#dde5e0] hover:border-[#007a4b]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label htmlFor="place-image-url-input" className="text-[11px] font-bold text-[#3d4a41]">
              {t.pasteImageUrl}
            </label>
            <input
              ref={urlInputRef}
              id="place-image-url-input"
              data-testid="image-url-input"
              type="url"
              value={urlInput}
              onChange={(e) => handleUrlInputChange(e.target.value)}
              placeholder={t.imageUrlPlaceholder}
              className="min-h-[38px] px-3 rounded-xl bg-white text-[#141a17] text-xs border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
            />
          </div>

          {/* Zoom & Brightness Sliders */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#3d4a41]">
                <label htmlFor="image-zoom-range">{t.zoomLabel}</label>
                <span className="tabular-nums text-[#006d43]">{zoom.toFixed(1)}x</span>
              </div>
              <input
                id="image-zoom-range"
                data-testid="image-zoom-slider"
                type="range"
                min="1"
                max="2.5"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#007a4b] cursor-pointer h-1.5"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#3d4a41]">
                <label htmlFor="image-brightness-range">{t.brightnessLabel}</label>
                <span className="tabular-nums text-[#006d43]">{brightnessPct}%</span>
              </div>
              <input
                id="image-brightness-range"
                data-testid="image-brightness-slider"
                type="range"
                min="70"
                max="130"
                step="5"
                value={brightnessPct}
                onChange={(e) => setBrightnessPct(Number(e.target.value))}
                className="w-full accent-[#007a4b] cursor-pointer h-1.5"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-0.5">
            <button
              type="button"
              data-testid="reset-image-edits-btn"
              onClick={handleReset}
              className="btn-tactile min-h-[36px] px-3 py-1 rounded-lg bg-white hover:bg-[#eaf0ec] text-[#525e55] border border-[#dde5e0] font-bold text-xs cursor-pointer"
            >
              {t.resetImage}
            </button>
            <button
              type="button"
              data-testid="apply-image-edits-btn"
              onClick={() =>
                bakeAndEmit(
                  sourceUrl,
                  { zoom, offsetX, offsetY, rotationDeg, brightnessPct, aspectRatio },
                  true
                )
              }
              className="btn-tactile min-h-[36px] px-3.5 py-1 rounded-lg bg-[#141a17] hover:bg-[#006d43] text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[15px]">crop</span>
              <span>{t.applyCrop}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Oversight Interactive Aspect Ratio Picker */}
      <AspectRatioPicker
        theme="light"
        accent="#007a4b"
        title={lang === 'vn' ? 'Tỷ lệ khung ảnh' : 'Aspect ratio'}
        value={aspectRatio}
        options={['16:10', '1:1', '16:9']}
        more={['9:16', '4:5', '3:2', '21:9']}
        longEdge={1920}
        image={sourceUrl}
        onChange={(ratio) => setAspectRatio(ratio)}
      />

      {processError && (
        <p role="alert" className="text-[11px] font-semibold text-[#ba1a1a]">
          {processError}
        </p>
      )}
    </div>
  );
}
