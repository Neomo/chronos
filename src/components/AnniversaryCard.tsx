import React, { useId, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarCheck2,
  History,
  Hourglass,
  Pencil,
  RotateCcw,
  RotateCw,
  Share2,
  Sparkles,
  Sticker,
  Trash2,
  X,
} from 'lucide-react';
import { AnniversaryItem, CardSticker, UiThemeStyle } from '../types/chronos';
import {
  computeAnniversaryMetrics,
  getContrastPalette,
  getNumberFontFamily,
  getShapeSvgPathNormalized,
} from '../utils/anniversary';
import { LooseleafTape } from './LooseleafDecor';
import { LooseleafStickerSvg } from './LooseleafStickerSvg';

interface AnniversaryCardProps {
  item: AnniversaryItem;
  now: Date;
  timeZone: string;
  uiTheme?: UiThemeStyle;
  previewOnly?: boolean;
  isTrashView?: boolean;
  isNewlyCreated?: boolean;
  stickerEditMode?: boolean;
  forcedSide?: 'front' | 'back' | null;
  selectedStickerUid?: string | null;
  onSelectSticker?: (uid: string | null) => void;
  onMoveSticker?: (cardId: string, uid: string, x: number, y: number) => void;
  onRemoveSticker?: (cardId: string, uid: string) => void;
  onOpenStickerStudio?: (item: AnniversaryItem) => void;
  onEdit?: (item: AnniversaryItem) => void;
  onDelete?: (item: AnniversaryItem) => void;
  onRestore?: (id: string) => void;
  onShare?: (item: AnniversaryItem) => void;
}

export const AnniversaryCard: React.FC<AnniversaryCardProps> = ({
  item,
  now,
  timeZone,
  uiTheme = 'looseleaf',
  previewOnly = false,
  isTrashView = false,
  isNewlyCreated = false,
  stickerEditMode = false,
  forcedSide = null,
  selectedStickerUid = null,
  onSelectSticker,
  onMoveSticker,
  onRemoveSticker,
  onOpenStickerStudio,
  onEdit,
  onDelete,
  onRestore,
  onShare,
}) => {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const isFlipped = forcedSide ? forcedSide === 'back' : internalFlipped;

  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const cardContainerRef = useRef<HTMLDivElement | null>(null);
  const flipContainerRef = useRef<HTMLDivElement | null>(null);
  const uniqueId = useId().replace(/:/g, '');
  const clipId = `shape-clip-${uniqueId}`;

  const metrics = computeAnniversaryMetrics(item, now, timeZone);
  const palette = getContrastPalette(item.bgColor);
  const numberFontFamily = getNumberFontFamily(item.numberFont);

  const isPastCountdown = item.type === 'countdown' && metrics.signedDiffDays < 0;
  const isUpcoming = metrics.signedDiffDays > 0;

  const shape = item.cardShape;
  const isCircle = shape === 'circle';
  const isArch = shape === 'arch';
  const isSquare = shape === 'square';
  const isSun = shape === 'sun';
  const isTriangle = shape === 'triangle';
  const isHeart = shape === 'heart';
  const isCustomClipShape = isSun || isTriangle || isHeart;
  const isCompactCentered = shape !== 'rounded';

  const customClipPathD = useMemo(() => getShapeSvgPathNormalized(shape), [shape]);

  const shapeClasses =
    isCircle
      ? 'rounded-full aspect-square max-w-[320px] mx-auto'
      : isSquare
      ? 'rounded-xl aspect-square max-w-[320px] mx-auto'
      : isArch
      ? 'rounded-t-[160px] rounded-b-2xl h-[330px] max-w-[300px] mx-auto'
      : isCustomClipShape
      ? 'aspect-square max-w-[330px] mx-auto'
      : 'rounded-2xl h-[250px]';

  const outerWrapperHeight = shape === 'rounded' ? 'w-full h-[250px]' : 'w-full';

  const isGlass = item.cardStyle === 'glass';
  const isStamp = item.cardStyle === 'stamp';
  const isTicket = item.cardStyle === 'ticket';
  const isPaper = item.cardStyle === 'paper';
  const isMetal = item.cardStyle === 'metal';
  const isMinimal = item.cardStyle === 'minimal';

  const cardBackground = isGlass
    ? palette.isLightBg
      ? `${item.bgColor}C4`
      : `${item.bgColor}BA`
    : item.bgColor;

  const frontStickers = useMemo(
    () => (item.stickers || []).filter((s) => s.side !== 'back'),
    [item.stickers]
  );
  const backStickers = useMemo(
    () => (item.stickers || []).filter((s) => s.side === 'back'),
    [item.stickers]
  );

  // Interactive 3D Hover Tilt (paused while actively dragging a sticker)
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingUid || stickerEditMode) return;
    const el = cardContainerRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const nx = (px - 0.5) * 2;
    const ny = (py - 0.5) * 2;

    setTilt({
      rx: Number((-ny * 9.5).toFixed(2)),
      ry: Number((nx * 10.5).toFixed(2)),
      gx: Number((px * 100).toFixed(1)),
      gy: Number((py * 100).toFixed(1)),
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const handleStickerPointerDown = (e: React.PointerEvent<HTMLDivElement>, sticker: CardSticker) => {
    if (!stickerEditMode) return;
    // Never capture pointer if user pressed the red X delete button inside the sticker
    if ((e.target as HTMLElement | null)?.closest('button')) return;

    e.stopPropagation();
    e.preventDefault();
    onSelectSticker?.(sticker.uid);
    setDraggingUid(sticker.uid);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

    const target = e.currentTarget;
    target.setPointerCapture?.(e.pointerId);

    const updateFromClient = (clientX: number, clientY: number) => {
      const container = flipContainerRef.current || cardContainerRef.current;
      if (!container || !onMoveSticker) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      // Note: On back face, outer flip container has rotateY(180deg) and back face also has rotateY(180deg),
      // so screen X aligns directly with left% on both front (0deg) and back (360deg)!
      const rawX = ((clientX - rect.left) / rect.width) * 100;
      const rawY = ((clientY - rect.top) / rect.height) * 100;
      const clampedX = Number(Math.min(95, Math.max(5, rawX)).toFixed(1));
      const clampedY = Number(Math.min(94, Math.max(6, rawY)).toFixed(1));
      onMoveSticker(item.id, sticker.uid, clampedX, clampedY);
    };

    const onMove = (ev: PointerEvent) => {
      updateFromClient(ev.clientX, ev.clientY);
    };

    const onUp = () => {
      setDraggingUid(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const renderStickerLayer = (stickers: CardSticker[], faceSide: 'front' | 'back') => {
    if (!stickers.length) return null;
    const isActiveFace = (faceSide === 'back') === isFlipped;
    const canInteract = stickerEditMode && isActiveFace;
    return (
      <div
        className={`absolute inset-0 z-30 ${
          canInteract ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {stickers.map((stk) => {
          const isSelected = stickerEditMode && selectedStickerUid === stk.uid;
          const isDragging = draggingUid === stk.uid;
          return (
            <div
              key={stk.uid}
              onPointerDown={(e) => handleStickerPointerDown(e, stk)}
              onClick={(e) => {
                if (canInteract) {
                  e.stopPropagation();
                  onSelectSticker?.(stk.uid);
                }
              }}
              style={{
                left: `${stk.x}%`,
                top: `${stk.y}%`,
                transform: `translate(-50%, -50%) rotate(${stk.rotation}deg) scale(${stk.scale})`,
              }}
              className={`absolute select-none transition-shadow ${
                canInteract
                  ? 'cursor-grab active:cursor-grabbing pointer-events-auto'
                  : 'pointer-events-none'
              } ${
                isSelected
                  ? 'ring-2 ring-dashed ring-[#2c4f9e] dark:ring-sky-400 rounded-xl bg-white/15 backdrop-blur-[1px] p-0.5'
                  : ''
              } ${isDragging ? 'scale-105 opacity-95' : ''}`}
            >
              <LooseleafStickerSvg stickerId={stk.stickerId} size={58} />
              {canInteract && onRemoveSticker && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onRemoveSticker(item.id, stk.uid);
                  }}
                  aria-label="移除贴纸"
                  title="移除此贴纸"
                  className="absolute -top-2 -right-2 z-20 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-sm hover:bg-red-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderMaterialDecorations = (side: 'front' | 'back') => {
    if (isStamp) {
      return (
        <>
          {!isCustomClipShape && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-2.5 border-2 border-dashed ${
                isCircle ? 'rounded-full' : isArch ? 'rounded-t-[150px] rounded-b-xl' : 'rounded-lg'
              }`}
              style={{ borderColor: palette.border }}
            />
          )}
          {side === 'front' && !isTriangle && !isHeart && (
            <svg
              aria-hidden="true"
              viewBox="0 0 110 80"
              className="pointer-events-none absolute right-3 bottom-3 w-20 h-14 opacity-25"
              style={{ color: palette.text }}
            >
              <path d="M2 24 Q 18 16 34 24 T 66 24" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M2 34 Q 18 26 34 34 T 66 34" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="74" cy="40" r="28" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx="74" cy="40" r="19" fill="none" stroke="currentColor" strokeWidth="1" />
              <text x="74" y="43" textAnchor="middle" fontSize="8" fill="currentColor" fontFamily="monospace">
                CHRONO
              </text>
            </svg>
          )}
        </>
      );
    }

    if (isTicket && !isCircle && !isCustomClipShape) {
      return (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100/90 dark:bg-[#0B0F17]/90 border-r"
            style={{ borderColor: palette.border }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100/90 dark:bg-[#0B0F17]/90 border-l"
            style={{ borderColor: palette.border }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-4 right-4 bottom-12 border-t border-dashed"
            style={{ borderColor: palette.border }}
          />
          {side === 'front' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-5 bottom-3.5 flex items-center gap-2 opacity-65"
            >
              <svg width="38" height="14" viewBox="0 0 38 14" style={{ color: palette.text }}>
                {[0, 4, 7, 11, 13, 17, 21, 24, 29, 32, 35].map((x, i) => (
                  <rect
                    key={i}
                    x={x}
                    y="0"
                    width={i % 3 === 0 ? 2.2 : 1.2}
                    height="14"
                    fill="currentColor"
                  />
                ))}
              </svg>
              <span className="text-[10px] font-mono-tabular tracking-widest">
                NO.{item.id.slice(-4).toUpperCase()}
              </span>
            </div>
          )}
        </>
      );
    }

    if (isPaper && !isCustomClipShape) {
      return (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 border ${
            isCircle ? 'rounded-full' : isArch ? 'rounded-t-[146px] rounded-b-xl' : 'rounded-lg'
          }`}
          style={{ borderColor: palette.border }}
        />
      );
    }

    if (isMetal && !isCircle && !isCustomClipShape) {
      return (
        <>
          {[
            'top-3 left-3',
            'top-3 right-3',
            'bottom-3 left-3',
            'bottom-3 right-3',
          ].map((pos, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={`pointer-events-none absolute ${pos} w-2.5 h-2.5 rounded-full flex items-center justify-center opacity-60 border`}
              style={{
                borderColor: palette.border,
                backgroundColor: palette.subtleBg,
              }}
            >
              <span
                className="w-1.5 h-[1px] rotate-45"
                style={{ backgroundColor: palette.text }}
              />
            </span>
          ))}
        </>
      );
    }

    if (isMinimal && !isCustomClipShape) {
      return (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-2 border opacity-45 ${
            isCircle ? 'rounded-full' : isArch ? 'rounded-t-[152px] rounded-b-xl' : 'rounded-xl'
          }`}
          style={{ borderColor: palette.border }}
        />
      );
    }

    return null;
  };

  const materialExtraClass =
    item.cardStyle === 'stamp'
      ? 'card-material-stamp'
      : item.cardStyle === 'ticket'
      ? 'card-material-ticket'
      : isPaper
      ? 'card-material-paper'
      : isMetal
      ? 'card-material-metal'
      : isGlass
      ? 'card-material-glass backdrop-blur-xl'
      : 'card-material-minimal';

  const facePadding = isTriangle
    ? 'pt-20 pb-7 px-10 text-center items-center justify-end gap-1.5'
    : isHeart
    ? 'pt-11 pb-14 px-10 text-center items-center justify-center gap-1'
    : isSun
    ? 'p-12 text-center items-center justify-center gap-1'
    : isCircle
    ? 'p-8 text-center items-center justify-center'
    : isArch
    ? 'pt-10 pb-6 px-6 text-center items-center justify-between'
    : isTicket
    ? 'p-6 pb-4 justify-between'
    : 'p-6 justify-between';

  const backPadding = isTriangle
    ? 'pt-20 pb-6 px-9 text-center items-center justify-between'
    : isHeart
    ? 'pt-10 pb-12 px-9 text-center items-center justify-between'
    : isSun
    ? 'p-11 text-center items-center justify-between'
    : isCircle
    ? 'p-7 text-center justify-between items-center'
    : isArch
    ? 'pt-9 pb-5 px-6 text-center justify-between items-center'
    : 'p-6 justify-between';

  const renderShapeOutline = () => {
    if (!isCustomClipShape || !customClipPathD) return null;
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-20"
      >
        <path
          d={customClipPathD}
          fill="none"
          stroke={palette.border}
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
        />
        {isStamp && (
          <path
            d={customClipPathD}
            fill="none"
            stroke={palette.border}
            strokeWidth="1.5"
            strokeDasharray="5 4"
            vectorEffect="non-scaling-stroke"
            transform="translate(0.045, 0.045) scale(0.91)"
          />
        )}
      </svg>
    );
  };

  const showTape = uiTheme === 'looseleaf' && !isCircle && !isCustomClipShape && !isMetal;

  return (
    <motion.div
      layout
      initial={
        isNewlyCreated
          ? { opacity: 0, y: -90, x: 30, scale: 0.72, rotate: -6 }
          : { opacity: 0, y: 18, scale: 0.96 }
      }
      animate={{ opacity: 1, y: 0, x: 0, scale: 1, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.85, y: 20 }}
      transition={{
        type: 'spring',
        stiffness: isNewlyCreated ? 220 : 280,
        damping: isNewlyCreated ? 19 : 24,
        mass: 0.85,
      }}
      className={`perspective-1200 ${outerWrapperHeight}`}
      ref={cardContainerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {isCustomClipShape && customClipPathD && (
        <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={customClipPathD} />
            </clipPath>
          </defs>
        </svg>
      )}

      {/* Interactive 3D Hover Tilt Wrapper */}
      <div
        className={`w-full h-full preserve-3d ${
          tilt.active
            ? 'transition-transform duration-75 ease-out'
            : 'transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]'
        }`}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(8px) scale3d(1.02, 1.02, 1.02)`
            : 'rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1, 1, 1)',
        }}
      >
        {/* 3D Flip Container */}
        <div
          ref={flipContainerRef}
          role={stickerEditMode ? undefined : 'button'}
          tabIndex={stickerEditMode ? -1 : 0}
          onClick={() => {
            if (!stickerEditMode && !forcedSide) {
              setInternalFlipped((f) => !f);
            }
          }}
          onKeyDown={(e) => {
            if (!stickerEditMode && !forcedSide && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setInternalFlipped((f) => !f);
            }
          }}
          aria-label={stickerEditMode ? `${item.title} 贴纸编辑区` : `${item.title}，点击翻转查看详情`}
          className={`relative w-full preserve-3d transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] ${shapeClasses} ${
            stickerEditMode ? 'cursor-default' : 'cursor-pointer'
          } ${isFlipped ? 'rotate-y-180' : ''}`}
        >
          {/* FRONT FACE */}
          <div
            aria-hidden={isFlipped}
            style={{ zIndex: isFlipped ? 0 : 2 }}
            className={`absolute inset-0 backface-hidden ${shapeClasses} ${
              isFlipped ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            {/* Looseleaf Washi Tape */}
            {showTape && (
              <LooseleafTape
                rotate={item.id.charCodeAt(item.id.length - 1) % 2 === 0 ? -2.2 : 1.8}
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-40"
              />
            )}

            {/* Clipped Material & Typography Layer */}
            <div
              className={`relative w-full h-full flex flex-col overflow-hidden ${
                isCustomClipShape ? '' : 'border'
              } ${shapeClasses} ${materialExtraClass} ${facePadding} ${
                isPastCountdown ? 'saturate-[0.76]' : ''
              }`}
              style={{
                backgroundColor: cardBackground,
                color: palette.text,
                borderColor: metrics.isToday
                  ? '#10b981'
                  : isCustomClipShape
                  ? 'transparent'
                  : palette.border,
                clipPath: isCustomClipShape ? `url(#${clipId})` : undefined,
                boxShadow: metrics.isToday
                  ? '0 0 0 2px rgba(16, 185, 129, 0.45), 0 12px 26px rgba(16, 185, 129, 0.16)'
                  : undefined,
              }}
            >
              {renderShapeOutline()}
              {renderMaterialDecorations('front')}

              {/* Subtle archival patina stripes on passed countdown cards for instant visual separation */}
              {isPastCountdown && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 opacity-65"
                  style={{
                    backgroundImage: palette.isLightBg
                      ? 'repeating-linear-gradient(-45deg, rgba(15,23,42,0.035), rgba(15,23,42,0.035) 6px, transparent 6px, transparent 14px)'
                      : 'repeating-linear-gradient(-45deg, rgba(255,255,255,0.04), rgba(255,255,255,0.04) 6px, transparent 6px, transparent 14px)',
                  }}
                />
              )}

              {tilt.active && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-150"
                  style={{
                    background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0) 62%)`,
                  }}
                />
              )}

              <div
                className={`relative z-10 flex items-center gap-2 text-xs ${
                  isCompactCentered ? 'justify-center' : 'justify-between w-full'
                }`}
                style={{ color: palette.muted }}
              >
                <span className="inline-flex items-center gap-1.5 truncate max-w-[195px]">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      metrics.isToday
                        ? 'bg-emerald-400'
                        : isUpcoming
                        ? 'bg-amber-400'
                        : isPastCountdown
                        ? 'bg-slate-400/70'
                        : 'bg-sky-400/80'
                    }`}
                  />
                  <span className="truncate">
                    {item.type === 'countdown' ? '倒数日' : '纪念日'}
                    {item.repeatYearly ? ' · 每年' : ''}
                    {!isCompactCentered && item.tags && item.tags.length > 0
                      ? ` · #${item.tags[0]}`
                      : ''}
                  </span>
                </span>
                {!isCompactCentered && (
                  <span className="font-mono-tabular shrink-0">{metrics.effectiveDateStr}</span>
                )}
              </div>

              <div
                className={`relative z-10 ${
                  isTriangle ? 'my-1' : 'my-auto'
                } ${isCompactCentered ? 'text-center' : ''}`}
              >
                <h3
                  className={`${
                    isTriangle || isHeart ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
                  } font-semibold leading-snug line-clamp-2 ${
                    uiTheme === 'looseleaf' ? 'font-looseleaf' : ''
                  } ${isPastCountdown ? 'opacity-85' : ''}`}
                >
                  {item.title || '未命名纪念日'}
                </h3>

                <div
                  className={`mt-2 flex items-center flex-wrap gap-2 ${
                    isCompactCentered ? 'justify-center' : ''
                  }`}
                >
                  {/* Distinct Temporal Status Badge: Upcoming vs Passed vs Elapsed vs Today */}
                  {metrics.isToday ? (
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold tracking-wide shadow-xs"
                      style={{
                        backgroundColor: '#10b981',
                        color: '#ffffff',
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>就是今天</span>
                    </span>
                  ) : isUpcoming ? (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold tracking-wide shadow-xs"
                      style={{
                        backgroundColor: palette.isLightBg ? '#d97706' : '#fbbf24',
                        color: palette.isLightBg ? '#ffffff' : '#0f172a',
                      }}
                    >
                      <Hourglass className="w-3 h-3" />
                      <span>{metrics.prefixLabel}</span>
                    </span>
                  ) : isPastCountdown ? (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border border-dashed"
                      style={{
                        borderColor: palette.border,
                        backgroundColor: palette.subtleBg,
                        color: palette.muted,
                      }}
                    >
                      <History className="w-3 h-3" />
                      <span>{metrics.prefixLabel}</span>
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border"
                      style={{
                        borderColor: palette.border,
                        backgroundColor: palette.subtleBg,
                        color: palette.text,
                      }}
                    >
                      <CalendarCheck2 className="w-3 h-3" />
                      <span>{metrics.prefixLabel}</span>
                    </span>
                  )}

                  {!metrics.isToday && (
                    <div className="flex items-baseline gap-1">
                      <span
                        className={`${
                          isTriangle || isHeart || isSun
                            ? 'text-4xl sm:text-5xl'
                            : 'text-5xl sm:text-6xl'
                        } font-bold leading-none tabular-nums tracking-tight ${
                          isPastCountdown ? 'opacity-75' : ''
                        }`}
                        style={{ fontFamily: numberFontFamily }}
                      >
                        {metrics.daysValue}
                      </span>
                      <span className="text-sm font-medium" style={{ color: palette.muted }}>
                        天
                      </span>
                    </div>
                  )}
                </div>

                {/* Directional Timeline Cue Bar on wide/square/arch cards */}
                {!isTriangle && !isHeart && !isSun && !metrics.isToday && (
                  <div
                    className={`mt-1.5 flex items-center gap-1.5 text-[10px] font-mono-tabular ${
                      isCompactCentered ? 'justify-center' : ''
                    }`}
                    style={{ color: palette.muted }}
                  >
                    {isUpcoming ? (
                      <>
                        <span>今日</span>
                        <span
                          className="h-[2px] w-8 rounded-full"
                          style={{
                            backgroundColor: palette.isLightBg ? '#d97706' : '#fbbf24',
                          }}
                        />
                        <span>▸ 未到节点</span>
                      </>
                    ) : isPastCountdown ? (
                      <>
                        <span>✓ 已过节点</span>
                        <span
                          className="h-[1px] w-7 border-t border-dashed"
                          style={{ borderColor: palette.border }}
                        />
                        <span>归档</span>
                      </>
                    ) : (
                      <>
                        <span>起始日</span>
                        <span
                          className="h-[2px] w-8 rounded-full opacity-75"
                          style={{ backgroundColor: palette.text }}
                        />
                        <span>累计至今</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div
                className={`relative z-10 flex items-center justify-between gap-2 text-xs ${
                  isCompactCentered ? 'justify-center pt-0.5' : 'w-full pt-2'
                }`}
                style={{ color: palette.muted }}
              >
                <span className="truncate max-w-[200px]">
                  {isCompactCentered
                    ? metrics.effectiveDateStr
                    : item.subtitle || '点击卡片翻转查看详情'}
                </span>
                {!isCompactCentered && !isTicket && (
                  <RotateCw className="w-3.5 h-3.5 shrink-0 opacity-65" />
                )}
              </div>
            </div>

            {/* Unclipped Looseleaf Die-Cut Stickers & Badges Layer */}
            {renderStickerLayer(frontStickers, 'front')}
          </div>

          {/* BACK FACE */}
          <div
            aria-hidden={!isFlipped}
            style={{ zIndex: isFlipped ? 2 : 0 }}
            className={`absolute inset-0 backface-hidden rotate-y-180 ${shapeClasses} ${
              isFlipped ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div
              className={`relative w-full h-full flex flex-col overflow-hidden ${
                isCustomClipShape ? '' : 'border'
              } ${shapeClasses} ${materialExtraClass} ${backPadding}`}
              style={{
                backgroundColor: cardBackground,
                color: palette.text,
                borderColor: isCustomClipShape ? 'transparent' : palette.border,
                clipPath: isCustomClipShape ? `url(#${clipId})` : undefined,
              }}
            >
              {renderShapeOutline()}
              {renderMaterialDecorations('back')}

              {tilt.active && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    background: `radial-gradient(circle at ${100 - tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 62%)`,
                  }}
                />
              )}

              <div className="relative z-10 w-full">
                <div className="text-[11px] font-mono-tabular" style={{ color: palette.muted }}>
                  {metrics.effectiveDateStr} · {metrics.weekdayZh}
                </div>
                <h4
                  className={`mt-0.5 text-sm sm:text-base font-semibold truncate ${
                    uiTheme === 'looseleaf' ? 'font-looseleaf' : ''
                  }`}
                >
                  {item.title || '未命名'}
                </h4>
                <div className="mt-0.5 text-[11px] font-medium truncate" style={{ color: palette.muted }}>
                  {metrics.breakdownText}
                  {item.tags && item.tags.length > 0
                    ? ` · ${item.tags.map((t) => `#${t}`).join(' ')}`
                    : ''}
                </div>
              </div>

              <div
                className={`relative z-10 my-1.5 w-full overflow-y-auto text-xs leading-relaxed ${
                  isCompactCentered ? 'max-h-20 px-2' : 'max-h-24'
                }`}
                style={{ color: palette.text }}
              >
                {item.details ? (
                  <p className="whitespace-pre-line">{item.details}</p>
                ) : (
                  <p style={{ color: palette.muted }}>暂无详情备注，可点击编辑补充纪念故事。</p>
                )}
              </div>

              <div
                className={`relative z-10 flex items-center gap-2 pt-1 ${
                  isCompactCentered ? 'justify-center' : 'justify-between w-full'
                }`}
              >
                {!previewOnly && (
                  <div
                    className="flex flex-wrap items-center justify-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isTrashView ? (
                      <>
                        {onRestore && (
                          <button
                            type="button"
                            onClick={() => onRestore(item.id)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                            style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>恢复</span>
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                            style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>彻底删除</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {onOpenStickerStudio && (
                          <button
                            type="button"
                            onClick={() => onOpenStickerStudio(item)}
                            className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                            style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                          >
                            <Sticker className="w-3 h-3" />
                            <span>贴纸</span>
                          </button>
                        )}
                        {onShare && (
                          <button
                            type="button"
                            onClick={() => onShare(item)}
                            className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                            style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                          >
                            <Share2 className="w-3 h-3" />
                            <span>分享</span>
                          </button>
                        )}
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                            style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                          >
                            <Pencil className="w-3 h-3" />
                            <span>编辑</span>
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                            style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>删除</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
                {!isCompactCentered && (
                  <span className="text-[11px] flex items-center gap-1" style={{ color: palette.muted }}>
                    <RotateCw className="w-3 h-3" />
                    <span>正面</span>
                  </span>
                )}
              </div>
            </div>

            {/* Unclipped Back Stickers Layer */}
            {renderStickerLayer(backStickers, 'back')}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
