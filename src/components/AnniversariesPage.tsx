import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CalendarHeart,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  FileCode2,
  Hand,
  Layers,
  NotebookPen,
  Plus,
  Search,
  Sparkles,
  Sticker,
  Tag,
  Trash2,
  Undo2,
  X,
  ImageDown,
} from 'lucide-react';
import {
  AnniversaryGroupBy,
  AnniversaryItem,
  AnniversarySortBy,
  AnniversaryType,
  CardMaterialStyle,
  CardShapeType,
  CardSticker,
  NumberFontType,
  UiThemeStyle,
} from '../types/chronos';
import {
  CARD_MATERIALS,
  CARD_SHAPES,
  getNumberFontFamily,
  groupAnniversaries,
  NUMBER_FONTS,
  PRESET_CARD_COLORS,
  sortAnniversaries,
  SUGGESTED_TAGS,
} from '../utils/anniversary';
import {
  buildCardExportSvg,
  exportCardAsPNG,
  exportCardAsSVG,
} from '../utils/exportAnniversaryCard';
import { AnniversaryCard } from './AnniversaryCard';
import { FestivalOverviewPanel } from './FestivalOverviewPanel';
import { LooseleafHighlighter, LooseleafTape } from './LooseleafDecor';
import { LooseleafStickerSvg } from './LooseleafStickerSvg';
import { StickerPickerSection } from './StickerPickerSection';

interface AnniversariesPageProps {
  items: AnniversaryItem[];
  trashedItems: AnniversaryItem[];
  now: Date;
  timeZone: string;
  uiTheme: UiThemeStyle;
  onChangeUiTheme: (theme: UiThemeStyle) => void;
  onAddItem: (item: Omit<AnniversaryItem, 'id' | 'createdAt'>) => string;
  onBatchAddItems: (items: Omit<AnniversaryItem, 'id' | 'createdAt'>[]) => string[];
  onUpdateItem: (item: AnniversaryItem) => void;
  onMoveToTrash: (id: string) => void;
  onRestoreFromTrash: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onEmptyTrash: () => void;
  onBackToDashboard: () => void;
}

const EMPTY_DRAFT: Omit<AnniversaryItem, 'id' | 'createdAt'> = {
  title: '',
  date: '2026-12-31',
  type: 'countdown',
  repeatYearly: false,
  subtitle: '',
  details: '',
  tags: [],
  bgColor: '#1E3A8A',
  cardStyle: 'ticket',
  cardShape: 'rounded',
  numberFont: 'geometric',
  stickers: [],
};

const SMART_STICKER_SPOTS: Array<{ x: number; y: number; rot: number }> = [
  { x: 82, y: 20, rot: 8 },
  { x: 18, y: 82, rot: -9 },
  { x: 84, y: 80, rot: -6 },
  { x: 17, y: 20, rot: 7 },
  { x: 50, y: 16, rot: -4 },
  { x: 50, y: 84, rot: 5 },
];

export const AnniversariesPage: React.FC<AnniversariesPageProps> = ({
  items,
  trashedItems,
  now,
  timeZone,
  uiTheme,
  onChangeUiTheme,
  onAddItem,
  onBatchAddItems,
  onUpdateItem,
  onMoveToTrash,
  onRestoreFromTrash,
  onPermanentDelete,
  onEmptyTrash,
  onBackToDashboard,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | AnniversaryType | 'trash'>('all');
  const [includedTags, setIncludedTags] = useState<string[]>([]);
  const [excludedTags, setExcludedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<AnniversarySortBy>('nearest');
  const [groupBy, setGroupBy] = useState<AnniversaryGroupBy>('time');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [wallStickerDragMode, setWallStickerDragMode] = useState(false);

  // Designer modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSectionTab, setEditorSectionTab] = useState<'style' | 'stickers'>('style');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<AnniversaryItem, 'id' | 'createdAt'>>(EMPTY_DRAFT);
  const [newTagInput, setNewTagInput] = useState('');
  const [editorStickerSide, setEditorStickerSide] = useState<'front' | 'back'>('front');
  const [editorSelectedStickerUid, setEditorSelectedStickerUid] = useState<string | null>(null);

  // Standalone quick Sticker Studio modal (triggered directly from any card)
  const [studioCardId, setStudioCardId] = useState<string | null>(null);
  const [studioSide, setStudioSide] = useState<'front' | 'back'>('front');
  const [studioSelectedStickerUid, setStudioSelectedStickerUid] = useState<string | null>(null);

  const [newlyCreatedId, setNewlyCreatedId] = useState<string | null>(null);

  // Trash toast & permanent delete confirmation modal state
  const [trashToastItem, setTrashToastItem] = useState<AnniversaryItem | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<
    { mode: 'single'; item: AnniversaryItem } | { mode: 'empty-all' } | null
  >(null);

  // Share / Export Modal state
  const [shareItem, setShareItem] = useState<AnniversaryItem | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const isLooseleaf = uiTheme === 'looseleaf';

  const openCreateModal = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setNewTagInput('');
    setEditorSectionTab('style');
    setEditorStickerSide('front');
    setEditorSelectedStickerUid(null);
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
      tags: item.tags ? [...item.tags] : [],
      festivalKey: item.festivalKey,
      bgColor: item.bgColor,
      cardStyle: item.cardStyle,
      cardShape: item.cardShape,
      numberFont: item.numberFont,
      stickers: item.stickers ? [...item.stickers] : [],
    });
    setNewTagInput('');
    setEditorSectionTab('style');
    setEditorStickerSide('front');
    setEditorSelectedStickerUid(null);
    setEditorOpen(true);
  };

  const addTagToDraft = (rawTag: string) => {
    const clean = rawTag.trim().replace(/^#/, '');
    if (!clean) return;
    setDraft((d) => {
      const current = d.tags || [];
      if (current.includes(clean)) return d;
      return { ...d, tags: [...current, clean] };
    });
  };

  const toggleTagInDraft = (tag: string) => {
    setDraft((d) => {
      const current = d.tags || [];
      if (current.includes(tag)) {
        return { ...d, tags: current.filter((t) => t !== tag) };
      }
      return { ...d, tags: [...current, tag] };
    });
  };

  const removeTagFromDraft = (tag: string) => {
    setDraft((d) => ({
      ...d,
      tags: (d.tags || []).filter((t) => t !== tag),
    }));
  };

  const openStickerStudio = (item: AnniversaryItem) => {
    setStudioCardId(item.id);
    setStudioSide('front');
    setStudioSelectedStickerUid(item.stickers?.[0]?.uid ?? null);
  };

  const makeNewSticker = (
    stickerId: string,
    existing: CardSticker[],
    side: 'front' | 'back'
  ): CardSticker => {
    const spot = SMART_STICKER_SPOTS[existing.length % SMART_STICKER_SPOTS.length];
    return {
      uid: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId,
      x: spot.x,
      y: spot.y,
      scale: 0.95,
      rotation: spot.rot,
      side,
    };
  };

  // Draft sticker mutations (inside Designer modal)
  const handleAddDraftSticker = (stickerId: string) => {
    const current = draft.stickers || [];
    const nextStk = makeNewSticker(stickerId, current, editorStickerSide);
    setDraft((d) => ({ ...d, stickers: [...(d.stickers || []), nextStk] }));
    setEditorSelectedStickerUid(nextStk.uid);
  };

  const handleUpdateDraftSticker = (uid: string, patch: Partial<CardSticker>) => {
    setDraft((d) => ({
      ...d,
      stickers: (d.stickers || []).map((s) => (s.uid === uid ? { ...s, ...patch } : s)),
    }));
  };

  const handleMoveDraftSticker = (_cardId: string, uid: string, x: number, y: number) => {
    handleUpdateDraftSticker(uid, { x, y });
  };

  const handleRemoveDraftSticker = (uid: string) => {
    setDraft((d) => ({
      ...d,
      stickers: (d.stickers || []).filter((s) => s.uid !== uid),
    }));
    if (editorSelectedStickerUid === uid) setEditorSelectedStickerUid(null);
  };

  // Live card sticker mutations (for Wall drag mode & Sticker Studio modal)
  const handleMoveCardSticker = (cardId: string, uid: string, x: number, y: number) => {
    const target = items.find((i) => i.id === cardId);
    if (!target) return;
    onUpdateItem({
      ...target,
      stickers: (target.stickers || []).map((s) => (s.uid === uid ? { ...s, x, y } : s)),
    });
  };

  const handleRemoveCardSticker = (cardId: string, uid: string) => {
    const target = items.find((i) => i.id === cardId);
    if (!target) return;
    onUpdateItem({
      ...target,
      stickers: (target.stickers || []).filter((s) => s.uid !== uid),
    });
    if (studioSelectedStickerUid === uid) setStudioSelectedStickerUid(null);
  };

  const studioItem = useMemo(
    () => (studioCardId ? items.find((i) => i.id === studioCardId) || null : null),
    [studioCardId, items]
  );

  const handleAddStudioSticker = (stickerId: string) => {
    if (!studioItem) return;
    const current = studioItem.stickers || [];
    const nextStk = makeNewSticker(stickerId, current, studioSide);
    onUpdateItem({
      ...studioItem,
      stickers: [...current, nextStk],
    });
    setStudioSelectedStickerUid(nextStk.uid);
  };

  const handleUpdateStudioSticker = (uid: string, patch: Partial<CardSticker>) => {
    if (!studioItem) return;
    onUpdateItem({
      ...studioItem,
      stickers: (studioItem.stickers || []).map((s) => (s.uid === uid ? { ...s, ...patch } : s)),
    });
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
      if (filterTab === 'trash' || (filterTab !== 'all' && filterTab !== payload.type)) {
        setFilterTab('all');
      }
      const createdId = onAddItem(payload);
      setNewlyCreatedId(createdId);
      window.setTimeout(() => {
        setNewlyCreatedId((curr) => (curr === createdId ? null : curr));
      }, 2200);
    }
    setEditorOpen(false);
  };

  const handleRequestDelete = (item: AnniversaryItem) => {
    if (filterTab === 'trash') {
      setConfirmDeleteTarget({ mode: 'single', item });
    } else {
      onMoveToTrash(item.id);
      setTrashToastItem(item);
      window.setTimeout(() => {
        setTrashToastItem((curr) => (curr?.id === item.id ? null : curr));
      }, 4500);
    }
  };

  const handleConfirmPermanentDelete = () => {
    if (!confirmDeleteTarget) return;
    if (confirmDeleteTarget.mode === 'empty-all') {
      onEmptyTrash();
    } else {
      onPermanentDelete(confirmDeleteTarget.item.id);
    }
    setConfirmDeleteTarget(null);
  };

  const handleExportSVG = () => {
    if (!shareItem) return;
    exportCardAsSVG(shareItem, now, timeZone);
    setShareFeedback('已导出 SVG 矢量卡片');
    window.setTimeout(() => setShareFeedback(null), 2400);
  };

  const handleExportPNG = async () => {
    if (!shareItem) return;
    try {
      await exportCardAsPNG(shareItem, now, timeZone);
      setShareFeedback('已导出 2x 高清 PNG 图片');
    } catch {
      setShareFeedback('PNG 导出失败，请尝试导出 SVG');
    }
    window.setTimeout(() => setShareFeedback(null), 2400);
  };

  const summary = useMemo(() => {
    const countdownCount = items.filter((i) => i.type === 'countdown').length;
    const anniversaryCount = items.filter((i) => i.type === 'anniversary').length;
    const stickerCount = items.reduce((sum, i) => sum + (i.stickers?.length || 0), 0);
    return {
      total: items.length,
      countdownCount,
      anniversaryCount,
      stickerCount,
      trashCount: trashedItems.length,
    };
  }, [items, trashedItems]);

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const t of item.tags || []) {
        const clean = t.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .map(([tag, count]) => ({ tag, count }));
  }, [items]);

  const allTagSuggestions = useMemo(() => {
    const set = new Set<string>(SUGGESTED_TAGS);
    for (const { tag } of availableTags) set.add(tag);
    for (const t of draft.tags || []) set.add(t);
    return Array.from(set);
  }, [availableTags, draft.tags]);

  const toggleIncludeTag = (tag: string) => {
    setExcludedTags((prev) => prev.filter((t) => t !== tag));
    setIncludedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleExcludeTag = (tag: string) => {
    setIncludedTags((prev) => prev.filter((t) => t !== tag));
    setExcludedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const clearTagFilters = () => {
    setIncludedTags([]);
    setExcludedTags([]);
  };

  const hasTagFilters = includedTags.length > 0 || excludedTags.length > 0;

  const visibleItems = useMemo(() => {
    if (filterTab === 'trash') {
      return [...trashedItems].sort((a, b) =>
        (b.deletedAt || b.createdAt).localeCompare(a.deletedAt || a.createdAt)
      );
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (filterTab !== 'all' && item.type !== filterTab) return false;
      const itemTags = (item.tags || []).map((t) => t.trim()).filter(Boolean);
      if (excludedTags.length > 0 && itemTags.some((t) => excludedTags.includes(t))) {
        return false;
      }
      if (includedTags.length > 0 && !itemTags.some((t) => includedTags.includes(t))) {
        return false;
      }
      if (q) {
        const haystack = [
          item.title,
          item.subtitle,
          item.details,
          item.date,
          ...(item.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return sortAnniversaries(filtered, sortBy, now, timeZone, newlyCreatedId);
  }, [
    items,
    trashedItems,
    filterTab,
    includedTags,
    excludedTags,
    searchQuery,
    sortBy,
    now,
    timeZone,
    newlyCreatedId,
  ]);

  const groupedSections = useMemo(() => {
    if (filterTab === 'trash') {
      return [
        {
          key: 'trash',
          title: '垃圾桶',
          subtitle: `共 ${visibleItems.length} 张`,
          items: visibleItems,
        },
      ];
    }
    return groupAnniversaries(visibleItems, groupBy, now, timeZone);
  }, [filterTab, visibleItems, groupBy, now, timeZone]);

  const toggleGroupCollapse = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const previewItem: AnniversaryItem = {
    ...draft,
    id: editingId || 'preview-01',
    title: draft.title || '纪念日预览卡片',
    createdAt: new Date().toISOString(),
  };

  const shareSvgPreview = useMemo(() => {
    if (!shareItem) return null;
    return buildCardExportSvg(shareItem, now, timeZone).svgString;
  }, [shareItem, now, timeZone]);

  return (
    <div className="space-y-6">
      {/* Page Header Banner (Looseleaf Paper Sheet with Masking Tape when uiTheme==='looseleaf') */}
      <section
        className={`relative rounded-xl border p-6 sm:p-7 ${
          isLooseleaf
            ? 'll-paper-card'
            : 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-200/85 dark:border-slate-800/85'
        }`}
      >
        {isLooseleaf && (
          <LooseleafTape
            rotate={-1.6}
            className="hidden sm:inline-block absolute -top-2.5 left-12"
          />
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {isLooseleaf && (
              <div className="hidden sm:flex shrink-0 pt-1">
                <LooseleafStickerSvg stickerId="stubby-wave" size={56} />
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  className={`flex items-center gap-1 transition-colors ${
                    isLooseleaf
                      ? 'text-[#2c4f9e] dark:text-sky-400 hover:underline font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回总览仪表盘</span>
                </button>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">共 {summary.total} 张卡片</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{summary.countdownCount} 个倒数日</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{summary.anniversaryCount} 个纪念日</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">已贴 {summary.stickerCount} 枚贴纸</span>
              </div>

              <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
                {isLooseleaf ? (
                  <>
                    纪念日与倒数日
                    <LooseleafHighlighter>手帐卡片墙</LooseleafHighlighter>
                  </>
                ) : (
                  '纪念日与倒数日卡片墙'
                )}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                支持添加多枚 Looseleaf 手绘贴纸与印章并拖拽订在卡片任意位置，点击卡片翻转查看背面或导出 PNG / SVG。
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Theme Style Switcher */}
            <div
              className="flex items-center gap-1 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70"
              role="group"
              aria-label="切换界面主题风格"
            >
              <button
                type="button"
                onClick={() => onChangeUiTheme('looseleaf')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isLooseleaf
                    ? 'bg-[#f8f5ee] dark:bg-slate-900 text-[#2a2420] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <NotebookPen className="w-3.5 h-3.5 text-[#df6b3c]" />
                <span>Looseleaf 手帐</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeUiTheme('chronos')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  !isLooseleaf
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                <span>流光极简</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isLooseleaf
                  ? 'bg-[#df6b3c] hover:bg-[#cc5a2c] text-[#fffdf6] shadow-xs'
                  : 'bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>新建纪念日 / 倒数日</span>
            </button>
          </div>
        </div>

        {/* Filter, Search, Grouping, Wall Sticker Drag Mode, Trash & Sort Bar */}
        <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80">
              {(
                [
                  { id: 'all', label: `全部 (${summary.total})` },
                  { id: 'countdown', label: `倒数日 (${summary.countdownCount})` },
                  { id: 'anniversary', label: `纪念日 (${summary.anniversaryCount})` },
                  { id: 'trash', label: `垃圾桶 (${summary.trashCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilterTab(tab.id);
                    if (tab.id === 'trash') setWallStickerDragMode(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    filterTab === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.id === 'trash' && <Trash2 className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {filterTab !== 'trash' && (
                <>
                  {/* Grouping Segmented Control */}
                  <div
                    className="flex items-center gap-0.5 p-1 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70"
                    role="group"
                    aria-label="卡片分组方式"
                  >
                    {(
                      [
                        { id: 'time', label: '时间分组', icon: Clock },
                        { id: 'tag', label: '标签分组', icon: Tag },
                        { id: 'none', label: '平铺全部', icon: Layers },
                      ] as const
                    ).map((g) => {
                      const Icon = g.icon;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGroupBy(g.id)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            groupBy === g.id
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{g.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Sort Select */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as AnniversarySortBy)}
                      aria-label="卡片排序方式"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                    >
                      <option value="nearest">排序：距今最近优先</option>
                      <option value="date-asc">排序：时间从早到晚</option>
                      <option value="date-desc">排序：时间从晚到早</option>
                      <option value="newest">排序：最近创建优先</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setWallStickerDragMode((v) => !v)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      wallStickerDragMode
                        ? 'border-[#2c4f9e] bg-[#bcd8f0]/60 text-[#2a2420] dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" />
                    <span>{wallStickerDragMode ? '贴纸拖拽调整中（点击退出）' : '拖拽贴纸位置'}</span>
                  </button>
                </>
              )}

              {filterTab === 'trash' && trashedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTarget({ mode: 'empty-all' })}
                  className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap"
                >
                  清空垃圾桶
                </button>
              )}
            </div>
          </div>

          {/* Second Sub-Row: Search Input & Include/Exclude Tag Filters */}
          {filterTab !== 'trash' && (
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                    标签筛选：
                  </span>
                  <button
                    type="button"
                    onClick={clearTagFilters}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      !hasTagFilters
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    全部显示
                  </button>

                  {availableTags.map(({ tag, count }) => {
                    const isIncluded = includedTags.includes(tag);
                    const isExcluded = excludedTags.includes(tag);
                    return (
                      <div
                        key={tag}
                        className={`inline-flex items-stretch rounded-md border overflow-hidden transition-colors shrink-0 ${
                          isIncluded
                            ? isLooseleaf
                              ? 'border-[#df6b3c] bg-[#df6b3c] text-white'
                              : 'border-blue-600 bg-blue-600 text-white dark:border-sky-500 dark:bg-sky-500 dark:text-slate-950'
                            : isExcluded
                            ? 'border-rose-300 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/45 text-rose-700 dark:text-rose-300'
                            : 'border-slate-200/80 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleIncludeTag(tag)}
                          title={isIncluded ? `取消仅看 #${tag}` : `只看包含 #${tag} 的卡片`}
                          className="flex items-center gap-1 px-2 py-1 text-xs font-medium whitespace-nowrap hover:opacity-90"
                        >
                          {isIncluded && <Check className="w-3 h-3 shrink-0" />}
                          <span className={isExcluded ? 'line-through opacity-80' : ''}>
                            #{tag}
                          </span>
                          <span className="text-[11px] opacity-75 tabular-nums">({count})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleExcludeTag(tag)}
                          title={isExcluded ? `恢复显示 #${tag}` : `剔除 #${tag}（隐藏含此标签的卡片）`}
                          aria-label={isExcluded ? `取消剔除标签 ${tag}` : `剔除标签 ${tag}`}
                          className={`px-1.5 flex items-center justify-center border-l transition-colors ${
                            isIncluded
                              ? 'border-white/25 hover:bg-black/15'
                              : isExcluded
                              ? 'border-rose-300/80 dark:border-rose-800 bg-rose-600 text-white hover:bg-rose-700'
                              : 'border-slate-200/80 dark:border-slate-700/80 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/80 dark:hover:bg-rose-950/40'
                          }`}
                        >
                          <Ban className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="relative sm:w-60 shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索标题、标签或日期..."
                    aria-label="搜索纪念日卡片"
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/85 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </div>

              {hasTagFilters && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {includedTags.length > 0 && (
                      <span>
                        已限定显示：
                        <strong className="text-slate-800 dark:text-slate-200">
                          {includedTags.map((t) => `#${t}`).join(' / ')}
                        </strong>
                      </span>
                    )}
                    {excludedTags.length > 0 && (
                      <span>
                        已剔除：
                        <strong className="text-rose-600 dark:text-rose-400">
                          {excludedTags.map((t) => `#${t}`).join('、')}
                        </strong>
                      </span>
                    )}
                    <span className="tabular-nums">· 当前共 {visibleItems.length} 张匹配</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearTagFilters}
                    className="text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white underline"
                  >
                    重置标签筛选
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Traditional Festivals API Overview & Auto-Sync Countdown Module */}
      {filterTab !== 'trash' && (
        <FestivalOverviewPanel
          items={items}
          trashedItems={trashedItems}
          now={now}
          timeZone={timeZone}
          uiTheme={uiTheme}
          onBatchAddFestivals={onBatchAddItems}
          onFilterByTraditionalTag={() => {
            setFilterTab('all');
            setIncludedTags(['传统节日']);
            setExcludedTags([]);
            setGroupBy('time');
            setSortBy('nearest');
          }}
        />
      )}

      {wallStickerDragMode && filterTab !== 'trash' && (
        <div className="px-4 py-3 rounded-xl bg-[#f7e38a]/85 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 text-xs text-[#2a2420] dark:text-amber-100 flex items-center justify-between gap-3">
          <span>
            贴纸拖拽模式已开启：直接拖动任意卡片上的贴纸徽章即可移动到任意位置，或点击贴纸右上角 × 移除；点击卡片背面「贴纸」按钮可添加更多 Looseleaf 贴纸。
          </span>
          <button
            type="button"
            onClick={() => setWallStickerDragMode(false)}
            className="px-2.5 py-1 rounded-md bg-[#2a2420] text-[#fffdf6] dark:bg-amber-400 dark:text-slate-950 font-medium shrink-0"
          >
            完成调整
          </button>
        </div>
      )}

      {/* Soft Delete Undo Toast */}
      {trashToastItem && (
        <div className="px-4 py-3 rounded-xl bg-white/90 dark:bg-[#131A26]/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4 text-xs">
          <span className="text-slate-700 dark:text-slate-200">
            已将「<span className="font-semibold">{trashToastItem.title}</span>」移入垃圾桶，可在垃圾桶中恢复或彻底删除。
          </span>
          <button
            type="button"
            onClick={() => {
              onRestoreFromTrash(trashToastItem.id);
              setTrashToastItem(null);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 font-medium shrink-0"
          >
            <Undo2 className="w-3 h-3" />
            <span>撤回删除</span>
          </button>
        </div>
      )}

      {/* Trash Banner Notice */}
      {filterTab === 'trash' && trashedItems.length > 0 && (
        <div className="px-4 py-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 backdrop-blur-md border border-amber-200/80 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-200">
          垃圾桶中的卡片已被暂时移除。点击任意卡片翻转至背面，可选择「恢复」或「彻底删除（需二次确认）」。
        </div>
      )}

      {/* Cards Gallery (Cork/Kraft Mat in Looseleaf Theme) */}
      {visibleItems.length === 0 ? (
        <section
          className={`rounded-xl border border-dashed p-12 text-center ${
            isLooseleaf
              ? 'll-paper-card'
              : 'bg-white/88 dark:bg-[#131A26]/86 backdrop-blur-md border-slate-300 dark:border-slate-700'
          }`}
        >
          {isLooseleaf ? (
            <div className="flex justify-center">
              <LooseleafStickerSvg stickerId="stubby-think" size={68} />
            </div>
          ) : (
            <CalendarHeart className="w-8 h-8 mx-auto text-slate-400" />
          )}
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            {filterTab === 'trash' ? '垃圾桶为空' : '暂无符合条件的纪念日卡片'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {filterTab === 'trash'
              ? '被首次删除的卡片会先暂存到这里，防止误删。'
              : '点击下方按钮创建您的第一张纪念日或倒数日卡片，挑选专属材质、形状与 Looseleaf 贴纸。'}
          </p>
          {filterTab !== 'trash' && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {(hasTagFilters || searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    clearTagFilters();
                    setSearchQuery('');
                    setFilterTab('all');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span>清除筛选条件</span>
                </button>
              )}
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#df6b3c] hover:bg-[#cc5a2c] text-white text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>创建纪念卡片</span>
              </button>
            </div>
          )}
        </section>
      ) : (
        <div
          className={
            isLooseleaf
              ? 'll-cork-gallery rounded-2xl border border-[#8e887f]/45 dark:border-slate-800 p-5 sm:p-8 space-y-8'
              : 'space-y-8'
          }
        >
          {groupedSections.map((section) => {
            const isSectionCollapsed = Boolean(collapsedGroups[section.key]);
            const showGroupHeader =
              filterTab !== 'trash' && (groupBy !== 'none' || groupedSections.length > 1);

            return (
              <div key={section.key} className="space-y-4">
                {showGroupHeader && (
                  <div
                    className={`flex items-center justify-between gap-4 pb-2.5 border-b ${
                      isLooseleaf
                        ? 'border-[#2a2420]/15 dark:border-slate-700/70'
                        : 'border-slate-200/80 dark:border-slate-800/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroupCollapse(section.key)}
                      className="flex items-center gap-2.5 text-left group"
                    >
                      {isSectionCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      )}
                      <span
                        className={`text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:underline ${
                          isLooseleaf ? 'font-looseleaf' : ''
                        }`}
                      >
                        {section.title}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        · {section.subtitle}
                      </span>
                    </button>
                  </div>
                )}

                {!isSectionCollapsed && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-center">
                    <AnimatePresence mode="popLayout">
                      {section.items.map((item) => (
                        <AnniversaryCard
                          key={`${section.key}-${item.id}`}
                          item={item}
                          now={now}
                          timeZone={timeZone}
                          uiTheme={uiTheme}
                          isTrashView={filterTab === 'trash'}
                          isNewlyCreated={item.id === newlyCreatedId}
                          stickerEditMode={wallStickerDragMode}
                          onMoveSticker={handleMoveCardSticker}
                          onRemoveSticker={handleRemoveCardSticker}
                          onOpenStickerStudio={openStickerStudio}
                          onEdit={openEditModal}
                          onDelete={handleRequestDelete}
                          onRestore={onRestoreFromTrash}
                          onShare={(card) => setShareItem(card)}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Card Designer Modal (Content/Style + Stickers Tabs) */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? '编辑纪念日卡片' : '新建纪念日卡片'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
        >
          <div className="w-full max-w-4xl rounded-2xl bg-[#fbf8f1] dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                  {editingId ? '编辑纪念日 / 倒数日卡片' : '定制新的纪念日 / 倒数日卡片'}
                </h2>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditorSectionTab('style')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      editorSectionTab === 'style'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    内容与材质
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorSectionTab('stickers')}
                    className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      editorSectionTab === 'stickers'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Sticker className="w-3.5 h-3.5 text-[#df6b3c]" />
                    <span>贴纸徽章 ({draft.stickers?.length || 0})</span>
                  </button>
                </div>
              </div>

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
              {/* Left: Interactive Preview (Draggable stickers when in Stickers tab!) */}
              <div className="lg:col-span-5 ll-cork-gallery p-6 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800">
                <div className="w-full max-w-[320px]">
                  <AnniversaryCard
                    item={previewItem}
                    now={now}
                    timeZone={timeZone}
                    uiTheme={uiTheme}
                    previewOnly
                    stickerEditMode={editorSectionTab === 'stickers'}
                    forcedSide={editorSectionTab === 'stickers' ? editorStickerSide : null}
                    selectedStickerUid={editorSelectedStickerUid}
                    onSelectSticker={setEditorSelectedStickerUid}
                    onMoveSticker={handleMoveDraftSticker}
                    onRemoveSticker={(_cardId, uid) => handleRemoveDraftSticker(uid)}
                  />
                </div>
                <p className="mt-4 text-xs text-slate-700 dark:text-slate-300 text-center bg-white/75 dark:bg-slate-900/75 px-3 py-1.5 rounded-md">
                  {editorSectionTab === 'stickers'
                    ? '在预览卡片上直接拖动贴纸即可固定在任意位置'
                    : '实时预览 · 移动鼠标体验立体倾斜，点击翻转正反面'}
                </p>
              </div>

              {/* Right: Form / Sticker Picker */}
              <div className="lg:col-span-7 p-6 space-y-5 max-h-[75vh] overflow-y-auto bg-white dark:bg-[#131A26]">
                {editorSectionTab === 'stickers' ? (
                  <StickerPickerSection
                    stickers={draft.stickers || []}
                    activeSide={editorStickerSide}
                    selectedStickerUid={editorSelectedStickerUid}
                    onChangeSide={setEditorStickerSide}
                    onSelectSticker={setEditorSelectedStickerUid}
                    onAddSticker={handleAddDraftSticker}
                    onUpdateSticker={handleUpdateDraftSticker}
                    onRemoveSticker={handleRemoveDraftSticker}
                  />
                ) : (
                  <>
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

                    {/* Custom Tags Editor */}
                    <div>
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        自定义标签（用于自动分组与筛选）
                      </span>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="text"
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addTagToDraft(newTagInput);
                              setNewTagInput('');
                            }
                          }}
                          placeholder="输入自定义标签后按回车，如：周年纪念"
                          className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            addTagToDraft(newTagInput);
                            setNewTagInput('');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 whitespace-nowrap shrink-0"
                        >
                          + 添加标签
                        </button>
                      </div>

                      {/* Attached & Suggested Tags */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {allTagSuggestions.map((tag) => {
                          const selected = (draft.tags || []).includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleTagInDraft(tag)}
                              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                selected
                                  ? 'bg-[#df6b3c] text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                              }`}
                            >
                              <span>#{tag}</span>
                              {selected && (
                                <X
                                  className="w-3 h-3 ml-0.5"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeTagFromDraft(tag);
                                  }}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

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
                            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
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
                  </>
                )}

                {/* Footer Submit */}
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditorSectionTab((t) => (t === 'style' ? 'stickers' : 'style'))
                    }
                    className="text-xs text-[#2c4f9e] dark:text-sky-400 hover:underline font-medium"
                  >
                    {editorSectionTab === 'style'
                      ? '前往添加 Looseleaf 贴纸徽章 →'
                      : '← 返回调整文案与材质'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditorOpen(false)}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-[#df6b3c] hover:bg-[#cc5a2c] text-white text-xs font-medium"
                    >
                      {editingId ? '保存修改' : '保存卡片'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standalone Quick Sticker Studio Modal */}
      {studioItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="纪念卡片贴纸徽章工坊"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
        >
          <div className="w-full max-w-4xl rounded-2xl bg-[#fbf8f1] dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Sticker className="w-4 h-4 text-[#df6b3c]" />
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                  贴纸与印章装饰 — {studioItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStudioCardId(null)}
                aria-label="关闭贴纸工坊"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 ll-cork-gallery p-6 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800">
                <div className="w-full max-w-[320px]">
                  <AnniversaryCard
                    item={studioItem}
                    now={now}
                    timeZone={timeZone}
                    uiTheme={uiTheme}
                    previewOnly
                    stickerEditMode
                    forcedSide={studioSide}
                    selectedStickerUid={studioSelectedStickerUid}
                    onSelectSticker={setStudioSelectedStickerUid}
                    onMoveSticker={handleMoveCardSticker}
                    onRemoveSticker={handleRemoveCardSticker}
                  />
                </div>
                <p className="mt-4 text-xs text-slate-700 dark:text-slate-300 text-center bg-white/75 dark:bg-slate-900/75 px-3 py-1.5 rounded-md">
                  直接拖动贴纸可钉在卡片任意位置，所有改动自动实时保存
                </p>
              </div>

              <div className="lg:col-span-7 p-6 bg-white dark:bg-[#131A26] max-h-[75vh] overflow-y-auto space-y-5">
                <StickerPickerSection
                  stickers={studioItem.stickers || []}
                  activeSide={studioSide}
                  selectedStickerUid={studioSelectedStickerUid}
                  onChangeSide={setStudioSide}
                  onSelectSticker={setStudioSelectedStickerUid}
                  onAddSticker={handleAddStudioSticker}
                  onUpdateSticker={handleUpdateStudioSticker}
                  onRemoveSticker={(uid) => handleRemoveCardSticker(studioItem.id, uid)}
                />

                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStudioCardId(null)}
                    className="px-5 py-2 rounded-lg bg-[#2a2420] hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium"
                  >
                    完成贴纸装饰
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Secondary Confirmation Modal */}
      {confirmDeleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="确认彻底删除"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {confirmDeleteTarget.mode === 'empty-all'
                    ? `确认清空垃圾桶全部 ${trashedItems.length} 张卡片？`
                    : `确认彻底删除「${confirmDeleteTarget.item.title}」？`}
                </h3>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  彻底删除后数据将从本地永久清除，无法再次恢复。
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                取消保留
              </button>
              <button
                type="button"
                onClick={handleConfirmPermanentDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium"
              >
                确认彻底删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share / Export PNG & SVG Modal */}
      {shareItem && shareSvgPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="分享并导出纪念日卡片"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                分享与导出卡片 — {shareItem.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShareItem(null);
                  setShareFeedback(null);
                }}
                aria-label="关闭分享弹窗"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Live Export Vector Preview (also rendered safely via SVG Data URI image for crisp zero-HTML injection!) */}
              <div className="w-full rounded-xl bg-slate-100 dark:bg-[#0B0F17] p-5 flex items-center justify-center border border-slate-200/80 dark:border-slate-800">
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(shareSvgPreview)}`}
                  alt={`${shareItem.title} 矢量卡片预览`}
                  className="max-w-full max-h-[260px] h-auto object-contain"
                />
              </div>

              {shareFeedback && (
                <div className="px-3.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 text-center">
                  {shareFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleExportPNG}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-medium transition-colors"
                >
                  <ImageDown className="w-4 h-4" />
                  <span>导出 PNG 图片 (2x 高清)</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportSVG}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors"
                >
                  <FileCode2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  <span>导出 SVG 矢量图</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
