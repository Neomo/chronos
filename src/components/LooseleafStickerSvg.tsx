import React, { useMemo } from 'react';
import { LOOSELEAF_STICKER_MAP } from '../assets/looseleafStickers';

interface ParsedNode {
  tag: 'g' | 'path';
  attrs: Record<string, string>;
  children: ParsedNode[];
}

const NODE_CACHE = new Map<string, ParsedNode[]>();

function parseAttrs(attrString: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z-]+)="([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrString)) !== null) {
    out[m[1]] = m[2];
  }
  return out;
}

function parseSvgBody(body: string): ParsedNode[] {
  const root: ParsedNode[] = [];
  const stack: ParsedNode[][] = [root];
  const tokenRe = /<(\/?)(g|path)([^>]*?)(\/?)>/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(body)) !== null) {
    const [, closingSlash, tagName, attrRaw, selfClosing] = match;
    const tag = tagName as 'g' | 'path';
    if (closingSlash === '/') {
      if (stack.length > 1) stack.pop();
    } else {
      const node: ParsedNode = {
        tag,
        attrs: parseAttrs(attrRaw),
        children: [],
      };
      stack[stack.length - 1].push(node);
      if (tag === 'g' && selfClosing !== '/') {
        stack.push(node.children);
      }
    }
  }
  return root;
}

function getParsedStickerNodes(stickerId: string, body: string): ParsedNode[] {
  const hit = NODE_CACHE.get(stickerId);
  if (hit) return hit;
  const parsed = parseSvgBody(body);
  NODE_CACHE.set(stickerId, parsed);
  return parsed;
}

function parseInlineStyle(raw?: string): React.CSSProperties | undefined {
  if (!raw) return undefined;
  const style: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k === 'mix-blend-mode') {
      style.mixBlendMode = v;
    }
  }
  return Object.keys(style).length ? (style as React.CSSProperties) : undefined;
}

function renderNodes(nodes: ParsedNode[], keyPrefix: string): React.ReactNode {
  return nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;
    const a = node.attrs;
    const commonProps = {
      transform: a.transform,
      opacity: a.opacity,
      fill: a.fill,
      fillOpacity: a['fill-opacity'],
      fillRule: a['fill-rule'] as 'nonzero' | 'evenodd' | undefined,
      stroke: a.stroke,
      strokeWidth: a['stroke-width'],
      strokeLinejoin: a['stroke-linejoin'] as 'miter' | 'round' | 'bevel' | undefined,
      strokeLinecap: a['stroke-linecap'] as 'butt' | 'round' | 'square' | undefined,
      style: parseInlineStyle(a.style),
    };

    if (node.tag === 'path') {
      return <path key={key} d={a.d || ''} {...commonProps} />;
    }

    return (
      <g key={key} {...commonProps}>
        {renderNodes(node.children, key)}
      </g>
    );
  });
}

interface LooseleafStickerSvgProps {
  stickerId: string;
  size?: number;
  className?: string;
  withDropShadow?: boolean;
}

export const LooseleafStickerSvg: React.FC<LooseleafStickerSvgProps> = ({
  stickerId,
  size = 56,
  className = '',
  withDropShadow = true,
}) => {
  const asset = LOOSELEAF_STICKER_MAP[stickerId];

  const nodes = useMemo(() => {
    if (!asset) return [];
    return getParsedStickerNodes(asset.id, asset.body);
  }, [asset]);

  if (!asset) return null;

  const aspect = asset.w / Math.max(1, asset.h);
  const renderWidth = aspect >= 1 ? size * Math.min(1.55, aspect) : size;
  const renderHeight = aspect >= 1 ? renderWidth / aspect : size / Math.max(0.6, aspect);

  return (
    <svg
      viewBox={asset.viewBox}
      width={renderWidth}
      height={renderHeight}
      className={className}
      style={
        withDropShadow
          ? {
              filter:
                'drop-shadow(0 1px 0.8px rgba(58,44,30,0.28)) drop-shadow(0 3px 4px rgba(58,44,30,0.18))',
            }
          : undefined
      }
      aria-label={asset.label}
    >
      {renderNodes(nodes, asset.id)}
    </svg>
  );
};
