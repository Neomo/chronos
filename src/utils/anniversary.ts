import {
  AnniversaryGroupBy,
  AnniversaryItem,
  AnniversarySortBy,
  CardMaterialStyle,
  CardShapeType,
  FestivalItem,
  NumberFontType,
} from '../types/chronos';
import { getZonedDateParts } from './chronos';

export const SUGGESTED_TAGS: string[] = [
  '传统节日',
  '家人团聚',
  '旅行纪行',
  '工作成长',
  '生日庆祝',
  '学习目标',
  '生活仪式',
];

export const PRESET_CARD_COLORS: { hex: string; name: string }[] = [
  { hex: '#F8FAFC', name: '云白素笺' },
  { hex: '#0F172A', name: '玄石深墨' },
  { hex: '#1E3A8A', name: '群青深蓝' },
  { hex: '#0F766E', name: '松石青黛' },
  { hex: '#9A3412', name: '焦糖陶土' },
  { hex: '#B45309', name: '琥珀暖金' },
  { hex: '#881337', name: '绛梅酒红' },
  { hex: '#4C1D95', name: '暮山紫韵' },
  { hex: '#14532D', name: '森野墨绿' },
];

export const CARD_MATERIALS: { id: CardMaterialStyle; label: string; desc: string }[] = [
  { id: 'stamp', label: '复古邮票', desc: '齿孔邮戳边框' },
  { id: 'ticket', label: '纪念门票', desc: '虚线撕票与侧切口' },
  { id: 'paper', label: '手账信笺', desc: '微格横线双框纸感' },
  { id: 'glass', label: '磨砂琉璃', desc: '半透高光质感' },
  { id: 'metal', label: '拉丝铭牌', desc: '金属光泽与角钉' },
  { id: 'minimal', label: '极简画框', desc: '纯粹留白几何' },
];

export const CARD_SHAPES: { id: CardShapeType; label: string }[] = [
  { id: 'rounded', label: '圆角矩形' },
  { id: 'square', label: '正方卡片' },
  { id: 'circle', label: '圆形徽章' },
  { id: 'arch', label: '拱门卡片' },
  { id: 'sun', label: '☀️ 太阳光芒' },
  { id: 'triangle', label: '▲ 几何三角' },
  { id: 'heart', label: '♥ 纪念爱心' },
];

export function buildSunPathNormalized(rays = 16, outerR = 0.495, innerR = 0.41): string {
  const cx = 0.5;
  const cy = 0.5;
  const total = rays * 2;
  const cmds: string[] = [];
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI) / rays - Math.PI / 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const x = cx + rad * Math.cos(angle);
    const y = cy + rad * Math.sin(angle);
    cmds.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(4)} ${y.toFixed(4)}`);
  }
  cmds.push('Z');
  return cmds.join(' ');
}

export function getShapeSvgPathNormalized(shape: CardShapeType): string | null {
  if (shape === 'sun') {
    return buildSunPathNormalized(16, 0.495, 0.415);
  }
  if (shape === 'triangle') {
    return 'M 0.455 0.068 Q 0.500 0.015 0.545 0.068 L 0.945 0.845 Q 0.980 0.915 0.900 0.915 L 0.100 0.915 Q 0.020 0.915 0.055 0.845 Z';
  }
  if (shape === 'heart') {
    return 'M 0.500 0.910 C 0.150 0.690 0.030 0.460 0.030 0.290 C 0.030 0.130 0.160 0.045 0.300 0.045 C 0.395 0.045 0.468 0.105 0.500 0.175 C 0.532 0.105 0.605 0.045 0.700 0.045 C 0.840 0.045 0.970 0.130 0.970 0.290 C 0.970 0.460 0.850 0.690 0.500 0.910 Z';
  }
  return null;
}

export const NUMBER_FONTS: { id: NumberFontType; label: string; fontFamily: string }[] = [
  { id: 'geometric', label: '几何现代', fontFamily: "'Outfit', sans-serif" },
  { id: 'mono', label: '精密等宽', fontFamily: "'JetBrains Mono', monospace" },
  { id: 'serif', label: '典雅衬线', fontFamily: "'Playfair Display', Georgia, serif" },
  { id: 'condensed', label: '海报窄体', fontFamily: "'Bebas Neue', sans-serif" },
  { id: 'handwritten', label: '随笔手写', fontFamily: "'Caveat', cursive" },
  { id: 'avantgarde', label: '先锋艺术', fontFamily: "'Syne', sans-serif" },
];

export function getNumberFontFamily(font: NumberFontType): string {
  return NUMBER_FONTS.find((f) => f.id === font)?.fontFamily || "'Outfit', sans-serif";
}

export function getContrastPalette(hexColor: string): {
  isLightBg: boolean;
  text: string;
  muted: string;
  border: string;
  subtleBg: string;
} {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hexColor) ? hexColor : '#0F172A';
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  const isLightBg = luminance > 0.42;

  return isLightBg
    ? {
        isLightBg: true,
        text: '#0F172A',
        muted: 'rgba(15, 23, 42, 0.68)',
        border: 'rgba(15, 23, 42, 0.22)',
        subtleBg: 'rgba(15, 23, 42, 0.06)',
      }
    : {
        isLightBg: false,
        text: '#F8FAFC',
        muted: 'rgba(248, 250, 252, 0.74)',
        border: 'rgba(248, 250, 252, 0.28)',
        subtleBg: 'rgba(248, 250, 252, 0.12)',
      };
}

export interface AnniversaryComputed {
  daysValue: number;
  signedDiffDays: number; // targetUtc - todayUtc in days (positive = future, 0 = today, negative = past)
  prefixLabel: string; // "还有" | "已经" | "已过" | "就是今天"
  isToday: boolean;
  effectiveDateStr: string;
  weekdayZh: string;
  breakdownText: string;
}

const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

export function computeAnniversaryMetrics(
  item: AnniversaryItem,
  now: Date,
  timeZone: string
): AnniversaryComputed {
  const todayParts = getZonedDateParts(now, timeZone);
  const todayUtc = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day);

  const [yStr, mStr, dStr] = item.date.split('-');
  const origYear = Number(yStr) || todayParts.year;
  const origMonth = Number(mStr) || 1;
  const origDay = Number(dStr) || 1;

  let targetUtc = Date.UTC(origYear, origMonth - 1, origDay);
  let effectiveYear = origYear;

  if (item.type === 'countdown' && item.repeatYearly) {
    let candidate = Date.UTC(todayParts.year, origMonth - 1, origDay);
    effectiveYear = todayParts.year;
    if (candidate < todayUtc) {
      effectiveYear = todayParts.year + 1;
      candidate = Date.UTC(effectiveYear, origMonth - 1, origDay);
    }
    targetUtc = candidate;
  }

  const diffDays = Math.round((targetUtc - todayUtc) / 86400000);
  const absDays = Math.abs(diffDays);

  let prefixLabel = '';
  const isToday = diffDays === 0;

  if (isToday) {
    prefixLabel = '就是今天';
  } else if (item.type === 'countdown') {
    prefixLabel = diffDays > 0 ? '还有' : '已过去';
  } else {
    prefixLabel = diffDays <= 0 ? '已经' : '距离开始';
  }

  const effectiveDateObj = new Date(targetUtc);
  const weekdayZh = WEEKDAYS_ZH[effectiveDateObj.getUTCDay()];
  const effectiveDateStr = `${effectiveYear}-${origMonth.toString().padStart(2, '0')}-${origDay
    .toString()
    .padStart(2, '0')}`;

  // Human calendar breakdown (years / months / days or weeks / days)
  let breakdownText = '';
  if (isToday) {
    breakdownText = '纪念时刻就在此刻';
  } else if (absDays >= 365) {
    const startUtc = Math.min(todayUtc, targetUtc);
    const endUtc = Math.max(todayUtc, targetUtc);
    const s = new Date(startUtc);
    const e = new Date(endUtc);
    let years = e.getUTCFullYear() - s.getUTCFullYear();
    let months = e.getUTCMonth() - s.getUTCMonth();
    let days = e.getUTCDate() - s.getUTCDate();
    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), 0)).getUTCDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const parts: string[] = [];
    if (years > 0) parts.push(`${years} 年`);
    if (months > 0) parts.push(`${months} 个月`);
    if (days > 0) parts.push(`${days} 天`);
    breakdownText = `合 ${parts.join(' ')}`;
  } else if (absDays >= 7) {
    const weeks = Math.floor(absDays / 7);
    const remDays = absDays % 7;
    breakdownText = remDays > 0 ? `合 ${weeks} 周 ${remDays} 天` : `整 ${weeks} 周`;
  } else {
    breakdownText = `仅 ${absDays} 天`;
  }

  return {
    daysValue: absDays,
    signedDiffDays: diffDays,
    prefixLabel,
    isToday,
    effectiveDateStr,
    weekdayZh,
    breakdownText,
  };
}

export function sortAnniversaries(
  list: AnniversaryItem[],
  sortBy: AnniversarySortBy,
  now: Date,
  timeZone: string,
  prioritizeId?: string | null
): AnniversaryItem[] {
  return [...list].sort((a, b) => {
    if (prioritizeId) {
      if (a.id === prioritizeId) return -1;
      if (b.id === prioritizeId) return 1;
    }

    if (sortBy === 'newest') {
      return b.createdAt.localeCompare(a.createdAt);
    }

    const ma = computeAnniversaryMetrics(a, now, timeZone);
    const mb = computeAnniversaryMetrics(b, now, timeZone);

    if (sortBy === 'date-asc') {
      const cmp = ma.effectiveDateStr.localeCompare(mb.effectiveDateStr);
      return cmp !== 0 ? cmp : a.title.localeCompare(b.title);
    }

    if (sortBy === 'date-desc') {
      const cmp = mb.effectiveDateStr.localeCompare(ma.effectiveDateStr);
      return cmp !== 0 ? cmp : a.title.localeCompare(b.title);
    }

    // 'nearest': prioritize today / upcoming nearest first, or closest absolute day distance
    const aUpcoming = ma.signedDiffDays >= 0;
    const bUpcoming = mb.signedDiffDays >= 0;
    if (aUpcoming !== bUpcoming) {
      return aUpcoming ? -1 : 1;
    }
    return ma.daysValue - mb.daysValue;
  });
}

export interface AnniversaryGroupSection {
  key: string;
  title: string;
  subtitle: string;
  items: AnniversaryItem[];
}

export function groupAnniversaries(
  list: AnniversaryItem[],
  groupBy: AnniversaryGroupBy,
  now: Date,
  timeZone: string
): AnniversaryGroupSection[] {
  if (groupBy === 'none') {
    return [
      {
        key: 'all',
        title: '全部卡片',
        subtitle: `共 ${list.length} 张`,
        items: list,
      },
    ];
  }

  if (groupBy === 'time') {
    const buckets: Record<
      'today' | 'week' | 'month' | 'future' | 'past',
      AnniversaryItem[]
    > = {
      today: [],
      week: [],
      month: [],
      future: [],
      past: [],
    };

    for (const item of list) {
      const m = computeAnniversaryMetrics(item, now, timeZone);
      if (m.signedDiffDays === 0) {
        buckets.today.push(item);
      } else if (m.signedDiffDays > 0 && m.signedDiffDays <= 7) {
        buckets.week.push(item);
      } else if (m.signedDiffDays > 7 && m.signedDiffDays <= 30) {
        buckets.month.push(item);
      } else if (m.signedDiffDays > 30) {
        buckets.future.push(item);
      } else {
        buckets.past.push(item);
      }
    }

    const defs: Array<{
      key: keyof typeof buckets;
      title: string;
      subtitle: string;
    }> = [
      { key: 'today', title: '今日此刻', subtitle: '就在今天发生的节点' },
      { key: 'week', title: '7 天内即将到来', subtitle: '未来一周重点日程' },
      { key: 'month', title: '30 天内近期倒数', subtitle: '本月内即将抵达' },
      { key: 'future', title: '后续远期规划', subtitle: '30 天以后的目标与节庆' },
      { key: 'past', title: '历史纪念与已度过节点', subtitle: '累计天数记录与往期日程' },
    ];

    return defs
      .filter((d) => buckets[d.key].length > 0)
      .map((d) => ({
        key: `time-${d.key}`,
        title: d.title,
        subtitle: `${d.subtitle} · ${buckets[d.key].length} 张`,
        items: buckets[d.key],
      }));
  }

  // groupBy === 'tag'
  const tagMap = new Map<string, AnniversaryItem[]>();
  const untagged: AnniversaryItem[] = [];

  for (const item of list) {
    const cleanTags = (item.tags || []).map((t) => t.trim()).filter(Boolean);
    if (cleanTags.length === 0) {
      untagged.push(item);
      continue;
    }
    const seen = new Set<string>();
    for (const tag of cleanTags) {
      if (seen.has(tag)) continue;
      seen.add(tag);
      const arr = tagMap.get(tag) || [];
      arr.push(item);
      tagMap.set(tag, arr);
    }
  }

  const orderedTags = Array.from(tagMap.keys()).sort((a, b) => {
    const countDiff = (tagMap.get(b)?.length || 0) - (tagMap.get(a)?.length || 0);
    return countDiff !== 0 ? countDiff : a.localeCompare(b, 'zh-CN');
  });

  const sections: AnniversaryGroupSection[] = orderedTags.map((tag) => {
    const groupItems = tagMap.get(tag) || [];
    return {
      key: `tag-${tag}`,
      title: `#${tag}`,
      subtitle: `自定义标签分组 · ${groupItems.length} 张`,
      items: groupItems,
    };
  });

  if (untagged.length > 0) {
    sections.push({
      key: 'tag-untagged',
      title: '未分类标签',
      subtitle: `尚未设置标签 · ${untagged.length} 张`,
      items: untagged,
    });
  }

  return sections;
}

export function createAnniversaryFromFestival(
  festival: FestivalItem
): Omit<AnniversaryItem, 'id' | 'createdAt'> {
  const subtitle = festival.holidaySpanText
    ? `${festival.lunarLabel} · ${festival.holidaySpanText}`
    : `${festival.lunarLabel} · ${festival.englishName}`;

  const details = [
    `${festival.year}年${festival.name}（${festival.date}）`,
    festival.holidaySpanText ? `假期安排：${festival.holidaySpanText}` : null,
    `节日习俗：${festival.customsSummary}`,
    `数据来源：${festival.sourceLabel}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    title: `${festival.year} · ${festival.name}`,
    date: festival.date,
    type: 'countdown',
    repeatYearly: false,
    subtitle,
    details,
    tags: festival.isTraditional ? ['传统节日'] : ['法定假日'],
    festivalKey: festival.key,
    bgColor: festival.presetColor,
    cardStyle: festival.presetStyle,
    cardShape: festival.presetShape,
    numberFont: festival.presetFont,
    stickers: [
      {
        uid: `stk-fest-${festival.key}`,
        stickerId: festival.presetStickerId,
        x: 84,
        y: 22,
        scale: 0.95,
        rotation: 8,
        side: 'front',
      },
    ],
  };
}

export const DEFAULT_ANNIVERSARIES: AnniversaryItem[] = [
  {
    id: 'ann-1',
    title: '农历新年团聚倒数',
    date: '2027-02-06',
    type: 'countdown',
    repeatYearly: false,
    subtitle: '岁末归途 · 家人团圆',
    details: '提前两周预订返程车票，整理年度照片集锦，给父母准备实用保暖礼物，把工作收尾在节前三天完成。',
    tags: ['家人团聚', '传统节日'],
    festivalKey: 'cn-festival-2027-spring-festival',
    bgColor: '#881337',
    cardStyle: 'ticket',
    cardShape: 'rounded',
    numberFont: 'condensed',
    stickers: [
      { uid: 'stk-d1-a', stickerId: 'fireworks', x: 85, y: 24, scale: 1.05, rotation: 8, side: 'front' },
      { uid: 'stk-d1-b', stickerId: 'badge-pick', x: 16, y: 82, scale: 0.85, rotation: -8, side: 'front' },
    ],
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'ann-2',
    title: '京都红叶季启程日',
    date: '2025-11-18',
    type: 'anniversary',
    repeatYearly: false,
    subtitle: '清水寺 · 岚山秋色纪行',
    details: '清晨六点穿过三年坂石阶，阳光刚好落在木格窗上。那天拍下了最喜欢的一卷胶片，也决定每年留一段慢下来的旅途。',
    tags: ['旅行纪行', '生活仪式'],
    bgColor: '#F8FAFC',
    cardStyle: 'stamp',
    cardShape: 'square',
    numberFont: 'serif',
    stickers: [
      { uid: 'stk-d2-a', stickerId: 'stamp-approved', x: 74, y: 17, scale: 0.92, rotation: -6, side: 'front' },
      { uid: 'stk-d2-b', stickerId: 'doodle-sun', x: 16, y: 84, scale: 0.9, rotation: -10, side: 'front' },
    ],
    createdAt: '2026-11-02T09:00:00.000Z',
  },
  {
    id: 'ann-3',
    title: '独立工作室成立纪念',
    date: '2024-05-12',
    type: 'anniversary',
    repeatYearly: false,
    subtitle: '从零出发 · 持续创造',
    details: '从第一行代码与第一张草图开始，坚持做自己真正热爱且能长期打磨的作品。保持好奇，保持专注与克制。',
    tags: ['工作成长'],
    bgColor: '#1E3A8A',
    cardStyle: 'metal',
    cardShape: 'circle',
    numberFont: 'mono',
    stickers: [
      { uid: 'stk-d3-a', stickerId: 'rocket', x: 82, y: 22, scale: 0.9, rotation: 10, side: 'front' },
      { uid: 'stk-d3-b', stickerId: 'badge-top', x: 20, y: 82, scale: 0.85, rotation: -8, side: 'front' },
    ],
    createdAt: '2026-11-03T10:00:00.000Z',
  },
  {
    id: 'ann-4',
    title: '重要生日庆祝',
    date: '2026-12-24',
    type: 'countdown',
    repeatYearly: true,
    subtitle: '每年循环 · 烛光晚餐',
    details: '提前一周预订临窗座位，手写一张纪念明信片。无论多忙，这一晚留给最亲近的人与安静的仪式感。',
    tags: ['生日庆祝', '家人团聚'],
    bgColor: '#0F766E',
    cardStyle: 'paper',
    cardShape: 'arch',
    numberFont: 'handwritten',
    stickers: [
      { uid: 'stk-d4-a', stickerId: 'cake-slice', x: 79, y: 22, scale: 0.95, rotation: 6, side: 'front' },
      { uid: 'stk-d4-b', stickerId: 'stubby-celebrate', x: 21, y: 82, scale: 0.85, rotation: -9, side: 'front' },
    ],
    createdAt: '2026-11-04T11:00:00.000Z',
  },
];
