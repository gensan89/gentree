'use client';
import { useState, useRef } from 'react';
import { useStore } from '../lib/store';
import { v4 as uuidv4 } from 'uuid';
import type { TreeTemplate, ElementCategory, ElementItem, ElementCategoryType } from '../lib/types';

const CATEGORY_TYPE_LABELS: Record<ElementCategoryType, string> = {
  textbox: '📝 Khung tên',
  arrow: '↗️ Mũi tên',
  couplet: '📜 Câu đối',
  decoration: '🎨 Trang trí',
  other: '📦 Khác',
};

export default function TemplateManager() {
  const {
    showTemplateManager, setShowTemplateManager,
    templates, addTemplate, updateTemplate, deleteTemplate, activeTemplate, setActiveTemplate,
    elementCategories, elementItems, activeElements,
    addElementCategory, updateElementCategory, deleteElementCategory,
    addElementItem, deleteElementItem, setActiveElement,
    connectorStyle, setConnectorStyle,
  } = useStore();

  const [tab, setTab] = useState<'templates' | 'elements' | 'connectors'>('templates');

  // ── Template import state ──
  const [showTplImporter, setShowTplImporter] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplSvg, setTplSvg] = useState('');
  const [bounds, setBounds] = useState({ top: 10, bottom: 10, left: 10, right: 10 });
  const [editingTplId, setEditingTplId] = useState<string | null>(null);
  const tplFileRef = useRef<HTMLInputElement>(null);

  // ── Category add state ──
  const [showCatForm, setShowCatForm] = useState(false);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<ElementCategoryType>('textbox');
  const [catDesc, setCatDesc] = useState('');

  // ── Element import state ──
  const [importingCatId, setImportingCatId] = useState<string | null>(null);
  const [elName, setElName] = useState('');
  const [elSvg, setElSvg] = useState('');
  const [elW, setElW] = useState(120);
  const [elH, setElH] = useState(50);
  const [elTextX, setElTextX] = useState(50);
  const [elTextY, setElTextY] = useState(50);
  const [elFontSize, setElFontSize] = useState(12);
  const [elFontColor, setElFontColor] = useState('#1a1a1a');
  const elFileRef = useRef<HTMLInputElement>(null);

  if (!showTemplateManager) return null;

  // ── Handlers ──
  const handleTplUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { setTplSvg(ev.target?.result as string); setTplName(file.name.replace('.svg', '')); };
    reader.readAsText(file);
  };
  const handleTplImport = () => {
    if (!tplName.trim() || !tplSvg.trim()) return;
    
    if (editingTplId) {
      updateTemplate(editingTplId, { name: tplName.trim(), svgContent: tplSvg, bounds });
    } else {
      addTemplate({ id: uuidv4(), name: tplName.trim(), svgContent: tplSvg, thumbnail: '', isBuiltIn: false, bounds });
    }
    
    setShowTplImporter(false); 
    setTplName(''); 
    setTplSvg('');
    setEditingTplId(null);
  };
  const handleAddCategory = () => {
    if (!catName.trim()) return;
    addElementCategory({ id: uuidv4(), name: catName.trim(), type: catType, description: catDesc });
    setShowCatForm(false); setCatName(''); setCatDesc('');
  };
  const handleElUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { setElSvg(ev.target?.result as string); setElName(file.name.replace('.svg', '')); };
    reader.readAsText(file);
  };
  const handleElImport = () => {
    if (!elName.trim() || !elSvg.trim() || !importingCatId) return;
    const cat = elementCategories.find(c => c.id === importingCatId);
    const isTextbox = cat?.type === 'textbox';
    const item: ElementItem = {
      id: uuidv4(), categoryId: importingCatId, name: elName.trim(),
      svgContent: elSvg, width: elW, height: elH,
      ...(isTextbox ? {
        textAnchor: { x: elTextX, y: elTextY },
        textStyle: { fontSize: elFontSize, fontFamily: 'inherit', color: elFontColor, fontWeight: '600', textAnchor: 'middle' as const },
      } : {}),
    };
    addElementItem(item);
    setImportingCatId(null); setElName(''); setElSvg('');
  };

  const tabs = [
    { key: 'templates' as const, label: '🖼 Template nền' },
    { key: 'elements' as const, label: '📦 Thư viện thành phần' },
    { key: 'connectors' as const, label: '↗️ Kiểu nối đời' },
  ];

  return (
    <div className="modal-overlay" onClick={() => setShowTemplateManager(false)}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h2>🎨 Quản lý đồ hoạ</h2>
          <button className="btn btn-icon btn-sm" onClick={() => setShowTemplateManager(false)}>✕</button>
        </div>

        <div className="tabs">
          {tabs.map(t => (
            <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
          ))}
        </div>

        <div className="modal-body" style={{ flex: 1, overflow: 'auto', minHeight: 300 }}>

          {/* ═════════ TAB: TEMPLATES ═════════ */}
          {tab === 'templates' && (
            <div className="animate-fade">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{templates.length} template</span>
                <button className="btn btn-accent btn-sm" onClick={() => setShowTplImporter(!showTplImporter)}>+ Nhập SVG</button>
              </div>

              {showTplImporter && (
                <div className="card animate-slide-up" style={{ marginBottom: 16, padding: 14 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 600, margin: '0 0 10px' }}>
                    {editingTplId ? 'Chỉnh sửa Template' : 'Nhập Template SVG'}
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div>
                      <label className="label">Tên</label>
                      <input className="input" value={tplName} onChange={e => setTplName(e.target.value)} />
                    </div>
                    <div>
                      <label className="label">File SVG</label>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button className="btn btn-sm" onClick={() => tplFileRef.current?.click()}>Chọn file</button>
                        <input ref={tplFileRef} type="file" accept=".svg" onChange={handleTplUpload} style={{ display: 'none' }} />
                        {tplSvg && <span style={{ fontSize: 11, color: 'var(--success)' }}>✓ Đã tải</span>}
                      </div>
                    </div>
                    {tplSvg && (
                      <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 6, height: 80, overflow: 'hidden', background: '#fff' }}>
                        <div dangerouslySetInnerHTML={{ __html: tplSvg }} style={{ height: '100%', overflow: 'hidden' }} />
                      </div>
                    )}
                    <div>
                      <label className="label">Vùng chèn cây (% lề)</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                        {(['top', 'bottom', 'left', 'right'] as const).map(side => (
                          <div key={side}>
                            <span style={{ fontSize: 10, color: 'var(--text-tertiary)', textTransform: 'capitalize' }}>{side}</span>
                            <input className="input" type="number" min={0} max={50} value={bounds[side]}
                              onChange={e => setBounds({ ...bounds, [side]: parseInt(e.target.value) || 0 })} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => { setShowTplImporter(false); setEditingTplId(null); }}>Hủy</button>
                      <button className="btn btn-accent btn-sm" onClick={handleTplImport} disabled={!tplName || !tplSvg}>Lưu</button>
                    </div>
                  </div>
                </div>
              )}

              {/* List */}
              <div onClick={() => setActiveTemplate(null)} className="card" style={{
                cursor: 'pointer', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 10, padding: 10,
                border: activeTemplate === null ? '1px solid var(--accent)' : undefined,
                background: activeTemplate === null ? 'var(--accent-subtle)' : undefined,
              }}>
                <div style={{ width: 40, height: 40, borderRadius: 6, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>∅</div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Không có template</div>
              </div>
              {templates.map(t => (
                <div key={t.id} className="card" onClick={() => setActiveTemplate(t.id)} style={{
                  cursor: 'pointer', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 10, padding: 10,
                  border: activeTemplate === t.id ? '1px solid var(--accent)' : undefined,
                  background: activeTemplate === t.id ? 'var(--accent-subtle)' : undefined,
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: 6, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 2 }}>
                    <div dangerouslySetInnerHTML={{ __html: t.svgContent }} style={{ maxWidth: 36, maxHeight: 36, overflow: 'hidden' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{t.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>Lề: {t.bounds.top}/{t.bounds.bottom}/{t.bounds.left}/{t.bounds.right}%</div>
                  </div>
                  {!t.isBuiltIn && (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-icon btn-sm" onClick={e => { 
                        e.stopPropagation(); 
                        setEditingTplId(t.id);
                        setTplName(t.name);
                        setTplSvg(t.svgContent);
                        setBounds(t.bounds);
                        setShowTplImporter(true);
                      }} style={{ width: 28, height: 28 }}>✏️</button>
                      <button className="btn btn-icon btn-sm btn-danger" onClick={e => { e.stopPropagation(); if (confirm('Xóa?')) deleteTemplate(t.id); }} style={{ width: 28, height: 28 }}>🗑</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ═════════ TAB: ELEMENT LIBRARY (with categories) ═════════ */}
          {tab === 'elements' && (
            <div className="animate-fade">
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)', margin: '0 0 12px', lineHeight: 1.6 }}>
                Tạo các danh mục (nhóm) rồi nhập file SVG vào từng nhóm. Hệ thống sẽ dùng các thành phần đã chọn để tự nhân bản và đặt tên thành viên vào template phả đồ.
              </p>

              {/* Add category button */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{elementCategories.length} danh mục · {elementItems.length} thành phần</span>
                <button className="btn btn-accent btn-sm" onClick={() => setShowCatForm(!showCatForm)}>+ Thêm danh mục</button>
              </div>

              {/* Category add form */}
              {showCatForm && (
                <div className="card animate-slide-up" style={{ marginBottom: 16, padding: 14 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 600, margin: '0 0 10px' }}>Tạo danh mục mới</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div>
                      <label className="label">Tên danh mục</label>
                      <input className="input" value={catName} onChange={e => setCatName(e.target.value)} placeholder="VD: Khung tên đời 1-3" />
                    </div>
                    <div>
                      <label className="label">Loại</label>
                      <select className="select" value={catType} onChange={e => setCatType(e.target.value as ElementCategoryType)}>
                        {(Object.entries(CATEGORY_TYPE_LABELS) as [ElementCategoryType, string][]).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Mô tả (tuỳ chọn)</label>
                      <input className="input" value={catDesc} onChange={e => setCatDesc(e.target.value)} placeholder="Ghi chú..." />
                    </div>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => setShowCatForm(false)}>Hủy</button>
                      <button className="btn btn-accent btn-sm" onClick={handleAddCategory} disabled={!catName.trim()}>Tạo</button>
                    </div>
                  </div>
                </div>
              )}

              {/* Category list */}
              {elementCategories.length === 0 && !showCatForm && (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-tertiary)' }}>
                  <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.4 }}>📁</div>
                  <p style={{ fontSize: 13, margin: 0 }}>Chưa có danh mục nào. Bấm &quot;Thêm danh mục&quot; để bắt đầu.</p>
                </div>
              )}

              {elementCategories.map(cat => {
                const items = elementItems.filter(i => i.categoryId === cat.id);
                const activeItemId = activeElements[cat.id] ?? null;

                return (
                  <div key={cat.id} className="card" style={{ marginBottom: 10, padding: 0, overflow: 'hidden' }}>
                    {/* Category header */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
                      background: 'var(--surface-2)', borderBottom: '1px solid var(--border)',
                    }}>
                      <span style={{ fontSize: 14 }}>{CATEGORY_TYPE_LABELS[cat.type]?.split(' ')[0]}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{cat.name}</div>
                        {cat.description && <div style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>{cat.description}</div>}
                      </div>
                      <span className="badge" style={{ fontSize: 9, background: 'var(--surface)', color: 'var(--text-secondary)' }}>{CATEGORY_TYPE_LABELS[cat.type]}</span>
                      <button className="btn btn-sm" onClick={() => setImportingCatId(importingCatId === cat.id ? null : cat.id)}
                        style={{ padding: '3px 8px', fontSize: 11 }}>+ SVG</button>
                      <button className="btn btn-icon btn-sm btn-danger" onClick={() => { if (confirm(`Xóa danh mục "${cat.name}" và tất cả thành phần?`)) deleteElementCategory(cat.id); }}
                        style={{ width: 26, height: 26 }}>🗑</button>
                    </div>

                    {/* Import form for this category */}
                    {importingCatId === cat.id && (
                      <div className="animate-slide-up" style={{ padding: 14, borderBottom: '1px solid var(--border)', background: 'var(--background)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div>
                            <label className="label">Tên thành phần</label>
                            <input className="input" value={elName} onChange={e => setElName(e.target.value)} placeholder="VD: Khung đỏ viền vàng" />
                          </div>
                          <div>
                            <label className="label">File SVG</label>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <button className="btn btn-sm" onClick={() => elFileRef.current?.click()}>Chọn file</button>
                              <input ref={elFileRef} type="file" accept=".svg" onChange={handleElUpload} style={{ display: 'none' }} />
                              {elSvg && <span style={{ fontSize: 11, color: 'var(--success)' }}>✓ Đã tải</span>}
                            </div>
                          </div>
                          {elSvg && (
                            <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 8, height: 50, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <div dangerouslySetInnerHTML={{ __html: elSvg }} style={{ maxHeight: 40 }} />
                            </div>
                          )}
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <div><label className="label">Rộng (px)</label><input className="input" type="number" value={elW} onChange={e => setElW(parseInt(e.target.value) || 120)} /></div>
                            <div><label className="label">Cao (px)</label><input className="input" type="number" value={elH} onChange={e => setElH(parseInt(e.target.value) || 50)} /></div>
                          </div>
                          {/* Text placement (only for textbox type) */}
                          {cat.type === 'textbox' && (
                            <>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                                <div><label className="label">Text X (%)</label><input className="input" type="number" min={0} max={100} value={elTextX} onChange={e => setElTextX(parseInt(e.target.value) || 50)} /></div>
                                <div><label className="label">Text Y (%)</label><input className="input" type="number" min={0} max={100} value={elTextY} onChange={e => setElTextY(parseInt(e.target.value) || 50)} /></div>
                                <div><label className="label">Cỡ chữ</label><input className="input" type="number" min={6} max={48} value={elFontSize} onChange={e => setElFontSize(parseInt(e.target.value) || 12)} /></div>
                              </div>
                              <div>
                                <label className="label">Màu chữ</label>
                                <input type="color" value={elFontColor} onChange={e => setElFontColor(e.target.value)}
                                  style={{ width: '100%', height: 28, border: 'none', borderRadius: 4, cursor: 'pointer' }} />
                              </div>
                            </>
                          )}
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button className="btn btn-sm" onClick={() => setImportingCatId(null)}>Hủy</button>
                            <button className="btn btn-accent btn-sm" onClick={handleElImport} disabled={!elName || !elSvg}>Lưu</button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Items in this category */}
                    <div style={{ padding: items.length > 0 ? 8 : 0 }}>
                      {items.length === 0 && importingCatId !== cat.id && (
                        <div style={{ padding: '12px 14px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 12 }}>
                          Chưa có thành phần. Bấm &quot;+ SVG&quot; để nhập.
                        </div>
                      )}
                      {items.map(item => (
                        <div key={item.id}
                          onClick={() => setActiveElement(cat.id, activeItemId === item.id ? null : item.id)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10, padding: '6px 10px',
                            borderRadius: 6, cursor: 'pointer', marginBottom: 2,
                            background: activeItemId === item.id ? 'var(--accent-subtle)' : 'transparent',
                            border: activeItemId === item.id ? '1px solid var(--accent)' : '1px solid transparent',
                            transition: 'all 0.15s',
                          }}>
                          <div style={{ width: 36, height: 28, borderRadius: 4, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 2, flexShrink: 0 }}>
                            <div dangerouslySetInnerHTML={{ __html: item.svgContent }} style={{ maxWidth: 32, maxHeight: 24 }} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>{item.width}×{item.height}px</div>
                          </div>
                          {activeItemId === item.id && (
                            <span style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 600 }}>✓ Đang dùng</span>
                          )}
                          <button className="btn btn-icon btn-sm" onClick={e => { e.stopPropagation(); if (confirm('Xóa?')) deleteElementItem(item.id); }}
                            style={{ width: 24, height: 24, fontSize: 10, flexShrink: 0 }}>🗑</button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ═════════ TAB: CONNECTOR STYLE ═════════ */}
          {tab === 'connectors' && (
            <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.6 }}>
                Thiết lập kiểu đường nối giữa các đời trong phả đồ.
              </p>
              <div>
                <label className="label">Kiểu nối</label>
                <select className="select" value={connectorStyle.type} onChange={e => setConnectorStyle({ type: e.target.value as any })}>
                  <option value="straight">Đường thẳng</option>
                  <option value="elbow">Gấp khúc</option>
                  <option value="curved">Đường cong</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="label">Độ dày (px)</label>
                  <input className="input" type="number" min={0.5} max={6} step={0.5} value={connectorStyle.width}
                    onChange={e => setConnectorStyle({ width: parseFloat(e.target.value) || 1.5 })} />
                </div>
                <div>
                  <label className="label">Nét đứt</label>
                  <input className="input" placeholder="VD: 6,3" value={connectorStyle.dashArray}
                    onChange={e => setConnectorStyle({ dashArray: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Màu nối</label>
                <input type="color" value={connectorStyle.color} onChange={e => setConnectorStyle({ color: e.target.value })}
                  style={{ width: '100%', height: 32, border: 'none', borderRadius: 4, cursor: 'pointer' }} />
              </div>
              <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={connectorStyle.arrowEnd} onChange={e => setConnectorStyle({ arrowEnd: e.target.checked })} />
                Mũi tên ở cuối
              </label>
              {/* Preview */}
              <div className="card" style={{ padding: 16, textAlign: 'center' }}>
                <div className="label" style={{ marginBottom: 8 }}>Xem trước</div>
                <svg width="200" height="80" style={{ margin: '0 auto', display: 'block' }}>
                  <rect x="60" y="4" width="80" height="24" rx="4" fill="var(--surface-2)" stroke="var(--border)" />
                  <text x="100" y="19" fill="var(--text-primary)" fontSize="10" textAnchor="middle">Cha</text>
                  <line x1="100" y1="28" x2="100" y2="50" stroke={connectorStyle.color} strokeWidth={connectorStyle.width}
                    strokeDasharray={connectorStyle.dashArray || 'none'} />
                  <rect x="60" y="50" width="80" height="24" rx="4" fill="var(--surface-2)" stroke="var(--border)" />
                  <text x="100" y="65" fill="var(--text-primary)" fontSize="10" textAnchor="middle">Con</text>
                  {connectorStyle.arrowEnd && <polygon points="96,47 100,52 104,47" fill={connectorStyle.color} />}
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
