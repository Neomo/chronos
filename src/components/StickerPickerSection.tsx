import React, { useState } from 'react';
import { RotateCw, Trash2 } from 'lucide-react';
import {
  LOOSELEAF_STICKER_CATEGORIES,
  LOOSELEAF_STICKER_MAP,
  LOOSELEAF_STICKERS,
  LooseleafStickerCategory,
} from '../assets/looseleafStickers';
import { CardSticker } from '../types/chronos';
import { LooseleafStickerSvg } from './LooseleafStickerSvg';

interface StickerPickerSectionProps {
  stickers: CardSticker[];
  activeSide: 'front' | 'back';
  selectedStickerUid: string | null;
  onChangeSide: (side: 'front' | 'back') => void;
  onSelectSticker: (uid: string | null) => void;
  onAddSticker: (stickerId: string) => void;
  onUpdateSticker: (uid: string, patch: Partial<CardSticker>) => void;
  onRemoveSticker: (uid: string) => void;
}

export const StickerPickerSection: React.FC<StickerPickerSectionProps> = ({
  stickers,
  activeSide,
  selectedStickerUid,
  onChangeSide,
  onSelectSticker,
  onAddSticker,
  onUpdateSticker,
  onRemoveSticker,
}) => {
  const [category, setCategory] = useState<LooseleafStickerCategory>('badges');

  const categoryStickers = LOOSELEAF_STICKERS.filter((s) => s.category === category);
  const selectedSticker = stickers.find((s) => s.uid === selectedStickerUid) || null;

  return (
    <div className="space-y-4">
      {/* Side & Count Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Looseleaf 手绘贴纸与印章（点击添加，在左侧预览卡片上直接拖动定位）
        </div>
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
          {(['front', 'back'] as const).map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => onChangeSide(side)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSide === side
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {side === 'front' ? '贴在正面' : '贴在背面'}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
        {LOOSELEAF_STICKER_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              category === cat.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Looseleaf Sticker Picker Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1">
        {categoryStickers.map((stk) => (
          <button
            key={stk.id}
            type="button"
            onClick={() => onAddSticker(stk.id)}
            title={`添加 ${stk.label}`}
            className="group flex flex-col items-center justify-center gap-1 p-2 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 hover:border-blue-500 dark:hover:border-sky-400 hover:bg-amber-50/40 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="h-11 flex items-center justify-center group-hover:scale-110 transition-transform">
              <LooseleafStickerSvg stickerId={stk.id} size={42} />
            </div>
            <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate max-w-full">
              {stk.label}
            </span>
          </button>
        ))}
      </div>

      {/* Pinned Stickers Strip */}
      <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>当前卡片已添加 {stickers.length} 枚贴纸</span>
          {selectedSticker && (
            <button
              type="button"
              onClick={() => onRemoveSticker(selectedSticker.uid)}
              className="flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline"
            >
              <Trash2 className="w-3 h-3" />
              <span>移除选中</span>
            </button>
          )}
        </div>

        {stickers.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {stickers.map((s) => {
              const meta = LOOSELEAF_STICKER_MAP[s.stickerId];
              const isSelected = s.uid === selectedStickerUid;
              return (
                <button
                  key={s.uid}
                  type="button"
                  onClick={() => {
                    onChangeSide(s.side);
                    onSelectSticker(s.uid);
                  }}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs transition-colors ${
                    isSelected
                      ? 'border-[#2c4f9e] bg-blue-50/80 dark:border-sky-400 dark:bg-sky-950/40 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <LooseleafStickerSvg stickerId={s.stickerId} size={18} withDropShadow={false} />
                  <span className="max-w-[84px] truncate">{meta?.label || s.stickerId}</span>
                  <span className="text-[10px] opacity-60">
                    {s.side === 'back' ? '背' : '正'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Sticker Fine Controls */}
        {selectedSticker && (
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-800 dark:text-slate-100">
                调整：{LOOSELEAF_STICKER_MAP[selectedSticker.stickerId]?.label}
              </span>
              <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                位置 ({selectedSticker.x}%, {selectedSticker.y}%)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span>尺寸缩放</span>
                  <span className="font-mono-tabular">{selectedSticker.scale.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.55}
                  max={1.6}
                  step={0.05}
                  value={selectedSticker.scale}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.uid, { scale: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-[#2c4f9e]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span>旋转角度</span>
                  <span className="font-mono-tabular">{selectedSticker.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={selectedSticker.rotation}
                  onChange={(e) =>
                    onUpdateSticker(selectedSticker.uid, { rotation: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-[#2c4f9e]"
                />
              </label>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  const nextSide = selectedSticker.side === 'front' ? 'back' : 'front';
                  onUpdateSticker(selectedSticker.uid, { side: nextSide });
                  onChangeSide(nextSide);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-[11px] font-medium"
              >
                <RotateCw className="w-3 h-3" />
                <span>移到{selectedSticker.side === 'front' ? '卡片背面' : '卡片正面'}</span>
              </button>

              <button
                type="button"
                onClick={() => onRemoveSticker(selectedSticker.uid)}
                className="px-2.5 py-1 rounded border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-[11px] font-medium"
              >
                删除贴纸
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
