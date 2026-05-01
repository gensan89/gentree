'use client';
import { useStore } from '../lib/store';
import { computeTreeLayout } from '../lib/layout-engine';
import { renderTreeToSVG, downloadSVG, downloadJSON } from '../lib/svg-export';
import { useRef } from 'react';

export default function Toolbar() {
  const {
    getActiveTree, viewState, setViewState, resetView,
    exportTreeJSON, importTreeJSON, resetTree,
    setShowPersonModal, setEditingPerson, setShowMemberList, showMemberList,
    workspaceMode, setWorkspaceMode,
    activeTemplate, setActiveTemplate, templates, setShowTemplateManager,
  } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const tree = getActiveTree();

  if (!tree) return null;

  const memberCount = Object.keys(tree.members).length;
  const maxGen = Object.values(tree.members).reduce((max, m) => Math.max(max, m.generation), 0);

  const handleExportSVG = () => {
    const layout = computeTreeLayout(tree.members, tree.spouseRelations, tree.rootId);
    const svg = renderTreeToSVG(layout, tree.members, tree.name);
    downloadSVG(svg, `${tree.name || 'pha-do'}.svg`);
  };

  const handleExportJSON = () => downloadJSON(exportTreeJSON(), `${tree.name || 'gia-pha'}.json`);

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => importTreeJSON(ev.target?.result as string);
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddRoot = () => {
    setEditingPerson('__new_root__');
    setShowPersonModal(true);
  };

  const zoomIn = () => setViewState({ zoom: Math.min(viewState.zoom + 0.15, 3) });
  const zoomOut = () => setViewState({ zoom: Math.max(viewState.zoom - 0.15, 0.2) });

  const currentTemplateName = activeTemplate
    ? templates.find(t => t.id === activeTemplate)?.name ?? 'Không rõ'
    : 'Không có';

  return (
    <div style={{
      height: 48, borderBottom: '1px solid var(--border)', background: 'var(--surface)',
      display: 'flex', alignItems: 'center', padding: '0 12px', gap: 8,
    }}>
      {/* Mode switcher */}
      <div style={{
        display: 'flex', background: 'var(--background)', borderRadius: 8,
        padding: 2, border: '1px solid var(--border)',
      }}>
        {(['manage', 'design'] as const).map((mode) => (
          <button
            key={mode}
            className="btn btn-sm"
            onClick={() => setWorkspaceMode(mode)}
            style={{
              background: workspaceMode === mode ? 'var(--accent)' : 'transparent',
              borderColor: workspaceMode === mode ? 'var(--accent)' : 'transparent',
              color: workspaceMode === mode ? '#fff' : 'var(--text-secondary)',
              borderRadius: 6,
            }}
          >
            {mode === 'manage' ? '📋 Quản lý' : '🎨 Xuất phả đồ'}
          </button>
        ))}
      </div>

      <div style={{ width: 1, height: 24, background: 'var(--border)' }} />

      {/* Tree name + stats */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <h1 style={{ fontSize: 13, fontWeight: 600, margin: 0, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tree.name}</h1>
        <span className="badge badge-alive" style={{ fontSize: 10 }}>👥 {memberCount}</span>
        {maxGen > 0 && (
          <span className="badge" style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)', fontSize: 10 }}>{maxGen} đời</span>
        )}
      </div>

      <div style={{ flex: 1 }} />

      {/* Template quick-switcher (design mode) */}
      {workspaceMode === 'design' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Template:</span>
            <select
              className="select"
              value={activeTemplate || ''}
              onChange={(e) => setActiveTemplate(e.target.value || null)}
              style={{ width: 180, padding: '4px 28px 4px 10px', fontSize: 12, height: 30 }}
            >
              <option value="">— Không có —</option>
              {templates.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={() => setShowTemplateManager(true)} title="Quản lý template"
              style={{ height: 30, padding: '0 8px' }}>
              ⚙️
            </button>
          </div>
          <div style={{ width: 1, height: 24, background: 'var(--border)' }} />
        </>
      )}

      {/* Zoom controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <button className="btn btn-icon btn-sm" onClick={zoomOut} style={{ width: 28, height: 28 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
        </button>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)', minWidth: 36, textAlign: 'center' }}>
          {Math.round(viewState.zoom * 100)}%
        </span>
        <button className="btn btn-icon btn-sm" onClick={zoomIn} style={{ width: 28, height: 28 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
        </button>
        <button className="btn btn-icon btn-sm" onClick={resetView} style={{ width: 28, height: 28 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>

      <div style={{ width: 1, height: 24, background: 'var(--border)' }} />

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {!tree.rootId && workspaceMode === 'manage' && (
          <button className="btn btn-accent btn-sm" onClick={handleAddRoot}>+ Thêm tổ tiên</button>
        )}
        <button className="btn btn-sm" onClick={() => setShowMemberList(!showMemberList)} title="Danh sách">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
        </button>
        <button className="btn btn-sm" onClick={handleExportSVG}>↓ SVG</button>
        <button className="btn btn-sm" onClick={handleExportJSON}>↓ JSON</button>
        <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>↑ Nhập</button>
        <input ref={fileRef} type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
        <button className="btn btn-sm btn-danger" onClick={() => { if (confirm('Xóa toàn bộ thành viên?')) resetTree(); }}>Reset</button>
      </div>
    </div>
  );
}
