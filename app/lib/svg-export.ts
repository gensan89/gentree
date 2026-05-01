// ============================================================================
// GenTree - SVG Export Utility
// ============================================================================
import type { TreeLayout, LayoutRect, LayoutLine } from './layout-engine';
import type { Person } from './types';

/**
 * Convert computed layout + member data into a standalone SVG string
 * suitable for print-quality vector output.
 */
export function renderTreeToSVG(
  layout: TreeLayout,
  members: Record<string, Person>,
  title: string = 'Phả Đồ Gia Tộc',
  templateSvg?: string
): string {
  const { nodes, lines, width, height } = layout;
  const padding = 60;
  const titleHeight = 80;
  const totalW = width + padding * 2;
  const totalH = height + padding * 2 + titleHeight;

  let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" 
     width="${totalW}" height="${totalH}" 
     viewBox="0 0 ${totalW} ${totalH}"
     style="font-family: 'Inter', 'Segoe UI', Arial, sans-serif;">
  <defs>
    <style>
      .node-male { fill: #1e293b; stroke: #334155; stroke-width: 1.5; rx: 8; }
      .node-female { fill: #4c1d95; stroke: #6d28d9; stroke-width: 1.5; rx: 8; }
      .node-unknown { fill: #374151; stroke: #4b5563; stroke-width: 1.5; rx: 8; }
      .node-deceased { opacity: 0.7; }
      .name-text { fill: white; font-size: 13px; font-weight: 600; }
      .info-text { fill: #94a3b8; font-size: 10px; }
      .line { stroke: #475569; stroke-width: 1.5; fill: none; }
      .spouse-line { stroke: #ec4899; stroke-width: 1.5; stroke-dasharray: 6,3; fill: none; }
      .title-text { fill: #1e293b; font-size: 28px; font-weight: 700; text-anchor: middle; }
      .subtitle-text { fill: #64748b; font-size: 14px; text-anchor: middle; }
    </style>
  </defs>
`;

  // Background
  svg += `  <rect width="100%" height="100%" fill="#f8fafc" />\n`;

  // Template background if provided
  if (templateSvg) {
    svg += `  <g transform="translate(0,0)">${templateSvg}</g>\n`;
  }

  // Title
  svg += `  <text class="title-text" x="${totalW / 2}" y="${padding + 30}">${escapeXml(title)}</text>\n`;

  const offsetX = padding;
  const offsetY = padding + titleHeight;

  // Lines
  lines.forEach((line) => {
    const cls = line.type === 'spouse' ? 'spouse-line' : 'line';
    svg += `  <line class="${cls}" x1="${line.x1 + offsetX}" y1="${line.y1 + offsetY}" x2="${line.x2 + offsetX}" y2="${line.y2 + offsetY}" />\n`;
  });

  // Nodes
  nodes.forEach((node) => {
    const person = members[node.personId];
    if (!person) return;

    const x = node.x + offsetX;
    const y = node.y + offsetY;
    const genderClass = person.gender === 'female' ? 'node-female' : person.gender === 'male' ? 'node-male' : 'node-unknown';
    const deceasedClass = !person.isAlive ? ' node-deceased' : '';

    svg += `  <g transform="translate(${x},${y})">
    <rect class="${genderClass}${deceasedClass}" width="${node.w}" height="${node.h}" rx="8" />
    <text class="name-text" x="${node.w / 2}" y="28" text-anchor="middle">${escapeXml(person.fullName || 'Chưa đặt tên')}</text>
    <text class="info-text" x="${node.w / 2}" y="46" text-anchor="middle">${escapeXml(person.alias || (person.isAlive ? 'Còn sống' : 'Đã mất'))}</text>
    <text class="info-text" x="${node.w / 2}" y="60" text-anchor="middle">Đời ${person.generation}</text>
  </g>\n`;
  });

  svg += `</svg>`;
  return svg;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Download SVG string as a file
 */
export function downloadSVG(svgContent: string, filename: string = 'pha-do.svg') {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Download JSON string as a file
 */
export function downloadJSON(jsonContent: string, filename: string = 'gia-pha.json') {
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
