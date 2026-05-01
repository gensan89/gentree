'use client';
import { useState, useEffect } from 'react';
import { useStore } from '../lib/store';

export default function MetadataModal() {
  const { showMetadataModal, setShowMetadataModal, getActiveTree, updateTreeMetadata } = useStore();
  const tree = getActiveTree();
  const [form, setForm] = useState({ name: '', subtitle: '', origin: '', author: '', description: '' });

  useEffect(() => {
    if (tree && showMetadataModal) {
      setForm({ name: tree.name, subtitle: tree.subtitle, origin: tree.origin, author: tree.author, description: tree.description });
    }
  }, [showMetadataModal]);

  if (!showMetadataModal || !tree) return null;

  const handleSave = () => {
    if (!form.name.trim()) { alert('Tên gia phả không được để trống'); return; }
    updateTreeMetadata(form);
    setShowMetadataModal(false);
  };

  return (
    <div className="modal-overlay" onClick={() => setShowMetadataModal(false)}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📋 Thông tin gia phả</h2>
          <button className="btn btn-icon btn-sm" onClick={() => setShowMetadataModal(false)}>✕</button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label className="label">Tên gia phả *</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Tộc Phạm Văn" />
          </div>
          <div>
            <label className="label">Tiêu đề phụ</label>
            <input className="input" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="VD: Phả đồ chi trưởng" />
          </div>
          <div>
            <label className="label">Nguồn gốc dòng họ</label>
            <input className="input" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} placeholder="VD: Quảng Nam" />
          </div>
          <div>
            <label className="label">Tác giả / Người biên soạn</label>
            <input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
          </div>
          <div>
            <label className="label">Ghi chú mô tả chung</label>
            <textarea className="input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ resize: 'vertical' }} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-sm" onClick={() => setShowMetadataModal(false)}>Hủy</button>
          <button className="btn btn-accent btn-sm" onClick={handleSave}>Lưu</button>
        </div>
      </div>
    </div>
  );
}
