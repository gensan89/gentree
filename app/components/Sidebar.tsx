'use client';
import { useState } from 'react';
import { useStore } from '../lib/store';

export default function Sidebar() {
  const {
    trees, activeTreeId, sidebarCollapsed,
    createTree, deleteTree, setActiveTree, setSidebarCollapsed,
    setShowMetadataModal, setShowTemplateManager, showMemberList, setShowMemberList,
    getActiveTree,
  } = useStore();

  const [newTreeName, setNewTreeName] = useState('');
  const [showNewTree, setShowNewTree] = useState(false);
  const activeTree = getActiveTree();

  const handleCreate = () => {
    if (newTreeName.trim()) {
      createTree(newTreeName.trim());
      setNewTreeName('');
      setShowNewTree(false);
    }
  };

  if (sidebarCollapsed) {
    return (
      <div className="animate-fade" style={{
        width: 48, borderRight: '1px solid var(--border)', background: 'var(--surface)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 12, gap: 8,
      }}>
        <button className="btn-icon btn" onClick={() => setSidebarCollapsed(false)} title="Mở sidebar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>
    );
  }

  return (
    <div className="animate-slide-right" style={{
      width: 280, borderRight: '1px solid var(--border)', background: 'var(--surface)',
      display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 6, background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
            }}>🌳</div>
            <span style={{ fontWeight: 600, fontSize: 15 }}>GenTree</span>
          </div>
          <button className="btn-icon btn" onClick={() => setSidebarCollapsed(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
        </div>
      </div>

      {/* Tree list */}
      <div style={{ flex: 1, overflow: 'auto', padding: '8px 8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', marginBottom: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Gia phả ({trees.length})
          </span>
          <button className="btn-icon btn btn-sm" onClick={() => setShowNewTree(true)} style={{ width: 24, height: 24 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
          </button>
        </div>

        {showNewTree && (
          <div className="animate-slide-up" style={{ padding: '8px', marginBottom: 8 }}>
            <input
              className="input"
              placeholder="Tên gia phả mới..."
              value={newTreeName}
              onChange={(e) => setNewTreeName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
              <button className="btn btn-accent btn-sm" style={{ flex: 1 }} onClick={handleCreate}>Tạo</button>
              <button className="btn btn-sm" onClick={() => setShowNewTree(false)}>Hủy</button>
            </div>
          </div>
        )}

        {trees.length === 0 && !showNewTree && (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-tertiary)' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🌿</div>
            <p style={{ fontSize: 13, margin: 0 }}>Chưa có gia phả nào</p>
            <p style={{ fontSize: 12, margin: '4px 0 0' }}>Bấm + để tạo mới</p>
          </div>
        )}

        {trees.map((tree) => (
          <div
            key={tree.id}
            onClick={() => setActiveTree(tree.id)}
            className="animate-fade"
            style={{
              padding: '10px 12px', borderRadius: 6, cursor: 'pointer', marginBottom: 2,
              background: tree.id === activeTreeId ? 'var(--accent-subtle)' : 'transparent',
              border: tree.id === activeTreeId ? '1px solid rgba(139,92,246,0.2)' : '1px solid transparent',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              if (tree.id !== activeTreeId) e.currentTarget.style.background = 'var(--surface-2)';
            }}
            onMouseLeave={(e) => {
              if (tree.id !== activeTreeId) e.currentTarget.style.background = 'transparent';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span style={{ fontSize: 14 }}>{tree.id === activeTreeId ? '📖' : '📁'}</span>
                <span style={{
                  fontSize: 13, fontWeight: tree.id === activeTreeId ? 600 : 400,
                  color: tree.id === activeTreeId ? 'var(--accent)' : 'var(--text-primary)',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>{tree.name}</span>
              </div>
              {tree.id === activeTreeId && (
                <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                  {Object.keys(tree.members).length}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom actions */}
      {activeTree && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '8px' }}>
          <button className="btn btn-sm" style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 4 }}
            onClick={() => setShowMemberList(!showMemberList)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Danh sách thành viên
          </button>
          <button className="btn btn-sm" style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 4 }}
            onClick={() => setShowMetadataModal(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            Thông tin gia phả
          </button>
          <button className="btn btn-sm" style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 4 }}
            onClick={() => setShowTemplateManager(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
            Quản lý template
          </button>
          <button className="btn btn-sm btn-danger" style={{ width: '100%', justifyContent: 'flex-start' }}
            onClick={() => { if (confirm(`Xóa gia phả "${activeTree.name}"?`)) deleteTree(activeTree.id); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            Xóa gia phả
          </button>
        </div>
      )}
    </div>
  );
}
