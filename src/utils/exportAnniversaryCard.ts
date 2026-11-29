import { LOOSELEAF_STICKER_MAP } from '../assets/looseleafStickers';
import { AnniversaryItem } from '../types/chronos';
import {
  computeAnniversaryMetrics,
  getContrastPalette,
  getNumberFontFamily,
  getShapeSvgPathNormalized,
} from './anniversary';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function scaleNormalizedPath(normalizedD: string, w: number, h: number): string {
  const tokens = normalizedD.trim().split(/\s+/);
  const out: string[] = [];
  let coordIndex = 0;
  for (const tok of tokens) {
    if (/^[MLQCZmlqcz]$/.test(tok)) {
      out.push(tok);
      coordIndex = 0;
    } else {
      const val = parseFloat(tok);
      if (!Number.isNaN(val)) {
        const scaled = coordIndex % 2 === 0 ? val * w : val * h;
        out.push(scaled.toFixed(2));
        coordIndex++;
      } else {
        out.push(tok);
      }
    }
  }
  return out.join(' ');
}

function buildStickersSvgLayer(
  item: AnniversaryItem,
  cardWidth: number,
  cardHeight: number
): string {
  const frontStickers = (item.stickers || []).filter((s) => s.side !== 'back');
  if (!frontStickers.length) return '';

  return frontStickers
    .map((stk) => {
      const asset = LOOSELEAF_STICKER_MAP[stk.stickerId];
      if (!asset) return '';
      const vb = asset.viewBox.split(/\s+/).map(Number);
      const vx = vb[0] || 0;
      const vy = vb[1] || 0;
      const vw = vb[2] || asset.w || 64;
      const vh = vb[3] || asset.h || 64;

      const cx = (stk.x / 100) * cardWidth;
      const cy = (stk.y / 100) * cardHeight;
      const aspect = asset.w / Math.max(1, asset.h);
      const baseScreenW = 58 * (aspect >= 1 ? Math.min(1.55, aspect) : 1);
      const scaleFactor = ((baseScreenW * 1.82) / vw) * stk.scale;

      return `<g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${stk.rotation}) scale(${scaleFactor.toFixed(
        4
      )}) translate(${(-vx - vw / 2).toFixed(2)}, ${(-vy - vh / 2).toFixed(2)})">${asset.body}</g>`;
    })
    .join('\n  ');
}

export function buildCardExportSvg(
  item: AnniversaryItem,
  now: Date,
  timeZone: string
): { svgString: string; width: number; height: number } {
  const metrics = computeAnniversaryMetrics(item, now, timeZone);
  const palette = getContrastPalette(item.bgColor);
  const numFont = getNumberFontFamily(item.numberFont);

  const isWide = item.cardShape === 'rounded';
  const isArch = item.cardShape === 'arch';
  const width = isWide ? 680 : isArch ? 520 : 600;
  const height = isWide ? 420 : isArch ? 620 : 600;
  const bleed = 28;
  const totalW = width + bleed * 2;
  const totalH = height + bleed * 2;

  const normalizedCustom = getShapeSvgPathNormalized(item.cardShape);
  let shapePathD = '';

  if (normalizedCustom) {
    shapePathD = scaleNormalizedPath(normalizedCustom, width, height);
  } else if (item.cardShape === 'circle') {
    const cx = width / 2;
    const cy = height / 2;
    const r = width / 2 - 12;
    shapePathD = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  } else if (item.cardShape === 'arch') {
    const r = (width - 24) / 2;
    const x0 = 12;
    const x1 = width - 12;
    const yTopArc = 12 + r;
    const yBot = height - 12;
    shapePathD = `M ${x0} ${yBot - 24} L ${x0} ${yTopArc} A ${r} ${r} 0 0 1 ${x1} ${yTopArc} L ${x1} ${yBot - 24} Q ${x1} ${yBot} ${x1 - 24} ${yBot} L ${x0 + 24} ${yBot} Q ${x0} ${yBot} ${x0} ${yBot - 24} Z`;
  } else {
    const r = item.cardShape === 'square' ? 24 : 30;
    const x0 = 12;
    const y0 = 12;
    const w = width - 24;
    const h = height - 24;
    shapePathD = `M ${x0 + r} ${y0} H ${x0 + w - r} Q ${x0 + w} ${y0} ${x0 + w} ${y0 + r} V ${y0 + h - r} Q ${x0 + w} ${y0 + h} ${x0 + w - r} ${y0 + h} H ${x0 + r} Q ${x0} ${y0 + h} ${x0} ${y0 + h - r} V ${y0 + r} Q ${x0} ${y0} ${x0 + r} ${y0} Z`;
  }

  let materialSvg = '';
  if (item.cardStyle === 'stamp') {
    materialSvg = `
      <path d="${shapePathD}" fill="none" stroke="${palette.border}" stroke-width="4" stroke-dasharray="10 8" transform="translate(${width * 0.04}, ${height * 0.04}) scale(0.92)" />
      <g opacity="0.22" transform="translate(${width - 135}, ${height - 135})">
        <circle cx="50" cy="50" r="42" fill="none" stroke="${palette.text}" stroke-width="2.5" stroke-dasharray="6 4"/>
        <circle cx="50" cy="50" r="28" fill="none" stroke="${palette.text}" stroke-width="1.2"/>
        <text x="50" y="54" text-anchor="middle" font-size="11" fill="${palette.text}" font-family="monospace">CHRONO</text>
      </g>
    `;
  } else if (item.cardStyle === 'ticket') {
    const lineY = height - 92;
    materialSvg = `
      <line x1="28" y1="${lineY}" x2="${width - 28}" y2="${lineY}" stroke="${palette.border}" stroke-width="2" stroke-dasharray="7 6" />
      <circle cx="12" cy="${height / 2}" r="18" fill="#0F172A" fill-opacity="0.18" />
      <circle cx="${width - 12}" cy="${height / 2}" r="18" fill="#0F172A" fill-opacity="0.18" />
      <text x="${width - 36}" y="${height - 42}" text-anchor="end" font-size="14" font-family="monospace" fill="${palette.muted}">NO.${escapeXml(item.id.slice(-4).toUpperCase())}</text>
    `;
  } else if (item.cardStyle === 'paper') {
    const lines = Array.from({ length: 12 }, (_, idx) => {
      const y = 76 + idx * 42;
      return `<line x1="20" y1="${y}" x2="${width - 20}" y2="${y}" stroke="${palette.border}" stroke-width="1" opacity="0.35"/>`;
    }).join('');
    materialSvg = `
      ${lines}
      <path d="${shapePathD}" fill="none" stroke="${palette.border}" stroke-width="2" transform="translate(${width * 0.03}, ${height * 0.03}) scale(0.94)" />
    `;
  } else if (item.cardStyle === 'metal') {
    materialSvg = `
      <defs>
        <linearGradient id="metalSheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/>
          <stop offset="45%" stop-color="#FFFFFF" stop-opacity="0.02"/>
          <stop offset="70%" stop-color="#000000" stop-opacity="0.12"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.16"/>
        </linearGradient>
      </defs>
      <path d="${shapePathD}" fill="url(#metalSheen)" />
    `;
  } else if (item.cardStyle === 'glass') {
    materialSvg = `
      <defs>
        <linearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32"/>
          <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.14"/>
        </linearGradient>
      </defs>
      <path d="${shapePathD}" fill="url(#glassSheen)" />
    `;
  }

  const isCentered = item.cardShape !== 'rounded';
  const textAnchor = isCentered ? 'middle' : 'start';
  const xPos = isCentered ? width / 2 : 52;
  const topY = item.cardShape === 'triangle' ? height * 0.34 : item.cardShape === 'heart' ? height * 0.25 : 72;
  const titleY = item.cardShape === 'triangle' ? height * 0.49 : item.cardShape === 'heart' ? height * 0.39 : height * 0.42;
  const numberY = item.cardShape === 'triangle' ? height * 0.71 : item.cardShape === 'heart' ? height * 0.59 : height * 0.64;
  const bottomY = item.cardShape === 'triangle' ? height * 0.83 : item.cardShape === 'heart' ? height * 0.72 : height - 44;

  const typeLabel = `${item.type === 'countdown' ? '倒数日' : '纪念日'}${
    item.repeatYearly ? ' · 每年重复' : ''
  }`;
  const daysDisplay = metrics.isToday ? '就是今天' : `${metrics.prefixLabel} ${metrics.daysValue} 天`;
  const bigNumText = metrics.isToday ? 'TODAY' : String(metrics.daysValue);
  const stickersLayer = buildStickersSvgLayer(item, width, height);

  const svgString = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="${-bleed} ${-bleed} ${totalW} ${totalH}">
  <defs>
    <clipPath id="cardClip">
      <path d="${shapePathD}" />
    </clipPath>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect x="0" y="0" width="${width}" height="${height}" fill="${escapeXml(item.bgColor)}" />
    ${materialSvg}
    <text x="${xPos}" y="${topY}" text-anchor="${textAnchor}" font-size="18" font-family="'Plus Jakarta Sans', 'PingFang SC', sans-serif" fill="${palette.muted}">
      ${escapeXml(typeLabel)} · ${escapeXml(metrics.effectiveDateStr)}
    </text>
    <text x="${xPos}" y="${titleY}" text-anchor="${textAnchor}" font-size="30" font-weight="700" font-family="'Outfit', 'PingFang SC', sans-serif" fill="${palette.text}">
      ${escapeXml(item.title)}
    </text>
    ${
      metrics.isToday
        ? `<text x="${xPos}" y="${numberY}" text-anchor="${textAnchor}" font-size="56" font-weight="700" font-family="${escapeXml(numFont)}" fill="${palette.text}">${escapeXml(daysDisplay)}</text>`
        : `<text x="${xPos}" y="${numberY}" text-anchor="${textAnchor}" font-size="108" font-weight="700" font-family="${escapeXml(numFont)}" fill="${palette.text}">
            <tspan font-size="22" font-weight="500" font-family="'PingFang SC', sans-serif" fill="${palette.muted}">${escapeXml(metrics.prefixLabel)} </tspan>${escapeXml(bigNumText)}<tspan font-size="22" font-weight="500" font-family="'PingFang SC', sans-serif" fill="${palette.muted}"> 天</tspan>
          </text>`
    }
    <text x="${xPos}" y="${bottomY}" text-anchor="${textAnchor}" font-size="17" font-family="'Plus Jakarta Sans', 'PingFang SC', sans-serif" fill="${palette.muted}">
      ${escapeXml(item.subtitle || `${metrics.weekdayZh} · ${metrics.breakdownText}`)}
    </text>
  </g>
  <path d="${shapePathD}" fill="none" stroke="${palette.border}" stroke-width="3" />
  ${stickersLayer}
</svg>`;

  return { svgString, width: totalW, height: totalH };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCardAsSVG(item: AnniversaryItem, now: Date, timeZone: string) {
  const { svgString } = buildCardExportSvg(item, now, timeZone);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const safeName = (item.title || 'chronoatlas_card').replace(/[^\w\u4e00-\u9fa5-]+/g, '_');
  downloadBlob(blob, `${safeName}.svg`);
}

export function exportCardAsPNG(
  item: AnniversaryItem,
  now: Date,
  timeZone: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const { svgString, width, height } = buildCardExportSvg(item, now, timeZone);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);

      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          reject(new Error('PNG conversion failed'));
          return;
        }
        const safeName = (item.title || 'chronoatlas_card').replace(/[^\w\u4e00-\u9fa5-]+/g, '_');
        downloadBlob(pngBlob, `${safeName}.png`);
        resolve();
      }, 'image/png');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG rendering failed'));
    };

    img.src = url;
  });
}
