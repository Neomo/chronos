import React, { useMemo, useState } from 'react';
import { ArrowLeft, CalendarHeart, Check, Plus, X } from 'lucide-react';
import {
  AnniversaryItem,
  AnniversaryType,
  CardMaterialStyle,
  CardShapeType,
  NumberFontType,
} from '../types/chronos';
import {
  CARD_MATERIALS,
  CARD_SHAPES,
  computeAnniversaryMetrics,
  getNumberFontFamily,
  NUMBER_FONTS,
  PRESET_CARD_COLORS,
} from '../utils/anniversary';
import { AnniversaryCard } from './AnniversaryCard';

interface AnniversariesPageProps {
  items: AnniversaryItem[];
  now: Date;
  timeZone: string;
  onAddItem: (item: Omit<AnniversaryItem, 'id' | 'createdAt'>) => void;
  onUpdateItem: (item: AnniversaryItem) => void;
  onDeleteItem: (id: string) => void;
  onBackToDashboard: () => void;
}

const EMPTY_DRAFT: Omit<AnniversaryItem, 'id' | 'createdAt'> = {
  title: '',
  date: '2026-12-31',
  type: 'countdown',
  repeatYearly: false,
  subtitle: '',
  details: '',
  bgColor: '#1E3A8A',
  cardStyle: 'ticket',
  cardShape: 'rounded',
  numberFont: 'geometric',
};

export const AnniversariesPage: React.FC<AnniversariesPageProps> = ({
  items,
  now,
  timeZone,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onBackToDashboard,
}) => {
  const [filterType, setFilterType] = useState<'all' | AnniversaryType>('all');
  const [sortBy, setSortBy] = useState<'nearest' | 'newest'>('nearest');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<AnniversaryItem, 'id' | 'createdAt'>>(EMPTY_DRAFT);

  const openCreateModal = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setEditorOpen(true);
  };

  const openEditModal = (item: AnniversaryItem) => {
    setEditingId(item.id);
    setDraft({
      title: item.title,
      date: item.date,
      type: item.type,
      repeatYearly: item.repeatYearly,
      subtitle: item.subtitle,
      details: item.details,
      bgColor: item.bgColor,
      cardStyle: item.cardStyle,
      cardShape: item.cardShape,
      numberFont: item.numberFont,
    });
    setEditorOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = draft.title.trim() || '未命名纪念日';
    const payload = { ...draft, title: cleanTitle };

    if (editingId) {
      const existing = items.find((i) => i.id === editingId);
      onUpdateItem({
        ...payload,
        id: editingId,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
    } else {
      onAddItem(payload);
    }
    setEditorOpen(false);
  };

  const summary = useMemo(() => {
    const countdownCount = items.filter((i) => i.type === 'countdown').length;
    const anniversaryCount = items.filter((i) => i.type === 'anniversary').length;
    return {
      total: items.length,
      countdownCount,
      anniversaryCount,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    const filtered =
      filterType === 'all' ? items : items.filter((i) => i.type === filterType);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt);
      }
      const ma = computeAnniversaryMetrics(a, now, timeZone);
      const mb = computeAnniversaryMetrics(b, now, timeZone);
      return ma.daysValue - mb.daysValue;
    });
  }, [items, filterType, sortBy, now, timeZone]);

  const previewItem: AnniversaryItem = {
    ...draft,
    id: editingId || 'preview-01',
    title: draft.title || '纪念日预览卡片',
    createdAt: new Date().toISOString(),
  };

  return (
    <div className="space-y-6">
      {/* Page Header Banner */}
      <section className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/85 p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={onBackToDashboard}
                className="flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>返回总览仪表盘</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>共 {summary.total} 张卡片</span>
              <span aria-hidden="true">·</span>
              <span>{summary.countdownCount} 个倒数日</span>
              <span aria-hidden="true">·</span>
              <span>{summary.anniversaryCount} 个纪念日</span>
            </div>

            <h1 className="mt-2 text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
              纪念日与倒数日卡片墙
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              点击任意卡片即可 3D 翻转查看背后故事与详情；支持自定义背景色、邮票/门票等材质、多种几何形状与数字字体。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>新建纪念日 / 倒数日</span>
            </button>
          </div>
        </div>

        {/* Filter & Sort Bar */}
        <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
            {(
              [
                { id: 'all', label: `全部 (${summary.total})` },
                { id: 'countdown', label: `倒数日 (${summary.countdownCount})` },
                { id: 'anniversary', label: `纪念日 (${summary.anniversaryCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filterType === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>排序：</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'nearest' | 'newest')}
              aria-label="卡片排序方式"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            >
              <option value="nearest">按天数邻近</option>
              <option value="newest">按创建时间</option>
            </select>
          </div>
        </div>
      </section>

      {/* Cards Gallery */}
      {visibleItems.length === 0 ? (
        <section className="rounded-xl bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
          <CalendarHeart className="w-8 h-8 mx-auto text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            暂无符合条件的纪念日卡片
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            点击下方按钮创建您的第一张纪念日或倒数日卡片，挑选专属材质、形状与数字字体。
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>创建纪念卡片</span>
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-center">
          {visibleItems.map((item) => (
            <AnniversaryCard
              key={item.id}
              item={item}
              now={now}
              timeZone={timeZone}
              onEdit={openEditModal}
              onDelete={onDeleteItem}
            />
          ))}
        </div>
      )}

      {/* Card Designer Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? '编辑纪念日卡片' : '新建纪念日卡片'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
        >
          <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                {editingId ? '编辑纪念日 / 倒数日卡片' : '定制新的纪念日 / 倒数日卡片'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="关闭窗口"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Live 3D Card Preview */}
              <div className="lg:col-span-5 bg-slate-100/80 dark:bg-[#0B0F17] p-6 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800">
                <div className="w-full max-w-[320px]">
                  <AnniversaryCard
                    item={previewItem}
                    now={now}
                    timeZone={timeZone}
                    previewOnly
                  />
                </div>
                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                  实时预览 · 点击卡片可测试正反面翻转效果
                </p>
              </div>

              {/* Right: Configuration Form */}
              <div className="lg:col-span-7 p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                {/* Type & Yearly Repeat */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {(
                      [
                        { id: 'countdown', label: '倒数日 (未来目标)' },
                        { id: 'anniversary', label: '纪念日 (累计天数)' },
                      ] as { id: AnniversaryType; label: string }[]
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, type: t.id }))}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          draft.type === t.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {draft.type === 'countdown' && (
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.repeatYearly}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, repeatYearly: e.target.checked }))
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span>每年循环倒数</span>
                    </label>
                  )}
                </div>

                {/* Title & Date */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <label className="sm:col-span-7 block">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      卡片标题 *
                    </span>
                    <input
                      type="text"
                      required
                      value={draft.title}
                      onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                      placeholder="例如：京都红叶之旅 / 结婚十周年"
                      className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </label>
                  <label className="sm:col-span-5 block">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      目标 / 起始日期 *
                    </span>
                    <input
                      type="date"
                      required
                      value={draft.date}
                      onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>

                {/* Subtitle & Details */}
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    卡片正面副标题（可选）
                  </span>
                  <input
                    type="text"
                    value={draft.subtitle}
                    onChange={(e) => setDraft((d) => ({ ...d, subtitle: e.target.value }))}
                    placeholder="例如：地点、标签或一句话摘要"
                    className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    背面详情与故事备注
                  </span>
                  <textarea
                    rows={3}
                    value={draft.details}
                    onChange={(e) => setDraft((d) => ({ ...d, details: e.target.value }))}
                    placeholder="点击卡片翻转至背面时显示的详细回忆、清单或心愿..."
                    className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 resize-none"
                  />
                </label>

                {/* 9 Preset Colors + Custom Color Picker */}
                <div>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    背景色彩（9 种预设 + 自定义取色）
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    {PRESET_CARD_COLORS.map((c) => {
                      const active = draft.bgColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, bgColor: c.hex }))}
                          title={c.name}
                          aria-label={`选择颜色 ${c.name}`}
                          className={`w-7 h-7 rounded-full border flex items-center justify-center transition-transform ${
                            active
                              ? 'scale-110 ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-[#131A26]'
                              : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-3.5 h-3.5 ${
                                c.hex === '#F8FAFC' ? 'text-slate-900' : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}

                    <label className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700 cursor-pointer">
                      <input
                        type="color"
                        value={draft.bgColor}
                        onChange={(e) => setDraft((d) => ({ ...d, bgColor: e.target.value }))}
                        aria-label="自定义颜色选择器"
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                      <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                        {draft.bgColor.toUpperCase()}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Card Material Style */}
                <div>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    卡片材质与边框样式
                  </span>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CARD_MATERIALS.map((mat) => (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({ ...d, cardStyle: mat.id as CardMaterialStyle }))
                        }
                        className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                          draft.cardStyle === mat.id
                            ? 'border-blue-600 bg-blue-50/70 dark:border-sky-400 dark:bg-sky-950/30 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <div className="font-semibold">{mat.label}</div>
                        <div className="text-[11px] opacity-75">{mat.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Card Shape */}
                <div>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    卡片几何形状
                  </span>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CARD_SHAPES.map((shape) => (
                      <button
                        key={shape.id}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({ ...d, cardShape: shape.id as CardShapeType }))
                        }
                        className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                          draft.cardShape === shape.id
                            ? 'border-blue-600 bg-blue-50/70 dark:border-sky-400 dark:bg-sky-950/30 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        {shape.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Numeral Font */}
                <div>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    天数字体风格
                  </span>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {NUMBER_FONTS.map((nf) => (
                      <button
                        key={nf.id}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({ ...d, numberFont: nf.id as NumberFontType }))
                        }
                        className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                          draft.numberFont === nf.id
                            ? 'border-blue-600 bg-blue-50/70 dark:border-sky-400 dark:bg-sky-950/30 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <span>{nf.label}</span>
                        <span
                          className="text-base font-bold leading-none"
                          style={{ fontFamily: getNumberFontFamily(nf.id) }}
                        >
                          365
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Footer Submit */}
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium"
                  >
                    {editingId ? '保存修改' : '保存卡片'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
