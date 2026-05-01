'use client';
import { useRef, useCallback, useState, useEffect } from 'react';
import { useStore } from '../lib/store';
import { computeTreeLayout } from '../lib/layout-engine';
import type { FamilyTree } from '../lib/types';

// ── Parse SVG aspect ratio from raw SVG string ──
function parseSvgAspectRatio(svgContent: string): number {
  const vbMatch = svgContent.match(/viewBox\s*=\s*["']\s*[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/);
  if (vbMatch) {
    const w = parseFloat(vbMatch[1]);
    const h = parseFloat(vbMatch[2]);
    if (w > 0 && h > 0) return w / h;
  }
  const wMatch = svgContent.match(/\bwidth\s*=\s*["']?([\d.]+)/);
  const hMatch = svgContent.match(/\bheight\s*=\s*["']?([\d.]+)/);
  if (wMatch && hMatch) {
    const w = parseFloat(wMatch[1]);
    const h = parseFloat(hMatch[1]);
    if (w > 0 && h > 0) return w / h;
  }
  return -1;
}

// ── Parse template SVG canvas dimensions ──
function parseTemplateDimensions(svgContent: string): { w: number; h: number } {
  // viewBox="minX minY W H"
  const vbMatch = svgContent.match(/viewBox\s*=\s*["']\s*[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/);
  if (vbMatch) {
    const w = parseFloat(vbMatch[1]);
    const h = parseFloat(vbMatch[2]);
    if (w > 0 && h > 0) return { w, h };
  }
  const wMatch = svgContent.match(/\bwidth\s*=\s*["']?([\d.]+)/);
  const hMatch = svgContent.match(/\bheight\s*=\s*["']?([\d.]+)/);
  if (wMatch && hMatch) {
    const w = parseFloat(wMatch[1]);
    const h = parseFloat(hMatch[1]);
    if (w > 0 && h > 0) return { w, h };
  }
  return { w: 1200, h: 800 }; // safe fallback
}

// ── Force template SVG to fill 100% of its container ──
function normalizeTemplateSvg(svgContent: string): string {
  // Replace the root <svg ...> opening tag: force width/height to 100%
  return svgContent.replace(
    /(<svg\b[^>]*?)>/i,
    (match, attrs) => {
      // Remove existing width/height attrs on root svg
      let a = attrs.replace(/\bwidth\s*=\s*["'][^"']*["']/gi, '');
      a = a.replace(/\bheight\s*=\s*["'][^"']*["']/gi, '');
      a = a.replace(/\bpreserveAspectRatio\s*=\s*["'][^"']*["']/gi, '');
      return `${a} width="100%" height="100%" preserveAspectRatio="none">`;
    }
  );
}
function analyzeTreeStructure(members: FamilyTree['members'], rootId: string | null) {
  if (!rootId || !members[rootId]) return { maxPerGen: 1, numGens: 1 };
  const genCounts: number[] = [];
  const visited = new Set<string>();
  const queue: Array<{ id: string; gen: number }> = [{ id: rootId, gen: 0 }];
  while (queue.length > 0) {
    const { id, gen } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const person = members[id];
    if (!person) continue;
    const spouseCount = person.spouseIds.filter(sid => members[sid]).length;
    genCounts[gen] = (genCounts[gen] ?? 0) + 1 + spouseCount;
    person.childrenIds.filter(cid => members[cid]).forEach(cid => {
      queue.push({ id: cid, gen: gen + 1 });
    });
  }
  const maxPerGen = Math.max(...genCounts, 1);
  return { maxPerGen, numGens: genCounts.length };
}

export default function Canvas() {
  const {
    getActiveTree, viewState, setViewState, resetView,
    setSelectedPerson, setEditingPerson, setShowPersonModal,
    selectedPersonId, workspaceMode,
    activeTemplate, templates,
    elementCategories, elementItems, activeElements, connectorStyle,
  } = useStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const tree = getActiveTree();
  const layout = tree && workspaceMode === 'manage'
    ? computeTreeLayout(tree.members, tree.spouseRelations, tree.rootId)
    : null;
  const currentTemplate = activeTemplate ? templates.find(t => t.id === activeTemplate) : null;

  // ── CENTER-BASED ZOOM ──
  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    const oldZoom = viewState.zoom;
    const newZoom = Math.max(0.1, Math.min(4, oldZoom + delta));
    const contentX = (cx - viewState.panX) / oldZoom;
    const contentY = (cy - viewState.panY) / oldZoom;
    setViewState({ zoom: newZoom, panX: cx - contentX * newZoom, panY: cy - contentY * newZoom });
  }, [viewState, setViewState]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // ── PAN (Alt+Drag or Middle-click) ──
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.altKey || e.button === 1) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - viewState.panX, y: e.clientY - viewState.panY });
    }
  }, [viewState]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) setViewState({ panX: e.clientX - panStart.x, panY: e.clientY - panStart.y });
  }, [isPanning, panStart, setViewState]);

  const handleMouseUp = useCallback(() => setIsPanning(false), []);

  const autoFitView = useCallback(() => {
    if (!containerRef.current) return;
    const { width: viewW, height: viewH } = containerRef.current.getBoundingClientRect();

    if (workspaceMode === 'design') {
      const templateDims = currentTemplate
        ? parseTemplateDimensions(currentTemplate.svgContent)
        : { w: 1200, h: 800 };
      
      const zoomX = viewW / templateDims.w;
      const zoomY = viewH / templateDims.h;
      // Fit to 95% of the viewport to leave a small margin
      const zoom = Math.min(zoomX, zoomY) * 0.95;
      
      const panX = (viewW - templateDims.w * zoom) / 2;
      const panY = (viewH - templateDims.h * zoom) / 2;
      setViewState({ zoom, panX, panY });
    } else {
      setViewState({ zoom: 1, panX: 0, panY: 0 });
    }
  }, [workspaceMode, currentTemplate, setViewState]);

  // Auto-fit when mode changes or template changes
  useEffect(() => {
    autoFitView();
  }, [workspaceMode, currentTemplate?.id, autoFitView]);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-node]')) return;
    autoFitView();
  }, [autoFitView]);

  // Quick actions (manage mode only)
  const handleAddChild = (id: string) => { setEditingPerson('__new_child_' + id); setShowPersonModal(true); };
  const handleAddSpouse = (id: string) => { setEditingPerson('__new_spouse_' + id); setShowPersonModal(true); };
  const handleEdit = (id: string) => { setEditingPerson(id); setShowPersonModal(true); };
  const handleSelect = (id: string) => { setSelectedPerson(selectedPersonId === id ? null : id); };

  // ── Resolve which textbox element is active ──
  const textboxCategories = elementCategories.filter(c => c.type === 'textbox');
  const activeTextboxItem = (() => {
    for (const cat of textboxCategories) {
      const itemId = activeElements[cat.id];
      if (itemId) {
        const item = elementItems.find(i => i.id === itemId);
        if (item) return item;
      }
    }
    return null;
  })();

  // ── EMPTY STATES ──
  if (!tree) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--background)' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-tertiary)' }}>
          <div style={{ fontSize: 64, marginBottom: 16, opacity: 0.5 }}>🌳</div>
          <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-secondary)', margin: '0 0 8px' }}>Chào mừng đến GenTree</h2>
          <p style={{ fontSize: 14, margin: 0 }}>Chọn hoặc tạo một gia phả từ sidebar để bắt đầu</p>
        </div>
      </div>
    );
  }

  const isEmpty = !tree.rootId || Object.keys(tree.members).length === 0;

  if (isEmpty && workspaceMode === 'manage') {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--background)' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-tertiary)' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🌱</div>
          <p style={{ fontSize: 14, margin: '0 0 12px' }}>Gia phả trống. Bấm &quot;Thêm tổ tiên&quot; để bắt đầu.</p>
        </div>
      </div>
    );
  }

  // ── RENDER ──
  return (
    <div
      ref={containerRef}
      style={{
        flex: 1, overflow: 'hidden', position: 'relative',
        background: workspaceMode === 'design' ? '#1a1a1e' : 'var(--background)',
        cursor: isPanning ? 'grabbing' : 'default',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
    >
      {/* Grid dots (manage mode) */}
      {workspaceMode === 'manage' && (
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.035,
          backgroundImage: 'radial-gradient(circle, var(--text-tertiary) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }} />
      )}

      {/* Checkered pattern (design mode, no template) */}
      {workspaceMode === 'design' && !currentTemplate && (
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.04,
          backgroundImage: `
            linear-gradient(45deg, #555 25%, transparent 25%),
            linear-gradient(-45deg, #555 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #555 75%),
            linear-gradient(-45deg, transparent 75%, #555 75%)`,
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
        }} />
      )}

      {/* Transformed content */}
      <div style={{
        transform: `translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.zoom})`,
        transformOrigin: '0 0', position: 'absolute', top: 0, left: 0,
      }}>

        {/* ══════════════ DESIGN MODE ══════════════ */}
        {workspaceMode === 'design' && (() => {
          // Parse REAL template pixel canvas dimensions from its SVG source
          const templateDims = currentTemplate
            ? parseTemplateDimensions(currentTemplate.svgContent)
            : { w: 1200, h: 800 };

          return (
            <>
              {/* Single wrapper with EXPLICIT pixel dimensions = template canvas size */}
              {/* This makes %-positioning of child overlays work correctly */}
              <div style={{
                position: 'relative',
                width: templateDims.w,
                height: templateDims.h,
                flexShrink: 0,
              }}>
                {/* Template SVG — forced to fill wrapper exactly */}
                {currentTemplate && (
                  <div
                    dangerouslySetInnerHTML={{ __html: normalizeTemplateSvg(currentTemplate.svgContent) }}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'hidden' }}
                  />
                )}

                {/* No template guidance */}
                {!currentTemplate && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexDirection: 'column', gap: 12,
                    color: 'var(--text-tertiary)',
                  }}>
                    <div style={{ fontSize: 56, opacity: 0.3 }}>🖼️</div>
                    <p style={{ fontSize: 15, fontWeight: 500, margin: 0, color: 'var(--text-secondary)' }}>Chưa chọn Template</p>
                    <p style={{ fontSize: 12, margin: 0, lineHeight: 1.6, maxWidth: 360, textAlign: 'center' }}>
                      Chọn template nền từ thanh công cụ phía trên, sau đó thêm khung tên SVG vào thư viện.
                    </p>
                  </div>
                )}

                {/* Missing textbox warning */}
                {currentTemplate && !activeTextboxItem && (
                  <div style={{
                    position: 'absolute', top: 16, left: 16, zIndex: 10,
                    background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10,
                    padding: '14px 18px', maxWidth: 320,
                  }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#fbbf24', margin: '0 0 6px' }}>⚠️ Chưa có khung tên</p>
                    <p style={{ fontSize: 11, color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.5 }}>
                      Mở <strong>Quản lý đồ hoạ → Thư viện thành phần</strong> để nhập file SVG khung tên.
                    </p>
                  </div>
                )}

                {/* ── Tree overlay: uses template pixel dimensions as reference ── */}
                {currentTemplate && activeTextboxItem && tree.rootId && (() => {
                  const tpl = currentTemplate.bounds;

                  // Available drawing area IN TEMPLATE PIXEL UNITS
                  const availW = templateDims.w * (1 - (tpl.left + tpl.right) / 100);
                  const availH = templateDims.h * (1 - (tpl.top + tpl.bottom) / 100);

                  // SVG textbox aspect ratio (W/H)
                  let svgAspectRatio = parseSvgAspectRatio(activeTextboxItem.svgContent);
                  if (svgAspectRatio === -1) {
                    svgAspectRatio = activeTextboxItem.width / activeTextboxItem.height;
                  }
                  svgAspectRatio = Math.max(0.1, Math.min(10, svgAspectRatio));

                  // Tree structure
                  const { maxPerGen, numGens } = analyzeTreeStructure(tree.members, tree.rootId);

                  // ── TWO-PASS EXACT FIT ALGORITHM ──
                  // Step 1: Compute reference layout to measure exact mathematical tree proportions
                  const refNodeW = 100;
                  const refNodeH = refNodeW / svgAspectRatio;
                  const refHGap = refNodeW * 0.05; // 5% horizontal gap for tight packing
                  const refVGap = refNodeH * 0.4;
                  const refSpouseGap = refNodeW * 0.04;

                  const refLayout = computeTreeLayout(tree.members, tree.spouseRelations, tree.rootId, {
                    nodeW: refNodeW, nodeH: refNodeH, hGap: refHGap, vGap: refVGap, spouseGap: refSpouseGap
                  });
                  if (!refLayout.nodes.length) return null;

                  let scale = Math.min(availW / refLayout.width, availH / refLayout.height);

                  // Do not let scale get too large (prevent giant nodes)
                  if (scale > 2) scale = 2;

                  const finalNodeW = refNodeW * scale;
                  const finalNodeH = refNodeH * scale;
                  const finalHGap = refHGap * scale;
                  const finalSpouseGap = refSpouseGap * scale;
                  const finalVGap = refVGap * scale;

                  // Step 3: Compute final layout with perfectly fitted parameters
                  const designLayout = computeTreeLayout(tree.members, tree.spouseRelations, tree.rootId, {
                    nodeW: finalNodeW, nodeH: finalNodeH, hGap: finalHGap, vGap: finalVGap, spouseGap: finalSpouseGap
                  });
                  if (!designLayout.nodes.length) return null;

                  // Build data URI for textbox SVG
                  let svgString = activeTextboxItem.svgContent;
                  if (!svgString.includes('xmlns=')) {
                    svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
                  }
                  const elementDataUri = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;

                  // Font size: scale with node area vs a 60x90 reference textbox
                  const refArea = 60 * 90;
                  const fontScale = Math.sqrt((finalNodeW * finalNodeH) / refArea);
                  const baseFontSize = activeTextboxItem.textStyle?.fontSize ?? 11;
                  const fontSize = Math.max(5, Math.min(32, baseFontSize * fontScale));

                  // Connector stroke width: scale with nodeW vs ref 60
                  const strokeScale = finalNodeW / 60;
                  const strokeWidth = Math.max(0.5, connectorStyle.width * strokeScale);

                  return (
                    <div style={{
                      position: 'absolute',
                      top: `${tpl.top}%`,
                      left: `${tpl.left}%`,
                      right: `${tpl.right}%`,
                      bottom: `${tpl.bottom}%`,
                      overflow: 'hidden',
                      pointerEvents: 'none',
                    }}>
                      <svg
                        width="100%" height="100%"
                        viewBox={`0 0 ${designLayout.width} ${designLayout.height}`}
                        preserveAspectRatio="xMidYMid meet"
                        style={{ display: 'block' }}
                      >
                        {/* Connection lines */}
                        {designLayout.lines.map((line, i) => (
                          <line key={i}
                            x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
                            stroke={line.type === 'spouse' ? '#ec4899' : connectorStyle.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={
                              connectorStyle.dashArray
                                ? connectorStyle.dashArray.split(',').map(d => parseFloat(d) * strokeScale).join(',')
                                : line.type === 'spouse' ? `${3 * strokeScale},${2 * strokeScale}` : 'none'
                            }
                            opacity={0.9}
                          />
                        ))}

                        {/* Textbox nodes */}
                        {designLayout.nodes.map((node) => {
                          const person = tree.members[node.personId];
                          if (!person) return null;
                          const txPct = activeTextboxItem.textAnchor?.x ?? 50;
                          const tyPct = activeTextboxItem.textAnchor?.y ?? 50;

                          return (
                            <g key={node.personId} transform={`translate(${node.x},${node.y})`}>
                              {/* SVG frame */}
                              <image
                                x={0} y={0} width={node.w} height={node.h}
                                href={elementDataUri}
                                preserveAspectRatio="none"
                              />
                              {/* Name text with word-wrap */}
                              <foreignObject x={0} y={0} width={node.w} height={node.h}>
                                <div
                                  // @ts-ignore
                                  xmlns="http://www.w3.org/1999/xhtml"
                                  style={{ width: '100%', height: '100%', position: 'relative' }}
                                >
                                  <span style={{
                                    position: 'absolute',
                                    left: `${txPct}%`,
                                    top: `${tyPct}%`,
                                    transform: 'translate(-50%,-50%)',
                                    width: svgAspectRatio < 0.6 ? 'auto' : '86%',
                                    height: svgAspectRatio < 0.6 ? '86%' : 'auto',
                                    textAlign: 'center',
                                    display: 'block',
                                    color: activeTextboxItem.textStyle?.color ?? '#fff',
                                    fontSize: `${fontSize}px`,
                                    fontWeight: activeTextboxItem.textStyle?.fontWeight ?? '700',
                                    fontFamily: 'inherit',
                                    lineHeight: 1.15,
                                    wordBreak: 'break-word',
                                    overflowWrap: 'break-word',
                                    writingMode: svgAspectRatio < 0.6 ? 'vertical-rl' : ('horizontal-tb' as any),
                                    textOrientation: svgAspectRatio < 0.6 ? 'upright' : 'mixed',
                                    whiteSpace: 'pre-wrap',
                                  }}>
                                    {person.fullName || '?'}
                                  </span>
                                </div>
                              </foreignObject>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  );
                })()}
              </div>
            </>
          );
        })()}



        {/* ══════════════ MANAGE MODE ══════════════ */}
        {workspaceMode === 'manage' && layout && (
          <>
            {/* Connection lines */}
            <svg width={layout.width} height={layout.height}
              style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
              {layout.lines.map((line, i) => (
                <line key={i}
                  x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
                  stroke={line.type === 'spouse' ? '#ec4899' : '#3f3f46'}
                  strokeWidth={1.5}
                  strokeDasharray={line.type === 'spouse' ? '6,3' : 'none'}
                  opacity={0.6}
                />
              ))}
            </svg>

            {/* Interactive person nodes */}
            {layout.nodes.map((node) => {
              const person = tree.members[node.personId];
              if (!person) return null;
              const isSelected = selectedPersonId === node.personId;
              const isHovered = hoveredNode === node.personId;
              const genderColor = person.gender === 'female' ? 'var(--female)' : 'var(--male)';

              return (
                <div
                  key={node.personId} data-node
                  onMouseEnter={() => setHoveredNode(node.personId)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={(e) => { e.stopPropagation(); handleSelect(node.personId); }}
                  style={{
                    position: 'absolute', left: node.x, top: node.y,
                    width: node.w, height: node.h,
                    background: isSelected ? 'rgba(139,92,246,0.15)' : 'var(--surface)',
                    border: `1.5px solid ${isSelected ? 'var(--accent)' : isHovered ? 'var(--border-hover)' : 'var(--border)'}`,
                    borderRadius: 10, cursor: 'pointer', transition: 'all 0.15s ease',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', padding: '8px 10px',
                    boxShadow: isSelected ? '0 0 0 3px var(--accent-subtle)' : isHovered ? '0 4px 12px rgba(0,0,0,0.3)' : '0 1px 3px rgba(0,0,0,0.2)',
                  }}
                >
                  <div style={{
                    position: 'absolute', top: -1, left: -1, right: -1, height: 3,
                    background: genderColor, borderRadius: '10px 10px 0 0', opacity: 0.8,
                  }} />
                  <span style={{
                    fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    maxWidth: '100%', textAlign: 'center',
                  }}>
                    {person.fullName || 'Chưa đặt tên'}
                  </span>
                  {person.alias && (
                    <span style={{ fontSize: 10, color: 'var(--text-tertiary)', fontStyle: 'italic', marginTop: 1 }}>{person.alias}</span>
                  )}
                  <div style={{ display: 'flex', gap: 4, marginTop: 2 }}>
                    <span className={`badge ${person.gender === 'female' ? 'badge-female' : 'badge-male'}`} style={{ fontSize: 9, padding: '1px 5px' }}>
                      {person.gender === 'female' ? '♀' : person.gender === 'male' ? '♂' : '?'}
                    </span>
                    <span className={`badge ${person.isAlive ? 'badge-alive' : 'badge-deceased'}`} style={{ fontSize: 9, padding: '1px 5px' }}>
                      Đời {person.generation}
                    </span>
                  </div>

                  {/* Quick actions on hover */}
                  {isHovered && (
                    <div className="animate-fade" style={{
                      position: 'absolute', bottom: -32, left: '50%', transform: 'translateX(-50%)',
                      display: 'flex', gap: 3, background: 'var(--surface-2)', borderRadius: 6,
                      padding: 3, border: '1px solid var(--border)', zIndex: 10,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                    }}>
                      <button className="btn btn-icon" title="Thêm con" style={{ width: 26, height: 26, fontSize: 11, padding: 0 }}
                        onClick={(e) => { e.stopPropagation(); handleAddChild(node.personId); }}>👶</button>
                      {!node.isSpouse && (
                        <button className="btn btn-icon" title="Thêm vợ/chồng" style={{ width: 26, height: 26, fontSize: 11, padding: 0 }}
                          onClick={(e) => { e.stopPropagation(); handleAddSpouse(node.personId); }}>💍</button>
                      )}
                      <button className="btn btn-icon" title="Sửa" style={{ width: 26, height: 26, fontSize: 11, padding: 0 }}
                        onClick={(e) => { e.stopPropagation(); handleEdit(node.personId); }}>✏️</button>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Zoom hint */}
      <div style={{
        position: 'absolute', bottom: 12, right: 12,
        fontSize: 10, color: 'var(--text-tertiary)', background: 'var(--surface)',
        padding: '3px 8px', borderRadius: 4, border: '1px solid var(--border)',
      }}>
        {Math.round(viewState.zoom * 100)}% · Alt+Drag: Di chuyển · Scroll: Zoom · Dbl-click: Reset
      </div>
    </div>
  );
}
