'use client';
import { useState, useEffect } from 'react';
import { useStore } from '../lib/store';
import type { Person } from '../lib/types';

export default function PersonModal() {
  const {
    showPersonModal, setShowPersonModal, editingPersonId, setEditingPerson,
    getPerson, addPerson, updatePerson, deletePerson,
    addSpouse, addChild, getActiveTree, getSpouses, getChildren,
  } = useStore();

  const [activeTab, setActiveTab] = useState(0);
  const [form, setForm] = useState<Partial<Person>>({});
  const tree = getActiveTree();

  // Determine mode
  const isNewRoot = editingPersonId === '__new_root__';
  const isNewChild = editingPersonId?.startsWith('__new_child_');
  const isNewSpouse = editingPersonId?.startsWith('__new_spouse_');
  const isNew = isNewRoot || isNewChild || isNewSpouse;
  const parentIdForChild = isNewChild ? editingPersonId!.replace('__new_child_', '') : null;
  const personIdForSpouse = isNewSpouse ? editingPersonId!.replace('__new_spouse_', '') : null;

  useEffect(() => {
    if (!showPersonModal) return;
    if (isNew) {
      const parentGen = parentIdForChild ? (getPerson(parentIdForChild)?.generation ?? 0) : 0;
      const spouseGen = personIdForSpouse ? (getPerson(personIdForSpouse)?.generation ?? 1) : 1;
      setForm({
        fullName: '', alias: '', gender: 'male', isAlive: true,
        generation: isNewChild ? parentGen + 1 : isNewSpouse ? spouseGen : 1,
        branch: '', birthDate: '', birthPlace: '', occupation: '', education: '',
        religion: '', deathDate: '', burialPlace: '', posthumousName: '', notes: '',
      });
    } else if (editingPersonId) {
      const person = getPerson(editingPersonId);
      if (person) setForm({ ...person });
    }
    setActiveTab(0);
  }, [showPersonModal, editingPersonId]);

  if (!showPersonModal) return null;

  const handleSave = () => {
    if (!form.fullName?.trim()) { alert('Vui lòng nhập họ tên'); return; }

    if (isNewRoot) {
      addPerson(form);
    } else if (isNewChild && parentIdForChild) {
      addChild(parentIdForChild, null, form);
    } else if (isNewSpouse && personIdForSpouse) {
      addSpouse(personIdForSpouse, form, (form as any).spouseType || 'primary');
    } else if (editingPersonId) {
      updatePerson(editingPersonId, form);
    }

    setShowPersonModal(false);
    setEditingPerson(null);
  };

  const handleDelete = () => {
    if (!editingPersonId || isNew) return;
    if (confirm('Xóa thành viên này? Các liên kết cha-con sẽ bị gỡ.')) {
      deletePerson(editingPersonId);
      setShowPersonModal(false);
      setEditingPerson(null);
    }
  };

  const handleClose = () => { setShowPersonModal(false); setEditingPerson(null); };

  const set = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }));

  const tabs = ['Cơ bản', 'Chi tiết', 'Quan hệ', 'Ghi chú'];

  // Relationship data for Tab 3
  const person = !isNew && editingPersonId ? getPerson(editingPersonId) : null;
  const parent = person?.parentId ? getPerson(person.parentId) : null;
  const spouses = person ? getSpouses(person.id) : [];
  const children = person ? getChildren(person.id) : [];

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <h2>{isNew ? '➕ Thêm thành viên' : `✏️ ${form.fullName || 'Chỉnh sửa'}`}</h2>
          <button className="btn btn-icon btn-sm" onClick={handleClose}>✕</button>
        </div>

        {/* Tabs */}
        <div className="tabs">
          {tabs.map((t, i) => (
            <button key={i} className={`tab ${activeTab === i ? 'active' : ''}`} onClick={() => setActiveTab(i)}>
              {t}
            </button>
          ))}
        </div>

        <div className="modal-body" style={{ minHeight: 300 }}>
          {/* Tab 0: Basic */}
          {activeTab === 0 && (
            <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="label">Họ và tên đầy đủ *</label>
                <input className="input" placeholder="VD: Nguyễn Văn A" value={form.fullName || ''} onChange={(e) => set('fullName', e.target.value)} autoFocus />
              </div>
              <div>
                <label className="label">Tên gọi / Bí danh</label>
                <input className="input" placeholder="VD: Anh Ba" value={form.alias || ''} onChange={(e) => set('alias', e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Giới tính</label>
                  <select className="select" value={form.gender || 'male'} onChange={(e) => set('gender', e.target.value)}>
                    <option value="male">Nam ♂</option>
                    <option value="female">Nữ ♀</option>
                    <option value="unknown">Không rõ</option>
                  </select>
                </div>
                <div>
                  <label className="label">Tình trạng</label>
                  <select className="select" value={form.isAlive ? 'alive' : 'deceased'} onChange={(e) => set('isAlive', e.target.value === 'alive')}>
                    <option value="alive">Còn sống</option>
                    <option value="deceased">Đã mất</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Đời thứ</label>
                  <input className="input" type="number" min={1} value={form.generation || 1} onChange={(e) => set('generation', parseInt(e.target.value) || 1)} />
                </div>
                <div>
                  <label className="label">Chi nhánh</label>
                  <input className="input" placeholder="VD: Trưởng nam" value={form.branch || ''} onChange={(e) => set('branch', e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {/* Tab 1: Details */}
          {activeTab === 1 && (
            <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Ngày sinh</label>
                  <input className="input" type="date" value={form.birthDate || ''} onChange={(e) => set('birthDate', e.target.value)} />
                </div>
                <div>
                  <label className="label">Nơi sinh</label>
                  <input className="input" placeholder="VD: Hà Nội" value={form.birthPlace || ''} onChange={(e) => set('birthPlace', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Nghề nghiệp</label>
                <input className="input" placeholder="VD: Giáo viên" value={form.occupation || ''} onChange={(e) => set('occupation', e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Học vấn</label>
                  <input className="input" placeholder="VD: Đại học" value={form.education || ''} onChange={(e) => set('education', e.target.value)} />
                </div>
                <div>
                  <label className="label">Tôn giáo</label>
                  <input className="input" placeholder="VD: Phật giáo" value={form.religion || ''} onChange={(e) => set('religion', e.target.value)} />
                </div>
              </div>
              {!form.isAlive && (
                <>
                  <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="label">Ngày mất</label>
                      <input className="input" type="date" value={form.deathDate || ''} onChange={(e) => set('deathDate', e.target.value)} />
                    </div>
                    <div>
                      <label className="label">Nơi an táng</label>
                      <input className="input" value={form.burialPlace || ''} onChange={(e) => set('burialPlace', e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="label">Tên thụy / Pháp danh</label>
                    <input className="input" value={form.posthumousName || ''} onChange={(e) => set('posthumousName', e.target.value)} />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tab 2: Relationships */}
          {activeTab === 2 && (
            <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {isNew ? (
                <div style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: 24, fontSize: 13 }}>
                  Lưu thành viên trước để thiết lập quan hệ
                </div>
              ) : (
                <>
                  <div className="card">
                    <div className="label" style={{ marginBottom: 8 }}>Cha/Mẹ</div>
                    {parent ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`badge ${parent.gender === 'female' ? 'badge-female' : 'badge-male'}`}>
                          {parent.gender === 'female' ? '♀' : '♂'}
                        </span>
                        <span style={{ fontSize: 13 }}>{parent.fullName}</span>
                      </div>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Không có thông tin</span>
                    )}
                  </div>
                  <div className="card">
                    <div className="label" style={{ marginBottom: 8 }}>Vợ/Chồng ({spouses.length})</div>
                    {spouses.length > 0 ? spouses.map((s) => (
                      <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                        <span className={`badge ${s.gender === 'female' ? 'badge-female' : 'badge-male'}`}>
                          {s.gender === 'female' ? '♀' : '♂'}
                        </span>
                        <span style={{ fontSize: 13, cursor: 'pointer' }} onClick={() => { setEditingPerson(s.id); }}>
                          {s.fullName}
                        </span>
                      </div>
                    )) : (
                      <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Chưa có</span>
                    )}
                  </div>
                  <div className="card">
                    <div className="label" style={{ marginBottom: 8 }}>Con cái ({children.length})</div>
                    {children.length > 0 ? children.map((c) => (
                      <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                        <span className={`badge ${c.gender === 'female' ? 'badge-female' : 'badge-male'}`}>
                          {c.gender === 'female' ? '♀' : '♂'}
                        </span>
                        <span style={{ fontSize: 13, cursor: 'pointer' }} onClick={() => { setEditingPerson(c.id); }}>
                          {c.fullName}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Đời {c.generation}</span>
                      </div>
                    )) : (
                      <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Chưa có</span>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tab 3: Notes */}
          {activeTab === 3 && (
            <div className="animate-fade">
              <label className="label">Thành tựu / Mô tả đặc biệt</label>
              <textarea
                className="input"
                rows={10}
                placeholder="Nhập ghi chú, thành tựu, hoặc mô tả..."
                value={form.notes || ''}
                onChange={(e) => set('notes', e.target.value)}
                style={{ resize: 'vertical', minHeight: 200 }}
              />
            </div>
          )}
        </div>

        <div className="modal-footer">
          {!isNew && (
            <button className="btn btn-danger btn-sm" onClick={handleDelete} style={{ marginRight: 'auto' }}>
              Xóa thành viên
            </button>
          )}
          <button className="btn btn-sm" onClick={handleClose}>Hủy</button>
          <button className="btn btn-accent btn-sm" onClick={handleSave}>
            {isNew ? 'Thêm mới' : 'Lưu thay đổi'}
          </button>
        </div>
      </div>
    </div>
  );
}
