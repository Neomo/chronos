import { FestivalItem } from '../types/chronos';

interface NagerPublicHoliday {
  date: string;
  localName: string;
  name: string;
  countryCode: string;
}

interface HolidayCnDay {
  name: string;
  date: string;
  isOffDay: boolean;
}

interface HolidayCnResponse {
  year: number;
  days?: HolidayCnDay[];
}

export interface FestivalFetchResult {
  year: number;
  festivals: FestivalItem[];
  apiSources: string[];
  fetchedAt: string;
}

const TRADITIONAL_LUNAR_SPECS: Array<{
  slug: string;
  name: string;
  englishName: string;
  lunarMonth: number;
  lunarDay: number;
  lunarLabel: string;
  customsSummary: string;
  presetColor: string;
  presetStyle: FestivalItem['presetStyle'];
  presetShape: FestivalItem['presetShape'];
  presetFont: FestivalItem['presetFont'];
  presetStickerId: string;
}> = [
  {
    slug: 'laba',
    name: '腊八节',
    englishName: 'Laba Festival',
    lunarMonth: 12,
    lunarDay: 8,
    lunarLabel: '农历腊月初八',
    customsSummary: '喝腊八粥、腌腊八蒜，辞旧迎新序幕开启。',
    presetColor: '#9A3412',
    presetStyle: 'paper',
    presetShape: 'rounded',
    presetFont: 'serif',
    presetStickerId: 'cupcake',
  },
  {
    slug: 'spring-festival',
    name: '春节',
    englishName: 'Spring Festival',
    lunarMonth: 1,
    lunarDay: 1,
    lunarLabel: '农历正月初一',
    customsSummary: '岁首团圆、贴春联、守岁拜年，一年中最隆重的传统佳节。',
    presetColor: '#881337',
    presetStyle: 'ticket',
    presetShape: 'rounded',
    presetFont: 'condensed',
    presetStickerId: 'fireworks',
  },
  {
    slug: 'lantern-festival',
    name: '元宵节',
    englishName: 'Lantern Festival',
    lunarMonth: 1,
    lunarDay: 15,
    lunarLabel: '农历正月十五',
    customsSummary: '赏花灯、猜灯谜、吃汤圆，新年第一个月圆之夜。',
    presetColor: '#B45309',
    presetStyle: 'stamp',
    presetShape: 'circle',
    presetFont: 'serif',
    presetStickerId: 'doodle-sparkle',
  },
  {
    slug: 'dragon-boat',
    name: '端午节',
    englishName: 'Dragon Boat Festival',
    lunarMonth: 5,
    lunarDay: 5,
    lunarLabel: '农历五月初五',
    customsSummary: '赛龙舟、食粽子、挂艾草菖蒲，仲夏安康祈福。',
    presetColor: '#14532D',
    presetStyle: 'stamp',
    presetShape: 'rounded',
    presetFont: 'geometric',
    presetStickerId: 'badge-best',
  },
  {
    slug: 'qixi',
    name: '七夕节',
    englishName: 'Qixi Festival',
    lunarMonth: 7,
    lunarDay: 7,
    lunarLabel: '农历七月初七',
    customsSummary: '乞巧观星、浪漫相约，中国传统情人节。',
    presetColor: '#4C1D95',
    presetStyle: 'glass',
    presetShape: 'heart',
    presetFont: 'handwritten',
    presetStickerId: 'doodle-heart',
  },
  {
    slug: 'mid-autumn',
    name: '中秋节',
    englishName: 'Mid-Autumn Festival',
    lunarMonth: 8,
    lunarDay: 15,
    lunarLabel: '农历八月十五',
    customsSummary: '赏明月、品月饼、桂花飘香，家人共叙团圆夜。',
    presetColor: '#1E3A8A',
    presetStyle: 'paper',
    presetShape: 'circle',
    presetFont: 'serif',
    presetStickerId: 'doodle-moon',
  },
  {
    slug: 'double-ninth',
    name: '重阳节',
    englishName: 'Double Ninth Festival',
    lunarMonth: 9,
    lunarDay: 9,
    lunarLabel: '农历九月初九',
    customsSummary: '登高望远、赏菊插茱萸、敬老祈寿的秋日佳节。',
    presetColor: '#0F766E',
    presetStyle: 'paper',
    presetShape: 'arch',
    presetFont: 'serif',
    presetStickerId: 'sunflower',
  },
];

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function addDaysToIso(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/**
 * Resolves lunar month/day occurrences inside a given Gregorian year
 * using the built-in Intl Chinese calendar.
 */
function findLunarDatesInYear(year: number): Map<string, string> {
  const result = new Map<string, string>();
  try {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
      timeZone: 'Asia/Shanghai',
      month: 'numeric',
      day: 'numeric',
    });

    const cursor = new Date(Date.UTC(year, 0, 1, 12, 0, 0));
    while (cursor.getUTCFullYear() === year) {
      const parts = fmt.formatToParts(cursor);
      let m = '';
      let d = '';
      for (const p of parts) {
        if (p.type === 'month') m = p.value;
        if (p.type === 'day') d = p.value;
      }
      // Skip leap months (e.g. "6bis") so primary lunar months match cleanly
      if (/^\d+$/.test(m) && /^\d+$/.test(d)) {
        const key = `${m}-${d}`;
        const iso = `${cursor.getUTCFullYear()}-${pad2(cursor.getUTCMonth() + 1)}-${pad2(
          cursor.getUTCDate()
        )}`;
        if (!result.has(key)) {
          result.set(key, iso);
        }
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  } catch {
    // Graceful fallback if Intl Chinese calendar isn't supported
  }
  return result;
}

/**
 * Astronomical solar-term estimation for Qingming (April 4-6) and Winter Solstice (Dec 21-22)
 * when not directly supplied by statutory API.
 */
function getQingmingIsoDate(year: number): string {
  const y = year % 100;
  const day = Math.floor(y * 0.2422 + 4.81) - Math.floor(y / 4);
  return `${year}-04-${pad2(day)}`;
}

function getWinterSolsticeIsoDate(year: number): string {
  const y = year % 100;
  const day = Math.floor(y * 0.2422 + 21.94) - Math.floor(y / 4);
  return `${year}-12-${pad2(day)}`;
}

function summarizeHolidaySpans(days: HolidayCnDay[]): Map<string, { daysCount: number; spanText: string; firstDate: string }> {
  const grouped = new Map<string, string[]>();
  for (const d of days) {
    if (!d.isOffDay) continue;
    const list = grouped.get(d.name) || [];
    list.push(d.date);
    grouped.set(d.name, list);
  }
  const summary = new Map<string, { daysCount: number; spanText: string; firstDate: string }>();
  for (const [name, dates] of grouped.entries()) {
    const sorted = [...dates].sort();
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const fParts = first.split('-');
    const lParts = last.split('-');
    const spanText =
      sorted.length === 1
        ? `放假 ${Number(fParts[1])}月${Number(fParts[2])}日`
        : `放假 ${Number(fParts[1])}月${Number(fParts[2])}日-${Number(lParts[1])}月${Number(lParts[2])}日（共${sorted.length}天）`;
    summary.set(name, {
      daysCount: sorted.length,
      spanText,
      firstDate: first,
    });
  }
  return summary;
}

async function fetchJsonWithTimeout<T>(url: string, signal?: AbortSignal, timeoutMs = 6500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const onParentAbort = () => controller.abort();
  signal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Fetches real public holiday data from Nager.Date and Holiday-CN APIs,
 * merges official statutory dates & holiday spans with traditional Chinese festivals.
 */
export async function fetchYearFestivals(
  year: number,
  signal?: AbortSignal
): Promise<FestivalFetchResult> {
  const nagerUrl = `https://date.nager.at/api/v3/PublicHolidays/${year}/CN`;
  const holidayCnUrl = `https://fastly.jsdelivr.net/gh/NateScarlet/holiday-cn@master/${year}.json`;

  const [nagerRes, holidayCnRes] = await Promise.allSettled([
    fetchJsonWithTimeout<NagerPublicHoliday[]>(nagerUrl, signal),
    fetchJsonWithTimeout<HolidayCnResponse>(holidayCnUrl, signal),
  ]);

  const apiSources: string[] = [];
  const nagerByLocalName = new Map<string, NagerPublicHoliday>();

  if (nagerRes.status === 'fulfilled' && Array.isArray(nagerRes.value)) {
    apiSources.push('Nager.Date Public Holidays API');
    for (const entry of nagerRes.value) {
      if (entry?.date && entry?.localName) {
        nagerByLocalName.set(entry.localName, entry);
      }
    }
  }

  let cnHolidaySpans = new Map<string, { daysCount: number; spanText: string; firstDate: string }>();
  if (holidayCnRes.status === 'fulfilled' && Array.isArray(holidayCnRes.value?.days)) {
    apiSources.push('Holiday-CN 国务院节假日 API');
    cnHolidaySpans = summarizeHolidaySpans(holidayCnRes.value.days);
  }

  if (apiSources.length === 0) {
    throw new Error('节假日接口暂时不可用，请检查网络连接后重试');
  }

  const lunarMap = findLunarDatesInYear(year);
  const festivals: FestivalItem[] = [];

  // 1. Core lunar traditional festivals (anchored to Nager API authoritative date first, then Intl Chinese calendar)
  let springFestivalDate: string | undefined;

  for (const spec of TRADITIONAL_LUNAR_SPECS) {
    const nagerMatch = nagerByLocalName.get(spec.name);
    const spanInfo = cnHolidaySpans.get(spec.name);
    const lunarDate = lunarMap.get(`${spec.lunarMonth}-${spec.lunarDay}`);
    const resolvedDate = nagerMatch?.date || lunarDate;

    if (!resolvedDate) continue;
    if (spec.slug === 'spring-festival') {
      springFestivalDate = resolvedDate;
    }

    const fromOfficialApi = Boolean(nagerMatch || spanInfo);
    festivals.push({
      key: `cn-festival-${year}-${spec.slug}`,
      year,
      name: spec.name,
      englishName: spec.englishName,
      date: resolvedDate,
      lunarLabel: spec.lunarLabel,
      category: 'traditional',
      isTraditional: true,
      holidayDays: spanInfo?.daysCount,
      holidaySpanText: spanInfo?.spanText,
      customsSummary: spec.customsSummary,
      sourceLabel: fromOfficialApi ? '官方节假日 API' : '传统农历同步',
      presetColor: spec.presetColor,
      presetStyle: spec.presetStyle,
      presetShape: spec.presetShape,
      presetFont: spec.presetFont,
      presetStickerId: spec.presetStickerId,
    });
  }

  // 2. Chinese New Year's Eve (除夕) anchored 1 day before API Spring Festival date
  if (springFestivalDate) {
    const eveDate = addDaysToIso(springFestivalDate, -1);
    const springSpan = cnHolidaySpans.get('春节');
    festivals.push({
      key: `cn-festival-${year}-chuxi`,
      year,
      name: '除夕',
      englishName: "Chinese New Year's Eve",
      date: eveDate,
      lunarLabel: '农历腊月岁除',
      category: 'traditional',
      isTraditional: true,
      holidayDays: springSpan?.daysCount,
      holidaySpanText: springSpan?.spanText,
      customsSummary: '全家团圆年夜饭、守岁迎春，旧岁至此夜而除。',
      sourceLabel: '官方春节基准推算',
      presetColor: '#9A3412',
      presetStyle: 'ticket',
      presetShape: 'rounded',
      presetFont: 'condensed',
      presetStickerId: 'stubby-celebrate',
    });
  }

  // 3. Qingming Festival (清明节 — both solar term & statutory holiday)
  const qingmingSpan = cnHolidaySpans.get('清明节');
  const qingmingNager = nagerByLocalName.get('清明节');
  const qingmingDate = qingmingNager?.date || getQingmingIsoDate(year);
  festivals.push({
    key: `cn-festival-${year}-qingming`,
    year,
    name: '清明节',
    englishName: 'Qingming Festival',
    date: qingmingDate,
    lunarLabel: '仲春节气 · 清明',
    category: 'traditional',
    isTraditional: true,
    holidayDays: qingmingSpan?.daysCount,
    holidaySpanText: qingmingSpan?.spanText,
    customsSummary: '踏青赏春、扫墓祭祖、插柳放风筝。',
    sourceLabel: qingmingSpan || qingmingNager ? '官方节假日 API' : '节气历法推算',
    presetColor: '#0F766E',
    presetStyle: 'paper',
    presetShape: 'rounded',
    presetFont: 'serif',
    presetStickerId: 'rainbow',
  });

  // 4. Winter Solstice (冬至 — traditional "冬至大如年")
  festivals.push({
    key: `cn-festival-${year}-dongzhi`,
    year,
    name: '冬至',
    englishName: 'Winter Solstice',
    date: getWinterSolsticeIsoDate(year),
    lunarLabel: '仲冬节气 · 冬至',
    category: 'traditional',
    isTraditional: true,
    customsSummary: '北吃饺子南吃汤圆，“冬至大如年”，白昼自此渐长。',
    sourceLabel: '二十四节气传统',
    presetColor: '#0F172A',
    presetStyle: 'minimal',
    presetShape: 'arch',
    presetFont: 'mono',
    presetStickerId: 'doodle-sun',
  });

  // 5. Remaining statutory public holidays from API (元旦、劳动节、国庆节)
  const statutorySpecs: Array<{
    slug: string;
    name: string;
    englishName: string;
    defaultDate: string;
    lunarLabel: string;
    customsSummary: string;
    presetColor: string;
    presetStickerId: string;
  }> = [
    {
      slug: 'new-year',
      name: '元旦',
      englishName: "New Year's Day",
      defaultDate: `${year}-01-01`,
      lunarLabel: '公历 1月1日',
      customsSummary: '公历新年伊始，万象更新，开启全新年度篇章。',
      presetColor: '#1E3A8A',
      presetStickerId: 'rocket',
    },
    {
      slug: 'labour-day',
      name: '劳动节',
      englishName: 'Labour Day',
      defaultDate: `${year}-05-01`,
      lunarLabel: '公历 5月1日',
      customsSummary: '五一国际劳动节，初夏出行与休整好时光。',
      presetColor: '#14532D',
      presetStickerId: 'badge-top',
    },
    {
      slug: 'national-day',
      name: '国庆节',
      englishName: 'National Day',
      defaultDate: `${year}-10-01`,
      lunarLabel: '公历 10月1日',
      customsSummary: '国庆黄金周，金秋长假与家国同庆时刻。',
      presetColor: '#881337',
      presetStickerId: 'badge-pick',
    },
  ];

  for (const st of statutorySpecs) {
    const nagerMatch = nagerByLocalName.get(st.name);
    const spanInfo = cnHolidaySpans.get(st.name);
    if (!nagerMatch && !spanInfo) continue;

    festivals.push({
      key: `cn-festival-${year}-${st.slug}`,
      year,
      name: st.name,
      englishName: st.englishName,
      date: nagerMatch?.date || spanInfo?.firstDate || st.defaultDate,
      lunarLabel: st.lunarLabel,
      category: 'statutory',
      isTraditional: false,
      holidayDays: spanInfo?.daysCount,
      holidaySpanText: spanInfo?.spanText,
      customsSummary: st.customsSummary,
      sourceLabel: '官方节假日 API',
      presetColor: st.presetColor,
      presetStyle: 'ticket',
      presetShape: 'rounded',
      presetFont: 'geometric',
      presetStickerId: st.presetStickerId,
    });
  }

  festivals.sort((a, b) => a.date.localeCompare(b.date));

  return {
    year,
    festivals,
    apiSources,
    fetchedAt: new Date().toISOString(),
  };
}
