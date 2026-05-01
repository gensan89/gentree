// ============================================================================
// GenTree - Layout Engine (Top-Down Tree Algorithm)
// ============================================================================
import type { Person, SpouseRelation } from './types';

export interface LayoutRect {
  personId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  gen: number;
  isSpouse: boolean;
  spouseOfId?: string;
}

export interface LayoutLine {
  x1: number; y1: number;
  x2: number; y2: number;
  type: 'parent-child' | 'spouse' | 'bracket';
}

export interface TreeLayout {
  nodes: LayoutRect[];
  lines: LayoutLine[];
  width: number;
  height: number;
}

export interface LayoutConfig {
  nodeW: number;
  nodeH: number;
  hGap: number;
  vGap: number;
  spouseGap: number;
}

const DEFAULT_CONFIG: LayoutConfig = {
  nodeW: 160,
  nodeH: 72,
  hGap: 32,
  vGap: 80,
  spouseGap: 12,
};

/**
 * Compute full tree layout from root down.
 */
export function computeTreeLayout(
  members: Record<string, Person>,
  spouseRelations: SpouseRelation[],
  rootId: string | null,
  config: Partial<LayoutConfig> = {}
): TreeLayout {
  const { nodeW, nodeH, hGap, vGap, spouseGap } = { ...DEFAULT_CONFIG, ...config };
  if (!rootId || !members[rootId]) {
    return { nodes: [], lines: [], width: 0, height: 0 };
  }

  const nodes: LayoutRect[] = [];
  const lines: LayoutLine[] = [];
  const visited = new Set<string>();

  // Calculate subtree width
  function subtreeWidth(pid: string): number {
    if (visited.has(pid)) return nodeW;
    visited.add(pid);

    const person = members[pid];
    if (!person) return nodeW;

    // Width of this person + spouses
    const spouses = person.spouseIds.filter(sid => members[sid] && !members[sid].spouseOfId || members[sid]?.spouseOfId === pid);
    const selfWidth = nodeW + spouses.length * (nodeW + spouseGap);

    // Width of all children
    const children = person.childrenIds.filter(cid => members[cid]);
    if (children.length === 0) return selfWidth;

    let childrenTotalWidth = 0;
    children.forEach((cid, i) => {
      childrenTotalWidth += subtreeWidth(cid);
      if (i < children.length - 1) childrenTotalWidth += hGap;
    });

    return Math.max(selfWidth, childrenTotalWidth);
  }

  // Reset visited for actual layout
  visited.clear();

  function layoutSubtree(pid: string, startX: number, depth: number): number {
    if (visited.has(pid)) return startX;
    visited.add(pid);

    const person = members[pid];
    if (!person) return startX;

    const y = depth * (nodeH + vGap);

    // Get spouses for this person (only ones where spouseOfId === pid or are linked)
    const spouses = person.spouseIds
      .filter(sid => members[sid])
      .map(sid => members[sid]);

    // Get children
    const children = person.childrenIds.filter(cid => members[cid]);

    // Calculate children total width
    const childWidths: number[] = [];
    let childrenTotalWidth = 0;
    const savedVisited = new Set(visited);
    
    children.forEach((cid, i) => {
      const w = subtreeWidth(cid);
      childWidths.push(w);
      childrenTotalWidth += w;
      if (i < children.length - 1) childrenTotalWidth += hGap;
    });

    // Restore visited state completely (subtreeWidth was just for measurement)
    visited.clear();
    savedVisited.forEach(v => visited.add(v));
    // But keep current person visited
    visited.add(pid);

    // Self + spouses width
    const selfGroupWidth = nodeW + spouses.length * (nodeW + spouseGap);
    const totalWidth = Math.max(selfGroupWidth, childrenTotalWidth);

    // Center the person + spouse group within totalWidth
    const groupStartX = startX + (totalWidth - selfGroupWidth) / 2;

    // Place person
    const personNode: LayoutRect = {
      personId: pid,
      x: groupStartX,
      y,
      w: nodeW,
      h: nodeH,
      gen: depth,
      isSpouse: false,
    };
    nodes.push(personNode);

    // Place spouses
    spouses.forEach((spouse, i) => {
      const sx = groupStartX + (i + 1) * (nodeW + spouseGap);
      const spouseNode: LayoutRect = {
        personId: spouse.id,
        x: sx,
        y,
        w: nodeW,
        h: nodeH,
        gen: depth,
        isSpouse: true,
        spouseOfId: pid,
      };
      nodes.push(spouseNode);
      visited.add(spouse.id);

      // Spouse connection line
      lines.push({
        x1: groupStartX + nodeW,
        y1: y + nodeH / 2,
        x2: sx,
        y2: y + nodeH / 2,
        type: 'spouse',
      });
    });

    // Center point of the parent group for child lines
    const parentCenterX = groupStartX + selfGroupWidth / 2;
    const parentBottomY = y + nodeH;

    // Layout children
    if (children.length > 0) {
      const childrenStartX = startX + (totalWidth - childrenTotalWidth) / 2;
      let cx = childrenStartX;
      const childCenters: number[] = [];

      children.forEach((cid, i) => {
        const w = childWidths[i];
        layoutSubtree(cid, cx, depth + 1);
        childCenters.push(cx + w / 2);
        cx += w + hGap;
      });

      // Draw bracket lines
      const bracketY = parentBottomY + vGap * 0.35;

      // Vertical line from parent bottom to bracket
      lines.push({
        x1: parentCenterX,
        y1: parentBottomY,
        x2: parentCenterX,
        y2: bracketY,
        type: 'parent-child',
      });

      if (children.length === 1) {
        // Single child: straight line down
        lines.push({
          x1: parentCenterX,
          y1: bracketY,
          x2: childCenters[0],
          y2: bracketY,
          type: 'bracket',
        });
        lines.push({
          x1: childCenters[0],
          y1: bracketY,
          x2: childCenters[0],
          y2: y + nodeH + vGap,
          type: 'parent-child',
        });
      } else {
        // Multiple children: horizontal bracket + vertical drops
        const leftmost = Math.min(...childCenters);
        const rightmost = Math.max(...childCenters);

        lines.push({
          x1: leftmost,
          y1: bracketY,
          x2: rightmost,
          y2: bracketY,
          type: 'bracket',
        });

        childCenters.forEach((ccx) => {
          lines.push({
            x1: ccx,
            y1: bracketY,
            x2: ccx,
            y2: y + nodeH + vGap,
            type: 'parent-child',
          });
        });

        // Connect parent drop to bracket
        if (parentCenterX < leftmost || parentCenterX > rightmost) {
          // Parent is outside bracket range, extend bracket
          lines.push({
            x1: parentCenterX,
            y1: bracketY,
            x2: parentCenterX < leftmost ? leftmost : rightmost,
            y2: bracketY,
            type: 'bracket',
          });
        }
      }
    }

    return totalWidth;
  }

  const totalWidth = subtreeWidth(rootId);
  visited.clear();
  layoutSubtree(rootId, 40, 0);

  // Compute final bounds
  let maxX = 0, maxY = 0;
  nodes.forEach((n) => {
    maxX = Math.max(maxX, n.x + n.w);
    maxY = Math.max(maxY, n.y + n.h);
  });

  return {
    nodes,
    lines,
    width: maxX + 80,
    height: maxY + 80,
  };
}
