import React, { useState } from 'react';
import { Pencil, RotateCw, Trash2 } from 'lucide-react';
import { AnniversaryItem } from '../types/chronos';
import {
  computeAnniversaryMetrics,
  getContrastPalette,
  getNumberFontFamily,
} from '../utils/anniversary';

interface AnniversaryCardProps {
  item: AnniversaryItem;
  now: Date;
  timeZone: string;
  previewOnly?: boolean;
  onEdit?: (item: AnniversaryItem) => void;
  onDelete?: (id: string) => void;
}

export const AnniversaryCard: React.FC<AnniversaryCardProps> = ({
  item,
  now,
  timeZone,
  previewOnly = false,
  onEdit,
  onDelete,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);

  const metrics = computeAnniversaryMetrics(item, now, timeZone);
  const palette = getContrastPalette(item.bgColor);
  const numberFontFamily = getNumberFontFamily(item.numberFont);

  const isCircle = item.cardShape === 'circle';
  const isArch = item.cardShape === 'arch';
  const isSquare = item.cardShape === 'square';

  const shapeClasses =
    item.cardShape === 'circle'
      ? 'rounded-full aspect-square max-w-[320px] mx-auto'
      : item.cardShape === 'square'
      ? 'rounded-xl aspect-square max-w-[320px] mx-auto'
      : item.cardShape === 'arch'
      ? 'rounded-t-[160px] rounded-b-2xl h-[330px] max-w-[300px] mx-auto'
      : 'rounded-2xl h-[250px]';

  const outerWrapperHeight =
    isCircle || isSquare
      ? 'w-full'
      : isArch
      ? 'w-full'
      : 'w-full h-[250px]';

  const isGlass = item.cardStyle === 'glass';
  const isStamp = item.cardStyle === 'stamp';
  const isTicket = item.cardStyle === 'ticket';
  const isPaper = item.cardStyle === 'paper';
  const isMetal = item.cardStyle === 'metal';

  const cardBackground = isGlass
    ? palette.isLightBg
      ? `${item.bgColor}CC`
      : `${item.bgColor}BF`
    : item.bgColor;

  const renderMaterialDecorations = (side: 'front' | 'back') => {
    if (isStamp) {
      return (
        <>
          {/* Stamp inner perforated dashed frame */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-2.5 border-2 border-dashed ${
              isCircle ? 'rounded-full' : isArch ? 'rounded-t-[150px] rounded-b-xl' : 'rounded-lg'
            }`}
            style={{ borderColor: palette.border }}
          />
          {/* Subtle Postmark SVG Seal on Front */}
          {side === 'front' && !isCircle && (
            <svg
              aria-hidden="true"
              viewBox="0 0 80 80"
              className="pointer-events-none absolute right-4 bottom-4 w-14 h-14 opacity-25"
              style={{ color: palette.text }}
            >
              <circle cx="40" cy="40" r="32" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx="40" cy="40" r="22" fill="none" stroke="currentColor" strokeWidth="1" />
              <text x="40" y="43" textAnchor="middle" fontSize="9" fill="currentColor" fontFamily="monospace">
                CHRONO
              </text>
            </svg>
          )}
        </>
      );
    }

    if (isTicket && !isCircle) {
      return (
        <>
          {/* Ticket side notches */}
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
          {/* Dashed perforation divider */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-4 right-4 bottom-12 border-t border-dashed"
            style={{ borderColor: palette.border }}
          />
          {side === 'front' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-5 bottom-4 text-[10px] font-mono-tabular tracking-widest opacity-60"
            >
              NO.{item.id.slice(-4).toUpperCase()}
            </span>
          )}
        </>
      );
    }

    if (isPaper) {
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

    if (isMetal && !isCircle) {
      return (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 w-1.5 h-1.5 rounded-full opacity-50"
            style={{ backgroundColor: palette.text }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 w-1.5 h-1.5 rounded-full opacity-50"
            style={{ backgroundColor: palette.text }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 w-1.5 h-1.5 rounded-full opacity-50"
            style={{ backgroundColor: palette.text }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 w-1.5 h-1.5 rounded-full opacity-50"
            style={{ backgroundColor: palette.text }}
          />
        </>
      );
    }

    return null;
  };

  const materialExtraClass = isPaper
    ? 'card-material-paper'
    : isMetal
    ? 'card-material-metal'
    : isGlass
    ? 'backdrop-blur-xl shadow-md'
    : 'shadow-sm';

  const facePadding = isCircle
    ? 'p-8 text-center items-center justify-center'
    : isArch
    ? 'pt-10 pb-6 px-6 text-center items-center justify-between'
    : isTicket
    ? 'p-6 pb-4 justify-between'
    : 'p-6 justify-between';

  return (
    <div className={`perspective-1200 ${outerWrapperHeight}`}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsFlipped((f) => !f);
          }
        }}
        aria-label={`${item.title}，点击翻转查看详情`}
        className={`relative w-full cursor-pointer preserve-3d transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] ${shapeClasses} ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* FRONT FACE */}
        <div
          className={`absolute inset-0 backface-hidden flex flex-col overflow-hidden border ${shapeClasses} ${materialExtraClass} ${facePadding}`}
          style={{
            backgroundColor: cardBackground,
            color: palette.text,
            borderColor: palette.border,
          }}
        >
          {renderMaterialDecorations('front')}

          {/* Top Meta */}
          <div
            className={`relative z-10 flex items-center gap-2 text-xs ${
              isCircle || isArch ? 'justify-center' : 'justify-between w-full'
            }`}
            style={{ color: palette.muted }}
          >
            <span>
              {item.type === 'countdown' ? '倒数日' : '纪念日'}
              {item.repeatYearly ? ' · 每年重复' : ''}
            </span>
            {!isCircle && !isArch && (
              <span className="font-mono-tabular">{metrics.effectiveDateStr}</span>
            )}
          </div>

          {/* Center Title + Expressive Number */}
          <div className={`relative z-10 my-auto ${isCircle || isArch ? 'text-center' : ''}`}>
            <h3 className="text-base sm:text-lg font-semibold leading-snug line-clamp-2">
              {item.title || '未命名纪念日'}
            </h3>

            <div
              className={`mt-2 flex items-baseline gap-2 ${
                isCircle || isArch ? 'justify-center' : ''
              }`}
            >
              <span className="text-xs font-medium" style={{ color: palette.muted }}>
                {metrics.prefixLabel}
              </span>
              {!metrics.isToday && (
                <>
                  <span
                    className="text-5xl sm:text-6xl font-bold leading-none tabular-nums tracking-tight"
                    style={{ fontFamily: numberFontFamily }}
                  >
                    {metrics.daysValue}
                  </span>
                  <span className="text-sm font-medium" style={{ color: palette.muted }}>
                    天
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Bottom Subtitle & Flip Cue */}
          <div
            className={`relative z-10 flex items-center justify-between gap-2 text-xs ${
              isCircle || isArch ? 'justify-center pt-1' : 'w-full pt-2'
            }`}
            style={{ color: palette.muted }}
          >
            <span className="truncate">
              {isCircle || isArch
                ? metrics.effectiveDateStr
                : item.subtitle || '点击卡片翻转查看详情'}
            </span>
            {!isCircle && !isArch && !isTicket && (
              <RotateCw className="w-3.5 h-3.5 shrink-0 opacity-65" />
            )}
          </div>
        </div>

        {/* BACK FACE (Details & Actions) */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 flex flex-col overflow-hidden border ${shapeClasses} ${materialExtraClass} ${
            isCircle
              ? 'p-7 text-center justify-between items-center'
              : isArch
              ? 'pt-9 pb-5 px-6 text-center justify-between items-center'
              : 'p-6 justify-between'
          }`}
          style={{
            backgroundColor: cardBackground,
            color: palette.text,
            borderColor: palette.border,
          }}
        >
          {renderMaterialDecorations('back')}

          <div className="relative z-10 w-full">
            <div className="text-xs font-mono-tabular" style={{ color: palette.muted }}>
              {metrics.effectiveDateStr} · {metrics.weekdayZh}
            </div>
            <h4 className="mt-1 text-base font-semibold truncate">{item.title || '未命名'}</h4>
            <div className="mt-0.5 text-xs font-medium" style={{ color: palette.muted }}>
              {metrics.breakdownText}
            </div>
          </div>

          <div
            className={`relative z-10 my-2 w-full overflow-y-auto text-xs leading-relaxed ${
              isCircle ? 'max-h-24 px-2' : 'max-h-28'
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
            className={`relative z-10 flex items-center gap-2 pt-2 ${
              isCircle || isArch ? 'justify-center' : 'justify-between w-full'
            }`}
          >
            {!previewOnly && (
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                  >
                    <Pencil className="w-3 h-3" />
                    <span>编辑</span>
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ backgroundColor: palette.subtleBg, color: palette.text }}
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>删除</span>
                  </button>
                )}
              </div>
            )}
            {!isCircle && !isArch && (
              <span className="text-[11px] flex items-center gap-1" style={{ color: palette.muted }}>
                <RotateCw className="w-3 h-3" />
                <span>返回正面</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
